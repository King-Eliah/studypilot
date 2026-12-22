import type { Metadata } from "next";
import Home from "@/components/world/Home";

export const metadata: Metadata = { title: "Your board · StudyPilot" };

export default function Page() {
  return <Home />;
}
