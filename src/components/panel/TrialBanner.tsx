"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import type { Business } from "@/types/app";

/** Días que quedan de prueba gratis (solo modo nube). */
export function TrialBanner({ business }: { business: Business }) {
  const [now] = useState(() => Date.now());
  if (business.plan !== "prueba_15" || !business.trialEndsAt) return null;
  const ms = new Date(business.trialEndsAt).getTime() - now;
  const days = Math.max(0, Math.ceil(ms / 86400000));
  const ended = days === 0;
  return (
    <div
      className={`border-b px-4 py-2 text-xs sm:px-6 ${
        ended
          ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          : "border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-200"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center gap-2">
        <Sparkles className="h-3.5 w-3.5 shrink-0" />
        {ended
          ? "Tu prueba gratis terminó. Escríbenos para activar tu plan."
          : `Prueba gratis: te ${days === 1 ? "queda 1 día" : `quedan ${days} días`}.`}
      </div>
    </div>
  );
}
