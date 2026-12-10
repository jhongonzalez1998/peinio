/* Operaciones contra Supabase. Todas las funciones lanzan Error con un mensaje en español. */
import type { AppState, Appointment, Business, ClientProfile, StaffMember } from "@/types/app";
import { getSupabase } from "./client";
import {
  appointmentFromRow,
  businessFromRow,
  clientFromRow,
  serviceFromRow,
  staffFromRow,
  staffToRow,
  toIso,
} from "./mappers";

/* eslint-disable @typescript-eslint/no-explicit-any */

function sb() {
  const c = getSupabase();
  if (!c) throw new Error("Supabase no está configurado.");
  return c;
}

export function friendlyError(e: unknown): string {
  const msg = (e as { message?: string })?.message ?? String(e);
  if (/exclu|conflicting key|overlap/i.test(msg))
    return "Ese profesional ya tiene una cita en ese horario.";
  if (/Invalid login credentials/i.test(msg)) return "Correo o contraseña incorrectos.";
  if (/Email not confirmed/i.test(msg))
    return "Confirma tu correo: te enviamos un enlace de activación.";
  if (/User already registered/i.test(msg)) return "Ese correo ya tiene una cuenta. Inicia sesión.";
  if (/Password should be/i.test(msg)) return "La contraseña debe tener al menos 6 caracteres.";
  if (/row-level security|permission denied/i.test(msg))
    return "No tienes permiso para hacer esto.";
  return msg;
}

async function check<T>(p: PromiseLike<{ data: T; error: any }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(friendlyError(error));
  return data;
}

/* ---------------- Sesión ---------------- */

export async function signIn(email: string, password: string) {
  const { error } = await sb().auth.signInWithPassword({ email, password });
  if (error) throw new Error(friendlyError(error));
}

