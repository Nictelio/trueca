"use client";

import { useActionState, useState } from "react";
import { dejarResena, responderResena } from "./acciones";

function SelectorEstrellas({ nombre, etiqueta, obligatorio = false }: { nombre: string; etiqueta: string; obligatorio?: boolean }) {
  const [valor, setValor] = useState(0);
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="text-[13px] font-semibold">{etiqueta}{obligatorio && " *"}</legend>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer">
            <input type="radio" name={nombre} value={n} required={obligatorio} className="sr-only peer" onChange={() => setValor(n)} />
            <span
              className={`text-3xl leading-none peer-focus-visible:outline-2 peer-focus-visible:outline-[#b97f00] rounded ${n <= valor ? "text-[#c98a12]" : "text-[#d9dcd7]"}`}
              aria-hidden="true"
            >
              ★
            </span>
            <span className="sr-only">{n} de 5</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function FormularioResena({ estancia, rol }: { estancia: string; rol: "huesped" | "anfitrion" }) {
  const [estado, accion, enviando] = useActionState(dejarResena, null);
  if (estado?.ok) return <p role="status" className="bg-pino-claro text-pino-oscuro rounded-2xl p-4 text-sm">{estado.mensaje}</p>;
  return (
    <form action={accion} className="flex flex-col gap-4">
      <input type="hidden" name="estancia" value={estancia} />
      <SelectorEstrellas nombre="general" etiqueta="Nota general" obligatorio />
      <div className="grid sm:grid-cols-2 gap-4">
        {rol === "huesped" ? (
          <>
            <SelectorEstrellas nombre="limpieza" etiqueta="Limpieza" />
            <SelectorEstrellas nombre="fidelidad" etiqueta="Era como en el anuncio" />
            <SelectorEstrellas nombre="llegada" etiqueta="Llegada y llaves" />
          </>
        ) : (
          <>
            <SelectorEstrellas nombre="cuidado" etiqueta="Cuidado de la casa" />
            <SelectorEstrellas nombre="normas" etiqueta="Respeto de las normas" />
          </>
        )}
        <SelectorEstrellas nombre="comunicacion" etiqueta="Comunicación" />
      </div>
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        Tu reseña (pública) *
        <textarea name="texto" rows={5} minLength={20} maxLength={2000} required className="border border-[#cbd0c8] rounded-xl p-3 text-[15px] font-normal bg-white"
          placeholder={rol === "huesped" ? "¿Cómo era la casa? ¿Qué tal la zona y el anfitrión?" : "¿Cómo fue tener a estos huéspedes en tu casa?"} />
      </label>
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        Nota privada para el equipo (opcional)
        <textarea name="privada" rows={2} maxLength={1000} className="border border-[#cbd0c8] rounded-xl p-3 text-[15px] font-normal bg-white"
          placeholder="Algo que debamos saber y que no quieras publicar" />
      </label>
      <button type="submit" disabled={enviando} className="self-start bg-pino text-white font-semibold rounded-xl px-5 min-h-12 disabled:opacity-50">
        Publicar reseña
      </button>
      {estado && !estado.ok && <p role="status" className="text-sm text-[#a33]">{estado.mensaje}</p>}
    </form>
  );
}

export function FormularioRespuesta({ resena }: { resena: string }) {
  const [estado, accion, enviando] = useActionState(responderResena, null);
  if (estado?.ok) return <p role="status" className="text-sm text-pino-oscuro">{estado.mensaje}</p>;
  return (
    <form action={accion} className="flex flex-col gap-2 ml-4">
      <input type="hidden" name="resena" value={resena} />
      <label className="text-xs font-semibold" htmlFor={`r-${resena}`}>Responder públicamente (solo una vez)</label>
      <textarea id={`r-${resena}`} name="texto" rows={2} maxLength={1000} required className="border border-[#cbd0c8] rounded-xl p-2.5 text-sm bg-white" />
      <button type="submit" disabled={enviando} className="self-start border border-pino text-pino font-semibold rounded-xl px-4 min-h-10 text-sm disabled:opacity-50">
        Publicar respuesta
      </button>
      {estado && !estado.ok && <p role="status" className="text-xs text-[#a33]">{estado.mensaje}</p>}
    </form>
  );
}
