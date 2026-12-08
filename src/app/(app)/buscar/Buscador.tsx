"use client";

import { useMemo, useState } from "react";
import { MODOS, REGIONES, type Casa, type Modo, type Region } from "@/lib/data/casas";
import { TarjetaCasa } from "@/components/TarjetaCasa";

function Chip({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      className={`rounded-full px-3 min-h-9 text-[13px] font-medium border ${activo ? "bg-pino text-white border-pino" : "bg-white text-tinta border-[#cbd0c8]"}`}
    >
      {children}
    </button>
  );
}

const normalizar = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function Buscador({ casas, deEjemplo, qInicial = "" }: { casas: Casa[]; deEjemplo: boolean; qInicial?: string }) {
  const [q, setQ] = useState(qInicial);
  const [modo, setModo] = useState<Modo | null>(null);
  const [region, setRegion] = useState<Region | null>(null);
  const [plazas, setPlazas] = useState(1);

  const resultados = useMemo(() => {
    const t = normalizar(q.trim());
    return casas.filter(
      (c) =>
        (!t || normalizar(`${c.titulo} ${c.municipio} ${c.provincia}`).includes(t)) &&
        (!modo || c.modos.includes(modo)) &&
        (!region || c.region === region) &&
        c.plazas >= plazas,
    );
  }, [casas, q, modo, region, plazas]);

  return (
    <div className="px-5 pt-4 pb-8 flex flex-col gap-4">
      <h1 className="sr-only">Buscar casas</h1>
      {deEjemplo && (
        <p className="text-xs text-ocre bg-ocre-claro rounded-lg px-3 py-2">Versión de pruebas: estas casas son ejemplos inventados.</p>
      )}
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        Destino o pueblo
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Ej.: Teruel, Cabo de Gata, La Vera…"
          className="border border-[#cbd0c8] rounded-xl px-3.5 min-h-12 text-[15px] font-normal bg-white"
        />
      </label>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="text-xs font-semibold text-gris mb-1.5">Modo de intercambio</legend>
        <div className="flex gap-1.5 flex-wrap">
          <Chip activo={!modo} onClick={() => setModo(null)}>Todos</Chip>
          {(Object.keys(MODOS) as Modo[]).map((m) => (
            <Chip key={m} activo={modo === m} onClick={() => setModo(m)}>{MODOS[m]}</Chip>
          ))}
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="text-xs font-semibold text-gris mb-1.5">Zona</legend>
        <div className="flex gap-1.5 flex-wrap">
          <Chip activo={!region} onClick={() => setRegion(null)}>Todas</Chip>
          {(Object.keys(REGIONES) as Region[]).map((r) => (
            <Chip key={r} activo={region === r} onClick={() => setRegion(r)}>{REGIONES[r]}</Chip>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center justify-between text-sm font-semibold">
        Plazas mínimas
        <select value={plazas} onChange={(e) => setPlazas(Number(e.target.value))} className="border border-[#cbd0c8] rounded-xl px-3 min-h-11 bg-white font-normal">
          {[1, 2, 4, 6, 8].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <p className="text-[13px] text-gris" aria-live="polite">
        {resultados.length === 1 ? "1 casa disponible" : `${resultados.length} casas disponibles`}
        {resultados.length === 0 && ". Prueba con otra zona o modo."}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {resultados.map((c) => <TarjetaCasa key={c.id} casa={c} />)}
      </div>
    </div>
  );
}
