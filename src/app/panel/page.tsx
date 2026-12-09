"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Award,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  DollarSign,
  ExternalLink,
  Gift,
  Lock,
  MessageCircle,
  Plus,
  RotateCcw,
  Scissors,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import {
  formatLocalDate,
  INDUSTRY_PRESETS,
  PERMISSION_METADATA,
  PLAN_DEFINITIONS,
} from "@/data/seed";
import {
  AppointmentStatus,
  LoyaltyConfig,
  PermissionKey,
  PlanId,
  StaffRole,
} from "@/types/app";
import { LoyaltyCardVisual } from "@/components/LoyaltyCardVisual";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CashTab } from "@/components/panel/CashTab";
import { ScheduleTab } from "@/components/panel/ScheduleTab";
import { ClientHistoryButton } from "@/components/panel/ClientHistory";
import { PanelGate } from "@/components/panel/PanelGate";
import { reminderMessage, whatsappLink } from "@/lib/whatsapp";

type PanelTab =
  | "agenda"
  | "team"
  | "clients"
  | "loyalty"
  | "services"
  | "cash"
  | "schedule";

const STATUS_BADGE: Record<
  AppointmentStatus,
  { label: string; classes: string }
> = {
  pending: {
    label: "Pendiente",
    classes:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
  confirmed: {
    label: "Confirmada",
    classes: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
  },
  completed: {
    label: "Completada",
    classes:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
  cancelled: {
    label: "Cancelada",
    classes: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  },
};

export default function BusinessPanelPage() {
  const {
    state,
    hydrated,
    activeBusiness,
    activeActor,
    setActiveBusiness,
    setActiveActor,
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
    resetDemoData,
    getSlotsForDate,
    getAvailableStaffForSlot,
    markReminderSent,
    mode,
    cloudStatus,
    cloudError,
    cloudUserEmail,
    syncError,
    clearSyncError,
    signOut,
    reloadCloud,
  } = useAppStore();
  const [demoChosen, setDemoChosen] = useState(false);

  const [tab, setTab] = useState<PanelTab>("agenda");
  const [showMobileSim, setShowMobileSim] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    formatLocalDate(0)
  );
  const [staffFilter, setStaffFilter] = useState<string>("all");
  const [copiedLink, setCopiedLink] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  // Quick add appointment state
  const [showNewApt, setShowNewApt] = useState(false);
  const [aptClientName, setAptClientName] = useState("");
  const [aptClientPhone, setAptClientPhone] = useState("");
  const [aptServiceId, setAptServiceId] = useState("");
  const [aptStaffId, setAptStaffId] = useState("");
  const [aptTime, setAptTime] = useState("");

  // Quick add staff state
  const [showNewStaff, setShowNewStaff] = useState(false);
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>("specialist");
  const [newStaffSpecialty, setNewStaffSpecialty] = useState("");
  const [newStaffPerms, setNewStaffPerms] = useState<
    Record<PermissionKey, boolean>
  >({
    view_all_agendas: false,
    manage_appointments: true,
    manage_clients: true,
    manage_loyalty: true,
    view_finances: false,
    manage_team: false,
  });

  // Client search
  const [clientQuery, setClientQuery] = useState("");

  // New service form
  const [newSrvName, setNewSrvName] = useState("");
  const [newSrvDuration, setNewSrvDuration] = useState(40);
  const [newSrvPrice, setNewSrvPrice] = useState(20);
  const newSrvCategory = "General";

  const preset = INDUSTRY_PRESETS[activeBusiness.industry];
  const plan = PLAN_DEFINITIONS[activeBusiness.plan] || PLAN_DEFINITIONS.pro;
  const perms = activeActor.permissions;

  const businessStaff = useMemo(
    () => state.staff.filter((s) => s.businessId === activeBusiness.id),
    [state.staff, activeBusiness.id]
  );

  const activeStaffCount = useMemo(
    () => businessStaff.filter((s) => s.active).length,
    [businessStaff]
  );

  const businessServices = useMemo(
    () => state.services.filter((s) => s.businessId === activeBusiness.id),
    [state.services, activeBusiness.id]
  );

  const businessClients = useMemo(
    () => state.clients.filter((c) => c.businessId === activeBusiness.id),
    [state.clients, activeBusiness.id]
  );

  const filteredClients = useMemo(() => {
    const q = clientQuery.trim().toLowerCase();
    if (!q) return businessClients;
    return businessClients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
    );
  }, [businessClients, clientQuery]);

  const visibleAppointments = useMemo(() => {
    return state.appointments
      .filter((a) => a.businessId === activeBusiness.id && a.date === selectedDate)
      .filter((a) => {
        if (!perms.view_all_agendas) {
          return a.staffId === activeActor.id;
        }
        if (staffFilter !== "all") {
          return a.staffId === staffFilter;
        }
        return true;
      })
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [
    state.appointments,
    activeBusiness.id,
    selectedDate,
    perms.view_all_agendas,
    activeActor.id,
    staffFilter,
  ]);

  const dayRevenue = useMemo(
    () =>
      visibleAppointments
        .filter((a) => a.status !== "cancelled")
        .reduce((acc, item) => acc + item.price, 0),
    [visibleAppointments]
  );

  const manualService =
    businessServices.find((s) => s.id === aptServiceId) || businessServices[0];
  const manualStaffId =
    aptStaffId ||
    businessStaff.find((s) => s.active && s.role !== "manager")?.id ||
    "";
  const manualSlots = getSlotsForDate({
    businessId: activeBusiness.id,
    date: selectedDate,
    durationMin: manualService?.durationMin ?? 30,
    staffId: manualStaffId,
  })
    .filter((slot) => slot.staff.length > 0)
    .map((slot) => slot.time);

  const showMessage = (type: "ok" | "error", text: string) => {
    setFeedbackBanner({ type, text });
    setTimeout(() => setFeedbackBanner(null), 4000);
  };

  const handleCopyBookingLink = () => {
    const url = `${window.location.origin}/reservar/${activeBusiness.slug}`;
    navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCreateManualAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    const srvId = aptServiceId || businessServices[0]?.id;
    const stfId =
      aptStaffId ||
      businessStaff.find((s) => s.active && s.role !== "manager")?.id ||
      businessStaff[0]?.id;
    if (!srvId || !stfId || !aptClientName.trim() || !aptClientPhone.trim()) {
      return;
    }
    if (!aptTime) {
      showMessage("error", "Elige una hora disponible.");
      return;
    }
    const srvDuration =
      businessServices.find((s) => s.id === srvId)?.durationMin ?? 30;
    const free = getAvailableStaffForSlot(
      activeBusiness.id,
      selectedDate,
      aptTime,
      srvDuration
    ).some((m) => m.id === stfId);
    if (!free) {
      showMessage(
        "error",
        "Ese profesional ya tiene un turno o no trabaja en ese horario."
      );
      return;
    }
    createAppointment({
      businessId: activeBusiness.id,
      serviceId: srvId,
      staffId: stfId,
      clientName: aptClientName,
      clientPhone: aptClientPhone,
      date: selectedDate,
      time: aptTime,
    });
    setAptClientName("");
    setAptClientPhone("");
    setAptTime("");
    setShowNewApt(false);
    showMessage("ok", "Turno agendado correctamente.");
  };

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName.trim()) return;
    const roleLabel =
      newStaffRole === "manager"
        ? "Recepción / Encargado"
        : preset.specialistSingular;

    const res = addStaffMember({
      businessId: activeBusiness.id,
      name: newStaffName,
      role: newStaffRole,
      roleLabel,
      specialty: newStaffSpecialty,
      permissions: newStaffPerms,
    });
    if (!res.ok) {
      showMessage("error", res.error || "No se pudo agregar.");
      return;
    }
    setNewStaffName("");
    setNewStaffSpecialty("");
    setShowNewStaff(false);
    showMessage("ok", `${preset.specialistSingular} agregado al equipo.`);
  };

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSrvName.trim()) return;
    addService({
      businessId: activeBusiness.id,
      name: newSrvName,
      description: `Servicio de ${preset.label.toLowerCase()}`,
      durationMin: newSrvDuration,
      price: newSrvPrice,
      category: newSrvCategory,
    });
    setNewSrvName("");
    showMessage("ok", "Servicio agregado al catálogo.");
  };

  const handleUpdateLoyalty = (patch: Partial<LoyaltyConfig>) => {
    updateLoyaltyConfig(activeBusiness.id, {
      ...activeBusiness.loyalty,
      ...patch,
    });
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 flex items-center justify-center text-sm text-slate-500 dark:text-zinc-400">
        Cargando panel Peinio...
      </div>
    );
  }

  const gate = (
    <PanelGate
      status={cloudStatus}
      error={cloudError}
      demoChosen={demoChosen}
      onChooseDemo={() => setDemoChosen(true)}
      onRetry={() => reloadCloud()}
    />
  );
  if (
    !(
      cloudStatus === "disabled" ||
      cloudStatus === "ready" ||
      (cloudStatus === "signed-out" && demoChosen)
    )
  ) {
    return gate;
  }
  const isCloud = mode === "cloud";

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100 flex flex-col transition-colors">
      {/* Prototype Control Strip (solo demo) */}
      {!isCloud && (
        <>
      <div className="border-b border-blue-500/20 bg-blue-500/5 px-4 py-2 sm:py-2.5 sm:px-6">
        <div className="mx-auto max-w-7xl">
          {/* Mobile toggle row */}
          <div className="flex items-center justify-between gap-2 sm:hidden">
            <button
              type="button"
              onClick={() => setShowMobileSim((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600/15 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Simulador ({activeActor.name.split(" ")[0]})
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  showMobileSim ? "rotate-180" : ""
                }`}
              />
            </button>
            <Link
              href={`/reservar/${activeBusiness.slug}`}
              className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-800 dark:border-transparent dark:bg-white/10 dark:text-white"
            >
              Vista cliente
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>

          <div
            className={`${
              showMobileSim ? "mt-3 flex" : "hidden"
            } sm:mt-0 sm:flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5 sm:gap-3 text-xs`}
          >
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-3">
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-blue-600/15 px-2.5 py-0.5 font-semibold text-blue-700 dark:text-blue-300">
                <Sparkles className="h-3 w-3" />
                Peinio · Simulador
              </span>

              <label className="flex items-center justify-between sm:justify-start gap-2 text-slate-700 dark:text-zinc-300">
                <span className="text-slate-500 dark:text-zinc-400 shrink-0">
                  Negocio:
                </span>
                <select
                  value={activeBusiness.id}
                  onChange={(e) => {
                    setActiveBusiness(e.target.value);
                    setStaffFilter("all");
                  }}
                  className="w-full sm:w-auto max-w-[230px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 sm:py-1 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:focus:border-blue-500"
                >
                  {state.businesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({INDUSTRY_PRESETS[b.industry].label})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center justify-between sm:justify-start gap-2 text-slate-700 dark:text-zinc-300">
                <span className="text-slate-500 dark:text-zinc-400 shrink-0">
                  Vista como:
                </span>
                <select
                  value={activeActor.id}
                  onChange={(e) => setActiveActor(e.target.value)}
                  className="w-full sm:w-auto max-w-[230px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 sm:py-1 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:focus:border-blue-500"
                >
                  {businessStaff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {s.roleLabel}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href={`/reservar/${activeBusiness.slug}`}
                className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1 font-medium text-slate-800 hover:bg-slate-100 dark:border-transparent dark:bg-white/10 dark:text-white dark:hover:bg-white/15 transition-colors"
              >
                Portal Cliente Final
                <ExternalLink className="h-3 w-3" />
              </Link>
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 sm:py-1 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-transparent dark:text-zinc-300 dark:hover:bg-white/5"
                title="Restablecer datos iniciales"
              >
                <RotateCcw className="h-3 w-3" />
                Reiniciar demo
              </button>
            </div>
          </div>
        </div>
      </div>

        </>
      )}
      {isCloud && syncError && (
        <div className="border-b border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-700 dark:text-rose-300 sm:px-6">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <span>No se guardó un cambio: {syncError}</span>
            <button type="button" onClick={clearSyncError} className="font-semibold underline">
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* Main Header */}
      <header className="border-b border-slate-200 bg-white px-4 py-3.5 dark:border-white/10 dark:bg-zinc-950 sm:px-6 sm:py-4">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href="/"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-md shadow-blue-600/20"
                title="Volver a Peinio"
              >
                <Image src="/brand/svg/isotipo.svg" alt="Peinio" width={40} height={40} priority className="h-10 w-10 rounded-xl" />
              </Link>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <h1 className="truncate text-base font-bold text-slate-900 dark:text-white sm:text-xl">
                    {activeBusiness.name}
                  </h1>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] sm:text-[11px] font-medium ${preset.badgeBg}`}
                  >
                    {preset.label}
                  </span>
                  <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] sm:text-[11px] text-slate-700 dark:border-white/15 dark:bg-white/5 dark:text-zinc-300">
                    {plan.name}
                  </span>
                </div>
                <p className="truncate text-xs text-slate-500 dark:text-zinc-400">
                  Peinio ·{" "}
                  <span className="text-slate-800 dark:text-zinc-200 font-medium">
                    {activeActor.name}
                  </span>{" "}
                  ({activeActor.roleLabel})
                </p>
              </div>
            </div>
            <div className="sm:hidden">
              <ThemeToggle />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <ThemeToggle />
            </div>
            <button
              type="button"
              onClick={handleCopyBookingLink}
              className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10 min-w-0"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>Enlace copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">/reservar/{activeBusiness.slug}</span>
                </>
              )}
            </button>
            {isCloud ? (
              <button
                type="button"
                onClick={() => signOut()}
                title={cloudUserEmail ?? undefined}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/10"
              >
                Cerrar sesión
              </button>
            ) : (
              <Link
                href="/onboarding"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Nuevo negocio</span>
                <span className="sm:hidden">Nuevo</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Desktop Navigation Tabs */}
      <div className="hidden md:block border-b border-slate-200 bg-white/70 px-4 dark:border-white/10 dark:bg-zinc-900/40 sm:px-6">
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto py-2">
          {(
            [
              { id: "agenda", label: "Agenda & Turnos", icon: Calendar },
              {
                id: "team",
                label: `${preset.specialistPlural} & Permisos`,
                icon: Shield,
              },
              { id: "clients", label: "Clientes", icon: Users },
              { id: "loyalty", label: "Fidelización", icon: Award },
              { id: "services", label: "Servicios & Portal", icon: Scissors },
              { id: "schedule", label: "Horarios", icon: Clock },
              { id: "cash", label: "Caja & Reportes", icon: Wallet },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                  active
                    ? "bg-blue-600 text-white font-semibold shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackBanner && (
        <div className="mx-auto mt-4 w-full max-w-7xl px-4 sm:px-6">
          <div
            className={`rounded-xl border px-4 py-2.5 text-sm ${
              feedbackBanner.type === "ok"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
                : "border-rose-500/40 bg-rose-500/15 text-rose-800 dark:text-rose-200"
            }`}
          >
            {feedbackBanner.text}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 pb-24 md:py-6 md:pb-8 sm:px-6">
        {/* TAB 1: AGENDA */}
        {tab === "agenda" && (
          <div className="space-y-5 sm:space-y-6">
            {/* KPI cards */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-zinc-900/60">
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Turnos visibles
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                  {visibleAppointments.length}
                </p>
                <p className="mt-1 text-[11px] text-slate-400 dark:text-zinc-500">
                  Fecha: {selectedDate}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-zinc-900/60">
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Completados
                </p>
                <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {
                    visibleAppointments.filter((a) => a.status === "completed")
                      .length
                  }
                </p>
                <p className="mt-1 text-[11px] text-slate-400 dark:text-zinc-500">
                  Suman sello automático (reversible)
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-zinc-900/60">
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  {preset.specialistPlural} activos
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                  {activeStaffCount}
                  <span className="text-sm font-normal text-slate-400 dark:text-zinc-400">
                    {" "}
                    / {plan.maxStaff ?? "∞"}
                  </span>
                </p>
                <p className="mt-1 text-[11px] text-slate-400 dark:text-zinc-500">
                  Según plan {plan.name}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-zinc-900/60">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Ingresos del día
                  </p>
                  {!perms.view_finances && (
                    <Lock className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
                  )}
                </div>
                {perms.view_finances ? (
                  <>
                    <p className="mt-1 text-2xl font-bold text-blue-600 dark:text-blue-400">
                      ${dayRevenue}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400 dark:text-zinc-500">
                      Permiso ver caja activo
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-xs text-slate-400 dark:text-zinc-500">
                    Oculto por permisos del usuario actual.
                  </p>
                )}
              </div>
            </div>

            {!perms.view_all_agendas && (
              <div className="flex items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-2.5 text-xs text-blue-800 dark:text-blue-200">
                <Lock className="h-4 w-4 shrink-0" />
                Tu usuario no tiene el permiso &ldquo;Ver agenda de todo el
                equipo&rdquo;. Solo estás viendo tus turnos asignados.
              </div>
            )}

            {/* Filter & Action Bar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDate(formatLocalDate(0))}
                  className={`rounded-xl px-3 py-2 sm:py-1.5 text-xs font-medium border ${
                    selectedDate === formatLocalDate(0)
                      ? "border-blue-600 bg-blue-600/10 text-blue-700 dark:border-blue-500 dark:bg-blue-500/15 dark:text-blue-300"
                      : "border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300"
                  }`}
                >
                  Hoy
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate(formatLocalDate(1))}
                  className={`rounded-xl px-3 py-2 sm:py-1.5 text-xs font-medium border ${
                    selectedDate === formatLocalDate(1)
                      ? "border-blue-600 bg-blue-600/10 text-blue-700 dark:border-blue-500 dark:bg-blue-500/15 dark:text-blue-300"
                      : "border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300"
                  }`}
                >
                  Mañana
                </button>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="flex-1 sm:flex-none rounded-xl border border-slate-200 bg-white px-3 py-2 sm:py-1.5 text-xs text-slate-900 dark:border-white/10 dark:bg-zinc-900 dark:text-white"
                />

                {perms.view_all_agendas && (
                  <select
                    value={staffFilter}
                    onChange={(e) => setStaffFilter(e.target.value)}
                    className="w-full sm:w-auto rounded-xl border border-slate-200 bg-white px-3 py-2 sm:py-1.5 text-xs text-slate-900 dark:border-white/10 dark:bg-zinc-900 dark:text-white"
                  >
                    <option value="all">
                      Todos los {preset.specialistPlural.toLowerCase()}
                    </option>
                    {businessStaff
                      .filter((s) => s.active && s.role !== "manager")
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                  </select>
                )}
              </div>

              {perms.manage_appointments ? (
                <button
                  type="button"
                  onClick={() => setShowNewApt((v) => !v)}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2.5 sm:py-2 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  <Plus className="h-4 w-4" />
                  Agendar turno manual
                </button>
              ) : (
                <span className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-400 dark:border-white/10 dark:bg-transparent dark:text-zinc-500">
                  <Lock className="h-3.5 w-3.5" />
                  Sin permiso para crear citas
                </span>
              )}
            </div>

            {/* Inline New Appointment Form */}
            {showNewApt && perms.manage_appointments && (
              <form
                onSubmit={handleCreateManualAppointment}
                className="rounded-2xl border border-blue-500/30 bg-white p-4 shadow-sm dark:bg-zinc-900 grid gap-3 sm:grid-cols-5"
              >
                <input
                  required
                  placeholder="Nombre del cliente"
                  value={aptClientName}
                  onChange={(e) => setAptClientName(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-zinc-950 dark:text-white"
                />
                <input
                  required
                  placeholder="WhatsApp / Teléfono"
                  value={aptClientPhone}
                  onChange={(e) => setAptClientPhone(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-zinc-950 dark:text-white"
                />
                <select
                  value={aptServiceId || businessServices[0]?.id || ""}
                  onChange={(e) => setAptServiceId(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-zinc-950 dark:text-white"
                >
                  {businessServices.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (${s.price})
                    </option>
                  ))}
                </select>
                <select
                  value={
                    aptStaffId ||
                    businessStaff.find((s) => s.active && s.role !== "manager")
                      ?.id ||
                    ""
                  }
                  onChange={(e) => setAptStaffId(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-zinc-950 dark:text-white"
                >
                  {businessStaff
                    .filter((s) => s.active && s.role !== "manager")
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
                <div className="flex gap-2">
                  <select
                    value={aptTime}
                    onChange={(e) => setAptTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-zinc-950 dark:text-white"
                  >
                    <option value="">Hora…</option>
                    {manualSlots.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="shrink-0 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    Guardar
                  </button>
                </div>
              </form>
            )}

            {/* Appointments List */}
            {visibleAppointments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-white/15 dark:bg-zinc-900/30">
                <Calendar className="mx-auto h-8 w-8 text-slate-400 dark:text-zinc-600" />
                <p className="mt-3 text-sm font-medium text-slate-700 dark:text-zinc-300">
                  No hay turnos registrados para esta fecha
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-zinc-500">
                  Prueba agendando uno desde el botón superior o desde el portal
                  público de clientes.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleAppointments.map((apt) => {
                  const srv = businessServices.find(
                    (s) => s.id === apt.serviceId
                  );
                  const stf = businessStaff.find((s) => s.id === apt.staffId);
                  const badge = STATUS_BADGE[apt.status];
                  return (
                    <div
                      key={apt.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-zinc-900/70 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 min-w-[74px] dark:border-white/10 dark:bg-zinc-950">
                          <span className="text-sm font-bold text-slate-900 dark:text-white font-mono">
                            {apt.time}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                            {apt.durationMin} min
                          </span>
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold text-slate-900 dark:text-white">
                              {apt.clientName}
                            </h3>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.classes}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-600 dark:text-zinc-300">
                            {srv?.name || "Servicio"} ·{" "}
                            <span className="text-slate-500 dark:text-zinc-400">
                              {preset.specialistSingular}:{" "}
                              <strong className="text-slate-800 dark:text-zinc-200">
                                {stf?.name || "Asignado"}
                              </strong>
                            </span>
                            {perms.view_finances && (
                              <span className="ml-2 text-blue-600 dark:text-blue-400 font-semibold">
                                ${apt.price}
                              </span>
                            )}
                          </p>
                          {perms.manage_clients ? (
                            <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
                              Tel: {apt.clientPhone}
                              {apt.notes ? ` · ${apt.notes}` : ""}
                            </p>
                          ) : (
                            <p className="mt-1 text-[11px] text-slate-400 dark:text-zinc-500 flex items-center gap-1">
                              <Lock className="h-3 w-3" /> Teléfono oculto por
                              permisos
                            </p>
                          )}
                        </div>
                      </div>

                      {perms.manage_appointments && (
                        <div className="flex flex-wrap items-center gap-2">
                          {perms.manage_clients &&
                            (apt.status === "pending" ||
                              apt.status === "confirmed") && (
                              <a
                                href={whatsappLink(
                                  apt.clientPhone,
                                  reminderMessage({
                                    appointment: apt,
                                    business: activeBusiness,
                                    service: srv,
                                    staff: stf,
                                    manageUrl: `${typeof window !== "undefined" ? window.location.origin : ""}/cita/${apt.publicToken ?? apt.id}`,
                                  })
                                )}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => markReminderSent(apt.id)}
                                className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                                  apt.reminderSentAt
                                    ? "border-slate-200 text-slate-500 dark:border-white/10 dark:text-zinc-400"
                                    : "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-200"
                                }`}
                                title="Abre WhatsApp con el recordatorio listo para enviar"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                {apt.reminderSentAt ? "Recordado ✓" : "Recordar"}
                              </a>
                            )}
                          {apt.status === "pending" && (
                            <button
                              type="button"
                              onClick={() =>
                                updateAppointmentStatus(apt.id, "confirmed")
                              }
                              className="inline-flex items-center gap-1 rounded-xl border border-blue-500/30 bg-blue-500/15 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-500/25 dark:text-blue-200"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              Confirmar
                            </button>
                          )}
                          {(apt.status === "pending" ||
                            apt.status === "confirmed") && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  updateAppointmentStatus(apt.id, "completed");
                                  showMessage(
                                    "ok",
                                    `Turno completado. Se sumó +1 sello a ${apt.clientName}.`
                                  );
                                }}
                                className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-200"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Completar (+1 sello)
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateAppointmentStatus(apt.id, "cancelled")
                                }
                                className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-700 hover:bg-rose-500/20 dark:text-rose-300"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Cancelar
                              </button>
                            </>
                          )}
                          {apt.status === "completed" && (
                            <button
                              type="button"
                              onClick={() => {
                                updateAppointmentStatus(apt.id, "confirmed");
                                showMessage(
                                  "ok",
                                  `Turno de ${apt.clientName} revertido a Confirmada (se descontó el sello otorgado).`
                                );
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:border-white/15 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10"
                            >
                              <Undo2 className="h-3.5 w-3.5" />
                              Revertir completado
                            </button>
                          )}
                          {apt.status === "cancelled" && (
                            <button
                              type="button"
                              onClick={() => {
                                updateAppointmentStatus(apt.id, "confirmed");
                                showMessage(
                                  "ok",
                                  `Turno de ${apt.clientName} restaurado a Confirmada.`
                                );
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:border-white/15 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10"
                            >
                              <Undo2 className="h-3.5 w-3.5" />
                              Restaurar turno
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: TEAM & PERMISSIONS */}
        {tab === "team" && (
          <div className="space-y-6">
            {/* Plan capacity bar */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/70 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold text-slate-900 dark:text-white">
                    Capacidad de tu plan ({plan.name})
                  </h2>
                  <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:text-blue-300">
                    {activeStaffCount} / {plan.maxStaff ?? "∞"}{" "}
                    {preset.specialistPlural.toLowerCase()} activos
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                  Puedes simular cambiar de plan para probar los límites de
                  creación de usuarios.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                {(Object.keys(PLAN_DEFINITIONS) as PlanId[]).map((pId) => {
                  const def = PLAN_DEFINITIONS[pId];
                  return (
                    <button
                      key={pId}
                      type="button"
                      disabled={!perms.manage_team}
                      onClick={() => {
                        updateBusinessPlan(activeBusiness.id, pId);
                        showMessage(
                          "ok",
                          `Plan actualizado a ${def.name}.`
                        );
                      }}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                        activeBusiness.plan === pId
                          ? "border-blue-600 bg-blue-600 text-white font-semibold"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-white/5"
                      }`}
                    >
                      {def.name} {def.trialDays ? "" : `$${def.priceMonthly}`}{" "}
                      ({def.maxStaff ?? "∞"})
                    </button>
                  );
                })}
              </div>
            </div>

            {!perms.manage_team && (
              <div className="flex items-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-xs text-blue-800 dark:text-blue-200">
                <Lock className="h-4 w-4 shrink-0" />
                El usuario simulado ({activeActor.name}) no tiene el permiso
                &ldquo;Administrar equipo y permisos&rdquo;. Cambia a la cuenta
                del Dueño arriba para editar permisos.
              </div>
            )}

            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Equipo y matriz de permisos por usuario
              </h3>
              {perms.manage_team && (
                <button
                  type="button"
                  onClick={() => setShowNewStaff((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  <UserPlus className="h-4 w-4" />
                  Agregar {preset.specialistSingular}
                </button>
              )}
            </div>

            {showNewStaff && perms.manage_team && (
              <form
                onSubmit={handleAddStaff}
                className="rounded-2xl border border-blue-500/30 bg-white p-5 shadow-sm dark:bg-zinc-900 space-y-4"
              >
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-zinc-400">
                      Nombre completo *
                    </label>
                    <input
                      required
                      value={newStaffName}
                      onChange={(e) => setNewStaffName(e.target.value)}
                      placeholder="Ej: Lucas Díaz"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-zinc-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-zinc-400">
                      Rol
                    </label>
                    <select
                      value={newStaffRole}
                      onChange={(e) =>
                        setNewStaffRole(e.target.value as StaffRole)
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-zinc-950 dark:text-white"
                    >
                      <option value="specialist">
                        {preset.specialistSingular}
                      </option>
                      <option value="manager">Recepción / Encargado</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-zinc-400">
                      Especialidad
                    </label>
                    <input
                      value={newStaffSpecialty}
                      onChange={(e) => setNewStaffSpecialty(e.target.value)}
                      placeholder="Ej: Fade, colorimetría..."
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-zinc-950 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-700 dark:text-zinc-300 mb-2">
                    Permisos iniciales de este usuario:
                  </p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {PERMISSION_METADATA.map((pm) => (
                      <label
                        key={pm.key}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-white/10 dark:bg-zinc-950/70 dark:text-zinc-200 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={newStaffPerms[pm.key]}
                          onChange={() =>
                            setNewStaffPerms((prev) => ({
                              ...prev,
                              [pm.key]: !prev[pm.key],
                            }))
                          }
                          className="accent-blue-600"
                        />
                        {pm.label}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewStaff(false)}
                    className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-600 dark:border-white/10 dark:text-zinc-300"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    Crear usuario
                  </button>
                </div>
              </form>
            )}

            <div className="grid gap-4 lg:grid-cols-2">
              {businessStaff.map((member) => (
                <div
                  key={member.id}
                  className={`rounded-2xl border p-5 shadow-sm ${
                    member.active
                      ? "border-slate-200 bg-white dark:border-white/10 dark:bg-zinc-900/70"
                      : "border-slate-200/60 bg-slate-100 opacity-60 dark:border-white/5 dark:bg-zinc-900/30"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl text-sm font-bold ${member.avatarColor}`}
                      >
                        {member.avatarInitials}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-slate-900 dark:text-white">
                            {member.name}
                          </h4>
                          {member.role === "owner" && (
                            <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:text-blue-300">
                              Dueño
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-zinc-400">
                          {member.roleLabel} · {member.workStart}–{member.workEnd}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveActor(member.id)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10"
                      >
                        Simular vista
                      </button>
                      {member.role !== "owner" && perms.manage_team && (
                        <button
                          type="button"
                          onClick={() => toggleStaffActive(member.id)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] text-slate-500 hover:text-slate-900 dark:border-white/10 dark:text-zinc-400 dark:hover:text-white"
                        >
                          {member.active ? "Desactivar" : "Activar"}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {PERMISSION_METADATA.map((pm) => {
                      const enabled = member.permissions[pm.key];
                      const lockedOwner = member.role === "owner";
                      const disabled = !perms.manage_team || lockedOwner;
                      return (
                        <button
                          key={pm.key}
                          type="button"
                          disabled={disabled}
                          onClick={() =>
                            toggleStaffPermission(member.id, pm.key)
                          }
                          title={pm.description}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                            enabled
                              ? "border-blue-500/40 bg-blue-500/10 text-blue-800 dark:text-blue-200"
                              : "border-slate-200 bg-slate-50 text-slate-500 dark:border-white/10 dark:bg-zinc-950/60 dark:text-zinc-400"
                          } ${disabled ? "cursor-not-allowed opacity-75" : "hover:border-blue-400 dark:hover:border-white/30"}`}
                        >
                          <span className="truncate pr-2">{pm.label}</span>
                          <span
                            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                              enabled
                                ? "bg-blue-600 dark:bg-blue-400"
                                : "bg-slate-300 dark:bg-zinc-700"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: CLIENTS */}
        {tab === "clients" && (
          <div className="space-y-5">
            {!perms.manage_clients ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-zinc-900/60">
                <Lock className="mx-auto h-8 w-8 text-slate-400 dark:text-zinc-500" />
                <h3 className="mt-3 font-semibold text-slate-900 dark:text-white">
                  Acceso restringido al directorio de clientes
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                  El usuario {activeActor.name} no tiene el permiso &ldquo;Ver y
                  editar clientes&rdquo;.
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      Directorio de Clientes ({businessClients.length})
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      Historial de visitas, notas de estilo y control de
                      sellos.
                    </p>
                  </div>
                  <input
                    value={clientQuery}
                    onChange={(e) => setClientQuery(e.target.value)}
                    placeholder="Buscar por nombre o teléfono..."
                    className="w-full sm:w-72 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 dark:border-white/15 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-500"
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {filteredClients.map((client) => {
                    const req = activeBusiness.loyalty.stampsRequired;
                    const ready = client.stamps >= req;
                    return (
                      <div
                        key={client.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-zinc-900/70 flex flex-col justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-semibold text-slate-900 dark:text-white">
                                {client.name}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-zinc-400">
                                WhatsApp: {client.phone} · Última visita:{" "}
                                {client.lastVisit}
                              </p>
                            </div>
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700 dark:bg-white/5 dark:text-zinc-300">
                              {client.visitsCount} visitas
                            </span>
                          </div>
                          {client.notes && (
                            <p className="mt-2 rounded-xl bg-slate-50 border border-slate-200/70 px-3 py-2 text-xs text-slate-700 dark:border-transparent dark:bg-zinc-950/70 dark:text-zinc-300">
                              {client.notes}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-white/10 pt-3">
                          <div className="text-xs">
                            <span className="text-slate-500 dark:text-zinc-400">
                              Sellos:{" "}
                            </span>
                            <span className="font-semibold text-blue-600 dark:text-blue-400">
                              {client.stamps} / {req}
                            </span>
                            {client.redeemedRewards > 0 && (
                              <span className="ml-2 text-slate-400 dark:text-zinc-500">
                                ({client.redeemedRewards} canjeados)
                              </span>
                            )}
                          </div>

                          <ClientHistoryButton
                            client={client}
                            showMoney={perms.view_finances}
                          />

                          {perms.manage_loyalty && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  addStampToClient(client.id);
                                  showMessage(
                                    "ok",
                                    `+1 sello agregado a ${client.name}.`
                                  );
                                }}
                                className="rounded-lg border border-blue-500/30 bg-blue-500/15 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-500/25 dark:text-blue-200"
                              >
                                +1 sello
                              </button>
                              {ready && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const res = redeemClientReward(client.id);
                                    if (res.ok) {
                                      showMessage(
                                        "ok",
                                        `Premio canjeado para ${client.name}. Tarjeta reiniciada.`
                                      );
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-400"
                                >
                                  <Gift className="h-3.5 w-3.5" />
                                  Canjear
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 4: LOYALTY */}
        {tab === "loyalty" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/70">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Configurar Tarjeta de Fidelización
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Personaliza la tarjeta digital que ven tus clientes al
                    reservar.
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-zinc-200">
                  <input
                    type="checkbox"
                    disabled={!perms.manage_loyalty}
                    checked={activeBusiness.loyalty.enabled}
                    onChange={(e) =>
                      handleUpdateLoyalty({ enabled: e.target.checked })
                    }
                    className="accent-blue-600"
                  />
                  Activa
                </label>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-slate-600 dark:text-zinc-400">
                    Nombre del programa
                  </label>
                  <input
                    disabled={!perms.manage_loyalty}
                    value={activeBusiness.loyalty.programName}
                    onChange={(e) =>
                      handleUpdateLoyalty({ programName: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 disabled:opacity-60 dark:border-white/15 dark:bg-zinc-950 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-600 dark:text-zinc-400">
                    Premio al completar la tarjeta
                  </label>
                  <input
                    disabled={!perms.manage_loyalty}
                    value={activeBusiness.loyalty.rewardTitle}
                    onChange={(e) =>
                      handleUpdateLoyalty({ rewardTitle: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 disabled:opacity-60 dark:border-white/15 dark:bg-zinc-950 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-zinc-400">
                      Sellos requeridos ({activeBusiness.loyalty.stampsRequired})
                    </label>
                    <input
                      type="range"
                      min={4}
                      max={10}
                      disabled={!perms.manage_loyalty}
                      value={activeBusiness.loyalty.stampsRequired}
                      onChange={(e) =>
                        handleUpdateLoyalty({
                          stampsRequired: Number(e.target.value),
                        })
                      }
                      className="mt-2 w-full accent-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-zinc-400">
                      Estilo de tarjeta
                    </label>
                    <select
                      disabled={!perms.manage_loyalty}
                      value={activeBusiness.loyalty.cardTheme}
                      onChange={(e) =>
                        handleUpdateLoyalty({
                          cardTheme: e.target.value as LoyaltyConfig["cardTheme"],
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-zinc-950 dark:text-white"
                    >
                      <option value="blue">Azul Peinio</option>
                      <option value="obsidian">Obsidiana & Azul</option>
                      <option value="amber">Ámbar Clásico</option>
                      <option value="rose">Rosa Salón</option>
                      <option value="emerald">Esmeralda Spa</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Vista previa en vivo para el cliente
              </p>
              <LoyaltyCardVisual
                businessName={activeBusiness.name}
                loyalty={activeBusiness.loyalty}
                clientName={businessClients[0]?.name || "Cliente Ejemplo"}
                stamps={businessClients[0]?.stamps ?? 3}
              />

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-zinc-900/60">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Clientes listos o cerca del premio
                </h3>
                <div className="mt-3 space-y-2">
                  {businessClients.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2 text-xs dark:border-transparent dark:bg-zinc-950/70"
                    >
                      <div>
                        <span className="font-medium text-slate-900 dark:text-white">
                          {c.name}
                        </span>
                        <span className="ml-2 text-slate-500 dark:text-zinc-400">
                          {c.stamps}/{activeBusiness.loyalty.stampsRequired} sellos
                        </span>
                      </div>
                      {perms.manage_loyalty && (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => addStampToClient(c.id)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-transparent dark:text-zinc-200 dark:hover:bg-white/10"
                          >
                            +1 sello
                          </button>
                          {c.stamps >= activeBusiness.loyalty.stampsRequired && (
                            <button
                              type="button"
                              onClick={() => redeemClientReward(c.id)}
                              className="rounded-lg bg-emerald-500 px-2 py-1 font-semibold text-white"
                            >
                              Canjear
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SERVICES & PORTAL */}
        {tab === "services" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/70">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Catálogo de servicios
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Los servicios activos aparecen automáticamente en tu portal de
                  reservas.
                </p>

                <form
                  onSubmit={handleAddService}
                  className="mt-4 grid gap-2 sm:grid-cols-4"
                >
                  <input
                    required
                    placeholder="Nuevo servicio"
                    value={newSrvName}
                    onChange={(e) => setNewSrvName(e.target.value)}
                    className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-zinc-950 dark:text-white"
                  />
                  <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-white/15 dark:bg-zinc-950">
                    <Clock className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
                    <input
                      type="number"
                      min={10}
                      step={5}
                      value={newSrvDuration}
                      onChange={(e) =>
                        setNewSrvDuration(Number(e.target.value))
                      }
                      className="w-full bg-transparent text-slate-900 dark:text-white focus:outline-none"
                    />
                    <span className="text-slate-400 dark:text-zinc-500">m</span>
                  </div>
                  <div className="flex gap-1.5">
                    <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs w-full dark:border-white/15 dark:bg-zinc-950">
                      <DollarSign className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
                      <input
                        type="number"
                        min={1}
                        value={newSrvPrice}
                        onChange={(e) => setNewSrvPrice(Number(e.target.value))}
                        className="w-full bg-transparent text-slate-900 dark:text-white focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="shrink-0 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      +
                    </button>
                  </div>
                </form>

                <div className="mt-4 space-y-2.5">
                  {businessServices.map((srv) => (
                    <div
                      key={srv.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-white/10 dark:bg-zinc-950/70"
                    >
                      <div>
                        <h3 className="text-sm font-medium text-slate-900 dark:text-white">
                          {srv.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-zinc-400">
                          {srv.durationMin} min · ${srv.price} USD
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleServiceActive(srv.id)}
                        className={`rounded-lg border px-3 py-1 text-xs font-medium ${
                          srv.active
                            ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200"
                            : "border-slate-200 bg-white text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-zinc-400"
                        }`}
                      >
                        {srv.active ? "Activo" : "Pausado"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-blue-500/30 bg-gradient-to-br from-blue-50 to-white p-5 dark:from-zinc-900 dark:to-blue-950/30 space-y-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Portal público para tus clientes
                </h2>
                <p className="text-xs text-slate-600 dark:text-zinc-300">
                  Comparte este enlace en Instagram, Google Maps o WhatsApp. Tus
                  clientes escogen servicio, fecha, hora y el{" "}
                  {preset.specialistSingular.toLowerCase()} disponible sin crear
                  cuenta.
                </p>

                <div className="rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-between gap-2 dark:border-white/15 dark:bg-zinc-950">
                  <code className="text-xs text-blue-700 dark:text-blue-300 truncate">
                    /reservar/{activeBusiness.slug}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyBookingLink}
                    className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-slate-800 hover:bg-slate-200 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
                  >
                    {copiedLink ? "Copiado" : "Copiar"}
                  </button>
                </div>

                <Link
                  href={`/reservar/${activeBusiness.slug}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500"
                >
                  Probar flujo de reserva como cliente
                  <ExternalLink className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        )}
        {tab === "schedule" && <ScheduleTab />}
        {tab === "cash" && <CashTab />}
      </main>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-white/10 dark:bg-zinc-950/95 md:hidden"
      >
        <div className="grid grid-cols-7 px-0.5 py-1.5">
          {(
            [
              { id: "agenda", label: "Agenda", icon: Calendar },
              { id: "team", label: "Equipo", icon: Shield },
              { id: "clients", label: "Clientes", icon: Users },
              { id: "loyalty", label: "Club", icon: Award },
              { id: "services", label: "Servicios", icon: Scissors },
              { id: "schedule", label: "Horarios", icon: Clock },
              { id: "cash", label: "Caja", icon: Wallet },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition-colors ${
                  active
                    ? "text-blue-600 dark:text-blue-400 font-semibold"
                    : "text-slate-500 dark:text-zinc-400"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
