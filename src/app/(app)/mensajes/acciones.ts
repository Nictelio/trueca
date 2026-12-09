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
