import { MOMENTS } from "@/content/firstHalf";
import { ARMBAND, CONTACT, HOME_END, SPELLS } from "@/content/secondHalf";

// From docs/CONTENT.md and the local résumé. Keep roles and dates shared with the stadium.
export const highlights: Record<string, string> = {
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
export const roster = [leadership[0], ...community, ...leadership.slice(1)];
export const jobs = SPELLS.filter((job) => job.id !== "stetson").reverse();

// One set of answers, with destinations for both versions of the portfolio.
type Entry = {
  title: string;
  summary: string;
  quick: string;
  stadium: string;
  keywords: string;
};
const directory: Entry[] = [
  ...MOMENTS.map((m) => ({
    title: m.title,
    summary: m.kicker + " " + m.stack.join(", "),
    quick: m.id,
    stadium: "projects/" + m.id,
    keywords: "projects built code software engineering " + m.summary,
  })),
  ...jobs.map((job) => ({
    title: job.club,
    summary: job.role + ". " + (highlights[job.id] ?? job.impact[0]),
    quick: job.id,
    stadium: "experience/" + job.id,
    keywords:
      "experience work worked " +
      job.dates +
      " " +
      job.impact.join(" ") +
      (job.id === "adventhealth" ? " AI RAG" : ""),
  })),
  {
    title: "Stetson University",
    summary: "B.S. in Computer Science · May 2028 · GPA 3.67 / 4.0",
    quick: "about",
    stadium: "about",
    keywords:
      "about education college graduation graduate graduating minor civic social responsibility",
  },
  {
    title: "Technical skills",
    summary:
      "AWS Certified Cloud Practitioner · Algoverse AI Research Program, 2026",
    quick: "skills",
    stadium: "skills",
    keywords:
      "skills certification credentials ML machine learning artificial intelligence",
  },
  ...roster.map((item, i) => ({
    title: item.club,
    summary: [item.role, item.detail].filter(Boolean).join(". "),
    quick: "role-" + i,
    stadium:
      i === 0
        ? "leadership/0"
        : i <= community.length
          ? "leadership"
          : "leadership/" + (i - community.length),
    keywords:
      "leadership lead involvement " +
      item.dates +
      (i > 0 && i <= community.length ? " Bonner community" : ""),
  })),
  {
    title: "Contact Levi",
    summary:
      CONTACT.email +
      " · Summer 2027 internships in software, AI/ML and data engineering",
    quick: "contact",
    stadium: "contact",
    keywords: "email hire reach availability linkedin github looking for",
  },
  {
    title: "Résumé (PDF)",
    summary: "Open Levi Cheptoyek’s résumé",
    quick: "resume",
    stadium: "resume",
    keywords: "cv download",
  },
];

const words = (value: string) =>
  value
    .normalize("NFD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .match(/[a-z0-9]+/g) ?? [];
const stopWords = new Set(
  "a an and are at can did do does for has he his how i in is levi me my of on the to what when where which who with".split(
    " ",
  ),
);

export function searchPortfolio(query: string) {
  const terms = words(query).filter((word) => !stopWords.has(word));
  if (!terms.length) return directory;
  return directory.filter(({ title, summary, keywords }) => {
    const tokens = words([title, summary, keywords].join(" "));
    // Match short acronyms as words, so “AI” won't find “Airtel” or “maintain”.
    return terms.every((term) =>
      tokens.some(
        (token) =>
          token === term ||
          (term.length >= 3 && token.startsWith(term)) ||
          (term === "sql" && token === "postgresql"),
      ),
    );
  });
}
