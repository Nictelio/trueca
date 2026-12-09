"use client";

/**
 * Vuelve a dibujar la foto en un lienzo y la guarda como JPEG.
 * Así se pierden todos los metadatos (EXIF), incluida la ubicación GPS,
 * y de paso se reduce a 1600 px por el lado largo.
 */
export async function prepararFoto(archivo: File, ladoMax = 1600, calidad = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, ladoMax / Math.max(bitmap.width, bitmap.height));
  const ancho = Math.round(bitmap.width * escala);
  const alto = Math.round(bitmap.height * escala);
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext("2d");
  if (!ctx) throw new Error("No se pudo procesar la foto");
  ctx.drawImage(bitmap, 0, 0, ancho, alto);
  bitmap.close();
  return new Promise((ok, mal) =>
    lienzo.toBlob((b) => (b ? ok(b) : mal(new Error("No se pudo procesar la foto"))), "image/jpeg", calidad),
  );
}
