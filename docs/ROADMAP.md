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

## 1. Backend con Supabase (siguiente paso)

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

## 3. Cobro de suscripciones

Ecuador: PayPhone o Kushki; internacional: Stripe. Webhook que actualiza
`businesses.plan` y bloquea el panel cuando vence `trial_ends_at`.

## 4. Deuda técnica

- Seguir dividiendo `src/app/panel/page.tsx` (agenda, equipo, clientes,
  fidelización, servicios) en componentes como `src/components/panel/*`.
- Zona horaria por negocio al pasar a Supabase (`businesses.timezone`).
