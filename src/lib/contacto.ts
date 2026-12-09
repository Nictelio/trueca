/**
 * Filtro de datos de contacto. Es el mismo que aplica la base de datos (0004, ocultar_contacto):
 * aquí solo sirve para avisar antes de enviar. Lo que manda es el de la base de datos.
 */
const CORREO = /[A-Za-z0-9._%+-]+\s*(@|\(at\)|\[at\]| arroba )\s*[A-Za-z0-9.-]+\.[A-Za-z]{2,}/gi;
const ENLACE = /(https?:\/\/|www\.)\S+/gi;
const TELEFONO = /\+?\d([\s.-]?\d){8,}/g;

export function ocultarContacto(texto: string): string {
  return texto
    .replace(CORREO, "[contacto oculto]")
    .replace(ENLACE, "[enlace oculto]")
    .replace(TELEFONO, "[teléfono oculto]");
}

export const tieneContacto = (texto: string) => ocultarContacto(texto) !== texto;
