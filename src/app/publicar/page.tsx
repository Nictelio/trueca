import type { Metadata } from "next";
import { FormularioPublicar } from "./FormularioPublicar";

export const metadata: Metadata = { title: "Publicar tu casa" };

export default function Publicar() {
  return <FormularioPublicar />;
}
