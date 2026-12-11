/**
 * Scroll triggers: the small subset of GSAP ScrollTrigger this site used (start/end progress,
 * active toggles, refresh on layout change), without GSAP, to keep it out of the initial bundle.
 *
 * Positions are written like ScrollTrigger's: "<element edge> <viewport edge>", where an edge is
 * top, center, bottom or a percentage. A trigger's start is the scroll position where the element
 * edge meets the viewport edge; progress runs 0 to 1 from start to end, clamped. Nothing pins.
 */

export interface TriggerState {
  progress: number;
  isActive: boolean;
}

export interface TriggerSpec {
  trigger: Element;
  start: string;
  end: string;
  onUpdate?: (self: TriggerState) => void;
  onToggle?: (self: TriggerState) => void;
  onRefresh?: (self: TriggerState) => void;
}

interface Trigger extends TriggerState {
  spec: TriggerSpec;
  startY: number;
  endY: number;
}

const triggers: Trigger[] = [];
const refreshListeners = new Set<() => void>();
let installed = false;
let lastY = Number.NaN;

function edge(token: string, size: number): number {
  if (token === "top") return 0;
  if (token === "center") return size / 2;
  if (token === "bottom") return size;
  if (token.endsWith("%")) return (Number.parseFloat(token) / 100) * size;
  return Number.parseFloat(token) || 0;
}

/** Scroll position at which `position` ("top bottom", "top 35%", ...) is met for `el`. */
export function scrollPositionFor(position: string, elTop: number, elHeight: number, viewportHeight: number): number {
  const [a = "top", b = "bottom"] = position.trim().split(/\s+/);
  return elTop + edge(a, elHeight) - edge(b, viewportHeight);
}

/** Progress and active state at scroll `y` for a trigger spanning [startY, endY]. */
export function triggerStateAt(y: number, startY: number, endY: number): TriggerState {
  const span = endY - startY;
  const progress = span <= 0 ? (y >= endY ? 1 : 0) : Math.min(1, Math.max(0, (y - startY) / span));
  return { progress, isActive: y >= startY && y <= endY };
}

function measure(t: Trigger): void {
  const rect = t.spec.trigger.getBoundingClientRect();
  const top = rect.top + window.scrollY;
  t.startY = scrollPositionFor(t.spec.start, top, rect.height, window.innerHeight);
  t.endY = scrollPositionFor(t.spec.end, top, rect.height, window.innerHeight);
}

function apply(t: Trigger, y: number, refresh: boolean): void {
  const next = triggerStateAt(y, t.startY, t.endY);
  const toggled = next.isActive !== t.isActive;
  const changed = next.progress !== t.progress;
  t.progress = next.progress;
  t.isActive = next.isActive;
  if (refresh) {
    t.spec.onRefresh?.(t);
    return;
  }
  if (toggled) t.spec.onToggle?.(t);
  if (changed || toggled) t.spec.onUpdate?.(t);
}

/** Re-reads the scroll position and fires updates. Lenis calls it on every smoothed scroll step. */
export function updateTriggers(): void {
  if (typeof window === "undefined") return;
  const y = window.scrollY;
  if (y === lastY) return;
  lastY = y;
  for (const t of triggers) apply(t, y, false);
}

/** Re-measures every trigger (layout changed), then fires onRefresh and the refresh listeners. */
export function refreshTriggers(): void {
  if (typeof window === "undefined") return;
  const y = window.scrollY;
  lastY = y;
  for (const t of triggers) measure(t);
  for (const t of triggers) apply(t, y, true);
  refreshListeners.forEach((fn) => fn());
}

let refreshQueued = 0;
function queueRefresh(): void {
  window.clearTimeout(refreshQueued);
  refreshQueued = window.setTimeout(refreshTriggers, 120);
}

function install(): void {
  if (installed) return;
  installed = true;
  window.addEventListener("scroll", updateTriggers, { passive: true });
  window.addEventListener("resize", queueRefresh);
  window.addEventListener("load", refreshTriggers);
  document.fonts?.ready.then(refreshTriggers).catch(() => {});
  // Layout changes that move sections (images, fonts, late content) re-measure, like ScrollTrigger's autoRefresh.
  let lastHeight = document.documentElement.scrollHeight;
  new ResizeObserver(() => {
    const h = document.documentElement.scrollHeight;
    if (h !== lastHeight) {
      lastHeight = h;
      queueRefresh();
    }
  }).observe(document.body);
}

/** Creates a trigger (measured at the next refresh). Returns a kill function. */
export function createTrigger(spec: TriggerSpec): () => void {
  install();
  const t: Trigger = { spec, startY: 0, endY: 0, progress: 0, isActive: false };
  triggers.push(t);
  return () => {
    const i = triggers.indexOf(t);
    if (i >= 0) triggers.splice(i, 1);
  };
}

export function addRefreshListener(fn: () => void): () => void {
  refreshListeners.add(fn);
  return () => refreshListeners.delete(fn);
}
