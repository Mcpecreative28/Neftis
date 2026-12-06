import type { Metadata, Viewport } from "next";
import "./globals.css";
import "@/components/ai/ai-workspace.css";
import NeftisMotion from "@/components/motion/neftis-motion";

const siteDescription = "Ruang digital terbuka untuk menjelajahi AI, alat digital, pengetahuan, dan komunitas.";

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Neftis",
  url: "https://neftis.vercel.app",
  description: siteDescription,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://neftis.vercel.app"),
  title: { default: "Neftis — Digital Commons", template: "%s | Neftis" },
  description: siteDescription,
  applicationName: "Neftis",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "https://neftis.vercel.app",
    siteName: "Neftis",
    title: "Neftis — Digital Commons",
    description: siteDescription,
    locale: "id_ID",
  },
  twitter: {
    card: "summary",
    title: "Neftis — Digital Commons",
    description: siteDescription,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f2efe7",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const jsonLd = JSON.stringify(websiteSchema).replace(/</g, "\\u003c");
  return <html lang="id"><body><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} /><NeftisMotion>{children}</NeftisMotion></body></html>;
}
