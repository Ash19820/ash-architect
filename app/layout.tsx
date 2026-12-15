import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#060606",
};

export const metadata: Metadata = {
  title: "ARUN ARCHITECTS — More Than Space",
  description:
    "Portfolio of Arun — an internationally renowned architect and spatial designer based in India.",
  keywords: [
    "architecture",
    "spatial design",
    "interiors",
    "editorial architecture",
    "arun",
    "arun architects",
  ],
  openGraph: {
    title: "ARUN ARCHITECTS — More Than Space",
    description:
      "Architecture, interiors, and experiential spatial design by Arun.",
    type: "website",
    images: [{ url: "/images/arun.png", alt: "Arun — Principal Architect" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ARUN ARCHITECTS — More Than Space",
    description:
      "Architecture, interiors, and experiential spatial design by Arun.",
    images: ["/images/arun.png"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`dark bg-[#060606] text-[#f2f2f2] ${ibmPlexMono.variable} ${spaceGrotesk.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="dark" />
        <meta name="darkreader-lock" content="" />
      </head>
      <body
        className="min-h-screen bg-[#060606] text-[#f2f2f2] antialiased selection:bg-[#9BD4D7] selection:text-black"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
