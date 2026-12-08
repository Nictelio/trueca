import type { Metadata } from "next";
import { Buscador } from "./Buscador";

export const metadata: Metadata = { title: "Buscar casas" };

export default function Buscar() {
  return <Buscador />;
}
