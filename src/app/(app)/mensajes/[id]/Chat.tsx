"use client";

import { useActionState, useState, startTransition } from "react";
import type { Casa } from "@/lib/data/casas";
import { tieneContacto } from "@/lib/contacto";
import { PanelAcuerdo } from "@/components/PanelAcuerdo";
import { enviarMensaje, type Resultado } from "../acciones";

export function Chat({
  conversacion,
  nombre,
  suCasa,
  miCasa,
  saldo,
  confirmada,
}: {
  conversacion: string;
  nombre: string;
  suCasa: Casa | null;
  miCasa: Casa | null;
  saldo: number;
  confirmada: boolean;
}) {
  const [borrador, setBorrador] = useState("");
  const [acuerdo, setAcuerdo] = useState(false);
  const [estado, accion, enviando] = useActionState<Resultado, FormData>(async (previo, datos) => {
    const r = await enviarMensaje(previo, datos);
    if (r?.ok) {
      setBorrador("");
      setAcuerdo(false);
    }
    return r;
  }, null);

  const enviarTexto = (texto: string) => {
    const datos = new FormData();
    datos.set("conversacion", conversacion);
    datos.set("texto", texto);
    startTransition(() => accion(datos));
  };

  const aviso = !confirmada && tieneContacto(borrador);
  return (
    <>
      {acuerdo && suCasa && miCasa ? (
        <PanelAcuerdo nombre={nombre} suCasa={suCasa} miCasa={miCasa} saldo={saldo} enviando={enviando} onCerrar={() => setAcuerdo(false)} onEnviar={enviarTexto} />
      ) : (
        !confirmada && (
          <div className="px-3 pb-2">
            {suCasa && miCasa ? (
              <button type="button" onClick={() => setAcuerdo(true)} className="w-full border border-dashed border-pino text-pino bg-white font-semibold rounded-xl min-h-11 text-sm">
                Proponer intercambio directo
              </button>
            ) : (
              <p className="text-xs text-gris text-center">Para proponer un intercambio directo, los dos necesitáis una casa publicada.</p>
            )}
          </div>
        )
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
