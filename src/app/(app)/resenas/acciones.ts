"use server";

import { revalidatePath } from "next/cache";
import { supabaseServidor } from "@/lib/supabase/server";

export type Resultado = { ok: boolean; mensaje: string } | null;

const nota = (datos: FormData, campo: string) => {
  const n = Number(datos.get(campo));
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
};

export async function dejarResena(_previo: Resultado, datos: FormData): Promise<Resultado> {
  const sb = await supabaseServidor();
  if (!sb) return { ok: false, mensaje: "Supabase no está configurado." };
  const general = nota(datos, "general");
  const texto = String(datos.get("texto") ?? "").trim();
  if (!general) return { ok: false, mensaje: "Elige una nota general de 1 a 5 estrellas." };
  if (texto.length < 20) return { ok: false, mensaje: "Cuéntalo con un poco más de detalle (al menos 20 caracteres)." };
  const { error } = await sb.rpc("dejar_resena", {
    p_estancia: String(datos.get("estancia") ?? ""),
    p_general: general,
    p_texto: texto,
    p_comunicacion: nota(datos, "comunicacion"),
    p_limpieza: nota(datos, "limpieza"),
    p_fidelidad: nota(datos, "fidelidad"),
    p_llegada: nota(datos, "llegada"),
    p_cuidado: nota(datos, "cuidado"),
    p_normas: nota(datos, "normas"),
    p_privada: String(datos.get("privada") ?? ""),
  });
  if (error) return { ok: false, mensaje: error.message };
  revalidatePath("/perfil");
  return { ok: true, mensaje: "¡Gracias! Tu reseña se publicará cuando la otra persona escriba la suya o pasen 14 días." };
}

export async function responderResena(_previo: Resultado, datos: FormData): Promise<Resultado> {
  const sb = await supabaseServidor();
  if (!sb) return { ok: false, mensaje: "Supabase no está configurado." };
  const { error } = await sb.rpc("responder_resena", {
    p_resena: String(datos.get("resena") ?? ""),
    p_texto: String(datos.get("texto") ?? ""),
  });
  if (error) return { ok: false, mensaje: error.message };
  revalidatePath("/perfil");
  return { ok: true, mensaje: "Respuesta publicada." };
}
