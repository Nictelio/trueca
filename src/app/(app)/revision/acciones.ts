"use server";

import { revalidatePath } from "next/cache";
import { supabaseServidor } from "@/lib/supabase/server";
import { BUCKET_DOCUMENTOS } from "@/lib/fotos";

export type Resultado = { ok: boolean; mensaje: string } | null;

/** Las comprobaciones de permisos viven en la base de datos (funciones revisar_casa y verificar_identidad_manual). */
export async function revisarCasa(_previo: Resultado, datos: FormData): Promise<Resultado> {
  const sb = await supabaseServidor();
  if (!sb) return { ok: false, mensaje: "Supabase no está configurado." };
  const casa = String(datos.get("casa") ?? "");
  const aprobar = datos.get("decision") === "aprobar";
  const motivo = String(datos.get("motivo") ?? "").trim();
  if (!aprobar && !motivo) return { ok: false, mensaje: "Escribe el motivo del rechazo: el propietario lo verá." };
  const { error } = await sb.rpc("revisar_casa", { p_casa: casa, p_aprobar: aprobar, p_motivo: motivo || null });
  if (error) return { ok: false, mensaje: error.message };
  const borrado = await borrarDocumentos(sb, casa, aprobar, motivo);
  revalidatePath("/revision");
  const base = aprobar ? "Casa publicada." : "Casa rechazada. El propietario verá el motivo.";
  return { ok: true, mensaje: borrado ? `${base} Documento borrado.` : `${base} Ojo: no se pudo borrar el documento; vuelve a intentarlo.` };
}

type Sb = NonNullable<Awaited<ReturnType<typeof supabaseServidor>>>;

/** Regla legal: el justificante de titularidad se borra en cuanto se decide. */
async function borrarDocumentos(sb: Sb, casa: string, aprobada: boolean, notas: string): Promise<boolean> {
  const { data } = await sb.from("verificaciones_vivienda").select("id,ruta_documento").eq("casa_id", casa).eq("estado", "pendiente");
  let ok = true;
  for (const v of (data ?? []) as { id: string; ruta_documento: string | null }[]) {
    if (v.ruta_documento) {
      const { error } = await sb.storage.from(BUCKET_DOCUMENTOS).remove([v.ruta_documento]);
      if (error) { ok = false; continue; }
    }
    const { error } = await sb.rpc("cerrar_verificacion_vivienda", { p_verificacion: v.id, p_aprobada: aprobada, p_notas: notas || null });
    if (error) ok = false;
  }
  return ok;
}

export async function verificarIdentidadManual(_previo: Resultado, datos: FormData): Promise<Resultado> {
  const sb = await supabaseServidor();
  if (!sb) return { ok: false, mensaje: "Supabase no está configurado." };
  const perfil = String(datos.get("perfil") ?? "");
  const { error } = await sb.rpc("verificar_identidad_manual", { p_perfil: perfil });
  if (error) return { ok: false, mensaje: error.message };
  revalidatePath("/revision");
  return { ok: true, mensaje: "Identidad marcada como verificada por videollamada." };
}

export async function moderarResena(_previo: Resultado, datos: FormData): Promise<Resultado> {
  const sb = await supabaseServidor();
  if (!sb) return { ok: false, mensaje: "Supabase no está configurado." };
  const ocultar = datos.get("accion") === "ocultar";
  const { error } = await sb.rpc("moderar_resena", {
    p_resena: String(datos.get("resena") ?? ""),
    p_ocultar: ocultar,
    p_motivo: String(datos.get("motivo") ?? "").trim() || null,
  });
  if (error) return { ok: false, mensaje: error.message };
  revalidatePath("/revision");
  return { ok: true, mensaje: ocultar ? "Reseña ocultada." : "Reseña visible de nuevo." };
}

export async function resolverFuerzaMayor(_previo: Resultado, datos: FormData): Promise<Resultado> {
  const sb = await supabaseServidor();
  if (!sb) return { ok: false, mensaje: "Supabase no está configurado." };
  const aprobar = datos.get("decision") === "aprobar";
  const { error } = await sb.rpc("resolver_fuerza_mayor", {
    p_intercambio: String(datos.get("intercambio") ?? ""),
    p_aprobar: aprobar,
  });
  if (error) return { ok: false, mensaje: error.message };
  revalidatePath("/revision");
  return { ok: true, mensaje: aprobar ? "Aprobada: se han devuelto los puntos y quitado la marca." : "Denegada: se mantienen las reglas normales." };
}
