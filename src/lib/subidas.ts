"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { BUCKET_DOCUMENTOS, BUCKET_FOTOS, extensionDocumento } from "./fotos";
import { prepararFoto } from "./imagenes";

/** Sube fotos (sin GPS) a la casa y las registra en orden. Devuelve cuántas se subieron. */
export async function subirFotos(sb: SupabaseClient, casa: string, archivos: File[], ordenInicial = 0): Promise<number> {
  let n = 0;
  for (const archivo of archivos) {
    if (!archivo.type.startsWith("image/")) continue;
    const blob = await prepararFoto(archivo);
    const ruta = `${casa}/${crypto.randomUUID()}.jpg`;
    const { error } = await sb.storage.from(BUCKET_FOTOS).upload(ruta, blob, { contentType: "image/jpeg" });
    if (error) throw new Error("No se pudo subir una foto");
    const { error: e2 } = await sb.from("fotos_casa").insert({ casa_id: casa, ruta, orden: ordenInicial + n });
    if (e2) {
      await sb.storage.from(BUCKET_FOTOS).remove([ruta]);
      throw new Error(e2.message.includes("row-level") ? "Has llegado al máximo de 20 fotos" : "No se pudo guardar una foto");
    }
    n++;
  }
  return n;
}

/** Sube el documento de titularidad al espacio privado. Las imágenes también pierden el GPS. */
export async function subirDocumento(sb: SupabaseClient, casa: string, archivo: File): Promise<void> {
  const esImagen = archivo.type.startsWith("image/");
  const cuerpo = esImagen ? await prepararFoto(archivo, 2400, 0.9) : archivo;
  const tipo = esImagen ? "image/jpeg" : archivo.type;
  const ext = extensionDocumento(tipo);
  if (!ext) throw new Error("El documento tiene que ser PDF o imagen");
  const ruta = `${casa}/${crypto.randomUUID()}.${ext}`;
  const { error } = await sb.storage.from(BUCKET_DOCUMENTOS).upload(ruta, cuerpo, { contentType: tipo });
  if (error) throw new Error("No se pudo subir el documento");
  const { error: e2 } = await sb.from("verificaciones_vivienda").insert({ casa_id: casa, ruta_documento: ruta });
  if (e2) throw new Error("No se pudo registrar el documento");
}
