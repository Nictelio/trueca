import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { supabaseServidor, usuarioActual } from "@/lib/supabase/server";
import { urlFoto } from "@/lib/fotos";
import { GestorFotos } from "./GestorFotos";

export const metadata: Metadata = { title: "Fotos de mi casa", robots: { index: false } };

async function Contenido({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const usuario = await usuarioActual();
  const sb = await supabaseServidor();
  if (!usuario || !sb) {
    return <p className="text-sm text-suave"><Link href="/entrar?siguiente=/perfil" className="text-pino font-semibold">Entra</Link> para gestionar tu casa.</p>;
  }
  const { data: casa } = await sb.from("casas").select("id,titulo,estado").eq("id", id).eq("propietario_id", usuario.id).maybeSingle();
  if (!casa) return <p className="text-sm text-suave">No encontramos esta casa entre las tuyas.</p>;
  const { data: fotos } = await sb.from("fotos_casa").select("id,ruta,orden").eq("casa_id", casa.id).order("orden").order("creada_en");
  return (
    <>
      <header className="flex flex-col gap-1.5">
        <Link href="/perfil" className="text-sm text-pino font-semibold min-h-10 inline-flex items-center">← Mi perfil</Link>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">Fotos y documento</h1>
        <p className="text-[15px] text-suave">{casa.titulo}. La primera foto es la portada en la búsqueda.</p>
      </header>
      <GestorFotos
        casa={casa.id}
        publicada={casa.estado === "publicada"}
        fotos={(fotos ?? []).map((f) => ({ id: f.id as string, ruta: f.ruta as string, url: urlFoto(f.ruta as string) }))}
      />
    </>
  );
}

export default function FotosCasa(props: PageProps<"/perfil/casas/[id]/fotos">) {
  return (
    <div className="px-5 pt-5 pb-8 flex flex-col gap-4">
      <Suspense fallback={<p className="text-sm text-gris">Cargando…</p>}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}
