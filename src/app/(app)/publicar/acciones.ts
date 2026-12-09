"use server";

import { revalidatePath } from "next/cache";
import { supabaseServidor } from "@/lib/supabase/server";

export async function editarCasa(
  casa: string,
  d: {
    titulo: string; descripcion: string; municipio: string; provincia: string; region: string;
    plazas: number; tipo: string; zona: string; extras: string[]; modos: string[];
  },
): Promise<{ ok: boolean; mensaje: string; estado?: string }> {
  const sb = await supabaseServidor();
  if (!sb) return { ok: false, mensaje: "Supabase no está configurado." };
  const plazas = Math.round(Number(d.plazas));
  if (!Number.isFinite(plazas) || plazas < 1 || plazas > 30) return { ok: false, mensaje: "Revisa el número de plazas." };
  const { data, error } = await sb.rpc("editar_casa", {
    p_casa: casa,
    p_titulo: d.titulo.slice(0, 200),
    p_descripcion: d.descripcion.slice(0, 2000),
    p_municipio: d.municipio.slice(0, 100),
    p_provincia: d.provincia.slice(0, 100),
    p_region: d.region,
    p_plazas: plazas,
    p_tipo: d.tipo,
    p_zona: d.zona,
    p_extras: d.extras,
    p_modos: d.modos,
  });
  if (error) return { ok: false, mensaje: error.message };
  revalidatePath("/perfil");
  revalidatePath(`/casa/${casa}`);
  return { ok: true, mensaje: "", estado: String(data) };
}
