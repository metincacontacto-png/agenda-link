"use client";

import { useCallback, useMemo, useState } from "react";
import type { BusinessAppointmentDTO } from "@/features/businesses/contracts";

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

export function useAdminCalendar(appointments: BusinessAppointmentDTO[]) {
  const [currentWeekReference, setCurrentWeekReference] = useState(() => new Date());
  const weekDates = useMemo(() => getWeekDates(currentWeekReference), [currentWeekReference]);
  const hourSlots = [
    "08:30",
    "09:00", "09:30",
    "10:00", "10:30",
    "11:00", "11:30",
    "12:00", "12:30",
    "13:00", "13:30",
    "14:00", "14:30",
    "15:00", "15:30",
    "16:00", "16:30",
    "17:00", "17:30",
    "18:00", "18:30",
    "19:00", "19:30",
  ];

  const getAppointmentsForSlot = useCallback((date: Date, hour: string) => {
    const [slotHour, slotMinute = 0] = hour.split(":").map((v) => Number.parseInt(v, 10));
    const slotStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), slotHour, slotMinute, 0, 0).getTime();
    const slotEnd = slotStart + 30 * 60 * 1000;

    return appointments.filter((appointment) => {
      const appStart = new Date(appointment.dateTime).getTime();
      const duration = (appointment.service?.duration || 30) * 60 * 1000;
      const appEnd = appStart + duration;
      return slotStart < appEnd && slotEnd > appStart;
    });
  }, [appointments]);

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
    getAppointmentsForSlot,
    onPreviousWeek: () => moveWeek(-1),
    onNextWeek: () => moveWeek(1),
  };
}
