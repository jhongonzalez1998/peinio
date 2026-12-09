"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Scissors,
  Search,
  Sparkles,
  User,
} from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { formatLocalDate, INDUSTRY_PRESETS } from "@/data/seed";
import { LoyaltyCardVisual } from "@/components/LoyaltyCardVisual";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Appointment, ClientProfile } from "@/types/app";
import { usePortal } from "@/lib/usePortal";
import { bookCloud, friendlyError, loyaltyByPhoneCloud } from "@/lib/supabase/cloud";
import {
  getAvailableStaff,
  getSlots,
  formatDateLong,
  isBusinessOpen,
  nextOpenDates,
  WEEKDAYS,
  dayOfWeek,
} from "@/lib/schedule";

export default function ClientBookingPortalPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const { createAppointment } = useAppStore();
  const portal = usePortal(slug);
  const state = portal.state;
  const hydrated = portal.ready;
  const isCloud = portal.source === "cloud";

  const business = useMemo(
    () => state.businesses.find((b) => b.slug === slug) || state.businesses[0],
    [state.businesses, slug]
  );

  const preset = INDUSTRY_PRESETS[business.industry];
  const services = useMemo(
    () =>
      state.services.filter((s) => s.businessId === business.id && s.active),
    [state.services, business.id]
  );

  const [portalMode, setPortalMode] = useState<"book" | "loyalty">("book");
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    formatLocalDate(0)
  );
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [selectedStaffId, setSelectedStaffId] = useState<string>("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmedResult, setConfirmedResult] = useState<{
    appointment: Appointment;
    client: ClientProfile;
  } | null>(null);

  // Loyalty lookup state
  const [lookupPhone, setLookupPhone] = useState("");
  const [cloudLoyalty, setCloudLoyalty] = useState<{
    phone: string;
    name: string;
    stamps: number;
  } | null>(null);
  const demoFoundClient = useMemo(() => {
    const clean = lookupPhone.replace(/\s+/g, "");
    if (!clean) return null;
    return (
      state.clients.find(
        (c) =>
          c.businessId === business.id &&
          c.phone.replace(/\s+/g, "") === clean
      ) || null
    );
  }, [lookupPhone, state.clients, business.id]);
  const foundClient = isCloud
    ? cloudLoyalty && cloudLoyalty.phone === lookupPhone.replace(/\s+/g, "")
      ? cloudLoyalty
      : null
    : demoFoundClient;
  const handleLookupChange = (value: string) => {
    setLookupPhone(value);
    const clean = value.replace(/\s+/g, "");
    if (isCloud && clean.length >= 7) {
      loyaltyByPhoneCloud(business.id, clean)
        .then((r) => setCloudLoyalty(r ? { ...r, phone: clean } : null))
        .catch(() => setCloudLoyalty(null));
    }
  };
  const [booking, setBooking] = useState(false);

  const activeService =
    services.find((s) => s.id === selectedServiceId) || services[0];

  const quickDates = useMemo(() => nextOpenDates(business, 7), [business]);
  const isOpenDay = isBusinessOpen(business, selectedDate);

  const slotsWithAvailability = getSlots(state, {
    businessId: business.id,
    date: selectedDate,
    durationMin: activeService?.durationMin ?? 40,
    onlyFuture: true,
  }).map((slot) => ({ time: slot.time, available: slot.staff }));
  const [bookingError, setBookingError] = useState("");

  const availableStaffForSelectedTime = useMemo(() => {
    if (!selectedTime) return [];
    const match = slotsWithAvailability.find((s) => s.time === selectedTime);
    return match?.available || [];
  }, [selectedTime, slotsWithAvailability]);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !activeService ||
      !selectedTime ||
      !selectedStaffId ||
      !clientName.trim() ||
      !clientPhone.trim()
    ) {
      return;
    }
    const stillFree = getAvailableStaff(state, {
      businessId: business.id,
      date: selectedDate,
      time: selectedTime,
      durationMin: activeService.durationMin,
    }).some((m) => m.id === selectedStaffId);
    if (!stillFree) {
      setBookingError(
        "Ese horario acaba de ocuparse. Elige otro, por favor."
      );
      setSelectedTime("");
      setSelectedStaffId("");
      return;
    }
    setBookingError("");
    if (isCloud) {
      setBooking(true);
      try {
        const token = await bookCloud({
          businessId: business.id,
          serviceId: activeService.id,
          staffId: selectedStaffId,
          date: selectedDate,
          time: selectedTime,
          name: clientName,
          phone: clientPhone,
          notes,
        });
        const loyalty = await loyaltyByPhoneCloud(
          business.id,
          clientPhone.replace(/\s+/g, "")
        ).catch(() => null);
        setConfirmedResult({
          appointment: {
            id: token,
            businessId: business.id,
            serviceId: activeService.id,
            staffId: selectedStaffId,
            clientId: "",
            clientName,
            clientPhone,
            date: selectedDate,
            time: selectedTime,
            durationMin: activeService.durationMin,
            price: activeService.price,
            status: "confirmed",
            publicToken: token,
          },
          client: {
            id: "",
            businessId: business.id,
            name: clientName,
            phone: clientPhone,
            notes: "",
            visitsCount: 0,
            stamps: loyalty?.stamps ?? 0,
            redeemedRewards: 0,
            lastVisit: "",
          },
        });
        portal.refresh();
      } catch (err) {
        setBookingError(friendlyError(err));
        setSelectedTime("");
        setSelectedStaffId("");
      } finally {
        setBooking(false);
      }
      return;
    }
    const res = createAppointment({
      businessId: business.id,
      serviceId: activeService.id,
      staffId: selectedStaffId,
      clientName,
      clientPhone,
      date: selectedDate,
      time: selectedTime,
      notes,
    });
    setConfirmedResult(res);
  };

  const resetBookingFlow = () => {
    setConfirmedResult(null);
    setSelectedTime("");
    setSelectedStaffId("");
    setNotes("");
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 flex items-center justify-center text-sm text-slate-500 dark:text-zinc-400">
        Cargando portal Peinio...
      </div>
    );
  }

  const demoClientsForBusiness = isCloud
    ? []
    : state.clients.filter((c) => c.businessId === business.id);

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100 pb-16 transition-colors">
      {/* Top Prototype Navigation */}
      <div className="border-b border-slate-200 bg-white px-4 py-2.5 text-xs dark:border-white/10 dark:bg-zinc-900/60">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
          <Link
            href="/panel"
            className="inline-flex items-center gap-1.5 text-slate-600 hover:text-blue-600 dark:text-zinc-300 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al Panel Peinio
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-slate-500 dark:text-zinc-400 hidden sm:inline">
              Reserva pública Peinio ·{" "}
              <strong className="text-blue-600 dark:text-blue-300">
                Sin registro obligatorio
              </strong>
            </span>
            <ThemeToggle />
          </div>
        </div>
      </div>

      {/* Business Hero Banner */}
      <header className="border-b border-slate-200 bg-gradient-to-b from-blue-50/60 to-slate-50 px-4 py-8 dark:border-white/10 dark:from-zinc-900 dark:to-zinc-950">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-md ${preset.accentBg}`}
              >
                <Scissors className="h-6 w-6" />
              </div>
              <div>
                <span
                  className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${preset.badgeBg}`}
                >
                  {preset.label}
                </span>
                <h1 className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
                  {business.name}
                </h1>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-zinc-400 flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {business.address}, {business.city}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" />
                    {business.phone}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex w-full sm:w-auto rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-white/10 dark:bg-zinc-950">
              <button
                type="button"
                onClick={() => setPortalMode("book")}
                className={`inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                  portalMode === "book"
                    ? "bg-blue-600 text-white font-semibold"
                    : "text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white"
                }`}
              >
                <Calendar className="h-3.5 w-3.5" />
                Agendar turno
              </button>
              <button
                type="button"
                onClick={() => setPortalMode("loyalty")}
                className={`inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                  portalMode === "loyalty"
                    ? "bg-blue-600 text-white font-semibold"
                    : "text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white"
                }`}
              >
                <Award className="h-3.5 w-3.5" />
                Mi tarjeta
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto mt-8 max-w-4xl px-4">
        {portalMode === "book" ? (
          confirmedResult ? (
            /* CONFIRMATION + LOYALTY CARD */
            <div className="space-y-6 rounded-2xl border border-emerald-500/30 bg-white p-6 shadow-sm dark:bg-zinc-900/70">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-500" />
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    ¡Tu turno quedó confirmado!
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-zinc-300">
                    No necesitaste crear contraseña. Esta reserva ya aparece en
                    la agenda de{" "}
                    <strong className="text-slate-900 dark:text-white">
                      {business.name}
                    </strong>
                    .
                  </p>
                </div>
              </div>

              <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-white/10 dark:bg-zinc-950/70 sm:grid-cols-2">
                <div>
                  <span className="text-xs text-slate-500 dark:text-zinc-400">
                    Servicio
                  </span>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {activeService?.name} (${confirmedResult.appointment.price})
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-zinc-400">
                    {preset.specialistSingular}
                  </span>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {
                      state.staff.find(
                        (s) => s.id === confirmedResult.appointment.staffId
                      )?.name
                    }
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-zinc-400">
                    Fecha y hora
                  </span>
                  <p className="font-semibold text-blue-600 dark:text-blue-300">
                    {formatDateLong(confirmedResult.appointment.date)} a las{" "}
                    {confirmedResult.appointment.time}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500 dark:text-zinc-400">
                    Cliente
                  </span>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {confirmedResult.client.name} (
                    {confirmedResult.client.phone})
                  </p>
                </div>
              </div>

              {business.loyalty.enabled && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                    Tu tarjeta de fidelización vinculada a tu WhatsApp (
                    {confirmedResult.client.phone}):
                  </p>
                  <LoyaltyCardVisual
                    businessName={business.name}
                    loyalty={business.loyalty}
                    clientName={confirmedResult.client.name}
                    stamps={confirmedResult.client.stamps}
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={resetBookingFlow}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
                >
                  Agendar otro turno
                </button>
                <Link
                  href={`/cita/${confirmedResult.appointment.publicToken ?? confirmedResult.appointment.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Gestionar mi cita (cancelar o cambiar)
                </Link>
                {!isCloud && (
                  <Link
                    href="/panel"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/10"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Ver en el panel (demo)
                  </Link>
                )}
              </div>
            </div>
          ) : (
            /* BOOKING STEPS */
            <form onSubmit={handleConfirmBooking} className="space-y-6">
              {/* Step 1: Service */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/60">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  1. Elige tu servicio
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {services.map((srv) => {
                    const selected = activeService?.id === srv.id;
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => {
                          setSelectedServiceId(srv.id);
                          setSelectedTime("");
                          setSelectedStaffId("");
                        }}
                        className={`rounded-xl border p-3.5 text-left transition-all ${
                          selected
                            ? "border-blue-600 bg-blue-500/10 dark:border-blue-500 dark:bg-blue-500/15"
                            : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-white/10 dark:bg-zinc-950/70 dark:hover:border-white/25"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-sm text-slate-900 dark:text-white">
                            {srv.name}
                          </span>
                          <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                            ${srv.price}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400 line-clamp-2">
                          {srv.description}
                        </p>
                        <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-zinc-300">
                          <Clock className="h-3 w-3" />
                          {srv.durationMin} min
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Step 2: Date & Time */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/60">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    2. Escoge fecha y horario
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    {quickDates.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          setSelectedDate(d);
                          setSelectedTime("");
                          setSelectedStaffId("");
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-xs ${
                          selectedDate === d
                            ? "border-blue-600 bg-blue-600/10 text-blue-700 dark:border-blue-500 dark:bg-blue-500/15 dark:text-blue-300"
                            : "border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-300"
                        }`}
                      >
                        {d === formatLocalDate(0)
                          ? "Hoy"
                          : d === formatLocalDate(1)
                            ? "Mañana"
                            : `${WEEKDAYS[dayOfWeek(d)]} ${Number(d.slice(8))}`}
                      </button>
                    ))}
                    <input
                      type="date"
                      min={formatLocalDate(0)}
                      value={selectedDate}
                      onChange={(e) => {
                        setSelectedDate(e.target.value);
                        setSelectedTime("");
                        setSelectedStaffId("");
                      }}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-900 dark:border-white/10 dark:bg-zinc-950 dark:text-white"
                    />
                  </div>
                </div>

                {bookingError && (
                  <p className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                    {bookingError}
                  </p>
                )}
                {(!isOpenDay ||
                  slotsWithAvailability.every((x) => x.available.length === 0)) && (
                  <p className="mt-4 rounded-xl border border-dashed border-slate-300 px-3 py-4 text-center text-xs text-slate-500 dark:border-white/15 dark:text-zinc-400">
                    {!isOpenDay
                      ? "El negocio no atiende este día. Elige otra fecha."
                      : "No quedan horarios libres para este día. Prueba otra fecha."}
                  </p>
                )}
                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {slotsWithAvailability.map(({ time, available }) => {
                    const isFree = available.length > 0;
                    const active = selectedTime === time;
                    return (
                      <button
                        key={time}
                        type="button"
                        disabled={!isFree}
                        onClick={() => {
                          setSelectedTime(time);
                          setSelectedStaffId(available[0]?.id || "");
                        }}
                        className={`rounded-xl border px-2 py-2.5 text-center transition-all ${
                          !isFree
                            ? "border-slate-100 bg-slate-100/60 text-slate-400 dark:border-white/5 dark:bg-zinc-950/30 dark:text-zinc-600 cursor-not-allowed line-through"
                            : active
                              ? "border-blue-600 bg-blue-600 text-white font-bold shadow-sm"
                              : "border-slate-200 bg-slate-50 text-slate-800 hover:border-blue-400 dark:border-white/10 dark:bg-zinc-950/70 dark:text-zinc-200 dark:hover:border-white/30"
                        }`}
                      >
                        <div className="text-xs font-mono">{time}</div>
                        <div
                          className={`text-[10px] ${
                            active
                              ? "text-blue-100"
                              : "text-slate-500 dark:text-zinc-400"
                          }`}
                        >
                          {isFree ? `${available.length} disp.` : "Lleno"}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Step 3: Available Specialist for chosen slot */}
              {selectedTime && (
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/60">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    3. Elige tu {preset.specialistSingular.toLowerCase()}{" "}
                    disponible a las {selectedTime}
                  </h2>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {availableStaffForSelectedTime.map((member) => {
                      const active = selectedStaffId === member.id;
                      return (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => setSelectedStaffId(member.id)}
                          className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                            active
                              ? "border-blue-600 bg-blue-500/10 dark:border-blue-500 dark:bg-blue-500/15"
                              : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-white/10 dark:bg-zinc-950/70 dark:hover:border-white/25"
                          }`}
                        >
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${member.avatarColor}`}
                          >
                            {member.avatarInitials}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                              {member.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                              {member.specialty}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Step 4: Quick guest details */}
              {selectedTime && selectedStaffId && (
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/60 space-y-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      4. Tus datos rápidos (sin crear cuenta)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      Con tu número de WhatsApp vinculamos tus turnos y tu
                      tarjeta de fidelización.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs text-slate-700 dark:text-zinc-300">
                        Nombre completo *
                      </label>
                      <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-white/15 dark:bg-zinc-950">
                        <User className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
                        <input
                          required
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          placeholder="Ej: Andrés Salgado"
                          className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white dark:placeholder:text-zinc-600"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-700 dark:text-zinc-300">
                        WhatsApp / Teléfono *
                      </label>
                      <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-white/15 dark:bg-zinc-950">
                        <Phone className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
                        <input
                          required
                          value={clientPhone}
                          onChange={(e) => setClientPhone(e.target.value)}
                          placeholder="Ej: 3005551020"
                          className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-white dark:placeholder:text-zinc-600"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-700 dark:text-zinc-300">
                      Nota opcional (ej. estilo de corte, alergia)
                    </label>
                    <input
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Algo que debamos saber antes de tu llegada"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-white dark:placeholder:text-zinc-600"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={booking}
                    className="w-full rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors shadow-lg shadow-blue-600/20 disabled:opacity-60"
                  >
                    {booking
                      ? "Reservando…"
                      : `Confirmar turno · ${formatDateLong(selectedDate)} a las ${selectedTime}`}
                  </button>
                </section>
              )}
            </form>
          )
        ) : (
          /* LOYALTY CARD LOOKUP */
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-zinc-900/60">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Consulta tu tarjeta de fidelización
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                Ingresa el número de teléfono o WhatsApp con el que agendas tus
                turnos.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <div className="flex flex-1 min-w-[220px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-white/15 dark:bg-zinc-950">
                  <Search className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
                  <input
                    value={lookupPhone}
                    onChange={(e) => handleLookupChange(e.target.value)}
                    placeholder="Ej: 3005551020"
                    className="w-full bg-transparent text-sm text-slate-900 focus:outline-none dark:text-white"
                  />
                </div>
              </div>

              {demoClientsForBusiness.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-500 dark:text-zinc-500">
                    Probar con cliente demo:
                  </span>
                  {demoClientsForBusiness.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleLookupChange(c.phone)}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-zinc-300 dark:hover:bg-white/10"
                    >
                      {c.name} ({c.phone})
                    </button>
                  ))}
                </div>
              )}
            </div>

            {foundClient ? (
              <LoyaltyCardVisual
                businessName={business.name}
                loyalty={business.loyalty}
                clientName={foundClient.name}
                stamps={foundClient.stamps}
              />
            ) : lookupPhone.trim() ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-zinc-900/40 dark:text-zinc-400">
                No encontramos una tarjeta asociada al número{" "}
                <strong className="text-slate-900 dark:text-white">
                  {lookupPhone}
                </strong>
                . ¡Agenda tu primer turno para activarla automáticamente!
              </div>
            ) : null}
          </div>
        )}
      </main>
    </div>
  );
}
