import { PlayerPortrait, type PortraitMode } from "@/components/splat/PlayerPortrait";
import { Eyebrow, Panel, Reveal, RevealItem } from "./primitives";

export interface StatMetric {
  /** Figure as shown. Before/after figures use "→" (matches content.ts); ranges use "to". */
  value: string;
  unit?: string;
  label: string;
}

// Source: ~/Cheptoyek_Levi_Portfolio/src/content.ts impactStrip (L212-229) and CONTENT.md section 1.
const HEADLINE_METRICS: readonly StatMetric[] = [
  { value: "30 → 12", unit: "min", label: "IT ticket resolution with the RAG assistant (AdventHealth)" },
  { value: "10% → 60%", label: "Test coverage raised on internal tools (AdventHealth)" },
  { value: "111 to 130", unit: "ms", label: "p99 hybrid search latency range, 50k chunks (Gripper)" },
  { value: "202", label: "Unit, integration and E2E tests in CI (Mukwano)" },
  // 409 collected; CI runs 407 on every push against real Postgres + pgvector and Redis
  // (refs/GRIPPER/.github/workflows/ci.yml), the 2 real-model tests on manual dispatch.
  { value: "409", unit: "tests", label: "Backend suite, integration on real Postgres, pgvector and Redis (Gripper)" },
];

interface LineupCardProps {
  portraitMode?: PortraitMode;
  portraitSrc?: string | null;
}

/** Section 1 broadcast lineup card. Wipes in left to right, then staggers its lines. */
export function LineupCard({ portraitMode = "photo", portraitSrc = null }: LineupCardProps) {
  return (
    <Reveal>
      <Panel className="p-5 sm:p-8">
        <div className="grid grid-cols-[96px_1fr] items-start gap-4 border-b border-black/10 pb-5 sm:grid-cols-[160px_1fr] sm:gap-6 sm:pb-6 md:grid-cols-[200px_1fr] md:items-center">
          <RevealItem index={0}>
            <PlayerPortrait mode={portraitMode} photoSrc={portraitSrc} />
          </RevealItem>

          <div className="min-w-0">
            <RevealItem index={1} className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Eyebrow>
                  01 · Team news
                  <span className="hidden sm:inline"> · Central midfielder</span>
                </Eyebrow>
                <h2
                  id="team-news-heading"
                  className="mt-2 text-2xl font-medium leading-tight tracking-tight text-black sm:text-5xl"
                >
                  Levi Cheptoyek
                </h2>
                <p className="mt-1 text-sm text-muted sm:hidden">Central midfielder</p>
              </div>
              <div
                aria-label="Squad number 27"
                role="img"
                className="font-broadcast tabular-nums-broadcast inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-xl bg-hatter px-2 text-3xl font-bold leading-none text-black sm:h-16 sm:min-w-16 sm:rounded-2xl sm:px-4 sm:text-5xl"
              >
                27
              </div>
            </RevealItem>

            <RevealItem index={2} className="mt-3 hidden sm:block">
              <StudyLines />
            </RevealItem>
          </div>

          <RevealItem index={2} className="col-span-2 sm:hidden">
            <StudyLines />
          </RevealItem>

          <RevealItem
            index={3}
            className="col-span-2 border-t border-black/10 pt-4 md:col-span-1 md:col-start-2"
          >
            <p className="text-base leading-relaxed text-black sm:text-lg">
              From Cheminy in Kween District to Stetson University in DeLand.
            </p>
          </RevealItem>
        </div>

        <RevealItem index={4}>
          <details><summary className="cursor-pointer py-3 text-sm font-medium">Engineering figures</summary><dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 sm:mt-6 sm:grid-cols-3 lg:grid-cols-5">
            {HEADLINE_METRICS.map((item, i) => (
              <div
                key={item.label}
                className={`flex flex-col-reverse justify-end border-t border-black/10 pt-3 ${
                  i === HEADLINE_METRICS.length - 1 ? "col-span-2 sm:col-span-1" : ""
                }`}
              >
                <dt className="mt-1.5 text-xs leading-snug text-muted">{item.label}</dt>
                <dd className="font-broadcast tabular-nums-broadcast whitespace-nowrap text-2xl font-semibold leading-none text-stetson sm:text-3xl">
                  {item.value}
                  {item.unit ? " " : null}
                  {item.unit ? (
                    <span className="text-base font-semibold text-stetson sm:text-lg">
                      {item.unit}
                    </span>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl></details>
        </RevealItem>
      </Panel>
    </Reveal>
  );
}

function StudyLines() {
  return (
    <>
      <p className="text-sm text-muted sm:text-lg">
        Stetson University · Computer Science · Class of 2028
      </p>
      <p className="mt-1 text-sm text-muted">Minors: Finance, Civic and Social Responsibility</p>
    </>
  );
}
