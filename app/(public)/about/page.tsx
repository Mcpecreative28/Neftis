import type { Metadata } from "next";
import AboutPage from "@/components/public/AboutPage";
import { copy } from "@/components/public/copy";
import { publicFont } from "../public-font";
import "../public.css";

export const metadata: Metadata = {
  title: copy.en.about.metaTitle,
  description: copy.en.about.standfirst,
  openGraph: {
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
