import { redirect } from "next/navigation";

// The old library page is now the school's corridor.
export default function Page() {
  redirect("/app");
}
