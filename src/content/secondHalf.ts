/**
 * Sections 4 to 8 copy (docs/CONTENT.md). Facts come from ~/Cheptoyek_Levi_Portfolio/src/content.ts
 * and Levi's notes; anything Levi has not supplied is a `confirm` note, rendered as a visible
 * [CONFIRM] placeholder (components/overlays/Confirm.tsx) and caught by `npm run check:content`.
 */

export interface Link {
  label: string;
  href: string;
}

/* ------------------------------------------------------------------ Section 4: Half-time */

export const HALF_TIME = {
  // src: Levi, stated 2026-12-11 (CONTENT.md Section 4). Family heritage included at Levi's call.
  paragraph:
    "I'm the seventh of fourteen children and the first in my family to go to college. Home is Cheminy, Kween District, in Uganda's Sebei region, which produces some of the world's best distance runners. My uncle, Joshua Cheptegei, is a two-time Olympic champion, at 5,000 m and 10,000 m. My family's legacy is on the track; mine is in software. I build the way they run: discipline, endurance, and getting a little better every lap.",
} as const;

/* --------------------------------------------------------- Section 5: Second half (career) */

export type SpellKind = "first-club" | "transfer" | "loan" | "first-team";

export interface Spell {
  id: string;
  kind: SpellKind;
  /** Transfer-window label on the graphic. */
  window: string;
  dates: string;
  club: string;
  role: string;
  /** Where the move is from and to (transfer graphic). */
  from?: string;
  to?: string;
  /** Impact only: no schedules or hours (CONTENT.md Section 5). */
  impact: string[];
}

// src: content.ts experienceSection (L234-288); framing Levi Section A. Chronological.
export const SPELLS: readonly Spell[] = [
  {
    id: "airtel",
    kind: "first-club",
    window: "Uganda · Summer 2024",
    dates: "May to Aug 2024",
    club: "Airtel Uganda",
    role: "Data Engineering Intern · Remote / Kampala",
    impact: [
      "Built automated SQL pipelines tracking 10 KPIs, cutting manual reporting by 10 hours a week.",
      "Built Python tools for embedded radio hardware, cutting device setup time by 60% across 50+ devices.",
    ],
  },
  {
    id: "stetson",
    kind: "transfer",
    window: "Transfer window · Sep 2024",
    dates: "Sep 2024",
    club: "Stetson University",
    role: "B.S. Computer Science, class of 2028",
    from: "Airtel Uganda",
    to: "Stetson University",
    impact: ["Joined Stetson University in DeLand, Florida, in September 2024."],
  },
  {
    id: "honors",
    kind: "first-team",
    window: "Stetson · Since Sep 2024",
    dates: "Sep 2024 to present",
    club: "Stetson Honors Scholarship Program",
    role: "Senior Digital Media & IT Manager",
    impact: [
      "Built and run the program's student portal for 100+ honors students.",
      "Trained a cohort of 20+ students in web development and deployment.",
    ],
  },
  {
    id: "salvation-army",
    kind: "loan",
    window: "Summer window · 2025",
    dates: "May to Aug 2025",
    club: "The Salvation Army",
    role: "IT Intern",
    from: "Stetson University",
    to: "The Salvation Army",
    impact: ["Supported authentication, access management, website maintenance and donation-tracking system reliability."],
  },
  {
    id: "adventhealth",
    kind: "loan",
    window: "Summer window · 2026",
    dates: "Jun to Aug 2026",
    club: "AdventHealth",
    role: "Software Engineering Intern · DeLand, FL",
    from: "Stetson University",
    to: "AdventHealth",
    impact: [
      "Built a RAG assistant inside ServiceNow that surfaces previously resolved tickets for 5 to 10 IT technicians across a 50+ hospital system; average resolution time went from 30 to 12 minutes.",
      "Built Python and React reporting tools that save staff about 10 hours a week; raised test coverage from 10% to 60%; added role-based access checks for HIPAA.",
    ],
  },
];

export const SPELL_KIND_LABEL: Record<SpellKind, string> = {
  "first-club": "First club",
  transfer: "Transfer",
  loan: "Loan",
  "first-team": "First team",
};

