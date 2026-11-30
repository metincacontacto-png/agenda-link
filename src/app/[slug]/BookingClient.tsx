"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "./page.module.css";
import BookingContactModal from "@/components/BookingContactModal";
import type { PublicBusinessDTO } from "@/features/booking/public-business-dto";
import { dateStringAtTimeZone } from "@/features/schedule/time";
import BookingFlow from "./components/BookingFlow";
import PublicLanding from "./components/PublicLanding";
import PublicSecretaryChat from "./components/PublicSecretaryChat";
import { FEATURES } from "@/lib/features";

type Professional = PublicBusinessDTO["professionals"][number];
type Service = PublicBusinessDTO["services"][number];

export default function BookingClient({
  slug,
  initialBusinessName,
}: {
  slug: string;
  initialBusinessName?: string;
}) {
  const [business, setBusiness] = useState<PublicBusinessDTO | null>(null);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [selectedServices, setSelectedServices] = useState<Service[]>([]);
  const [selectedProfessional, setSelectedProfessional] = useState<Professional | null>(null);
  const [selectedDate, setSelectedDate] = useState(() => dateStringAtTimeZone(new Date(), "America/Santiago"));
  const [selectedTime, setSelectedTime] = useState("");
  const [slots, setSlots] = useState<string[]>([]);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [serviceLimitWarning, setServiceLimitWarning] = useState<string | null>(null);
  const initializedBusinessTimeZone = useRef(false);
  const initializedServices = useRef(false);
  const userInteractedWithDate = useRef(false);

  const selectedService = selectedServices[0] || null;
  const totalPrice = selectedServices.reduce((acc, s) => acc + s.price, 0);
  const selectedServiceIdsKey = selectedServices.map((s) => s.id).join(",");

  const [loading, setLoading] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [showBookingContact, setShowBookingContact] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [refreshIndex, setRefreshIndex] = useState(0);
  const [savedContactInfo, setSavedContactInfo] = useState({
    name: "",
    phone: "",
    email: "",
  });
  const [viewMode, setViewMode] = useState<"landing" | "booking">(() => {
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      const hash = window.location.hash.toLowerCase();
      if (
        searchParams.get("reservar") === "1" ||
        searchParams.get("reservar") === "true" ||
        searchParams.get("agendar") === "1" ||
        searchParams.get("agendar") === "true" ||
        searchParams.get("horario") === "1" ||
        searchParams.get("horarios") === "1" ||
        searchParams.get("book") === "1" ||
        hash === "#reservar" ||
        hash === "#horarios" ||
        hash === "#agendar"
      ) {
        return "booking";
      }
    }
    return "landing";
  });

  // Escuchar cambios de hash o navegación directa al horario
  useEffect(() => {
    if (typeof window === "undefined") return;
    const checkDirectBooking = () => {
      const searchParams = new URLSearchParams(window.location.search);
      const hash = window.location.hash.toLowerCase();
      if (
        searchParams.get("reservar") === "1" ||
        searchParams.get("reservar") === "true" ||
        searchParams.get("agendar") === "1" ||
        searchParams.get("agendar") === "true" ||
        searchParams.get("horario") === "1" ||
        searchParams.get("horarios") === "1" ||
        searchParams.get("book") === "1" ||
        hash === "#reservar" ||
        hash === "#horarios" ||
        hash === "#agendar"
      ) {
        setViewMode("booking");
      }
    };
    checkDirectBooking();
    window.addEventListener("hashchange", checkDirectBooking);
    return () => window.removeEventListener("hashchange", checkDirectBooking);
  }, []);

  useEffect(() => {
    if (!slug) return;
    let isCancelled = false;

    async function loadData() {
      setLoadingSlots(true);
      try {
        const query = new URLSearchParams({ slug, date: selectedDate });
        if (selectedServices.length > 0 && selectedProfessional?.id) {
          query.set("serviceIds", selectedServices.map((s) => s.id).join(","));
          query.set("serviceId", selectedServices[0].id);
          query.set("professionalId", selectedProfessional.id);
        } else if (typeof window !== "undefined") {
          const sp = new URLSearchParams(window.location.search);
          const pServices = sp.get("serviceIds") || sp.get("serviceId");
          const pProf = sp.get("professionalId");
          if (pServices) query.set("serviceIds", pServices);
          if (pProf) query.set("professionalId", pProf);
        }
        const res = await fetch(`/api/availability?${query.toString()}`);
        if (!res.ok) {
          if (res.status === 404) {
            const errData = await res.json().catch(() => null);
            if (isCancelled) return;
            if (errData?.error === "Negocio no encontrado") {
              setBusiness(null);
            } else {
              setSlots([]);
              setBookedSlots([]);
            }
          } else {
            if (isCancelled) return;
            setSlots([]);
            setBookedSlots([]);
          }
          return;
        }
        const data = await res.json();
        if (isCancelled) return;

        setBusiness(data.business);
        setSlots(data.availableSlots || []);
        setBookedSlots(data.bookedSlots || []);
        if (!initializedBusinessTimeZone.current) {
          setSelectedDate(dateStringAtTimeZone(new Date(), data.business?.timezone || "America/Santiago"));
          initializedBusinessTimeZone.current = true;
        }
        const bizProfs = data.business?.professionals || [];
        setProfessionals(bizProfs);

        if (bizProfs.length > 0 && !selectedProfessional) {
          setSelectedProfessional(bizProfs[0]);
        }
        if (!initializedServices.current && data.business?.services?.length > 0) {
          const searchParams = typeof window !== "undefined"
            ? new URLSearchParams(window.location.search)
            : null;
          const paramServiceIds = searchParams?.get("serviceIds")?.split(",").map((id) => id.trim()).filter(Boolean);
          const paramServiceId = searchParams?.get("serviceId");

          let initialServices: Service[] = [];
          if (paramServiceIds && paramServiceIds.length > 0) {
            initialServices = data.business.services.filter((s: Service) => paramServiceIds.includes(s.id));
          } else if (paramServiceId) {
            const matched = data.business.services.find((s: Service) => s.id === paramServiceId);
            if (matched) initialServices = [matched];
          }
          if (initialServices.length === 0 && data.business.services.length > 0) {
            initialServices = [data.business.services[0]];
          }
          setSelectedServices(initialServices);
          initializedServices.current = true;
        }
        if (!userInteractedWithDate.current && data.availableSlots?.length === 0 && data.nextAvailableDate) {
          setSelectedDate(data.nextAvailableDate);
        }
      } catch (err) {
        if (isCancelled) return;
        console.error(err);
        setSlots([]);
        setBookedSlots([]);
      } finally {
        if (!isCancelled) {
          setLoading(false);
          setLoadingSlots(false);
        }
      }
    }

    loadData();
    return () => {
      isCancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, selectedDate, selectedServiceIdsKey, selectedProfessional?.id, refreshIndex]);

  const handleToggleService = (service: Service) => {
    setSelectedTime("");
    setServiceLimitWarning(null);
    const isSelected = selectedServices.some((s) => s.id === service.id);
    const maxServices = business?.maxServicesPerBooking ?? 1;

    if (isSelected) {
      if (selectedServices.length <= 1) {
        return;
      }
      setSelectedServices((prev) => prev.filter((s) => s.id !== service.id));
    } else {
      if (maxServices === 1) {
        setSelectedServices([service]);
      } else if (selectedServices.length < maxServices) {
        setSelectedServices((prev) => [...prev, service]);
      } else {
        setServiceLimitWarning(`Has alcanzado el límite de ${maxServices} servicios por cita`);
      }
    }
  };

  const handleBookClick = () => {
    if (selectedServices.length === 0 || !selectedProfessional || !selectedDate || !selectedTime) return;
    setModalError(null);
    setShowBookingContact(true);
  };

  const handleBookingSubmit = async (
    clientName: string,
    clientWhatsApp: string,
    clientEmail: string,
    paymentChoice: "mercadopago" | "local" = "mercadopago"
  ) => {
    if (selectedServices.length === 0 || !selectedProfessional) return;
    setSavedContactInfo({ name: clientName, phone: clientWhatsApp, email: clientEmail });
    setSubmitting(true);
    setModalError(null);

    try {
      const payload = {
        slug,
        serviceId: selectedServices[0].id,
        serviceIds: selectedServices.map((s) => s.id),
        professionalId: selectedProfessional.id,
        clientName,
        clientWhatsApp,
        clientEmail,
        date: selectedDate,
        time: selectedTime,
      };

      if (paymentChoice === "mercadopago" && FEATURES.pagosOnline) {
        const res = await fetch("/api/payments/mercadopago/preference", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const result = await res.json();
        if (res.ok && result.success && (result.initPoint || result.sandboxInitPoint)) {
          setShowBookingContact(false);
          const redirectUrl = result.initPoint || result.sandboxInitPoint;
          window.location.href = redirectUrl;
          return;
        } else {
          const errMsg = result.error || "No se pudo conectar con Mercado Pago. Intenta nuevamente o elige pagar en el local.";
          setModalError(errMsg);
          if (res.status === 409 || errMsg.includes("disponible") || errMsg.includes("anticipación")) {
            setRefreshIndex((prev) => prev + 1);
          }
          setSubmitting(false);
          return;
        }
      }

      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (result.success && result.appointment) {
        setShowBookingContact(false);
        window.location.href = `/${slug}/success?appId=${result.appointment.id}`;
      } else {
        const errMsg = result.error || "Error al agendar la cita. Por favor intenta de nuevo.";
        setModalError(errMsg);
        if (res.status === 409 || errMsg.includes("disponible") || errMsg.includes("anticipación")) {
          setRefreshIndex((prev) => prev + 1);
        }
      }
    } catch (err) {
      console.error(err);
      setModalError("Error de conexión al agendar la cita. Por favor revisa tu conexión e inténtalo otra vez.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangeTimeFromModal = () => {
    setShowBookingContact(false);
    setSelectedTime("");
    setModalError(null);
    setRefreshIndex((prev) => prev + 1);
  };

  const formatPrice = (price: number, currency: string) => {
    if (currency === "CLP") {
      return `$${price.toLocaleString("es-CL")}`;
    } else if (currency === "MXN") {
      return `$${price.toLocaleString("es-MX")} MXN`;
    }
    return `$${price.toFixed(2)} USD`;
  };

  const isDemo = slug === "valentina";

  if (loading) {
    return (
      <main className={styles.container}>
        {isDemo && (
          <div
            style={{
              background: "#fef3c7",
              color: "#92400e",
              border: "1px solid #fde68a",
              padding: "10px 16px",
              textAlign: "center",
              fontWeight: 700,
              fontSize: "13.5px",
              borderRadius: "10px",
              marginBottom: "16px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            ⚠️ Negocio de demostración — las reservas no son reales
          </div>
        )}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            minHeight: "50vh",
            color: "var(--text-secondary)",
            fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
          }}
        >
          Cargando {initialBusinessName || "agenda"}...
        </div>
      </main>
    );
  }

  if (!business) {
    return (
      <main className={styles.container}>
        <div className={styles.notFound}>
          <h1 style={{ fontSize: "24px", fontWeight: "800", marginBottom: "8px" }}>Negocio no encontrado</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "14px" }}>
            El enlace que ingresaste no corresponde a un negocio registrado o está temporalmente inactivo.
          </p>
          <Link href="/" className={styles.btn}>Ir al Inicio</Link>
        </div>
      </main>
    );
  }

  return (
    <main className={viewMode === "landing" ? styles.landingMainWrapper : styles.container}>
      {isDemo && (
        <div
          style={{
            background: "#fef3c7",
            color: "#92400e",
            border: "1px solid #fde68a",
            padding: "10px 16px",
            textAlign: "center",
            fontWeight: 700,
            fontSize: "13.5px",
            borderRadius: "10px",
            marginBottom: "16px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          ⚠️ Negocio de demostración — las reservas no son reales
        </div>
      )}

      {viewMode === "landing" ? (
        <PublicLanding
          business={business}
          formatPrice={formatPrice}
          onStartBooking={(service) => {
            if (service) {
              setSelectedServices([service]);
              initializedServices.current = true;
            }
            setViewMode("booking");
          }}
        />
      ) : (
        <BookingFlow
          slug={slug}
          business={business}
          professionals={professionals}
          selectedServices={selectedServices}
          selectedService={selectedService}
          serviceLimitWarning={serviceLimitWarning}
          selectedProfessional={selectedProfessional}
          selectedDate={selectedDate}
          selectedTime={selectedTime}
          slots={slots}
          bookedSlots={bookedSlots}
          loadingSlots={loadingSlots}
          submitting={submitting}
          formatPrice={formatPrice}
          onBackToLanding={() => setViewMode("landing")}
          onToggleService={handleToggleService}
          onSelectService={handleToggleService}
          onSelectProfessional={(professional) => {
            setSelectedProfessional(professional);
            setSelectedTime("");
          }}
          onSelectDate={(date) => {
            userInteractedWithDate.current = true;
            setSelectedDate(date);
            setSelectedTime("");
          }}
          onSelectTime={setSelectedTime}
          onBook={handleBookClick}
        />
      )}

      {showBookingContact && (
        <BookingContactModal
          businessName={business.name}
          isDemo={isDemo}
          acceptsOnlinePayments={Boolean(business.acceptsOnlinePayments)}
          servicePrice={totalPrice}
          cancellationPolicy={business.cancellationPolicy}
          submitting={submitting}
          initialName={savedContactInfo.name}
          initialPhone={savedContactInfo.phone}
          initialEmail={savedContactInfo.email}
          errorMessage={modalError || undefined}
          onClose={() => {
            setShowBookingContact(false);
            setModalError(null);
          }}
          onChangeTime={handleChangeTimeFromModal}
          onSubmit={handleBookingSubmit}
        />
      )}

      {FEATURES.linkiIA && (
        <PublicSecretaryChat
          slug={slug}
          business={business}
          isBookingFlow={viewMode === "booking"}
          onStartBooking={(srv) => {
            if (srv) {
              setSelectedServices([srv]);
              initializedServices.current = true;
            }
            setViewMode("booking");
          }}
        />
      )}
    </main>
  );
}
