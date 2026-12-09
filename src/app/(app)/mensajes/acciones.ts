"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabaseServidor } from "@/lib/supabase/server";

export type Resultado = { ok: boolean; mensaje: string } | null;

/** Desde la ficha de una casa: abre (o recupera) la conversación con su anfitrión. */
export async function escribirAnfitrion(datos: FormData) {
  const casa = String(datos.get("casa") ?? "");
  const sb = await supabaseServidor();
  if (!sb) redirect("/mensajes/ejemplo");
  const { data: usuario } = await sb.auth.getUser();
  if (!usuario.user) redirect(`/entrar?siguiente=/casa/${encodeURIComponent(casa)}`);
  const { data, error } = await sb.rpc("iniciar_conversacion", { p_casa: casa });
  if (error || typeof data !== "string") redirect(`/casa/${encodeURIComponent(casa)}?aviso=${encodeURIComponent(error?.message ?? "No se pudo abrir el chat")}`);
  redirect(`/mensajes/${data}`);
}

export async function enviarMensaje(_previo: Resultado, datos: FormData): Promise<Resultado> {
  const sb = await supabaseServidor();
  if (!sb) return { ok: false, mensaje: "Supabase no está configurado." };
  const { data: usuario } = await sb.auth.getUser();
  if (!usuario.user) return { ok: false, mensaje: "Tienes que entrar para escribir." };
  const conversacion = String(datos.get("conversacion") ?? "");
  const texto = String(datos.get("texto") ?? "").trim();
  if (!texto) return { ok: false, mensaje: "Escribe algo antes de enviar." };
  if (texto.length > 4000) return { ok: false, mensaje: "El mensaje es demasiado largo (máximo 4.000 caracteres)." };
  const { error } = await sb.from("mensajes").insert({ conversacion_id: conversacion, autor_id: usuario.user.id, texto });
  if (error) return { ok: false, mensaje: "No se pudo enviar el mensaje. Inténtalo de nuevo." };
  revalidatePath(`/mensajes/${conversacion}`);
  revalidatePath("/mensajes");
  return { ok: true, mensaje: "" };
}

const ERRORES: Record<string, string> = {
  saldo_insuficiente: "No hay saldo suficiente para estos puntos. Ajusta las noches o la temporada, o hazlo sin compensación.",
};
const traducir = (m: string) => ERRORES[m] ?? m;

async function rpcConversacion(conversacion: string, nombre: string, args: Record<string, unknown>): Promise<Resultado> {
  const sb = await supabaseServidor();
  if (!sb) return { ok: false, mensaje: "Supabase no está configurado." };
  const { error } = await sb.rpc(nombre, args);
  if (error) return { ok: false, mensaje: traducir(error.message) };
  revalidatePath(`/mensajes/${conversacion}`);
  revalidatePath("/mensajes");
  return { ok: true, mensaje: "" };
}

const TEMPORADAS = new Set(["alta", "media", "baja"]);
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
function validar(fechas: string[], temporadas: string[]): string | null {
  if (!fechas.every((f) => FECHA.test(f))) return "Revisa las fechas.";
  if (!temporadas.every((t) => TEMPORADAS.has(t))) return "Elige una temporada.";
  return null;
}

export async function proponerEstancia(conversacion: string, p: { llegada: string; salida: string; temporada: string }): Promise<Resultado> {
  const fallo = validar([p.llegada, p.salida], [p.temporada]);
  if (fallo) return { ok: false, mensaje: fallo };
  return rpcConversacion(conversacion, "proponer_estancia", {
    p_conversacion: conversacion, p_llegada: p.llegada, p_salida: p.salida, p_temporada: p.temporada,
  });
}

export async function proponerDirecto(
  conversacion: string,
  casas: { suCasa: string; miCasa: string },
  p: { miLlegada: string; miSalida: string; miTemporada: string; suLlegada: string; suSalida: string; suTemporada: string; compensar: boolean },
): Promise<Resultado> {
  const fallo = validar([p.miLlegada, p.miSalida, p.suLlegada, p.suSalida], [p.miTemporada, p.suTemporada]);
  if (fallo) return { ok: false, mensaje: fallo };
  return rpcConversacion(conversacion, "proponer_directo", {
    p_conversacion: conversacion,
    p_su_casa: casas.suCasa, p_mi_llegada: p.miLlegada, p_mi_salida: p.miSalida, p_mi_temporada: p.miTemporada,
    p_mi_casa: casas.miCasa, p_su_llegada: p.suLlegada, p_su_salida: p.suSalida, p_su_temporada: p.suTemporada,
    p_compensar: Boolean(p.compensar),
  });
}

export async function responderPropuesta(conversacion: string, intercambio: string, aceptar: boolean): Promise<Resultado> {
  return rpcConversacion(conversacion, aceptar ? "aceptar_propuesta" : "retirar_o_rechazar", { p_intercambio: intercambio });
}

export async function cancelarIntercambio(conversacion: string, intercambio: string, motivo: string, fuerzaMayor: boolean): Promise<Resultado> {
  return rpcConversacion(conversacion, "cancelar_intercambio", {
    p_intercambio: intercambio,
    p_motivo: motivo.trim().slice(0, 1000),
    p_fuerza_mayor: fuerzaMayor,
  });
}
