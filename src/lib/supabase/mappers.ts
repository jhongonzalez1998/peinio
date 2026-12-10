import type {
  Appointment,
  Business,
  BusinessHours,
  ClientProfile,
  LoyaltyConfig,
  PermissionKey,
  ServiceItem,
  StaffMember,
} from "@/types/app";
import { DEFAULT_HOURS } from "@/lib/schedule";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

const ALL_PERMS: PermissionKey[] = [
  "view_all_agendas",
  "manage_appointments",
  "manage_clients",
  "manage_loyalty",
  "view_finances",
  "manage_team",
];

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const hhmm = (t: string | null | undefined) => (t ? t.slice(0, 5) : undefined);

/** Fecha y hora local (YYYY-MM-DD, HH:mm) → ISO con zona horaria del navegador. */
export function toIso(date: string, time: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  return new Date(y, m - 1, d, h, mi).toISOString();
}

export function fromIso(iso: string): { date: string; time: string } {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return {
    date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
    time: `${p(d.getHours())}:${p(d.getMinutes())}`,
  };
}

export function businessFromRow(r: Row): Business {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    industry: r.industry,
    plan: r.plan,
    city: r.city ?? "",
    phone: r.phone ?? "",
    address: r.address ?? "",
    tagline: r.tagline ?? "",
    loyalty: r.loyalty as LoyaltyConfig,
    hours: { ...DEFAULT_HOURS, ...((r.hours as BusinessHours) ?? {}) },
    logoUrl: r.logo_url ?? undefined,
    trialEndsAt: r.trial_ends_at ?? undefined,
  };
}

export function staffFromRow(r: Row, businessId?: string): StaffMember {
  const perms = (r.permissions ?? {}) as Partial<Record<PermissionKey, boolean>>;
  const isOwner = r.role === "owner";
  return {
    id: r.id,
    businessId: r.business_id ?? businessId ?? "",
    name: r.name,
    role: r.role,
    roleLabel: r.role_label ?? "",
    specialty: r.specialty ?? "",
    avatarInitials: initials(r.name ?? "?"),
    avatarColor: r.avatar_color ?? "bg-blue-600 text-white",
    active: r.active ?? true,
    workingDays: r.working_days ?? [1, 2, 3, 4, 5, 6],
    workStart: hhmm(r.work_start) ?? "09:00",
    workEnd: hhmm(r.work_end) ?? "19:00",
    breakStart: hhmm(r.break_start),
    breakEnd: hhmm(r.break_end),
    daysOff: r.days_off ?? [],
    commissionPct: r.commission_pct != null ? Number(r.commission_pct) : 0,
    hasAccount: r.user_id !== undefined ? Boolean(r.user_id) : undefined,
    inviteToken: r.invite_token ?? undefined,
    permissions: Object.fromEntries(
      ALL_PERMS.map((k) => [k, isOwner ? true : Boolean(perms[k])])
    ) as Record<PermissionKey, boolean>,
  };
}

export function serviceFromRow(r: Row): ServiceItem {
  return {
    id: r.id,
    businessId: r.business_id,
    name: r.name,
    description: r.description ?? "",
    durationMin: r.duration_min,
    price: Number(r.price),
    category: r.category ?? "General",
    active: r.active,
  };
}

export function clientFromRow(r: Row): ClientProfile {
  return {
    id: r.id,
    businessId: r.business_id,
    name: r.name,
    phone: r.phone,
    notes: r.notes ?? "",
    visitsCount: r.visits_count ?? 0,
    stamps: r.stamps ?? 0,
    redeemedRewards: r.redeemed_rewards ?? 0,
    lastVisit: r.last_visit ?? "—",
    preferredStaffId: r.preferred_staff_id ?? undefined,
  };
}

export function appointmentFromRow(r: Row, client?: ClientProfile): Appointment {
  const { date, time } = fromIso(r.starts_at);
  const durationMin = Math.round(
    (new Date(r.ends_at).getTime() - new Date(r.starts_at).getTime()) / 60000
  );
  return {
    id: r.id,
    businessId: r.business_id,
    serviceId: r.service_id ?? "",
    staffId: r.staff_id,
    clientId: r.client_id ?? "",
    clientName: client?.name ?? r.client_name ?? "",
    clientPhone: client?.phone ?? "",
    date,
    time,
    durationMin,
    price: Number(r.price ?? 0),
    status: r.status,
    notes: r.notes ?? undefined,
    paymentMethod: r.payment_method ?? undefined,
    createdAt: r.created_at ?? undefined,
    reminderSentAt: r.reminder_sent_at ?? undefined,
    publicToken: r.public_token ?? undefined,
  };
}

export function staffToRow(m: Partial<StaffMember>): Row {
  const row: Row = {};
  if (m.name !== undefined) row.name = m.name;
  if (m.role !== undefined) row.role = m.role;
  if (m.roleLabel !== undefined) row.role_label = m.roleLabel;
  if (m.specialty !== undefined) row.specialty = m.specialty;
  if (m.avatarColor !== undefined) row.avatar_color = m.avatarColor;
  if (m.active !== undefined) row.active = m.active;
  if (m.workingDays !== undefined) row.working_days = m.workingDays;
  if (m.workStart !== undefined) row.work_start = m.workStart;
  if (m.workEnd !== undefined) row.work_end = m.workEnd;
  if ("breakStart" in m) row.break_start = m.breakStart || null;
  if ("breakEnd" in m) row.break_end = m.breakEnd || null;
  if (m.daysOff !== undefined) row.days_off = m.daysOff;
  if (m.commissionPct !== undefined) row.commission_pct = m.commissionPct;
  if (m.permissions !== undefined) row.permissions = m.permissions;
  return row;
}
