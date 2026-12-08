import type { Metadata } from "next";
import { Suspense } from "react";
import { Mensajes } from "./Mensajes";

export const metadata: Metadata = { title: "Mensajes" };

export default function PaginaMensajes() {
  return (
    <Suspense fallback={<p className="px-5 pt-6 text-sm text-gris">Cargando mensajes…</p>}>
      <Mensajes />
    </Suspense>
  );
}
