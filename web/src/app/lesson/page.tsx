import type { Metadata } from "next";
import LessonStage from "@/components/LessonStage";

export const metadata: Metadata = { title: "Lesson 1: How to actually study · StudyPilot" };

export default function LessonPage() {
  return <LessonStage />;
}
