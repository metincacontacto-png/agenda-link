import { getCloudflareContext } from "@opennextjs/cloudflare";

function getMetaSecrets() {
  try {
    const { env } = getCloudflareContext();
    const cfEnv = env as Record<string, string | undefined>;
    return {
      pixelId:
        cfEnv.META_PIXEL_ID ||
        cfEnv.NEXT_PUBLIC_META_PIXEL_ID ||
        process.env.META_PIXEL_ID ||
        process.env.NEXT_PUBLIC_META_PIXEL_ID,
      accessToken:
        cfEnv.META_CONVERSIONS_API_TOKEN ||
        process.env.META_CONVERSIONS_API_TOKEN,
      testEventCode:
        cfEnv.META_TEST_EVENT_CODE ||
        process.env.META_TEST_EVENT_CODE,
    };
  } catch {
    return {
      pixelId:
        process.env.META_PIXEL_ID ||
        process.env.NEXT_PUBLIC_META_PIXEL_ID,
      accessToken: process.env.META_CONVERSIONS_API_TOKEN,
      testEventCode: process.env.META_TEST_EVENT_CODE,
    };
  }
}

/**
 * SHA-256 hash formatted as lowercase hex string, as required by Meta Conversions API.
 */
export async function hashMetaField(value?: string | null): Promise<string | undefined> {
  if (!value) return undefined;
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return undefined;
  const buffer = new TextEncoder().encode(trimmed);
  const hash = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function parseCookies(cookieHeader?: string | null): Record<string, string> {
  if (!cookieHeader) return {};
  const cookies: Record<string, string> = {};
  for (const pair of cookieHeader.split(";")) {
    const [rawKey, ...rawVal] = pair.trim().split("=");
    if (rawKey) {
      cookies[rawKey] = decodeURIComponent(rawVal.join("="));
    }
  }
  return cookies;
}

export function extractMetaClientData(request: Request) {
  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    undefined;

  const userAgent = request.headers.get("user-agent") || undefined;
  const cookieHeader = request.headers.get("cookie");
  const cookies = parseCookies(cookieHeader);

  return {
    clientIp: ip,
    userAgent,
    fbp: cookies["_fbp"] || undefined,
    fbc: cookies["_fbc"] || undefined,
  };
}

export interface MetaEventUserData {
  email?: string | null;
  phone?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  clientIp?: string | null;
  userAgent?: string | null;
  fbp?: string | null;
  fbc?: string | null;
}

export interface MetaConversionsEventPayload {
  eventName: "CompleteRegistration" | "PageView" | "Lead" | "Purchase" | string;
  eventId: string; // Deduplication identifier matching browser pixel eventID
  eventSourceUrl?: string;
  userData?: MetaEventUserData;
  customData?: Record<string, unknown>;
}

/**
 * Sends a server-side conversion event to Meta Conversions API (CAPI).
 * Deduplicates with browser-side pixel events matching the exact same `eventId`.
 */
export async function sendMetaConversionsEvent(payload: MetaConversionsEventPayload): Promise<{
  success: boolean;
  skipped?: boolean;
  error?: string;
}> {
  const { pixelId, accessToken, testEventCode } = getMetaSecrets();

  if (!pixelId || !accessToken) {
    return { success: false, skipped: true, error: "Pixel ID or Access Token not configured" };
  }

  try {
    const hashedEmail = await hashMetaField(payload.userData?.email);
    const hashedPhone = await hashMetaField(
      payload.userData?.phone ? payload.userData.phone.replace(/[^0-9]/g, "") : undefined,
    );
    const hashedFirstName = await hashMetaField(payload.userData?.firstName);
    const hashedLastName = await hashMetaField(payload.userData?.lastName);

    const eventPayload: Record<string, unknown> = {
      event_name: payload.eventName,
      event_time: Math.floor(Date.now() / 1000),
      event_id: payload.eventId,
      event_source_url: payload.eventSourceUrl || "https://agendalink.cl/registro",
      action_source: "website",
      user_data: {
        ...(hashedEmail ? { em: [hashedEmail] } : {}),
        ...(hashedPhone ? { ph: [hashedPhone] } : {}),
        ...(hashedFirstName ? { fn: [hashedFirstName] } : {}),
        ...(hashedLastName ? { ln: [hashedLastName] } : {}),
        ...(payload.userData?.clientIp ? { client_ip_address: payload.userData.clientIp } : {}),
        ...(payload.userData?.userAgent ? { client_user_agent: payload.userData.userAgent } : {}),
        ...(payload.userData?.fbp ? { fbp: payload.userData.fbp } : {}),
        ...(payload.userData?.fbc ? { fbc: payload.userData.fbc } : {}),
      },
      ...(payload.customData ? { custom_data: payload.customData } : {}),
    };

    const requestBody: Record<string, unknown> = {
      data: [eventPayload],
    };

    if (testEventCode) {
      requestBody.test_event_code = testEventCode;
    }

    const res = await fetch(`https://graph.facebook.com/v19.0/${pixelId}/events`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.warn("[Meta Conversions API] Request rejected:", errText);
      return { success: false, error: errText };
    }

    return { success: true };
  } catch (error) {
    console.warn("[Meta Conversions API] Network/Execution error:", error);
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
}
