import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CASAS, MODOS } from "@/lib/data/casas";
import { connection } from "next/server";
import { disponibilidadCasa, obtenerCasa, resenasCasa } from "@/lib/data/repositorio";
import { aIso, nochesLibresDesde } from "@/lib/calendario";
import { Calendario } from "@/components/Calendario";
import { ListaResenas, Estrellas } from "@/components/Resenas";
import { EXTRAS, TIPOS } from "@/lib/points/config";
import { Calculadora } from "@/components/Calculadora";
import { IconoVolver } from "@/components/Iconos";
import { Paisaje } from "@/components/Paisaje";
import { escribirAnfitrion } from "../../mensajes/acciones";

const ES_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function generateStaticParams() {
  return CASAS.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: PageProps<"/casa/[id]">): Promise<Metadata> {
  const casa = await obtenerCasa((await params).id);
  return casa ? { title: `${casa.titulo} en ${casa.municipio}`, description: casa.descripcion } : {};
}

export default function FichaCasa({ params }: PageProps<"/casa/[id]">) {
  return (
    <Suspense fallback={<p className="px-5 pt-6 text-sm text-gris">Cargando casa…</p>}>
      <Ficha params={params} />
    </Suspense>
  );
}

async function Ficha({ params }: { params: PageProps<"/casa/[id]">["params"] }) {
  const casa = await obtenerCasa((await params).id);
  if (!casa) notFound();

  return (
    <article className="flex flex-col">
      <div className="relative h-60 md:h-80 md:mx-5 md:rounded-[28px] overflow-hidden md:shadow-xl">
        {casa.fotos && casa.fotos.length > 0 ? (
          <div className="absolute inset-0 flex overflow-x-auto snap-x snap-mandatory" aria-label="Fotos de la casa">
            {casa.fotos.map((url, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- fotos ya reducidas al subir
              <img key={url} src={url} alt={`Foto ${i + 1} de ${casa.fotos!.length}`} loading={i === 0 ? "eager" : "lazy"} className="size-full shrink-0 snap-center object-cover" />
            ))}
          </div>
        ) : (
          <Paisaje region={casa.region} className="absolute inset-0 size-full" />
        )}
        <Link href="/buscar" aria-label="Volver a la búsqueda" className="absolute top-3 left-3 size-11 rounded-full bg-white grid place-items-center text-tinta">
          <IconoVolver />
        </Link>
        <span className="absolute bottom-3 right-3 text-[11px] bg-white/90 rounded-full px-2.5 py-1 text-tinta">
          {casa.fotos && casa.fotos.length > 1 ? `${casa.fotos.length} fotos · desliza` : casa.fotos?.length ? "1 foto" : "Ilustración: fotos próximamente"}
        </span>
      </div>
      <div className="px-5 pt-5 pb-8 flex flex-col gap-4">
        <header className="flex flex-col gap-1.5">
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight leading-tight">{casa.titulo}</h1>
          <p className="text-sm text-suave">
            {casa.municipio}, {casa.provincia} · {TIPOS[casa.tipo].nombre} · {casa.plazas} plazas
          </p>
          <ul className="flex gap-1.5 flex-wrap mt-1" aria-label="Verificaciones">
            <li className="text-xs font-semibold text-pino-oscuro bg-pino-claro rounded-full px-2.5 py-1">Identidad verificada</li>
            <li className="text-xs font-semibold text-pino-oscuro bg-pino-claro rounded-full px-2.5 py-1">Vivienda verificada</li>
            {casa.pocaOferta && <li className="text-xs font-semibold text-ocre bg-ocre-claro rounded-full px-2.5 py-1">Zona con poca oferta</li>}
          </ul>
        </header>
        <p className="text-sm leading-relaxed text-[#33403a]">{casa.descripcion}</p>
        {casa.extras.length > 0 && (
          <p className="text-sm text-suave">Incluye: {casa.extras.map((e) => EXTRAS[e].nombre.toLowerCase()).join(", ")}.</p>
        )}
        <div className="flex items-center gap-3 bg-white border border-linea rounded-3xl shadow-sm p-3">
          <div className="size-11 rounded-full bg-[#d8e2ec] grid place-items-center font-bold text-[#2a3b4d]" aria-hidden="true">
            {casa.anfitrion.nombre.charAt(0)}
          </div>
          <div>
            <p className="font-semibold text-sm">{casa.anfitrion.nombre}</p>
            <p className="text-xs text-gris">
              Particular
              {casa.valoracionMedia !== null && <> · ★ {casa.valoracionMedia.toLocaleString("es-ES")}</>} · Acepta:{" "}
              {casa.modos.map((m) => MODOS[m]).join(", ")}
            </p>
          </div>
        </div>
        <section aria-labelledby="disponibilidad-t" className="bg-white border border-linea rounded-3xl shadow-sm p-5 flex flex-col gap-3">
          <h2 id="disponibilidad-t" className="font-semibold text-lg">Fechas libres</h2>
          <Suspense fallback={<p className="text-sm text-gris">Cargando calendario…</p>}>
            <Disponibilidad casaId={casa.id} />
          </Suspense>
        </section>
        <Calculadora casa={casa} anfitrion={casa.anfitrion.nombre} />
        {ES_UUID.test(casa.id) ? (
          <form action={escribirAnfitrion}>
            <input type="hidden" name="casa" value={casa.id} />
            <button type="submit" className="w-full bg-pino text-white font-semibold rounded-xl min-h-12">
              Escribir a {casa.anfitrion.nombre}
            </button>
          </form>
        ) : (
          <Link href={`/mensajes/ejemplo?con=${casa.anfitrion.id}`} className="bg-pino text-white font-semibold rounded-xl min-h-12 grid place-items-center">
            Escribir a {casa.anfitrion.nombre}
          </Link>
        )}
        <p className="text-xs text-gris text-center">
          Desde el chat puedes proponer un intercambio. Teléfonos, correos y dirección exacta se comparten al confirmarlo.
        </p>
        <section aria-labelledby="resenas-t" className="bg-white border border-linea rounded-3xl shadow-sm p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="resenas-t" className="font-semibold text-lg">Reseñas de huéspedes</h2>
            {casa.valoracionMedia !== null && (
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                <Estrellas nota={casa.valoracionMedia} /> {casa.valoracionMedia.toLocaleString("es-ES")}
              </span>
            )}
          </div>
          <Suspense fallback={<p className="text-sm text-gris">Cargando reseñas…</p>}>
            <Resenas casaId={casa.id} />
          </Suspense>
          <p className="text-xs text-gris">
            Solo pueden opinar quienes se han alojado de verdad. Las reseñas se publican cuando escriben los dos o pasan 14 días, para que nadie condicione al otro.
          </p>
        </section>
      </div>
    </article>
  );
}

async function Disponibilidad({ casaId }: { casaId: string }) {
  await connection();
  const hoy = aIso(new Date());
  const periodos = await disponibilidadCasa(casaId, hoy);
  const libres = nochesLibresDesde(periodos, hoy);
  return (
    <>
      <p className="text-sm text-suave">
        {libres > 0 ? `${libres} noches libres en los próximos meses. Escribe al anfitrión para proponer fechas.` : "El anfitrión aún no ha marcado fechas libres. Puedes escribirle igualmente."}
      </p>
      <Calendario periodos={periodos} hoy={hoy} meses={3} />
    </>
  );
}

async function Resenas({ casaId }: { casaId: string }) {
  const resenas = await resenasCasa(casaId);
  return <ListaResenas resenas={resenas} vacio="Aún no hay reseñas. Aparecerán tras los primeros intercambios en esta casa." />;
}
