import { PlayerPortrait, type PortraitMode } from "@/components/splat/PlayerPortrait";

export interface StatMetric {
  value: string;
  unit?: string;
  label: string;
}

const HEADLINE_METRICS: readonly StatMetric[] = [
  { value: "409", label: "Automated tests (Gripper)" },
  { value: "202", label: "CI tests (Mukwano)" },
  { value: "30 to 12", unit: "min", label: "Ticket resolution (AdventHealth)" },
  { value: "10% to 60%", label: "Test coverage raised (AdventHealth)" },
  { value: "111 to 130", unit: "ms", label: "p99 hybrid search, 50k chunks (Gripper)" },
];

interface LineupCardProps {
  portraitMode?: PortraitMode;
  portraitSrc?: string | null;
}

export function LineupCard({
  portraitMode = "photo",
  portraitSrc = null,
}: LineupCardProps) {
  return (
    <div className="rounded-2xl border border-black/10 bg-white p-6 shadow-[0_24px_80px_rgba(0,0,0,0.12)] sm:p-8">
      <div className="grid gap-6 border-b border-black/10 pb-6 md:grid-cols-[220px_1fr] md:items-center">
        <PlayerPortrait
          mode={portraitMode}
          photoSrc={portraitSrc}
          className="mx-auto max-w-[220px] md:mx-0"
        />

        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stetson sm:text-sm">
                01 · Team News · Central Midfielder
              </p>
              <h2 className="mt-2 text-3xl font-medium tracking-tight text-black sm:text-5xl">
                Levi Cheptoyek
              </h2>
              <p className="mt-2 text-base text-muted sm:text-lg">
                Stetson University · Computer Science · Class of 2028
              </p>
              <p className="mt-1 text-sm text-muted">
                Minors: Finance, Civic and Social Responsibility
              </p>
            </div>

            <div
              aria-label="Squad number 27"
              className="font-broadcast tabular-nums-broadcast inline-flex h-16 min-w-16 items-center justify-center rounded-2xl bg-hatter px-4 text-5xl font-bold leading-none text-black"
            >
              27
            </div>
          </div>

          <p className="mt-5 border-t border-black/10 pt-4 text-base leading-relaxed text-black sm:text-lg">
            Backend, AI retrieval and fintech systems.
          </p>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {HEADLINE_METRICS.map((item) => (
          <div key={item.label} className="border-t border-black/10 pt-3 sm:border-t-0 sm:pt-0">
            <dt className="font-broadcast tabular-nums-broadcast text-2xl font-semibold leading-none text-stetson sm:text-3xl">
              {item.value}
              {item.unit ? (
                <span className="ml-1 text-lg font-semibold text-stetson">
                  {item.unit}
                </span>
              ) : null}
            </dt>
            <dd className="mt-1.5 text-xs leading-snug text-muted">
              {item.label}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
