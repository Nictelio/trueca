"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseNavegador } from "@/lib/supabase/cliente";

type Modo = "entrar" | "registro" | "olvido" | "enlace";

const campo = "border border-[#cbd0c8] rounded-xl px-3.5 min-h-12 text-[15px] font-normal bg-white";
const etiqueta = "flex flex-col gap-1.5 text-[13px] font-semibold";
export const MIN_CONTRASENA = 8;

const siguiente = () => {
  const s = new URLSearchParams(window.location.search).get("siguiente") ?? "/perfil";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/perfil";
};
const vuelta = (destino: string) => `${window.location.origin}/auth/confirmar?siguiente=${encodeURIComponent(destino)}`;

export function FormularioEntrar() {
  const router = useRouter();
  const [modo, setModo] = useState<Modo>("entrar");
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [clave2, setClave2] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [sinConfirmar, setSinConfirmar] = useState(false);

  const cambiar = (m: Modo) => {
    setModo(m);
    setError("");
    setAviso("");
    setSinConfirmar(false);
  };

  async function enviar() {
    const sb = supabaseNavegador();
    if (!sb) return;
    const email = correo.trim();
    setError("");
    setSinConfirmar(false);

    if (modo === "entrar") {
      const { error } = await sb.auth.signInWithPassword({ email, password: clave });
      if (!error) {
        router.replace(siguiente());
        router.refresh();
        return;
      }
      if (error.code === "email_not_confirmed") {
        setSinConfirmar(true);
        return setError("Aún no has confirmado tu correo. Abre el enlace que te enviamos al registrarte.");
      }
      if (error.status === 429) return setError("Demasiados intentos. Espera un minuto y vuelve a probar.");
      return setError("Correo o contraseña incorrectos. Si te registraste con un enlace y nunca pusiste contraseña, usa «He olvidado mi contraseña» para crearla.");
    }

    if (modo === "registro") {
      if (clave.length < MIN_CONTRASENA) return setError(`La contraseña tiene que tener al menos ${MIN_CONTRASENA} caracteres.`);
      if (clave !== clave2) return setError("Las dos contraseñas no coinciden.");
      const { data, error } = await sb.auth.signUp({
        email,
        password: clave,
        options: { data: { nombre: nombre.trim() }, emailRedirectTo: vuelta("/perfil") },
      });
      if (error) {
        if (error.code === "weak_password") return setError("Esa contraseña es demasiado fácil. Prueba con otra más larga.");
        if (error.status === 429) return setError("Se han enviado demasiados correos. Espera unos minutos y vuelve a probar.");
        return setError("No hemos podido crear la cuenta. Revisa el correo e inténtalo de nuevo.");
      }
      if (data.user && data.user.identities?.length === 0) {
        return setError("Ese correo ya tiene cuenta. Entra con tu contraseña o usa «He olvidado mi contraseña».");
      }
      if (data.session) {
        router.replace("/perfil");
        router.refresh();
        return;
      }
      return setAviso(`Te hemos enviado un correo a ${email} para confirmar la cuenta. Ábrelo y quedarás dentro. Si no lo ves en unos minutos, mira en spam.`);
    }

    if (modo === "olvido") {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: vuelta("/cuenta/contrasena") });
      if (error?.status === 429) return setError("Se han enviado demasiados correos. Espera unos minutos y vuelve a probar.");
      // Mismo mensaje exista o no la cuenta, para no revelar quién está registrado.
      return setAviso(`Si ${email} tiene cuenta, te llegará un correo con un enlace para poner una contraseña nueva.`);
    }

    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: vuelta(siguiente()) } });
    if (error) {
      return setError(error.status === 429 ? "Has pedido demasiados enlaces. Espera un minuto y vuelve a probar." : "No hemos podido enviar el enlace. Revisa el correo e inténtalo de nuevo.");
    }
    setAviso(`Te hemos enviado un enlace a ${email}. Ábrelo desde este mismo dispositivo para entrar.`);
  }

  async function reenviar() {
    const sb = supabaseNavegador();
    if (!sb) return;
    setOcupado(true);
    const { error } = await sb.auth.resend({ type: "signup", email: correo.trim(), options: { emailRedirectTo: vuelta("/perfil") } });
    setOcupado(false);
    setSinConfirmar(false);
    if (error) setError("No hemos podido reenviar el correo. Espera unos minutos.");
    else {
      setError("");
      setAviso("Te hemos vuelto a enviar el correo de confirmación.");
    }
  }

  const pestana = (m: Modo, texto: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={modo === m}
      onClick={() => cambiar(m)}
      className={`flex-1 min-h-11 rounded-xl text-sm font-semibold ${modo === m ? "bg-white shadow-sm text-tinta" : "text-suave"}`}
    >
      {texto}
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      {(modo === "entrar" || modo === "registro") && (
        <div role="tablist" className="flex gap-1 bg-pino-claro/60 rounded-2xl p-1">
          {pestana("entrar", "Entrar")}
          {pestana("registro", "Crear cuenta")}
        </div>
      )}
      {(modo === "olvido" || modo === "enlace") && (
        <div className="flex flex-col gap-1">
          <button type="button" onClick={() => cambiar("entrar")} className="self-start text-sm text-pino font-semibold min-h-10">← Volver</button>
          <h2 className="font-semibold">{modo === "olvido" ? "Recuperar la contraseña" : "Entrar con un enlace al correo"}</h2>
          <p className="text-sm text-suave">
            {modo === "olvido"
              ? "Te enviamos un enlace para que pongas una contraseña nueva."
              : "Sin contraseña: te enviamos un enlace de un solo uso."}
          </p>
        </div>
      )}

      {aviso ? (
        <div role="status" className="bg-pino-claro text-pino-oscuro rounded-2xl p-4 text-sm leading-relaxed">{aviso}</div>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setOcupado(true);
            try {
              await enviar();
            } finally {
              setOcupado(false);
            }
          }}
        >
          {modo === "registro" && (
            <label className={etiqueta}>
              Tu nombre
              <input required maxLength={80} autoComplete="given-name" value={nombre} onChange={(e) => setNombre(e.target.value)} className={campo} />
              <span className="font-normal text-xs text-gris">Es lo que verán los demás socios.</span>
            </label>
          )}
          <label className={etiqueta}>
            Correo electrónico
            <input type="email" required autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} className={campo} />
          </label>
          {(modo === "entrar" || modo === "registro") && (
            <label className={etiqueta}>
              Contraseña
              <input
                type="password"
                required
                minLength={modo === "registro" ? MIN_CONTRASENA : undefined}
                autoComplete={modo === "registro" ? "new-password" : "current-password"}
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                className={campo}
              />
              {modo === "registro" && <span className="font-normal text-xs text-gris">Al menos {MIN_CONTRASENA} caracteres.</span>}
            </label>
          )}
          {modo === "registro" && (
            <label className={etiqueta}>
              Repite la contraseña
              <input type="password" required autoComplete="new-password" value={clave2} onChange={(e) => setClave2(e.target.value)} className={campo} />
            </label>
          )}
          {error && <p role="alert" className="text-sm text-ocre">{error}</p>}
          {sinConfirmar && (
            <button type="button" onClick={reenviar} disabled={ocupado} className="self-start text-sm text-pino font-semibold min-h-10">
              Reenviar el correo de confirmación
            </button>
          )}
          <button type="submit" disabled={ocupado} className="bg-pino text-white font-semibold rounded-xl min-h-12 disabled:opacity-60">
            {ocupado
              ? "Un momento…"
              : { entrar: "Entrar", registro: "Crear cuenta", olvido: "Enviarme el enlace", enlace: "Enviarme el enlace" }[modo]}
          </button>
          {modo === "entrar" && (
            <div className="flex flex-col items-start">
              <button type="button" onClick={() => cambiar("olvido")} className="text-sm text-pino font-semibold min-h-10">He olvidado mi contraseña</button>
              <button type="button" onClick={() => cambiar("enlace")} className="text-xs text-suave min-h-9">Prefiero entrar con un enlace al correo</button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}
