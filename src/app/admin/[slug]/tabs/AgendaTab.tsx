"use client";

import { useEffect, useState } from "react";
import type { BusinessAppointmentDTO } from "@/features/businesses/contracts";
import { getSlotUtcRange } from "@/features/schedule/use-admin-calendar";
import styles from "../admin.module.css";

interface AgendaTabProps {
  businessCurrency: string;
  timeZone: string;
  minNoticeHours: number;
  weekDates: Date[];
  hourSlots: string[];
  weekRangeLabel: string;
  isDayOpen: (date: Date) => boolean;
  isSlotWithinSchedule: (date: Date, hour: string) => boolean;
  getAppointmentsForSlot: (date: Date, hour: string) => BusinessAppointmentDTO[];
  formatPrice: (price: number, currency: string) => string;
  onPreviousWeek: () => void;
  onNextWeek: () => void;
  onOpenScheduleBlocks?: () => void;
  scheduleBlocks: Array<{ id: string; startsAt: string; endsAt: string; reason: string | null }>;
  onBlockSlot: (date: Date, hour: string) => Promise<void> | void;
  onUnblockSlot: (blockId: string) => Promise<void> | void;
}

export default function AgendaTab({
  businessCurrency,
  timeZone,
  minNoticeHours,
  weekDates,
  hourSlots,
  weekRangeLabel,
  isDayOpen,
  isSlotWithinSchedule,
  getAppointmentsForSlot,
  formatPrice,
  onPreviousWeek,
  onNextWeek,
  onOpenScheduleBlocks,
  scheduleBlocks = [],
  onBlockSlot,
  onUnblockSlot,
}: AgendaTabProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  const minNoticeCutoffMs = nowMs + minNoticeHours * 60 * 60 * 1000;

  const getBlockForSlot = (date: Date, hour: string) => {
    const { startMs: slotStart, endMs: slotEnd } = getSlotUtcRange(date, hour, timeZone);

    return scheduleBlocks.find((block) => {
      const blockStart = new Date(block.startsAt).getTime();
      const blockEnd = new Date(block.endsAt).getTime();
      if (Number.isNaN(blockStart) || Number.isNaN(blockEnd)) return false;
      return slotStart < blockEnd && slotEnd > blockStart;
    });
  };
  return (
    <section className={styles.glassCard} style={{ padding: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <h2 style={{ fontSize: "16px", fontWeight: "700", margin: 0 }}>Agenda de Turnos</h2>
          {onOpenScheduleBlocks && (
            <button
              type="button"
              onClick={onOpenScheduleBlocks}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                padding: "6px 12px",
                fontSize: "12px",
                fontWeight: "600",
                color: "#0f172a",
                cursor: "pointer",
                boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
              }}
            >
              <span>⛔</span> Bloquear Día u Horario
            </button>
          )}
          {minNoticeHours > 0 && (
            <span
              title="Los horarios dentro de esta ventana no se muestran disponibles para reservas online"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                fontSize: "11px",
                fontWeight: "600",
                color: "#b45309",
                background: "rgba(254, 243, 199, 0.5)",
                border: "1px solid rgba(217, 119, 6, 0.25)",
                borderRadius: "999px",
                padding: "4px 10px",
              }}
            >
              Anticipación mínima: {minNoticeHours} h
            </span>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button onClick={onPreviousWeek} className={styles.navItemActive} style={{ width: "32px", height: "32px", padding: 0, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "8px", fontWeight: "bold", border: "none", cursor: "pointer" }}>
            &lt;
          </button>
          <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--foreground)", minWidth: "150px", textAlign: "center" }}>
            {weekRangeLabel}
          </span>
          <button onClick={onNextWeek} className={styles.navItemActive} style={{ width: "32px", height: "32px", padding: 0, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "8px", fontWeight: "bold", border: "none", cursor: "pointer" }}>
            &gt;
          </button>
        </div>
      </div>

      <div className={styles.calendarWrapper}>
        <table className={styles.calendarTable}>
          <thead>
            <tr>
              <th className={styles.calendarTimeHeaderCell}>Hora</th>
              {weekDates.map((date, index) => {
                const dayName = date.toLocaleDateString("es-ES", { weekday: "short" });
                const dayNumber = date.getDate();
                const isToday = new Date().toDateString() === date.toDateString();
                const open = isDayOpen(date);
                return (
                  <th key={index} className={styles.calendarHeaderCell} style={isToday ? { color: "var(--primary)", borderBottomColor: "var(--primary)" } : !open ? { opacity: 0.65 } : {}}>
                    <span style={{ display: "block", textTransform: "capitalize", fontSize: "10px", color: "var(--text-secondary)" }}>{dayName}</span>
                    <span style={{ fontSize: "16px", fontWeight: "800", display: "block" }}>{dayNumber}</span>
                    {!open && <span className={styles.calendarDayClosedPill}>Cerrado</span>}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {hourSlots.map((hour, rowIndex) => (
              <tr key={rowIndex} className={styles.calendarRow}>
                <td className={styles.calendarTimeCell}>{hour}</td>
                {weekDates.map((date, columnIndex) => {
                  const appointments = getAppointmentsForSlot(date, hour);
                  const block = getBlockForSlot(date, hour);
                  const withinSchedule = isSlotWithinSchedule(date, hour);
                  const { startMs: slotStartMs } = getSlotUtcRange(date, hour, timeZone);
                  const isPast = slotStartMs <= nowMs;
                  const isWithinNotice = !isPast && minNoticeHours > 0 && slotStartMs <= minNoticeCutoffMs;

                  return (
                    <td key={columnIndex} className={styles.calendarCell}>
                      {appointments.length > 0 ? (
                        appointments.map((appointment) => {
                          const isPaid = appointment.paymentStatus === "PAID";
                          const appDate = new Date(appointment.dateTime);
                          const timeStr = appDate.toLocaleTimeString("es-CL", {
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: false,
                            timeZone,
                          });
                          return (
                            <div key={appointment.id} className={`${styles.appointmentBlock} ${isPaid ? styles.appointmentBlockPaid : ""}`}>
                              <div className={styles.appointmentTimeBadge}>
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                                  <circle cx="12" cy="12" r="10" />
                                  <polyline points="12 6 12 12 16 14" />
                                </svg>
                                {timeStr} hrs
                              </div>
                              <div className={styles.appointmentClientName}>{appointment.clientName}</div>
                              <div className={styles.appointmentServiceName}>{appointment.service?.name}</div>
                              <div className={`${styles.appointmentPriceBadge} ${isPaid ? styles.appointmentPriceBadgePaid : ""}`} style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                                {isPaid && (
                                  <svg className={styles.badgeIcon} style={{ width: "10px", height: "10px", marginRight: 0 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="20 6 9 17 4 12" />
                                  </svg>
                                )}
                                {formatPrice(appointment.paymentAmount || appointment.service?.price || 0, businessCurrency)}
                              </div>
                            </div>
                          );
                        })
                      ) : block ? (
                        <div className={styles.calendarBlockCard}>
                          <div>
                            <div className={styles.calendarBlockTitle}>
                              <span>🔴</span>
                              <span>Ocupado (Bloqueado)</span>
                            </div>
                            {block.reason && (
                              <div className={styles.calendarBlockReason} title={block.reason}>
                                {block.reason}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            className={styles.calendarUnblockBtn}
                            onClick={(e) => {
                              e.stopPropagation();
                              void onUnblockSlot(block.id);
                            }}
                          >
                            🔓 Desbloquear
                          </button>
                        </div>
                      ) : !withinSchedule ? (
                        <div className={styles.calendarClosedSlot} title="Fuera del horario de atención configurado">
                          Cerrado
                        </div>
                      ) : isPast ? (
                        <div className={styles.calendarClosedSlot} title="Horario ya transcurrido">
                          Pasado
                        </div>
                      ) : isWithinNotice ? (
                        <div
                          className={styles.calendarNoticeSlot}
                          title={`No disponible para reservas online por tu anticipación mínima de ${minNoticeHours} h`}
                        >
                          Anticipación (&lt;{minNoticeHours}h)
                        </div>
                      ) : (
                        <button
                          type="button"
                          className={styles.calendarAddBlockBtn}
                          title={`Bloquear horario de las ${hour} hrs (30 min)`}
                          onClick={() => {
                            if (window.confirm(`¿Bloquear el turno de las ${hour} hrs (30 min) para que no esté disponible a los clientes?`)) {
                              void onBlockSlot(date, hour);
                            }
                          }}
                        >
                          + Bloquear
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
