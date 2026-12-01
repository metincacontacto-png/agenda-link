import type { ProfessionalDTO } from "@/features/team/contracts";

/** Public-only contract returned by GET /api/availability. */
export interface PublicBusinessDTO {
  id: string;
  name: string;
  slug: string;
  category: string;
  currency: string;
  timezone: string;
  logoUrl: string | null;
  landingTitle: string | null;
  landingSubtitle: string | null;
  landingAbout: string | null;
  landingCoverUrl: string | null;
  landingSecondaryCoverUrl: string | null;
  landingMobileCoverUrl: string | null;
  landingPhone: string | null;
  landingAddress: string | null;
  landingHours: string | null;
  landingFeaturesJson: string | null;
  landingTestimonialsJson: string | null;
  cancellationPolicy?: string | null;
  minNoticeHours?: number | null;
  maxServicesPerBooking: number;
  acceptsOnlinePayments?: boolean;
  openDays?: number[];
  services: Array<{
    id: string;
    name: string;
    duration: number;
    price: number;
    imageUrl: string | null;
  }>;
  professionals: ProfessionalDTO[];
}

export function toPublicBusinessDTO(
  business: Omit<PublicBusinessDTO, "maxServicesPerBooking" | "acceptsOnlinePayments" | "openDays"> & {
    maxServicesPerBooking?: number | null;
    mercadoPagoAccessToken?: string | null;
    acceptsOnlinePayments?: boolean;
    openDays?: number[];
    schedules?: Array<{ dayOfWeek: number }>;
  }
): PublicBusinessDTO {
  const { mercadoPagoAccessToken, maxServicesPerBooking, schedules, openDays, ...rest } = business;
  const resolvedOpenDays =
    openDays && openDays.length > 0
      ? openDays
      : schedules && schedules.length > 0
        ? Array.from(new Set(schedules.map((s) => s.dayOfWeek))).sort((a, b) => a - b)
        : [1, 2, 3, 4, 5, 6];
  return {
    ...rest,
    openDays: resolvedOpenDays,
    maxServicesPerBooking: maxServicesPerBooking ?? 1,
    acceptsOnlinePayments: business.acceptsOnlinePayments ?? Boolean(mercadoPagoAccessToken),
  };
}
