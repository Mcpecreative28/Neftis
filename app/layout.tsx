import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./auth-controls.css";
import "./design-system.css";
import "./themes.css";
import "./holiday.css";
import "./chat-header.css";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { NavigationMemory } from "@/components/navigation/NavigationMemory";
import { HolidayTheme } from "@/components/theme/HolidayTheme";
import { ToastProvider } from "@/components/ui";

export const metadata: Metadata = {
  title: "Neftis — AI Workspace",
  description: "A personal AI workspace for chat, models, projects, skills and connected tools.",
  applicationName: "Neftis",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f8f5",
};

// Applies the saved theme before first paint so the page never flashes the wrong palette.
const themeBootScript = `(function(){try{var d=document.documentElement,s=localStorage,t=s.getItem('neftis:theme:v1'),p=s.getItem('neftis:palette:v1');if(t!=='system'&&t!=='dark'&&t!=='natal')t='light';if(t==='system')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';d.dataset.theme=t;try{var h=new Date,m=h.getMonth(),d2=h.getDate(),w=(m===11&&d2>=1)||(m===0&&d2<=6),s=s.getItem('neftis:holiday:v1');if(w&&s!=='off')d.dataset.holiday='xmas'}catch(e){}d.dataset.palette=/^(neftis|graphite|ember|aurora|midnight|natal)$/.test(p||'')?p:'neftis';var m=new Date().getMonth()+1,day=new Date().getDate();if(p!=='off'&&((m===12&&day>=1)||(m===1&&day<=6))&&!s.getItem('neftis:natal:off')){if(p!=='natal')d.dataset.palette=d.dataset.palette||'natal'}}catch(e){}})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <ThemeProvider>
          <LocaleProvider>
            <ToastProvider>
              <NavigationMemory />
              <HolidayTheme />
              {children}
            </ToastProvider>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
