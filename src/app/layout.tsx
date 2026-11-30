import type { Metadata } from "next";
import { Suspense } from "react";
import { DM_Sans, IBM_Plex_Mono, Newsreader } from "next/font/google";
import { LanguageRoot } from "@/components/i18n/language-root";
import { ThemeSync } from "@/components/theme/theme-sync";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Your Deadlines",
  description:
    "Personal academic workspace for schedules, deadlines, files, and attendance.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${dmSans.variable} ${newsreader.variable} ${plexMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full">
        <ThemeSync />
        <Suspense
          fallback={
            <div role="status" className="flex min-h-screen items-center justify-center">
              <span className="sr-only">Loading</span>
              <div aria-hidden="true" className="size-10 animate-pulse rounded-full bg-surface-muted" />
            </div>
          }
        >
          <LanguageRoot>{children}</LanguageRoot>
        </Suspense>
      </body>
    </html>
  );
}
