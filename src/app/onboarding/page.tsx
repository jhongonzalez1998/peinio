"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Sparkles } from "lucide-react";
import { INDUSTRY_PRESETS, PLAN_DEFINITIONS } from "@/data/seed";
import { IndustryType, PlanId } from "@/types/app";
import { useAppStore } from "@/context/AppStoreContext";
import { ThemeToggle } from "@/components/ThemeToggle";

function OnboardingForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPlanParam = searchParams.get("plan") as PlanId | null;
  const { createBusiness, createBusinessCloud, cloudStatus } = useAppStore();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const useCloud = cloudStatus !== "disabled";

  const [industry, setIndustry] = useState<IndustryType>("barberia");
  const [plan, setPlan] = useState<PlanId>(
    initialPlanParam && PLAN_DEFINITIONS[initialPlanParam]
      ? initialPlanParam
      : "prueba_15"
  );
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [firstServiceName, setFirstServiceName] = useState("Corte Clásico");
  const [firstServicePrice, setFirstServicePrice] = useState(18);
  const [firstServiceDuration, setFirstServiceDuration] = useState(40);

  const preset = INDUSTRY_PRESETS[industry];

  const handleIndustryChange = (newInd: IndustryType) => {
    setIndustry(newInd);
    setFirstServiceName(INDUSTRY_PRESETS[newInd].sampleServices[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !ownerName.trim()) return;
    const input = {
      name,
      industry,
      plan,
      city,
      phone,
      ownerName,
      firstServiceName,
      firstServicePrice,
      firstServiceDuration,
    };
    if (!useCloud) {
      createBusiness(input);
      router.push("/panel");
      return;
    }
    if (cloudStatus === "signed-out") {
      router.push("/login?next=/onboarding");
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      await createBusinessCloud(input);
      router.push("/panel");
    } catch (err) {
      setSaveError((err as Error).message);
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100 py-8 px-4 sm:py-10 sm:px-6 transition-colors">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-blue-600 dark:text-zinc-400 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a Peinio
          </Link>
          <ThemeToggle />
        </div>

        <div className="mt-6 flex items-center gap-3">
          <Image src="/brand/svg/isotipo.svg" alt="Peinio" width={40} height={40} priority className="h-10 w-10 rounded-xl shadow-md shadow-blue-600/20" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Crea el perfil de tu negocio en Peinio
            </h1>
            <p className="text-sm text-slate-600 dark:text-zinc-400">
              En menos de 1 minuto tendrás tu panel listo y tu enlace de
              reservas online.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          {/* 1. Industry */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/60">
            <label className="text-sm font-semibold text-slate-900 dark:text-white">
              1. ¿Cuál es el rubro de tu negocio?
            </label>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {(Object.keys(INDUSTRY_PRESETS) as IndustryType[]).map((key) => {
                const item = INDUSTRY_PRESETS[key];
                const selected = industry === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleIndustryChange(key)}
                    className={`rounded-xl border p-3.5 text-left transition-all ${
                      selected
                        ? "border-blue-600 bg-blue-500/10 dark:border-blue-500 dark:bg-blue-500/15"
                        : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-white/10 dark:bg-zinc-950/60 dark:hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 dark:text-white text-sm">
                        {item.label}
                      </span>
                      {selected && (
                        <Check className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                      Equipo: {item.specialistPlural}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Plan */}
          {useCloud ? (
            <div className="rounded-2xl border border-blue-500/30 bg-blue-500/10 p-5 text-sm text-blue-800 dark:text-blue-200">
              <p className="font-semibold">2. Empiezas con 15 días gratis</p>
              <p className="mt-1 text-xs opacity-80">Sin tarjeta. Al terminar eliges el plan que te sirva.</p>
            </div>
          ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/60">
            <label className="text-sm font-semibold text-slate-900 dark:text-white">
              2. Elige tu plan
            </label>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(Object.keys(PLAN_DEFINITIONS) as PlanId[]).map((pKey) => {
                const p = PLAN_DEFINITIONS[pKey];
                const selected = plan === pKey;
                return (
                  <button
                    key={pKey}
                    type="button"
                    onClick={() => setPlan(pKey)}
                    className={`rounded-xl border p-3.5 text-left transition-all ${
                      selected
                        ? "border-blue-600 bg-blue-500/10 dark:border-blue-500 dark:bg-blue-500/15"
                        : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-white/10 dark:bg-zinc-950/60 dark:hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 dark:text-white text-sm">
                        {p.name}
                      </span>
                      <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                        {p.trialDays ? "15 días gratis" : `$${p.priceMonthly}/mes`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">
                      {p.maxStaff === null
                        ? `${preset.specialistPlural} ilimitados`
                        : p.maxStaff === 1
                          ? `1 ${preset.specialistSingular.toLowerCase()} (básico)`
                          : `Hasta ${p.maxStaff} ${preset.specialistPlural.toLowerCase()}`}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
          )}

          {/* 3. Business & Owner details */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/60 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              3. Datos del negocio y primer servicio
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Nombre del negocio *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={`Ej: ${preset.businessExample}`}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Tu nombre (Dueño / Admin) *
                </label>
                <input
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Ej: Mateo Rojas"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Ciudad
                </label>
                <input
                  value={city}
                  placeholder="Ej: Quito"
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-white dark:focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  WhatsApp del negocio
                </label>
                <input
                  value={phone}
                  type="tel"
                  placeholder="Ej: 099 123 4567"
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-white dark:focus:border-blue-500"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 dark:border-white/10 pt-4 grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Primer servicio
                </label>
                <input
                  value={firstServiceName}
                  onChange={(e) => setFirstServiceName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-white dark:focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Precio (USD)
                </label>
                <input
                  type="number"
                  min={1}
                  value={firstServicePrice}
                  onChange={(e) => setFirstServicePrice(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-white dark:focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Duración (min)
                </label>
                <input
                  type="number"
                  min={10}
                  step={5}
                  value={firstServiceDuration}
                  onChange={(e) =>
                    setFirstServiceDuration(Number(e.target.value))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-white/15 dark:bg-zinc-950 dark:text-white dark:focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {saveError && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-700 dark:text-rose-300">
              {saveError}
            </p>
          )}
          {useCloud && cloudStatus === "signed-out" && (
            <p className="text-center text-xs text-slate-500 dark:text-zinc-400">
              Al continuar te pediremos iniciar sesión o crear tu cuenta.
            </p>
          )}
          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors shadow-lg shadow-blue-600/20 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {saving ? "Creando tu negocio…" : "Crear mi negocio y abrir Panel Peinio"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 flex items-center justify-center text-slate-500 dark:text-zinc-400 text-sm">
          Cargando configuración...
        </div>
      }
    >
      <OnboardingForm />
    </Suspense>
  );
}
