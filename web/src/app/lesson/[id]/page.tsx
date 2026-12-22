import type { Metadata } from "next";
import { Suspense } from "react";
import LessonStage from "@/components/LessonStage";

export const metadata: Metadata = { title: "Lesson · StudyPilot" };

// Lessons Sage writes live in the learner's browser, so the id is only known at request time.
export default function Page({ params }: PageProps<"/lesson/[id]">) {
  return (
    <Suspense fallback={<main className="min-h-screen" />}>
      <Lesson params={params} />
    </Suspense>
  );
}

async function Lesson({ params }: { params: PageProps<"/lesson/[id]">["params"] }) {
  const { id } = await params;
  return <LessonStage id={decodeURIComponent(id)} />;
}
