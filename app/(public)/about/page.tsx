import type { Metadata } from "next";
import AboutPage from "@/components/public/AboutPage";
import { copy } from "@/components/public/copy";
import { publicFont } from "../public-font";
import "../public.css";

export const metadata: Metadata = {
  title: { absolute: copy.en.about.metaTitle },
  description: copy.en.about.standfirst,
  alternates: { canonical: "/about" },
  openGraph: {
    type: "website",
    siteName: "Neftis",
    url: "/about",
    title: copy.en.about.metaTitle,
    description: copy.en.about.standfirst,
  },
  twitter: {
    card: "summary_large_image",
    title: copy.en.about.metaTitle,
    description: copy.en.about.standfirst,
  },
};

export default function AboutRoute() {
  return (
    <div className={publicFont.variable}>
      <AboutPage />
    </div>
  );
}
