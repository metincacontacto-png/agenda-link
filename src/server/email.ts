import { getCloudflareContext } from "@opennextjs/cloudflare";

export interface SendEmailPayload {
  to: string | string[];
  from?: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

export interface SendEmailResult {
  ok: boolean;
  id?: string;
  error?: string;
  simulated?: boolean;
}

export function getResendApiKey(): string | undefined {
  try {
    const { env } = getCloudflareContext();
    const workerSecret = (env as { RESEND_API_KEY?: string }).RESEND_API_KEY;
    return workerSecret || process.env.RESEND_API_KEY;
  } catch {
    return process.env.RESEND_API_KEY;
  }
}

export async function sendEmail(payload: SendEmailPayload): Promise<SendEmailResult> {
  const apiKey = getResendApiKey();
  const from = payload.from || "AgendaLink <notificaciones@agendalink.cl>";

  if (!apiKey) {
    console.info("[email:simulated] No RESEND_API_KEY configured. Email payload:", {
      to: payload.to,
      from,
      subject: payload.subject,
    });
    return { ok: true, simulated: true };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: Array.isArray(payload.to) ? payload.to : [payload.to],
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
        reply_to: payload.replyTo,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[email:error] Resend API error:", response.status, errorText);
      return { ok: false, error: errorText };
    }

    const data = (await response.json()) as { id: string };
    return { ok: true, id: data.id };
  } catch (error) {
    console.error("[email:exception] Failed to send email via Resend:", error);
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

export interface BookingEmailData {
  appointmentId: string;
  clientName: string;
  clientWhatsApp: string;
  clientEmail: string;
  date: string;
  time: string;
  service: {
    name: string;
    duration: number;
    price: number;
  };
  services?: Array<{
    name: string;
    duration: number;
    price: number;
  }>;
  totalDuration?: number;
  totalPrice?: number;
  professional: {
    name: string;
  };
  business: {
    id: string;
    slug: string;
    name: string;
    currency: string;
    timezone: string;
    email?: string;
  };
}

function formatPrice(amount: number, currency: string): string {
  if (currency.toUpperCase() === "CLP") {
    return `$${Math.round(amount).toLocaleString("es-CL")}`;
  }
  return `$${amount.toFixed(2)} ${currency}`;
}

function formatChileanLongDate(dateStr: string): string {
  try {
    const parts = dateStr.split("-").map(Number);
    if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
      const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12));
      const formatted = d.toLocaleDateString("es-CL", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
      return formatted.charAt(0).toUpperCase() + formatted.slice(1);
    }
  } catch {
    // fallback to original date string
  }
  return dateStr;
}

function renderServicesRow(data: BookingEmailData): string {
  const services = data.services && data.services.length > 0 ? data.services : [data.service];
  const isMulti = services.length > 1;
  const label = isMulti ? "Servicios" : "Servicio";

  if (isMulti) {
    const listHtml = services
      .map(
        (s) =>
          `<div style="margin-bottom:4px;">${s.name} <span style="color:#64748b;font-weight:normal;font-size:12px;">(${s.duration} min · ${formatPrice(s.price, data.business.currency)})</span></div>`
      )
      .join("");
    const totalMinutes = data.totalDuration ?? services.reduce((acc, s) => acc + s.duration, 0);

    return `<tr>
            <td style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;vertical-align:top;">
              ${label}
            </td>
            <td align="right" style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-size:13.5px;font-weight:700;">
              ${listHtml}
              <div style="font-size:11.5px;color:#0066FF;margin-top:6px;font-weight:700;">
                ⏱️ ${totalMinutes} min totales
              </div>
            </td>
          </tr>`;
  }

  return `<tr>
            <td style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">
              ${label}
            </td>
            <td align="right" style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-size:14px;font-weight:700;">
              ${data.service.name} <span style="color:#64748b;font-weight:normal;font-size:13px;">(${data.service.duration} min)</span>
            </td>
          </tr>`;
}

