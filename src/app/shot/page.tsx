import type { Metadata } from "next";
import { ShotLoader } from "@/components/ShotLoader";

/** For practice and for judging how the players move: reached by its address only, and not linked from the game. */
export const metadata: Metadata = { title: "Shot", robots: { index: false } };

export default function ShotPage() {
  return <ShotLoader />;
}
