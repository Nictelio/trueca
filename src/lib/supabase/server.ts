import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigurado } from "./config";

/** Cliente de Supabase para componentes de servidor y rutas. Devuelve null si no hay claves. */
export async function supabaseServidor() {
  if (!supabaseConfigurado) return null;
  const almacen = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll: (lista) => {
        try {
          lista.forEach(({ name, value, options }) => almacen.set(name, value, options));
        } catch {
          // Desde un componente de servidor no se pueden escribir cookies; el proxy refresca la sesión.
        }
      },
    },
  });
}

export async function usuarioActual() {
  const sb = await supabaseServidor();
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  return data.user;
}
