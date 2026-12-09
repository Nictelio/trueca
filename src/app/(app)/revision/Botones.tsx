"use client";

import { useActionState } from "react";
import { moderarResena, resolverFuerzaMayor, revisarCasa, verificarIdentidadManual } from "./acciones";

export function DecisionCasa({ casa, identidadVerificada }: { casa: string; identidadVerificada: boolean }) {
  const [estado, accion, enviando] = useActionState(revisarCasa, null);
  return (
    <form action={accion} className="flex flex-col gap-2">
      <input type="hidden" name="casa" value={casa} />
      <label className="text-[13px] font-semibold" htmlFor={`motivo-${casa}`}>Motivo si la rechazas</label>
      <textarea
        id={`motivo-${casa}`}
        name="motivo"
        rows={2}
        className="border border-[#cbd0c8] rounded-xl p-2.5 text-sm bg-white"
        placeholder="Por ejemplo: falta la nota simple o el recibo del IBI"
      />
      {!identidadVerificada && (
        <p className="text-xs text-ocre">La identidad del propietario aún no está verificada. Verifícala antes de publicar.</p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          name="decision"
          value="aprobar"
          disabled={enviando || !identidadVerificada}
          className="bg-pino text-white font-semibold rounded-xl px-4 min-h-11 disabled:opacity-50"
        >
          Aprobar y publicar
        </button>
        <button
          type="submit"
          name="decision"
          value="rechazar"
          disabled={enviando}
          className="border border-[#cbd0c8] bg-white font-semibold rounded-xl px-4 min-h-11 disabled:opacity-50"
        >
          Rechazar
        </button>
      </div>
      {estado && (
        <p role="status" className={`text-sm ${estado.ok ? "text-pino-oscuro" : "text-[#a33]"}`}>{estado.mensaje}</p>
      )}
    </form>
  );
}

export function VerificarPorVideollamada({ perfil }: { perfil: string }) {
  const [estado, accion, enviando] = useActionState(verificarIdentidadManual, null);
  return (
    <form action={accion} className="flex flex-col gap-1">
      <input type="hidden" name="perfil" value={perfil} />
      <button
        type="submit"
        disabled={enviando}
        className="self-start border border-[#cbd0c8] bg-white text-sm font-semibold rounded-xl px-3 min-h-10 disabled:opacity-50"
      >
        Marcar identidad verificada (videollamada)
      </button>
      {estado && (
        <p role="status" className={`text-xs ${estado.ok ? "text-pino-oscuro" : "text-[#a33]"}`}>{estado.mensaje}</p>
      )}
    </form>
  );
}

export function ModerarResena({ resena, oculta }: { resena: string; oculta: boolean }) {
  const [estado, accion, enviando] = useActionState(moderarResena, null);
  return (
    <form action={accion} className="flex flex-col gap-1.5">
      <input type="hidden" name="resena" value={resena} />
      {!oculta && (
        <input name="motivo" placeholder="Motivo (insultos, datos personales…)" className="border border-[#cbd0c8] rounded-xl px-3 min-h-10 text-sm bg-white" />
      )}
      <button
        type="submit"
        name="accion"
        value={oculta ? "mostrar" : "ocultar"}
        disabled={enviando}
        className="self-start border border-[#cbd0c8] bg-white text-sm font-semibold rounded-xl px-3 min-h-10 disabled:opacity-50"
      >
        {oculta ? "Volver a mostrar" : "Ocultar reseña"}
      </button>
      {estado && <p role="status" className={`text-xs ${estado.ok ? "text-pino-oscuro" : "text-[#a33]"}`}>{estado.mensaje}</p>}
    </form>
  );
}

export function ResolverFuerzaMayor({ intercambio }: { intercambio: string }) {
  const [estado, accion, enviando] = useActionState(resolverFuerzaMayor, null);
  return (
    <form action={accion} className="flex flex-col gap-1.5">
      <input type="hidden" name="intercambio" value={intercambio} />
      <div className="flex gap-2">
        <button type="submit" name="decision" value="denegar" disabled={enviando} className="border border-[#cbd0c8] bg-white text-sm font-semibold rounded-xl px-3 min-h-10 disabled:opacity-50">
          Denegar
        </button>
        <button type="submit" name="decision" value="aprobar" disabled={enviando} className="bg-pino text-white text-sm font-semibold rounded-xl px-3 min-h-10 disabled:opacity-50">
          Aprobar fuerza mayor
        </button>
      </div>
      {estado && <p role="status" className={`text-xs ${estado.ok ? "text-pino-oscuro" : "text-[#a33]"}`}>{estado.mensaje}</p>}
    </form>
  );
}
