"use client";

import { useState } from "react";
import Link from "next/link";
import type { Casa } from "@/lib/data/casas";
import { acuerdoDirecto, valorNoche } from "@/lib/points/formula";
import { TEMPORADAS, type Temporada } from "@/lib/points/config";
import { comprobarCompensacion } from "@/lib/points/saldo";
import { pts } from "@/lib/format";

/**
 * Propuesta de intercambio directo: yo me alojo en su casa, la otra persona en la mía.
 * Si marcamos compensar y me toca pagar, se comprueba mi saldo: nunca se queda nadie en negativo.
 */
export function PanelAcuerdo({
  nombre,
  suCasa,
  miCasa,
  saldo,
  onEnviar,
  onCerrar,
  enviando = false,
}: {
  nombre: string;
  suCasa: Casa;
  miCasa: Casa;
  saldo: number;
  onEnviar: (texto: string) => void;
  onCerrar: () => void;
  enviando?: boolean;
}) {
  const [miTemporada, setMiTemporada] = useState<Temporada>("media");
  const [suTemporada, setSuTemporada] = useState<Temporada>("media");
  const [misNoches, setMisNoches] = useState(7);
  const [susNoches, setSusNoches] = useState(7);
  const [compensar, setCompensar] = useState(false);

  const r = acuerdoDirecto(
    { socioId: "yo", casaDestino: suCasa, temporada: miTemporada, noches: misNoches },
    { socioId: "otro", casaDestino: miCasa, temporada: suTemporada, noches: susNoches },
    compensar,
  );
  const pagoYo = compensar && r.pagador === "yo";
  const comprobacion = pagoYo
    ? comprobarCompensacion({
        puntos: r.puntos,
        saldo,
        valorNocheMia: valorNoche(suCasa, miTemporada, { conBonus: false }).huespedNoche,
        misNoches,
        valorSuyo: r.valorB,
      })
    : null;
  const bloqueado = comprobacion !== null && !comprobacion.ok;

  const resultado = !compensar
    ? "Sin compensación: nadie paga ni recibe puntos."
    : r.puntos === 0
      ? "Las dos estancias valen lo mismo: no hay diferencia."
      : r.pagador === "yo"
        ? `Tú pagarías ${pts(r.puntos)} a ${nombre}${nombre.endsWith(".") ? "" : "."}`
        : `${nombre} te pagaría ${pts(r.puntos)} (se comprobará su saldo cuando acepte).`;

  const sel = "border border-[#cbd0c8] rounded-lg px-2 min-h-10 bg-white text-sm";
  const temporada = (t: Temporada) => TEMPORADAS[t].nombre.toLowerCase();
  return (
    <section aria-labelledby="acuerdo-t" className="mx-3 mb-2.5 bg-white border border-[#cbd0c8] rounded-2xl p-3.5 flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="acuerdo-t" className="font-semibold">Intercambio directo</h2>
        <span className="text-xs text-gris">Tu saldo: {pts(saldo)}</span>
      </div>
      <div className="grid grid-cols-[1fr_auto_auto] gap-2 items-center text-[13px]">
        <span>Tú en {suCasa.municipio}</span>
        <select aria-label="Tu temporada" value={miTemporada} onChange={(e) => setMiTemporada(e.target.value as Temporada)} className={sel}>
          {(Object.keys(TEMPORADAS) as Temporada[]).map((t) => <option key={t} value={t}>{TEMPORADAS[t].nombre}</option>)}
        </select>
        <input aria-label="Tus noches" type="number" min={1} max={60} value={misNoches} onChange={(e) => setMisNoches(Math.max(1, Number(e.target.value) || 1))} className={`${sel} w-16`} />
        <span>{nombre} en {miCasa.municipio}</span>
        <select aria-label={`Temporada de ${nombre}`} value={suTemporada} onChange={(e) => setSuTemporada(e.target.value as Temporada)} className={sel}>
          {(Object.keys(TEMPORADAS) as Temporada[]).map((t) => <option key={t} value={t}>{TEMPORADAS[t].nombre}</option>)}
        </select>
        <input aria-label={`Noches de ${nombre}`} type="number" min={1} max={60} value={susNoches} onChange={(e) => setSusNoches(Math.max(1, Number(e.target.value) || 1))} className={`${sel} w-16`} />
      </div>
      <p className="text-xs text-gris">Valor de tu estancia: {pts(r.valorA)} · de la suya: {pts(r.valorB)}</p>
      <label className="flex items-center gap-2.5 text-[13px] min-h-11 border border-[#cbd0c8] rounded-xl px-3">
        <input type="checkbox" checked={compensar} onChange={(e) => setCompensar(e.target.checked)} className="size-5 accent-pino" />
        Compensar la diferencia en puntos (los dos tenéis que marcarlo)
      </label>
      <p className="text-[13px] text-pino-oscuro bg-pino-claro rounded-lg px-2.5 py-2" aria-live="polite">{resultado}</p>

      {bloqueado && comprobacion && (
        <div role="alert" className="text-[13px] bg-[#fff6ee] text-[#6e300a] border border-[#f3d9c2] rounded-xl p-3 flex flex-col gap-2">
          <p className="font-semibold">Te faltan {pts(comprobacion.falta)} para compensar la diferencia.</p>
          <p>Nadie puede quedarse en negativo. Puedes elegir una de estas opciones:</p>
          <ul className="flex flex-col gap-1.5">
            {comprobacion.nochesQueCaben !== null && (
              <li>
                <button type="button" onClick={() => setMisNoches(comprobacion.nochesQueCaben!)} className="underline font-semibold">
                  Quedarte {comprobacion.nochesQueCaben} noches
                </button>{" "}
                en vez de {misNoches}, o probar otra temporada: así te llega el saldo.
              </li>
            )}
            {comprobacion.nochesQueCaben === null && <li>Ajustar las noches o elegir temporada baja para que las estancias se igualen.</li>}
            <li>
              <button type="button" onClick={() => setCompensar(false)} className="underline font-semibold">Hacer el intercambio sin compensación</button>{" "}
              si a {nombre} le parece bien.
            </li>
            <li>
              Ganar puntos <Link href="/como-funcionan-los-puntos" className="underline font-semibold">hospedando antes</Link> a otro socio y proponerlo después.
            </li>
          </ul>
        </div>
      )}

      <p className="text-[11px] leading-snug text-gris">
        La diferencia sale de la fórmula y no se puede cambiar. Los puntos se apartan al confirmar y llegan a la otra persona 48 horas después de su llegada. En los acuerdos directos no hay bonus.
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={onCerrar} className="flex-1 border border-[#cbd0c8] bg-white font-semibold rounded-xl min-h-11 text-sm">Cancelar</button>
        <button
          type="button"
          disabled={bloqueado || enviando}
          onClick={() =>
            onEnviar(
              `Propuesta de intercambio directo: yo ${misNoches} noches en ${suCasa.municipio} (temporada ${temporada(miTemporada)}), tú ${susNoches} noches en ${miCasa.municipio} (temporada ${temporada(suTemporada)}). ${
                !compensar ? "Sin compensación en puntos." : r.puntos === 0 ? "Las estancias valen lo mismo." : `Diferencia: ${pts(r.puntos)}, ${r.pagador === "yo" ? "la pago yo" : "la pagas tú"}.`
              }`,
            )
          }
          className="flex-1 bg-pino text-white font-semibold rounded-xl min-h-11 text-sm disabled:opacity-50"
        >
          {enviando ? "Enviando…" : "Enviar propuesta"}
        </button>
      </div>
    </section>
  );
}
