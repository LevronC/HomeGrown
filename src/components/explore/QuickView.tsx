import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { MOMENTS, type Moment } from "@/content/firstHalf";
import { ARMBAND, CONTACT, HOME_END, SPELLS } from "@/content/secondHalf";
import { drills } from "./lineup";
import { QuickPenalty } from "./QuickPenalty";
import { Icon, Kit } from "./QuickIcons";
import "./quick.css";

const sections = [
  "About",
  "Experience",
  "Projects",
  "Skills",
  "Leadership",
  "Contact",
];
const skillGroups = [
  "Languages",
  "APIs & services",
  "Data",
  "Frontend & testing",
];

// Short versions of the project results in firstHalf, keeping the evaluation context visible.
const evidence: Record<Moment["id"], string> = {
  gripper:
    "On 50,000 synthetic text chunks, p99 search latency ranged from 111 to 130 ms.",
  mukwano:
    "I fixed three race conditions in the ledger and built a suite of 202 tests.",
  floor:
    "With noisy sensor data, our model identified the right floor 68.3% of the time, up from 50.2%.",
};

// Each case study is condensed from the "what" and "part" fields of the same Moment.
const implementation: Record<Moment["id"], string> = {
  gripper:
    "I built the FastAPI service and React interface. PostgreSQL restricts each fund to its own records. The search combines keyword and vector matches and checks citations before returning an answer.",
  mukwano:
    "I built the React app and Fastify API. A database lock keeps simultaneous requests from spending the same balance twice. The demo uses simulated contributions.",
  floor:
    "I wrote the baseline, garage simulator and experiment pipeline. We varied sensor noise and GPS dropouts to test when our Hidden Markov Model lost track of a car’s floor.",
};

// From docs/CONTENT.md and the local résumé. Keep roles and dates shared with the stadium.
const highlights: Record<string, string> = {
  adventhealth:
    "I built a ServiceNow assistant that finds solutions in past tickets for a team of 5 to 10 technicians. I also raised test coverage on internal tools from 10% to 60%.",
  "salvation-army":
    "I helped staff manage sign-ins and access permissions, maintained the website and supported the donation tracking system.",
  honors:
    "I built and maintain a portal for 100+ honors students. I also trained 20+ students to build and deploy websites.",
  airtel:
    "My Python tools cut setup time by 60% across 50+ radio devices. I also automated SQL reporting for 10 performance indicators.",
};

const leadership = ARMBAND.map((entry) => {
  const [role, club] = entry.split(", ");
  return {
    role: role.replace(/^VP/, "Vice President"),
    club,
    dates: "",
    detail:
      role === "President"
        ? "I help shape Stetson’s policies on AI use and hear academic integrity cases involving AI."
        : "",
  };
});
const communityImpact: Record<string, string> = {
  hhi: "I moved 20+ years of records into PostgreSQL and built a bilingual Next.js site. Form submissions rose 30%.",
  raao: "I built Python and SQL dashboards, automated monthly reports and joined local HIV prevention campaigns.",
};
const community = HOME_END.map(({ id, role, club, dates, impact }) => ({
  role,
  club,
  dates,
  detail: communityImpact[id] ?? impact[0],
}));
const roster = [leadership[0], ...community, ...leadership.slice(1)];
const jobs = SPELLS.filter((job) => job.id !== "stetson").reverse();

// Keep the coach in Quick View. Only entering the stadium or trying a replay needs WebGL.
const directory = [
  ...MOMENTS.map((m) => ({
    title: m.title,
    summary: m.kicker + " " + m.stack.join(", "),
    target: m.id,
  })),
  ...jobs.map((job) => ({
    title: job.club,
    summary: job.role + ". " + (highlights[job.id] ?? job.impact[0]),
    target: job.id,
  })),
  ...roster.map((item, i) => ({
    title: item.club,
    summary: item.role + ". " + item.detail,
    target: "role-" + i,
  })),
  {
    title: "Stetson University",
    summary:
      "B.S. in Computer Science, May 2028. Finance and Civic and Social Responsibility.",
    target: "about",
  },
  {
    title: "Contact Levi",
    summary: CONTACT.email + " · Summer 2027 software engineering internships",
    target: "contact",
  },
];

