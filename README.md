# Peinio

App para barberías, peluquerías, salones de belleza y spa: agenda de turnos, gestión de clientes y personal, permisos por rol, tarjetas de fidelidad y reservas online.

## Stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS 4, lucide-react
- Datos de prototipo guardados en `localStorage` (sin backend todavía)

## Desarrollo

```bash
npm install
npm run dev
```

Abre http://localhost:3000.

## Rutas

- `/` — landing
- `/onboarding` — crear un negocio
- `/panel` — panel de gestión
- `/reservar/[slug]` — página pública de reservas

## Marca

Logos en `public/brand/` (SVG y PNG). Colores: `#065BFA` → `#0FA4F5`.
