import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "./auth-controls.css";
import "./design-system.css";
import "./themes.css";
import "./pwa.css";
import "./motion.css";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import SkipLink from "@/components/i18n/SkipLink";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { NavigationMemory } from "@/components/navigation/NavigationMemory";
import { ToastProvider } from "@/components/ui";
import AppRuntime from "@/components/pwa/AppRuntime";

const siteUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://neftis.vercel.app").replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Neftis — AI Workspace",
    template: "%s · Neftis",
  },
  description: "A personal AI workspace for chat, models, projects, skills and connected tools.",
  applicationName: "Neftis",
  openGraph: { type: "website", siteName: "Neftis", url: siteUrl },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Neftis", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f9f8" },
    { media: "(prefers-color-scheme: dark)", color: "#06181b" },
  ],
};

// Applies the saved theme before first paint so the page never flashes the wrong palette.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

const themeBootScript = `(function(){try{var d=document.documentElement,s=localStorage,t=s.getItem('neftis:theme:v1'),p=s.getItem('neftis:palette:v1');if(t!=='system'&&t!=='light'&&t!=='dark')t='system';if(t==='system')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';d.dataset.theme=t;d.dataset.palette=/^(neftis|graphite|ember|aurora|midnight)$/.test(p||'')?p:'neftis';}catch(e){d.dataset.theme='light';d.dataset.palette='neftis';}})()`;

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const headerStore = await headers();
  const savedLocale = cookieStore.get('nf-locale')?.value;
  const initialPreference = savedLocale === 'id' || savedLocale === 'en' ? savedLocale : 'system';
  const acceptLanguage = (headerStore.get('accept-language') ?? '').split(',')[0].trim().toLowerCase();
  const initialLocale = initialPreference === 'system'
    ? (acceptLanguage.startsWith('id') ? 'id' : 'en')
    : initialPreference;
  return (
    <html lang={initialLocale} suppressHydrationWarning className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <ThemeProvider>
          <LocaleProvider initialLocale={initialLocale} initialPreference={initialPreference}>
            <ToastProvider>
              <NavigationMemory />
              <AppRuntime />
              <SkipLink />
              {children}
            </ToastProvider>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
