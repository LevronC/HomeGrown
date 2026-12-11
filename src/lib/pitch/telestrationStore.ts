/**
 * Nodes the telestration pen has reached, per move, as drawn in the scene this frame. The phone key
 * (BroadcastGraphics) reads it so each step's name appears exactly as its node's ring pops.
 */
type Listener = () => void;
const reached: Record<string, number> = {};
const listeners = new Set<Listener>();

export function setReached(moveId: string, count: number): void {
  if (reached[moveId] === count) return;
  reached[moveId] = count;
  for (const l of listeners) l();
}

export function getReached(moveId: string): number {
  return reached[moveId] ?? 0;
}

export function subscribeReached(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
