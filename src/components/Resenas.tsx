import type { ResenaPublica } from "@/lib/data/repositorio";

export function Estrellas({ nota, tamano = "text-sm" }: { nota: number; tamano?: string }) {
  const llenas = Math.round(nota);
  return (
    <span className={`${tamano} text-[#c98a12] tracking-tight`} role="img" aria-label={`${nota.toLocaleString("es-ES")} de 5`}>
      {"★".repeat(llenas)}
      <span className="text-[#d9dcd7]">{"★".repeat(5 - llenas)}</span>
    </span>
  );
}

const APARTADOS: { clave: keyof ResenaPublica; nombre: string }[] = [
  { clave: "nota_limpieza", nombre: "Limpieza" },
  { clave: "nota_fidelidad", nombre: "Como en el anuncio" },
  { clave: "nota_llegada", nombre: "Llegada" },
  { clave: "nota_cuidado", nombre: "Cuidado de la casa" },
  { clave: "nota_normas", nombre: "Normas" },
  { clave: "nota_comunicacion", nombre: "Comunicación" },
];

const fecha = (iso: string) => new Date(iso).toLocaleDateString("es-ES", { month: "long", year: "numeric", timeZone: "Europe/Madrid" });

export function ListaResenas({ resenas, vacio }: { resenas: ResenaPublica[]; vacio: string }) {
  if (resenas.length === 0) return <p className="text-sm text-suave">{vacio}</p>;
  return (
    <ul className="flex flex-col divide-y divide-linea">
      {resenas.map((r) => (
        <li key={r.id} className="py-4 first:pt-0 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm">
              <strong>{r.autor_nombre}</strong>
              <span className="text-gris"> · {r.rol_autor === "huesped" ? "se alojó" : "le hospedó"} · {fecha(r.publicada_en)}</span>
            </p>
            <Estrellas nota={r.nota_general} />
          </div>
          <p className="text-[15px] leading-relaxed text-[#33403a] whitespace-pre-line">{r.texto}</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gris">
            {APARTADOS.filter((a) => r[a.clave] !== null).map((a) => (
              <li key={a.clave}>{a.nombre}: {String(r[a.clave])}/5</li>
            ))}
          </ul>
          {r.respuesta && (
            <div className="ml-4 border-l-2 border-pino-claro pl-3 text-sm text-suave">
              <p className="font-semibold text-tinta text-xs mb-0.5">Respuesta</p>
              {r.respuesta}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
