import { Bricolage_Grotesque } from "next/font/google";

/** Loaded only by the public landing, about, and FAQ routes. */
export const publicFont = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-public",
  display: "swap",
});
