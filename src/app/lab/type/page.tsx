import localFont from "next/font/local";
import { notFound } from "next/navigation";

const publicSans = localFont({
  src: [
    { path: "../../fonts/public-sans-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../fonts/public-sans-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../fonts/public-sans-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-public-sans",
  display: "swap",
});

const hankenGrotesk = localFont({
  src: [
    { path: "../../fonts/hanken-grotesk-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../fonts/hanken-grotesk-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../fonts/hanken-grotesk-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-hanken-grotesk",
  display: "swap",
});

const barlowCondensed = localFont({
  src: [
    { path: "../../fonts/barlow-condensed-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../../fonts/barlow-condensed-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-barlow-condensed",
  display: "swap",
});

type FontOption = {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  fontFamily: string;
  numeralFamily: string;
  notes: string;
};

const options: FontOption[] = [
  {
    id: "helvetica",
    tag: "Option A · Reference",
    title: "MoConsulting Stack (Helvetica)",
    subtitle: "Helvetica, Arial, sans-serif (system)",
    fontFamily: "Helvetica, Arial, sans-serif",
    numeralFamily: "Helvetica, Arial, sans-serif",
    notes:
      "Zero webfont bytes on macOS/iOS, but falls back to Arial on Windows and Roboto/Liberation Sans on Linux/Android.",
  },
  {
    id: "public-sans",
    tag: "Option B1 · Self-Hosted Neo-Grotesk",
    title: "Public Sans + Barlow Condensed",
    subtitle: "Public Sans (400/500/600) · Barlow Condensed (tabular numerals)",
    fontFamily: "var(--font-public-sans), Helvetica, Arial, sans-serif",
    numeralFamily: "var(--font-barlow-condensed), sans-serif",
    notes:
      "Neutral, straight-sided neo-grotesk modeled on News Gothic/Helvetica. Identical rendering on Mac, Windows, Linux and Android.",
  },
  {
    id: "hanken-grotesk",
    tag: "Option B2 · Self-Hosted Neo-Grotesk",
    title: "Hanken Grotesk + Barlow Condensed",
    subtitle: "Hanken Grotesk (400/500/600) · Barlow Condensed (tabular numerals)",
    fontFamily: "var(--font-hanken-grotesk), Helvetica, Arial, sans-serif",
    numeralFamily: "var(--font-barlow-condensed), sans-serif",
    notes:
      "Crisp editorial neo-grotesk with slightly open apertures for 14–16px body clarity and strong 500-weight display scale.",
  },
];

function SpecimenColumn({ opt }: { opt: FontOption }) {
  return (
    <article
      className="flex flex-col gap-6 rounded-2xl border border-black/10 bg-white p-5 sm:p-6"
      style={{ fontFamily: opt.fontFamily }}
    >
      {/* Header */}
      <div className="border-b border-black/10 pb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stetson">
          {opt.tag}
        </p>
        <h2 className="mt-1.5 text-xl font-medium text-black">{opt.title}</h2>
        <p className="mt-1 text-xs text-muted">{opt.subtitle}</p>
      </div>

      {/* 1. Scorebug */}
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
          1 · Broadcast Scorebug
        </p>
        <div className="inline-flex items-stretch overflow-hidden rounded-full border border-black/15 bg-white text-xs shadow-sm">
          <span className="flex items-center bg-stetson px-3 py-1.5 font-semibold tracking-[0.12em] text-white">
            HOME
          </span>
          <span
            className="tabular-nums-broadcast flex items-center bg-black px-3 py-1.5 text-sm font-semibold tracking-[0.04em] text-white"
            style={{ fontFamily: opt.numeralFamily }}
          >
            45+2
          </span>
          <span className="flex items-center px-3 py-1.5 font-medium text-black">
            FIRST HALF · GRIPPER
          </span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
          <span>Pre-match clock:</span>
          <span
            className="tabular-nums-broadcast rounded bg-surface px-2 py-0.5 font-semibold text-black"
            style={{ fontFamily: opt.numeralFamily }}
          >
            KO 4:40 PM
          </span>
          <span>Live:</span>
          <span
            className="tabular-nums-broadcast rounded bg-surface px-2 py-0.5 font-semibold text-black"
            style={{ fontFamily: opt.numeralFamily }}
          >
            12:00
          </span>
        </div>
      </div>

      {/* 2. Lineup Card */}
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
          2 · Lineup Card
        </p>
        <div className="rounded-2xl bg-stetson p-5 text-white">
          <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/75">
                Team News · Central Midfielder (No. 8)
              </p>
              <p className="mt-1.5 text-2xl font-medium leading-tight tracking-tight">
                Levi Cheptoyek
              </p>
              <p className="mt-1 text-sm text-white/80">
                Stetson University · B.S. CS &apos;28
              </p>
            </div>
            <span
              className="tabular-nums-broadcast inline-flex h-12 min-w-12 items-center justify-center rounded-xl bg-hatter px-3 text-3xl font-bold leading-none text-black"
              style={{ fontFamily: opt.numeralFamily }}
            >
              27
            </span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
            <div>
              <p
                className="tabular-nums-broadcast text-lg font-semibold leading-none text-white"
                style={{ fontFamily: opt.numeralFamily }}
              >
                30 to 12m
              </p>
              <p className="mt-1 text-white/75">Ticket resolution</p>
            </div>
            <div>
              <p
                className="tabular-nums-broadcast text-lg font-semibold leading-none text-white"
                style={{ fontFamily: opt.numeralFamily }}
              >
                111 ms
              </p>
              <p className="mt-1 text-white/75">p99 hybrid search</p>
            </div>
            <div>
              <p
                className="tabular-nums-broadcast text-lg font-semibold leading-none text-white"
                style={{ fontFamily: opt.numeralFamily }}
              >
                202
              </p>
              <p className="mt-1 text-white/75">CI tests (Mukwano)</p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Section Heading */}
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
          3 · Section Heading
        </p>
        <div className="rounded-xl bg-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stetson">
            First Half ·{" "}
            <span
              className="tabular-nums-broadcast"
              style={{ fontFamily: opt.numeralFamily }}
            >
              12&apos;
            </span>
          </p>
          <h3 className="mt-2 text-3xl font-medium leading-[1.15] text-black sm:text-4xl">
            Compliance without guesswork.
          </h3>
        </div>
      </div>

      {/* 4. Body Text */}
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
          4 · Body Text (16px / 24px)
        </p>
        <p className="text-base leading-6 text-muted">
          Compliance for student investment funds. Each institution sees only its
          own records, and when retrieved evidence is thin, it declines rather
          than guessing. Built with FastAPI, PostgreSQL row-level security, and
          hybrid RRF retrieval.
        </p>
        <p className="mt-3 border-t border-black/10 pt-3 text-xs leading-relaxed text-muted">
          {opt.notes}
        </p>
      </div>
    </article>
  );
}

export default function LabTypePage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <main
      className={`${publicSans.variable} ${hankenGrotesk.variable} ${barlowCondensed.variable} min-h-screen bg-surface px-4 py-10 sm:px-6 sm:py-14`}
    >
      <div className="mx-auto max-w-7xl">
        <header className="border-b border-black/15 pb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stetson">
            Phase 1 · Step 1 · Dev Type Comparison
          </p>
          <h1 className="mt-2 text-3xl font-medium leading-tight text-black sm:text-5xl">
            Typography Decision: Matchday 27
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-muted">
            Comparing MoConsulting&apos;s Helvetica stack (A) against two
            self-hostable neo-grotesks (B1: Public Sans, B2: Hanken Grotesk)
            paired with condensed tabular broadcast numerals (C: Barlow Condensed)
            for the scorebug, match minutes, and kit number.
          </p>
        </header>

        <section className="mt-8 grid gap-6 lg:grid-cols-3">
          {options.map((opt) => (
            <SpecimenColumn key={opt.id} opt={opt} />
          ))}
        </section>

        {/* Dedicated Condensed Tabular Figures Strip (C) */}
        <section className="mt-8 rounded-2xl border border-black/10 bg-white p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stetson">
            Option C · Broadcast Condensed Numerals Only
          </p>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-6">
            <div>
              <h2 className="text-2xl font-medium text-black">
                Barlow Condensed (500 / 600 / 700 · tabular-nums)
              </h2>
              <p className="mt-1 text-sm text-muted">
                Used strictly for scorebug clock, match minutes, and kit numbers so
                ticking digits stay aligned without horizontal jitter.
              </p>
            </div>
            <div
              className="tabular-nums-broadcast flex flex-wrap items-center gap-4 text-3xl font-semibold tracking-tight text-black sm:text-4xl"
              style={{ fontFamily: "var(--font-barlow-condensed), sans-serif" }}
            >
              <span className="rounded-lg bg-surface px-3 py-1">KO 4:40 PM</span>
              <span className="rounded-lg bg-surface px-3 py-1">12&apos;</span>
              <span className="rounded-lg bg-surface px-3 py-1">45+2</span>
              <span className="rounded-lg bg-stetson px-3 py-1 text-white">
                #27
              </span>
              <span className="rounded-lg bg-black px-3 py-1 text-white">FT</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
