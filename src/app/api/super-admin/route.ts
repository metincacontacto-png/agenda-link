import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSuperAdmin } from "@/server/authorize";
import { enforceRateLimit } from "@/server/rate-limit";
import { hashPassword, normalizeEmail, validPassword } from "@/server/auth";
import { logServerError } from "@/server/observability";

export async function GET(request: Request) {
  try {
    const rateLimitResponse = await enforceRateLimit(request, "SUPER_ADMIN_RATE_LIMITER", "super-admin");
    if (rateLimitResponse) return rateLimitResponse;
    const authorization = await requireSuperAdmin(request);
    if (!authorization.ok) return authorization.response;

    const rawBusinesses = await prisma.business.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        ownerName: true,
        email: true,
        landingPhone: true,
        category: true,
        country: true,
        teamSize: true,
        plan: true,
        billingBypass: true,
        subscriptionStatus: true,
        trialEndsAt: true,
        subscriptionPlan: true,
        subscriptionId: true,
        currentPeriodEnd: true,
        customDomain: true,
        mercadoPagoAccessToken: true,
        createdAt: true,
        members: {
          where: { role: "OWNER" },
          take: 1,
          select: {
            user: {
              select: { id: true, email: true, globalRole: true },
            },
          },
        },
        _count: {
          select: {
            appointments: true,
            services: true,
            professionals: true,
          },
        },
      },
    });

    const businesses = rawBusinesses.map((biz) => {
      const { mercadoPagoAccessToken, members, ...rest } = biz;
      const ownerUser = members[0]?.user ?? null;
      return {
        ...rest,
        ownerAccountEmail: ownerUser?.email ?? (biz.email ? normalizeEmail(biz.email) : null),
        ownerGlobalRole: ownerUser?.globalRole ?? "USER",
        mercadoPagoConnected: Boolean(mercadoPagoAccessToken),
      };
    });

    const maintenanceSetting = await prisma.systemSetting.findUnique({
      where: { key: "maintenanceMode" },
    });
    const maintenanceMode = maintenanceSetting ? maintenanceSetting.value === "true" : false;

    const response = NextResponse.json({ success: true, businesses, maintenanceMode });
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return response;
  } catch (error) {
    logServerError(request, "super_admin.read.failed", error);
    return NextResponse.json({ error: "Error en el servidor" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const rateLimitResponse = await enforceRateLimit(request, "SUPER_ADMIN_RATE_LIMITER", "super-admin");
    if (rateLimitResponse) return rateLimitResponse;
    const authorization = await requireSuperAdmin(request);
    if (!authorization.ok) return authorization.response;

    const body = await request.json();
    const { isMaintenanceToggle, maintenanceMode, slug, plan, billingBypass, customDomain, subscriptionStatus } = body;

    // Si es un toggle global de mantenimiento
    if (isMaintenanceToggle !== undefined) {
      const updatedSetting = await prisma.systemSetting.upsert({
        where: { key: "maintenanceMode" },
        update: { value: maintenanceMode ? "true" : "false" },
        create: { key: "maintenanceMode", value: maintenanceMode ? "true" : "false" }
      });
      return NextResponse.json({ success: true, maintenanceMode: updatedSetting.value === "true" });
    }

    if (!slug) {
      return NextResponse.json({ error: "Falta el parámetro slug" }, { status: 400 });
    }

    // Validar conflicto de dominio personalizado
    if (customDomain) {
      const cleanDomain = customDomain.trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, "");
      
      const existing = await prisma.business.findFirst({
        where: {
          customDomain: cleanDomain,
          NOT: { slug }
        }
      });

      if (existing) {
        return NextResponse.json({ error: `El dominio ${cleanDomain} ya está asignado a otro negocio.` }, { status: 400 });
      }
    }

    const updatedBusiness = await prisma.business.update({
      where: { slug },
      data: {
        plan: plan === undefined ? undefined : plan,
        subscriptionPlan: plan === undefined ? undefined : plan,
        billingBypass: billingBypass === undefined ? undefined : billingBypass,
        subscriptionStatus: subscriptionStatus === undefined ? undefined : subscriptionStatus,
        customDomain: customDomain === undefined ? undefined : (customDomain ? customDomain.trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, "") : null)
      }
    });

    return NextResponse.json({ success: true, business: updatedBusiness });
  } catch (error) {
    logServerError(request, "super_admin.update.failed", error);
    return NextResponse.json({ error: "Error en el servidor" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const rateLimitResponse = await enforceRateLimit(request, "SUPER_ADMIN_RATE_LIMITER", "super-admin");
    if (rateLimitResponse) return rateLimitResponse;
    const authorization = await requireSuperAdmin(request);
    if (!authorization.ok) return authorization.response;

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
    }

    const { action, slug, newPassword } = body as {
      action?: string;
      slug?: string;
      newPassword?: string;
    };

    if (action !== "reset_password") {
      return NextResponse.json({ error: "Acción no soportada" }, { status: 400 });
    }

    if (!slug || typeof slug !== "string") {
      return NextResponse.json({ error: "Falta el slug del negocio" }, { status: 400 });
    }

    if (typeof newPassword !== "string" || !validPassword(newPassword)) {
      return NextResponse.json(
        { error: "La nueva contraseña debe tener entre 8 y 128 caracteres." },
        { status: 400 },
      );
    }

    const business = await prisma.business.findUnique({
      where: { slug },
      select: {
        id: true,
        email: true,
        members: {
          orderBy: { createdAt: "asc" },
          select: {
            role: true,
            user: { select: { id: true, email: true, globalRole: true } },
          },
        },
      },
    });

    if (!business) {
      return NextResponse.json({ error: "Negocio no encontrado" }, { status: 404 });
    }

    let targetUser: { id: string; email: string; globalRole: string } | null =
      business.members.find((m) => m.role === "OWNER")?.user ??
      business.members[0]?.user ??
      null;

    if (!targetUser && business.email) {
      targetUser = await prisma.user.findUnique({
        where: { email: normalizeEmail(business.email) },
        select: { id: true, email: true, globalRole: true },
      });
    }

    if (!targetUser) {
      return NextResponse.json(
        { error: "Este negocio no tiene una cuenta de usuario asociada para restablecer." },
        { status: 404 },
      );
    }

    if (targetUser.globalRole === "SUPER_ADMIN" && targetUser.id !== authorization.user.id) {
      return NextResponse.json(
        { error: "No puedes restablecer la contraseña de otra cuenta Super Admin desde aquí." },
        { status: 403 },
      );
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: targetUser.id },
      data: { passwordHash },
    });

    return NextResponse.json({
      success: true,
      email: targetUser.email,
    });
  } catch (error) {
    logServerError(request, "super_admin.reset_password.failed", error);
    return NextResponse.json({ error: "Error en el servidor" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const rateLimitResponse = await enforceRateLimit(request, "SUPER_ADMIN_RATE_LIMITER", "super-admin");
    if (rateLimitResponse) return rateLimitResponse;
    const authorization = await requireSuperAdmin(request);
    if (!authorization.ok) return authorization.response;

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
    }

    const { slug, confirmSlug, deleteOrphanUser = true } = body as {
      slug?: string;
      confirmSlug?: string;
      deleteOrphanUser?: boolean;
    };

    if (!slug || typeof slug !== "string") {
      return NextResponse.json({ error: "Falta el slug del negocio" }, { status: 400 });
    }

    if (!confirmSlug || confirmSlug.trim() !== slug) {
      return NextResponse.json(
        { error: "Debes confirmar escribiendo el slug exacto del negocio." },
        { status: 400 },
      );
    }

    const business = await prisma.business.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        email: true,
        members: {
          select: {
            user: { select: { id: true, email: true, globalRole: true } },
          },
        },
      },
    });

    if (!business) {
      return NextResponse.json({ error: "Negocio no encontrado" }, { status: 404 });
    }

    // Recopilar usuarios candidatos a limpiar si quedan sin negocios
    const candidateUsers = new Map<string, { id: string; email: string; globalRole: string }>();
    for (const member of business.members) {
      candidateUsers.set(member.user.id, member.user);
    }
    if (business.email) {
      const emailUser = await prisma.user.findUnique({
        where: { email: normalizeEmail(business.email) },
        select: { id: true, email: true, globalRole: true },
      });
      if (emailUser) {
        candidateUsers.set(emailUser.id, emailUser);
      }
    }

    // Borrar en orden seguro de claves foráneas (Appointment -> Professional no tiene cascade en schema)
    await prisma.appointment.deleteMany({ where: { businessId: business.id } });
    await prisma.scheduleBlock.deleteMany({ where: { businessId: business.id } });
    await prisma.businessSchedule.deleteMany({ where: { businessId: business.id } });
    await prisma.professional.deleteMany({ where: { businessId: business.id } });
    await prisma.service.deleteMany({ where: { businessId: business.id } });
    await prisma.businessMember.deleteMany({ where: { businessId: business.id } });
    await prisma.business.delete({ where: { id: business.id } });

    const deletedUsers: string[] = [];
    if (deleteOrphanUser) {
      for (const candidate of candidateUsers.values()) {
        if (candidate.globalRole === "SUPER_ADMIN") continue;
        const remainingMemberships = await prisma.businessMember.count({
          where: { userId: candidate.id },
        });
        if (remainingMemberships === 0) {
          await prisma.user.delete({ where: { id: candidate.id } });
          deletedUsers.push(candidate.email);
        }
      }
    }

    return NextResponse.json({
      success: true,
      deletedSlug: business.slug,
      deletedUsers,
    });
  } catch (error) {
    logServerError(request, "super_admin.delete.failed", error);
    return NextResponse.json({ error: "No se pudo eliminar la cuenta" }, { status: 500 });
  }
}
