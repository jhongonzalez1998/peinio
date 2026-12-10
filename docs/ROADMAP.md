# Peinio · Hoja de ruta

## ✅ Hecho (prototipo, datos en el navegador)

- Horario del negocio (días, apertura/cierre, intervalo de horarios, anticipación mínima).
- Horario por profesional: días, entrada/salida, almuerzo, días libres y % de comisión.
- Reservas públicas con horarios calculados según duración del servicio y choques.
- Página `/cita/[id]` para que el cliente cancele o reprograme.
- Recordatorio por WhatsApp con un clic (mensaje listo + enlace para gestionar la cita).
- Caja y reportes: ingresos, por cobrar, ticket promedio, cancelaciones, método de pago,
  servicios más vendidos y comisiones por profesional.
- Historial del cliente con notas, visitas, gasto y servicio favorito.
- App instalable (PWA) con íconos de Peinio.
- Esquema de base de datos listo: `supabase/schema.sql`.

## 1. Backend con Supabase (en curso)

Conectado: login/registro (`/login`), creación del negocio en la nube, panel con
datos reales (sin sesión se puede ver la demo), reservas públicas y gestión de
citas por token. Migraciones: `supabase/schema.sql` y `supabase/002_onboarding_y_portal.sql`.

También: invitaciones al personal (`/unirse/[token]`), logo del negocio (Storage
`logos`) y prueba de 15 días obligatoria; el plan solo lo cambia el sistema de
pagos. Migración: `supabase/003_invitaciones_logo_prueba.sql`.

### Configuración original

Necesita que tú crees la cuenta:

1. Crear cuenta y proyecto en https://supabase.com (plan gratis).
2. SQL Editor → pegar `supabase/schema.sql` → Run.
3. Authentication → activar Email (y opcional Google).
4. Copiar `.env.example` como `.env.local` con la URL y la anon key del proyecto.

Luego: reemplazar `AppStoreContext` (localStorage) por llamadas a Supabase,
login para dueño/personal, y usar `public_token` en el enlace `/cita/[token]`.

Pendiente de revisar al migrar: la política pública de `staff` expone todas las
columnas; conviene una vista pública solo con nombre, especialidad y horario.

## 2. Recordatorios automáticos por WhatsApp

Opciones: WhatsApp Cloud API (Meta, plantillas aprobadas) o Twilio.
Requiere cuenta de Meta Business y número verificado. Un cron (Supabase
Edge Function programada o Vercel Cron) enviaría 24 h y 2 h antes.

## 3. Cobro de suscripciones con PagoPlux

Decisión: usar **PagoPlux** (cuenta ya activa, soporta pagos recurrentes).

- Botón de pago de PagoPlux en el panel para elegir plan (modo recurrente).
- Webhook de PagoPlux → función del servidor (Supabase Edge Function o ruta de
  Next) que actualiza `businesses.plan` y la fecha de vencimiento.
- PagoPlux no firma el webhook: proteger con Basic auth / token secreto en la
  URL, verificar monto y plan, e ignorar notificaciones repetidas.
- Bloquear el panel cuando vence `trial_ends_at` o el pago no se renueva.
- Necesario: documentación de integración de PagoPlux y credenciales de sandbox.

## 4. Deuda técnica

- Seguir dividiendo `src/app/panel/page.tsx` (agenda, equipo, clientes,
  fidelización, servicios) en componentes como `src/components/panel/*`.
- Zona horaria por negocio al pasar a Supabase (`businesses.timezone`).
