import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CASAS, MODOS } from "@/lib/data/casas";
import { obtenerCasa } from "@/lib/data/repositorio";
import { EXTRAS, TIPOS } from "@/lib/points/config";
import { Calculadora } from "@/components/Calculadora";
import { IconoCasa, IconoVolver } from "@/components/Iconos";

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
      <div className="relative h-52 grid place-items-center text-tinta/45" style={{ background: casa.tono }}>
        <IconoCasa className="size-16" />
        <Link href="/buscar" aria-label="Volver a la búsqueda" className="absolute top-3 left-3 size-11 rounded-full bg-white grid place-items-center text-tinta">
          <IconoVolver />
        </Link>
        <span className="absolute bottom-2.5 right-3 text-[11px] bg-white rounded-md px-2 py-0.5 text-tinta">Fotos próximamente</span>
      </div>
      <div className="px-5 pt-5 pb-8 flex flex-col gap-4">
        <header className="flex flex-col gap-1.5">
          <h1 className="font-display text-2xl font-bold leading-tight">{casa.titulo}</h1>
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
        <div className="flex items-center gap-3 bg-white border border-linea rounded-2xl p-3">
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
        <Calculadora casa={casa} anfitrion={casa.anfitrion.nombre} />
        <Link href={`/mensajes?con=${casa.anfitrion.id}`} className="bg-pino text-white font-semibold rounded-xl min-h-12 grid place-items-center">
          Escribir a {casa.anfitrion.nombre}
        </Link>
        <p className="text-xs text-gris text-center">Desde el chat puedes proponer un intercambio recíproco, con puntos o directo.</p>
      </div>
    </article>
  );
}
