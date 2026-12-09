import { Suspense } from "react";
import { Banda, BandaPastel } from "./BandaPastel";

export function MarcoPagina({ children, ancho = "max-w-3xl" }: { children: React.ReactNode; ancho?: string }) {
  return (
    <div className="relative">
      <Suspense fallback={<Banda />}>
        <BandaPastel />
      </Suspense>
      <div className={`relative w-full ${ancho} mx-auto md:pt-6`}>{children}</div>
    </div>
  );
}
