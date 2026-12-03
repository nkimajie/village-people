import { Fraunces, Grenze_Gotisch, IBM_Plex_Mono, Inter } from "next/font/google";

// next/font needs literal option values, so the subsets are written out in each call.
/** UI font and all amounts (tabular-nums). Preloaded. */
export const inter = Inter({
  subsets: ["latin", "latin-ext", "vietnamese"],
  variable: "--font-inter",
  display: "swap",
  preload: true,
  fallback: ["system-ui", "sans-serif"],
});

/** Display font, at least 28 px, one line per viewport. Preloaded. */
export const grenze = Grenze_Gotisch({
  subsets: ["latin", "latin-ext", "vietnamese"],
  variable: "--font-grenze",
  display: "swap",
  preload: true,
  fallback: ["Inter", "system-ui", "serif"],
});

/** Story and Maigadi voice. Loaded on demand, not preloaded. */
export const fraunces = Fraunces({
  subsets: ["latin", "latin-ext", "vietnamese"],
  variable: "--font-fraunces",
  display: "swap",
  preload: false,
  fallback: ["Inter", "Georgia", "serif"],
});

/** Ledger and transaction rows. Loaded on demand, not preloaded. */
export const plexMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
  preload: false,
  fallback: ["ui-monospace", "monospace"],
});

export const fontVariables = [inter.variable, grenze.variable, fraunces.variable, plexMono.variable].join(" ");
