import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./auth-controls.css";
import "./design-system.css";
import "./themes.css";
import "./chat-header.css";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { NavigationMemory } from "@/components/navigation/NavigationMemory";

export const metadata: Metadata = {
  title: "Neftis — AI Workspace",
  description: "A personal AI workspace for chat, models, projects, skills and connected tools.",
  applicationName: "Neftis",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f7f8",
};

// Applies the saved theme before first paint so the page never flashes the wrong palette.
const themeBootScript = `(function(){try{var d=document.documentElement,s=localStorage,t=s.getItem('neftis:theme:v1'),p=s.getItem('neftis:palette:v1');if(t!=='system'&&t!=='dark')t='light';if(t==='system')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';d.dataset.theme=t;d.dataset.palette=/^(neftis|graphite|ember|aurora|midnight)$/.test(p||'')?p:'graphite'}catch(e){}})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeBootScript }} /></head><body><ThemeProvider><LocaleProvider><NavigationMemory />{children}</LocaleProvider></ThemeProvider></body></html>;
}
