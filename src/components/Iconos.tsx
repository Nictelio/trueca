// Iconos de trazo, decorativos (aria-hidden). El texto del botón o enlace da el nombre accesible.
type P = { className?: string };
const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  viewBox: "0 0 24 24",
};

export const IconoCasa = ({ className = "size-6" }: P) => (
  <svg {...base} className={className}><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></svg>
);
export const IconoBuscar = ({ className = "size-6" }: P) => (
  <svg {...base} className={className}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
);
export const IconoMas = ({ className = "size-6" }: P) => (
  <svg {...base} className={className}><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" /></svg>
);
export const IconoMensaje = ({ className = "size-6" }: P) => (
  <svg {...base} className={className}><path d="M4 5h16v11H9l-5 4z" /></svg>
);
export const IconoPerfil = ({ className = "size-6" }: P) => (
  <svg {...base} className={className}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
);
export const IconoLogo = ({ className = "size-7" }: P) => (
  <svg {...base} className={className}><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /><path d="M9 15h6M13 13l2 2-2 2" /></svg>
);
export const IconoVolver = ({ className = "size-5" }: P) => (
  <svg {...base} className={className}><path d="M15 18l-6-6 6-6" /></svg>
);
export const IconoReciproco = ({ className = "size-7" }: P) => (
  <svg {...base} className={className}><path d="M7 7h11l-3-3M17 17H6l3 3" /></svg>
);
export const IconoPuntos = ({ className = "size-7" }: P) => (
  <svg {...base} className={className}><circle cx="12" cy="12" r="8" /><path d="M12 8v8M9 10.5h4.5a1.5 1.5 0 0 1 0 3H9" /></svg>
);
export const IconoCadena = ({ className = "size-7" }: P) => (
  <svg {...base} className={className}><circle cx="5" cy="12" r="2.5" /><circle cx="19" cy="6" r="2.5" /><circle cx="19" cy="18" r="2.5" /><path d="M7.3 10.8l9.4-3.6M19 8.5v7M7.3 13.2l9.4 3.6" /></svg>
);
