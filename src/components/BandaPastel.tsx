"use client";

import { usePathname } from "next/navigation";
import type { Region } from "@/lib/data/casas";
import { Paisaje } from "./Paisaje";

/** Cada sección con su paisaje y su tono pastel, como la portada. */
const TEMAS: { prefijo: string; region: Region; fondo: string }[] = [
  { prefijo: "/buscar", region: "costa", fondo: "#e7f1f3" },
  { prefijo: "/casa", region: "interior", fondo: "#fbf3e6" },
  { prefijo: "/publicar", region: "interior", fondo: "#fbf3e6" },
  { prefijo: "/como-funcionan-los-puntos", region: "montana", fondo: "#eaf1e6" },
  { prefijo: "/mensajes", region: "costa", fondo: "#e7f1f3" },
  { prefijo: "/perfil", region: "montana", fondo: "#eaf1e6" },
];

export function BandaPastel() {
  const ruta = usePathname();
  const tema = TEMAS.find((t) => ruta.startsWith(t.prefijo)) ?? { region: "interior" as Region, fondo: "#fbf3e6" };
  return <Banda region={tema.region} fondo={tema.fondo} />;
}

/** Banda sin depender de la URL (se usa mientras carga en rutas dinámicas). */
export function Banda({ region = "interior", fondo = "#fbf3e6" }: { region?: Region; fondo?: string }) {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 h-64 md:h-80 overflow-hidden" style={{ background: fondo }}>
      <div
        className="absolute right-0 bottom-0 h-full w-full md:w-[60%] opacity-35"
        style={{ maskImage: "linear-gradient(to right, transparent, black 35%)", WebkitMaskImage: "linear-gradient(to right, transparent, black 35%)" }}
      >
        <Paisaje region={region} className="size-full" />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-28" style={{ background: "linear-gradient(to bottom, transparent, var(--color-fondo))" }} />
    </div>
  );
}
