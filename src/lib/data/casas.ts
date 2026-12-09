import type { DatosCasa } from "@/lib/points/formula";

export type Modo = "reciproco" | "puntos" | "cadena";
export const MODOS: Record<Modo, string> = {
  reciproco: "Recíproco",
  puntos: "Puntos",
  cadena: "Cadena",
};

export type Region = "interior" | "costa" | "montana";
export const REGIONES: Record<Region, string> = {
  interior: "Interior",
  costa: "Costa",
  montana: "Montaña",
};

export interface Casa extends DatosCasa {
  id: string;
  titulo: string;
  municipio: string;
  provincia: string;
  region: Region;
  descripcion: string;
  anfitrion: { id: string; nombre: string };
  modos: Modo[];
  /** Color de relleno mientras no haya fotos reales. */
  tono: string;
  /** URLs públicas de las fotos, en orden. Vacío si aún no tiene. */
  fotos?: string[];
}

// Datos de ejemplo, ficticios. Se sustituyen por la base de datos al conectar Supabase.
export const CASAS: Casa[] = [
  {
    id: "molina-piedra",
    titulo: "Casa de piedra en el casco antiguo",
    municipio: "Molina de Aragón",
    provincia: "Guadalajara",
    region: "interior",
    plazas: 6,
    tipo: "pueblo",
    extras: ["jardin"],
    zona: "tranquila",
    pocaOferta: true,
    valoracionMedia: 4.9,
    descripcion:
      "Casa de tres plantas con vigas de madera, chimenea y un pequeño patio, a cinco minutos andando de la plaza y bajo el castillo. Ideal para senderismo y escapadas en otoño e invierno.",
    anfitrion: { id: "marta", nombre: "Marta G." },
    modos: ["reciproco", "puntos", "cadena"],
    tono: "#dce7df",
  },
  {
    id: "cabo-de-gata-casita",
    titulo: "Casita blanca cerca de la playa",
    municipio: "Níjar",
    provincia: "Almería",
    region: "costa",
    plazas: 4,
    tipo: "pueblo",
    extras: ["jardin", "vistas"],
    zona: "demandada",
    pocaOferta: false,
    valoracionMedia: 4.8,
    descripcion:
      "Casa de una planta con terraza y vistas al mar, a 400 metros de la playa en el parque natural de Cabo de Gata. Fuera del verano está tranquilo y el clima es suave.",
    anfitrion: { id: "andres", nombre: "Andrés P." },
    modos: ["reciproco", "puntos"],
    tono: "#e4e9ef",
  },
  {
    id: "lekeitio-caserio",
    titulo: "Caserío reformado entre prados",
    municipio: "Lekeitio",
    provincia: "Bizkaia",
    region: "montana",
    plazas: 8,
    tipo: "rural",
    extras: ["jardin", "parking"],
    zona: "demandada",
    pocaOferta: false,
    valoracionMedia: 4.9,
    descripcion:
      "Caserío del siglo XIX con jardín grande, a diez minutos en coche del puerto. Perfecto para familias o grupos de amigos.",
    anfitrion: { id: "itziar", nombre: "Itziar A." },
    modos: ["reciproco", "cadena"],
    tono: "#dde6d6",
  },
  {
    id: "la-vera-huerto",
    titulo: "Casa con huerto junto a la garganta",
    municipio: "Jarandilla de la Vera",
    provincia: "Cáceres",
    region: "interior",
    plazas: 5,
    tipo: "pueblo",
    extras: ["piscina", "jardin"],
    zona: "poco_conocida",
    pocaOferta: true,
    valoracionMedia: null,
    descripcion:
      "Casa de pueblo con huerto, pequeña piscina y acceso a pie a las pozas. En primavera, los cerezos en flor del valle del Jerte quedan muy cerca.",
    anfitrion: { id: "rosa", nombre: "Rosa M." },
    modos: ["puntos", "cadena"],
    tono: "#eae5d8",
  },
  {
    id: "peniscola-apartamento",
    titulo: "Apartamento junto al castillo",
    municipio: "Peñíscola",
    provincia: "Castellón",
    region: "costa",
    plazas: 4,
    tipo: "piso",
    extras: ["piscina"],
    zona: "muy_demandada",
    pocaOferta: false,
    valoracionMedia: 4.6,
    descripcion:
      "Apartamento luminoso con piscina comunitaria a dos calles del paseo marítimo. De octubre a mayo es un sitio tranquilo para teletrabajar.",
    anfitrion: { id: "jordi", nombre: "Jordi S." },
    modos: ["reciproco", "puntos", "cadena"],
    tono: "#e6e2ec",
  },
  {
    id: "ribeira-sacra-labranza",
    titulo: "Casa de labranza sobre el Sil",
    municipio: "Sober",
    provincia: "Lugo",
    region: "montana",
    plazas: 6,
    tipo: "rural",
    extras: ["jardin", "vistas"],
    zona: "tranquila",
    pocaOferta: true,
    valoracionMedia: 4.8,
    descripcion:
      "Casa de piedra rodeada de viñedos en bancales, con galería acristalada. Zona de bodegas y rutas por los cañones del Sil.",
    anfitrion: { id: "xoan", nombre: "Xoán F." },
    modos: ["reciproco", "puntos"],
    tono: "#d9e4e2",
  },
];

export function getCasa(id: string): Casa | undefined {
  return CASAS.find((c) => c.id === id);
}

/** La casa del usuario de ejemplo (sesión simulada hasta conectar autenticación). */
export const MI_CASA: Casa = {
  id: "cazorla-cortijo",
  titulo: "Cortijo en la Sierra de Cazorla",
  municipio: "Cazorla",
  provincia: "Jaén",
  region: "montana",
  plazas: 6,
  tipo: "rural",
  extras: ["jardin", "vistas"],
  zona: "tranquila",
  pocaOferta: false,
  valoracionMedia: null,
  descripcion: "Cortijo con olivos y vistas a la sierra.",
  anfitrion: { id: "yo", nombre: "Lucía R." },
  modos: ["reciproco", "puntos", "cadena"],
  tono: "#e9e3d6",
};
