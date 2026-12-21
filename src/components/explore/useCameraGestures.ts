import { useEffect, useEffectEvent, useRef } from "react";

type CameraChange = (
  wheelPx: number,
  yawRadians: number,
  pitchRadians: number,
) => void;

export function useCameraGestures(enabled: boolean, onChange: CameraChange) {
  const region = useRef<HTMLDivElement>(null);
  const change = useEffectEvent(onChange);

  useEffect(() => {
    const element = region.current;
    if (!element || !enabled) return;

    const pointers = new Map<number, PointerEvent>();
    let dragged = false;

    const wheel = (event: WheelEvent) => {
      const { deltaMode, deltaY } = event;
      if (event.ctrlKey || event.metaKey || !deltaY) return;
      const unit =
        deltaMode === 1 ? 16 : deltaMode === 2 ? element.clientHeight : 1;
      event.preventDefault();
      change(deltaY * unit, 0, 0);
    };

    function down(event: PointerEvent) {
      if (event.button !== 0 || !(event.target instanceof Element)) return;
      dragged = pointers.size > 0;
      pointers.set(event.pointerId, event);
      // Keep the original canvas as the tap target, even on a captured pointer.
      if (event.isTrusted) event.target.setPointerCapture(event.pointerId);
    }

    const move = (event: PointerEvent) => {
      const previous = pointers.get(event.pointerId);
      if (!previous) return;
      const dx = event.clientX - previous.clientX;
      const dy = event.clientY - previous.clientY;
      if (!dragged && Math.hypot(dx, dy) < 5) return;

      dragged = true;
      pointers.set(event.pointerId, event);
      if (pointers.size === 1) {
        const { clientWidth, clientHeight } = element;
        const scale =
          Math.PI / Math.max(360, Math.min(clientWidth, clientHeight));
        change(0, -dx * scale, dy * scale);
      } else if (pointers.size === 2) {
        const [a, b] = pointers.values();
        const other = a === event ? b : a;
        const span = (point: PointerEvent) =>
          Math.max(
            20,
            Math.hypot(
              point.clientX - other.clientX,
              point.clientY - other.clientY,
            ),
          );
        // A ratio keeps the same pinch sensitivity at different finger spacings.
        change(360 * Math.log(span(previous) / span(event)), 0, 0);
      }
    };

    function release(event: PointerEvent) {
      pointers.delete(event.pointerId);
    }

    function click(event: MouseEvent) {
      // Block the synthetic click after a swipe before R3F can pick a sign or ball.
      if (dragged && event.detail > 0) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    element.addEventListener("wheel", wheel, { ...options, passive: false });
    element.addEventListener("pointerdown", down, options);
    element.addEventListener("pointermove", move, options);
    element.addEventListener("pointerup", release, options);
    element.addEventListener("pointercancel", release, options);
    element.addEventListener("lostpointercapture", release, options);
    element.addEventListener("click", click, options);
    return () => {
      controller.abort();
      for (const [id, { target }] of pointers) {
        if (target instanceof Element && target.hasPointerCapture(id)) {
          target.releasePointerCapture(id);
        }
      }
    };
  }, [enabled]);

  return region;
}
