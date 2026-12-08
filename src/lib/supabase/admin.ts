import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./config";

/**
 * Cliente con la clave secreta (se salta la seguridad por filas). Solo para el servidor:
 * webhooks de Didit y, más adelante, Stripe y el libro de puntos. Devuelve null si falta la clave.
 */
export function supabaseAdmin() {
  const clave = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (!SUPABASE_URL || !clave) return null;
  return createClient(SUPABASE_URL, clave, { auth: { persistSession: false, autoRefreshToken: false } });
}
