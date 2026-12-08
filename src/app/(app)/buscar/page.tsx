import type { Metadata } from "next";
import { Suspense } from "react";
import { Buscador } from "./Buscador";
import { listarCasas } from "@/lib/data/repositorio";

export const metadata: Metadata = { title: "Buscar casas" };

async function Resultados({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const [{ casas, deEjemplo }, params] = await Promise.all([listarCasas(), searchParams]);
  const q = typeof params.q === "string" ? params.q.slice(0, 80) : "";
  return <Buscador casas={casas} deEjemplo={deEjemplo} qInicial={q} />;
}

export default function Buscar(props: PageProps<"/buscar">) {
  return (
    <Suspense fallback={<p className="px-5 pt-6 text-sm text-gris">Cargando casas…</p>}>
      <Resultados searchParams={props.searchParams as Promise<{ q?: string | string[] }>} />
    </Suspense>
  );
}
