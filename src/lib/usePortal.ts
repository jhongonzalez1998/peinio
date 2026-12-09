"use client";

import { useCallback, useEffect, useState } from "react";
import type { AppState } from "@/types/app";
import { useAppStore } from "@/context/AppStoreContext";
import { formatLocalDate } from "@/data/seed";
import { cloudEnabled } from "@/lib/supabase/client";
import { getBusyCloud, loadPortalCloud } from "@/lib/supabase/cloud";

export type PortalSource = "demo" | "cloud";

/**
 * Datos de la página pública de reservas. Si el negocio existe en Supabase se usa
 * la nube; si no, se usa la demo local (los negocios de ejemplo siguen funcionando).
 */
export function usePortal(slug: string | undefined) {
  const { state: demoState, hydrated } = useAppStore();
  const [cloudState, setCloudState] = useState<AppState | null>(null);
  const [checked, setChecked] = useState(!cloudEnabled);

  const refreshBusy = useCallback(async (base: AppState) => {
    const biz = base.businesses[0];
    const busy = await getBusyCloud(biz.id, formatLocalDate(0), 60);
    setCloudState({ ...base, appointments: busy });
  }, []);

  useEffect(() => {
    if (!cloudEnabled || !slug) return;
    let cancelled = false;
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000));
    Promise.race([loadPortalCloud(slug), timeout])
      .then(async (data) => {
        if (cancelled) return;
        if (data) await refreshBusy(data);
      })
      .catch(() => {
        // si falla la nube, se muestra la demo
      })
      .finally(() => !cancelled && setChecked(true));
    return () => {
      cancelled = true;
    };
  }, [slug, refreshBusy]);

  const source: PortalSource = cloudState ? "cloud" : "demo";
  return {
    ready: hydrated && checked,
    source,
    state: cloudState ?? demoState,
    refresh: () => (cloudState ? refreshBusy(cloudState) : Promise.resolve()),
  };
}
