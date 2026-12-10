"use client";

import React, { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { ThemeToggle } from "@/components/ThemeToggle";

const input =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 dark:border-white/15 dark:bg-zinc-950 dark:text-white";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next") || "/panel";
  // Solo rutas internas, para no redirigir a sitios externos
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/panel";
  const { signIn, signUp, cloudStatus } = useAppStore();
  const [tab, setTab] = useState<"login" | "signup">(
    params.get("tab") === "signup" ? "signup" : "login"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  if (cloudStatus === "disabled") {
    return (
      <p className="text-sm text-slate-500 dark:text-zinc-400">
        Falta configurar Supabase en <code>.env.local</code>.
      </p>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      if (tab === "login") {
        await signIn(email.trim(), password);
        router.push(next);
      } else {
        const { needsConfirmation } = await signUp(email.trim(), password, next);
        if (needsConfirmation) {
          setInfo("Te enviamos un correo para activar tu cuenta. Ábrelo y vuelve a iniciar sesión.");
          setTab("login");
        } else {
          router.push(next === "/panel" ? "/onboarding" : next);
        }
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-950">
        {(["login", "signup"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-lg py-2 text-sm font-medium ${
              tab === t ? "bg-white text-slate-900 shadow-sm dark:bg-zinc-800 dark:text-white" : "text-slate-500"
            }`}
          >
            {t === "login" ? "Iniciar sesión" : "Crear cuenta"}
          </button>
        ))}
      </div>
      <label className="block space-y-1 text-left">
        <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">Correo</span>
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
      </label>
      <label className="block space-y-1 text-left">
        <span className="text-xs font-medium text-slate-600 dark:text-zinc-400">Contraseña</span>
        <input
          type="password"
          required
          minLength={6}
          autoComplete={tab === "login" ? "current-password" : "new-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={input}
        />
      </label>
      {error && <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">{error}</p>}
      {info && <p className="rounded-xl bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">{info}</p>}
      <button
        type="submit"
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        {tab === "login" ? "Entrar" : "Crear mi cuenta"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-zinc-950">
      <div className="flex justify-end p-4">
        <ThemeToggle />
      </div>
      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-sm space-y-6 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-white/10 dark:bg-zinc-900">
          <Link href="/" className="inline-block">
            <Image src="/brand/svg/logotipo.svg" alt="Peinio" width={140} height={45} priority className="mx-auto h-10 w-auto dark:brightness-0 dark:invert" />
          </Link>
          <Suspense fallback={null}>
            <LoginForm />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
