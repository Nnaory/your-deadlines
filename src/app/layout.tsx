import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { JetBrains_Mono, Newsreader, Ubuntu } from "next/font/google";
import { Loader } from "@/components/ui/loader";
import { LanguageRoot } from "@/components/i18n/language-root";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import { ThemeSync } from "@/components/theme/theme-sync";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

// Ubuntu: headings, menus, task names, body. It has no 600 weight, so 400, 500, and 700 are loaded
// and `font-semibold` is mapped to 700 in globals.css.
const ubuntu = Ubuntu({
  variable: "--font-ubuntu",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

// JetBrains Mono: data and time (numbers, dates, times, codes, labels, badges). Variable font.
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

// Newsreader: only the quote card on the dashboard (kept on purpose).
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Your Deadlines",
  description:
    "Personal academic workspace for schedules, deadlines, files, and attendance.",
};

// Color of the browser bar and, in the installed app, of the status bar. Same values as `--background` in globals.css.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f0e8" },
    { media: "(prefers-color-scheme: dark)", color: "#1e1d1a" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${ubuntu.variable} ${jetbrainsMono.variable} ${newsreader.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full">
        <ThemeSync />
        <ServiceWorkerRegister />
        <Suspense
          fallback={
            <div className="loader-delayed flex min-h-screen items-center justify-center">
              <Loader size="lg" />
            </div>
          }
        >
          <LanguageRoot>{children}</LanguageRoot>
        </Suspense>
      </body>
    </html>
  );
}
