'use client';
import { useEffect, useRef } from 'react';
import { getScrollState, subscribeScroll } from '@/lib/scroll/scrollStore';
import { STAGES, stageAt } from '@/lib/descent/path';

export function DescentCaptions() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const update = () => {
      const globe = getScrollState().globe;
      const stage = stageAt(globe);
      // The caption scrim is position: fixed; it belongs to section 0 only, not to the sections after it.
      if (ref.current) ref.current.dataset.scrim = globe < 0.999 ? 'on' : 'off';
      ref.current?.querySelectorAll<HTMLElement>('[data-caption]').forEach((el) => {
        const shown = el.dataset.caption === stage.id;
        el.style.opacity = shown ? '1' : '0';
        el.setAttribute('aria-hidden', String(!shown));
      });
    };
    update();
    return subscribeScroll(update);
  }, []);
  return (
    <div ref={ref} className="descent-captions">
      <h1 id="pre-match-heading" className="sr-only">From Cheminy to the home ground.</h1>
      {STAGES.filter((s) => s.id !== 'arc').map((s) => {
        const sub = 'sub' in s ? s.sub : '';
        const pair = 'pair' in s && s.pair;
        return (
          <p
            key={s.id}
            data-caption={s.id}
            className={pair ? 'caption-pair' : sub ? 'caption-origin' : undefined}
            aria-hidden={s.id !== 'kween'}
            style={{ opacity: s.id === 'kween' ? 1 : 0 }}
          >
            <span className="line">{s.caption}</span>
            {sub ? <span className="sub">{sub}</span> : null}
          </p>
        );
      })}
    </div>
  );
}
