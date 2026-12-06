import type { Metadata } from "next";
import { SeasonEnd } from "@/components/SeasonEnd";

export const metadata: Metadata = { title: "Season summary" };

export default function SeasonPage() {
  return <SeasonEnd />;
}
