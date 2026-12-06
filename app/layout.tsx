import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./design-refresh.css";

export const metadata: Metadata = {
  title: "Neftis — Digital Commons",
  description: "An open digital ecosystem for AI, tools, community, and knowledge.",
  applicationName: "Neftis",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#101116",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
