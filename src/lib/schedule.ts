import type {
  AppState,
  Appointment,
  Business,
  BusinessHours,
  StaffMember,
} from "@/types/app";

export const DEFAULT_HOURS: BusinessHours = {
  openDays: [1, 2, 3, 4, 5, 6],
  open: "09:00",
  close: "19:00",
  slotStepMin: 15,
  minNoticeMin: 60,
};

export const WEEKDAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function fromMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Día de la semana (0=Dom) de una fecha YYYY-MM-DD en hora local. */
export function dayOfWeek(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
}

export function getHours(business: Business | undefined): BusinessHours {
  return { ...DEFAULT_HOURS, ...(business?.hours ?? {}) };
}

export function isBusinessOpen(business: Business, date: string): boolean {
  return getHours(business).openDays.includes(dayOfWeek(date));
}

export function isStaffWorkingOn(member: StaffMember, date: string): boolean {
  if (!member.active) return false;
  if (member.daysOff?.includes(date)) return false;
  return member.workingDays.includes(dayOfWeek(date));
}

/** Personal que puede atender (excluye encargados sin agenda). */
export function bookableStaff(state: AppState, businessId: string) {
  return state.staff.filter(
    (s) => s.businessId === businessId && s.active && s.role !== "manager"
  );
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && aEnd > bStart;
}

export interface SlotQuery {
  businessId: string;
  date: string;
  time: string;
  durationMin: number;
  staffId?: string;
  /** Ignorar esta cita al revisar choques (para reprogramar). */
  excludeAppointmentId?: string;
}

/** Especialistas libres para un horario concreto. */
export function getAvailableStaff(state: AppState, q: SlotQuery): StaffMember[] {
  const business = state.businesses.find((b) => b.id === q.businessId);
  if (!business) return [];
  const hours = getHours(business);
  if (!hours.openDays.includes(dayOfWeek(q.date))) return [];

  const start = toMinutes(q.time);
  const end = start + q.durationMin;
  if (start < toMinutes(hours.open) || end > toMinutes(hours.close)) return [];

  const dayApts = state.appointments.filter(
    (a) =>
      a.businessId === q.businessId &&
      a.date === q.date &&
      a.status !== "cancelled" &&
      a.id !== q.excludeAppointmentId
  );

  return bookableStaff(state, q.businessId).filter((m) => {
    if (q.staffId && m.id !== q.staffId) return false;
    if (!isStaffWorkingOn(m, q.date)) return false;
    if (start < toMinutes(m.workStart) || end > toMinutes(m.workEnd)) return false;
    if (
      m.breakStart &&
      m.breakEnd &&
      overlaps(start, end, toMinutes(m.breakStart), toMinutes(m.breakEnd))
    )
      return false;
    return !dayApts.some(
      (a: Appointment) =>
        a.staffId === m.id &&
        overlaps(start, end, toMinutes(a.time), toMinutes(a.time) + a.durationMin)
    );
  });
}

export interface Slot {
  time: string;
  staff: StaffMember[];
}

/**
 * Horarios de un día según el horario del negocio, el paso configurado
 * y la duración del servicio. Si `onlyFuture`, respeta la anticipación mínima.
 */
export function getSlots(
  state: AppState,
  q: Omit<SlotQuery, "time"> & { onlyFuture?: boolean; now?: Date }
): Slot[] {
  const business = state.businesses.find((b) => b.id === q.businessId);
  if (!business) return [];
  const hours = getHours(business);
  if (!hours.openDays.includes(dayOfWeek(q.date))) return [];

  let minStart = toMinutes(hours.open);
  if (q.onlyFuture) {
    const now = q.now ?? new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    if (q.date < today) return [];
    if (q.date === today) {
      minStart = Math.max(
        minStart,
        now.getHours() * 60 + now.getMinutes() + hours.minNoticeMin
      );
    }
  }

  const slots: Slot[] = [];
  const step = Math.max(5, hours.slotStepMin);
  const close = toMinutes(hours.close);
  for (let t = toMinutes(hours.open); t + q.durationMin <= close; t += step) {
    if (t < minStart) continue;
    const time = fromMinutes(t);
    slots.push({ time, staff: getAvailableStaff(state, { ...q, time }) });
  }
  return slots;
}

/** Próximos N días (desde hoy) en que el negocio abre. */
export function nextOpenDates(business: Business, count: number, from = new Date()): string[] {
  const hours = getHours(business);
  const out: string[] = [];
  const d = new Date(from);
  for (let i = 0; out.length < count && i < 60; i++) {
    if (hours.openDays.includes(d.getDay())) {
      out.push(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
      );
    }
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export function formatDateLong(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const text = new Date(y, m - 1, d).toLocaleDateString("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}