function CoachSearch({ visit }: { visit: (target: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const terms = query.toLowerCase().trim().split(/\s+/);
  const matches = directory.filter((item) =>
    terms.every((term) =>
      (item.title + " " + item.summary).toLowerCase().includes(term),
    ),
  );
  return (
    <>
      <button
        className="q-btn"
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal();
          dialog.current?.querySelector("input")?.focus();
        }}
      >
        <Icon name="search" />
        Ask the coach
      </button>
      <dialog
        ref={dialog}
        aria-label="Ask the coach"
        className="q-coach"
        onClose={() => setQuery("")}
      >
        <div className="q-project-title">
          <h3>Ask the coach</h3>
          <button className="q-link" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
        <input
          type="search"
          aria-label="Search portfolio"
          placeholder="Search skills, projects or roles"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="q-matches">
          {matches.map((item) => (
            <button
              key={item.target}
              onClick={() => {
                dialog.current?.close();
                visit(item.target);
              }}
            >
              <strong>{item.title}</strong>
              <span>{item.summary}</span>
            </button>
          ))}
          {!matches.length && (
            <p role="status">
              No matches. Try Python, AdventHealth or ColorStack.
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}

type QuickProps = {
  go: (page: string) => void;
  stadiumAvailable: boolean;
  night: boolean;
  sound: boolean;
  toggleTheme: () => void;
  toggleSound: () => void;
};

function CopyEmail({ compact = false }: { compact?: boolean }) {
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 2800);
    return () => window.clearTimeout(timer);
  }, [message]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(CONTACT.email);
      setMessage("Email copied");
    } catch {
      setMessage(CONTACT.email);
    }
  }
  return (
    <div className="q-copy">
      <button
        className="q-btn"
        onClick={copy}
        aria-label="Copy email"
        title="Copy email"
      >
        <Icon name={message === "Email copied" ? "check" : "copy"} />
        {!compact && "Copy email"}
      </button>
      <span role="status">{message}</span>
    </div>
  );
}

function Actions({ visit }: { visit?: (target: string) => void }) {
  return (
    <div className="q-actions">
      <div className="q-email">
        <a className="q-btn q-primary" href={"mailto:" + CONTACT.email}>
          <Icon name="mail" />
          {CONTACT.email}
        </a>
        <CopyEmail compact={!!visit} />
      </div>
      <a
        className="q-btn"
        href={CONTACT.linkedin.href}
        target="_blank"
        rel="noreferrer"
      >
        <Icon name="linkedin" />
        LinkedIn
      </a>
      {!visit ? (
        <a
          className="q-btn"
          href={CONTACT.resume.href}
          download="Levi-Cheptoyek-Resume.pdf"
        >
          <Icon name="resume" />
          Download résumé
        </a>
      ) : (
        <>
          <a
            className="q-btn"
            href={CONTACT.github.href}
            target="_blank"
            rel="noreferrer"
          >
            <Icon name="github" />
            GitHub
          </a>
          <CoachSearch visit={visit} />
        </>
      )}
    </div>
  );
}

function Heading({ label, title = label }: { label: string; title?: string }) {
  return (
    <h2 id={"quick-" + label.toLowerCase()} tabIndex={-1}>
      <span aria-hidden="true" className="q-label">
        0{sections.indexOf(label) + 1}
      </span>
      {title}
    </h2>
  );
}

function jump(label: string) {
  const target = document.getElementById("quick-" + label.toLowerCase());
  target?.scrollIntoView({ block: "start" });
  target?.focus({ preventScroll: true });
}

