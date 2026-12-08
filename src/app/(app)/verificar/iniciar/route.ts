import { NextResponse, type NextRequest } from "next/server";
import { usuarioActual } from "@/lib/supabase/server";
import { crearSesionDidit, diditConfigurado } from "@/lib/didit";

/** El socio pulsa "Verificar mi identidad": creamos la sesión en Didit y le mandamos allí. */
export async function POST(request: NextRequest) {
  const usuario = await usuarioActual();
  if (!usuario) {
    return NextResponse.redirect(new URL("/entrar?siguiente=/perfil", request.url), { status: 303 });
  }
  if (!diditConfigurado()) {
    return NextResponse.redirect(new URL("/verificar?estado=no_disponible", request.url), { status: 303 });
  }
  try {
    const { url } = await crearSesionDidit(usuario.id, new URL("/verificar", request.url).toString());
    return NextResponse.redirect(url, { status: 303 });
  } catch {
    return NextResponse.redirect(new URL("/verificar?estado=error", request.url), { status: 303 });
  }
}
