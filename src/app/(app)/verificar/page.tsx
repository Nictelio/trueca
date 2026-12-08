import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = { title: "Verificar identidad" };

const TEXTOS: Record<string, { titulo: string; texto: string }> = {
  no_disponible: {
    titulo: "La verificación automática aún no está activa",
    texto: "Mientras tanto podemos verificarte por videollamada. Escríbenos y te damos cita.",
  },
  error: {
    titulo: "No hemos podido abrir la verificación",
    texto: "Inténtalo de nuevo en unos minutos. Si sigue fallando, escríbenos.",
  },
  hecho: {
    titulo: "Gracias, ya tenemos tu verificación",
    texto: "Normalmente el resultado llega en unos minutos. Lo verás en tu perfil.",
  },
};

async function Contenido({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado } = await searchParams;
  const t = TEXTOS[estado ?? "hecho"] ?? TEXTOS.hecho;
  return (
    <>
      <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">{t.titulo}</h1>
      <p className="text-sm text-suave">{t.texto}</p>
    </>
  );
}

export default function Verificar(props: PageProps<"/verificar">) {
  return (
    <div className="px-5 pt-8 pb-8 flex flex-col gap-3">
      <Suspense fallback={<p className="text-sm text-gris">Cargando…</p>}>
        <Contenido searchParams={props.searchParams as Promise<{ estado?: string }>} />
      </Suspense>
      <p className="text-[13px] text-gris">
        Didit comprueba tu documento y que eres tú. Nosotros solo guardamos el resultado (verificada o no), nunca la foto del documento ni de tu cara.
      </p>
      <Link href="/perfil" className="self-start bg-pino text-white font-semibold rounded-xl px-5 min-h-12 grid place-items-center">
        Volver a mi perfil
      </Link>
    </div>
  );
}
