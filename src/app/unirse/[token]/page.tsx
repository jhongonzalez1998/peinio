"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { getInviteCloud } from "@/lib/supabase/cloud";

type Invite = Awaited<ReturnType<typeof getInviteCloud>>;

export default function JoinPage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const { cloudStatus, cloudUserEmail, acceptInvite, signOut } = useAppStore();
  const [invite, setInvite] = useState<Invite | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getInviteCloud(token)
      .then((r) => !cancelled && setInvite(r))
      .catch(() => !cancelled && setInvite(null));
    return () => {
      cancelled = true;
    };
  }, [token]);

  const next = `/unirse/${token}`;
  const signedIn = cloudStatus === "ready" || cloudStatus === "no-business";

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-zinc-950">
      <div className="w-full max-w-sm space-y-5 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-white/10 dark:bg-zinc-900">
        <Image src="/brand/svg/isotipo.svg" alt="Peinio" width={56} height={56} className="mx-auto rounded-2xl" />

        {invite === undefined || cloudStatus === "checking" || cloudStatus === "loading" ? (
          <p className="flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Cargando invitación…
          </p>
        ) : !invite || invite.already_used ? (
          <>
            <p className="font-semibold text-slate-900 dark:text-white">
              {invite?.already_used ? "Esta invitación ya fue usada" : "Invitación no válida"}
            </p>
            <p className="text-sm text-slate-500 dark:text-zinc-400">
              Pide al dueño del negocio un enlace nuevo.
            </p>
            <Link href="/panel" className="block text-sm font-medium text-blue-600">
              Ir a mi panel
            </Link>
          </>
        ) : (
          <>
            <div>
              <p className="text-sm text-slate-500 dark:text-zinc-400">Te invitaron a</p>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">{invite.business_name}</h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-zinc-300">
                como <strong>{invite.staff_name}</strong>
                {invite.role_label ? ` · ${invite.role_label}` : ""}
              </p>
            </div>

            {error && (
              <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">{error}</p>
            )}

            {signedIn ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setError("");
                    try {
                      await acceptInvite(token);
                      router.push("/panel");
                    } catch (e) {
                      setError((e as Error).message);
                      setBusy(false);
                    }
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Unirme al equipo
                </button>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Sesión: {cloudUserEmail} ·{" "}
                  <button type="button" onClick={() => signOut()} className="underline">
                    usar otra cuenta
                  </button>
                </p>
              </>
            ) : (
              <Link
                href={`/login?next=${encodeURIComponent(next)}&tab=signup`}
                className="block rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500"
              >
                Crear mi cuenta o iniciar sesión
              </Link>
            )}
          </>
        )}
      </div>
    </div>
  );
}
