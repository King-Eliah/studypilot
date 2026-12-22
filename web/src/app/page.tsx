import Link from "next/link";

export default function Home() {
  return (
    <main className="grid min-h-screen place-items-center">
      <Link href="/lesson" className="btn-chalk">Start the first lesson</Link>
    </main>
  );
}
