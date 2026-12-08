"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CASAS, MI_CASA } from "@/lib/data/casas";
import { acuerdoDirecto } from "@/lib/points/formula";
import { TEMPORADAS, type Temporada } from "@/lib/points/config";
import { pts } from "@/lib/format";
import { IconoVolver } from "@/components/Iconos";

interface Msg { mio: boolean; sistema?: boolean; texto: string }
interface Conversacion { id: string; nombre: string; detalle: string; etiqueta: string; mensajes: Msg[] }

const INICIALES: Conversacion[] = [
  {
    id: "andres", nombre: "Andrés P.", detalle: "Casita blanca · Níjar", etiqueta: "Recíproco",
    mensajes: [
      { mio: false, texto: "Hola Lucía, vi tu cortijo en Cazorla. ¿Te interesaría un intercambio en marzo?" },
      { mio: true, texto: "¡Hola Andrés! Sí, marzo nos viene bien. ¿Del 14 al 21?" },
    ],
  },
  {
    id: "soporte", nombre: "Soporte", detalle: "Verificación de la vivienda", etiqueta: "Ayuda",
    mensajes: [{ mio: false, texto: "Hemos recibido tu recibo del IBI. Lo revisamos en un plazo de 24 a 48 horas." }],
  },
];

function PanelAcuerdo({ con, onEnviar, onCerrar }: { con: Conversacion; onEnviar: (t: string) => void; onCerrar: () => void }) {
  const suCasa = CASAS.find((c) => c.anfitrion.id === con.id);
  const [miTemporada, setMiTemporada] = useState<Temporada>("media");
  const [suTemporada, setSuTemporada] = useState<Temporada>("media");
  const [misNoches, setMisNoches] = useState(7);
  const [susNoches, setSusNoches] = useState(7);
  const [compensar, setCompensar] = useState(false);
  if (!suCasa) return null;

  // Yo me alojo en su casa; esa persona se aloja en la mía.
  const r = acuerdoDirecto(
    { socioId: "yo", casaDestino: suCasa, temporada: miTemporada, noches: misNoches },
    { socioId: con.id, casaDestino: MI_CASA, temporada: suTemporada, noches: susNoches },
    compensar,
  );
  const resultado = !compensar
    ? "Sin compensación: nadie paga ni recibe puntos."
    : r.puntos === 0
      ? "Las dos estancias valen lo mismo: no hay diferencia."
      : r.pagador === "yo"
        ? `Tú pagarías ${pts(r.puntos)} a ${con.nombre}.`
        : `${con.nombre} te pagaría ${pts(r.puntos)}.`;

  const sel = "border border-[#cbd0c8] rounded-lg px-2 min-h-10 bg-white text-sm";
  return (
    <section aria-labelledby="acuerdo-t" className="mx-3 mb-2.5 bg-white border border-[#cbd0c8] rounded-2xl p-3.5 flex flex-col gap-2.5">
      <h2 id="acuerdo-t" className="font-semibold">Intercambio directo</h2>
      <div className="grid grid-cols-[1fr_auto_auto] gap-2 items-center text-[13px]">
        <span>Tú en {suCasa.municipio}</span>
        <select aria-label="Tu temporada" value={miTemporada} onChange={(e) => setMiTemporada(e.target.value as Temporada)} className={sel}>
          {(Object.keys(TEMPORADAS) as Temporada[]).map((t) => <option key={t} value={t}>{TEMPORADAS[t].nombre}</option>)}
        </select>
        <input aria-label="Tus noches" type="number" min={1} max={60} value={misNoches} onChange={(e) => setMisNoches(Math.max(1, Number(e.target.value) || 1))} className={`${sel} w-16`} />
        <span>{con.nombre} en {MI_CASA.municipio}</span>
        <select aria-label={`Temporada de ${con.nombre}`} value={suTemporada} onChange={(e) => setSuTemporada(e.target.value as Temporada)} className={sel}>
          {(Object.keys(TEMPORADAS) as Temporada[]).map((t) => <option key={t} value={t}>{TEMPORADAS[t].nombre}</option>)}
        </select>
        <input aria-label={`Noches de ${con.nombre}`} type="number" min={1} max={60} value={susNoches} onChange={(e) => setSusNoches(Math.max(1, Number(e.target.value) || 1))} className={`${sel} w-16`} />
      </div>
      <p className="text-xs text-gris">Valor de tu estancia: {pts(r.valorA)} · de la suya: {pts(r.valorB)}</p>
      <label className="flex items-center gap-2.5 text-[13px] min-h-11 border border-[#cbd0c8] rounded-xl px-3">
        <input type="checkbox" checked={compensar} onChange={(e) => setCompensar(e.target.checked)} className="size-5 accent-pino" />
        Compensar la diferencia en puntos (los dos tenéis que marcarlo)
      </label>
      <p className="text-[13px] text-pino-oscuro bg-pino-claro rounded-lg px-2.5 py-2" aria-live="polite">{resultado}</p>
      <p className="text-[11px] leading-snug text-gris">La diferencia sale de la fórmula y no se puede cambiar. En los acuerdos directos no hay bonus.</p>
      <div className="flex gap-2">
        <button type="button" onClick={onCerrar} className="flex-1 border border-[#cbd0c8] bg-white font-semibold rounded-xl min-h-11 text-sm">Cancelar</button>
        <button
          type="button"
          onClick={() => onEnviar(`Propuesta de intercambio directo: tú ${misNoches} noches en ${suCasa.municipio} (temporada ${TEMPORADAS[miTemporada].nombre.toLowerCase()}), ${con.nombre} ${susNoches} noches en ${MI_CASA.municipio} (temporada ${TEMPORADAS[suTemporada].nombre.toLowerCase()}). ${resultado}\nEsperando a que ${con.nombre} acepte.`)}
          className="flex-1 bg-pino text-white font-semibold rounded-xl min-h-11 text-sm"
        >
          Enviar propuesta
        </button>
      </div>
    </section>
  );
}

