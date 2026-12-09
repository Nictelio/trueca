import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { usuarioActual } from "@/lib/supabase/server";
import { connection } from "next/server";
import {
  casaPublicadaDe,
  direccionCasa,
  intercambiosConversacion,
  mensajesDe,
  misConversaciones,
  miSaldo,
  obtenerCasa,
  tengoCuotaVigente,
} from "@/lib/data/repositorio";
import { aIso } from "@/lib/calendario";
import { TarjetaIntercambio } from "./TarjetaIntercambio";
import { IconoVolver } from "@/components/Iconos";
import { Chat } from "./Chat";

export const metadata: Metadata = { title: "Conversación", robots: { index: false } };

const hora = (iso: string) =>
  new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" }).format(new Date(iso));

async function Conversacion({ params }: { params: PageProps<"/mensajes/[id]">["params"] }) {
  const { id } = await params;
  const usuario = await usuarioActual();
  if (!usuario) {
    return <p className="px-5 pt-6 text-sm text-suave"><Link href={`/entrar?siguiente=/mensajes/${id}`} className="text-pino font-semibold">Entra</Link> para ver esta conversación.</p>;
  }
  const conv = (await misConversaciones()).find((c) => c.id === id);
  if (!conv) notFound();

  await connection();
  const hoy = aIso(new Date());
  const [mensajes, saldo, casa, intercambios, cuotaVigente] = await Promise.all([
    mensajesDe(id),
    miSaldo(),
    conv.casa_id ? obtenerCasa(conv.casa_id) : undefined,
    intercambiosConversacion(id),
    tengoCuotaVigente(),
  ]);
  const visibles = intercambios.filter((i) => !["cancelado", "caducado"].includes(i.estado)).slice(0, 3);
  const hayPendiente = intercambios.some((i) => i.estado === "propuesto");
  const nombres: Record<string, string> = conv.otro_id ? { [conv.otro_id]: conv.otro_nombre } : {};
  const soyDueno = casa?.anfitrion.id === usuario.id;
  // La casa de la conversación es de quien hospeda; la del otro lado es su primera casa publicada.
  const [suCasa, miCasa] = soyDueno
    ? [conv.otro_id ? await casaPublicadaDe(conv.otro_id) : null, casa ?? null]
    : [casa ?? null, await casaPublicadaDe(usuario.id)];
  // Direcciones de las casas donde me alojo en un intercambio confirmado (en un directo, la de la otra persona).
  const casasDondeVoy = [
    ...new Map(
      intercambios
        .filter((i) => ["confirmado", "en_curso"].includes(i.estado))
        .flatMap((i) => i.estancias.filter((e) => e.huesped_id === usuario.id))
        .map((e) => [e.casa_id, e.casa] as const),
    ),
  ];
  const direcciones = (
    await Promise.all(casasDondeVoy.map(async ([casaId, titulo]) => ({ titulo, d: await direccionCasa(casaId) })))
  ).filter((x) => x.d);

  return (
    <div className="flex flex-col min-h-[calc(100dvh-140px)]">
      <div className="flex items-center gap-2.5 px-3 py-2 bg-white border-b border-linea">
        <Link href="/mensajes" aria-label="Volver a mensajes" className="size-11 grid place-items-center"><IconoVolver /></Link>
        <div className="min-w-0">
          <h1 className="font-semibold">{conv.otro_nombre}</h1>
          {casa && <p className="text-xs text-gris truncate"><Link href={`/casa/${casa.id}`} className="underline">{casa.titulo}</Link> · {casa.municipio}</p>}
        </div>
      </div>

      {conv.confirmada ? (
        direcciones.map(({ titulo, d }) => (
          <div key={titulo} className="mx-3 mt-3 bg-pino-claro text-pino-oscuro rounded-2xl p-3 text-sm">
            <p className="font-semibold">Dirección exacta · {titulo}</p>
            <p>{d!.direccion}</p>
            {d!.indicaciones && <p className="text-xs mt-1 whitespace-pre-line">{d!.indicaciones}</p>}
          </div>
        ))
      ) : (
        <p className="mx-3 mt-3 text-xs text-gris bg-white border border-linea rounded-xl px-3 py-2">
          Teléfonos, correos y enlaces se ocultan hasta confirmar el intercambio. La dirección exacta aparece aquí al confirmar. Así los dos estáis cubiertos por las reglas de cancelación y las reseñas.
        </p>
      )}

      {visibles.map((i) => (
        <TarjetaIntercambio key={i.id} intercambio={i} yo={usuario.id} nombres={nombres} conversacion={id} cuotaVigente={cuotaVigente} hoy={hoy} />
      ))}

      <ol className="flex-1 px-4 py-3.5 flex flex-col gap-2">
        {mensajes.length === 0 && <li className="text-sm text-gris text-center py-6">Saluda y cuenta qué fechas te interesan.</li>}
        {mensajes.map((m) => {
          const mio = m.autor_id === usuario.id;
          return (
            <li key={m.id} className={`max-w-[80%] flex flex-col ${mio ? "self-end items-end" : "self-start items-start"}`}>
              <span
                className={`rounded-2xl px-3 py-2 text-sm leading-snug whitespace-pre-line border ${
                  m.autor_id === null ? "bg-[#fff6ee] text-[#6e300a] border-[#f3d9c2]" : mio ? "bg-pino text-white border-pino" : "bg-white border-linea"
                }`}
              >
                {m.texto}
              </span>
              <span className="text-[10px] text-gris mt-0.5">
                {hora(m.creado_en)}
                {m.filtrado && " · datos de contacto ocultos"}
              </span>
            </li>
          );
        })}
      </ol>

      <Chat
        conversacion={id}
        nombre={conv.otro_nombre}
        suCasa={suCasa}
        miCasa={miCasa}
        casaConPuntos={!soyDueno && casa?.modos.includes("puntos") ? casa : null}
        saldo={saldo}
        hoy={hoy}
        confirmada={conv.confirmada}
        hayPendiente={hayPendiente}
      />
    </div>
  );
}

export default function PaginaConversacion({ params }: PageProps<"/mensajes/[id]">) {
  return (
    <Suspense fallback={<p className="px-5 pt-6 text-sm text-gris">Cargando conversación…</p>}>
      <Conversacion params={params} />
    </Suspense>
  );
}
