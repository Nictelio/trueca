import Link from "next/link";
import type { Casa } from "@/lib/data/casas";
import { MODOS } from "@/lib/data/casas";
import { valorNoche } from "@/lib/points/formula";
import { num } from "@/lib/format";
import { Paisaje } from "./Paisaje";

export function TarjetaCasa({ casa, compacta = false }: { casa: Casa; compacta?: boolean }) {
  const desde = valorNoche(casa, "baja").huespedNoche;
  return (
    <Link
      href={`/casa/${casa.id}`}
      className={`group bg-white border border-linea rounded-2xl overflow-hidden flex hover:shadow-lg transition-shadow ${compacta ? "flex-row" : "flex-col"} text-tinta hover:border-pino`}
    >
      <div
        className={`relative overflow-hidden shrink-0 ${compacta ? "w-28 min-h-24" : "h-40"}`}
      >
        {casa.fotos?.[0] ? (
          // eslint-disable-next-line @next/next/no-img-element -- fotos ya reducidas al subir
          <img src={casa.fotos[0]} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <Paisaje region={casa.region} className="absolute inset-0 size-full transition-transform duration-500 group-hover:scale-105" />
        )}
        {!compacta && (
          <>
            <span className="absolute top-2.5 left-2.5 bg-white text-pino-oscuro text-[11px] font-semibold rounded-full px-2 py-0.5">
              Verificada
            </span>
            {casa.pocaOferta && (
              <span className="absolute top-2.5 right-2.5 bg-ocre-claro text-ocre text-[11px] font-semibold rounded-full px-2 py-0.5">
                Zona con poca oferta
              </span>
            )}
          </>
        )}
      </div>
      <div className="p-3.5 flex flex-col gap-1 flex-1">
        <h3 className="font-semibold text-[15px] leading-snug">{casa.titulo}</h3>
        <p className="text-[13px] text-gris">
          {casa.municipio}, {casa.provincia} · {casa.plazas} plazas
          {casa.valoracionMedia !== null && <> · ★ {casa.valoracionMedia.toLocaleString("es-ES")}</>}
        </p>
        <div className="flex justify-between items-center mt-1 gap-2">
          {!compacta && <span className="text-xs text-suave">{casa.modos.map((m) => MODOS[m]).join(" · ")}</span>}
          <span className="text-sm font-bold text-pino">desde {num(desde)} pts/noche</span>
        </div>
      </div>
    </Link>
  );
}
