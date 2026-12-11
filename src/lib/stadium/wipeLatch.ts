/**
 * Replay wipe latch (BRIEF 6.5: "a short wipe into and out of replays").
 *
 * Cuts into and out of a replay happen under a 280 ms DOM wipe. The scroll decides which shot
 * *should* be on screen (`passedWipeCount`); the latch holds the shot that *is* on screen and only
 * moves to the scroll's target while the wipe covers the whole frame. The camera rig, the
 * telestration and the broadcast graphics all read the latch, so they switch together and the
 * switch itself is never visible.
 *
 * When no wipe layer is mounted (still capture, preset previews, reduced motion) the latch is
 * inactive and everything follows the scroll directly.
 */

type Listener = () => void;

let active = false;
let latched: number | null = null;
const listeners = new Set<Listener>();

function emit() {
  for (const l of listeners) l();
}

/** Wipe shots shown on screen, or `target` when no wipe layer owns the latch. */
export function shownWipes(target: number): number {
  if (!active || latched === null) return target;
  return latched;
}

/** The wipe layer takes the latch, starting from what the scroll shows now (no wipe on load). */
export function activateLatch(initial: number): void {
  active = true;
  latched = initial;
  emit();
}

export function deactivateLatch(): void {
  active = false;
  latched = null;
  emit();
}

/** Called by the wipe layer at full coverage. */
export function commitLatch(value: number): void {
  if (latched === value) return;
  latched = value;
  emit();
}

export function isLatchActive(): boolean {
  return active;
}

export function subscribeLatch(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
