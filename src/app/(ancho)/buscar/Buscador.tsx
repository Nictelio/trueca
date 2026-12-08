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
    <div className="px-5 pt-6 pb-8 flex flex-col gap-5">
      <header className="flex flex-col gap-1.5">
        <h1 className="font-display text-3xl md:text-5xl font-bold tracking-tight">Encuentra tu próxima casa</h1>
        <p className="text-[15px] md:text-lg text-suave">Pueblos, sierra y costa fuera de temporada, de socios verificados.</p>
      </header>
      {deEjemplo && (
        <p className="self-start text-xs text-ocre bg-ocre-claro rounded-full px-3 py-1.5">Versión de pruebas: estas casas son ejemplos inventados.</p>
      )}
      <div className="grid gap-6 lg:grid-cols-[300px_1fr] items-start">
      <div className="bg-white/95 backdrop-blur rounded-3xl shadow-xl shadow-[#9db8c0]/15 border border-linea p-5 flex flex-col gap-4 lg:sticky lg:top-24">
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
      </div>
      <div className="flex flex-col gap-3">
      <p className="text-[13px] text-gris" aria-live="polite">
        {resultados.length === 1 ? "1 casa disponible" : `${resultados.length} casas disponibles`}
        {resultados.length === 0 && ". Prueba con otra zona o modo."}
      </p>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {resultados.map((c) => <TarjetaCasa key={c.id} casa={c} />)}
      </div>
      </div>
      </div>
    </div>
  );
}
