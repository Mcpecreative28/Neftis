import type { Metadata } from "next";
import LandingPage from "@/components/public/LandingPage";
import { copy } from "@/components/public/copy";
import { publicFont } from "./public-font";
import "./public.css";

export const metadata: Metadata = {
  title: copy.en.landing.metaTitle,
  description: copy.en.landing.standfirst,
  openGraph: {
    title: copy.en.landing.metaTitle,
    description: copy.en.landing.standfirst,
  },
};

export default function Home() {
  return (
    <div className={publicFont.variable}>
      <LandingPage />
    </div>
  );
}
