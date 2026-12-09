"use client";

import { useCallback, useEffect, useState } from "react";
import type { Appointment, AppState, Business } from "@/types/app";
import { useAppStore } from "@/context/AppStoreContext";
import { formatLocalDate } from "@/data/seed";
import { cloudEnabled, isUuid } from "@/lib/supabase/client";
import { fromIso } from "@/lib/supabase/mappers";
import {
  appointmentByTokenCloud,
  cancelByTokenCloud,
  friendlyError,
  getBusyCloud,
  loadPortalCloud,
  rescheduleByTokenCloud,
} from "@/lib/supabase/cloud";

interface Managed {
  ready: boolean;
  apt?: Appointment;
  business?: Business;
  serviceName?: string;
  staffName?: string;
  /** Estado para calcular horarios libres al reprogramar */
  scheduleState: AppState;
  cancel: () => Promise<{ ok: boolean; error?: string }>;
  reschedule: (date: string, time: string, staffId?: string) => Promise<{ ok: boolean; error?: string }>;
}

/** Cita gestionada por el cliente: token de Supabase (nube) o id local (demo). */
export function useManagedAppointment(id: string | undefined): Managed {
  const store = useAppStore();
  const useCloud = cloudEnabled && isUuid(id);

  const [cloud, setCloud] = useState<{
    apt: Appointment;
    business: Business;
    serviceName: string;
    staffName: string;
    state: AppState;
  } | null>(null);
  const [checked, setChecked] = useState(!useCloud);

  const load = useCallback(async () => {
    if (!id) return;
    const row = await appointmentByTokenCloud(id);
    if (!row) return;
    const portal = await loadPortalCloud(row.business_id, "id");
    if (!portal) return;
    const busy = await getBusyCloud(row.business_id, formatLocalDate(0), 60, id);
    const { date, time } = fromIso(row.starts_at);
    const apt: Appointment = {
      id,
      businessId: row.business_id,
      serviceId: row.service_id,
      staffId: row.staff_id,
      clientId: "",
      clientName: row.client_name,
      clientPhone: "",
      date,
      time,
      durationMin: Math.round(
        (new Date(row.ends_at).getTime() - new Date(row.starts_at).getTime()) / 60000
      ),
      price: Number(row.price),
      status: row.status,
      publicToken: id,
    };
    setCloud({
      apt,
      business: portal.businesses[0],
      serviceName: row.service_name,
      staffName: row.staff_name,
      state: { ...portal, appointments: busy },
    });
  }, [id]);

  useEffect(() => {
    if (!useCloud) return;
    let cancelled = false;
    Promise.resolve()
      .then(load)
      .catch(() => {})
      .finally(() => !cancelled && setChecked(true));
    return () => {
      cancelled = true;
    };
  }, [useCloud, load]);

  if (useCloud) {
    return {
      ready: checked,
      apt: cloud?.apt,
      business: cloud?.business,
      serviceName: cloud?.serviceName,
      staffName: cloud?.staffName,
      scheduleState: cloud?.state ?? store.state,
      cancel: async () => {
        try {
          await cancelByTokenCloud(id!);
          await load();
          return { ok: true };
        } catch (e) {
          return { ok: false, error: friendlyError(e) };
        }
      },
      reschedule: async (date, time, staffId) => {
        try {
          await rescheduleByTokenCloud(id!, date, time, staffId);
          await load();
          return { ok: true };
        } catch (e) {
          return { ok: false, error: friendlyError(e) };
        }
      },
    };
  }

  const apt = store.state.appointments.find((a) => a.id === id);
  return {
    ready: store.hydrated,
    apt,
    business: store.state.businesses.find((b) => b.id === apt?.businessId),
    serviceName: store.state.services.find((s) => s.id === apt?.serviceId)?.name,
    staffName: store.state.staff.find((s) => s.id === apt?.staffId)?.name,
    scheduleState: store.state,
    cancel: async () => {
      if (apt) store.updateAppointmentStatus(apt.id, "cancelled");
      return { ok: true };
    },
    reschedule: async (date, time, staffId) =>
      apt ? store.rescheduleAppointment(apt.id, date, time, staffId) : { ok: false },
  };
}