export function renderClientBookingHtml(data: BookingEmailData): string {
  const effectivePrice =
    data.totalPrice ??
    (data.services && data.services.length > 0
      ? data.services.reduce((acc, s) => acc + s.price, 0)
      : data.service.price);
  const formattedPrice = formatPrice(effectivePrice, data.business.currency);
  const formattedDate = formatChileanLongDate(data.date);
  const servicesRowHtml = renderServicesRow(data);

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirmación de Reserva</title>
</head>
<body style="margin:0;padding:28px 12px;background-color:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;-webkit-font-smoothing:antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;margin:0 auto;background-color:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,0.06);">
    <!-- Brand Header with Official Logo for Light Background -->
    <tr>
      <td style="background-color:#ffffff;padding:26px 24px 20px 24px;text-align:center;border-bottom:1px solid #f1f5f9;">
        <a href="https://agendalink.cl" target="_blank" style="text-decoration:none;display:inline-block;">
          <img src="https://agendalink.cl/logo-horizontal.png" alt="AgendaLink" width="160" height="auto" style="display:block;max-width:170px;height:auto;margin:0 auto;border:0;outline:none;" />
        </a>
      </td>
    </tr>
    <!-- Hero Confirmation Banner -->
    <tr>
      <td style="background-color:#f8fafc;padding:32px 28px 26px 28px;text-align:center;border-bottom:1px solid #e2e8f0;">
        <div style="display:inline-block;background-color:#0066FF;color:#ffffff;width:44px;height:44px;line-height:44px;border-radius:50%;margin-bottom:12px;font-size:22px;font-weight:bold;text-align:center;">
          ✓
        </div>
        <h1 style="margin:0 0 6px 0;font-size:22px;font-weight:800;letter-spacing:-0.02em;color:#0f172a;">
          ¡Tu reserva está confirmada!
        </h1>
        <p style="margin:0;font-size:14.5px;color:#475569;line-height:1.4;">
          Te esperamos en <strong style="color:#0f172a;">${data.business.name}</strong>
        </p>
      </td>
    </tr>
    <!-- Main Content -->
    <tr>
      <td style="padding:28px 28px 24px 28px;">
        <p style="margin:0 0 20px 0;font-size:14.5px;color:#334155;line-height:1.5;">
          Hola <strong style="color:#0f172a;">${data.clientName}</strong>, tu cita ha sido reservada con éxito. Aquí tienes el comprobante con todos los detalles:
        </p>

        <!-- High-Contrast Flat Details Table -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;margin-bottom:24px;">
          <tr>
            <td style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;width:38%;">
              Fecha
            </td>
            <td align="right" style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-size:14px;font-weight:700;">
              ${formattedDate}
              <span style="font-size:11px;color:#94a3b8;display:block;margin-top:2px;font-weight:normal;">(${data.date})</span>
            </td>
          </tr>
          <tr>
            <td style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">
              Hora
            </td>
            <td align="right" style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#0066FF;font-size:15px;font-weight:800;">
              <span style="background-color:#eff6ff;border:1px solid #bfdbfe;padding:3px 10px;border-radius:6px;display:inline-block;">
                ${data.time} hrs
              </span>
            </td>
          </tr>
          ${servicesRowHtml}
          <tr>
            <td style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">
              Profesional
            </td>
            <td align="right" style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-size:14px;font-weight:700;">
              ${data.professional.name}
            </td>
          </tr>
          <tr>
            <td style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">
              Establecimiento
            </td>
            <td align="right" style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-size:14px;font-weight:700;">
              ${data.business.name}
            </td>
          </tr>
          <tr>
            <td style="padding:13px 18px;color:#64748b;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">
              Total a Pagar
            </td>
            <td align="right" style="padding:13px 18px;color:#16a34a;font-size:16px;font-weight:800;">
              ${formattedPrice}
            </td>
          </tr>
        </table>

        <!-- Direct Link Button -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;">
          <tr>
            <td align="center">
              <a href="https://agendalink.cl/${data.business.slug}" target="_blank" style="display:inline-block;background-color:#0066FF;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:10px;font-weight:700;font-size:14px;box-shadow:0 3px 10px rgba(0,102,255,0.25);">
                Ver Información del Negocio
              </a>
            </td>
          </tr>
        </table>

        <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-left:3px solid #0066FF;padding:12px 16px;border-radius:0 8px 8px 0;margin-top:10px;">
          <p style="margin:0;font-size:12.5px;color:#475569;line-height:1.5;">
            <strong>Aviso:</strong> Si necesitas reprogramar o cancelar tu cita, comunícate directamente con ${data.business.name}.
          </p>
        </div>
      </td>
    </tr>
    <!-- Clean Light Footer -->
    <tr>
      <td style="background-color:#f8fafc;padding:20px 28px;text-align:center;border-top:1px solid #e2e8f0;color:#64748b;font-size:12px;line-height:1.6;">
        <p style="margin:0 0 4px 0;color:#334155;font-weight:600;">
          Reserva gestionada a través de <strong>AgendaLink</strong>
        </p>
        <p style="margin:0;">
          <a href="https://agendalink.cl" style="color:#0066FF;text-decoration:none;font-weight:500;">agendalink.cl</a> · La plataforma de agendamiento para Chile
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderBusinessNotificationHtml(data: BookingEmailData): string {
  const effectivePrice =
    data.totalPrice ??
    (data.services && data.services.length > 0
      ? data.services.reduce((acc, s) => acc + s.price, 0)
      : data.service.price);
  const formattedPrice = formatPrice(effectivePrice, data.business.currency);
  const formattedDate = formatChileanLongDate(data.date);
  const servicesRowHtml = renderServicesRow(data);
  const cleanPhone = data.clientWhatsApp.replace(/[^0-9+]/g, "");
  const waUrl = `https://wa.me/${cleanPhone.replace("+", "")}`;

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Nueva Reserva Recibida</title>
</head>
<body style="margin:0;padding:28px 12px;background-color:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;-webkit-font-smoothing:antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;margin:0 auto;background-color:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,0.06);">
    <!-- Brand Header with Official Logo for Light Background -->
    <tr>
      <td style="background-color:#ffffff;padding:26px 24px 20px 24px;text-align:center;border-bottom:1px solid #f1f5f9;">
        <a href="https://agendalink.cl" target="_blank" style="text-decoration:none;display:inline-block;">
          <img src="https://agendalink.cl/logo-horizontal.png" alt="AgendaLink" width="160" height="auto" style="display:block;max-width:170px;height:auto;margin:0 auto;border:0;outline:none;" />
        </a>
      </td>
    </tr>
    <!-- Hero Notification Banner -->
    <tr>
      <td style="background-color:#f8fafc;padding:32px 28px 26px 28px;text-align:center;border-bottom:1px solid #e2e8f0;">
        <div style="display:inline-block;background-color:#16a34a;color:#ffffff;width:44px;height:44px;line-height:44px;border-radius:50%;margin-bottom:12px;font-size:20px;font-weight:bold;text-align:center;">
          ✓
        </div>
        <h1 style="margin:0 0 6px 0;font-size:22px;font-weight:800;letter-spacing:-0.02em;color:#0f172a;">
          ¡Nueva Cita Registrada!
        </h1>
        <p style="margin:0;font-size:14.5px;color:#475569;line-height:1.4;">
          ${data.business.name}
        </p>
      </td>
    </tr>
    <!-- Main Content -->
    <tr>
      <td style="padding:28px 28px 24px 28px;">
        <p style="margin:0 0 20px 0;font-size:14.5px;color:#334155;line-height:1.5;">
          Un cliente acaba de reservar una nueva cita en tu negocio:
        </p>

        <!-- High-Contrast Flat Details Table -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#ffffff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;margin-bottom:24px;">
          <tr>
            <td style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;width:38%;">
              Cliente
            </td>
            <td align="right" style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-size:14px;font-weight:700;">
              ${data.clientName}
            </td>
          </tr>
          <tr>
            <td style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">
              WhatsApp
            </td>
            <td align="right" style="padding:13px 18px;border-bottom:1px solid #f1f5f9;font-size:14px;font-weight:700;">
              <a href="${waUrl}" target="_blank" style="color:#16a34a;text-decoration:none;font-weight:700;">
                ${data.clientWhatsApp}
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">
              Email
            </td>
            <td align="right" style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-size:14px;font-weight:600;">
              ${data.clientEmail || "No especificado"}
            </td>
          </tr>
          <tr>
            <td style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">
              Fecha
            </td>
            <td align="right" style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-size:14px;font-weight:700;">
              ${formattedDate}
              <span style="font-size:11px;color:#94a3b8;display:block;margin-top:2px;font-weight:normal;">(${data.date})</span>
            </td>
          </tr>
          <tr>
            <td style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">
              Hora
            </td>
            <td align="right" style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#0066FF;font-size:15px;font-weight:800;">
              <span style="background-color:#eff6ff;border:1px solid #bfdbfe;padding:3px 10px;border-radius:6px;display:inline-block;">
                ${data.time} hrs
              </span>
            </td>
          </tr>
          ${servicesRowHtml}
          <tr>
            <td style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">
              Profesional
            </td>
            <td align="right" style="padding:13px 18px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-size:14px;font-weight:700;">
              ${data.professional.name}
            </td>
          </tr>
          <tr>
            <td style="padding:13px 18px;color:#64748b;font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">
              Valor
            </td>
            <td align="right" style="padding:13px 18px;color:#16a34a;font-size:16px;font-weight:800;">
              ${formattedPrice}
            </td>
          </tr>
        </table>

        <!-- Actions -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;">
          <tr>
            <td align="center" style="padding-bottom:12px;">
              <a href="${waUrl}" target="_blank" style="display:inline-block;background-color:#16a34a;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700;font-size:14px;margin-right:8px;box-shadow:0 3px 10px rgba(22,163,74,0.25);">
                💬 Contactar WhatsApp
              </a>
              <a href="https://agendalink.cl/admin/${data.business.slug}" target="_blank" style="display:inline-block;background-color:#0066FF;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700;font-size:14px;box-shadow:0 3px 10px rgba(0,102,255,0.25);">
                Ver en Panel Admin
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <!-- Clean Light Footer -->
    <tr>
      <td style="background-color:#f8fafc;padding:20px 28px;text-align:center;border-top:1px solid #e2e8f0;color:#64748b;font-size:12px;line-height:1.6;">
        <p style="margin:0 0 4px 0;color:#334155;font-weight:600;">
          Notificación automática de <strong>AgendaLink</strong>
        </p>
        <p style="margin:0;">
          <a href="https://agendalink.cl" style="color:#0066FF;text-decoration:none;font-weight:500;">agendalink.cl</a> · Portal del Negocio: <a href="https://agendalink.cl/${data.business.slug}" style="color:#0066FF;text-decoration:none;font-weight:500;">agendalink.cl/${data.business.slug}</a>
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendBookingNotifications(data: BookingEmailData): Promise<void> {
  const promises: Promise<SendEmailResult>[] = [];
  const services = data.services && data.services.length > 0 ? data.services : [data.service];
  const serviceSummary = services.map((s) => s.name).join(" + ");

  // 1. Email al cliente (si indicó correo)
  if (data.clientEmail) {
    promises.push(
      sendEmail({
        to: data.clientEmail,
        from: "AgendaLink <notificaciones@agendalink.cl>",
        subject: `Confirmación de cita: ${serviceSummary} en ${data.business.name}`,
        html: renderClientBookingHtml(data),
      }),
    );
  }

  // 2. Email al negocio / admin
  const businessDest = data.business.email || "metincacontacto@gmail.com";
  promises.push(
    sendEmail({
      to: businessDest,
      from: "AgendaLink <pagos@agendalink.cl>",
      subject: `Nueva cita: ${data.clientName} - ${serviceSummary} (${data.time})`,
      html: renderBusinessNotificationHtml(data),
    }),
  );

  const results = await Promise.allSettled(promises);
  for (const res of results) {
    if (res.status === "rejected") {
      console.error("[email:notification-failure]", res.reason);
    }
  }
}

export interface SubscriptionReceiptData {
  businessName: string;
  businessSlug: string;
  payerEmail: string;
  planName: string;
  billingPeriod: "monthly" | "yearly";
  totalAmount: number;
  paymentId?: string;
}

export function renderSubscriptionReceiptHtml(data: SubscriptionReceiptData): string {
  const netAmount = Math.round(data.totalAmount / 1.19);
  const ivaAmount = data.totalAmount - netAmount;
  const formattedTotal = `$${Math.round(data.totalAmount).toLocaleString("es-CL")}`;
  const formattedNet = `$${netAmount.toLocaleString("es-CL")}`;
  const formattedIva = `$${ivaAmount.toLocaleString("es-CL")}`;
  const periodLabel = data.billingPeriod === "yearly" ? "1 Año (Suscripción Anual)" : "1 Mes (Suscripción Mensual)";
  const adminUrl = `https://agendalink.cl/admin/${data.businessSlug}`;

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>Comprobante de Suscripción AgendaLink</title>
</head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;margin:0;padding:24px 12px;background-color:#f1f5f9;color:#1e293b;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;margin:0 auto;background-color:#ffffff;border-radius:18px;border:1px solid #e2e8f0;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,0.06);">
    <!-- Header -->
    <tr>
      <td style="background-color:#0066FF;padding:28px 24px;text-align:center;">
        <span style="display:inline-block;background:rgba(255,255,255,0.2);color:#ffffff;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;padding:4px 12px;border-radius:20px;margin-bottom:8px;">
          Comprobante de Pago Oficial
        </span>
        <h1 style="color:#ffffff;margin:0 0 6px 0;font-size:24px;font-weight:900;letter-spacing:-0.02em;">
          AgendaLink
        </h1>
        <p style="color:#e0f2fe;margin:0;font-size:14px;font-weight:500;">
          Tu suscripción ha sido activada con éxito
        </p>
      </td>
    </tr>

    <!-- Body -->
    <tr>
      <td style="padding:28px 24px;">
        <p style="font-size:15px;line-height:1.6;margin:0 0 20px 0;color:#334155;">
          ¡Hola! Confirmamos la recepción de tu pago para el plan <strong>${data.planName}</strong> de tu negocio <strong>${data.businessName}</strong>. Tu cuenta se encuentra 100% activa.
        </p>

        <!-- Summary Table -->
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8fafc;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;margin-bottom:20px;">
          <tr>
            <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;">
              Negocio
            </td>
            <td align="right" style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13.5px;font-weight:700;">
              ${data.businessName}
            </td>
          </tr>
          <tr>
            <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;">
              Plan Contratado
            </td>
            <td align="right" style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0066FF;font-size:13.5px;font-weight:800;">
              Plan ${data.planName} (${periodLabel})
            </td>
          </tr>
          ${data.paymentId ? `
          <tr>
            <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;">
              ID de Transacción
            </td>
            <td align="right" style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:12px;font-family:monospace;">
              ${data.paymentId}
            </td>
          </tr>` : ""}
          <tr>
            <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;">
              Monto Neto
            </td>
            <td align="right" style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13.5px;font-weight:600;">
              ${formattedNet} CLP
            </td>
          </tr>
          <tr>
            <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;">
              IVA (19%)
            </td>
            <td align="right" style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-size:13.5px;font-weight:600;">
              ${formattedIva} CLP
            </td>
          </tr>
          <tr>
            <td style="padding:14px 16px;color:#0f172a;font-size:13px;font-weight:800;text-transform:uppercase;">
              Total Pagado
            </td>
            <td align="right" style="padding:14px 16px;color:#16a34a;font-size:18px;font-weight:900;">
              ${formattedTotal} CLP <span style="font-size:11px;color:#64748b;font-weight:600;">(IVA incl.)</span>
            </td>
          </tr>
        </table>

        <!-- Factura Request Card -->
        <div style="background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:16px 18px;margin-bottom:24px;">
          <h3 style="margin:0 0 6px 0;font-size:14px;color:#1e40af;font-weight:800;">
            📄 Solicitud de Factura Electrónica con RUT
          </h3>
          <p style="margin:0 0 10px 0;font-size:13px;color:#1e3a8a;line-height:1.5;">
            Emitimos boleta electrónica para todas las suscripciones. Si operas como <strong>empresa o persona con inicio de actividades</strong> y necesitas Factura Electrónica con crédito fiscal, simplemente <strong>responde a este correo</strong> o escribe a <a href="mailto:hola@agendalink.cl" style="color:#0066FF;font-weight:700;">hola@agendalink.cl</a> con:
          </p>
          <ul style="margin:0;padding-left:18px;font-size:12.5px;color:#1e3a8a;line-height:1.6;">
            <li>Razón Social de tu empresa</li>
            <li>RUT de la empresa</li>
            <li>Giro comercial</li>
            <li>Dirección tributaria y comuna</li>
          </ul>
          <p style="margin:10px 0 0 0;font-size:12px;color:#3b82f6;">
            Te emitiremos y enviaremos la Factura Electrónica timbrada ante el SII a la brevedad.
          </p>
        </div>

        <!-- Button -->
        <div style="text-align:center;margin-bottom:24px;">
          <a href="${adminUrl}" style="display:inline-block;background-color:#0066FF;color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:12px;font-size:15px;font-weight:800;box-shadow:0 4px 14px rgba(0,102,255,0.3);">
            Ingresar a mi Panel de Control →
          </a>
        </div>

        <!-- Legal Issuer Data -->
        <div style="border-top:1px solid #f1f5f9;padding-top:16px;font-size:11.5px;color:#64748b;line-height:1.5;">
          <strong>Datos del Emisor:</strong> LINKI GROUP SpA · RUT: 78.333.254-K · Giro: Servicios informáticos y software · Domicilio: Volcán Tupungato 4010, Puerto Varas, Chile · Contacto: <a href="mailto:hola@agendalink.cl" style="color:#64748b;">hola@agendalink.cl</a>
        </div>
      </td>
    </tr>

    <!-- Footer -->
    <tr>
      <td style="background-color:#f8fafc;padding:16px 24px;text-align:center;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
        AgendaLink · La plataforma de agendamiento para Chile · <a href="https://agendalink.cl" style="color:#0066FF;text-decoration:none;">agendalink.cl</a>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendSubscriptionReceiptEmail(data: SubscriptionReceiptData): Promise<void> {
  const html = renderSubscriptionReceiptHtml(data);
  const subject = `Comprobante de Suscripción Plan ${data.planName} · AgendaLink`;

  // 1. Enviar comprobante al cliente
  const promises: Promise<SendEmailResult>[] = [
    sendEmail({
      to: data.payerEmail,
      from: "AgendaLink <hola@agendalink.cl>",
      replyTo: "hola@agendalink.cl",
      subject,
      html,
    }),
  ];

  // 2. Enviar copia de aviso interno a hola@agendalink.cl (para que el admin sepa que debe emitir en sii.cl)
  promises.push(
    sendEmail({
      to: "hola@agendalink.cl",
      from: "AgendaLink <hola@agendalink.cl>",
      subject: `[Aviso de Cobro] ${data.businessName} pagó Plan ${data.planName} ($${data.totalAmount.toLocaleString("es-CL")} CLP)`,
      html: `<div style="font-family:sans-serif;padding:20px;">
        <h2>Nuevo pago de suscripción recibido</h2>
        <p><strong>Negocio:</strong> ${data.businessName} (agendalink.cl/${data.businessSlug})</p>
        <p><strong>Email del pagador:</strong> ${data.payerEmail}</p>
        <p><strong>Plan:</strong> Plan ${data.planName} (${data.billingPeriod})</p>
        <p><strong>Total:</strong> $${data.totalAmount.toLocaleString("es-CL")} CLP (Neto: $${Math.round(data.totalAmount / 1.19).toLocaleString("es-CL")} + IVA: $${(data.totalAmount - Math.round(data.totalAmount / 1.19)).toLocaleString("es-CL")})</p>
        <p><strong>ID de pago:</strong> ${data.paymentId || "N/A"}</p>
        <hr/>
        <p><em>Recuerda emitir la boleta electrónica en sii.cl a nombre del pagador (${data.payerEmail}), o factura si te la solicitan.</em></p>
      </div>`,
    }),
  );

  await Promise.allSettled(promises);
}
