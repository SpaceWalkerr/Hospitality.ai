import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Kannada, Anek_Latin, Kalam } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { CitationProvider } from "@/components/Citation";
import { ToastProvider } from "@/components/ui/Toast";
import { PageTurnListener } from "@/components/PageTurn";
import { THEME_BOOT_SCRIPT } from "@/components/ThemeToggle";
import { SITE_URL } from "@/lib/site";

/**
 * Anek is the printer's face. It is one design drawn across ten Indian
 * scripts by Ek Type in Mumbai, and its width axis is what lets a headline
 * fill a measure exactly and what lets a figure grow wider as it grows
 * larger. It has true tabular figures and its own rupee sign (latin-ext).
 *
 * Kannada and Devanagari set the stage names the way Karnataka hospital
 * signs do, in three languages. They are not preloaded: most of the page
 * never needs them.
 *
 * Kalam is the ballpoint: a few words noted beside a choice, never a figure
 * anyone has to act on. Only the landing page has any, far down the page, so
 * it is not preloaded either.
 *
 * The insurer's words are set in Times, which every device already has.
 */
const anek = Anek_Latin({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-anek",
  display: "swap",
});
const anekKannada = Anek_Kannada({
  subsets: ["kannada"],
  weight: "600",
  variable: "--font-anek-kannada",
  display: "swap",
  preload: false,
});
const anekDevanagari = Anek_Devanagari({
  subsets: ["devanagari"],
  weight: "600",
  variable: "--font-anek-devanagari",
  display: "swap",
  preload: false,
});
const kalam = Kalam({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-kalam",
  display: "swap",
  preload: false,
});

const description =
  "Understand what your health policy actually covers, find hospitals that fit it, and stay oriented through the whole admission.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Hospitality — insurance-aware hospital navigation",
    template: "%s · Hospitality",
  },
  description,
  applicationName: "Hospitality",
  openGraph: {
    type: "website",
    siteName: "Hospitality",
    title: "Hospitality — insurance-aware hospital navigation",
    description,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#17196b" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0b2b" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${anek.variable} ${anekKannada.variable} ${anekDevanagari.variable} ${kalam.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Sets data-theme before first paint so there is no flash of the
            wrong theme. Must stay inline and synchronous. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only z-[60] rounded-[3px] bg-press px-4 py-2.5 text-sm font-bold text-press-fg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        <StoreProvider>
          <ToastProvider>
            <CitationProvider>{children}</CitationProvider>
            <PageTurnListener />
          </ToastProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
