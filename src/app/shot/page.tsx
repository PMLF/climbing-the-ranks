import type { Metadata } from "next";
import { ShotLoader } from "@/components/ShotLoader";

/** A prototype: reached by its address only, and not linked from the game. */
export const metadata: Metadata = { title: "Shot", robots: { index: false } };

export default function ShotPage() {
  return <ShotLoader />;
}
