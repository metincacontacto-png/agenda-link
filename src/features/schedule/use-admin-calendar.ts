"use client";

import { useCallback, useMemo, useState } from "react";
import type { BusinessAppointmentDTO } from "@/features/businesses/contracts";
import { localMinuteToUtc } from "@/features/schedule/time";

export interface BusinessScheduleWindow {
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
}

function getWeekDates(referenceDate: Date) {
  const firstDate = new Date(referenceDate);
  const weekday = firstDate.getDay();
  firstDate.setDate(firstDate.getDate() + (weekday === 0 ? -6 : 1 - weekday));
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(firstDate);
    date.setDate(firstDate.getDate() + index);
    return date;
  });
}

function formatMinuteOfDay(minute: number): string {
  const h = Math.floor(minute / 60).toString().padStart(2, "0");
  const m = (minute % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

export function dateToYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getSlotUtcRange(date: Date, hour: string, timeZone: string): { startMs: number; endMs: number } {
  const [slotHour, slotMinute = 0] = hour.split(":").map((v) => Number.parseInt(v, 10));
  const minuteOfDay = slotHour * 60 + slotMinute;
  const startUtc = localMinuteToUtc(dateToYmd(date), minuteOfDay, timeZone);
  if (startUtc) {
    const startMs = startUtc.getTime();
    return { startMs, endMs: startMs + 30 * 60 * 1000 };
  }
  const fallbackStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), slotHour, slotMinute, 0, 0).getTime();
  return { startMs: fallbackStart, endMs: fallbackStart + 30 * 60 * 1000 };
}

export function useAdminCalendar(
  appointments: BusinessAppointmentDTO[],
  schedules?: BusinessScheduleWindow[],
  timeZone = "America/Santiago",
) {
  const [currentWeekReference, setCurrentWeekReference] = useState(() => new Date());
  const weekDates = useMemo(() => getWeekDates(currentWeekReference), [currentWeekReference]);

  const hourSlots = useMemo(() => {
    let minStart = 540; // 09:00
    let maxEnd = 1110;  // 18:30 -> last 30m slot 18:00
    if (schedules && schedules.length > 0) {
      minStart = Math.min(...schedules.map((s) => s.startMinute));
      maxEnd = Math.max(...schedules.map((s) => s.endMinute));
    }
    const firstSlot = Math.ceil(minStart / 30) * 30;
    const slots: string[] = [];
    for (let m = firstSlot; m + 30 <= maxEnd; m += 30) {
      slots.push(formatMinuteOfDay(m));
    }
    return slots.length > 0 ? slots : ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30", "18:00"];
  }, [schedules]);

  const isDayOpen = useCallback((date: Date) => {
    if (!schedules || schedules.length === 0) return date.getDay() !== 0;
    const dow = date.getDay();
    return schedules.some((s) => s.dayOfWeek === dow);
  }, [schedules]);

  const isSlotWithinSchedule = useCallback((date: Date, hour: string) => {
    if (!schedules || schedules.length === 0) return date.getDay() !== 0;
    const dow = date.getDay();
    const [h, m = 0] = hour.split(":").map((v) => Number.parseInt(v, 10));
    const slotStartMin = h * 60 + m;
    const slotEndMin = slotStartMin + 30;
    return schedules.some(
      (s) => s.dayOfWeek === dow && slotStartMin >= s.startMinute && slotEndMin <= s.endMinute,
    );
  }, [schedules]);

  const getAppointmentsForSlot = useCallback((date: Date, hour: string) => {
    const { startMs: slotStart, endMs: slotEnd } = getSlotUtcRange(date, hour, timeZone);

    return appointments.filter((appointment) => {
      if (appointment.status === "CANCELLED") return false;
      const appStart = new Date(appointment.dateTime).getTime();
      const duration = (appointment.service?.duration || 30) * 60 * 1000;
      const appEnd = appStart + duration;
      return slotStart < appEnd && slotEnd > appStart;
    });
  }, [appointments, timeZone]);

  const moveWeek = useCallback((offset: number) => {
    setCurrentWeekReference((current) => {
      const next = new Date(current);
      next.setDate(next.getDate() + offset * 7);
      return next;
    });
  }, []);

  const weekRangeLabel = useMemo(() => {
    const first = weekDates[0];
    const last = weekDates[6];
    const options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
    return `${first.toLocaleDateString("es-ES", options)} - ${last.toLocaleDateString("es-ES", options)}, ${first.getFullYear()}`;
  }, [weekDates]);

  return {
    weekDates,
    hourSlots,
    weekRangeLabel,
    isDayOpen,
    isSlotWithinSchedule,
    getAppointmentsForSlot,
    onPreviousWeek: () => moveWeek(-1),
    onNextWeek: () => moveWeek(1),
  };
}
