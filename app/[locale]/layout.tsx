import type React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import Script from "next/script"
import "../globals.css"
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';

const _geist = Geist({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })

export const metadata: Metadata = {
  // ── Base URL (requerida para resolver imágenes OG con URLs absolutas) ────
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL ?? "https://ushuaiabikerental.com.ar"),

  // ── Título optimizado (55-60 chars) ──────────────────────────────────────
  title: {
    default: "Alquiler de Bicicletas en Ushuaia | Ushuaia Bike Rental",
    template: "%s | Ushuaia Bike Rental",
  },

  // ── Meta descripción (150-160 chars) ─────────────────────────────────────
  description:
    "Alquilá las mejores bicicletas de montaña en Ushuaia, Patagonia. Rígidas, doble suspensión y salidas guiadas. Reservá online o por WhatsApp. ¡Explorá el Fin del Mundo en dos ruedas!",

  // ── Keywords ──────────────────────────────────────────────────────────────
  keywords: [
    // Transaccionales (alta intención)
    "alquiler bicicletas Ushuaia",
    "alquilar bicicleta Ushuaia",
    "bike rental Ushuaia",
    "mountain bike Ushuaia",
    "bicicleta doble suspension Ushuaia",
    "alquiler mountain bike Tierra del Fuego",
    "bicicleta precio Ushuaia por dia",
    // Informativas (investigación pre-viaje)
    "rutas bicicleta Ushuaia",
    "paseos en bici Ushuaia",
    "que hacer en Ushuaia",
    "actividades Ushuaia turismo",
    "Glaciar Martial bicicleta",
    "Bahia Lapataia en bici",
    "Playa Larga Ushuaia bicicleta",
    "turismo Ushuaia actividades",
  ],

  // ── Open Graph (redes sociales) ───────────────────────────────────────────
  openGraph: {
    title: "Ushuaia Bike Rental — Alquilá tu Bici al Fin del Mundo",
    description:
      "Bicicletas premium en Ushuaia. Glaciar Martial, Bahía Lapataia y más rutas patagónicas. Reservá ahora.",
    url: "https://ushuaiabikerental.com.ar",
    siteName: "Ushuaia Bike Rental",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Ushuaia Bike Rental — Alquiler de bicicletas en Tierra del Fuego",
      },
    ],
    locale: "es_AR",
    type: "website",
  },

  // ── Twitter Card ──────────────────────────────────────────────────────────
  twitter: {
    card: "summary_large_image",
    title: "Ushuaia Bike Rental — Explorá el Fin del Mundo en Bici",
    description: "Alquiler de bicicletas de montaña en Ushuaia. Reservá online.",
    images: ["/og-image.jpg"],
  },

  // ── Robots ────────────────────────────────────────────────────────────────
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },

  // ── Datos geográficos ─────────────────────────────────────────────────────
  other: {
    "geo.region": "AR-V",
    "geo.placename": "Ushuaia, Tierra del Fuego, Argentina",
    "geo.position": "-54.8019;-68.3030",
    "ICBM": "-54.8019, -68.3030",
  },

  // ── Íconos ────────────────────────────────────────────────────────────────
  icons: {
    icon: [
      { url: "/icon-light-32x32.png", media: "(prefers-color-scheme: light)" },
      { url: "/icon-dark-32x32.png", media: "(prefers-color-scheme: dark)" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-icon.png",
  },

  // ── Canonical ─────────────────────────────────────────────────────────────
  alternates: {
    canonical: "https://ushuaiabikerental.com.ar",
  },
}

// ── Schema.org JSON-LD ────────────────────────────────────────────────────────
const schemaOrg = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": "Ushuaia Bike Rental",
  "description": "Alquiler de bicicletas de montaña en Ushuaia, Tierra del Fuego, Argentina.",
  "@id": "https://ushuaiabikerental.com.ar",
  "url": "https://ushuaiabikerental.com.ar",
  "telephone": "+542901123456",
  "priceRange": "$$",
  "image": "https://ushuaiabikerental.com.ar/og-image.jpg",
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "Ushuaia",
    "addressRegion": "Tierra del Fuego",
    "addressCountry": "AR",
  },
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": -54.8019,
    "longitude": -68.3030,
  },
  "openingHoursSpecification": [
    {
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": [
        "Monday", "Tuesday", "Wednesday", "Thursday",
        "Friday", "Saturday", "Sunday",
      ],
      "opens": "09:00",
      "closes": "19:00",
    },
  ],
  "hasOfferCatalog": {
    "@type": "OfferCatalog",
    "name": "Bicicletas en Alquiler — Ushuaia",
    "itemListElement": [
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "Product",
          "name": "Bicicleta Standard",
          "description": "Bicicleta rígida para rutas urbanas y caminos consolidados de Ushuaia",
        },
      },
      {
        "@type": "Offer",
        "itemOffered": {
          "@type": "Product",
          "name": "Bicicleta Premium — Doble Suspensión",
          "description": "Mountain bike de doble suspensión para senderos técnicos patagónicos",
        },
      },
    ],
  },
  "sameAs": [
    "https://www.instagram.com/ushuaiabikerental",
  ],
}

export default async function RootLayout({
  children,
  params
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  const messages = await getMessages();

  return (
    <html lang={locale}>
      <body className={`font-sans antialiased`}>
        <NextIntlClientProvider messages={messages}>
          {children}
        </NextIntlClientProvider>
        <Analytics />

        {/* Schema.org JSON-LD para Rich Results en Google */}
        <Script
          id="schema-org"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaOrg) }}
        />
      </body>
    </html>
  )
}
