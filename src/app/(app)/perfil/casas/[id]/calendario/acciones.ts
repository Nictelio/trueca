"use server";

import { revalidatePath } from "next/cache";
import { supabaseServidor } from "@/lib/supabase/server";
import { aIso, validarPeriodo, type Periodo } from "@/lib/calendario";

export type Resultado = { ok: boolean; mensaje: string } | null;

export async function anadirPeriodo(_previo: Resultado, datos: FormData): Promise<Resultado> {
  const sb = await supabaseServidor();
  if (!sb) return { ok: false, mensaje: "Supabase no está configurado." };
  const casa = String(datos.get("casa") ?? "");
  const nuevo: Periodo = { desde: String(datos.get("desde") ?? ""), hasta: String(datos.get("hasta") ?? "") };
  const { data: existentes } = await sb.from("disponibilidad").select("desde,hasta").eq("casa_id", casa);
  const error = validarPeriodo(nuevo, (existentes ?? []) as Periodo[], aIso(new Date()));
  if (error) return { ok: false, mensaje: error };
  // La seguridad por filas impide añadir fechas a casas ajenas; la base de datos impide los solapes.
  const { error: e } = await sb.from("disponibilidad").insert({ casa_id: casa, ...nuevo });
  if (e) return { ok: false, mensaje: e.code === "23P01" ? "Se solapa con otro periodo." : "No se ha podido guardar." };
  revalidatePath(`/perfil/casas/${casa}/calendario`);
  return { ok: true, mensaje: "Fechas guardadas." };
}

export async function quitarPeriodo(datos: FormData) {
  const sb = await supabaseServidor();
  if (!sb) return;
  const casa = String(datos.get("casa") ?? "");
  await sb.from("disponibilidad").delete().eq("casa_id", casa).eq("desde", String(datos.get("desde") ?? ""));
  revalidatePath(`/perfil/casas/${casa}/calendario`);
}
