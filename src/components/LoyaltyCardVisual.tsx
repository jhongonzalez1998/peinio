"use client";

import React from "react";
import { LoyaltyConfig } from "@/types/app";
import { Award, Check, Sparkles } from "lucide-react";

interface LoyaltyCardVisualProps {
  businessName: string;
  loyalty: LoyaltyConfig;
  clientName?: string;
  stamps: number;
  compact?: boolean;
}

const CARD_THEMES: Record<
  LoyaltyConfig["cardTheme"],
  { bg: string; badge: string; stampActive: string; border: string }
> = {
  blue: {
    bg: "from-slate-900 via-blue-950 to-indigo-950",
    badge: "bg-blue-500/20 text-blue-200 border-blue-400/40",
    stampActive: "bg-blue-500 text-white border-blue-300 shadow-blue-500/30",
    border: "border-blue-500/40",
  },
  obsidian: {
    bg: "from-zinc-900 via-zinc-900 to-slate-800",
    badge: "bg-blue-500/20 text-blue-200 border-blue-400/40",
    stampActive: "bg-blue-500 text-white border-blue-300 shadow-blue-500/30",
    border: "border-white/20",
  },
  amber: {
    bg: "from-amber-950/90 via-zinc-900 to-orange-950/80",
    badge: "bg-amber-400/20 text-amber-200 border-amber-400/40",
    stampActive: "bg-amber-400 text-zinc-950 border-amber-200 shadow-amber-400/30",
    border: "border-amber-400/30",
  },
  rose: {
    bg: "from-zinc-900 via-rose-950/80 to-fuchsia-950/70",
    badge: "bg-rose-500/20 text-rose-200 border-rose-400/40",
    stampActive: "bg-rose-400 text-zinc-950 border-rose-200 shadow-rose-400/30",
    border: "border-rose-400/30",
  },
  emerald: {
    bg: "from-zinc-900 via-emerald-950/80 to-teal-950/70",
    badge: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
    stampActive: "bg-emerald-400 text-zinc-950 border-emerald-200 shadow-emerald-400/30",
    border: "border-emerald-400/30",
  },
};

export function LoyaltyCardVisual({
  businessName,
  loyalty,
  clientName,
  stamps,
  compact = false,
}: LoyaltyCardVisualProps) {
  const theme = CARD_THEMES[loyalty.cardTheme] || CARD_THEMES.obsidian;
  const total = Math.max(3, Math.min(10, loyalty.stampsRequired));
  const clampedStamps = Math.min(stamps, total);
  const readyToRedeem = clampedStamps >= total;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border ${theme.border} bg-gradient-to-br ${theme.bg} ${
        compact ? "p-4" : "p-6"
      } shadow-xl`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-zinc-400">
            {businessName}
          </p>
          <h3 className="mt-0.5 text-lg font-semibold text-white flex items-center gap-2">
            {loyalty.programName}
            {readyToRedeem && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-medium text-emerald-300 border border-emerald-500/40">
                <Sparkles className="h-3 w-3" /> ¡Premio listo!
              </span>
            )}
          </h3>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${theme.badge}`}
        >
          <Award className="h-3.5 w-3.5" />
          {clampedStamps}/{total}
        </span>
      </div>

      {clientName && (
        <p className="mt-2 text-xs text-zinc-300">
          Titular: <span className="font-medium text-white">{clientName}</span>
        </p>
      )}

      <div className="mt-4 grid grid-cols-5 sm:grid-cols-6 gap-2.5">
        {Array.from({ length: total }).map((_, idx) => {
          const filled = idx < clampedStamps;
          return (
            <div
              key={idx}
              className={`aspect-square rounded-xl border flex flex-col items-center justify-center transition-all ${
                filled
                  ? `${theme.stampActive} shadow-md`
                  : "border-white/15 bg-white/5 text-zinc-500"
              }`}
            >
              {filled ? (
                <Check className="h-4 w-4 stroke-[2.5]" />
              ) : (
                <span className="text-xs font-mono">{idx + 1}</span>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs">
        <span className="text-zinc-400">Recompensa al completar:</span>
        <span className="font-semibold text-white text-right">
          {loyalty.rewardTitle}
        </span>
      </div>
    </div>
  );
}
