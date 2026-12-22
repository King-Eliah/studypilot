import type { Metadata } from "next";
import Corridor from "@/components/school/Corridor";

export const metadata: Metadata = { title: "Your classes · StudyPilot" };

export default function Page() {
  return <Corridor />;
}
