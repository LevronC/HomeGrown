import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type KeyboardEvent,
} from "react";
import styles from "./QuickPenalty.module.css";

type Aim = {
  x: number;
  y: number;
  pullX: number;
  pullY: number;
  outcome: "Goal!" | "Wide" | "Over the bar" | "Too short";
};

const clamp = (n: number, limit: number) =>
  Math.max(-limit, Math.min(limit, n));

// The same geometry drives the preview, the flight and the goal-line decision.
// Pulling one quarter of the pitch height sends the ball up to the crossbar.
function trajectory(pitch: HTMLDivElement, dx: number, dy: number): Aim {
  const width = pitch.clientWidth;
  const height = pitch.clientHeight;
  const goalWidth = Math.min(width * 0.62, height * 0.88);
  const x = clamp(-dx * 3, width / 2 - 12);
  const rise = clamp((dy * 4) / height, 1.12);
  const short = dy < 12;
  const y = short ? -0.18 * height : -0.34 * height - (rise * goalWidth) / 3;
  const outcome = short
    ? "Too short"
    : rise > 1
      ? "Over the bar"
      : Math.abs(x) + 8 > goalWidth / 2
        ? "Wide"
        : "Goal!";

  return {
    x,
    y,
    pullX: clamp(dx, width * 0.21),
    pullY: clamp(dy, height * 0.28),
    outcome,
  };
}

export function QuickPenalty() {
  const field = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const [aim, setAim] = useState<Aim | null>(null);
  const [shot, setShot] = useState<Aim | null>(null);
  const [goals, setGoals] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!shot) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const finish = window.setTimeout(
      () => {
        if (shot.outcome === "Goal!") {
          setGoals((count) => count + 1);
          window.dispatchEvent(new Event("match-cheer"));
        }
        setAttempts((count) => count + 1);
        setMessage(shot.outcome);
        setShot(null);
      },
      reduced ? 0 : 800,
    );
    return () => window.clearTimeout(finish);
  }, [shot]);

  function kick(target?: Aim | null) {
    if (shot || !field.current || start.current) return;
    setMessage("");
    setAim(null);
    window.dispatchEvent(new Event("strike"));
    setShot(
      target ?? {
        ...trajectory(field.current, 0, field.current.clientHeight * 0.12),
        pullY: 0,
      },
    );
  }

  function drag(event: PointerEvent<HTMLButtonElement>, release: boolean) {
    const from = start.current;
    if (!from || from.id !== event.pointerId || !field.current) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    const target =
      Math.hypot(dx, dy) < 4 ? null : trajectory(field.current, dx, dy);
    if (release) {
      start.current = null;
      kick(target);
    } else {
      setAim(target);
    }
  }

  function aimWithKeyboard(event: KeyboardEvent<HTMLButtonElement>) {
    if (!field.current || shot || start.current) return;
    if (event.key === "Escape") return setAim(null);
    if (
      !event.key.startsWith("Arrow") ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey
    )
      return;
    event.preventDefault();
    const dx =
      event.key === "ArrowLeft" ? 8 : event.key === "ArrowRight" ? -8 : 0;
    const dy = event.key === "ArrowUp" ? 8 : event.key === "ArrowDown" ? -8 : 0;
    setAim(
      trajectory(
        field.current,
        (aim?.pullX ?? 0) + dx,
        (aim?.pullY ?? field.current.clientHeight * 0.12) + dy,
      ),
    );
    setMessage("");
  }

  const target = shot ?? aim;
  const placement = target
    ? ({
        "--pull-x": target.pullX + "px",
        "--pull-y": target.pullY + "px",
        "--shot-x": target.x + "px",
        "--shot-y": target.y + "px",
      } as CSSProperties)
    : undefined;

  return (
    <section className={styles.card} aria-label="Football penalty challenge">
      <div className={styles.row}>
        <div>
          <strong className={styles.title}>Take a penalty</strong>
          <div className={styles.hint}>
            Drag the ball back, aim and release.
          </div>
        </div>
        <div className={styles.score} aria-live="polite">
          <span>Goals {goals}</span> / {attempts}
        </div>
      </div>
      <div ref={field} className={styles.pitch} style={placement}>
        <div className={styles.stand} aria-hidden="true" />
        <div className={styles.box} aria-hidden="true" />
        <div
          className={styles.net}
          data-goal={shot?.outcome === "Goal!"}
          aria-hidden="true"
        />
        {aim && <div className={styles.target} aria-hidden="true" />}
        <button
          type="button"
          className={styles.ball}
          data-flying={!!shot}
          aria-label="Football. Drag back and release, or aim with arrow keys and press Enter to shoot."
          aria-disabled={!!shot}
          onPointerDown={(event) => {
            if (shot || !event.isPrimary || event.button !== 0) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            start.current = {
              x: event.clientX,
              y: event.clientY,
              id: event.pointerId,
            };
            setMessage("");
          }}
          onPointerMove={(event) => drag(event, false)}
          onPointerUp={(event) => drag(event, true)}
          onLostPointerCapture={(event) => {
            if (start.current?.id === event.pointerId) {
              start.current = null;
              setAim(null);
            }
          }}
          onKeyDown={aimWithKeyboard}
          onBlur={() => {
            if (!start.current) setAim(null);
          }}
          onClick={(event) => {
            if (event.detail === 0) kick(aim);
          }}
        >
          <span aria-hidden="true" />
        </button>
      </div>
      <div className={styles.row}>
        <button
          type="button"
          className={styles.reset}
          disabled={!attempts || !!shot}
          onClick={() => {
            setGoals(0);
            setAttempts(0);
            setMessage("");
          }}
        >
          Reset score
        </button>
        <strong className={styles.result} role="status">
          {message}
        </strong>
        <button
          type="button"
          className={styles.kick}
          disabled={!!shot}
          onClick={() => kick()}
        >
          Kick for me
        </button>
      </div>
    </section>
  );
}
