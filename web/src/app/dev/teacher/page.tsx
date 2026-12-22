import { notFound } from "next/navigation";
import TeacherPreview from "./TeacherPreview";

// Dev tool: Sage in each of her states, side by side. /dev/teacher
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <TeacherPreview />;
}
