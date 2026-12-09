"use client";

import { useState } from "react";
import { ocultarContacto } from "@/lib/contacto";
import { aIso } from "@/lib/calendario";
import { useRouter, useSearchParams } from "next/navigation";
import { CASAS, MI_CASA } from "@/lib/data/casas";
import { PanelAcuerdo } from "@/components/PanelAcuerdo";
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

/** Conversaciones de ejemplo, para las casas de muestra o cuando no hay base de datos. */
export function MensajesDemo() {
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
        <p className="text-sm text-suave -mt-1 mb-1">Conversaciones de ejemplo, para que veas cómo funciona.</p>
        {conversaciones.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => router.push(`/mensajes/ejemplo?con=${c.id}`)}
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

  const suCasa = CASAS.find((c) => c.anfitrion.id === abierta.id);
  return (
    <div className="flex flex-col min-h-[calc(100dvh-140px)]">
      <div className="flex items-center gap-2.5 px-3 py-2 bg-white border-b border-linea">
        <button type="button" aria-label="Volver a mensajes" onClick={() => { setAcuerdo(false); router.push("/mensajes/ejemplo"); }} className="size-11 grid place-items-center">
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
      {suCasa && (acuerdo ? (
        <PanelAcuerdo
          nombre={abierta.nombre}
          suCasa={suCasa}
          miCasa={MI_CASA}
          saldo={150}
          hoy={aIso(new Date())}
          onCerrar={() => setAcuerdo(false)}
          onEnviar={(p) => {
            anadir({ mio: true, sistema: true, texto: `Propuesta de intercambio directo: tú del ${p.miLlegada} al ${p.miSalida} en ${suCasa.municipio}, ${abierta.nombre} del ${p.suLlegada} al ${p.suSalida} en ${MI_CASA.municipio}. ${p.compensar ? "Con compensación de puntos." : "Sin compensación."}\n(Ejemplo: en las casas reales la otra persona puede aceptarla desde el chat.)` });
            setAcuerdo(false);
          }}
        />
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
          anadir({ mio: true, texto: ocultarContacto(t) });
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
