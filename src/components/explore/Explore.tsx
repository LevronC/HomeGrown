"use client";
import { clubs, drills } from "./lineup";
import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Roots } from "./Home";
import { MOMENTS } from "@/content/firstHalf";
import {
  SPELLS,
  HALF_TIME,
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
function links() {
  return (
    <div className="links">
      <a href={"mailto:" + CONTACT.email}>Email ↗</a>
      {[CONTACT.linkedin, CONTACT.github, CONTACT.resume].map((l) => (
        <a key={l.label} href={l.href}>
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
      <div className="links">
        {m.links.map((l) => (
          <a key={l.href} href={l.href}>
            {l.label} ↗
          </a>
        ))}
      </div>
      {i === 1 && <SubstitutionReplay />}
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
function Coach() {
  const [query, set] = useState("");
  const entries = [
    ...MOMENTS.map((m) => [
      m.title,
      m.summary + " " + m.stack.join(", "),
      "projects/" + m.id,
    ]),
    ...SPELLS.map((s) => [
      s.club,
      s.role + " · " + s.impact.join(" "),
      "experience/" + s.id,
    ]),
    ["Contact", FULL_TIME_LINE + " " + CONTACT.email, "contact"],
    ["About", HALF_TIME.paragraph, "about"],
    ["Leadership", ARMBAND.join(" · "), "leadership"],
  ];
  const prompts = [
    "What has Levi built?",
    "Where has he worked?",
    "Who does he lead?",
    "How can I reach him?",
  ];
  const answers = [
    MOMENTS.map((m) => m.title).join(", ") +
      " — open the playbook for benchmarks and code.",
    SPELLS.map((s) => s.club).join(" · "),
    ARMBAND.join(" · "),
    CONTACT.email + " · " + FULL_TIME_LINE,
  ];
  const category = [
    /project|built|build|playbook/,
    /experience|intern|work|career/,
    /lead|club|communit/,
    /contact|email|reach|hire/,
  ].findIndex((re) => re.test(query.toLowerCase()));
  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);
  const hits = entries
    .map((e) => ({
      e,
      score: terms.filter((t) => e.join(" ").toLowerCase().includes(t)).length,
    }))
    .filter((o) => !terms.length || o.score)
    .sort((a, b) => b.score - a.score);
  return (
    <>
      <h2>The coach</h2>
      <p>Search Levi’s projects, skills and experience.</p>
      <input
        aria-label="Search portfolio"
        placeholder="Try Python or AdventHealth"
        value={query}
        onChange={(e) => set(e.target.value)}
      />
      {category >= 0 ? (
        <Row
          title={prompts[category]}
          sub={answers[category]}
          on={() =>
            (location.hash = [
              "projects",
              "experience",
              "leadership",
              "contact",
            ][category])
          }
        />
      ) : (
        !query &&
        prompts.map((p) => <Row key={p} title={p} on={() => set(p)} />)
      )}
      {query &&
        hits
          .slice(0, 4)
          .map(({ e }) => (
            <Row
              key={e[0]}
              title={e[0]}
              sub={e[1]}
              on={() => (location.hash = e[2])}
            />
          ))}
      {category < 0 && !hits.length && (
        <p>No match. Try a company or technology.</p>
      )}
    </>
  );
}
function Quick({ go }: { go: (s: string) => void }) {
  const drag = useRef(0);
  const [filter, set] = useState(""),
    [minute, time] = useState(0),
    [goal, kick] = useState(false);
  const period = minute === 90 ? 2 : minute >= 45 ? 1 : 0;
  useEffect(() => {
    if (period) window.dispatchEvent(new Event("match-whistle"));
  }, [period]);
  return (
    <div
      className="programme"
      data-lenis-prevent
      onScroll={(e) => {
        const el = e.currentTarget;
        time(
          Math.round(
            (el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)) *
              90,
          ),
        );
      }}
    >
      <div className="clock">
        {minute}′ ·{" "}
        {minute === 90
          ? "Full time"
          : minute < 45
            ? "First half"
            : "Second half"}
        <progress max={90} value={minute} />
        {minute > 9 && minute < 84 && (
          <>
            <a href={"mailto:" + CONTACT.email}>Email</a>
            <button
              onClick={() => navigator.clipboard.writeText(CONTACT.email)}
            >
              Copy email
            </button>
          </>
        )}
        <button onClick={() => go("field")}>Back to field</button>
      </div>
      <section>
        <h1>Levi Cheptoyek</h1>
        <p>Stetson University · Computer Science · 2028</p>
        {links()}
        <p>{HALF_TIME.paragraph}</p>
        <h2>Skills</h2>
        <div className="links">
          {skills.map((s) => (
            <button
              aria-pressed={s === filter}
              key={s}
              onClick={() => set(s === filter ? "" : s)}
            >
              {s}
            </button>
          ))}
        </div>
        {filter && (
          <button className="clear" onClick={() => set("")}>
            Clear {filter} filter ×
          </button>
        )}
        <h2>Experience</h2>
        {SPELLS.slice()
          .reverse()
          .map((s, i) => (
            <details
              key={s.id}
              open={!i}
              className={
                filter && !s.impact.join(" ").includes(filter) ? "dim" : ""
              }
            >
              <summary>
                {s.club} · {s.dates}
              </summary>
              <strong>{s.role}</strong>
              {s.impact.map((r) => (
                <p key={r}>{r}</p>
              ))}
            </details>
          ))}
        <h2>Playbook</h2>
        {MOMENTS.map((m, i) =>
          !filter || m.stack.includes(filter) ? (
            <details key={m.id}>
              <summary>
                {m.title} · {m.kicker}
              </summary>
              <Project i={i} />
            </details>
          ) : null,
        )}
        <h2>Leadership</h2>
        {ARMBAND.map((a) => (
          <p key={a}>{a}</p>
        ))}
        {HOME_END.map((c) => (
          <p key={c.id}>
            {c.club} · {c.role}
          </p>
        ))}
        <h2>Full time</h2>
        <p>{FULL_TIME_LINE}</p>
        {links()}
        <button
          className="primary"
          onClick={() => {
            kick(!goal);
            window.dispatchEvent(new Event("match-cheer"));
          }}
        >
          {goal ? "Goal! Reset" : "Kick for me ⚽"}
        </button>
        <div className={"mini " + (goal ? "scored" : "")}>
          <button
            aria-label="Drag down and release to shoot"
            style={{ touchAction: "none" }}
            onPointerDown={(e) => {
              drag.current = e.clientY;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerUp={(e) => {
              if (e.clientY > drag.current + 16) {
                kick(true);
                window.dispatchEvent(new Event("match-cheer"));
              }
            }}
          >
            ⚽
          </button>
        </div>
      </section>
    </div>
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
    [night, light] = useState(true),
    [sound, mute] = useState(false),
    [shot, kick] = useState(0),
    [aim, choose] = useState(2.4),
    [fallback, fail] = useState(false),
    [reduced, reduce] = useState(false),
    [fact, award] = useState(0);
  const audio = useRef<ReturnType<typeof createStandSound> | null>(null);
  const quick = page === "quick" || (fallback && (!page || page === "field"));
  const intro = !route;
  function go(s: string) {
    if (s === "shoot") {
      kick((n) => n + 1);
      s = "contact";
    }
    if (s === "trophy") award(Math.floor(Math.random() * HONOURS.length));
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
    document.documentElement.dataset.match = value ? "night" : "day";
    localStorage.setItem("match-mode", value ? "night" : "day");
  }
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const setup = () => {
      reduce(media.matches);
      if (!document.createElement("canvas").getContext("webgl2")) fail(true);
      const mode = localStorage.getItem("match-mode");
      light(mode !== "day");
      document.documentElement.dataset.match = mode === "day" ? "day" : "night";
    };
    const frame = requestAnimationFrame(setup);
    const whistle = () => audio.current?.cue();
    window.addEventListener("match-whistle", whistle);
    const strike = () => audio.current?.cue(true);
    window.addEventListener("strike", strike);
    const restore = (e: PointerEvent) => {
      if ((e.target as Element).closest("[aria-pressed]")) return;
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
    const keys = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Escape") return go("field");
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
        const direction = key === "arrowleft" ? -1 : 1,
          list = lists[zone] || [];
        if (zone === 2)
          go(
            "experience/" + SPELLS[(careerIndex(item) + direction + 5) % 5].id,
          );
        else if (list.length && item)
          go(
            page +
              "/" +
              list[
                (list.indexOf(item) + direction + list.length) % list.length
              ],
          );
        else go(ids[(Math.max(zone, 0) + direction + 6) % 6]);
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
  return (
    <main
      id="main-content"
      className={"explore " + (night ? "afterdark" : "sunlight")}
    >
      {!quick && !fallback && (
        <Ground
          zone={zone}
          intro={intro}
          night={night}
          go={go}
          shot={shot}
          aim={aim}
          selection={item}
          reduced={reduced}
        />
      )}
      <header>
        <button className="brand" onClick={() => go("field")}>
          <b>27</b> MATCHDAY <span> / STETSON</span>
        </button>
        <nav>
          <a href={CONTACT.resume.href}>Resume ↗</a>
          <button onClick={() => go("contact")}>Contact</button>
          <button onClick={() => go(quick ? "field" : "quick")}>
            {quick ? "Stadium" : "One page"}
          </button>
          <button onClick={() => go("coach")} aria-label="The coach">
            Coach
          </button>
          <button
            onClick={() => theme(!night)}
            aria-label="Toggle day and night"
          >
            {night ? "☀" : "☾"}
          </button>
          <button aria-pressed={sound} onClick={toggle}>
            Sound {sound ? "on" : "off"}
          </button>
          <button
            onClick={() => go(page === "menu" ? "field" : "menu")}
            aria-label="Menu"
          >
            ☰
          </button>
        </nav>
      </header>
      {quick ? (
        <Quick go={go} />
      ) : intro ? (
        <div className="intro">
          <div>
            <small>SPEC MARTIN STADIUM &nbsp; / &nbsp; DELAND, FL</small>
            <h1>
              <b>27</b>Levi
              <br />
              Cheptoyek
            </h1>
            <strong>
              Computer Science · Stetson University · Class of 2028
            </strong>
            <p>
              From Kween, Uganda. Seeking Summer 2027 software engineering
              internships.
            </p>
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
      ) : page === "field" ? (
        <div className="fieldNav">
          <button
            onClick={() => go(item === "deland" ? "field" : "field/deland")}
          >
            {item === "deland" ? "Back to pitch" : "DeLand view"}
          </button>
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
            <button className="restore" onClick={() => hide(false)}>
              Show panel ↑
            </button>
          ) : (
            <aside className="panel" key={route}>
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
              <div data-lenis-prevent className="panelBody">
                {i >= 0 && zone !== 2 && (
                  <button className="back" onClick={() => go(page)}>
                    ← All {names[zone]}
                  </button>
                )}
                {zone >= 0 && zone !== 2 && <h2>{title}</h2>}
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
                    <Roots go={go} />
                    <button className="back" onClick={() => go("trophy")}>
                      Honours ↗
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
                    <a href={"mailto:" + CONTACT.email}>{CONTACT.email}</a>
                    {links()}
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
                    <p>Pick a corner or press K to shoot.</p>
                    <h4>From Kween to the home end</h4>
                    <p>{HOME_END_COPY.subline}</p>
                    <button className="back" onClick={() => go("leadership")}>
                      My Stetson community →
                    </button>
                  </>
                )}
                {page === "coach" && <Coach />}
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
                    <p>
                      {
                        [
                          "A penalty is taken from 11 metres.",
                          "A football goal is 7.32 metres wide.",
                          "The centre circle has a radius of 9.15 metres.",
                          "A team can start with eleven players.",
                          "A standard match has two 45-minute halves.",
                          "The crossbar stands 2.44 metres above the pitch.",
                        ][fact]
                      }
                    </p>
                    {HONOURS.map((h, j) => (
                      <p className={j === fact ? "result" : ""} key={h}>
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
                    <Row title="One page" on={() => go("quick")} />
                    <Row title="The coach" on={() => go("coach")} />
                    <Row title="Career highlights" on={() => go("scores")} />
                    <Link className="back" href="/?story=1">
                      Kween to DeLand · Scroll story →
                    </Link>
                    <p>
                      1–6 Sections · 0 Field · N Lighting · K Shoot · Q One page
                      · C Coach · M Menu
                    </p>
                    {links()}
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
