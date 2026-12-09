"use client";

import React, { useMemo, useState } from "react";
import { Banknote, CreditCard, Landmark, Lock, TrendingUp } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { formatLocalDate } from "@/data/seed";
import type { PaymentMethod } from "@/types/app";
import { money, panelCard, panelInput } from "./ui";

type Range = "today" | "week" | "month";

const RANGE_LABEL: Record<Range, string> = {
  today: "Hoy",
  week: "Últimos 7 días",
  month: "Este mes",
};

const METHODS: { id: PaymentMethod; label: string; icon: typeof Banknote }[] = [
  { id: "efectivo", label: "Efectivo", icon: Banknote },
  { id: "transferencia", label: "Transferencia", icon: Landmark },
  { id: "tarjeta", label: "Tarjeta", icon: CreditCard },
];

function rangeStart(range: Range): string {
  if (range === "today") return formatLocalDate(0);
  if (range === "week") return formatLocalDate(-6);
  const t = formatLocalDate(0);
  return `${t.slice(0, 8)}01`;
}

export function CashTab() {
  const { state, activeBusiness, activeActor, setAppointmentPayment } = useAppStore();
  const [range, setRange] = useState<Range>("today");

  const from = rangeStart(range);
  const to = formatLocalDate(0);

  const apts = useMemo(
    () =>
      state.appointments.filter(
        (a) => a.businessId === activeBusiness.id && a.date >= from && a.date <= to
      ),
    [state.appointments, activeBusiness.id, from, to]
  );

  if (!activeActor.permissions.view_finances) {
    return (
      <div className={`${panelCard} flex items-center gap-3 text-sm text-slate-500 dark:text-zinc-400`}>
        <Lock className="h-4 w-4" /> No tienes permiso para ver la caja ni los reportes.
      </div>
    );
  }

  const completed = apts.filter((a) => a.status === "completed");
  const upcoming = apts.filter((a) => a.status === "confirmed" || a.status === "pending");
  const cancelled = apts.filter((a) => a.status === "cancelled");
  const income = completed.reduce((s, a) => s + a.price, 0);
  const projected = upcoming.reduce((s, a) => s + a.price, 0);
  const avgTicket = completed.length ? income / completed.length : 0;
  const cancelRate = apts.length ? Math.round((cancelled.length / apts.length) * 100) : 0;

  const byMethod = METHODS.map((m) => ({
    ...m,
    total: completed
      .filter((a) => (a.paymentMethod ?? "efectivo") === m.id)
      .reduce((s, a) => s + a.price, 0),
  }));

  const staff = state.staff.filter((s) => s.businessId === activeBusiness.id);
  const byStaff = staff
    .map((m) => {
      const mine = completed.filter((a) => a.staffId === m.id);
      const total = mine.reduce((s, a) => s + a.price, 0);
      const pct = m.commissionPct ?? 0;
      return { m, count: mine.length, total, pct, commission: (total * pct) / 100 };
    })
    .filter((r) => r.count > 0)
    .sort((a, b) => b.total - a.total);

  const services = state.services.filter((s) => s.businessId === activeBusiness.id);
  const topServices = services
    .map((srv) => {
      const mine = completed.filter((a) => a.serviceId === srv.id);
      return { srv, count: mine.length, total: mine.reduce((s, a) => s + a.price, 0) };
    })
    .filter((r) => r.count > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);
  const maxService = Math.max(1, ...topServices.map((t) => t.total));

  const kpis = [
    { label: "Ingresos cobrados", value: money(income), accent: "text-emerald-600 dark:text-emerald-400" },
    { label: "Por cobrar (agendado)", value: money(projected), accent: "text-blue-600 dark:text-blue-400" },
    { label: "Ticket promedio", value: money(Math.round(avgTicket * 100) / 100), accent: "text-slate-900 dark:text-white" },
    { label: "Cancelaciones", value: `${cancelRate}%`, accent: cancelRate > 15 ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-white" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Caja y reportes</h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Solo cuentan como ingreso los turnos marcados como completados.
          </p>
        </div>
        <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-zinc-900">
          {(Object.keys(RANGE_LABEL) as Range[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                range === r ? "bg-blue-600 text-white" : "text-slate-600 dark:text-zinc-400"
              }`}
            >
              {RANGE_LABEL[r]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className={panelCard}>
            <p className="text-xs text-slate-500 dark:text-zinc-400">{k.label}</p>
            <p className={`mt-1 text-2xl font-bold ${k.accent}`}>{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={panelCard}>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Por método de pago</h3>
          <div className="mt-3 space-y-2">
            {byMethod.map((m) => {
              const Icon = m.icon;
              return (
                <div key={m.id} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-slate-600 dark:text-zinc-300">
                    <Icon className="h-4 w-4" /> {m.label}
                  </span>
                  <span className="font-semibold">{money(m.total)}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className={panelCard}>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <TrendingUp className="h-4 w-4 text-blue-600" /> Servicios que más venden
          </h3>
          {topServices.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500 dark:text-zinc-400">Sin ventas en este periodo.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {topServices.map((t) => (
                <div key={t.srv.id}>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-700 dark:text-zinc-300">
                      {t.srv.name} <span className="text-slate-400">· {t.count}</span>
                    </span>
                    <span className="font-semibold">{money(t.total)}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-100 dark:bg-white/5">
                    <div
                      className="h-1.5 rounded-full bg-gradient-to-r from-[#065BFA] to-[#0FA4F5]"
                      style={{ width: `${(t.total / maxService) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className={panelCard}>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Rendimiento y comisiones</h3>
        <p className="text-xs text-slate-500 dark:text-zinc-400">
          El % de comisión de cada persona se configura en la pestaña Horarios.
        </p>
        {byStaff.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500 dark:text-zinc-400">Sin turnos completados en este periodo.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-500 dark:text-zinc-400">
                <tr>
                  <th className="py-2 font-medium">Profesional</th>
                  <th className="py-2 font-medium">Turnos</th>
                  <th className="py-2 font-medium">Vendido</th>
                  <th className="py-2 font-medium">Comisión</th>
                </tr>
              </thead>
              <tbody>
                {byStaff.map((r) => (
                  <tr key={r.m.id} className="border-t border-slate-100 dark:border-white/5">
                    <td className="py-2 font-medium text-slate-900 dark:text-white">{r.m.name}</td>
                    <td className="py-2">{r.count}</td>
                    <td className="py-2">{money(r.total)}</td>
                    <td className="py-2">
                      {money(Math.round(r.commission * 100) / 100)}{" "}
                      <span className="text-slate-400">({r.pct}%)</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={panelCard}>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Cobros del periodo</h3>
        {completed.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500 dark:text-zinc-400">
            Cuando completes turnos en la Agenda aparecerán aquí para registrar cómo pagaron.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100 dark:divide-white/5">
            {completed
              .slice()
              .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
              .map((a) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                  <span>
                    <span className="font-mono text-slate-500">{a.date.slice(5)} {a.time}</span>{" "}
                    <strong className="text-slate-900 dark:text-white">{a.clientName}</strong>
                  </span>
                  <span className="flex items-center gap-2">
                    <strong>{money(a.price)}</strong>
                    <select
                      value={a.paymentMethod ?? "efectivo"}
                      onChange={(e) => setAppointmentPayment(a.id, e.target.value as PaymentMethod)}
                      className={panelInput}
                    >
                      {METHODS.map((m) => (
                        <option key={m.id} value={m.id}>{m.label}</option>
                      ))}
                    </select>
                  </span>
                </div>
              ))}
          </div>
        )}
      </section>
    </div>
  );
}
