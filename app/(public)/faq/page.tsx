import type { Metadata } from "next";
import FaqPage from "@/components/public/FaqPage";
import { copy } from "@/components/public/copy";
import { publicFont } from "../public-font";
import "../public.css";

export const metadata: Metadata = {
  title: { absolute: copy.en.faqPage.metaTitle },
  description: copy.en.faqPage.standfirst,
  alternates: { canonical: "/faq" },
  openGraph: {
    type: "website",
    siteName: "Neftis",
    url: "/faq",
    title: copy.en.faqPage.metaTitle,
    description: copy.en.faqPage.standfirst,
  },
  twitter: {
    card: "summary_large_image",
    title: copy.en.faqPage.metaTitle,
    description: copy.en.faqPage.standfirst,
  },
};

export default function FaqRoute() {
  return (
    <div className={publicFont.variable}>
      <FaqPage />
    </div>
  );
}
