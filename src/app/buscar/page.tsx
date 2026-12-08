import type { Metadata } from "next";
import { Suspense } from "react";
import { Buscador } from "./Buscador";
import { listarCasas } from "@/lib/data/repositorio";

export const metadata: Metadata = { title: "Buscar casas" };

async function Resultados() {
  const { casas, deEjemplo } = await listarCasas();
  return <Buscador casas={casas} deEjemplo={deEjemplo} />;
}

export default function Buscar() {
  return (
    <Suspense fallback={<p className="px-5 pt-6 text-sm text-gris">Cargando casas…</p>}>
      <Resultados />
    </Suspense>
  );
}
