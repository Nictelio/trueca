// Reglas de cancelación (marco legal, 8-dic-2026). Nunca dinero: solo puntos y reputación.

export type QuienCancela = "huesped" | "anfitrion" | "plataforma";

export interface ResultadoCancelacion {
  /** Puntos que vuelven al huésped. */
  devueltosHuesped: number;
  /** Puntos extra que emite la plataforma para el huésped (si cancela el anfitrión). */
  compensacionHuesped: number;
  /** Puntos que se retiran de circulación (no van a nadie). */
  retirados: number;
  /** Si queda constancia en el perfil de quien cancela. */
  constaEnPerfil: boolean;
  /** Días que la casa baja en las búsquedas. */
  diasBajaBusqueda: number;
  /** Si con esta cancelación procede suspender la cuenta. */
  suspension: boolean;
}

const MS_DIA = 24 * 60 * 60 * 1000;

export function diasHastaLlegada(ahora: Date, llegada: Date): number {
  return Math.floor((llegada.getTime() - ahora.getTime()) / MS_DIA);
}

export function cancelarEstancia(params: {
  quien: QuienCancela;
  puntosPagados: number;
  diasAntes: number;
  fuerzaMayor?: boolean;
  noShow?: boolean;
  /** Cancelaciones previas del anfitrión en los últimos 12 meses. */
  cancelacionesAnfitrion12m?: number;
}): ResultadoCancelacion {
  const { quien, puntosPagados: p, diasAntes, fuerzaMayor = false, noShow = false } = params;
  const sinConsecuencias: ResultadoCancelacion = {
    devueltosHuesped: p,
    compensacionHuesped: 0,
    retirados: 0,
    constaEnPerfil: false,
    diasBajaBusqueda: 0,
    suspension: false,
  };

  // Fuerza mayor justificada o cancelación de la plataforma: devolución íntegra, sin marca.
  if (fuerzaMayor || quien === "plataforma") return sinConsecuencias;

  if (quien === "huesped") {
    if (!noShow && diasAntes > 30) return sinConsecuencias;
    if (!noShow && diasAntes >= 8) {
      const devueltos = Math.floor(p / 2);
      return { ...sinConsecuencias, devueltosHuesped: devueltos, retirados: p - devueltos };
    }
    return { ...sinConsecuencias, devueltosHuesped: 0, retirados: p, constaEnPerfil: true };
  }

  // Cancela el anfitrión: el huésped recupera todo más un 20 % emitido por la plataforma.
  const previas = params.cancelacionesAnfitrion12m ?? 0;
  const compensacion = Math.round(p * 0.2);
  const primeraConAntelacion = diasAntes > 30 && previas === 0;
  return {
    devueltosHuesped: p,
    compensacionHuesped: compensacion,
    retirados: 0,
    constaEnPerfil: !primeraConAntelacion,
    diasBajaBusqueda: diasAntes <= 30 ? 90 : 0,
    suspension: previas + 1 >= 3,
  };
}
