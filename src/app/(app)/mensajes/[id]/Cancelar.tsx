"use client";

import { useState, useTransition } from "react";
import type { IntercambioChat } from "@/lib/data/repositorio";
import { cancelarEstancia } from "@/lib/points/cancelacion";
import { pts } from "@/lib/format";
import { cancelarIntercambio } from "../acciones";

const MS_DIA = 24 * 60 * 60 * 1000;

/** Botón y confirmación para cancelar un intercambio confirmado, con lo que pasará con los puntos. */
export function Cancelar({ intercambio: i, yo, hoy, conversacion }: { intercambio: IntercambioChat; yo: string; hoy: string; conversacion: string }) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [fuerzaMayor, setFuerzaMayor] = useState(false);
  const [error, setError] = useState("");
  const [pendiente, iniciar] = useTransition();

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className="self-start text-xs font-semibold text-[#9a2a12] underline min-h-9">
        Cancelar intercambio
      </button>
    );
  }

  // Vista previa con las mismas reglas que aplica la base de datos.
  const efectos = i.estancias.map((e) => {
    const rol = e.huesped_id === yo ? "huesped" : "anfitrion";
    const diasAntes = Math.round((Date.parse(e.llegada) - Date.parse(hoy)) / MS_DIA);
    const r = cancelarEstancia({ quien: rol, puntosPagados: e.puntos_huesped, diasAntes });
    return { e, rol, diasAntes, r };
  });

  const confirmar = () =>
    iniciar(async () => {
      setError("");
      const r = await cancelarIntercambio(conversacion, i.id, motivo, fuerzaMayor);
      if (r && !r.ok) setError(r.mensaje);
    });

  return (
    <div className="flex flex-col gap-2 bg-white border border-[#f3d9c2] rounded-xl p-3 text-[13px]">
      <p className="font-semibold text-[#6e300a]">¿Seguro que quieres cancelar?</p>
      <ul className="flex flex-col gap-1">
        {efectos.map(({ e, rol, diasAntes, r }) => (
          <li key={e.id}>
            {e.casa} (faltan {diasAntes} días):{" "}
            {e.puntos_huesped === 0 && rol === "huesped"
              ? "no hay puntos de por medio"
              : rol === "huesped"
                ? r.retirados === 0
                  ? `recuperas tus ${pts(r.devueltosHuesped)}`
                  : `recuperas ${pts(r.devueltosHuesped)} y se retiran ${pts(r.retirados)}`
                : `tu huésped recupera ${pts(r.devueltosHuesped + r.compensacionHuesped)}${r.compensacionHuesped ? " (con un 20 % de compensación)" : ""}`}
            {r.constaEnPerfil && <span className="block text-xs text-[#6e300a]">Quedará constancia en tu perfil.</span>}
            {r.diasBajaBusqueda > 0 && <span className="block text-xs text-[#6e300a]">Tu casa saldrá al final de las búsquedas durante {r.diasBajaBusqueda} días.</span>}
          </li>
        ))}
      </ul>
      <label className="flex items-start gap-2">
        <input type="checkbox" checked={fuerzaMayor} onChange={(ev) => setFuerzaMayor(ev.target.checked)} className="size-5 mt-0.5 accent-pino" />
        Es por fuerza mayor (enfermedad, fallecimiento, catástrofe…). El equipo lo revisa y, si procede, te devuelve lo retirado y quita la marca.
      </label>
      <label className="flex flex-col gap-1">
        Motivo {fuerzaMayor ? "(obligatorio)" : "(opcional)"}
        <textarea value={motivo} onChange={(ev) => setMotivo(ev.target.value)} maxLength={1000} rows={2} className="border border-[#cbd0c8] rounded-lg px-2.5 py-2" />
      </label>
      <div className="flex gap-2">
        <button type="button" onClick={() => setAbierto(false)} className="flex-1 border border-[#cbd0c8] bg-white font-semibold rounded-xl min-h-11">Volver</button>
        <button type="button" disabled={pendiente || (fuerzaMayor && motivo.trim().length < 10)} onClick={confirmar} className="flex-1 bg-[#9a2a12] text-white font-semibold rounded-xl min-h-11 disabled:opacity-50">
          {pendiente ? "Cancelando…" : "Sí, cancelar"}
        </button>
      </div>
      {error && <p role="alert" className="text-[#9a2a12]">{error}</p>}
    </div>
  );
}
