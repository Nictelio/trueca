"use client";

import { useState } from "react";
import Link from "next/link";
import type { Casa } from "@/lib/data/casas";
import { acuerdoDirecto, valorNoche } from "@/lib/points/formula";
import { TEMPORADAS, type Temporada } from "@/lib/points/config";
import { comprobarCompensacion } from "@/lib/points/saldo";
import { noches as contarNoches, sumarDias } from "@/lib/calendario";
import { pts } from "@/lib/format";

export interface PropuestaDirecta {
  miLlegada: string;
  miSalida: string;
  miTemporada: Temporada;
  suLlegada: string;
  suSalida: string;
  suTemporada: Temporada;
  compensar: boolean;
}

export interface PropuestaEstancia {
  llegada: string;
  salida: string;
  temporada: Temporada;
}

const sel = "border border-[#cbd0c8] rounded-lg px-2 min-h-10 bg-white text-sm w-full";
const temporadas = Object.keys(TEMPORADAS) as Temporada[];

function Fechas({
  etiqueta,
  llegada,
  salida,
  temporada,
  hoy,
  onCambio,
}: {
  etiqueta: string;
  llegada: string;
  salida: string;
  temporada: Temporada;
  hoy: string;
  onCambio: (c: { llegada: string; salida: string; temporada: Temporada }) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5 text-[13px] min-w-0">
      <legend className="font-medium mb-1">{etiqueta}</legend>
      <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
        <label className="flex flex-col gap-0.5 text-xs text-gris min-w-0">
          Llegada
          <input type="date" min={hoy} value={llegada} className={sel}
            onChange={(e) => {
              const l = e.target.value;
              if (!l) return;
              onCambio({ llegada: l, salida: salida > l ? salida : sumarDias(l, 1), temporada });
            }} />
        </label>
        <label className="flex flex-col gap-0.5 text-xs text-gris min-w-0">
          Salida
          <input type="date" min={sumarDias(llegada, 1)} max={sumarDias(llegada, 60)} value={salida} className={sel}
            onChange={(e) => e.target.value && onCambio({ llegada, salida: e.target.value, temporada })} />
        </label>
        <label className="flex flex-col gap-0.5 text-xs text-gris">
          Temporada
          <select value={temporada} className={sel} onChange={(e) => onCambio({ llegada, salida, temporada: e.target.value as Temporada })}>
            {temporadas.map((t) => <option key={t} value={t}>{TEMPORADAS[t].nombre}</option>)}
          </select>
        </label>
      </div>
    </fieldset>
  );
}

const nochesDe = (llegada: string, salida: string) => Math.max(1, contarNoches({ desde: llegada, hasta: salida }));

function Botones({ bloqueado, enviando, onCerrar, onEnviar }: { bloqueado: boolean; enviando: boolean; onCerrar: () => void; onEnviar: () => void }) {
  return (
    <div className="flex gap-2">
      <button type="button" onClick={onCerrar} className="flex-1 border border-[#cbd0c8] bg-white font-semibold rounded-xl min-h-11 text-sm">Cancelar</button>
      <button type="button" disabled={bloqueado || enviando} onClick={onEnviar} className="flex-1 bg-pino text-white font-semibold rounded-xl min-h-11 text-sm disabled:opacity-50">
        {enviando ? "Enviando…" : "Enviar propuesta"}
      </button>
    </div>
  );
}

function FaltaSaldo({ falta, children }: { falta: number; children: React.ReactNode }) {
  return (
    <div role="alert" className="text-[13px] bg-[#fff6ee] text-[#6e300a] border border-[#f3d9c2] rounded-xl p-3 flex flex-col gap-2">
      <p className="font-semibold">Te faltan {pts(falta)}.</p>
      <p>Nadie puede quedarse en negativo. Puedes elegir una de estas opciones:</p>
      <ul className="flex flex-col gap-1.5">
        {children}
        <li>
          Ganar puntos <Link href="/como-funcionan-los-puntos" className="underline font-semibold">hospedando antes</Link> a otro socio y proponerlo después.
        </li>
      </ul>
    </div>
  );
}

/**
 * Intercambio directo: yo me alojo en su casa, la otra persona en la mía.
 * Si marcamos compensar y me toca pagar, se comprueba mi saldo: nunca se queda nadie en negativo.
 * La base de datos vuelve a calcularlo todo al recibir la propuesta.
 */
