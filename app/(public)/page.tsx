import type { Metadata } from "next";
import LandingPage from "@/components/public/LandingPage";
import { copy } from "@/components/public/copy";
import "./public.css";

export const metadata: Metadata = {
  title: { absolute: copy.en.landing.metaTitle },
  description: copy.en.landing.standfirst,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Neftis",
    url: "/",
    title: copy.en.landing.metaTitle,
    description: copy.en.landing.standfirst,
  },
  twitter: {
    card: "summary_large_image",
    title: copy.en.landing.metaTitle,
    description: copy.en.landing.standfirst,
  },
};

export default function Home() {
  return (
      <LandingPage />
  );
}
