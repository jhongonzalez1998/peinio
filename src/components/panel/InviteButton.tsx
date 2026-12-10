"use client";

import { useState } from "react";
import { Check, MessageCircle, UserPlus } from "lucide-react";

/** Comparte el enlace para que un profesional cree su cuenta y se una al negocio. */
export function InviteButton({
  name,
  businessName,
  token,
}: {
  name: string;
  businessName: string;
  token: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? `${window.location.origin}/unirse/${token}` : "";
  const text = `Hola ${name.split(" ")[0]}, te invito a ${businessName} en Peinio para que veas tu agenda: ${url}`;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-500/20 dark:text-blue-200"
      >
        <UserPlus className="h-3.5 w-3.5" /> Invitar
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-64 space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-lg dark:border-white/10 dark:bg-zinc-900">
          <p className="text-slate-600 dark:text-zinc-300">
            {name.split(" ")[0]} creará su cuenta con este enlace y verá su agenda.
          </p>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 font-semibold text-white hover:bg-emerald-400"
          >
            <MessageCircle className="h-3.5 w-3.5" /> Enviar por WhatsApp
          </a>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/10"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : null}
            {copied ? "Enlace copiado" : "Copiar enlace"}
          </button>
        </div>
      )}
    </div>
  );
}
