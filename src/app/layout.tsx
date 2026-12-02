import type { Metadata } from "next";
import { DM_Mono, Instrument_Sans } from "next/font/google";
import "./globals.css";
import { ThemeSync } from "@/components/theme/theme-sync";
import { THEME_INIT_SCRIPT } from "@/lib/theme";

// Instrument Sans: a calm neo-grotesk made for productivity software.
// Variable weight (400–700) and width (75–100): headings use a slightly
// narrower cut (see --font-stretch-heading in globals.css).
const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
  axes: ["wdth"],
});

// DM Mono: for IDs, keyboard shortcuts and other code-like snippets.
const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: {
    default: "TaskFlow",
    template: "%s · TaskFlow",
  },
  description:
    "Project management for small digital agencies — projects, tasks, and team progress in one place.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${dmMono.variable} h-full antialiased`}
      // The theme script below adds `dark` before React hydrates; accept it.
      suppressHydrationWarning
    >
      <head>
        {/* Applies the saved theme before first paint: no light flash in dark mode. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <ThemeSync />
        {children}
      </body>
    </html>
  );
}
