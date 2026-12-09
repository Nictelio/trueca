import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { supabaseServidor, usuarioActual } from "@/lib/supabase/server";
import { direccionCasa } from "@/lib/data/repositorio";
import { FormularioDireccion } from "./Formulario";

export const metadata: Metadata = { title: "Dirección de mi casa", robots: { index: false } };

async function Contenido({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const usuario = await usuarioActual();
  const sb = await supabaseServidor();
  if (!usuario || !sb) {
    return <p className="text-sm text-suave"><Link href="/entrar?siguiente=/perfil" className="text-pino font-semibold">Entra</Link> para gestionar tu casa.</p>;
  }
  const { data: casa } = await sb.from("casas").select("id,titulo").eq("id", id).eq("propietario_id", usuario.id).maybeSingle();
  if (!casa) return <p className="text-sm text-suave">No encontramos esta casa entre las tuyas.</p>;
  const actual = await direccionCasa(casa.id);
  return (
    <>
      <header className="flex flex-col gap-1.5">
        <Link href="/perfil" className="text-sm text-pino font-semibold min-h-10 inline-flex items-center">← Mi perfil</Link>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">Dirección exacta</h1>
        <p className="text-[15px] text-suave">
          {casa.titulo}. Nadie la ve en la web: solo tu huésped, en el chat, cuando confirméis el intercambio.
        </p>
      </header>
      <section className="bg-white border border-linea rounded-3xl shadow-sm p-5">
        <FormularioDireccion casa={casa.id} direccion={actual?.direccion ?? ""} indicaciones={actual?.indicaciones ?? ""} />
      </section>
    </>
  );
}

export default function DireccionCasa(props: PageProps<"/perfil/casas/[id]/direccion">) {
  return (
    <div className="px-5 pt-5 pb-8 flex flex-col gap-4">
      <Suspense fallback={<p className="text-sm text-gris">Cargando…</p>}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}
