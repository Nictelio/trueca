import { BandaPastel } from "./BandaPastel";

export function MarcoPagina({ children, ancho = "max-w-3xl" }: { children: React.ReactNode; ancho?: string }) {
  return (
    <div className="relative">
      <BandaPastel />
      <div className={`relative w-full ${ancho} mx-auto md:pt-6`}>{children}</div>
    </div>
  );
}
