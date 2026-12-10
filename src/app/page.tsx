"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Award,
  CalendarCheck,
  Check,
  ChevronRight,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { INDUSTRY_PRESETS, PLAN_DEFINITIONS } from "@/data/seed";
import { IndustryType, PlanId } from "@/types/app";
import { LoyaltyCardVisual } from "@/components/LoyaltyCardVisual";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LandingPage() {
  const [selectedIndustry, setSelectedIndustry] =
    useState<IndustryType>("barberia");

  const preset = INDUSTRY_PRESETS[selectedIndustry];

  const demoBookingSlug =
    selectedIndustry === "peluqueria" ? "atelier-lumiere" : "navaja-co";

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100 flex flex-col transition-colors">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/85 dark:border-white/10 dark:bg-zinc-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Image src="/brand/svg/isotipo.svg" alt="Peinio" width={40} height={40} priority className="h-9 w-9 rounded-xl shadow-lg shadow-blue-600/25" />
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Peinio
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-slate-600 dark:text-zinc-300 md:flex">
            <a
              href="#rubros"
              className="hover:text-blue-600 dark:hover:text-white transition-colors"
            >
              Por rubro
            </a>
            <a
              href="#funciones"
              className="hover:text-blue-600 dark:hover:text-white transition-colors"
            >
              Funcionalidades
            </a>
            <a
              href="#planes"
              className="hover:text-blue-600 dark:hover:text-white transition-colors"
            >
              Planes
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <Link
              href="/panel"
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10 transition-colors sm:px-3.5 sm:text-sm"
            >
              <span className="sm:hidden">Entrar</span>
              <span className="hidden sm:inline">Iniciar sesión</span>
            </Link>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors sm:gap-1.5 sm:px-3.5 sm:text-sm"
            >
              <span className="sm:hidden">Empezar</span>
              <span className="hidden sm:inline">Crear mi negocio</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-white/10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-500/15 via-slate-50 to-slate-50 dark:from-blue-600/20 dark:via-zinc-950 dark:to-zinc-950" />
        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-700 dark:text-blue-300">
                <Sparkles className="h-3.5 w-3.5" />
                Para Barberías, Peluquerías y Centros de Estética
              </div>
              <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:leading-[1.12]">
                Administra tu negocio, equipo y reservas en un solo lugar.
              </h1>
              <p className="mt-4 max-w-2xl text-base text-slate-600 dark:text-zinc-300 sm:text-lg">
                Agenda, clientes, equipo y caja en una sola app. Tus clientes
                reservan en segundos, sin crear cuenta.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/onboarding"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 hover:bg-blue-500 transition-colors"
                >
                  Empezar gratis
                  <ChevronRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/panel"
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10 transition-colors"
                >
                  Ver demo
                </Link>
              </div>

            </div>

            {/* Interactive Industry Preview Card */}
            <div
              id="rubros"
              className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-white/15 dark:bg-zinc-900/90"
            >
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(INDUSTRY_PRESETS) as IndustryType[]).map(
                  (indKey) => {
                    const item = INDUSTRY_PRESETS[indKey];
                    const active = selectedIndustry === indKey;
                    return (
                      <button
                        key={indKey}
                        type="button"
                        onClick={() => setSelectedIndustry(indKey)}
                        className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition-all ${
                          active
                            ? "border-blue-600 bg-blue-600/10 text-blue-700 dark:border-blue-500 dark:bg-blue-500/20 dark:text-white"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 dark:border-white/10 dark:bg-zinc-950/60 dark:text-zinc-400 dark:hover:text-white"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  }
                )}
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-zinc-950/80">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${preset.badgeBg}`}
                    >
                      Perfil: {preset.label}
                    </span>
                    <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                      {preset.businessExample}
                    </h3>
                  </div>
                  <Link
                    href={`/reservar/${demoBookingSlug}`}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10"
                  >
                    Probar reserva →
                  </Link>
                </div>

                <p className="mt-2 text-xs text-slate-600 dark:text-zinc-400">
                  {preset.heroTagline}
                </p>

              </div>

              <div className="mt-4">
                <LoyaltyCardVisual
                  businessName={preset.businessExample}
                  loyalty={{
                    enabled: true,
                    programName: `Club ${preset.label}`,
                    stampsRequired: 6,
                    rewardTitle: `${preset.sampleServices[0]} gratis`,
                    cardTheme:
                      selectedIndustry === "peluqueria"
                        ? "rose"
                        : selectedIndustry === "estetica"
                          ? "emerald"
                          : "blue",
                    stampLabel: "Visita",
                  }}
                  clientName="Cliente Frecuente"
                  stamps={4}
                  compact
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="funciones" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Todo lo que tu negocio necesita
          </h2>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/60">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400">
              <MessageCircle className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">
              Recordatorios por WhatsApp
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400">
              Menos clientes que no llegan.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/60">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">
              Equipo y permisos
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400">
              Cada quien ve solo lo que le corresponde.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/60">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
              <Award className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">
              Tarjeta de fidelización
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400">
              Sellos automáticos en cada visita.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/60">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">
              Reservas online
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400">
              Tu enlace para reservar 24/7, sin crear cuenta.
            </p>
          </div>
        </div>
      </section>

      {/* Plans & Pricing */}
      <section
        id="planes"
        className="border-t border-slate-200 bg-slate-100/70 dark:border-white/10 dark:bg-zinc-900/30 py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Planes
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(Object.keys(PLAN_DEFINITIONS) as PlanId[]).map((planKey) => {
              const plan = PLAN_DEFINITIONS[planKey];
              const featured = plan.id === "pro";
              return (
                <div
                  key={plan.id}
                  className={`relative flex flex-col justify-between rounded-2xl border p-5 ${
                    featured
                      ? "border-blue-600 bg-white shadow-xl shadow-blue-600/10 dark:border-blue-500/70 dark:bg-zinc-900"
                      : "border-slate-200 bg-white dark:border-white/10 dark:bg-zinc-950/80"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        {plan.name}
                      </h3>
                      {plan.badge && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            featured
                              ? "bg-blue-600 text-white"
                              : "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                          }`}
                        >
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
                      {plan.description}
                    </p>
                    <div className="mt-4">
                      {plan.trialDays ? (
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-2xl font-bold text-slate-900 dark:text-white">
                            {plan.trialDays} días
                          </span>
                          <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                            gratis
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl font-bold text-slate-900 dark:text-white">
                            ${plan.priceMonthly}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-zinc-400">
                            USD / mes
                          </span>
                        </div>
                      )}
                      {plan.priceSubtitle && (
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-zinc-500">
                          {plan.priceSubtitle}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 dark:bg-white/5 dark:text-zinc-200">
                      <Users className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                      {plan.maxStaff === null
                        ? "Profesionales ilimitados"
                        : plan.maxStaff === 1
                          ? "1 profesional"
                          : `Hasta ${plan.maxStaff} profesionales`}
                    </div>

                    <ul className="mt-5 space-y-2.5 text-xs text-slate-700 dark:text-zinc-300">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={`/onboarding?plan=${plan.id}`}
                    className={`mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                      featured
                        ? "bg-blue-600 text-white hover:bg-blue-500"
                        : "border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
                    }`}
                  >
                    {plan.trialDays
                      ? "Probar 15 días"
                      : `Elegir ${plan.name}`}
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 dark:border-white/10 py-8 text-center text-xs text-slate-500 dark:text-zinc-500">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} Peinio</p>
          <div className="flex items-center gap-4">
            <Link
              href="/panel"
              className="text-slate-700 hover:text-blue-600 dark:text-zinc-300 dark:hover:text-white"
            >
              Iniciar sesión
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
