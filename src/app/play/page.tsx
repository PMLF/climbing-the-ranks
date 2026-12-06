import type { Metadata } from "next";
import { Play } from "@/components/Play";

export const metadata: Metadata = { title: "Play" };

export default function PlayPage() {
  return <Play />;
}
