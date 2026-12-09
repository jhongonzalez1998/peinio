"use client";

import Image from "next/image";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import type { CloudStatus } from "@/context/AppStoreContext";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-zinc-950">
      <div className="w-full max-w-sm space-y-5 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-white/10 dark:bg-zinc-900">
        <Image src="/brand/svg/isotipo.svg" alt="Peinio" width={56} height={56} className="mx-auto rounded-2xl" />
        {children}
      </div>
    </div>
  );
}

/** Pantalla previa al panel según el estado de la sesión. null = mostrar el panel. */
export function PanelGate({
  status,
  error,
  demoChosen,
  onChooseDemo,
  onRetry,
}: {
  status: CloudStatus;
  error: string | null;
  demoChosen: boolean;
  onChooseDemo: () => void;
  onRetry: () => void;
}) {
  if (status === "disabled" || status === "ready") return null;
  if (status === "signed-out" && demoChosen) return null;

  if (status === "checking" || status === "loading") {
    return (
      <Shell>
        <p className="flex items-center justify-center gap-2 text-sm text-slate-500 dark:text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Cargando tu negocio…
        </p>
      </Shell>
    );
  }

  if (status === "no-business") {
    return (
      <Shell>
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">¡Bienvenido a Peinio!</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
            Tu cuenta está lista. Ahora crea el perfil de tu negocio.
          </p>
        </div>
        <Link href="/onboarding" className="block rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500">
          Crear mi negocio
        </Link>
      </Shell>
    );
  }

  if (status === "error") {
    return (
      <Shell>
        <p className="text-sm text-rose-600 dark:text-rose-300">
          No pudimos cargar tus datos: {error}
        </p>
        <button type="button" onClick={onRetry} className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white">
          Reintentar
        </button>
      </Shell>
    );
  }

  // signed-out
  return (
    <Shell>
      <div>
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">Panel de tu negocio</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
          Inicia sesión para ver tu agenda, clientes y caja.
        </p>
      </div>
      <Link href="/login?next=/panel" className="block rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500">
        Iniciar sesión o crear cuenta
      </Link>
      <button
        type="button"
        onClick={onChooseDemo}
        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/10"
      >
        Ver la demo con datos de ejemplo
      </button>
    </Shell>
  );
}
