"use client";
import { clubs, drills } from "./lineup";
import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { QuickView } from "./QuickView";
import { PlayerProfile } from "./Home";
import { Icon } from "./QuickIcons";
import { jobs, searchPortfolio } from "./coach";
import { MOMENTS } from "@/content/firstHalf";
import {
  SPELLS,
  CONTACT,
  ARMBAND,
  HOME_END,
  HOME_END_COPY,
  HONOURS,
  FULL_TIME_LINE,
} from "@/content/secondHalf";
import { createStandSound } from "../chrome/MatchSettings";
import { SubstitutionReplay } from "../sections/SubstitutionReplay";
import { Career, careerIndex } from "./Career";
import { viewpoints } from "./viewpoints";
import "./explore.css";
const Ground = dynamic(() => import("./Ground"), { ssr: false });
const ids = [
  "about",
  "projects",
  "experience",
  "leadership",
  "skills",
  "contact",
];
const names = [
  "About me",
  "Projects",
  "Experience",
  "Leadership",
  "Skills",
  "Contact",
];
const skills = [...new Set(MOMENTS.flatMap((m) => m.stack))];
const lists = [
  [],
  MOMENTS.map((m) => m.id),
  SPELLS.map((s) => s.id),
  ARMBAND.map((_, i) => String(i)),
  skills,
  [],
];
const subscribe = (fn: () => void) => {
  window.addEventListener("hashchange", fn);
  return () => window.removeEventListener("hashchange", fn);
};
function links(includeEmail = true) {
  return (
    <div className="links">
      {includeEmail && <a href={"mailto:" + CONTACT.email}>Email ↗</a>}
      {[CONTACT.linkedin, CONTACT.github, CONTACT.resume].map((l) => (
        <a key={l.label} href={l.href} target="_blank" rel="noreferrer">
          {l.label} ↗
        </a>
      ))}
    </div>
  );
}
function Project({ i }: { i: number }) {
  const m = MOMENTS[i];
  return (
    <article>
      <strong>{m.kicker}</strong>
      <div className="links">
        {m.links.map((l) => (
          <a
            key={l.href}
            href={l.href}
            target="_blank"
            rel="noreferrer"
            aria-label={m.title + " source code"}
          >
            View code ↗
          </a>
        ))}
        {m.id === "mukwano" && (
          <button
            onClick={() => {
              const replay = document.querySelector<HTMLElement>(
                ".panel .replay-desk",
              );
              replay?.scrollIntoView({ block: "start" });
              replay?.focus({ preventScroll: true });
            }}
          >
            Try simulation ↓
          </button>
        )}
      </div>
      <p>{m.summary}</p>
      {m.results.map((r) => (
        <p className="result" key={r}>
          {r}
        </p>
      ))}
      <div className="chain">
        {m.move.map((n) => (
          <span key={n.id}>{n.label}</span>
        ))}
      </div>
      <details>
        <summary>How I built it</summary>
        <p>{m.what}</p>
        <p>{m.part}</p>
      </details>
      <p>{m.stack.join(" · ")}</p>
      {m.id === "mukwano" && <SubstitutionReplay />}
    </article>
  );
}
function Row({
  title,
  sub = "",
  on,
}: {
  title: string;
  sub?: string;
  on: () => void;
}) {
  return (
    <button className="playrow" onClick={on}>
      <span>
        {title}
        {sub && <small>{sub}</small>}
      </span>
      ↗
    </button>
  );
}
function Coach({ go }: { go: (route: string) => void }) {
  const [query, set] = useState("");
  const hits = searchPortfolio(query);
  return (
    <>
      <h2>The coach</h2>
      <p>Search Levi’s projects, skills and experience.</p>
      <input
        type="search"
        aria-label="Search portfolio"
        placeholder="Try Python, AWS or AdventHealth"
        value={query}
        onChange={(e) => set(e.target.value)}
      />
      {query.trim() ? (
        hits.map((item) =>
          item.stadium === "resume" ? (
            <a
              key="resume"
              className="playrow"
              href={CONTACT.resume.href}
              target="_blank"
              rel="noreferrer"
            >
              {item.summary} ↗
            </a>
          ) : (
            <Row
              key={item.quick}
              title={item.title}
              sub={item.summary}
              on={() => go(item.stadium)}
            />
          ),
        )
      ) : (
        <>
          <Row
            title="What has Levi built?"
            sub={MOMENTS.map((m) => m.title).join(" · ")}
            on={() => go("projects")}
          />
          <Row
            title="Where has he worked?"
            sub={jobs.map((s) => s.club).join(" · ")}
            on={() => go("experience")}
          />
          <Row
            title="Who does he lead?"
            sub={clubs.join(" · ")}
            on={() => go("leadership")}
          />
          <Row
            title="How can I reach him?"
            sub={CONTACT.email}
            on={() => go("contact")}
          />
        </>
      )}
      {!hits.length && (
        <p role="status">No matches. Try Python, AdventHealth or ColorStack.</p>
      )}
    </>
  );
}
export default function Explore() {
  const route = useSyncExternalStore(
    subscribe,
    () => location.hash.slice(1),
    () => "",
  );
  const [page, item = ""] = route.split("/");
  const zone = ids.indexOf(page);
  const [tour, guide] = useState(false),
    [hidden, hide] = useState(false),
    [preference, light] = useState<boolean | null>(null),
    [sound, mute] = useState(false),
    [shot, kick] = useState(0),
    [aim, choose] = useState(2.4),
    [graphics, setGraphics] = useState<"checking" | "ready" | "unavailable">(
      "checking",
    ),
    [reduced, reduce] = useState(false);
  const audio = useRef<ReturnType<typeof createStandSound> | null>(null);
  const fallback = graphics === "unavailable";
  const quick = page === "quick" || fallback;
  const night = preference ?? !quick;
  const intro = !route;
  // A fragment is a stadium route. Skip links must move focus without changing it.
  useEffect(() => {
    if (quick) return;
    const skip = document.querySelector("a.skip-link");
    const moveFocus = () => {
      const target =
        document.querySelector<HTMLElement>(
          ".panelBody input, .restore, .intro h1, .fieldNav",
        ) ?? document.querySelector<HTMLElement>(".panelBody");
      target?.focus({ preventScroll: true });
    };
    const skipHeader = (event: Event) => {
      event.preventDefault();
      moveFocus();
    };
    skip?.addEventListener("click", skipHeader);
    if (
      route &&
      !hidden &&
      (page === "coach" || document.activeElement === document.body)
    )
      moveFocus();
    return () => skip?.removeEventListener("click", skipHeader);
  }, [quick, route, page, hidden]);
  useEffect(() => subscribe(() => hide(false)), []);
  function go(s: string) {
    if (s === "shoot") {
      kick((n) => n + 1);
      if (page === "contact") return;
      s = "contact";
    }
    if (!ids.includes(s.split("/")[0])) guide(false);
    hide(false);
    location.hash = s;
  }
  function toggle() {
    if (audio.current) {
      audio.current.close();
      audio.current = null;
      mute(false);
      localStorage.setItem("ground-sound", "off");
      return;
    }
    const track = new Audio("/capture/hatters.mp3");
    audio.current = createStandSound(track, true);
    void audio.current.start();
    mute(true);
    localStorage.setItem("ground-sound", "on");
  }
  function theme(value: boolean) {
    light(value);
    localStorage.setItem("match-mode", value ? "night" : "day");
  }
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const setup = () => {
      reduce(media.matches);
      const supported = document.createElement("canvas").getContext("webgl2");
      setGraphics(supported ? "ready" : "unavailable");
      const mode = localStorage.getItem("match-mode");
      if (mode === "day" || mode === "night") light(mode === "night");
      else if (matchMedia("(prefers-color-scheme: dark)").matches) light(true);
    };
    const frame = requestAnimationFrame(setup);
    const whistle = () => audio.current?.cue();
    window.addEventListener("match-whistle", whistle);
    const strike = () => audio.current?.cue(true);
    window.addEventListener("strike", strike);
    const restore = (e: PointerEvent) => {
      if ((e.target as Element).closest("[aria-pressed], .programme")) return;
      if (!audio.current && localStorage.getItem("ground-sound") === "on")
        toggle();
    };
    document.addEventListener("pointerdown", restore, { once: true });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", restore);
      window.removeEventListener("match-whistle", whistle);
      window.removeEventListener("strike", strike);
      audio.current?.close();
      audio.current = null;
    };
  }, []);
  useEffect(() => {
    audio.current?.cue();
    if (zone === 3) {
      const sing = () => audio.current?.sing();
      window.addEventListener("home-arrival", sing);
      return () => window.removeEventListener("home-arrival", sing);
    }
  }, [zone]);
  useEffect(() => {
    document.documentElement.dataset.match = night ? "night" : "day";
  }, [night]);
  useEffect(() => {
    if (quick) return;
    const keys = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") {
        e.preventDefault();
        if (e.target instanceof HTMLInputElement) e.target.blur();
        return go("field");
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      const key = e.key.toLowerCase();
      if (key === "n") theme(!night);
      if (key === "k") go("shoot");
      if (key === "c") go("coach");
      if (key === "m") go(page === "menu" ? "field" : "menu");
      if (key === "q") go("quick");
      if (key === "0") go("field");
      if (/^[1-6]$/.test(key)) go(ids[Number(key) - 1]);
      if (key === "arrowleft" || key === "arrowright") {
        // The URL changes before a slow frame repaints the previous panel.
        const [currentPage, currentItem = ""] = location.hash
          .slice(1)
          .split("/");
        const currentZone = ids.indexOf(currentPage);
        const direction = key === "arrowleft" ? -1 : 1,
          list = lists[currentZone] || [];
        const shotIndex = viewpoints.findIndex(
          (view) => view.id === currentItem,
        );
        if (currentPage === "field" && shotIndex >= 0) {
          go(
            "field/" +
              viewpoints[
                (shotIndex + direction + viewpoints.length) % viewpoints.length
              ].id,
          );
        } else if (currentZone === 2)
          go(
            "experience/" +
              SPELLS[(careerIndex(currentItem) + direction + 5) % 5].id,
          );
        else if (list.length && currentItem)
          go(
            currentPage +
              "/" +
              list[
                (list.indexOf(currentItem) + direction + list.length) %
                  list.length
              ],
          );
        else go(ids[(Math.max(currentZone, 0) + direction + 6) % 6]);
      }
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  const i = lists[zone]?.indexOf(item) ?? -1;
  const start = () => {
    go("about");
    guide(true);
  };
  const prev = () => go(ids[(zone + 5) % 6]);
  const next = () => go(zone === 5 ? "field" : ids[zone + 1]);
  const title =
    i < 0
      ? names[zone]
      : zone === 1
        ? MOMENTS[i].title
        : zone === 2
          ? SPELLS[i].club
          : zone === 3
            ? "Captain’s armband"
            : item;
  if (quick)
    return (
      <QuickView
        go={go}
        stadiumAvailable={!fallback}
        initialSection={
          fallback && zone >= 0
            ? zone === 1 && i >= 0
              ? item
              : page
            : undefined
        }
        night={night}
        toggleTheme={() => theme(!night)}
        sound={sound}
        toggleSound={toggle}
      />
    );
  return (
    <main
      id="main-content"
      className={"explore " + (night ? "afterdark" : "sunlight")}
    >
      {graphics === "ready" && (
        <Ground
          zone={zone}
          intro={intro}
          field={page === "field"}
          night={night}
          go={go}
          shot={shot}
          aim={aim}
          selection={item}
          reduced={reduced}
        />
      )}
      <header>
        <button
          className="brand"
          aria-label="Matchday 27, explore the pitch"
          onClick={() => go("field")}
        >
          <b>27</b> MATCHDAY <span> / STETSON</span>
        </button>
        <nav>
          <a
            className="resumeLink"
            href={CONTACT.resume.href}
            target="_blank"
            rel="noreferrer"
            aria-label="Open résumé PDF"
          >
            Résumé ↗
          </a>
          <button className="contactLink" onClick={() => go("contact")}>
            Contact
          </button>
          <button className="quickLink" onClick={() => go("quick")}>
            Quick view
          </button>
          <button
            className="coachLink"
            onClick={() => go("coach")}
            aria-label="The coach"
          >
            Coach
          </button>
          <button
            onClick={() => theme(!night)}
            className="themeToggle"
            aria-label="Toggle day and night"
            title={night ? "Switch to day" : "Switch to night"}
          >
            <Icon name={night ? "sun" : "moon"} />
          </button>
          <button
            className="soundToggle"
            aria-pressed={sound}
            aria-label="Crowd sound"
            title={sound ? "Mute crowd" : "Play crowd sound"}
            onClick={toggle}
          >
            <Icon name={sound ? "sound" : "mute"} />
            <span>Sound {sound ? "on" : "off"}</span>
          </button>
          <button
            onClick={() => go(page === "menu" ? "field" : "menu")}
            className="menuToggle"
            aria-label="Menu"
          >
            <Icon name="menu" />
          </button>
        </nav>
      </header>
      {intro ? (
        <div className="intro">
          <div>
            <small>SPEC MARTIN STADIUM &nbsp; / &nbsp; DELAND, FL</small>
            <h1 tabIndex={-1}>
              <b>27</b>Levi
              <br />
              Cheptoyek
            </h1>
            <strong>Computer Science · Stetson University · May 2028</strong>
            <p>Seeking Summer 2027 software engineering internships.</p>
            <div className="actions">
              <button className="primary" onClick={() => go("projects")}>
                See my work →
              </button>
              <button onClick={start}>Guided tour</button>
              <button onClick={() => go("field")}>Explore pitch</button>
            </div>
          </div>
          <aside>
            <h3>Featured projects</h3>
            {MOMENTS.map((m) => (
              <Row
                key={m.id}
                title={m.title}
                sub={m.kicker}
                on={() => go("projects/" + m.id)}
              />
            ))}
          </aside>
        </div>
      ) : page === "field" && viewpoints.some((view) => view.id === item) ? (
        <div
          className="fieldNav outsideViews"
          tabIndex={-1}
          role="group"
          aria-label="DeLand viewpoints"
        >
          <button
            className="returnPitch"
            aria-label="Back to pitch"
            onClick={() => go("field")}
          >
            Back to pitch
          </button>
          {viewpoints.map((view) => (
            <button
              key={view.id}
              aria-pressed={view.id === item}
              onClick={() => go("field/" + view.id)}
            >
              {view.label}
            </button>
          ))}
        </div>
      ) : page === "field" ? (
        <div className="fieldNav" tabIndex={-1}>
          <button onClick={() => go("field/deland")}>DeLand view</button>
          <button onClick={start}>Guided tour →</button>
          {names.map((n, i) => (
            <button key={n} onClick={() => go(ids[i])}>
              {i + 1} · {n}
            </button>
          ))}
          <button onClick={() => go("scores")}>Highlights</button>
        </div>
      ) : (
        <>
          {hidden ? (
            <button
              type="button"
              className="restore"
              onClick={() => hide(false)}
            >
              Show panel ↑
            </button>
          ) : (
            <aside className="panel" key={zone === 0 ? page : route}>
              <h3>
                {zone >= 0
                  ? (tour ? "Tour · " : "") +
                    (zone + 1) +
                    " / 6 · " +
                    names[zone]
                  : "Matchday 27"}
                <button onClick={() => hide(true)}>Show field</button>
                <button onClick={() => go("field")} aria-label="Close">
                  ✕
                </button>
              </h3>
              <div data-lenis-prevent className="panelBody" tabIndex={-1}>
                {i >= 0 && zone !== 2 && (
                  <button className="back" onClick={() => go(page)}>
                    ← All {names[zone]}
                  </button>
                )}
                {zone >= 0 && zone !== 2 && (
                  <h2
                    className={zone === 0 ? "max-[760px]:sr-only" : undefined}
                  >
                    {title}
                  </h2>
                )}
                {zone === 0 && (
                  <>
                    <div className="links playerViews">
                      {[
                        ["Front", ""],
                        ["Close-up", "close"],
                        ["Side", "side"],
                        ["Back", "back"],
                        ["Full player", "field"],
                      ].map(([label, view]) => (
                        <button
                          key={label}
                          aria-pressed={item === view}
                          onClick={() => go(view ? "about/" + view : "about")}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <PlayerProfile />
                    <button className="back" onClick={() => go("trophy")}>
                      Trophy cabinet ↗
                    </button>
                  </>
                )}
                {zone === 1 &&
                  (i < 0 ? (
                    MOMENTS.map((m) => (
                      <Row
                        key={m.id}
                        title={m.title}
                        sub={m.kicker}
                        on={() => go("projects/" + m.id)}
                      />
                    ))
                  ) : (
                    <Project i={i} />
                  ))}
                {zone === 2 && <Career index={careerIndex(item)} go={go} />}
                {zone === 3 && (
                  <>
                    <div
                      className="captains"
                      role="group"
                      aria-label="Team sheet"
                    >
                      {clubs.map((v, j) => (
                        <button
                          className="playrow"
                          key={v}
                          aria-label={ARMBAND[j]}
                          aria-pressed={j === Math.max(i, 0)}
                          onClick={() => go("leadership/" + j)}
                        >
                          <b aria-hidden="true">0{j + 1}</b>
                          <span>{v}</span>
                        </button>
                      ))}
                    </div>
                    <p aria-live="polite">{ARMBAND[Math.max(i, 0)]}</p>
                    <h4>My Bonner community</h4>
                    <p>{HOME_END_COPY.bonner}</p>
                    {HOME_END.map((c) => (
                      <details key={c.id}>
                        <summary>{c.club}</summary>
                        <p>{c.role}</p>
                        {c.impact.map((l) => (
                          <p key={l}>{l}</p>
                        ))}
                      </details>
                    ))}
                  </>
                )}
                {zone === 4 && (
                  <>
                    {i >= 0 && (
                      <>
                        <h4>Where I used {item}</h4>
                        {MOMENTS.filter((m) => m.stack.includes(item)).map(
                          (m) => (
                            <Row
                              key={m.id}
                              title={m.title}
                              sub={m.summary}
                              on={() => go("projects/" + m.id)}
                            />
                          ),
                        )}
                      </>
                    )}
                    <p>
                      AWS Certified Cloud Practitioner · Algoverse AI Research
                      Program, 2026
                    </p>
                    {drills.map((group, j) => (
                      <div key={j}>
                        <h4>
                          {
                            [
                              "Languages",
                              "Services",
                              "Data",
                              "Interface & testing",
                            ][j]
                          }
                        </h4>
                        <div className="links">
                          {group.map((s) => (
                            <button
                              key={s}
                              aria-pressed={item === s}
                              onClick={() => go("skills/" + s)}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </>
                )}
                {zone === 5 && (
                  <>
                    <p>{FULL_TIME_LINE}</p>
                    <a
                      className="contactEmail"
                      href={"mailto:" + CONTACT.email}
                    >
                      {CONTACT.email} ↗
                    </a>
                    {links(false)}
                    <h4>Take a penalty</h4>
                    <div className="links">
                      {[-2.5, 0, 2.5].map((v, i) => (
                        <button
                          key={v}
                          onClick={() => {
                            choose(v);
                            go("shoot");
                          }}
                        >
                          {["Left", "Centre", "Right"][i]}
                        </button>
                      ))}
                    </div>
                    <p>Choose a direction to take a shot.</p>
                    <h4>The home end</h4>
                    <p>{HOME_END_COPY.subline}</p>
                    <button className="back" onClick={() => go("leadership")}>
                      My Stetson community →
                    </button>
                  </>
                )}
                {page === "coach" && <Coach go={go} />}
                {page === "scores" && (
                  <>
                    <h2>Highlights</h2>
                    {MOMENTS.map((m) => (
                      <Row
                        key={m.id}
                        title={m.title}
                        sub={m.results[0]}
                        on={() => go("projects/" + m.id)}
                      />
                    ))}
                    <Row title="Trophy cabinet" on={() => go("trophy")} />
                  </>
                )}
                {page === "trophy" && (
                  <>
                    <h2>Trophy cabinet</h2>
                    {HONOURS.map((h) => (
                      <p className="result" key={h}>
                        {h}
                      </p>
                    ))}
                  </>
                )}
                {zone < 0 && !["coach", "scores", "trophy"].includes(page) && (
                  <>
                    <button className="primary" onClick={start}>
                      Take the guided tour →
                    </button>
                    {names.map((n, i) => (
                      <Row
                        key={n}
                        title={i + 1 + " · " + n}
                        on={() => go(ids[i])}
                      />
                    ))}
                    <Row
                      title="Quick View · résumé and projects"
                      on={() => go("quick")}
                    />
                    <Row title="The coach" on={() => go("coach")} />
                    <Row title="Career highlights" on={() => go("scores")} />
                    <p>
                      Scroll or pinch over the pitch to zoom. Drag to orbit the
                      camera.
                    </p>
                    <p>
                      1–6 Sections · 0 Field · N Lighting · K Shoot · Q Quick
                      view · C Coach · M Menu
                    </p>
                    {links()}
                    <p>
                      <a
                        href="/scans/credits.html"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Stadium model and texture credits ↗
                      </a>
                    </p>
                  </>
                )}
              </div>
              {zone >= 0 && (
                <footer>
                  <button onClick={zone === 0 ? () => go("field") : prev}>
                    ← {zone === 0 ? "Pitch" : names[zone - 1]}
                  </button>
                  <button className="primary" onClick={next}>
                    {zone === 5 ? "Finish" : tour ? "Next" : names[zone + 1]} →
                  </button>
                </footer>
              )}
            </aside>
          )}
        </>
      )}
    </main>
  );
}
