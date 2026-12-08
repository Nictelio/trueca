import type { Region } from "@/lib/data/casas";

/**
 * Ilustraciones propias (SVG) de los tres tipos de destino. Sirven de imagen mientras las casas
 * no tengan fotos reales, y no dependen de bancos de imágenes.
 */
export function Paisaje({ region, className = "", titulo }: { region: Region; className?: string; titulo?: string }) {
  const id = `p-${region}`;
  return (
    <svg
      viewBox="0 0 400 260"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role={titulo ? "img" : undefined}
      aria-hidden={titulo ? undefined : true}
      aria-label={titulo}
    >
      {region === "interior" && <Interior id={id} />}
      {region === "costa" && <Costa id={id} />}
      {region === "montana" && <Montana id={id} />}
    </svg>
  );
}

function Casita({ x, y, w = 34, h = 26, muro = "#fbf7ef", tejado = "#c2603a" }: { x: number; y: number; w?: number; h?: number; muro?: string; tejado?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={muro} />
      <polygon points={`${x - 3},${y} ${x + w / 2},${y - h * 0.45} ${x + w + 3},${y}`} fill={tejado} />
      <rect x={x + w * 0.18} y={y + h * 0.3} width={w * 0.2} height={h * 0.28} fill="#6b4a33" opacity="0.8" />
      <rect x={x + w * 0.6} y={y + h * 0.42} width={w * 0.2} height={h * 0.58} fill="#7a5238" />
    </g>
  );
}

function Interior({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-cielo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7e3c4" />
          <stop offset="1" stopColor="#f3cf9c" />
        </linearGradient>
      </defs>
      <rect width="400" height="260" fill={`url(#${id}-cielo)`} />
      <circle cx="318" cy="70" r="30" fill="#fbecc9" />
      <path d="M0 150 Q80 110 170 140 T400 120 V260 H0Z" fill="#d9b27a" />
      <path d="M0 175 Q110 140 220 168 T400 160 V260 H0Z" fill="#b88d55" />
      <rect x="208" y="92" width="16" height="58" fill="#efe4d2" />
      <polygon points="204,92 216,74 228,92" fill="#a9512f" />
      <Casita x={120} y={124} />
      <Casita x={160} y={130} w={40} />
      <Casita x={232} y={122} w={30} />
      <Casita x={266} y={132} w={36} />
      <path d="M90 160 q4 -40 8 0z" fill="#4f6b3a" />
      <path d="M318 162 q5 -46 10 0z" fill="#4f6b3a" />
      <path d="M0 205 Q140 180 260 200 T400 196 V260 H0Z" fill="#7d8f4e" />
      {[30, 70, 110, 150, 190, 230, 270, 310, 350].map((x) => (
        <circle key={x} cx={x} cy={222 + (x % 3) * 6} r="7" fill="#5e7340" />
      ))}
    </>
  );
}

function Costa({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-cielo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9ecf2" />
          <stop offset="1" stopColor="#f6efe2" />
        </linearGradient>
        <linearGradient id={`${id}-mar`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3f8fa6" />
          <stop offset="1" stopColor="#7cc0cf" />
        </linearGradient>
      </defs>
      <rect width="400" height="260" fill={`url(#${id}-cielo)`} />
      <circle cx="90" cy="64" r="26" fill="#fff6dc" />
      <path d="M210 120 Q280 70 400 100 V140 H210Z" fill="#c9b79a" />
      <rect y="130" width="400" height="60" fill={`url(#${id}-mar)`} />
      <path d="M0 150 h400" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="18 22" />
      <path d="M0 170 h400" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="10 30" />
      <path d="M0 185 Q200 172 400 188 V260 H0Z" fill="#ead7b2" />
      <g>
        <rect x="236" y="150" width="44" height="36" fill="#ffffff" />
        <rect x="270" y="138" width="34" height="48" fill="#f7f7f2" />
        <rect x="300" y="156" width="40" height="30" fill="#ffffff" />
        <rect x="246" y="162" width="9" height="11" fill="#3f7fa0" />
        <rect x="280" y="150" width="9" height="11" fill="#3f7fa0" />
        <rect x="312" y="166" width="9" height="20" fill="#3f7fa0" />
      </g>
      <path d="M90 214 q10 -46 4 -70" stroke="#7a5a3a" strokeWidth="5" fill="none" />
      <path d="M94 146 q-26 -8 -38 6 M94 146 q22 -14 40 -2 M94 146 q-6 -22 -26 -26 M94 146 q12 -22 30 -22" stroke="#4d7a3e" strokeWidth="7" strokeLinecap="round" fill="none" />
    </>
  );
}

function Montana({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-cielo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dfe7ee" />
          <stop offset="1" stopColor="#eef1ea" />
        </linearGradient>
      </defs>
      <rect width="400" height="260" fill={`url(#${id}-cielo)`} />
      <polygon points="-20,170 90,50 200,170" fill="#8796a4" />
      <polygon points="70,72 90,50 112,76 98,70 88,80" fill="#ffffff" />
      <polygon points="120,175 260,30 400,175" fill="#6f8091" />
      <polygon points="236,56 260,30 286,58 268,52 256,64" fill="#ffffff" />
      <path d="M0 170 Q120 140 240 165 T400 155 V260 H0Z" fill="#8fae6e" />
      <path d="M0 200 Q160 178 300 196 T400 192 V260 H0Z" fill="#6f9455" />
      <g>
        <rect x="170" y="150" width="54" height="36" fill="#b9ab96" />
        <polygon points="164,150 197,124 230,150" fill="#5b4a3f" />
        <rect x="208" y="122" width="8" height="18" fill="#7a6a5c" />
        <rect x="180" y="160" width="10" height="10" fill="#4b3a2e" />
        <rect x="200" y="166" width="12" height="20" fill="#5e4636" />
      </g>
      {[40, 70, 300, 330, 360].map((x, i) => (
        <polygon key={x} points={`${x},${200 - (i % 2) * 8} ${x + 12},${160 - (i % 2) * 8} ${x + 24},${200 - (i % 2) * 8}`} fill="#3f6a45" />
      ))}
    </>
  );
}
