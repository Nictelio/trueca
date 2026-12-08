# Trueca (nombre provisional)

Web móvil (PWA) para intercambiar segundas residencias entre particulares verificados en España:
intercambio recíproco, con puntos, en cadena o por acuerdo directo entre dos socios.

## Estado

Primera versión navegable con **datos de ejemplo**. Todavía no hay servicios contratados
(Supabase, Didit, Stripe), así que nada se guarda ni se cobra.

| Parte | Estado |
| --- | --- |
| Pantallas: inicio, búsqueda, ficha, publicar, mensajes, perfil, cómo funcionan los puntos | Hechas, con datos de ejemplo |
| Motor de puntos: fórmula, bonus, acuerdo directo, cancelaciones | Hecho y con pruebas (`src/lib/points`) |
| Esquema de base de datos con libro de puntos de doble entrada | Escrito (`supabase/migrations`), sin aplicar |
| Registro, verificación de identidad, cobro de la cuota | Pendiente de contratar servicios |

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # pruebas del motor de puntos
npm run build
```

Requiere Node 20 o superior. Copia `.env.example` como `.env.local` cuando haya claves.

## Decisiones

- Stack: Next.js + Supabase (PostgreSQL en la UE) + Vercel. App nativa más adelante con React Native.
- Identidad: Didit (plan B Stripe Identity), con alternativa sin selfie biométrico.
- Pagos: Stripe por uso. Cuota 81 €/año y 51 € para fundadores, con la comisión incluida en el precio
  (en España no se puede cobrar recargo por pagar con tarjeta). Métodos: tarjeta, Apple Pay, Google Pay y PayPal.
- Facturas: Stripe Invoicing con una app compatible con VERI\*FACTU.
- Los puntos no se compran ni se venden. Todos los parámetros de la fórmula están en `src/lib/points/config.ts`.

## Activar Supabase

1. En Supabase: *SQL Editor* → pega el contenido de `supabase/migrations/0001_esquema_inicial.sql` → *Run*.
2. En Supabase: *Authentication → URL Configuration* → *Site URL* = la dirección de la web en Vercel, y añade
   `https://<tu-web>/auth/confirmar` en *Redirect URLs*.
3. En Vercel: *Settings → Environment Variables* → añade `NEXT_PUBLIC_SUPABASE_URL` y
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Supabase: *Project Settings → API Keys*) y vuelve a desplegar.

Las casas nuevas se guardan "en revisión"; solo el equipo puede pasarlas a "publicada" tras verificarlas.
