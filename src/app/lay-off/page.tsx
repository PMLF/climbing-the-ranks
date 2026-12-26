import type { Metadata } from "next";
import { Practice } from "@/components/Practice";

/** For practice and for judging how the players move: reached by its address only, and not linked from the game. */
export const metadata: Metadata = { title: "For somebody else", robots: { index: false } };

export default function LayOffPage() {
  return <Practice what="lay-off" />;
}
