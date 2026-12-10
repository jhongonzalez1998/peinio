import type { Appointment, Business, ServiceItem, StaffMember } from "@/types/app";
import { formatDateLong } from "@/lib/schedule";

/**
 * Número en formato internacional para wa.me (solo dígitos).
 * Ecuador: 0991234567 → 593991234567. Si ya trae código de país, se respeta.
 */
export function cleanPhone(phone: string, defaultCountry = "593"): string {
  const digits = phone.replace(/[^\d]/g, "");
  if (phone.trim().startsWith("+")) return digits;
  if (digits.startsWith("0") && digits.length === 10) return defaultCountry + digits.slice(1);
  if (digits.length === 9 && digits.startsWith("9")) return defaultCountry + digits;
  return digits;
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
