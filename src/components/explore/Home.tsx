import Image from "next/image";
import { useRef, type SyntheticEvent } from "react";

// Levi's About Me copy for the stadium tour.
export const profileIntro =
  "I am a Computer Science student at Stetson University with a strong passion for Artificial Intelligence, Software Engineering, and Data Engineering.";

const education = [
  ["Degree", "B.S. in Computer Science"],
  ["GPA", "3.67 / 4.0"],
  ["Minor", "Civic & Social Responsibility"],
  [
    "Academic focus",
    "Artificial Intelligence, Software Engineering & Data Engineering",
  ],
  ["Expected graduation", "May 2028"],
];

const sections = [
  {
    id: "internship-areas",
    title: "What I’m looking for",
    intro:
      "I’m graduating in May 2028 and actively seeking Summer 2027 internships in these fields.",
    items: [
      "Software Engineering",
      "AI/ML Engineering",
      "Data Engineering",
      "Backend & Full-Stack Engineering",
      "Cloud & Infrastructure Engineering",
      "AI Research & Applied AI",
      "Quantitative Development",
    ],
  },
  {
    title: "Honors & leadership",
    items: [
      "Honors Program",
      "Bonner Scholar",
      "First-Generation College Student",
      "ColorStack Vice President",
      "CodePath Student Leadership",
    ],
  },
  {
    title: "Coursework",
    items: [
      "Data Structures and Algorithms",
      "Algorithm Analysis",
      "Software Development",
      "Computer Organization",
      "Discrete Mathematics",
      "Investments",
    ],
  },
  {
    title: "Technical interests",
    items: [
      "Artificial Intelligence & Machine Learning",
      "Software Engineering",
      "Data Engineering",
      "Intelligent Agents & LLM Applications",
      "Distributed Systems",
      "Cloud Computing & Infrastructure",
      "Enterprise Automation",
      "Financial Technology",
      "Quantitative Finance",
    ],
  },
  {
    title: "Personal interests",
    items: [
      "Running",
      "Fitness & Strength Training",
      "Entrepreneurship",
      "Philosophy",
      "Community Development",
      "Learning Languages",
      "Technology for Social Impact",
    ],
  },
];

function revealSection({ currentTarget }: SyntheticEvent<HTMLDetailsElement>) {
  if (currentTarget.open) currentTarget.scrollIntoView({ block: "nearest" });
}

export function PlayerProfile() {
  const internships = useRef<HTMLDetailsElement>(null);
  function showInternships() {
    const section = internships.current;
    if (!section) return;
    section.open = true;
    section.scrollIntoView({ block: "start" });
    section.querySelector("summary")?.focus({ preventScroll: true });
  }

  return (
    <section className="playerBio" aria-label="Levi Cheptoyek’s profile">
      <div className="profile27">
        <Image
          alt="Levi Cheptoyek"
          src="/capture/levi-portrait.png"
          width={64}
          height={80}
        />
        <div>
          <strong>Levi Cheptoyek</strong>
          <div>Stetson University · May 2028</div>
          <button
            type="button"
            aria-controls="internship-areas"
            onClick={showInternships}
          >
            Seeking Summer 2027 internships <span aria-hidden="true">↓</span>
          </button>
        </div>
      </div>
      <p>
        {profileIntro} I enjoy building intelligent, scalable systems that solve
        real-world challenges and improve how people and organizations operate.
      </p>
      <p>
        My experience spans AI-powered applications, enterprise automation,
        backend development, and data-driven solutions, with hands-on experience
        in both corporate and nonprofit environments.
      </p>
      <p>
        Originally from Uganda, I am driven by the potential of technology to
        bridge gaps, create opportunities, and empower underserved communities.
        My goal is to continuously grow as an engineer, push the boundaries of
        innovation, and leverage technology to make a meaningful and lasting
        impact on society.
      </p>
      <details onToggle={revealSection}>
        <summary>Education</summary>
        <p>
          <strong>Stetson University</strong>
          <br />
          College of Arts and Sciences
        </p>
        <dl>
          {education.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </details>
      {sections.map(({ id, title, intro, items }) => (
        <details
          key={title}
          id={id}
          ref={id === "internship-areas" ? internships : undefined}
          onToggle={revealSection}
        >
          <summary>{title}</summary>
          {intro && <p>{intro}</p>}
          <ul>
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
}
