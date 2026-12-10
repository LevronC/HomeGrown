/**
 * 4-3-3 Team Sheet Model (BRIEF.md section 6.4 + CONTENT.md section 2)
 * Drawn from the team's own perspective:
 *   Own goal at +Z (+52.5 m), attacking toward -Z (-52.5 m).
 *   Right-sided players sit at +X (> 0), left-sided at -X (< 0).
 */

export type FormationLine = "gk" | "defence" | "midfield" | "attack";

export interface FormationSlot {
  id: "GK" | "RB" | "RCB" | "LCB" | "LB" | "DM" | "RCM" | "LCM" | "RW" | "ST" | "LW";
  line: FormationLine;
  shirtNumber: number;
  isLevi?: boolean;
  roleTitle: string;
  skillsLabel: string;
  /** Pitch coordinate in metres (+X = team right, +Z = toward own goal). */
  x: number;
  z: number;
}

export const STARTING_XI: readonly FormationSlot[] = [
  {
    id: "GK",
    line: "gk",
    shirtNumber: 1,
    roleTitle: "Testing & Security",
    skillsLabel: "pytest, Vitest, Playwright, Postgres RLS",
    x: 0,
    z: 45.5,
  },
  {
    id: "RB",
    line: "defence",
    shirtNumber: 2,
    roleTitle: "Primary Database",
    skillsLabel: "PostgreSQL",
    x: 24,
    z: 27,
  },
  {
    id: "RCB",
    line: "defence",
    shirtNumber: 5,
    roleTitle: "Vector Store",
    skillsLabel: "pgvector",
    x: 9,
    z: 30,
  },
  {
    id: "LCB",
    line: "defence",
    shirtNumber: 4,
    roleTitle: "Containers & CI",
    skillsLabel: "Docker, GitHub Actions",
    x: -9,
    z: 30,
  },
  {
    id: "LB",
    line: "defence",
    shirtNumber: 3,
    roleTitle: "Cloud & Deploy",
    skillsLabel: "AWS, Azure, Vercel",
    x: -24,
    z: 27,
  },
  {
    id: "DM",
    line: "midfield",
    shirtNumber: 6,
    roleTitle: "Data Layer",
    skillsLabel: "SQL, Prisma, SQLAlchemy, Redis",
    x: 0,
    z: 14,
  },
  {
    id: "RCM",
    line: "midfield",
    shirtNumber: 27,
    isLevi: true,
    roleTitle: "Backend Core (Levi)",
    skillsLabel: "Python, FastAPI",
    x: 13.5,
    z: 1,
  },
  {
    id: "LCM",
    line: "midfield",
    shirtNumber: 10,
    roleTitle: "APIs & TypeScript",
    skillsLabel: "TypeScript, Node.js, Fastify, REST APIs",
    x: -13.5,
    z: 1,
  },
  {
    id: "RW",
    line: "attack",
    shirtNumber: 7,
    roleTitle: "Interfaces",
    skillsLabel: "React, Next.js",
    x: 22,
    z: -24,
  },
  {
    id: "ST",
    line: "attack",
    shirtNumber: 9,
    roleTitle: "AI Retrieval",
    skillsLabel: "RAG & hybrid retrieval, embeddings eval",
    x: 0,
    z: -31,
  },
  {
    id: "LW",
    line: "attack",
    shirtNumber: 11,
    roleTitle: "Model Orchestration",
    skillsLabel: "LangChain, sentence-transformers",
    x: -22,
    z: -24,
  },
] as const;

export const BENCH_SUBSTITUTES: readonly string[] = [
  "Java",
  "C++",
  "C#",
  "JavaScript",
  "Sentry",
  "D3.js",
  "Bash",
] as const;

/** Back-to-front reveal: scroll share of the team-sheet reveal at which each line appears. */
export const LINE_REVEAL_THRESHOLDS: Record<FormationLine, number> = {
  gk: 0.0,
  defence: 0.18,
  midfield: 0.42,
  attack: 0.68,
};

export const FORMATION_LINES: readonly FormationLine[] = ["gk", "defence", "midfield", "attack"];

/** Line headings, readable without the metaphor (BRIEF.md 6.4, CONTENT.md section 2). */
export const LINE_LABELS: Record<FormationLine, { title: string; role: string }> = {
  gk: { title: "Goalkeeper", role: "Last line of defence: testing and security" },
  defence: { title: "Back four", role: "The foundation: data and infrastructure" },
  midfield: { title: "Midfield", role: "Links everything: data access and backend" },
  attack: { title: "Front three", role: "Where results show: interfaces and AI" },
};

export function isLineRevealed(line: FormationLine, revealProgress: number): boolean {
  return revealProgress >= LINE_REVEAL_THRESHOLDS[line];
}

/** Number of lines revealed at a given progress (0 to 4), for coarse subscriptions. */
export function revealedLineCount(revealProgress: number): number {
  return FORMATION_LINES.filter((l) => isLineRevealed(l, revealProgress)).length;
}
