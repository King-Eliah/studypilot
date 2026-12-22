import { Suspense } from "react";
import ClassBoard from "@/components/world/ClassBoard";

async function ClassFromParams({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ClassBoard id={id} />;
}

export default function Page({ params }: PageProps<"/class/[id]">) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-room" />}>
      <ClassFromParams params={params} />
    </Suspense>
  );
}
