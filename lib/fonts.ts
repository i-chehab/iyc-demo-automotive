import { Archivo, IBM_Plex_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";

// All three families are SIL Open Font License 1.1; next/font self-hosts them at build time.
export const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "700"],
  variable: "--font-arabic",
  display: "swap",
});

export const fontVars = `${archivo.variable} ${plexMono.variable} ${plexArabic.variable}`;
