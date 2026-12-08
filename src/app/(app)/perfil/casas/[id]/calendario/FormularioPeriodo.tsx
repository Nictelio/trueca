"use client";

import { useActionState } from "react";
import { anadirPeriodo } from "./acciones";

export function FormularioPeriodo({ casa, hoy }: { casa: string; hoy: string }) {
  const [estado, accion, enviando] = useActionState(anadirPeriodo, null);
  return (
    <form action={accion} className="flex flex-col gap-3">
      <input type="hidden" name="casa" value={casa} />
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          Libre desde
          <input type="date" name="desde" min={hoy} required className="border border-[#cbd0c8] rounded-xl px-3 min-h-12 bg-white font-normal" />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          Hasta (día de salida)
          <input type="date" name="hasta" min={hoy} required className="border border-[#cbd0c8] rounded-xl px-3 min-h-12 bg-white font-normal" />
        </label>
      </div>
      <button type="submit" disabled={enviando} className="self-start bg-pino text-white font-semibold rounded-xl px-5 min-h-12 disabled:opacity-50">
        Marcar como libre
      </button>
      {estado && <p role="status" className={`text-sm ${estado.ok ? "text-pino-oscuro" : "text-[#a33]"}`}>{estado.mensaje}</p>}
    </form>
  );
}
