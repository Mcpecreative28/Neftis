import type { Metadata } from "next";
import NotFoundView from "@/components/public/NotFoundView";
import "./not-found.css";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return <NotFoundView />;
}
