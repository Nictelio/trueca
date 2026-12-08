import Link from "next/link";
import { CASAS } from "@/lib/data/casas";
import { TarjetaCasa } from "@/components/TarjetaCasa";
import { IconoCadena, IconoPuntos, IconoReciproco } from "@/components/Iconos";
import { CUOTA_ANUAL_EUR, CUOTA_FUNDADOR_EUR } from "@/lib/points/config";

const MODOS = [
  { Icono: IconoReciproco, titulo: "Recíproco", texto: "Tú vas a su casa y esa persona a la tuya, en las mismas fechas o en otras." },
  { Icono: IconoPuntos, titulo: "Con puntos", texto: "Ganas puntos cuando hospedas y los gastas cuando viajas. Los puntos no se compran." },
  { Icono: IconoCadena, titulo: "En cadena", texto: "Buscamos el círculo por ti: A va a casa de B, B a la de C y C a la de A." },
];

export default function Inicio() {
  const destacadas = CASAS.filter((c) => c.pocaOferta).slice(0, 3);
  return (
    <div className="px-5 pt-6 pb-8 flex flex-col gap-7">
      <section className="flex flex-col gap-3">
        <h1 className="font-display text-[32px] leading-tight font-bold tracking-tight">
          Tu segunda casa, vacía la mitad del año. Intercámbiala.
        </h1>
        <p className="text-[15px] leading-relaxed text-suave">
          Casas de pueblo, de interior y de costa fuera de temporada. Solo particulares verificados. Sin pagar
          alquiler: intercambias o usas puntos.
        </p>
        <div className="flex gap-2.5 mt-1">
          <Link href="/buscar" className="flex-1 text-center bg-pino text-white font-semibold rounded-xl min-h-12 grid place-items-center">
            Buscar casas
          </Link>
          <Link href="/publicar" className="flex-1 text-center border border-pino text-pino bg-white font-semibold rounded-xl min-h-12 grid place-items-center">
            Publicar gratis
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-2.5" aria-labelledby="modos">
        <h2 id="modos" className="font-display text-lg font-semibold">Tres formas de intercambiar</h2>
        {MODOS.map(({ Icono, titulo, texto }) => (
          <div key={titulo} className="bg-white border border-linea rounded-2xl p-3.5 flex gap-3 items-start">
            <span className="text-pino"><Icono /></span>
            <div>
              <h3 className="font-semibold text-[15px]">{titulo}</h3>
              <p className="text-[13px] leading-snug text-suave">{texto}</p>
            </div>
          </div>
        ))}
        <Link href="/como-funcionan-los-puntos" className="text-pino font-semibold text-sm min-h-11 inline-flex items-center">
          Cómo se calculan los puntos
        </Link>
      </section>

      <section className="flex flex-col gap-2.5" aria-labelledby="destacadas">
        <div className="flex justify-between items-baseline">
          <h2 id="destacadas" className="font-display text-lg font-semibold">Esta temporada baja</h2>
          <Link href="/buscar" className="text-pino font-semibold text-sm min-h-11 inline-flex items-center">Ver todas</Link>
        </div>
        {destacadas.map((c) => <TarjetaCasa key={c.id} casa={c} compacta />)}
      </section>

      <section className="bg-pino-oscuro text-white rounded-2xl p-5 flex flex-col gap-2">
        <h2 className="font-display font-semibold text-lg">Publicar es gratis</h2>
        <p className="text-[13px] leading-relaxed text-[#ddebe3]">
          Registrarte, publicar y escribir mensajes no cuesta nada. Solo pagas la cuota anual de {CUOTA_ANUAL_EUR} € cuando
          confirmas tu primer viaje ({CUOTA_FUNDADOR_EUR} € para las primeras 200 casas). Hospedar no cuesta nada.
        </p>
        <Link href="/publicar" className="self-start mt-1 bg-white text-pino-oscuro font-semibold text-sm rounded-xl px-4 min-h-11 grid place-items-center">
          Publicar mi casa
        </Link>
      </section>
    </div>
  );
}
