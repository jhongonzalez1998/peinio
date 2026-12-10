export type IndustryType = "barberia" | "peluqueria" | "estetica";

export type PlanId = "prueba_15" | "basico" | "pro" | "business";

export type PermissionKey =
  | "view_all_agendas"
  | "manage_appointments"
  | "manage_clients"
  | "manage_loyalty"
  | "view_finances"
  | "manage_team";

export type StaffRole = "owner" | "manager" | "specialist";

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled";

export interface IndustryPreset {
  id: IndustryType;
  label: string;
  businessExample: string;
  specialistSingular: string;
  specialistPlural: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  badgeBg: string;
  heroTagline: string;
  sampleServices: string[];
}

export interface PlanDefinition {
  id: PlanId;
  name: string;
  priceMonthly: number;
  trialDays?: number;
  priceSubtitle?: string;
  maxStaff: number | null; // null = ilimitado
  badge?: string;
  description: string;
  features: string[];
  includesLoyalty: boolean;
  includesCustomPermissions: boolean;
}

export interface StaffMember {
  id: string;
  businessId: string;
  name: string;
  role: StaffRole;
  roleLabel: string;
  specialty: string;
  avatarInitials: string;
  avatarColor: string;
  active: boolean;
  workingDays: number[]; // 0=Dom..6=Sab
  workStart: string; // "09:00"
  workEnd: string; // "19:00"
  permissions: Record<PermissionKey, boolean>;
  breakStart?: string; // "13:00" (opcional)
  breakEnd?: string; // "14:00"
  daysOff?: string[]; // fechas YYYY-MM-DD (vacaciones, permisos)
  commissionPct?: number; // % del servicio que gana el especialista
  hasAccount?: boolean; // modo nube: ya inicia sesión con su cuenta
  inviteToken?: string; // modo nube: código para unirse al negocio
}

export interface ServiceItem {
  id: string;
  businessId: string;
  name: string;
  description: string;
  durationMin: number;
  price: number;
  category: string;
  active: boolean;
}

export interface ClientProfile {
  id: string;
  businessId: string;
  name: string;
  phone: string;
  notes: string;
  visitsCount: number;
  stamps: number;
  redeemedRewards: number;
  lastVisit: string;
  preferredStaffId?: string;
}

export interface LoyaltyConfig {
  enabled: boolean;
  programName: string;
  stampsRequired: number;
  rewardTitle: string;
  cardTheme: "blue" | "obsidian" | "amber" | "rose" | "emerald";
  stampLabel: string;
}

export interface Appointment {
  id: string;
  businessId: string;
  serviceId: string;
  staffId: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  durationMin: number;
  price: number;
  status: AppointmentStatus;
  notes?: string;
  paymentMethod?: PaymentMethod;
  createdAt?: string; // ISO
  reminderSentAt?: string; // ISO
  publicToken?: string; // enlace público /cita/[token] (modo nube)
}

export type PaymentMethod = "efectivo" | "transferencia" | "tarjeta";

export interface BusinessHours {
  openDays: number[]; // 0=Dom..6=Sab
  open: string; // "09:00"
  close: string; // "19:00"
  slotStepMin: number; // cada cuántos minutos se ofrece un horario
  minNoticeMin: number; // anticipación mínima para reservar online
}

export interface Business {
  id: string;
  slug: string;
  name: string;
  industry: IndustryType;
  plan: PlanId;
  city: string;
  phone: string;
  address: string;
  tagline: string;
  loyalty: LoyaltyConfig;
  hours?: BusinessHours;
  logoUrl?: string;
  trialEndsAt?: string; // ISO
}

export interface AppState {
  businesses: Business[];
  staff: StaffMember[];
  services: ServiceItem[];
  clients: ClientProfile[];
  appointments: Appointment[];
  activeBusinessId: string;
  activeActorId: string;
}
