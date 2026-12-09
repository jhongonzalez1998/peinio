"use client";

import React, { useState } from "react";
import { History, X } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import type { ClientProfile } from "@/types/app";
import { money, panelInput } from "./ui";

const STATUS_LABEL = {
  pending: "Pendiente",
  confirmed: "Confirmada",
  completed: "Completada",
  cancelled: "Cancelada",
} as const;

export function ClientHistoryButton({ client, showMoney }: { client: ClientProfile; showMoney: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/10"
      >
        <History className="h-3.5 w-3.5" /> Historial
      </button>
      {open && <ClientHistoryModal client={client} showMoney={showMoney} onClose={() => setOpen(false)} />}
    </>
  );
}

function ClientHistoryModal({ client, showMoney, onClose }: { client: ClientProfile; showMoney: boolean; onClose: () => void }) {
  const { state, updateClientNotes } = useAppStore();
  const [notes, setNotes] = useState(client.notes);
  const apts = state.appointments
    .filter((a) => a.clientId === client.id)
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const done = apts.filter((a) => a.status === "completed");
  const spent = done.reduce((s, a) => s + a.price, 0);
  const noShows = apts.filter((a) => a.status === "cancelled").length;
  const favService = (() => {
    const count = new Map<string, number>();
    done.forEach((a) => count.set(a.serviceId, (count.get(a.serviceId) ?? 0) + 1));
    const top = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
    return top ? state.services.find((s) => s.id === top[0])?.name : undefined;
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label={`Historial de ${client.name}`}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl dark:bg-zinc-900 sm:rounded-2xl"
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{client.name}</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">{client.phone}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-zinc-950">
            <p className="text-lg font-bold text-slate-900 dark:text-white">{done.length}</p>
            <p className="text-[11px] text-slate-500">visitas</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-zinc-950">
            <p className="text-lg font-bold text-slate-900 dark:text-white">{showMoney ? money(spent) : "—"}</p>
            <p className="text-[11px] text-slate-500">gastado</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-zinc-950">
            <p className="text-lg font-bold text-slate-900 dark:text-white">{noShows}</p>
            <p className="text-[11px] text-slate-500">canceladas</p>
          </div>
        </div>
        {favService && (
          <p className="mt-3 text-xs text-slate-600 dark:text-zinc-300">
            Servicio favorito: <strong>{favService}</strong>
          </p>
        )}

        <label className="mt-4 block space-y-1">
          <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
            Notas (preferencias, alergias, tipo de corte…)
          </span>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => notes !== client.notes && updateClientNotes(client.id, notes)}
            className={`${panelInput} w-full`}
          />
        </label>

        <h4 className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">Citas</h4>
        {apts.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">Todavía no tiene citas registradas.</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-white/5">
            {apts.map((a) => (
              <li key={a.id} className="flex items-center justify-between py-2 text-xs">
                <span>
                  <span className="font-mono text-slate-500">{a.date} {a.time}</span>{" "}
                  <span className="text-slate-900 dark:text-white">
                    {state.services.find((s) => s.id === a.serviceId)?.name ?? "Servicio"}
                  </span>
                  <span className="text-slate-400"> · {state.staff.find((s) => s.id === a.staffId)?.name}</span>
                </span>
                <span className="text-slate-500">
                  {STATUS_LABEL[a.status]}
                  {showMoney && ` · ${money(a.price)}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
