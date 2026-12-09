import Link from "next/link";
import type { MiIntercambio, Movimiento } from "@/lib/data/repositorio";
import { num } from "@/lib/format";

const CONCEPTOS: Record<string, string> = {
  bienvenida: "Bienvenida",
  referido: "Por invitar a un socio",
  reserva: "Puntos apartados para tu estancia",
  liberacion: "Hospedaste a un socio",
  bonus: "Bonus de la plataforma",
  cancelacion_devolucion: "Devolución por cancelación",
  cancelacion_retirada: "Retirados por cancelación",
  compensacion_anfitrion: "Compensación porque el anfitrión canceló",
  acuerdo_directo: "Acuerdo directo",
  traspaso_familiar: "Traspaso familiar",
  caducidad: "Caducidad",
};

const ESTADOS: Record<string, string> = {
  confirmado: "Confirmado",
  en_curso: "En curso",
  completado: "Completado",
  cancelado: "Cancelado",
};

const fecha = (iso: string) =>
  new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso),
  );

export function Movimientos({ movimientos }: { movimientos: Movimiento[] }) {
  return (
    <section className="bg-white border border-linea rounded-3xl shadow-sm p-4 flex flex-col gap-2">
      <h2 className="font-semibold">Movimientos de puntos</h2>
      {movimientos.length === 0 ? (
        <p className="text-sm text-suave">Aún no tienes movimientos.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-linea">
          {movimientos.slice(0, 15).map((m) => (
            <li key={m.id} className="py-2 flex justify-between gap-3 text-sm">
              <span>
                {CONCEPTOS[m.concepto] ?? m.concepto}
                {m.casa && <span className="text-gris"> · {m.casa}</span>}
                <span className="block text-xs text-gris">{fecha(m.creado_en)}</span>
              </span>
              <span className={`font-semibold whitespace-nowrap ${m.importe > 0 ? "text-pino-oscuro" : "text-[#9a2a12]"}`}>
                {m.importe > 0 ? "+" : ""}{num(m.importe)} pts
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Fila({ i, yo }: { i: MiIntercambio; yo: string }) {
  return (
    <li className="py-2.5 flex flex-col gap-0.5 text-sm">
      <span className="flex justify-between gap-2">
        <span className="font-medium">{i.modo === "directo" ? "Intercambio directo" : "Estancia con puntos"} con {i.otro ?? "otro socio"}</span>
        <span className="text-xs font-semibold text-ocre whitespace-nowrap">{ESTADOS[i.estado] ?? i.estado}</span>
      </span>
      {i.estancias.map((e, n) => (
        <span key={n} className="text-xs text-gris">
          {e.huesped_id === yo ? "Te alojas" : "Hospedas"} en {e.casa} ({e.municipio}) · {fecha(e.llegada)} → {fecha(e.salida)}
        </span>
      ))}
      {i.conversacion_id && (
        <Link href={`/mensajes/${i.conversacion_id}`} className="self-start text-xs font-semibold text-pino min-h-8 inline-flex items-center">
          Ver conversación
        </Link>
      )}
    </li>
  );
}

export function MisIntercambios({ intercambios, yo }: { intercambios: MiIntercambio[]; yo: string }) {
  const proximos = intercambios.filter((i) => i.estado === "confirmado" || i.estado === "en_curso").reverse();
  const pasados = intercambios.filter((i) => i.estado === "completado" || i.estado === "cancelado");
  return (
    <section className="bg-white border border-linea rounded-3xl shadow-sm p-4 flex flex-col gap-2">
      <h2 className="font-semibold">Mis intercambios</h2>
      {intercambios.length === 0 ? (
        <p className="text-sm text-suave">
          Aún no tienes intercambios. <Link href="/buscar" className="text-pino font-semibold">Busca una casa</Link> y escribe a su anfitrión.
        </p>
      ) : (
        <>
          <h3 className="text-xs font-semibold text-gris uppercase tracking-wide mt-1">Próximos</h3>
          {proximos.length ? <ul className="flex flex-col divide-y divide-linea">{proximos.map((i) => <Fila key={i.id} i={i} yo={yo} />)}</ul> : <p className="text-sm text-suave">Ninguno ahora mismo.</p>}
          {pasados.length > 0 && (
            <details className="mt-1">
              <summary className="text-xs font-semibold text-gris uppercase tracking-wide cursor-pointer min-h-8 flex items-center">Anteriores ({pasados.length})</summary>
              <ul className="flex flex-col divide-y divide-linea">{pasados.map((i) => <Fila key={i.id} i={i} yo={yo} />)}</ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