export function QuickView({
  go,
  stadiumAvailable,
  night,
  sound,
  toggleTheme,
  toggleSound,
}: QuickProps) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState("About");
  const [filter, setFilter] = useState("");
  const projects = MOMENTS.filter((m) => !filter || m.stack.includes(filter));

  function visit(target: string) {
    setFilter("");
    // Reveal all project cards before focusing a result that may have been filtered out.
    requestAnimationFrame(() => jump(target));
  }

  useEffect(() => {
    // The site uses hashes as routes. Preserve #quick when the shared skip link is used.
    const skip = document.querySelector('a.skip-link[href="#main-content"]');
    const skipHeader = (event: Event) => {
      event.preventDefault();
      jump("overview");
    };
    skip?.addEventListener("click", skipHeader);
    const main = root.current!;
    const bar = main.querySelector("header")!;
    const headings = [...main.querySelectorAll<HTMLHeadingElement>("h2")];
    const update = () => {
      const max = Math.max(1, main.scrollHeight - main.clientHeight);
      const top = main.scrollTop;
      bar.style.setProperty(
        "--read",
        Math.max(0, Math.min(1, top / max)).toString(),
      );
      const threshold = top + bar.offsetHeight + 64;
      const section = headings.filter((el) => el.offsetTop <= threshold).length;
      setActive(
        top >= max - 1 ? "Contact" : sections[Math.max(0, section - 1)],
      );
    };
    const observer = new ResizeObserver(update);
    observer.observe(main);
    observer.observe(main.querySelector(".q-content")!);
    main.addEventListener("scroll", update, { passive: true });
    return () => {
      skip?.removeEventListener("click", skipHeader);
      observer.disconnect();
      main.removeEventListener("scroll", update);
    };
  }, []);

  return (
    <main
      className="programme"
      id="main-content"
      ref={root}
      data-night={night}
      data-lenis-prevent
    >
      <header className="q-header">
        <div className="q-wrap q-bar">
          <button
            className="q-badge"
            onClick={() => jump("overview")}
            aria-label="Matchday 27, back to top"
          >
            <b>27</b> Matchday
          </button>
          <nav aria-label="Quick view sections">
            {sections.map((label) => (
              <button
                key={label}
                aria-current={active === label ? "location" : undefined}
                onClick={() => jump(label)}
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="q-settings">
            <button
              className="q-btn"
              onClick={toggleSound}
              aria-label="Crowd sound"
              aria-pressed={sound}
              title={sound ? "Mute crowd" : "Play crowd sound"}
            >
              <Icon name={sound ? "sound" : "mute"} />
            </button>
            <button
              className="q-btn"
              onClick={toggleTheme}
              aria-label="Night mode"
              aria-pressed={night}
              title={night ? "Switch to day" : "Switch to night"}
            >
              <Icon name={night ? "sun" : "moon"} />
            </button>
            <a
              className="q-btn"
              href={CONTACT.resume.href}
              target="_blank"
              rel="noreferrer"
              aria-label="Open résumé PDF"
            >
              <Icon name="resume" />
              Résumé
            </a>
            {stadiumAvailable && (
              <button className="q-btn q-primary" onClick={() => go("field")}>
                <Icon name="stadium" />
                <span>
                  <span>Enter the </span>stadium
                </span>
              </button>
            )}
          </div>
          <div className="q-track" aria-hidden="true">
            <span>
              <Icon name="ball" />
            </span>
          </div>
        </div>
      </header>
      <div className="q-wrap q-content">
        <div id="quick-overview" className="q-hero" tabIndex={-1}>
          <div className="q-intro">
            <div className="q-label">
              Quick view <span>/</span> Software engineering
            </div>
            <h1>Levi Cheptoyek</h1>
            <p>
              I study computer science at Stetson University. At AdventHealth, I
              built a search assistant that cut average IT ticket resolution
              time from <strong>30 to 12 minutes.</strong>
            </p>
            <p className="q-availability">
              Seeking a software engineering internship for Summer 2027
            </p>
            <Actions visit={visit} />
          </div>
          <figure>
            <span aria-hidden="true">27</span>
            <Image
              className="quickPortrait"
              src="/capture/levi-portrait.png"
              alt="Levi Cheptoyek"
              width={960}
              height={1200}
              sizes="(max-width: 700px) 180px, (max-width: 1150px) 30vw, 350px"
              loading="eager"
              fetchPriority="high"
            />
          </figure>
        </div>
        <section id="quick-education">
          <Heading label="About" title="About & education" />
          <div className="q-split">
            <div className="q-bio">
              <p>I build search tools and financial software.</p>
              <p>
                In Stetson’s Roland George Investments Program, I work as a
                quantitative analyst on a student-managed equity fund. My
                project{" "}
                <button className="q-link" onClick={() => visit("gripper")}>
                  Gripper
                </button>{" "}
                helps student funds check investments against their own
                policies.
              </p>
            </div>
            <article className="q-paper q-school">
              <h3>Stetson University</h3>
              <p>B.S. in Computer Science · DeLand, FL</p>
              <p>
                <strong>Expected May 2028</strong> <span>·</span>{" "}
                <strong>GPA 3.67 / 4.0</strong>
              </p>
              <p>Minors · Finance · Civic and Social Responsibility</p>
            </article>
          </div>
        </section>
        <section>
          <Heading label="Experience" />
          {jobs.map((job) => (
            <article
              id={"quick-" + job.id}
              tabIndex={-1}
              key={job.id}
              className="q-job"
            >
              <div>
                <h3>{job.club}</h3>
                <p>{job.role}</p>
                <div className="q-dates">{job.dates}</div>
              </div>
              <p>{highlights[job.id] ?? job.impact[0]}</p>
            </article>
          ))}
        </section>
        <section>
          <Heading label="Projects" title="Selected projects" />
          {filter && (
            <div className="q-filter">
              <span role="status">
                {projects.length}{" "}
                {projects.length === 1 ? "project" : "projects"} using {filter}
              </span>
              <button
                className="q-link"
                onClick={() => {
                  setFilter("");
                  jump("projects");
                }}
              >
                Show all projects
              </button>
            </div>
          )}
          <div className="q-projects">
            {projects.map((m) => (
              <article
                tabIndex={-1}
                id={"quick-" + m.id}
                key={m.id}
                className="q-paper"
              >
                <div className="q-project-title">
                  <h3>{m.title}</h3>
                  {m.links.map((link) => (
                    <a
                      className="q-link"
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={m.title + " source code"}
                    >
                      <Icon name="github" /> Code <Icon name="arrow" />
                    </a>
                  ))}
                </div>
                <p>{m.kicker}</p>
                <p className="q-evidence">{evidence[m.id]}</p>
                <p className="q-stack">{m.stack.join(" · ")}</p>
                <details>
                  <summary>
                    {m.id === "floor"
                      ? "My role on the team"
                      : "How I built " + m.title}
                  </summary>
                  <p>{implementation[m.id]}</p>
                  {m.id === "mukwano" && (
                    <button
                      className="q-link"
                      onClick={() => go("projects/mukwano")}
                    >
                      Try the Mukwano simulation <Icon name="arrow" />
                    </button>
                  )}
                </details>
              </article>
            ))}
          </div>
        </section>
        <section>
          <Heading label="Skills" title="Technical skills" />
          <p>Select a skill to see the projects where I used it.</p>
          <div className="q-skills">
            {drills.map((group, i) => (
              <div key={skillGroups[i]}>
                <h3>{skillGroups[i]}</h3>
                {group.map((skill) => (
                  <button
                    className="q-btn"
                    key={skill}
                    aria-pressed={skill === filter}
                    onClick={() => {
                      setFilter(skill === filter ? "" : skill);
                      jump("projects");
                    }}
                  >
                    {skill}
                  </button>
                ))}
              </div>
            ))}
          </div>
          <p>
            AWS Certified Cloud Practitioner · Algoverse AI Research Program,
            2026
          </p>
        </section>
        <section>
          <Heading label="Leadership" title="Leadership & involvement" />
          <div className="quickRoster">
            {roster.map(({ role, club, dates, detail }, i) => (
              <article
                tabIndex={-1}
                id={"quick-role-" + i}
                className="q-paper"
                key={club}
              >
                <Kit number={["27", "8", "10", "6", "7", "11"][i]} />
                <div>
                  <h3>{role}</h3>
                  <p className="q-club">{club}</p>
                  {dates && <div className="q-dates">{dates}</div>}
                  {detail && <p>{detail}</p>}
                </div>
              </article>
            ))}
          </div>
        </section>
        <section className="q-contact">
          <Heading label="Contact" title="Let’s talk." />
          <p>
            I’m looking for a software engineering internship for Summer 2027.
          </p>
          <Actions />
          <QuickPenalty />
        </section>
        <footer>
          <span>Levi Cheptoyek · Matchday 27</span>
          <button className="q-link" onClick={() => jump("overview")}>
            Back to top <Icon name="up" />
          </button>
        </footer>
      </div>
    </main>
  );
}
