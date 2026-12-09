import { SUPABASE_URL } from "@/lib/supabase/config";

export const BUCKET_FOTOS = "fotos-casas";
export const BUCKET_DOCUMENTOS = "documentos-vivienda";
export const MAX_FOTOS = 20;

/** URL pública de una foto guardada en el bucket de fotos. */
export const urlFoto = (ruta: string) => `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_FOTOS}/${ruta}`;

/** Extensión segura para un documento según su tipo. */
export function extensionDocumento(tipo: string): string | null {
  return ({ "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<string, string>)[tipo] ?? null;
}
