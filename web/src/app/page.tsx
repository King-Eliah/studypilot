import Link from "next/link";
import { HeroBoard, MethodsBoard } from "@/components/HeroBoard";

const REPO = "https://github.com/King-Eliah/studypilot/blob/main/docs/01-research.md";

const LEVEL_LINES = [
  { who: "Kid", ink: "var(--chalk-yellow)", line: "The sun warms the sea, and the water floats up as invisible steam." },
  { who: "Teen", ink: "var(--chalk-blue)", line: "The sun heats oceans and lakes, and water evaporates into vapour." },
  { who: "Adult", ink: "var(--chalk-pink)", line: "Solar energy evaporates surface water, and plants add more through transpiration." },
];

const STEPS = [
  { title: "Watch Sage teach", body: "Sage draws the idea on the board and talks you through it, in short chapters you can pause and replay." },
  { title: "Work it out with hints", body: "Stuck on a problem? Sage asks what you've tried and gives the smallest useful hint. You do the thinking." },
  { title: "Answer from memory", body: "Every lesson ends with questions you answer without looking. Pulling it out of memory is what makes it stick." },
  { title: "Review on schedule", body: "Sage brings each idea back just before you'd forget it, planned backward from your exam date." },
];

export default function Home() {
  return (
    <main className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[900px]" style={{ background: "radial-gradient(50% 60% at 25% 0%, rgba(244,214,106,.08), transparent 70%)" }} />

      <header className="relative z-10 mx-auto flex max-w-[1240px] items-center justify-between px-5 py-5">
        <span className="font-chalk text-2xl font-bold tracking-wide">StudyPilot</span>
        <nav className="flex items-center gap-2 text-[0.95rem]">
          <a href="#research" className="hidden rounded-full px-4 py-2 text-chalk-dim hover:text-chalk sm:inline">The research</a>
          <Link href="/learn" className="rounded-full bg-white/10 px-4 py-2 font-semibold hover:bg-white/15">Open StudyPilot</Link>
        </nav>
      </header>

      {/* hero: Sage writes the headline */}
      <section className="relative z-10 mx-auto max-w-[1240px] px-5">
        <h1 className="sr-only">Learn how to learn. StudyPilot is a teacher who draws, talks, and makes you think.</h1>
        <HeroBoard />
        <div className="mt-10 grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <p className="max-w-[54ch] text-lg text-chalk-dim">
            Sage is an AI teacher who explains things the way a good teacher does: out loud, at a chalkboard, at your level. Pick a
            topic, ask for anything, or hand over your lecture slides. Lesson one teaches how to study, from the research.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/learn" className="btn-chalk text-lg">
              <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden><path d="M4 2.5v13l11-6.5z" fill="currentColor" /></svg>
              Start learning
            </Link>
            <a href="#how" className="btn-ghost text-lg">How it works</a>
          </div>
        </div>
      </section>

      {/* the problem */}
      <section id="research" className="relative z-10 mx-auto mt-36 grid max-w-[1240px] gap-10 px-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center">
        <div>
          <h2 className="font-chalk text-[clamp(2.2rem,4.5vw,3.6rem)] font-bold leading-[1.05]">Most students study the hard way.</h2>
          <p className="mt-5 max-w-[48ch] text-lg text-chalk-dim">
            In 2013, five psychologists reviewed hundreds of studies on ten popular study methods. Only two earned their top
            rating: testing yourself, and spacing study out over days. The two most students rely on, rereading and
            highlighting, came last.
          </p>
          <p className="mt-4 max-w-[48ch] text-lg text-chalk-dim">
            Rereading feels like learning because the page looks familiar. A week later, most of it is gone.
          </p>
          <p className="mt-5 text-sm text-chalk-dim/80">Dunlosky, Rawson, Marsh, Nathan &amp; Willingham (2013), <i>Psychological Science in the Public Interest</i>.</p>
        </div>
        <MethodsBoard />
      </section>

      {/* the guardrail */}
      <section className="relative z-10 mx-auto mt-36 max-w-[1240px] px-5">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-start">
          <div>
            <h2 className="font-chalk text-[clamp(2.2rem,4.5vw,3.6rem)] font-bold leading-[1.05]">A tutor that won&apos;t do your homework.</h2>
            <p className="mt-5 max-w-[48ch] text-lg text-chalk-dim">
              In a 2025 study of about 1,000 high school maths students, those given a plain AI chatbot scored higher in
              practice, then 17% lower on the exam, because the chatbot did the thinking for them. A tutor version that gave
              hints instead of answers caused no such drop.
            </p>
            <p className="mt-4 max-w-[48ch] text-lg text-chalk-dim">So Sage is built like the tutor, not the chatbot.</p>
            <p className="mt-5 text-sm text-chalk-dim/80">Bastani et al. (2025), <i>PNAS</i> 122(26).</p>
          </div>
          <dl className="grid gap-px overflow-hidden rounded-2xl bg-white/10 text-lg">
            {[
              ["Plain AI chatbot", "+48% in practice", "−17% on the exam", "text-chalk-pink"],
              ["AI tutor that gives hints", "+127% in practice", "No drop on the exam", "text-chalk-yellow"],
            ].map(([who, practice, exam, tone]) => (
              <div key={who} className="grid grid-cols-[1.2fr_1fr_1fr] items-center gap-4 bg-room px-6 py-6">
                <dt className="font-semibold">{who}</dt>
                <dd className="text-chalk-dim">{practice}</dd>
                <dd className={`font-hand text-2xl ${tone}`}>{exam}</dd>
              </div>
            ))}
            <div className="bg-room-2 px-6 py-6">
              <p className="font-semibold">What Sage always does</p>
              <ul className="mt-3 grid gap-2 text-chalk-dim">
                <li>Asks what you&apos;ve tried before it helps</li>
                <li>Gives the smallest hint that gets you moving</li>
                <li>Has you explain the step in your own words</li>
                <li>Checks you remember it days later, not just today</li>
              </ul>
            </div>
          </dl>
        </div>
      </section>

      {/* any age, any topic, your slides */}
      <section id="anyone" className="relative z-10 mx-auto mt-36 grid max-w-[1240px] gap-12 px-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center">
        <div>
          <h2 className="font-chalk text-[clamp(2.2rem,4.5vw,3.6rem)] font-bold leading-[1.05]">The same idea, for a kid or a grown-up.</h2>
          <p className="mt-5 max-w-[48ch] text-lg text-chalk-dim">
            Tell Sage who&apos;s learning and the lesson changes: the words, the examples, how fast she talks and how much goes on
            the board. Every lesson on the shelf is written three times.
          </p>
          <p className="mt-4 max-w-[48ch] text-lg text-chalk-dim">
            Got slides from class? Drop in a PDF or PowerPoint. Sage reads every page, pins the important ones to the board and
            teaches them to you, then checks what you remember.
          </p>
          <Link href="/learn" className="btn-ghost mt-7 text-lg">Bring your slides</Link>
        </div>
        <figure className="board-frame">
          <div className="board-surface !aspect-auto px-[7%] py-[6%]">
            <p className="font-hand text-chalk-dim">Evaporation, three ways</p>
            <dl className="mt-4 grid gap-6">
              {LEVEL_LINES.map((l) => (
                <div key={l.who} className="grid gap-1 sm:grid-cols-[6.5rem_1fr] sm:gap-5">
                  <dt className="font-chalk text-2xl font-bold" style={{ color: l.ink }}>{l.who}</dt>
                  <dd className="font-hand text-[clamp(1.2rem,2vw,1.6rem)] leading-snug text-chalk">&ldquo;{l.line}&rdquo;</dd>
                </div>
              ))}
            </dl>
          </div>
        </figure>
      </section>

      {/* how a lesson works: a real sequence */}
      <section id="how" className="relative z-10 mx-auto mt-36 max-w-[1240px] px-5">
        <h2 className="font-chalk text-[clamp(2.2rem,4.5vw,3.6rem)] font-bold leading-[1.05]">How a lesson works</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative pt-14">
              <span className="font-chalk absolute left-0 top-0 text-5xl font-bold text-chalk-yellow/90">{i + 1}</span>
              <h3 className="text-xl font-bold">{s.title}</h3>
              <p className="mt-2 text-chalk-dim">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* close */}
      <section className="relative z-10 mx-auto mt-40 max-w-[1240px] px-5 pb-24">
        <div className="rounded-3xl bg-room-2 px-8 py-14 sm:px-14" style={{ boxShadow: "inset 0 0 0 1px rgba(238,235,225,.08)" }}>
          <h2 className="max-w-[18ch] font-chalk text-[clamp(2.2rem,4.5vw,3.6rem)] font-bold leading-[1.05]">Your first lesson takes four minutes.</h2>
          <p className="mt-4 max-w-[52ch] text-lg text-chalk-dim">Turn your sound on. Sage will ask your name, your subject and when your exam is, then teach you how to use the days you have.</p>
          <Link href="/lesson" className="btn-chalk mt-8 text-lg">
            <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden><path d="M4 2.5v13l11-6.5z" fill="currentColor" /></svg>
            Start the first lesson
          </Link>
        </div>
        <footer className="mt-12 flex flex-wrap justify-between gap-4 text-sm text-chalk-dim">
          <p>StudyPilot, built for Cosmo Hacks 2027.</p>
          <a href={REPO} className="underline decoration-white/30 underline-offset-4 hover:text-chalk">Every claim, with sources</a>
        </footer>
      </section>
    </main>
  );
}
