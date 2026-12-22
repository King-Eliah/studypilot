import { Suspense } from "react";
import ClassView from "@/components/school/ClassView";

async function ClassFromParams({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ClassView id={id} />;
}

export default function Page({ params }: PageProps<"/class/[id]">) {
  return (
    <Suspense fallback={<main className="school" />}>
      <ClassFromParams params={params} />
    </Suspense>
  );
}
