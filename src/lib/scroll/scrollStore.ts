/**
 * Scroll progress store shared by the DOM overlays and the 3D scene.
 *
 * ScrollTrigger writes here on every scroll update. The camera rig and other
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
  /** Id of the section crossing the viewport centre. */
  activeSectionId: string;
  /** Progress through the active section, 0..1 (drives the match clock). */
  phaseProgress: number;
}

type Listener = () => void;

const state: ScrollState = {
  globe: 0,
  enter: {},
  reveal: {},
  activeSectionId: "pre-match",
  phaseProgress: 0,
};

const listeners = new Set<Listener>();

export function getScrollState(): Readonly<ScrollState> {
  return state;
}

export function setScrollState(patch: Partial<Omit<ScrollState, "enter" | "reveal">>): void {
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
  kind: "enter" | "reveal",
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
  state.activeSectionId = next.activeSectionId ?? "pre-match";
  state.phaseProgress = next.phaseProgress ?? 0;
  emit();
}

export function subscribeScroll(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  for (const l of listeners) l();
}
