"use client";

import { useState } from "react";
import { supabaseNavegador } from "@/lib/supabase/cliente";

export function FormularioEntrar() {
  const [correo, setCorreo] = useState("");
  const [estado, setEstado] = useState<"inicio" | "enviando" | "enviado" | "error">("inicio");
  const [error, setError] = useState("");

  if (estado === "enviado") {
    return (
      <div role="status" className="bg-pino-claro text-pino-oscuro rounded-2xl p-4 text-sm leading-relaxed">
        Te hemos enviado un enlace a <strong>{correo}</strong>. Ábrelo desde este mismo dispositivo para entrar. Si no
        lo ves en unos minutos, mira en la carpeta de spam.
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const sb = supabaseNavegador();
        if (!sb) return;
        setEstado("enviando");
        const siguiente = new URLSearchParams(window.location.search).get("siguiente") ?? "/perfil";
        const { error } = await sb.auth.signInWithOtp({
          email: correo.trim(),
          options: { emailRedirectTo: `${window.location.origin}/auth/confirmar?siguiente=${encodeURIComponent(siguiente)}` },
        });
        if (error) {
          setError(error.status === 429 ? "Has pedido demasiados enlaces. Espera un minuto y vuelve a probar." : "No hemos podido enviar el enlace. Revisa el correo e inténtalo de nuevo.");
          setEstado("error");
        } else {
          setEstado("enviado");
        }
      }}
    >
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        Correo electrónico
        <input
          type="email"
          required
          autoComplete="email"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          className="border border-[#cbd0c8] rounded-xl px-3.5 min-h-12 text-[15px] font-normal bg-white"
        />
      </label>
      {estado === "error" && <p role="alert" className="text-sm text-ocre">{error}</p>}
      <button type="submit" disabled={estado === "enviando"} className="bg-pino text-white font-semibold rounded-xl min-h-12 disabled:opacity-60">
        {estado === "enviando" ? "Enviando…" : "Enviarme el enlace"}
      </button>
    </form>
  );
}
