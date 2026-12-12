import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./auth-controls.css";
import "./polish.css";
import "./futuristic.css";
import "./bento.css";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { NavigationMemory } from "@/components/navigation/NavigationMemory";

export const metadata: Metadata = {
  title: "Neftis — AI Workspace",
  description: "A personal AI workspace for chat, models, projects, skills and connected tools.",
  applicationName: "Neftis",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#101116",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><LocaleProvider><NavigationMemory />{children}</LocaleProvider></body></html>;
}
