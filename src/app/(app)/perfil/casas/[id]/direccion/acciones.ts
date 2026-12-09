"use server";

import { revalidatePath } from "next/cache";
import { supabaseServidor } from "@/lib/supabase/server";

export type Resultado = { ok: boolean; mensaje: string } | null;

export async function guardarDireccion(_previo: Resultado, datos: FormData): Promise<Resultado> {
  const sb = await supabaseServidor();
  if (!sb) return { ok: false, mensaje: "Supabase no está configurado." };
  const casa = String(datos.get("casa") ?? "");
  const direccion = String(datos.get("direccion") ?? "").trim();
  const indicaciones = String(datos.get("indicaciones") ?? "").trim();
  if (direccion.length < 5) return { ok: false, mensaje: "Escribe la dirección completa." };
  if (direccion.length > 300 || indicaciones.length > 1000) return { ok: false, mensaje: "El texto es demasiado largo." };
  const { error } = await sb.from("direcciones_casa").upsert({ casa_id: casa, direccion, indicaciones });
  if (error) return { ok: false, mensaje: "No se pudo guardar. Comprueba que la casa es tuya." };
  revalidatePath(`/perfil/casas/${casa}/direccion`);
  return { ok: true, mensaje: "Dirección guardada. Solo la verá tu huésped cuando confirméis el intercambio." };
}
