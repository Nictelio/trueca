import type { Metadata } from "next";
import { Suspense } from "react";
import { MensajesDemo } from "../MensajesDemo";

export const metadata: Metadata = { title: "Mensajes de ejemplo", robots: { index: false } };

export default function PaginaMensajesEjemplo() {
  return (
    <Suspense fallback={<p className="px-5 pt-6 text-sm text-gris">Cargando mensajes…</p>}>
      <MensajesDemo />
    </Suspense>
  );
}
