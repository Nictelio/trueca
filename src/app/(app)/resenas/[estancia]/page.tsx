import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { supabaseServidor, usuarioActual } from "@/lib/supabase/server";
import { FormularioResena } from "../Formularios";

export const metadata: Metadata = { title: "Dejar una reseña", robots: { index: false } };

async function Contenido({ params }: { params: Promise<{ estancia: string }> }) {
  const { estancia } = await params;
  const usuario = await usuarioActual();
  const sb = await supabaseServidor();
  if (!usuario || !sb) {
    return <p className="text-sm text-suave"><Link href="/entrar?siguiente=/perfil" className="text-pino font-semibold">Entra</Link> para dejar tu reseña.</p>;
  }
  const { data } = await sb
    .from("estancias")
    .select("id,huesped_id,salida,casa:casas(titulo,municipio)")
    .eq("id", estancia)
    .maybeSingle();
  const e = data as unknown as { id: string; huesped_id: string; casa: { titulo: string; municipio: string } | null } | null;
  if (!e || !e.casa) return <p className="text-sm text-suave">No encontramos esta estancia entre las tuyas.</p>;
  const rol = e.huesped_id === usuario.id ? "huesped" : "anfitrion";
  return (
    <>
      <header className="flex flex-col gap-1.5">
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
          {rol === "huesped" ? "¿Qué tal tu estancia?" : "¿Qué tal tus huéspedes?"}
        </h1>
        <p className="text-[15px] text-suave">
          {e.casa.titulo}, {e.casa.municipio}. La otra persona no verá tu reseña hasta que escriba la suya o pasen 14 días.
        </p>
      </header>
      <section className="bg-white border border-linea rounded-3xl shadow-sm p-5">
        <FormularioResena estancia={e.id} rol={rol} />
      </section>
    </>
  );
}

export default function DejarResena(props: PageProps<"/resenas/[estancia]">) {
  return (
    <div className="px-5 pt-5 pb-8 flex flex-col gap-4">
      <Suspense fallback={<p className="text-sm text-gris">Cargando…</p>}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}
