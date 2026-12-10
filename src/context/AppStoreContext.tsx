"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Appointment,
  AppointmentStatus,
  AppState,
  Business,
  BusinessHours,
  ClientProfile,
  IndustryType,
  LoyaltyConfig,
  PaymentMethod,
  PermissionKey,
  PlanId,
  ServiceItem,
  StaffMember,
  StaffRole,
} from "@/types/app";
import {
  createInitialState,
  formatLocalDate,
  INDUSTRY_PRESETS,
  PLAN_DEFINITIONS,
} from "@/data/seed";
import { getAvailableStaff, getSlots, Slot } from "@/lib/schedule";
import { cloudEnabled, getSupabase } from "@/lib/supabase/client";
import * as cloud from "@/lib/supabase/cloud";

export type StoreMode = "demo" | "cloud";
export type CloudStatus =
  | "disabled" // sin .env.local
  | "checking" // revisando sesión
  | "signed-out"
  | "loading"
  | "ready"
  | "no-business" // con sesión pero sin negocio creado
  | "error";

function uid(prefix: string): string {
  // En la nube los ids son UUID; en demo mantenemos prefijos legibles
  return mode === "cloud" && typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${prefix}-${Date.now()}`;
}

const STORAGE_KEY = "peinio_prototype_v4";

interface CreateBusinessInput {
  name: string;
  industry: IndustryType;
  plan: PlanId;
  city: string;
  phone: string;
  ownerName: string;
  firstServiceName: string;
  firstServicePrice: number;
  firstServiceDuration: number;
}

interface AddStaffInput {
  businessId: string;
  name: string;
  role: StaffRole;
  roleLabel: string;
  specialty: string;
  permissions: Record<PermissionKey, boolean>;
}

interface CreateAppointmentInput {
  businessId: string;
  serviceId: string;
  staffId: string;
  clientName: string;
  clientPhone: string;
  date: string;
  time: string;
  notes?: string;
}

interface AddServiceInput {
  businessId: string;
  name: string;
  description: string;
  durationMin: number;
  price: number;
  category: string;
}

interface AppStoreContextValue {
  state: AppState;
  hydrated: boolean;
  activeBusiness: Business;
  activeActor: StaffMember;
  setActiveBusiness: (businessId: string) => void;
  setActiveActor: (staffId: string) => void;
  createBusiness: (input: CreateBusinessInput) => Business;
  updateBusinessPlan: (businessId: string, plan: PlanId) => void;
  updateLoyaltyConfig: (businessId: string, loyalty: LoyaltyConfig) => void;
  addStaffMember: (input: AddStaffInput) => { ok: boolean; error?: string };
  toggleStaffPermission: (staffId: string, permission: PermissionKey) => void;
  toggleStaffActive: (staffId: string) => void;
  addService: (input: AddServiceInput) => void;
  toggleServiceActive: (serviceId: string) => void;
  createAppointment: (
    input: CreateAppointmentInput
  ) => { appointment: Appointment; client: ClientProfile };
  updateAppointmentStatus: (
    appointmentId: string,
    status: AppointmentStatus
  ) => void;
  addStampToClient: (clientId: string) => void;
  redeemClientReward: (clientId: string) => { ok: boolean; error?: string };
  getAvailableStaffForSlot: (
    businessId: string,
    date: string,
    time: string,
    durationMin: number,
    excludeAppointmentId?: string
  ) => StaffMember[];
  getSlotsForDate: (opts: {
    businessId: string;
    date: string;
    durationMin: number;
    staffId?: string;
    excludeAppointmentId?: string;
    onlyFuture?: boolean;
  }) => Slot[];
  updateBusinessHours: (businessId: string, hours: BusinessHours) => void;
  updateBusinessInfo: (
    businessId: string,
    patch: Partial<Pick<Business, "name" | "phone" | "address" | "city" | "tagline">>
  ) => void;
  updateStaffSchedule: (
    staffId: string,
    patch: Partial<
      Pick<
        StaffMember,
        | "workingDays"
        | "workStart"
        | "workEnd"
        | "breakStart"
        | "breakEnd"
        | "daysOff"
        | "commissionPct"
      >
    >
  ) => void;
  updateClientNotes: (clientId: string, notes: string) => void;
  rescheduleAppointment: (
    appointmentId: string,
    date: string,
    time: string,
    staffId?: string
  ) => { ok: boolean; error?: string };
  setAppointmentPayment: (appointmentId: string, method: PaymentMethod) => void;
  markReminderSent: (appointmentId: string) => void;
  resetDemoData: () => void;
  mode: StoreMode;
  cloudStatus: CloudStatus;
  cloudUserEmail: string | null;
  cloudError: string | null;
  syncError: string | null;
  clearSyncError: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    redirectPath?: string
  ) => Promise<{ needsConfirmation: boolean }>;
  acceptInvite: (token: string) => Promise<void>;
  uploadBusinessLogo: (file: File) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  reloadCloud: () => Promise<void>;
  createBusinessCloud: (input: CreateBusinessInput) => Promise<void>;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_COLORS = [
  "bg-blue-600 text-white",
  "bg-sky-500 text-zinc-950",
  "bg-indigo-500 text-white",
  "bg-emerald-500 text-zinc-950",
  "bg-rose-500 text-white",
  "bg-amber-500 text-zinc-950",
];

const SERVER_SNAPSHOT: AppState = createInitialState();
let clientSnapshot: AppState | null = null;
let cloudSnapshot: AppState | null = null;
let mode: StoreMode = "demo";
const listeners = new Set<() => void>();

function subscribeStore(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getClientSnapshot(): AppState {
  if (mode === "cloud" && cloudSnapshot) return cloudSnapshot;
  if (clientSnapshot !== null) return clientSnapshot;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as AppState;
      if (parsed?.businesses?.length && parsed?.staff?.length) {
        clientSnapshot = parsed;
        return clientSnapshot;
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  clientSnapshot = createInitialState();
  return clientSnapshot;
}

function getServerSnapshot(): AppState {
  return SERVER_SNAPSHOT;
}

function subscribeHydration() {
  return () => {};
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(
    subscribeStore,
    getClientSnapshot,
    getServerSnapshot
  );
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false
  );

  const setState = (updater: AppState | ((prev: AppState) => AppState)) => {
    const current = getClientSnapshot();
    const next = typeof updater === "function" ? updater(current) : updater;
    if (mode === "cloud") {
      cloudSnapshot = next;
    } else {
      clientSnapshot = next;
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
    }
    listeners.forEach((fn) => fn());
  };

  /* ---------- Modo nube (Supabase) ---------- */
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>(
    cloudEnabled ? "checking" : "disabled"
  );
  const [cloudUserEmail, setCloudUserEmail] = useState<string | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [currentMode, setCurrentMode] = useState<StoreMode>(mode);

  const applyMode = (m: StoreMode, snap: AppState | null) => {
    mode = m;
    cloudSnapshot = snap;
    setCurrentMode(m);
    listeners.forEach((fn) => fn());
  };

  const loadCloud = useCallback(async (userId: string) => {
    setCloudStatus("loading");
    try {
      const ws = await cloud.loadWorkspace(userId);
      if (!ws) {
        applyMode("demo", null);
        setCloudStatus("no-business");
        return;
      }
      applyMode("cloud", ws);
      setCloudError(null);
      setCloudStatus("ready");
    } catch (e) {
      setCloudError(cloud.friendlyError(e));
      setCloudStatus("error");
    }
  }, []);

  useEffect(() => {
    const client = getSupabase();
    if (!client) return;
    let cancelled = false;
    client.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      const user = data.session?.user;
      setCloudUserEmail(user?.email ?? null);
      if (user) loadCloud(user.id);
      else setCloudStatus("signed-out");
    });
    const { data: sub } = client.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        setCloudUserEmail(session?.user?.email ?? null);
        if (session?.user) loadCloud(session.user.id);
        else {
          applyMode("demo", null);
          setCloudStatus("signed-out");
        }
      }
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [loadCloud]);

  const reloadCloud = async () => {
    const client = getSupabase();
    const { data } = (await client?.auth.getUser()) ?? { data: { user: null } };
    if (data.user) await loadCloud(data.user.id);
  };

  /** Ejecuta una escritura en Supabase; si falla, avisa y recarga desde la nube. */
  const sync = (op: () => Promise<unknown>) => {
    if (mode !== "cloud") return;
    op().catch((e) => {
      setSyncError(cloud.friendlyError(e));
      reloadCloud();
    });
  };

  const activeBusiness =
    state.businesses.find((b) => b.id === state.activeBusinessId) ||
    state.businesses[0];

  const businessStaff = state.staff.filter(
    (s) => s.businessId === activeBusiness.id
  );
  const activeActor =
    businessStaff.find((s) => s.id === state.activeActorId) ||
    businessStaff[0] ||
    state.staff[0];

  const setActiveBusiness = (businessId: string) => {
    setState((prev) => {
      const firstStaff =
        prev.staff.find((s) => s.businessId === businessId && s.role === "owner") ||
        prev.staff.find((s) => s.businessId === businessId);
      return {
        ...prev,
        activeBusinessId: businessId,
        activeActorId: firstStaff ? firstStaff.id : prev.activeActorId,
      };
    });
  };

  const setActiveActor = (staffId: string) => {
    setState((prev) => ({
      ...prev,
      activeActorId: staffId,
    }));
  };

  const createBusiness = (input: CreateBusinessInput): Business => {
    const id = uid("biz");
    const baseSlug = slugify(input.name) || "mi-negocio";
    const slugExists = state.businesses.some((b) => b.slug === baseSlug);
    const slug = slugExists ? `${baseSlug}-${Math.floor(Math.random() * 90 + 10)}` : baseSlug;
    const preset = INDUSTRY_PRESETS[input.industry];

    const newBusiness: Business = {
      id,
      slug,
      name: input.name.trim(),
      industry: input.industry,
      plan: input.plan,
      city: input.city.trim() || "Ciudad",
      phone: input.phone.trim(),
      address: "Dirección principal",
      tagline: preset.heroTagline,
      loyalty: {
        enabled: (PLAN_DEFINITIONS[input.plan] || PLAN_DEFINITIONS.prueba_15)
          .includesLoyalty,
        programName: `Club ${input.name.trim()}`,
        stampsRequired: 6,
        rewardTitle: "1 servicio clásico gratis",
        cardTheme:
          input.industry === "peluqueria"
            ? "rose"
            : input.industry === "estetica"
              ? "emerald"
              : "blue",
        stampLabel: "Visita",
      },
    };

    const ownerId = uid("staff");
    const ownerMember: StaffMember = {
      id: ownerId,
      businessId: id,
      name: input.ownerName.trim() || "Administrador",
      role: "owner",
      roleLabel: `Dueño & ${preset.specialistSingular}`,
      specialty: "Atención general",
      avatarInitials: getInitials(input.ownerName || "AD"),
      avatarColor: AVATAR_COLORS[0],
      active: true,
      workingDays: [1, 2, 3, 4, 5, 6],
      workStart: "09:00",
      workEnd: "19:00",
      permissions: {
        view_all_agendas: true,
        manage_appointments: true,
        manage_clients: true,
        manage_loyalty: true,
        view_finances: true,
        manage_team: true,
      },
    };

    const initialService: ServiceItem = {
      id: uid("srv"),
      businessId: id,
      name: input.firstServiceName.trim() || preset.sampleServices[0],
      description: "Servicio principal del negocio.",
      durationMin: input.firstServiceDuration || 45,
      price: input.firstServicePrice || 20,
      category: "Principal",
      active: true,
    };

    setState((prev) => ({
      ...prev,
      businesses: [...prev.businesses, newBusiness],
      staff: [...prev.staff, ownerMember],
      services: [...prev.services, initialService],
      activeBusinessId: id,
      activeActorId: ownerId,
    }));

    return newBusiness;
  };

  const updateBusinessPlan = (businessId: string, plan: PlanId) => {
    setState((prev) => ({
      ...prev,
      businesses: prev.businesses.map((b) =>
        b.id === businessId
          ? {
              ...b,
              plan,
              loyalty: {
                ...b.loyalty,
                enabled: PLAN_DEFINITIONS[plan].includesLoyalty
                  ? true
                  : false,
              },
            }
          : b
      ),
    }));
  };

  const updateLoyaltyConfig = (businessId: string, loyalty: LoyaltyConfig) => {
    sync(() => cloud.updateBusinessCloud(businessId, { loyalty }));
    setState((prev) => ({
      ...prev,
      businesses: prev.businesses.map((b) =>
        b.id === businessId ? { ...b, loyalty } : b
      ),
    }));
  };

  const addStaffMember = (
    input: AddStaffInput
  ): { ok: boolean; error?: string } => {
    const biz = state.businesses.find((b) => b.id === input.businessId);
    if (!biz) return { ok: false, error: "Negocio no encontrado." };

    const plan = PLAN_DEFINITIONS[biz.plan] || PLAN_DEFINITIONS.pro;
    const currentActiveCount = state.staff.filter(
      (s) => s.businessId === input.businessId && s.active
    ).length;

    if (plan.maxStaff !== null && currentActiveCount >= plan.maxStaff) {
      return {
        ok: false,
        error: `Tu plan ${plan.name} permite hasta ${plan.maxStaff} profesionales activos. Sube de plan para agregar más.`,
      };
    }

    const colorIdx = state.staff.length % AVATAR_COLORS.length;
    const newMember: StaffMember = {
      id: uid("staff"),
      businessId: input.businessId,
      name: input.name.trim(),
      role: input.role,
      roleLabel: input.roleLabel.trim(),
      specialty: input.specialty.trim() || "Atención general",
      avatarInitials: getInitials(input.name),
      avatarColor: AVATAR_COLORS[colorIdx],
      active: true,
      workingDays: [1, 2, 3, 4, 5, 6],
      workStart: "09:00",
      workEnd: "19:00",
      permissions: input.permissions,
    };

    setState((prev) => ({
      ...prev,
      staff: [...prev.staff, newMember],
    }));
    sync(async () => {
      await cloud.insertStaffCloud(newMember);
      await reloadCloud(); // trae el código de invitación generado por la base de datos
    });

    return { ok: true };
  };

  const toggleStaffPermission = (
    staffId: string,
    permission: PermissionKey
  ) => {
    const m = state.staff.find((x) => x.id === staffId);
    if (m) {
      const permissions = { ...m.permissions, [permission]: !m.permissions[permission] };
      sync(() => cloud.updateStaffCloud(staffId, { permissions }));
    }
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) =>
        s.id === staffId
          ? {
              ...s,
              permissions: {
                ...s.permissions,
                [permission]: !s.permissions[permission],
              },
            }
          : s
      ),
    }));
  };

  const toggleStaffActive = (staffId: string) => {
    const m = state.staff.find((x) => x.id === staffId);
    if (m && m.role !== "owner") sync(() => cloud.updateStaffCloud(staffId, { active: !m.active }));
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) =>
        s.id === staffId && s.role !== "owner"
          ? { ...s, active: !s.active }
          : s
      ),
    }));
  };

  const addService = (input: AddServiceInput) => {
    const newService: ServiceItem = {
      id: uid("srv"),
      businessId: input.businessId,
      name: input.name.trim(),
      description: input.description.trim() || "Servicio personalizado",
      durationMin: input.durationMin,
      price: input.price,
      category: input.category.trim() || "General",
      active: true,
    };
    setState((prev) => ({
      ...prev,
      services: [...prev.services, newService],
    }));
    sync(() => cloud.insertServiceCloud(newService));
  };

  const toggleServiceActive = (serviceId: string) => {
    const srv = state.services.find((x) => x.id === serviceId);
    if (srv) sync(() => cloud.updateServiceCloud(serviceId, { active: !srv.active }));
    setState((prev) => ({
      ...prev,
      services: prev.services.map((s) =>
        s.id === serviceId ? { ...s, active: !s.active } : s
      ),
    }));
  };

  const getAvailableStaffForSlot = (
    businessId: string,
    date: string,
    time: string,
    durationMin: number,
    excludeAppointmentId?: string
  ): StaffMember[] =>
    getAvailableStaff(state, {
      businessId,
      date,
      time,
      durationMin,
      excludeAppointmentId,
    });

  const getSlotsForDate: AppStoreContextValue["getSlotsForDate"] = (opts) =>
    getSlots(state, opts);

  const updateBusinessHours = (businessId: string, hours: BusinessHours) => {
    sync(() => cloud.updateBusinessCloud(businessId, { hours }));
    setState((prev) => ({
      ...prev,
      businesses: prev.businesses.map((b) =>
        b.id === businessId ? { ...b, hours } : b
      ),
    }));
  };

  const updateBusinessInfo: AppStoreContextValue["updateBusinessInfo"] = (
    businessId,
    patch
  ) => {
    sync(() => cloud.updateBusinessCloud(businessId, patch));
    setState((prev) => ({
      ...prev,
      businesses: prev.businesses.map((b) =>
        b.id === businessId ? { ...b, ...patch } : b
      ),
    }));
  };

  const updateStaffSchedule: AppStoreContextValue["updateStaffSchedule"] = (
    staffId,
    patch
  ) => {
    sync(() => cloud.updateStaffCloud(staffId, patch));
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((m) => (m.id === staffId ? { ...m, ...patch } : m)),
    }));
  };

  const updateClientNotes = (clientId: string, notes: string) => {
    sync(() => cloud.updateClientCloud(clientId, { notes }));
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId ? { ...c, notes } : c
      ),
    }));
  };

  const rescheduleAppointment: AppStoreContextValue["rescheduleAppointment"] = (
    appointmentId,
    date,
    time,
    staffId
  ) => {
    const apt = state.appointments.find((a) => a.id === appointmentId);
    if (!apt) return { ok: false, error: "Cita no encontrada." };
    const free = getAvailableStaff(state, {
      businessId: apt.businessId,
      date,
      time,
      durationMin: apt.durationMin,
      excludeAppointmentId: apt.id,
    });
    const target =
      free.find((m) => m.id === (staffId ?? apt.staffId)) ??
      (staffId ? undefined : free[0]);
    if (!target) {
      return { ok: false, error: "Ese horario ya no está disponible." };
    }
    sync(() =>
      cloud.updateAppointmentCloud(appointmentId, {
        date,
        time,
        durationMin: apt.durationMin,
        staffId: target.id,
        status: apt.status === "cancelled" ? "confirmed" : apt.status,
        reminderSentAt: undefined,
      })
    );
    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === appointmentId
          ? {
              ...a,
              date,
              time,
              staffId: target.id,
              status: a.status === "cancelled" ? "confirmed" : a.status,
              reminderSentAt: undefined,
            }
          : a
      ),
    }));
    return { ok: true };
  };

  const setAppointmentPayment = (appointmentId: string, method: PaymentMethod) => {
    sync(() => cloud.updateAppointmentCloud(appointmentId, { paymentMethod: method }));
    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === appointmentId ? { ...a, paymentMethod: method } : a
      ),
    }));
  };

  const markReminderSent = (appointmentId: string) => {
    const at = new Date().toISOString();
    sync(() => cloud.updateAppointmentCloud(appointmentId, { reminderSentAt: at }));
    setState((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === appointmentId ? { ...a, reminderSentAt: at } : a
      ),
    }));
  };

  const createAppointment = (
    input: CreateAppointmentInput
  ): { appointment: Appointment; client: ClientProfile } => {
    const service = state.services.find((s) => s.id === input.serviceId)!;
    const cleanPhone = input.clientPhone.replace(/\s+/g, "");
    const existingClient = state.clients.find(
      (c) =>
        c.businessId === input.businessId &&
        c.phone.replace(/\s+/g, "") === cleanPhone
    );

    const client: ClientProfile = existingClient || {
      id: uid("cli"),
      businessId: input.businessId,
      name: input.clientName.trim(),
      phone: input.clientPhone.trim(),
      notes: "Cliente registrado desde portal de reservas.",
      visitsCount: 0,
      stamps: 0,
      redeemedRewards: 0,
      lastVisit: formatLocalDate(0),
      preferredStaffId: input.staffId,
    };

    const appointment: Appointment = {
      id: uid("apt"),
      businessId: input.businessId,
      serviceId: input.serviceId,
      staffId: input.staffId,
      clientId: client.id,
      clientName: input.clientName.trim(),
      clientPhone: input.clientPhone.trim(),
      date: input.date,
      time: input.time,
      durationMin: service?.durationMin ?? 30,
      price: service?.price ?? 20,
      status: "confirmed",
      notes: input.notes?.trim(),
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      clients: existingClient ? prev.clients : [...prev.clients, client],
      appointments: [...prev.appointments, appointment],
    }));
    sync(async () => {
      if (!existingClient) await cloud.insertClientCloud(client);
      const token = await cloud.insertAppointmentCloud(appointment);
      if (token) {
        setState((prev) => ({
          ...prev,
          appointments: prev.appointments.map((a) =>
            a.id === appointment.id ? { ...a, publicToken: token } : a
          ),
        }));
      }
    });

    return { appointment, client };
  };

  const updateAppointmentStatus = (
    appointmentId: string,
    status: AppointmentStatus
  ) => {
    sync(() => cloud.updateAppointmentCloud(appointmentId, { status }));
    setState((prev) => {
      const target = prev.appointments.find((a) => a.id === appointmentId);
      if (!target) return prev;

      const shouldAwardStamp =
        target.status !== "completed" && status === "completed";
      const shouldRevertStamp =
        target.status === "completed" && status !== "completed";

      const biz = prev.businesses.find((b) => b.id === target.businessId);
      const maxStamps = biz?.loyalty.stampsRequired ?? 6;

      return {
        ...prev,
        appointments: prev.appointments.map((a) =>
          a.id === appointmentId ? { ...a, status } : a
        ),
        clients:
          shouldAwardStamp || shouldRevertStamp
            ? prev.clients.map((c) => {
                if (c.id !== target.clientId) return c;
                if (shouldAwardStamp) {
                  return {
                    ...c,
                    visitsCount: c.visitsCount + 1,
                    stamps: Math.min(c.stamps + 1, maxStamps),
                    lastVisit: target.date,
                  };
                }
                return {
                  ...c,
                  visitsCount: Math.max(0, c.visitsCount - 1),
                  stamps: Math.max(0, c.stamps - 1),
                };
              })
            : prev.clients,
      };
    });
  };

  const addStampToClient = (clientId: string) => {
    const cl = state.clients.find((c) => c.id === clientId);
    if (cl) {
      const max =
        state.businesses.find((b) => b.id === cl.businessId)?.loyalty.stampsRequired ?? 6;
      sync(() =>
        cloud.updateClientCloud(clientId, {
          stamps: Math.min(cl.stamps + 1, max),
          visits_count: cl.visitsCount + 1,
          last_visit: formatLocalDate(0),
        })
      );
    }
    setState((prev) => {
      const client = prev.clients.find((c) => c.id === clientId);
      if (!client) return prev;
      const biz = prev.businesses.find((b) => b.id === client.businessId);
      const maxStamps = biz?.loyalty.stampsRequired ?? 6;

      return {
        ...prev,
        clients: prev.clients.map((c) =>
          c.id === clientId
            ? {
                ...c,
                visitsCount: c.visitsCount + 1,
                stamps: Math.min(c.stamps + 1, maxStamps),
                lastVisit: formatLocalDate(0),
              }
            : c
        ),
      };
    });
  };

  const redeemClientReward = (
    clientId: string
  ): { ok: boolean; error?: string } => {
    const client = state.clients.find((c) => c.id === clientId);
    if (!client) return { ok: false, error: "Cliente no encontrado." };
    const biz = state.businesses.find((b) => b.id === client.businessId);
    const req = biz?.loyalty.stampsRequired ?? 6;
    if (client.stamps < req) {
      return {
        ok: false,
        error: `Aún faltan ${req - client.stamps} sellos para canjear el premio.`,
      };
    }
    sync(() =>
      cloud.updateClientCloud(clientId, {
        stamps: 0,
        redeemed_rewards: client.redeemedRewards + 1,
      })
    );
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId
          ? {
              ...c,
              stamps: 0,
              redeemedRewards: c.redeemedRewards + 1,
            }
          : c
      ),
    }));
    return { ok: true };
  };

  const createBusinessCloud = async (input: CreateBusinessInput) => {
    const preset = INDUSTRY_PRESETS[input.industry];
    await cloud.createBusinessCloud({
      name: input.name.trim(),
      industry: input.industry,
      plan: input.plan,
      city: input.city.trim(),
      phone: input.phone.trim(),
      ownerName: input.ownerName.trim(),
      serviceName: input.firstServiceName.trim() || preset.sampleServices[0],
      servicePrice: input.firstServicePrice || 20,
      serviceDuration: input.firstServiceDuration || 45,
      tagline: preset.heroTagline,
      loyalty: {
        enabled: (PLAN_DEFINITIONS[input.plan] || PLAN_DEFINITIONS.prueba_15).includesLoyalty,
        programName: `Club ${input.name.trim()}`,
        stampsRequired: 6,
        rewardTitle: "1 servicio clásico gratis",
        cardTheme:
          input.industry === "peluqueria"
            ? "rose"
            : input.industry === "estetica"
              ? "emerald"
              : "blue",
        stampLabel: "Visita",
      },
    });
    await reloadCloud();
  };

  const acceptInvite = async (token: string) => {
    await cloud.acceptInviteCloud(token);
    await reloadCloud();
  };

  const uploadBusinessLogo = async (
    file: File
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!file.type.startsWith("image/")) return { ok: false, error: "Elige una imagen." };
    if (file.size > 2 * 1024 * 1024)
      return { ok: false, error: "La imagen debe pesar menos de 2 MB." };
    const businessId = activeBusiness.id;
    try {
      let url: string;
      if (mode === "cloud") {
        url = await cloud.uploadLogoCloud(businessId, file);
      } else {
        url = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
          reader.readAsDataURL(file);
        });
      }
      setState((prev) => ({
        ...prev,
        businesses: prev.businesses.map((b) =>
          b.id === businessId ? { ...b, logoUrl: url } : b
        ),
      }));
      return { ok: true };
    } catch (e) {
      return { ok: false, error: cloud.friendlyError(e) };
    }
  };

  const resetDemoData = () => {
    if (mode === "cloud") return;
    const fresh = createInitialState();
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  };

  return (
    <AppStoreContext.Provider
      value={{
        state,
        hydrated,
        activeBusiness,
        activeActor,
        setActiveBusiness,
        setActiveActor,
        createBusiness,
        updateBusinessPlan,
        updateLoyaltyConfig,
        addStaffMember,
        toggleStaffPermission,
        toggleStaffActive,
        addService,
        toggleServiceActive,
        createAppointment,
        updateAppointmentStatus,
        addStampToClient,
        redeemClientReward,
        getAvailableStaffForSlot,
        getSlotsForDate,
        updateBusinessHours,
        updateBusinessInfo,
        updateStaffSchedule,
        updateClientNotes,
        rescheduleAppointment,
        setAppointmentPayment,
        markReminderSent,
        resetDemoData,
        mode: currentMode,
        cloudStatus,
        cloudUserEmail,
        cloudError,
        syncError,
        clearSyncError: () => setSyncError(null),
        signIn: cloud.signIn,
        signUp: cloud.signUp,
        signOut: cloud.signOut,
        reloadCloud,
        createBusinessCloud,
        acceptInvite,
        uploadBusinessLogo,
      }}
    >
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error("useAppStore must be used inside AppStoreProvider");
  }
  return ctx;
}