// src: content.ts clientWork (L374-390)
export const ALSO_PLAYED_FOR: readonly (Link & { note: string })[] = [
  { label: "Honors Nexus", note: "Student portal for the Stetson Honors Scholarship Program.", href: "https://www.honorsnexus.com/" },
  { label: "Global Mission Church of Christ", note: "Bilingual English and Italian Next.js site with next-intl and Resend email.", href: "https://www.globalmissionchurchofchrist.org/en" },
  { label: "MoConsulting", note: "Website for a legal nurse consulting practice.", href: "https://mo-consulting-legal-nurse-consultin-eight.vercel.app/" },
];

// src: content.ts credentials (L425-433); Algoverse wording from the resume (2026-12-09)
export const HONOURS: readonly string[] = [
  "Algoverse AI Research Program (2026): selected for a mentored AI research cohort of about 60 participants",
  "Roland George Investments Program: Quantitative Analyst, student-managed equity fund (~$1M AUM)",
  "IMC Trading Launchpad: Finalist 2025",
  "AT&T Technology Development Program: 2025",
  "AWS Certified Cloud Practitioner",
  "Harvard CS50",
];

// src: resume 2026-12-09; African Students Association from content.ts
export const ARMBAND: readonly string[] = [
  "President, AI Council and Honor Council (Stetson University)",
  "VP, ColorStack",
  "President of Communications, CodePath",
  "VP of International Affairs, African Students Association",
];

/** The captain's armband is worn on the left arm (BRIEF; Phase 4 prompt). */
export const ARMBAND_ARM = "left" as const;

/* --------------------------------------------------------------- Section 6: Home end */

export interface CommunitySpell {
  id: string;
  club: string;
  role: string;
  dates: string;
  /** Lead line about the organisation's community work (Levi, stated 2026-12-11). */
  lead?: string;
  impact: string[];
  link?: Link;
}

// src: content.ts L245-253, L271-277, L346-353
export const HOME_END: readonly CommunitySpell[] = [
  {
    id: "hhi",
    club: "Hispanic Health Initiatives",
    role: "Database & Web Design Intern",
    dates: "Sep 2025 to present",
    lead: "Technology, health outreach and community campaigns that help underserved families in Central Florida reach essential health services.",
    impact: [
      "Migrated 20+ years of legacy program records into a normalized PostgreSQL schema and shipped a bilingual Next.js replacement site.",
      "Salesforce admin; integrated Salesforce with existing systems via Omatic Cloud.",
    ],
    link: { label: "hhi2001.org", href: "https://hhi2001.org" },
  },
  {
    id: "raao",
    club: "Rising Against All Odds",
    role: "Systems & Data Assistant",
    dates: "Sep 2024 to Aug 2025",
    // Line replaced at Levi's request (stated 2026-12-11).
    impact: ["Beyond the data systems and clinical workflows, I joined community outreach and HIV prevention campaigns connecting underserved people with healthcare."],
  },
];

// src: Levi, stated 2026-12-11
export const HOME_END_COPY = {
  subline: "Giving back to the communities that became my second home.",
  bonner: "Bonner turned my technical skills into community work. It taught me to measure success by whose lives improve, not only by what gets built.",
} as const;

/* ---------------------------------------------------------- Section 7: Stoppage time */

export const SECOND_HALF_ADDED_MINUTES = 3;

// src: Levi, stated 2026-12-11
export const STOPPAGE_COPY = {
  intro: "3 minutes added. What I'm working on now:",
  items: [
    "Nonprofit tech: affordable tools and automation that keep small nonprofits running on small budgets.",
    "AI and automation: agents and LLM workflows that take manual work off people's desks.",
  ],
  closing: "The final whistle hasn't blown yet.",
} as const;

/* --------------------------------------------------------------- Section 8: Full time */

// src: content.ts L176-179, L201
export const CONTACT = {
  email: "kweritlevi@gmail.com",
  linkedin: { label: "LinkedIn", href: "https://linkedin.com/in/levi-cheptoyek" },
  github: { label: "GitHub", href: "https://github.com/LevronC" },
  resume: { label: "Resume (PDF)", href: "https://cheptoyek-levi-portfolio.vercel.app/resume.pdf" },
} as const;

export const FULL_TIME_LINE = "Full time. Looking for Summer 2027 software engineering internships.";
