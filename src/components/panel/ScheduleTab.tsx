"use client";

import React, { useState } from "react";
import { CalendarOff, Clock, Lock, Store, X } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { formatLocalDate } from "@/data/seed";
import { getHours, WEEKDAYS } from "@/lib/schedule";
import type { StaffMember } from "@/types/app";
import { panelCard, panelInput, panelLabel } from "./ui";
import { BusinessLogo } from "@/components/BusinessLogo";

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function DayPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {DAY_ORDER.map((d) => {
        const on = value.includes(d);
        return (
          <button
            key={d}
            type="button"
            onClick={() => onChange(on ? value.filter((x) => x !== d) : [...value, d].sort())}
            className={`h-8 w-10 rounded-lg border text-xs font-medium ${
              on
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-slate-50 text-slate-500 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-500"
            }`}
          >
            {WEEKDAYS[d]}
          </button>
        );
      })}
    </div>
  );
}

function StaffScheduleCard({ member }: { member: StaffMember }) {
  const { updateStaffSchedule } = useAppStore();
  const [dayOff, setDayOff] = useState(formatLocalDate(1));
  const upcomingOff = (member.daysOff ?? []).filter((d) => d >= formatLocalDate(0)).sort();

  return (
    <div className={`${panelCard} space-y-4`}>
      <div className="flex items-center gap-3">
        <span className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${member.avatarColor}`}>
          {member.avatarInitials}
        </span>
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{member.name}</p>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            {member.roleLabel}
            {!member.active && " · inactivo"}
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <p className={panelLabel}>Días que trabaja</p>
        <DayPicker value={member.workingDays} onChange={(workingDays) => updateStaffSchedule(member.id, { workingDays })} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="space-y-1">
          <span className={panelLabel}>Entrada</span>
          <input type="time" value={member.workStart} onChange={(e) => updateStaffSchedule(member.id, { workStart: e.target.value })} className={`${panelInput} w-full`} />
        </label>
        <label className="space-y-1">
          <span className={panelLabel}>Salida</span>
          <input type="time" value={member.workEnd} onChange={(e) => updateStaffSchedule(member.id, { workEnd: e.target.value })} className={`${panelInput} w-full`} />
        </label>
        <label className="space-y-1">
          <span className={panelLabel}>Almuerzo desde</span>
          <input type="time" value={member.breakStart ?? ""} onChange={(e) => updateStaffSchedule(member.id, { breakStart: e.target.value || undefined })} className={`${panelInput} w-full`} />
        </label>
        <label className="space-y-1">
          <span className={panelLabel}>hasta</span>
          <input type="time" value={member.breakEnd ?? ""} onChange={(e) => updateStaffSchedule(member.id, { breakEnd: e.target.value || undefined })} className={`${panelInput} w-full`} />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className={panelLabel}>Comisión por servicio (%)</span>
          <input
            type="number"
            min={0}
            max={100}
            value={member.commissionPct ?? 0}
            onChange={(e) => updateStaffSchedule(member.id, { commissionPct: Math.min(100, Math.max(0, Number(e.target.value))) })}
            className={`${panelInput} w-full`}
          />
        </label>
        <div className="space-y-1">
          <span className={panelLabel}>Días libres / vacaciones</span>
          <div className="flex gap-2">
            <input type="date" min={formatLocalDate(0)} value={dayOff} onChange={(e) => setDayOff(e.target.value)} className={`${panelInput} w-full`} />
            <button
              type="button"
              onClick={() => {
                if (!dayOff || member.daysOff?.includes(dayOff)) return;
                updateStaffSchedule(member.id, { daysOff: [...(member.daysOff ?? []), dayOff] });
              }}
              className="shrink-0 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-500"
            >
              Agregar
            </button>
          </div>
        </div>
      </div>
      {upcomingOff.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {upcomingOff.map((d) => (
            <span key={d} className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] text-amber-700 dark:text-amber-300">
              <CalendarOff className="h-3 w-3" /> {d}
              <button
                type="button"
                aria-label={`Quitar ${d}`}
                onClick={() => updateStaffSchedule(member.id, { daysOff: (member.daysOff ?? []).filter((x) => x !== d) })}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function LogoUploader() {
  const { activeBusiness, uploadBusinessLogo } = useAppStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="flex items-center gap-4">
      <BusinessLogo url={activeBusiness.logoUrl} name={activeBusiness.name} size={64} />
      <div className="space-y-1">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/10">
          {busy ? "Subiendo…" : activeBusiness.logoUrl ? "Cambiar logo" : "Subir logo"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setBusy(true);
              setError("");
              const res = await uploadBusinessLogo(file);
              setBusy(false);
              if (!res.ok) setError(res.error ?? "No se pudo subir.");
            }}
          />
        </label>
        <p className="text-[11px] text-slate-500 dark:text-zinc-400">
          {error || "PNG o JPG cuadrado, máx. 2 MB."}
        </p>
      </div>
    </div>
  );
}

export function ScheduleTab() {
  const { state, activeBusiness, activeActor, updateBusinessHours, updateBusinessInfo } = useAppStore();
  const hours = getHours(activeBusiness);

  if (!activeActor.permissions.manage_team) {
    return (
      <div className={`${panelCard} flex items-center gap-3 text-sm text-slate-500 dark:text-zinc-400`}>
        <Lock className="h-4 w-4" /> Solo quien gestiona el equipo puede editar los horarios.
      </div>
    );
  }

  const staff = state.staff.filter((s) => s.businessId === activeBusiness.id && s.role !== "manager");
  const setHours = (patch: Partial<typeof hours>) => updateBusinessHours(activeBusiness.id, { ...hours, ...patch });

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <section className={`${panelCard} space-y-4`}>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <Clock className="h-4 w-4 text-blue-600" /> Horario del negocio
          </h2>
          <div className="space-y-1.5">
            <p className={panelLabel}>Días de atención</p>
            <DayPicker value={hours.openDays} onChange={(openDays) => setHours({ openDays })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className={panelLabel}>Abre</span>
              <input type="time" value={hours.open} onChange={(e) => setHours({ open: e.target.value })} className={`${panelInput} w-full`} />
            </label>
            <label className="space-y-1">
              <span className={panelLabel}>Cierra</span>
              <input type="time" value={hours.close} onChange={(e) => setHours({ close: e.target.value })} className={`${panelInput} w-full`} />
            </label>
            <label className="space-y-1">
              <span className={panelLabel}>Mostrar horarios cada</span>
              <select value={hours.slotStepMin} onChange={(e) => setHours({ slotStepMin: Number(e.target.value) })} className={`${panelInput} w-full`}>
                {[10, 15, 20, 30, 45, 60].map((m) => (
                  <option key={m} value={m}>{m} minutos</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className={panelLabel}>Reservar con al menos</span>
              <select value={hours.minNoticeMin} onChange={(e) => setHours({ minNoticeMin: Number(e.target.value) })} className={`${panelInput} w-full`}>
                {[0, 30, 60, 120, 240, 1440].map((m) => (
                  <option key={m} value={m}>
                    {m === 0 ? "Sin anticipación" : m < 60 ? `${m} min` : m === 1440 ? "1 día" : `${m / 60} h`} de anticipación
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section className={`${panelCard} space-y-4`}>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
            <Store className="h-4 w-4 text-blue-600" /> Datos del negocio
          </h2>
          <LogoUploader />
          {(
            [
              ["name", "Nombre"],
              ["phone", "WhatsApp del negocio (con código de país)"],
              ["address", "Dirección"],
              ["city", "Ciudad"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="block space-y-1">
              <span className={panelLabel}>{label}</span>
              <input
                value={activeBusiness[key]}
                onChange={(e) => updateBusinessInfo(activeBusiness.id, { [key]: e.target.value })}
                className={`${panelInput} w-full`}
              />
            </label>
          ))}
        </section>
      </div>

      <div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Horario de cada profesional</h2>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {staff.map((m) => (
          <StaffScheduleCard key={m.id} member={m} />
        ))}
      </div>
    </div>
  );
}
