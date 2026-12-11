import type { ClockMark } from "@/lib/scroll/scrollStore";
import type { MatchPhase } from "./registry";

export const KICKOFF_LABEL = "KO 4:40 PM";

export interface MatchClockInput {
  phase: MatchPhase;
  /** Normalized progress within the current phase [0, 1]. */
  phaseProgress: number;
  /** First-half stoppage minutes (shown once 45:00 is reached). Default: 2. */
  firstHalfStoppage?: number;
  /** Second-half stoppage minutes (shown in stoppage phase). Default: 3. */
  secondHalfStoppage?: number;
  /**
   * Keyframes measured from the page (first half: kickoff, 12', 31', 39', 45:00, 45+n, HT; second half:
   * 45:00 restart to 90:00; stoppage: 90:00 then 90+n).
   * When given, they replace the linear default for that phase.
   */
  marks?: readonly ClockMark[];
}

/**
 * Clock from page keyframes. Between two timed marks the clock runs linearly; from the last timed
 * mark it shows stoppage minutes (45+1, 45+2) as the added-time marks are passed, then HT.
 */
export function formatClockFromMarks(marks: readonly ClockMark[], progress: number): string {
  const p = clamp01(progress);
  let label = formatMMSS(marks[0]?.seconds ?? 0);
  for (let i = 0; i < marks.length; i++) {
    const m = marks[i];
    if (p < m.p) {
      const prev = marks[i - 1];
      if (prev?.seconds !== undefined && m.seconds !== undefined) {
        const f = (p - prev.p) / Math.max(1e-6, m.p - prev.p);
        label = formatMMSS(prev.seconds + f * (m.seconds - prev.seconds));
      }
      return label;
    }
    if (m.halfTime) label = "HT";
    else if (m.added !== undefined) label = `${m.base ?? 45}+${m.added}`;
    else if (m.seconds !== undefined) label = formatMMSS(m.seconds);
  }
  return label;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function formatMMSS(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Computes the broadcast match clock per BRIEF.md section 6.2:
 * - Pre-match (sections 0..2): kickoff time ("KO 4:40 PM")
 * - First half: 0:00 -> 45:00, then "45+1".."45+n" before half-time
 * - Half-time: "HT"
 * - Second half: restarts at 45:00 -> 90:00
 * - Stoppage time: "90+n"
 * - Full time: "FT"
 */
export function formatMatchClock({
  phase,
  phaseProgress,
  firstHalfStoppage = 2,
  secondHalfStoppage = 3,
  marks,
}: MatchClockInput): string {
  const p = clamp01(phaseProgress);
  // Page keyframes drive the running phases (first half, second half, stoppage). HT and FT are fixed.
  if (marks && marks.length > 0 && (phase === "first_half" || phase === "second_half" || phase === "stoppage")) {
    return formatClockFromMarks(marks, p);
  }

  switch (phase) {
    case "pre_match":
      return KICKOFF_LABEL;

    case "first_half": {
      const regularCutoff = 0.9;
      if (p < regularCutoff) {
        const seconds = Math.round((p / regularCutoff) * 45 * 60);
        return formatMMSS(Math.min(seconds, 45 * 60));
      }
      const stoppageProgress = (p - regularCutoff) / (1 - regularCutoff);
      const added = Math.max(
        1,
        Math.min(firstHalfStoppage, Math.ceil(stoppageProgress * firstHalfStoppage))
      );
      return `45+${added}`;
    }

    case "half_time":
      return "HT";

    case "second_half": {
      const seconds = 45 * 60 + Math.round(p * 45 * 60);
      return formatMMSS(Math.min(seconds, 90 * 60));
    }

    case "stoppage": {
      const added = Math.max(
        1,
        Math.min(secondHalfStoppage, Math.ceil(Math.max(p, 0.01) * secondHalfStoppage))
      );
      return `90+${added}`;
    }

    case "full_time":
      return "FT";
  }
}
