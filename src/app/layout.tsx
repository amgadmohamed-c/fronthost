import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { Providers } from "@/shared/lib/providers";
import "./globals.css";

const display = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"], display: "swap" });
const sans = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
// Landing only (italic accents + camera readouts). Mono is not preloaded: it is tiny, decorative and
// the preloader waits for document.fonts anyway, so app routes don't pay for it.
const serif = Instrument_Serif({ variable: "--font-instrument-serif", weight: "400", style: "italic", subsets: ["latin"], display: "swap" });
const mono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"], display: "swap", preload: false });

export const metadata: Metadata = {
  title: { default: "Hoomies Fantasy", template: "%s · Hoomies Fantasy" },
  description: "Your league. Your legends. Your rules. Fantasy football for your crew.",
};

export const viewport: Viewport = { themeColor: "#f6f7f4", colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the landing's inline intro script sets data-intro on <html> before hydration
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${sans.variable} ${serif.variable} ${mono.variable} antialiased`}>
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