export function Mensajes() {
  const router = useRouter();
  const params = useSearchParams();
  const [conversaciones, setConversaciones] = useState<Conversacion[]>(() => {
    const con = params.get("con");
    const casa = CASAS.find((c) => c.anfitrion.id === con);
    if (casa && !INICIALES.some((c) => c.id === con)) {
      return [{ id: casa.anfitrion.id, nombre: casa.anfitrion.nombre, detalle: `${casa.titulo} · ${casa.municipio}`, etiqueta: "Nueva", mensajes: [] }, ...INICIALES];
    }
    return INICIALES;
  });
  const abierta = conversaciones.find((c) => c.id === params.get("con"));
  const [borrador, setBorrador] = useState("");
  const [acuerdo, setAcuerdo] = useState(false);

  const anadir = (m: Msg) =>
    setConversaciones((cs) => cs.map((c) => (c.id === abierta?.id ? { ...c, mensajes: [...c.mensajes, m] } : c)));

  if (!abierta) {
    return (
      <div className="px-5 pt-5 pb-8 flex flex-col gap-2.5">
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight mb-1.5">Mensajes</h1>
        {conversaciones.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => router.push(`/mensajes?con=${c.id}`)}
            className="text-left flex gap-3 items-center bg-white border border-linea rounded-3xl shadow-sm p-3"
          >
            <span className="size-11 shrink-0 rounded-full bg-[#d8e2ec] grid place-items-center font-bold text-[#2a3b4d]" aria-hidden="true">{c.nombre.charAt(0)}</span>
            <span className="flex-1 min-w-0">
              <span className="flex justify-between gap-2"><span className="font-semibold text-sm">{c.nombre}</span><span className="text-[11px] text-gris">{c.etiqueta}</span></span>
              <span className="block text-xs text-gris">{c.detalle}</span>
              <span className="block text-[13px] text-[#33403a] truncate">{c.mensajes.at(-1)?.texto.split("\n")[0] ?? "Escribe el primer mensaje"}</span>
            </span>
          </button>
        ))}
      </div>
    );
  }

  const puedeAcuerdo = CASAS.some((c) => c.anfitrion.id === abierta.id);
  return (
    <div className="flex flex-col min-h-[calc(100dvh-140px)]">
      <div className="flex items-center gap-2.5 px-3 py-2 bg-white border-b border-linea">
        <button type="button" aria-label="Volver a mensajes" onClick={() => { setAcuerdo(false); router.push("/mensajes"); }} className="size-11 grid place-items-center">
          <IconoVolver />
        </button>
        <div>
          <h1 className="font-semibold">{abierta.nombre}</h1>
          <p className="text-xs text-gris">{abierta.detalle}</p>
        </div>
      </div>
      <ol className="flex-1 px-4 py-3.5 flex flex-col gap-2">
        {abierta.mensajes.map((m, i) => (
          <li
            key={i}
            className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm leading-snug whitespace-pre-line border ${
              m.sistema ? "bg-[#fff6ee] text-[#6e300a] border-[#f3d9c2]" : m.mio ? "bg-pino text-white border-pino" : "bg-white border-linea"
            } ${m.mio ? "self-end" : "self-start"}`}
          >
            {m.texto}
          </li>
        ))}
      </ol>
      {puedeAcuerdo && (acuerdo ? (
        <PanelAcuerdo con={abierta} onCerrar={() => setAcuerdo(false)} onEnviar={(t) => { anadir({ mio: true, sistema: true, texto: t }); setAcuerdo(false); }} />
      ) : (
        <div className="px-3 pb-2">
          <button type="button" onClick={() => setAcuerdo(true)} className="w-full border border-dashed border-pino text-pino bg-white font-semibold rounded-xl min-h-11 text-sm">
            Proponer intercambio directo
          </button>
        </div>
      ))}
      <form
        className="flex gap-2 px-3 py-2.5 bg-white border-t border-linea"
        onSubmit={(e) => {
          e.preventDefault();
          const t = borrador.trim();
          if (!t) return;
          anadir({ mio: true, texto: t });
          setBorrador("");
        }}
      >
        <label htmlFor="borrador" className="sr-only">Escribe un mensaje</label>
        <input id="borrador" value={borrador} onChange={(e) => setBorrador(e.target.value)} placeholder="Escribe un mensaje…" className="flex-1 border border-[#cbd0c8] rounded-full px-3.5 min-h-11 text-sm" />
        <button type="submit" className="bg-pino text-white font-semibold rounded-full px-4 min-h-11 text-sm">Enviar</button>
      </form>
    </div>
  );
}
