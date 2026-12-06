import type { Metadata } from "next";
import { NewCareer } from "@/components/NewCareer";

export const metadata: Metadata = { title: "New career" };

export default function NewCareerPage() {
  return <NewCareer />;
}
