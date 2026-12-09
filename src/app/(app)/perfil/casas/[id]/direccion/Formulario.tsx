"use client";

import { useActionState } from "react";
import { guardarDireccion } from "./acciones";

const campo = "border border-[#cbd0c8] rounded-xl px-3 py-2.5 bg-white font-normal";

export function FormularioDireccion({ casa, direccion, indicaciones }: { casa: string; direccion: string; indicaciones: string }) {
  const [estado, accion, enviando] = useActionState(guardarDireccion, null);
  return (
    <form action={accion} className="flex flex-col gap-3">
      <input type="hidden" name="casa" value={casa} />
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        Dirección completa
        <input name="direccion" defaultValue={direccion} required minLength={5} maxLength={300} placeholder="Calle, número, piso, código postal y municipio" className={`${campo} min-h-12`} />
      </label>
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        Indicaciones para llegar y llaves (opcional)
        <textarea name="indicaciones" defaultValue={indicaciones} maxLength={1000} rows={4} placeholder="Dónde aparcar, quién entrega las llaves, código del portal…" className={campo} />
      </label>
      <button type="submit" disabled={enviando} className="self-start bg-pino text-white font-semibold rounded-xl px-5 min-h-12 disabled:opacity-50">
        Guardar
      </button>
      {estado && <p role="status" className={`text-sm ${estado.ok ? "text-pino-oscuro" : "text-[#a33]"}`}>{estado.mensaje}</p>}
    </form>
  );
}
