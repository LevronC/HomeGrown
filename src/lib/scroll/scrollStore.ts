/**
 * Scroll progress store shared by the DOM overlays and the 3D scene.
 *
 * The scroll triggers (lib/scroll/triggers.ts) write here on every scroll update. The camera rig and other
 * `useFrame` consumers read values directly each frame, so scrolling never
 * re-renders the React tree. DOM components subscribe to a derived value
 * through `useScrollSelector`, which only re-renders when that value changes.
 */

export interface ScrollState {
  /** Section 0 globe-to-stadium move, 0..1 across the pre-match section. */
  globe: number;
  /**
   * Per-section camera entry progress, keyed by section id: 0 while the
   * section is below the fold, 1 once it has fully arrived (see registry `shot`).
   */
  enter: Record<string, number>;
  /** Per-section content reveal progress, keyed by section id. */
  reveal: Record<string, number>;
  /**
   * Progress through a section shot after its cut, keyed by shot id: live play (the ball's run)
   * and replays (the telestration draw).
   */
  play: Record<string, number>;
  /** Clock keyframes per section: [phaseProgress, value] pairs, measured from the page layout. */
  clockMarks: Record<string, readonly ClockMark[]>;
  /** Id of the section crossing the viewport centre. */
  activeSectionId: string;
  /** Progress through the active section, 0..1 (drives the match clock). */
  phaseProgress: number;
}

/** A match-clock keyframe: the clock reads `seconds` (or a stoppage minute, or HT) at this progress. */
export interface ClockMark {
  p: number;
  seconds?: number;
  /** Stoppage minute reached at this mark (`base`+n). */
  added?: number;
  /** Regulation minute the stoppage is added to: 45 or 90. Default 45. */
  base?: number;
  halfTime?: boolean;
}

type Listener = () => void;

const state: ScrollState = {
  globe: 0,
  enter: {},
  reveal: {},
  play: {},
  clockMarks: {},
  activeSectionId: "pre-match",
  phaseProgress: 0,
};

const listeners = new Set<Listener>();

export function getScrollState(): Readonly<ScrollState> {
  return state;
}

export function setScrollState(patch: Partial<Omit<ScrollState, "enter" | "reveal" | "play" | "clockMarks">>): void {
  let changed = false;
  for (const key of Object.keys(patch) as (keyof typeof patch)[]) {
    const next = patch[key];
    if (next !== undefined && state[key] !== next) {
      (state as unknown as Record<string, unknown>)[key] = next;
      changed = true;
    }
  }
  if (changed) emit();
}

export function setSectionProgress(
  kind: "enter" | "reveal" | "play",
  sectionId: string,
  value: number
): void {
  const clamped = Math.max(0, Math.min(1, value));
  if (state[kind][sectionId] === clamped) return;
  state[kind][sectionId] = clamped;
  emit();
}

/** Puts the store into a fixed state (still capture, preset preview, reduced motion). */
export function resetScrollState(next: Partial<ScrollState> = {}): void {
  state.globe = next.globe ?? 0;
  state.enter = { ...(next.enter ?? {}) };
  state.reveal = { ...(next.reveal ?? {}) };
  state.play = { ...(next.play ?? {}) };
  state.clockMarks = { ...(next.clockMarks ?? {}) };
  state.activeSectionId = next.activeSectionId ?? "pre-match";
  state.phaseProgress = next.phaseProgress ?? 0;
  emit();
}

export function setClockMarks(sectionId: string, marks: readonly ClockMark[]): void {
  const prev = state.clockMarks[sectionId];
  if (prev && prev.length === marks.length && prev.every((m, i) => JSON.stringify(m) === JSON.stringify(marks[i]))) return;
  state.clockMarks = { ...state.clockMarks, [sectionId]: marks };
  emit();
}

export function subscribeScroll(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  for (const l of listeners) l();
}
