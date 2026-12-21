import type { MetadataRoute } from "next";

/**
 * Web app manifest (docs/V1_3_PLAN.md section 3). Makes "Install app" possible in Chrome and is the base of the Android app.
 * The manifest cannot follow the user's language, so it is written in English like the page title.
 * Colors are the light theme tokens (`--background`); the dark theme only changes the browser bar through the viewport metadata.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Your Deadlines",
    short_name: "Your Deadlines",
    description: "Personal academic workspace for schedules, deadlines, files, and attendance.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f4f0e8",
    theme_color: "#f4f0e8",
    lang: "en",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
