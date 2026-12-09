export const panelCard =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-zinc-900/70";
export const panelInput =
  "rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-white/15 dark:bg-zinc-950 dark:text-white";
export const panelLabel = "text-[11px] font-medium text-slate-500 dark:text-zinc-400";

export function money(n: number): string {
  return `$${n.toLocaleString("es", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}
