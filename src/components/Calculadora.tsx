"use client";

import { useState } from "react";
import Link from "next/link";
import type { DatosCasa } from "@/lib/points/formula";
import { estancia } from "@/lib/points/formula";
import { TEMPORADAS, type Temporada } from "@/lib/points/config";
import { factor, num, pts } from "@/lib/format";

export function Calculadora({ casa, anfitrion }: { casa: DatosCasa; anfitrion: string }) {
  const [temporada, setTemporada] = useState<Temporada>("baja");
  const [noches, setNoches] = useState(3);
  const e = estancia(casa, temporada, noches);
  const d = e.desglose;
  const bonus = [
    d.bonusTemporadaBaja && `+${Math.round(d.bonusTemporadaBaja * 100)} % por temporada baja`,
    d.bonusPocaOferta && `+${Math.round(d.bonusPocaOferta * 100)} % por zona con poca oferta`,
  ].filter(Boolean);

  const filas: [string, string][] = [
    [`Base: 15 + 10 × ${Math.min(10, casa.plazas)} plazas`, num(d.base)],
    ["Tipo de vivienda", factor(d.factorTipo)],
    ["Extras", factor(d.factorExtras)],
    ["Zona", factor(d.factorZona)],
    [`Temporada ${TEMPORADAS[temporada].nombre.toLowerCase()}`, factor(d.factorTemporada)],
    ["Valoraciones", factor(d.factorValoraciones)],
  ];

  return (
    <section aria-labelledby="valor" className="bg-white border border-linea rounded-2xl p-4 flex flex-col gap-3">
      <div className="flex justify-between items-center">
        <h2 id="valor" className="font-display font-semibold text-lg">Valor en puntos</h2>
        <Link href="/como-funcionan-los-puntos" className="text-pino font-semibold text-[13px] min-h-10 inline-flex items-center">
          Cómo se calcula
        </Link>
      </div>
      <div role="radiogroup" aria-label="Temporada" className="flex bg-[#eef0ec] rounded-xl p-1 gap-1">
        {(Object.keys(TEMPORADAS) as Temporada[]).map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={temporada === t}
            onClick={() => setTemporada(t)}
            className={`flex-1 rounded-lg min-h-10 text-[13px] font-semibold ${temporada === t ? "bg-white text-tinta shadow-sm" : "text-gris"}`}
          >
            Temporada {TEMPORADAS[t].nombre.toLowerCase()}
          </button>
        ))}
      </div>
      <div className="flex justify-between items-center">
        <span id="noches-l" className="text-sm">Noches</span>
        <div className="flex items-center gap-2.5" aria-labelledby="noches-l">
          <button type="button" aria-label="Una noche menos" onClick={() => setNoches((n) => Math.max(1, n - 1))} className="size-11 rounded-full border border-[#cbd0c8] bg-white text-xl">−</button>
          <output className="min-w-6 text-center font-bold" aria-live="polite">{noches}</output>
          <button type="button" aria-label="Una noche más" onClick={() => setNoches((n) => Math.min(60, n + 1))} className="size-11 rounded-full border border-[#cbd0c8] bg-white text-xl">+</button>
        </div>
      </div>
      <dl className="flex flex-col gap-1.5 text-[13px] text-[#33403a] border-t border-linea pt-2.5">
        {filas.map(([k, v]) => (
          <div key={k} className="flex justify-between"><dt>{k}</dt><dd>{v}</dd></div>
        ))}
        <div className="flex justify-between font-bold text-tinta text-sm"><dt>Por noche (redondeado a 5)</dt><dd>{pts(d.huespedNoche)}</dd></div>
        <div className="flex justify-between font-bold text-pino text-base"><dt>Total {noches} noches</dt><dd>{pts(e.huespedTotal)}</dd></div>
      </dl>
      <p className="bg-[#fff6ee] rounded-xl px-3 py-2.5 text-xs leading-relaxed text-[#6e300a]">
        {anfitrion} recibiría <strong>{pts(e.anfitrionTotal)}</strong>
        {bonus.length ? ` (${bonus.join(" y ")})` : " (sin bonus en esta temporada)"}. El bonus lo pone la
        plataforma para que haya casas fuera de temporada y en zonas con poca oferta; tú no pagas de más.
      </p>
    </section>
  );
}
