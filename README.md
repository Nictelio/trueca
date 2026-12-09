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

## Panel de revisión

1. Ejecuta `supabase/migrations/0002_revision_y_verificacion.sql` en el *SQL Editor*.
2. Entra en la web con tu correo una vez (se crea tu perfil) y hazte revisor en el *SQL Editor*:
   `update public.perfiles set es_revisor = true where id = (select id from auth.users where email = 'tu@correo');`
3. En `/revision` verás las casas pendientes. Solo se puede publicar si la identidad del propietario está
   verificada (por Didit o a mano por videollamada). Si rechazas, el motivo es obligatorio y el propietario lo ve en su perfil.

## Reseñas y calendario

Ejecuta `supabase/migrations/0003_resenas_y_calendario.sql` en el *SQL Editor*.

- **Calendario**: cada propietario marca sus periodos libres en *Mi perfil → Calendario*. La base de datos impide solapes.
- **Reseñas**: solo tras una estancia realizada, en los dos sentidos, durante los 14 días siguientes a la salida.
  Son ciegas: se publican cuando escriben los dos o pasan 14 días. Quien la recibe puede responder una vez.
  El equipo puede ocultar (con motivo) insultos o datos personales desde `/revision`, nunca una reseña por ser negativa.

## Activar Didit (verificación de identidad)

1. Crea la cuenta en Didit y un *workflow* de verificación de identidad (documento + prueba de vida).
2. En Didit, añade un webhook a `https://<tu-web>/api/didit/webhook` con el evento `status.updated`.
3. En Vercel añade como **Secreto**: `DIDIT_API_KEY`, `DIDIT_WORKFLOW_ID`, `DIDIT_WEBHOOK_SECRET` y
   `SUPABASE_SECRET_KEY` (Supabase: *API Keys → Secret keys*). Vuelve a desplegar.

Sin estas claves, el botón "Verificar mi identidad" explica que de momento se verifica por videollamada.
Solo guardamos el resultado (verificada o no) y el id de la sesión; el documento y el selfie se quedan en Didit.

## Mensajes y control de saldo

- Migración `supabase/migrations/0004_mensajes_reales.sql`.
- Las conversaciones se abren desde la ficha de una casa (`iniciar_conversacion`).
- Hasta que el intercambio está confirmado, la base de datos oculta teléfonos, correos y enlaces en cada mensaje (`ocultar_contacto`). `src/lib/contacto.ts` repite el filtro solo para avisar antes de enviar.
- La dirección exacta vive en `direcciones_casa`: la ve el dueño y, tras confirmar, el huésped.
- Ningún socio puede quedar en negativo (trigger `saldo_no_negativo`). `retener_puntos` aparta los puntos del huésped al confirmar y `liberar_retenciones` los pasa al anfitrión 48 h después de la llegada. Las dos solo se llaman desde el servidor.
- Las casas de ejemplo usan el chat de demostración en `/mensajes/ejemplo`.

## Propuestas y confirmación

- Migración `supabase/migrations/0005_proponer_y_confirmar.sql`.
- Desde el chat se propone una **estancia con puntos** (`proponer_estancia`) o un **intercambio directo** (`proponer_directo`). Los puntos los calcula la base de datos con `valor_noche`, que es una copia de `src/lib/points/formula.ts`. Si cambias una, cambia la otra.
- La otra persona pulsa **Aceptar y confirmar** (`aceptar_propuesta`). En ese momento:
  - se comprueba que la casa no esté ya reservada en esas fechas;
  - se apartan los puntos (`retener_puntos`);
  - el chat deja de ocultar los datos de contacto;
  - el huésped ve la dirección exacta.
- Las propuestas caducan a las 72 horas. Solo puede haber una pendiente por conversación.
- Cada anfitrión escribe la dirección exacta en `/perfil/casas/[id]/direccion`.
- La cuota todavía no se cobra: la tarjeta solo avisa al huésped de que el viaje la activa.

## Cancelaciones y tarea automática

- Migración `supabase/migrations/0006_cancelar_y_liberar.sql`.
- **Cancelar.** `cancelar_intercambio` aplica las reglas de `src/lib/points/cancelacion.ts`, copiadas en SQL en `reglas_cancelacion`. Si cambias una, cambia la otra.
  - Solo antes de la primera llegada.
  - Queda registro en `cancelaciones`.
  - La fuerza mayor queda pendiente en `/revision`. Si se aprueba (`resolver_fuerza_mayor`), se devuelven los puntos retirados y se quita la marca.
- **Tarea automática.** `tarea_periodica` se ejecuta cada hora con pg_cron y hace tres cosas:
  - caduca las propuestas pendientes;
  - pasa los intercambios a "en curso" y a "completado";
  - paga a los anfitriones 48 h después de la llegada.
- **Corrección.** Las comprobaciones del libro de puntos ahora se ejecutan como security definer.

## Panel del socio

- Migración `supabase/migrations/0007_panel_socio.sql`.
- En `/perfil`, cada socio ve:
  - su saldo real y los puntos apartados;
  - los movimientos de puntos (`mis_movimientos`);
  - sus intercambios, próximos y anteriores (`mis_intercambios`);
  - un enlace para editar cada casa (`/perfil/casas/[id]/editar` → `editar_casa`). Si se cambia la ubicación, las plazas, el tipo, la zona o los extras, la casa vuelve a revisión.
- **150 puntos de bienvenida.** Se dan una sola vez, cuando el equipo aprueba la primera casa del socio (trigger `casas_bienvenida`). En ese momento la identidad ya está verificada.

## Fotos y documento de la vivienda (migración 0008)

- Ejecutar `supabase/migrations/0008_fotos_y_documentos.sql` en el editor SQL de Supabase. Crea dos espacios de Storage:
  - `fotos-casas` (público, JPEG/WebP, 5 MB): las fotos se vuelven a codificar en el navegador antes de subir (`src/lib/imagenes.ts`), lo que elimina EXIF y GPS y las reduce a 1600 px.
  - `documentos-vivienda` (privado, 10 MB): recibo del IBI, suministro o nota simple. Solo lo ven el dueño y el equipo de revisión.
- Al publicar se suben el documento (obligatorio) y hasta 20 fotos. En `/perfil/casas/[id]/fotos` se añaden, borran y eligen portada.
- En `/revision` se ven las fotos y el documento (enlace firmado de 10 minutos). Al aprobar o rechazar, el documento se borra de Storage y la verificación queda cerrada sin ruta (`cerrar_verificacion_vivienda`).
- La ficha y la búsqueda muestran las fotos; si una casa no tiene, se ve la ilustración.

## Registro con contraseña (migración 0009)

- `/entrar` tiene dos pestañas: **Entrar** (correo y contraseña) y **Crear cuenta** (nombre, correo y contraseña de al menos 8 caracteres). Al crear la cuenta, Supabase envía un correo de confirmación; el enlace pasa por `/auth/confirmar` y deja al socio dentro.
- **He olvidado mi contraseña** envía un enlace que lleva a `/cuenta/contrasena` para poner una nueva. Desde el perfil se puede cambiar en cualquier momento.
- Sigue disponible, como alternativa, entrar con un enlace al correo. Quien se registró antes con enlace no tiene contraseña: la crea con «He olvidado mi contraseña».
- La migración 0009 hace que el nombre escrito al registrarse pase al perfil.
- En Supabase → Authentication → Sign In / Providers → Email, «Confirm email» debe estar activado (viene así por defecto).
