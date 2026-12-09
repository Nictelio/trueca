"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseNavegador } from "@/lib/supabase/cliente";
import { BUCKET_FOTOS, MAX_FOTOS } from "@/lib/fotos";
import { subirDocumento, subirFotos } from "@/lib/subidas";

interface Foto { id: string; ruta: string; url: string }

export function GestorFotos({ casa, fotos, publicada }: { casa: string; fotos: Foto[]; publicada: boolean }) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const libres = MAX_FOTOS - fotos.length;

  async function hacer(tarea: () => Promise<string>) {
    const sb = supabaseNavegador();
    if (!sb) return setMensaje("Supabase no está configurado.");
    setOcupado(true);
    setMensaje("");
    try {
      setMensaje(await tarea());
      router.refresh();
    } catch (e) {
      setMensaje(e instanceof Error ? e.message : "Algo ha fallado. Inténtalo de nuevo.");
    } finally {
      setOcupado(false);
    }
  }

  const sb = () => supabaseNavegador()!;

  const anadir = (archivos: File[]) =>
    hacer(async () => {
      const orden = fotos.length ? fotos.length : 0;
      const n = await subirFotos(sb(), casa, archivos.slice(0, libres), orden);
      return n === 1 ? "Foto añadida." : `${n} fotos añadidas.`;
    });

  const borrar = (f: Foto) =>
    hacer(async () => {
      const { error } = await sb().from("fotos_casa").delete().eq("id", f.id);
      if (error) throw new Error("No se pudo borrar la foto");
      await sb().storage.from(BUCKET_FOTOS).remove([f.ruta]);
      return "Foto borrada.";
    });

  const portada = (f: Foto) =>
    hacer(async () => {
      const resto = fotos.filter((x) => x.id !== f.id);
      const orden = [f, ...resto];
      for (let i = 0; i < orden.length; i++) {
        const { error } = await sb().from("fotos_casa").update({ orden: i }).eq("id", orden[i].id);
        if (error) throw new Error("No se pudo cambiar la portada");
      }
      return "Portada cambiada.";
    });

  const documento = (archivo: File) =>
    hacer(async () => {
      await subirDocumento(sb(), casa, archivo);
      return "Documento enviado. Lo borraremos en cuanto lo revisemos.";
    });

  return (
    <div className="flex flex-col gap-4">
      <section className="bg-white border border-linea rounded-3xl shadow-sm p-5 flex flex-col gap-3">
        <h2 className="font-semibold">Fotos ({fotos.length}/{MAX_FOTOS})</h2>
        {fotos.length === 0 ? (
          <p className="text-sm text-suave">Aún no hay fotos. Mientras tanto mostramos una ilustración.</p>
        ) : (
          <ul className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {fotos.map((f, i) => (
              <li key={f.id} className="flex flex-col gap-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element -- fotos ya reducidas al subir */}
                <img src={f.url} alt={`Foto ${i + 1}`} loading="lazy" className="aspect-[4/3] w-full object-cover rounded-xl border border-linea" />
                <div className="flex justify-between text-xs">
                  {i === 0 ? (
                    <span className="font-semibold text-pino-oscuro">Portada</span>
                  ) : (
                    <button type="button" disabled={ocupado} onClick={() => portada(f)} className="font-semibold text-pino min-h-8">Hacer portada</button>
                  )}
                  <button type="button" disabled={ocupado} onClick={() => borrar(f)} className="font-semibold text-ocre min-h-8">Borrar</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {libres > 0 && (
          <label className="flex flex-col gap-1 text-sm bg-white border border-dashed border-[#b9c0b6] rounded-xl p-3">
            Añadir fotos (quitamos la ubicación GPS al subirlas)
            <input type="file" accept="image/*" multiple disabled={ocupado} onChange={(e) => { const a = Array.from(e.target.files ?? []); e.target.value = ""; if (a.length) anadir(a); }} className="text-xs" />
          </label>
        )}
      </section>
      {!publicada && (
        <section className="bg-white border border-linea rounded-3xl shadow-sm p-5 flex flex-col gap-2">
          <h2 className="font-semibold">Documento de titularidad</h2>
          <p className="text-sm text-suave">
            Si no llegó a subirse o te pedimos otro: recibo del IBI, de un suministro o nota simple a tu nombre. Solo lo ve el equipo de revisión y se borra tras decidir.
          </p>
          <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" disabled={ocupado} onChange={(e) => { const a = e.target.files?.[0]; e.target.value = ""; if (a) documento(a); }} className="text-xs" />
        </section>
      )}
      {ocupado && <p className="text-sm text-gris">Subiendo…</p>}
      {mensaje && <p role="status" className="text-sm text-pino-oscuro">{mensaje}</p>}
    </div>
  );
}
