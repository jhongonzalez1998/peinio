import type { Appointment, Business, ServiceItem, StaffMember } from "@/types/app";
import { formatDateLong } from "@/lib/schedule";

/** Deja solo dígitos; si no trae código de país, no lo inventa. */
export function cleanPhone(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}

export function whatsappLink(phone: string, text: string): string {
  return `https://wa.me/${cleanPhone(phone)}?text=${encodeURIComponent(text)}`;
}

export function reminderMessage(opts: {
  appointment: Appointment;
  business: Business;
  service?: ServiceItem;
  staff?: StaffMember;
  manageUrl: string;
}): string {
  const { appointment: a, business, service, staff, manageUrl } = opts;
  const first = a.clientName.split(" ")[0];
  return [
    `Hola ${first} 👋, te recordamos tu cita en *${business.name}*:`,
    ``,
    `📅 ${formatDateLong(a.date)} a las ${a.time}`,
    `✂️ ${service?.name ?? "Servicio"}${staff ? ` con ${staff.name}` : ""}`,
    business.address ? `📍 ${business.address}` : "",
    ``,
    `Si necesitas cancelar o cambiar la hora, hazlo aquí: ${manageUrl}`,
  ]
    .filter((l, i, arr) => l !== "" || arr[i - 1] !== "")
    .join("\n");
}
