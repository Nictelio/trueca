import { NextResponse, type NextRequest } from "next/server";
import { estadoDesdeDidit, firmaValida } from "@/lib/didit";
import { supabaseAdmin } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Didit nos avisa de cada cambio de estado. Solo guardamos el resultado, nunca el documento ni la cara. */
export async function POST(request: NextRequest) {
  const cuerpo = await request.text();
  const valida = firmaValida({
    cuerpo,
    firma: request.headers.get("x-signature"),
    firmaAnterior: request.headers.get("x-signature-previous"),
    marcaTiempo: request.headers.get("x-timestamp"),
    secreto: process.env.DIDIT_WEBHOOK_SECRET ?? "",
  });
  if (!valida) return NextResponse.json({ error: "firma no válida" }, { status: 401 });

  const evento = JSON.parse(cuerpo) as {
    webhook_type?: string;
    session_id?: string;
    status?: string;
    vendor_data?: string;
    environment?: string;
  };
  if (evento.webhook_type !== "status.updated" || !evento.status || !evento.vendor_data) {
    return NextResponse.json({ ok: true, ignorado: true });
  }
  if (!UUID.test(evento.vendor_data)) return NextResponse.json({ ok: true, ignorado: true });

  const sb = supabaseAdmin();
  if (!sb) return NextResponse.json({ error: "falta configurar Supabase" }, { status: 500 });

  const estado = estadoDesdeDidit(evento.status);
  // Una verificación ya aprobada no se pisa con avisos tardíos (Didit no garantiza el orden).
  const { error } = await sb
    .from("perfiles")
    .update({
      identidad_estado: estado,
      identidad_proveedor: "didit",
      identidad_ref: evento.session_id ?? null,
      identidad_verificada_en: estado === "verificada" ? new Date().toISOString() : null,
    })
    .eq("id", evento.vendor_data)
    .neq("identidad_estado", "verificada");
  if (error) return NextResponse.json({ error: "no se pudo guardar" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
