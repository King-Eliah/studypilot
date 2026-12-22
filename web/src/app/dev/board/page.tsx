import { Suspense } from "react";
import { notFound } from "next/navigation";
import BoardPreview from "./BoardPreview";

// Dev tool: every scene of a lesson drawn at once, to check the layout engine. /dev/board?topic=water-cycle&level=teen
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense fallback={null}>
      <BoardPreview />
    </Suspense>
  );
}
