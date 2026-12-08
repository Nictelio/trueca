import { createHmac, timingSafeEqual } from "node:crypto";

/** Verificación de identidad con Didit (API v3). Plan B: Stripe Identity. */
export const DIDIT_API = "https://verification.didit.me/v3";

export function diditConfigurado() {
  return Boolean(process.env.DIDIT_API_KEY && process.env.DIDIT_WORKFLOW_ID);
}

export type EstadoIdentidad = "pendiente" | "verificada" | "rechazada";

/** Traduce el estado de la sesión de Didit al nuestro. "In Review" sigue pendiente hasta que decidan. */
export function estadoDesdeDidit(status: string): EstadoIdentidad {
  if (status === "Approved") return "verificada";
  if (status === "Declined") return "rechazada";
  return "pendiente";
}

/** Crea la sesión y devuelve la URL de Didit a la que mandar al socio. */
export async function crearSesionDidit(usuarioId: string, urlVuelta: string) {
  const res = await fetch(`${DIDIT_API}/session/`, {
    method: "POST",
    headers: { "x-api-key": process.env.DIDIT_API_KEY ?? "", "content-type": "application/json" },
    body: JSON.stringify({
      workflow_id: process.env.DIDIT_WORKFLOW_ID,
      vendor_data: usuarioId,
      callback: urlVuelta,
      language: "es",
    }),
  });
  if (!res.ok) throw new Error(`Didit respondió ${res.status}`);
  const datos = (await res.json()) as { session_id: string; url: string };
  return datos;
}

/**
 * Comprueba la firma del webhook (cabecera X-Signature: HMAC-SHA256 del cuerpo tal cual llega)
 * y que la marca de tiempo no tenga más de 5 minutos.
 */
export function firmaValida(params: {
  cuerpo: string;
  firma: string | null;
  firmaAnterior?: string | null;
  marcaTiempo: string | null;
  secreto: string;
  ahora?: number;
}): boolean {
  const { cuerpo, firma, firmaAnterior, marcaTiempo, secreto } = params;
  if (!secreto || !marcaTiempo || (!firma && !firmaAnterior)) return false;
  const ahora = params.ahora ?? Math.floor(Date.now() / 1000);
  const ts = Number(marcaTiempo);
  if (!Number.isFinite(ts) || Math.abs(ahora - ts) > 300) return false;
  const esperada = Buffer.from(createHmac("sha256", secreto).update(cuerpo, "utf8").digest("hex"));
  return [firma, firmaAnterior].some((f) => {
    if (!f) return false;
    const recibida = Buffer.from(f);
    return recibida.length === esperada.length && timingSafeEqual(recibida, esperada);
  });
}
