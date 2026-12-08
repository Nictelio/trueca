import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Trueca · Intercambio de casas",
    short_name: "Trueca",
    description: "Intercambio de segundas residencias entre particulares verificados.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f6f3",
    theme_color: "#2f6b4f",
    lang: "es",
    icons: [{ src: "/icono.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
