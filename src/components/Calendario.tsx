import { cuadriculaMes, type Periodo } from "@/lib/calendario";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["L", "M", "X", "J", "V", "S", "D"];

/** Meses con las noches libres marcadas. "hoy" llega del servidor para que no dependa del reloj del navegador. */
export function Calendario({ periodos, hoy, meses = 3 }: { periodos: Periodo[]; hoy: string; meses?: number }) {
  const [a, m] = hoy.split("-").map(Number);
  const lista = Array.from({ length: meses }, (_, i) => {
    const total = m - 1 + i;
    return { anio: a + Math.floor(total / 12), mes0: total % 12 };
  });
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {lista.map(({ anio, mes0 }) => (
          <table key={`${anio}-${mes0}`} className="w-full text-center text-[13px] border-separate border-spacing-1">
            <caption className="font-semibold text-sm text-left capitalize mb-1">{MESES[mes0]} {anio}</caption>
            <thead>
              <tr>{DIAS.map((d) => <th key={d} scope="col" className="text-[11px] font-medium text-gris">{d}</th>)}</tr>
            </thead>
            <tbody>
              {cuadriculaMes(anio, mes0, periodos, hoy).map((semana, i) => (
                <tr key={i}>
                  {semana.map((d, j) =>
                    d ? (
                      <td
                        key={j}
                        className={`rounded-lg h-8 ${d.pasado ? "text-[#b4b9b5]" : d.libre ? "bg-[#d6ead9] text-pino-oscuro font-semibold" : "text-suave"}`}
                      >
                        <span aria-hidden="true">{d.dia}</span>
                        <span className="sr-only">{d.dia} de {MESES[mes0]}: {d.pasado ? "pasado" : d.libre ? "libre" : "no disponible"}</span>
                      </td>
                    ) : (
                      <td key={j} />
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
      <p className="flex items-center gap-2 text-xs text-gris">
        <span className="inline-block size-3.5 rounded bg-[#d6ead9]" aria-hidden="true" /> Noche libre para intercambiar
      </p>
    </div>
  );
}