export async function signUp(email: string, password: string, redirectPath = "/panel") {
  const { data, error } = await sb().auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${window.location.origin}${redirectPath}` },
  });
  if (error) throw new Error(friendlyError(error));
  return { needsConfirmation: !data.session };
}

export async function signOut() {
  await sb().auth.signOut();
}

/* ---------------- Espacio de trabajo del usuario ---------------- */

export async function loadWorkspace(userId: string): Promise<AppState | null> {
  const c = sb();
  const mine = await check(c.from("staff").select("*").eq("user_id", userId).eq("active", true));
  if (!mine?.length) return null;
  const bizIds = mine.map((m: any) => m.business_id);

  const from = new Date();
  from.setDate(from.getDate() - 120);

  const [businesses, staff, services, clients, appointments] = await Promise.all([
    check(c.from("businesses").select("*").in("id", bizIds)),
    check(c.from("staff").select("*").in("business_id", bizIds).order("created_at")),
    check(c.from("services").select("*").in("business_id", bizIds)),
    check(c.from("clients").select("*").in("business_id", bizIds).order("name")),
    check(
      c
        .from("appointments")
        .select("*")
        .in("business_id", bizIds)
        .gte("starts_at", from.toISOString())
        .order("starts_at")
    ),
  ]);

  const clientList = (clients as any[]).map(clientFromRow);
  const byId = new Map(clientList.map((cl) => [cl.id, cl]));
  return {
    businesses: (businesses as any[]).map(businessFromRow),
    staff: (staff as any[]).map((r) => staffFromRow(r)),
    services: (services as any[]).map(serviceFromRow),
    clients: clientList,
    appointments: (appointments as any[]).map((r) => appointmentFromRow(r, byId.get(r.client_id))),
    activeBusinessId: mine[0].business_id,
    activeActorId: mine[0].id,
  };
}

export async function createBusinessCloud(input: {
  name: string;
  industry: string;
  plan: string;
  city: string;
  phone: string;
  ownerName: string;
  serviceName: string;
  servicePrice: number;
  serviceDuration: number;
  loyalty: Business["loyalty"];
  tagline: string;
}): Promise<string> {
  return check(
    sb().rpc("create_business", {
      p_name: input.name,
      p_industry: input.industry,
      p_plan: input.plan,
      p_city: input.city,
      p_phone: input.phone,
      p_owner_name: input.ownerName,
      p_service_name: input.serviceName,
      p_service_price: input.servicePrice,
      p_service_duration: input.serviceDuration,
      p_loyalty: input.loyalty,
      p_tagline: input.tagline,
    })
  );
}

export async function updateBusinessCloud(id: string, patch: Record<string, unknown>) {
  await check(sb().from("businesses").update(patch).eq("id", id));
}

export async function insertStaffCloud(m: StaffMember) {
  await check(
    sb().from("staff").insert({ id: m.id, business_id: m.businessId, ...staffToRow(m) })
  );
}

export async function updateStaffCloud(id: string, patch: Partial<StaffMember>) {
  await check(sb().from("staff").update(staffToRow(patch)).eq("id", id));
}

export async function insertServiceCloud(s: {
  id: string;
  businessId: string;
  name: string;
  description: string;
  durationMin: number;
  price: number;
  category: string;
}) {
  await check(
    sb().from("services").insert({
      id: s.id,
      business_id: s.businessId,
      name: s.name,
      description: s.description,
      duration_min: s.durationMin,
      price: s.price,
      category: s.category,
    })
  );
}

export async function updateServiceCloud(id: string, patch: Record<string, unknown>) {
  await check(sb().from("services").update(patch).eq("id", id));
}

export async function insertClientCloud(cl: ClientProfile) {
  await check(
    sb().from("clients").insert({
      id: cl.id,
      business_id: cl.businessId,
      name: cl.name,
      phone: cl.phone.replace(/\s+/g, ""),
      notes: cl.notes,
      preferred_staff_id: cl.preferredStaffId ?? null,
    })
  );
}

export async function updateClientCloud(id: string, patch: Record<string, unknown>) {
  await check(sb().from("clients").update(patch).eq("id", id));
}

export async function insertAppointmentCloud(a: Appointment) {
  const starts = toIso(a.date, a.time);
  const ends = new Date(new Date(starts).getTime() + a.durationMin * 60000).toISOString();
  const row = await check(
    sb()
      .from("appointments")
      .insert({
        id: a.id,
        business_id: a.businessId,
        service_id: a.serviceId,
        staff_id: a.staffId,
        client_id: a.clientId,
        starts_at: starts,
        ends_at: ends,
        price: a.price,
        status: a.status,
        notes: a.notes ?? "",
      })
      .select("public_token")
      .single()
  );
  return (row as any)?.public_token as string | undefined;
}

export async function updateAppointmentCloud(
  id: string,
  patch: Partial<Appointment>
) {
  const row: Record<string, unknown> = {};
  if (patch.status) row.status = patch.status;
  if (patch.paymentMethod) row.payment_method = patch.paymentMethod;
  if ("reminderSentAt" in patch) row.reminder_sent_at = patch.reminderSentAt ?? null;
  if (patch.staffId) row.staff_id = patch.staffId;
  if (patch.date && patch.time && patch.durationMin) {
    const starts = toIso(patch.date, patch.time);
    row.starts_at = starts;
    row.ends_at = new Date(new Date(starts).getTime() + patch.durationMin * 60000).toISOString();
  }
  await check(sb().from("appointments").update(row).eq("id", id));
}

/* ---------------- Portal público (sin sesión) ---------------- */

function busyToAppointments(rows: any[], businessId: string): Appointment[] {
  return rows.map((r, i) => ({
    ...appointmentFromRow({ ...r, id: `busy-${i}`, business_id: businessId, status: "confirmed" }),
  }));
}

export async function getBusyCloud(
  businessId: string,
  fromDate: string,
  days: number,
  excludeToken?: string
): Promise<Appointment[]> {
  const from = toIso(fromDate, "00:00");
  const to = new Date(new Date(from).getTime() + days * 86400000).toISOString();
  const rows = await check(
    sb().rpc("get_busy_slots", {
      p_business: businessId,
      p_from: from,
      p_to: to,
      p_exclude_token: excludeToken ?? null,
    })
  );
  return busyToAppointments(rows as any[], businessId);
}

/** Carga lo necesario para la página de reservas. null si el slug no existe. */
export async function loadPortalCloud(
  slug: string,
  by: "slug" | "id" = "slug"
): Promise<AppState | null> {
  const c = sb();
  const biz = await check(c.from("businesses").select("*").eq(by, slug).maybeSingle());
  if (!biz) return null;
  const business = businessFromRow(biz);
  const [services, staff] = await Promise.all([
    check(c.from("services").select("*").eq("business_id", business.id).eq("active", true)),
    check(c.rpc("get_public_staff", { p_business: business.id })),
  ]);
  return {
    businesses: [business],
    services: (services as any[]).map(serviceFromRow),
    staff: (staff as any[]).map((r) => staffFromRow({ ...r, active: true }, business.id)),
    clients: [],
    appointments: [],
    activeBusinessId: business.id,
    activeActorId: "",
  };
}

export async function bookCloud(input: {
  businessId: string;
  serviceId: string;
  staffId: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  notes?: string;
}): Promise<string> {
  return check(
    sb().rpc("book_appointment", {
      p_business: input.businessId,
      p_service: input.serviceId,
      p_staff: input.staffId,
      p_starts_at: toIso(input.date, input.time),
      p_name: input.name.trim(),
      p_phone: input.phone,
      p_notes: input.notes ?? "",
    })
  );
}

export async function loyaltyByPhoneCloud(businessId: string, phone: string) {
  const rows = await check(
    sb().rpc("get_loyalty_by_phone", { p_business: businessId, p_phone: phone })
  );
  const r = (rows as any[])[0];
  return r ? { name: r.name as string, stamps: r.stamps as number } : null;
}

export async function appointmentByTokenCloud(token: string) {
  const rows = await check(sb().rpc("get_appointment_by_token", { p_token: token }));
  return ((rows as any[])[0] ?? null) as null | {
    id: string;
    business_id: string;
    service_id: string;
    staff_id: string;
    starts_at: string;
    ends_at: string;
    status: Appointment["status"];
    price: number;
    service_name: string;
    staff_name: string;
    client_name: string;
  };
}

export async function cancelByTokenCloud(token: string) {
  await check(sb().rpc("cancel_appointment_by_token", { p_token: token }));
}

export async function rescheduleByTokenCloud(
  token: string,
  date: string,
  time: string,
  staffId?: string
) {
  await check(
    sb().rpc("reschedule_by_token", {
      p_token: token,
      p_starts_at: toIso(date, time),
      p_staff: staffId ?? null,
    })
  );
}

/* ---------------- Invitaciones y logo ---------------- */

export async function getInviteCloud(token: string) {
  const rows = await check(sb().rpc("get_invite", { p_token: token }));
  return ((rows as any[])[0] ?? null) as null | {
    business_name: string;
    staff_name: string;
    role_label: string;
    already_used: boolean;
  };
}

export async function acceptInviteCloud(token: string) {
  await check(sb().rpc("accept_invite", { p_token: token }));
}

export async function uploadLogoCloud(businessId: string, file: File): Promise<string> {
  const ext = (file.name.split(".").pop() || "png").toLowerCase();
  const path = `${businessId}/logo-${Date.now()}.${ext}`;
  const { error } = await sb().storage.from("logos").upload(path, file, {
    upsert: true,
    contentType: file.type,
    cacheControl: "3600",
  });
  if (error) throw new Error(friendlyError(error));
  const url = sb().storage.from("logos").getPublicUrl(path).data.publicUrl;
  await updateBusinessCloud(businessId, { logo_url: url });
  return url;
}