export function PanelAcuerdo({
  nombre, suCasa, miCasa, saldo, hoy, onEnviar, onCerrar, enviando = false,
}: {
  nombre: string;
  suCasa: Casa;
  miCasa: Casa;
  saldo: number;
  hoy: string;
  onEnviar: (p: PropuestaDirecta) => void;
  onCerrar: () => void;
  enviando?: boolean;
}) {
  const [mio, setMio] = useState({ llegada: sumarDias(hoy, 14), salida: sumarDias(hoy, 21), temporada: "media" as Temporada });
  const [suyo, setSuyo] = useState({ llegada: sumarDias(hoy, 14), salida: sumarDias(hoy, 21), temporada: "media" as Temporada });
  const [compensar, setCompensar] = useState(false);
  const misNoches = nochesDe(mio.llegada, mio.salida);

  const r = acuerdoDirecto(
    { socioId: "yo", casaDestino: suCasa, temporada: mio.temporada, noches: misNoches },
    { socioId: "otro", casaDestino: miCasa, temporada: suyo.temporada, noches: nochesDe(suyo.llegada, suyo.salida) },
    compensar,
  );
  const comprobacion = compensar && r.pagador === "yo"
    ? comprobarCompensacion({
        puntos: r.puntos,
        saldo,
        valorNocheMia: valorNoche(suCasa, mio.temporada, { conBonus: false }).huespedNoche,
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

  return (
    <section aria-labelledby="acuerdo-t" className="mx-3 mb-2.5 bg-white border border-[#cbd0c8] rounded-2xl p-3.5 flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="acuerdo-t" className="font-semibold">Intercambio directo</h2>
        <span className="text-xs text-gris">Tu saldo: {pts(saldo)}</span>
      </div>
      <Fechas etiqueta={`Tú en ${suCasa.municipio}`} hoy={hoy} {...mio} onCambio={setMio} />
      <Fechas etiqueta={`${nombre} en ${miCasa.municipio}`} hoy={hoy} {...suyo} onCambio={setSuyo} />
      <p className="text-xs text-gris">Valor de tu estancia: {pts(r.valorA)} · de la suya: {pts(r.valorB)}</p>
      <label className="flex items-center gap-2.5 text-[13px] min-h-11 border border-[#cbd0c8] rounded-xl px-3">
        <input type="checkbox" checked={compensar} onChange={(e) => setCompensar(e.target.checked)} className="size-5 accent-pino" />
        Compensar la diferencia en puntos (los dos tenéis que estar de acuerdo)
      </label>
      <p className="text-[13px] text-pino-oscuro bg-pino-claro rounded-lg px-2.5 py-2" aria-live="polite">{resultado}</p>

      {bloqueado && comprobacion && (
        <FaltaSaldo falta={comprobacion.falta}>
          {comprobacion.nochesQueCaben !== null ? (
            <li>
              <button type="button" onClick={() => setMio({ ...mio, salida: sumarDias(mio.llegada, comprobacion.nochesQueCaben!) })} className="underline font-semibold">
                Quedarte {comprobacion.nochesQueCaben} noches
              </button>{" "}
              en vez de {misNoches}, o probar otra temporada: así te llega el saldo.
            </li>
          ) : (
            <li>Ajustar las noches o elegir temporada baja para que las estancias se igualen.</li>
          )}
          <li>
            <button type="button" onClick={() => setCompensar(false)} className="underline font-semibold">Hacer el intercambio sin compensación</button>{" "}
            si a {nombre} le parece bien.
          </li>
        </FaltaSaldo>
      )}

      <p className="text-[11px] leading-snug text-gris">
        La diferencia sale de la fórmula y no se puede cambiar. Los puntos se apartan al confirmar y llegan a la otra persona 48 horas después de su llegada. En los acuerdos directos no hay bonus.
      </p>
      <Botones bloqueado={bloqueado} enviando={enviando} onCerrar={onCerrar}
        onEnviar={() => onEnviar({ miLlegada: mio.llegada, miSalida: mio.salida, miTemporada: mio.temporada, suLlegada: suyo.llegada, suSalida: suyo.salida, suTemporada: suyo.temporada, compensar })} />
    </section>
  );
}

/** Estancia con puntos en la casa de la otra persona. */
export function PanelEstancia({
  casa, saldo, hoy, onEnviar, onCerrar, enviando = false,
}: {
  casa: Casa;
  saldo: number;
  hoy: string;
  onEnviar: (p: PropuestaEstancia) => void;
  onCerrar: () => void;
  enviando?: boolean;
}) {
  const [f, setF] = useState({ llegada: sumarDias(hoy, 14), salida: sumarDias(hoy, 21), temporada: "media" as Temporada });
  const n = nochesDe(f.llegada, f.salida);
  const d = valorNoche(casa, f.temporada);
  const total = d.huespedNoche * n;
  const caben = Math.floor(saldo / d.huespedNoche);
  const bloqueado = total > saldo;

  return (
    <section aria-labelledby="estancia-t" className="mx-3 mb-2.5 bg-white border border-[#cbd0c8] rounded-2xl p-3.5 flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="estancia-t" className="font-semibold">Estancia con puntos</h2>
        <span className="text-xs text-gris">Tu saldo: {pts(saldo)}</span>
      </div>
      <Fechas etiqueta={`Tú en ${casa.municipio}`} hoy={hoy} {...f} onCambio={setF} />
      <p className="text-[13px] text-pino-oscuro bg-pino-claro rounded-lg px-2.5 py-2" aria-live="polite">
        {n} {n === 1 ? "noche" : "noches"} × {pts(d.huespedNoche)} = {pts(total)}
        {d.anfitrionNoche > d.huespedNoche && ` · el anfitrión recibe ${pts(d.anfitrionNoche * n)} con el bonus`}
      </p>
      {bloqueado && (
        <FaltaSaldo falta={total - saldo}>
          {caben >= 1 ? (
            <li>
              <button type="button" onClick={() => setF({ ...f, salida: sumarDias(f.llegada, caben) })} className="underline font-semibold">
                Quedarte {caben} {caben === 1 ? "noche" : "noches"}
              </button>{" "}
              o venir en temporada baja.
            </li>
          ) : (
            <li>Venir en temporada baja o proponer un intercambio directo con tu casa.</li>
          )}
        </FaltaSaldo>
      )}
      <p className="text-[11px] leading-snug text-gris">
        Los puntos se apartan cuando el anfitrión acepta y le llegan 48 horas después de tu llegada.
      </p>
      <Botones bloqueado={bloqueado} enviando={enviando} onCerrar={onCerrar} onEnviar={() => onEnviar(f)} />
    </section>
  );
}
