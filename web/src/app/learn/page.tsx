import type { Metadata } from "next";
import Library from "@/components/Library";

export const metadata: Metadata = { title: "Your lessons · StudyPilot" };

export default function LearnPage() {
  return <Library />;
}
