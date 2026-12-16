import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Space_Grotesk } from "next/font/google";
import { MotionProvider } from "@/frontend/components/providers";
import { serialiserJsonLd } from "@/shared/lib/json-ld";
import { THEME_COLOR } from "@/frontend/lib/tokens";
import {
  MARQUE_BASELINE,
  OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_NOM,
  SITE_PROMESSE,
  SITE_URL,
} from "@/shared/constants/site";
import "./globals.css";

// Les variables posées ici sont consommées par le @theme de globals.css
// (--font-display / --font-sans / --font-mono) : next/font reste la seule
// source des polices, auto-hébergées au build et sans décalage de mise en page.
// La charte (page 7) limite la marque à trois voix et, page 10, les nomme
// explicitement en poids utiles : aucun poids non utilisé n'est chargé.
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  weight: ["400", "600"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-ibm-plex-mono",
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // L'onglet porte la baseline de la charte (« toujours juste sous le nom ») ;
  // le partage social garde la promesse commerciale, qui convertit hors site.
  title: {
    default: `STRUCTURA — ${MARQUE_BASELINE}`,
    template: "%s | STRUCTURA",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "ingénieur structure",
    "conduite de travaux",
    "ébénisterie",
    "plans de construction",
    "immobilier Yaoundé",
    "diaspora camerounaise",
    "suivi de chantier",
    "Mobile Money",
  ],
  authors: [{ name: "STRUCTURA" }],
  creator: "STRUCTURA",
  openGraph: {
    type: "website",
    locale: "fr_CM",
    url: SITE_URL,
    siteName: SITE_NOM,
    title: `STRUCTURA — ${SITE_PROMESSE}`,
    description:
      "De la rigueur du calcul de structure à la noblesse de la finition sur-mesure. Votre projet immobilier de A à Z à Yaoundé.",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "STRUCTURA",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `STRUCTURA — ${SITE_PROMESSE}`,
    description: "Plateforme digitale intégrée pour l'ingénierie, l'ébénisterie et l'immobilier.",
    images: [OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
  },
  // Favicon : la signature seule du kit (consigne 04). Le SVG sert les navigateurs
  // modernes, le `.ico` et le PNG restent les recours des vieux clients et d'iOS.
  icons: {
    icon: [
      { url: "/brand/icone.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "48x48" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: THEME_COLOR,
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const donneesStructurees = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}#organisation`,
        name: SITE_NOM,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        address: {
          "@type": "PostalAddress",
          addressLocality: "Yaoundé",
          addressCountry: "CM",
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}#site`,
        url: SITE_URL,
        name: SITE_NOM,
        publisher: { "@id": `${SITE_URL}#organisation` },
      },
    ],
  };

  return (
    <html
      lang="fr"
      className={`${spaceGrotesk.variable} ${inter.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-fond text-ink min-h-screen font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serialiserJsonLd(donneesStructurees) }}
        />
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
