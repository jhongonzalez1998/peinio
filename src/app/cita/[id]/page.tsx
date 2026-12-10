"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { useManagedAppointment } from "@/lib/useManagedAppointment";
import { formatLocalDate } from "@/data/seed";
import {
  dayOfWeek,
  formatDateLong,
  getSlots,
  nextOpenDates,
  toMinutes,
  WEEKDAYS,
} from "@/lib/schedule";
import { whatsappLink } from "@/lib/whatsapp";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BusinessLogo } from "@/components/BusinessLogo";

const card =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/60";

export default function ManageAppointmentPage() {
  const params = useParams<{ id: string }>();
  const managed = useManagedAppointment(params?.id);
  const { apt, business, serviceName, staffName } = managed;
  const hydrated = managed.ready;
  const [busy, setBusy] = useState(false);

  const [mode, setMode] = useState<"view" | "reschedule" | "confirmCancel">("view");
  const [date, setDate] = useState(formatLocalDate(0));
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const quickDates = useMemo(
    () => (business ? nextOpenDates(business, 7) : []),
    [business]
  );

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-zinc-950 dark:text-zinc-400">
        Cargando tu cita...
      </div>
    );
  }

  if (!apt || !business) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 p-6 text-center dark:bg-zinc-950">
        <XCircle className="h-10 w-10 text-slate-400" />
        <p className="font-semibold text-slate-900 dark:text-white">
          No encontramos esta cita
        </p>
        <p className="text-sm text-slate-500 dark:text-zinc-400">
          Revisa el enlace que te enviaron o contacta al negocio.
        </p>
        <Link href="/" className="text-sm font-medium text-blue-600">
          Ir a Peinio
        </Link>
      </div>
    );
  }

  const now = new Date();
  const [y, m, d] = apt.date.split("-").map(Number);
  const start = new Date(y, m - 1, d, 0, toMinutes(apt.time));
  const isPast = start.getTime() < now.getTime();
  const canChange =
    !isPast && (apt.status === "confirmed" || apt.status === "pending");

  // Prioriza al mismo especialista; si no está libre, cualquiera.
  const slots = getSlots(managed.scheduleState, {
    businessId: business.id,
    date,
    durationMin: apt.durationMin,
    excludeAppointmentId: apt.id,
    onlyFuture: true,
  }).filter((s) => s.staff.length > 0);

  const handlePick = async (time: string, staffIds: string[]) => {
    const keep = staffIds.includes(apt.staffId) ? apt.staffId : staffIds[0];
    setBusy(true);
    const res = await managed.reschedule(date, time, keep);
    setBusy(false);
    if (res.ok) {
      setMode("view");
      setMessage({ ok: true, text: "¡Listo! Tu cita fue reprogramada." });
    } else {
      setMessage({ ok: false, text: res.error ?? "No se pudo reprogramar." });
    }
  };

  const status = {
    pending: { label: "Pendiente de confirmar", cls: "text-amber-600 dark:text-amber-300" },
    confirmed: { label: "Confirmada", cls: "text-blue-600 dark:text-blue-300" },
    completed: { label: "Atendida", cls: "text-emerald-600 dark:text-emerald-300" },
    cancelled: { label: "Cancelada", cls: "text-rose-600 dark:text-rose-300" },
  }[apt.status];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="border-b border-slate-200 bg-white dark:border-white/10 dark:bg-zinc-950">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3">
          <Link
            href={`/reservar/${business.slug}`}
            className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-400"
          >
            <ArrowLeft className="h-4 w-4" /> {business.name}
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-4 px-4 py-6">
        <div className="flex items-center gap-3">
          <BusinessLogo url={business.logoUrl} name={business.name} size={52} />
          <div>
            <p className="text-xs text-slate-500 dark:text-zinc-400">Tu cita</p>
            <h1 className="text-xl font-bold">{business.name}</h1>
            <p className={`mt-0.5 text-sm font-semibold ${status.cls}`}>{status.label}</p>
          </div>
        </div>

        {message && (
          <div
            className={`rounded-xl border px-4 py-2.5 text-sm ${
              message.ok
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200"
                : "border-rose-500/40 bg-rose-500/15 text-rose-800 dark:text-rose-200"
            }`}
          >
            {message.text}
          </div>
        )}

        <section className={`${card} space-y-3 text-sm`}>
          <div className="flex items-center gap-3">
            <Calendar className="h-4 w-4 text-blue-600" />
            <span>{formatDateLong(apt.date)}</span>
          </div>
          <div className="flex items-center gap-3">
            <Clock className="h-4 w-4 text-blue-600" />
            <span>
              {apt.time} · {apt.durationMin} min
            </span>
          </div>
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-4 w-4 text-blue-600" />
            <span>
              {serviceName ?? "Servicio"}
              {staffName ? ` con ${staffName}` : ""} · ${apt.price}
            </span>
          </div>
          {business.address && (
            <div className="flex items-center gap-3">
              <MapPin className="h-4 w-4 text-blue-600" />
              <span>
                {business.address}, {business.city}
              </span>
            </div>
          )}
        </section>

        {canChange && mode === "view" && (
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setMessage(null);
                setMode("reschedule");
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500"
            >
              <RefreshCw className="h-4 w-4" /> Cambiar fecha u hora
            </button>
            <button
              type="button"
              onClick={() => {
                setMessage(null);
                setMode("confirmCancel");
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/40 px-4 py-3 text-sm font-semibold text-rose-600 hover:bg-rose-500/10 dark:text-rose-300"
            >
              <XCircle className="h-4 w-4" /> Cancelar cita
            </button>
          </div>
        )}

        {mode === "confirmCancel" && (
          <section className={`${card} space-y-3`}>
            <p className="text-sm font-semibold">¿Seguro que quieres cancelar tu cita?</p>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              El horario quedará libre para otra persona.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const res = await managed.cancel();
                  setBusy(false);
                  setMode("view");
                  setMessage(
                    res.ok
                      ? { ok: true, text: "Tu cita fue cancelada." }
                      : { ok: false, text: res.error ?? "No se pudo cancelar." }
                  );
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
              >
                Sí, cancelar
              </button>
              <button
                type="button"
                onClick={() => setMode("view")}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm dark:border-white/15"
              >
                Volver
              </button>
            </div>
          </section>
        )}

        {mode === "reschedule" && (
          <section className={`${card} space-y-4`}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Elige un nuevo horario</h2>
              <button
                type="button"
                onClick={() => setMode("view")}
                className="text-xs text-slate-500 dark:text-zinc-400"
              >
                Cancelar
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {quickDates.map((qd) => (
                <button
                  key={qd}
                  type="button"
                  onClick={() => setDate(qd)}
                  className={`rounded-lg border px-2.5 py-1 text-xs ${
                    date === qd
                      ? "border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-300"
                      : "border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-zinc-950"
                  }`}
                >
                  {qd === formatLocalDate(0)
                    ? "Hoy"
                    : `${WEEKDAYS[dayOfWeek(qd)]} ${Number(qd.slice(8))}`}
                </button>
              ))}
            </div>
            {slots.length === 0 ? (
              <p className="text-center text-xs text-slate-500 dark:text-zinc-400">
                No hay horarios libres este día.
              </p>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {slots.map((s) => (
                  <button
                    key={s.time}
                    type="button"
                    disabled={busy}
                    onClick={() => handlePick(s.time, s.staff.map((x) => x.id))}
                    className="rounded-xl border border-slate-200 bg-slate-50 py-2 font-mono text-xs hover:border-blue-500 dark:border-white/10 dark:bg-zinc-950"
                  >
                    {s.time}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {!canChange && apt.status !== "cancelled" && isPast && (
          <p className="text-center text-xs text-slate-500 dark:text-zinc-400">
            Esta cita ya pasó, así que no se puede modificar.
          </p>
        )}

        <a
          href={whatsappLink(
            business.phone,
            `Hola, tengo una cita el ${formatDateLong(apt.date)} a las ${apt.time} a nombre de ${apt.clientName}.`
          )}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 px-4 py-3 text-sm font-medium text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
        >
          <MessageCircle className="h-4 w-4" /> Escribir al negocio por WhatsApp
        </a>

        <p className="flex items-center justify-center gap-2 pt-4 text-[11px] text-slate-400">
          <Image src="/brand/svg/isotipo.svg" alt="" width={16} height={16} />
          Reservas con Peinio
        </p>
      </main>
    </div>
  );
}
