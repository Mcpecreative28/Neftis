import type { Metadata, Viewport } from "next";
import "./globals.css";
import "@/components/ai/ai-workspace.css";
import NeftisMotion from "@/components/motion/neftis-motion";

export const metadata: Metadata = {
  title: "Neftis — Digital Commons",
  description: "An open digital ecosystem for AI, tools, community, and knowledge.",
  applicationName: "Neftis",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#080f27",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body><NeftisMotion>{children}</NeftisMotion></body></html>;
}
