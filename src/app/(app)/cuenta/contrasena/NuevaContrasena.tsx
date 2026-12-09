"use client";

import Link from "next/link";
import { useState } from "react";
import { supabaseNavegador } from "@/lib/supabase/cliente";
import { MIN_CONTRASENA } from "../../entrar/FormularioEntrar";

const campo = "border border-[#cbd0c8] rounded-xl px-3.5 min-h-12 text-[15px] font-normal bg-white";

export function NuevaContrasena() {
  const [clave, setClave] = useState("");
  const [clave2, setClave2] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [hecho, setHecho] = useState(false);

  if (hecho) {
    return (
      <div role="status" className="bg-pino-claro text-pino-oscuro rounded-2xl p-4 text-sm leading-relaxed flex flex-col gap-2">
        Contraseña guardada. La próxima vez entra con tu correo y esta contraseña.
        <Link href="/perfil" className="font-semibold text-pino">Ir a mi perfil</Link>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        if (clave.length < MIN_CONTRASENA) return setError(`Tiene que tener al menos ${MIN_CONTRASENA} caracteres.`);
        if (clave !== clave2) return setError("Las dos contraseñas no coinciden.");
        const sb = supabaseNavegador();
        if (!sb) return;
        setOcupado(true);
        const { data: sesion } = await sb.auth.getUser();
        if (!sesion.user) {
          setOcupado(false);
          return setError("El enlace ha caducado. Pide otro desde «He olvidado mi contraseña».");
        }
        const { error } = await sb.auth.updateUser({ password: clave });
        setOcupado(false);
        if (!error) return setHecho(true);
        if (error.code === "same_password") return setError("Es la misma que ya tenías. Elige otra.");
        if (error.code === "weak_password") return setError("Esa contraseña es demasiado fácil. Prueba con otra más larga.");
        setError("No hemos podido guardarla. Inténtalo de nuevo.");
      }}
    >
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        Contraseña nueva
        <input type="password" required minLength={MIN_CONTRASENA} autoComplete="new-password" value={clave} onChange={(e) => setClave(e.target.value)} className={campo} />
        <span className="font-normal text-xs text-gris">Al menos {MIN_CONTRASENA} caracteres.</span>
      </label>
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        Repítela
        <input type="password" required autoComplete="new-password" value={clave2} onChange={(e) => setClave2(e.target.value)} className={campo} />
      </label>
      {error && <p role="alert" className="text-sm text-ocre">{error}</p>}
      <button type="submit" disabled={ocupado} className="bg-pino text-white font-semibold rounded-xl min-h-12 disabled:opacity-60">
        {ocupado ? "Guardando…" : "Guardar contraseña"}
      </button>
    </form>
  );
}
