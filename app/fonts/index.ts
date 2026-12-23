import localFont from "next/font/local";

// Self-hosted, so no request ever goes to a font service. See LICENSE-OFL.txt.
export const atkinson = localFont({
  src: [
    { path: "./atkinson-hyperlegible-next-latin-wght-normal.woff2", weight: "200 800", style: "normal" },
    { path: "./atkinson-hyperlegible-next-latin-wght-italic.woff2", weight: "200 800", style: "italic" },
  ],
  variable: "--font-atkinson",
  display: "swap",
});

export const grenze = localFont({
  src: "./grenze-latin-600-normal.woff2",
  weight: "600",
  variable: "--font-grenze",
  display: "swap",
});
