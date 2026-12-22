import { notFound } from "next/navigation";
import TeacherPreview from "./TeacherPreview";

// Dev tool: Sage as a ball and as each shape she can turn into. /dev/teacher
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <TeacherPreview />;
}
