import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { usuarioActual } from "@/lib/supabase/server";
import { miCasaParaEditar } from "@/lib/data/repositorio";
import { FormularioPublicar } from "../../../../publicar/FormularioPublicar";

export const metadata: Metadata = { title: "Editar mi casa", robots: { index: false } };

async function Contenido({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const usuario = await usuarioActual();
  if (!usuario) {
    return <p className="px-5 pt-6 text-sm text-suave"><Link href="/entrar?siguiente=/perfil" className="text-pino font-semibold">Entra</Link> para editar tu casa.</p>;
  }
  const casa = await miCasaParaEditar(id, usuario.id);
  if (!casa) return <p className="px-5 pt-6 text-sm text-suave">No encontramos esta casa entre las tuyas.</p>;
  return <FormularioPublicar inicial={casa} />;
}

export default function EditarCasa(props: PageProps<"/perfil/casas/[id]/editar">) {
  return (
    <Suspense fallback={<p className="px-5 pt-6 text-sm text-gris">Cargando…</p>}>
      <Contenido params={props.params} />
    </Suspense>
  );
}
