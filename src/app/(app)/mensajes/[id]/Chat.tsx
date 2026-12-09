"use client";

import { useActionState, useState, useTransition } from "react";
import type { Casa } from "@/lib/data/casas";
import { tieneContacto } from "@/lib/contacto";
import { PanelAcuerdo, PanelEstancia, type PropuestaDirecta, type PropuestaEstancia } from "@/components/PanelAcuerdo";
import { enviarMensaje, proponerDirecto, proponerEstancia, type Resultado } from "../acciones";

export function Chat({
  conversacion,
  nombre,
  suCasa,
  miCasa,
  casaConPuntos,
  saldo,
  hoy,
  confirmada,
  hayPendiente,
}: {
  conversacion: string;
  nombre: string;
  /** Casa de la otra persona y mía, para el intercambio directo (null si alguno no tiene). */
  suCasa: Casa | null;
  miCasa: Casa | null;
  /** Casa de la otra persona en la que puedo alojarme con puntos (null si no aplica). */
  casaConPuntos: Casa | null;
  saldo: number;
  hoy: string;
  confirmada: boolean;
  hayPendiente: boolean;
}) {
  const [borrador, setBorrador] = useState("");
  const [panel, setPanel] = useState<"puntos" | "directo" | null>(null);
  const [errorPropuesta, setErrorPropuesta] = useState("");
  const [proponiendo, iniciar] = useTransition();
  const [estado, accion, enviando] = useActionState<Resultado, FormData>(async (previo, datos) => {
    const r = await enviarMensaje(previo, datos);
    if (r?.ok) setBorrador("");
    return r;
  }, null);

  const proponer = (llamada: () => Promise<Resultado>) =>
    iniciar(async () => {
      setErrorPropuesta("");
      const r = await llamada();
      if (r?.ok) setPanel(null);
      else if (r) setErrorPropuesta(r.mensaje);
    });

  const aviso = !confirmada && tieneContacto(borrador);
  const puedeDirecto = suCasa && miCasa;
  return (
    <>
      {panel === "directo" && suCasa && miCasa && (
        <PanelAcuerdo
          nombre={nombre} suCasa={suCasa} miCasa={miCasa} saldo={saldo} hoy={hoy} enviando={proponiendo}
          onCerrar={() => setPanel(null)}
          onEnviar={(p: PropuestaDirecta) => proponer(() => proponerDirecto(conversacion, { suCasa: suCasa.id, miCasa: miCasa.id }, p))}
        />
      )}
      {panel === "puntos" && casaConPuntos && (
        <PanelEstancia
          casa={casaConPuntos} saldo={saldo} hoy={hoy} enviando={proponiendo}
          onCerrar={() => setPanel(null)}
          onEnviar={(p: PropuestaEstancia) => proponer(() => proponerEstancia(conversacion, p))}
        />
      )}
      {errorPropuesta && <p role="alert" className="mx-3 mb-2 text-sm text-[#9a2a12]">{errorPropuesta}</p>}
      {panel === null && (
        <div className="px-3 pb-2 flex flex-col gap-2">
          {hayPendiente ? (
            <p className="text-xs text-gris text-center">Hay una propuesta pendiente arriba. Para hacer otra, retírala o espera la respuesta.</p>
          ) : (
            <>
              {casaConPuntos && (
                <button type="button" onClick={() => setPanel("puntos")} className="w-full border border-dashed border-pino text-pino bg-white font-semibold rounded-xl min-h-11 text-sm">
                  Proponer estancia con puntos
                </button>
              )}
              {puedeDirecto ? (
                <button type="button" onClick={() => setPanel("directo")} className="w-full border border-dashed border-pino text-pino bg-white font-semibold rounded-xl min-h-11 text-sm">
                  Proponer intercambio directo
                </button>
              ) : (
                <p className="text-xs text-gris text-center">Para un intercambio directo, los dos necesitáis una casa publicada.</p>
              )}
            </>
          )}
        </div>
      )}
      {estado && !estado.ok && <p role="alert" className="mx-3 mb-2 text-sm text-[#9a2a12]">{estado.mensaje}</p>}
      <form action={accion} className="flex flex-col gap-1.5 px-3 py-2.5 bg-white border-t border-linea sticky bottom-0">
        {aviso && (
          <p className="text-xs text-[#6e300a]" aria-live="polite">
            Ese teléfono, correo o enlace se ocultará hasta que confirméis el intercambio.
          </p>
        )}
        <div className="flex gap-2">
          <input type="hidden" name="conversacion" value={conversacion} />
          <label htmlFor="borrador" className="sr-only">Escribe un mensaje</label>
          <input
            id="borrador"
            name="texto"
            value={borrador}
            onChange={(e) => setBorrador(e.target.value)}
            maxLength={4000}
            autoComplete="off"
            placeholder="Escribe un mensaje…"
            className="flex-1 border border-[#cbd0c8] rounded-full px-3.5 min-h-11 text-sm"
          />
          <button type="submit" disabled={enviando || !borrador.trim()} className="bg-pino text-white font-semibold rounded-full px-4 min-h-11 text-sm disabled:opacity-50">
            {enviando ? "…" : "Enviar"}
          </button>
        </div>
      </form>
    </>
  );
}
