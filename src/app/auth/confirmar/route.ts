import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseServidor } from "@/lib/supabase/server";

// Destino del enlace del correo: crea la sesión y redirige.
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const siguiente = url.searchParams.get("siguiente") ?? "/perfil";
  const destino = siguiente.startsWith("/") && !siguiente.startsWith("//") ? siguiente : "/perfil";
  const sb = await supabaseServidor();
  if (!sb) return NextResponse.redirect(new URL("/entrar", url));

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const tipo = url.searchParams.get("type") as EmailOtpType | null;
  const { error } = code
    ? await sb.auth.exchangeCodeForSession(code)
    : tokenHash && tipo
      ? await sb.auth.verifyOtp({ token_hash: tokenHash, type: tipo })
      : { error: new Error("Falta el código") };

  return NextResponse.redirect(new URL(error ? "/entrar?error=enlace" : destino, url));
}
