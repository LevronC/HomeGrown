/**
 * Section 3, First half: three moments (docs/CONTENT.md, section 3).
 * Every fact traces to `~/Cheptoyek_Levi_Portfolio/src/content.ts` or a verified count in CONTENT.md.
 * No [CONFIRM] items in this section.
 */

export interface MoveNode {
  id: string;
  label: string;
  /** Detail shown on wide viewports and in the printed move list. */
  sub?: string;
  /** Pitch coordinates in metres (+X team right, +Z toward own goal, attacking -Z). */
  x: number;
  z: number;
}

export interface MomentLink {
  label: string;
  href: string;
}

export interface Moment {
  id: "gripper" | "mukwano" | "floor";
  minute: number;
  title: string;
  /** One-line hook under the minute (BRIEF 3.4). */
  kicker: string;
  /** The line that says what it does in one read. */
  summary: string;
  what: string;
  part: string;
  stack: readonly string[];
  results: readonly string[];
  links: readonly MomentLink[];
  /** The passing move: architecture as nodes and passes, in order. */
  move: readonly MoveNode[];
  embed?: { src: string; title: string };
}

const PORTFOLIO = "https://cheptoyek-levi-portfolio.vercel.app";

export const MOMENTS: readonly Moment[] = [
  {
    id: "gripper",
    minute: 12,
    title: "Gripper",
    kicker: "Compliance for student investment funds.",
    // src: CONTENT.md section 3 draft copy
    summary: "Each institution sees only its own records, and when retrieved evidence is thin, it declines rather than guessing.",
    // src: content.ts L295-308, L474-548
    what:
      "A multi-tenant compliance and research platform for student investment funds. Tenant isolation runs in two layers: the app scopes every query to the user's institution, and PostgreSQL forces row-level security under a restricted role. Investment policy rules are evaluated deterministically with Decimal math. Research search fuses pgvector and full-text results with Reciprocal Rank Fusion, checks citations, and falls back to a plain template when the evidence is thin.",
    // src: content.ts case study `role`
    part:
      "Designed and built it end to end: the FastAPI backend and schema, the two-layer row-level security model, the PDF ingestion and embedding worker, the Decimal compliance engine, hybrid search and its retrieval evaluation, and the React and TypeScript terminal UI.",
    stack: ["Python", "FastAPI", "React", "TypeScript", "PostgreSQL", "pgvector", "Redis"],
    results: [
      "111 to 130 ms p99 hybrid search latency over 50,000 synthetic chunks",
      "100% Hit@5 on a 36-query synthetic evaluation set",
      // REVIEW F7 decision rule: CI runs the integration tests on real services, so 409.
      "409 tests, with integration tests on real PostgreSQL, pgvector and Redis in CI",
    ],
    links: [
      { label: "Live", href: "https://gripper-ten.vercel.app" },
      { label: "Demo", href: `${PORTFOLIO}/demos/gripper/` },
      { label: "Case study", href: `${PORTFOLIO}/projects/gripper` },
      { label: "Code", href: "https://github.com/LevronC/GRIPPER" },
    ],
    // src: CONTENT.md passing move (verified against GRIPPER endpoints.py, DATABASE_SECURITY.md, LLM.md)
    move: [
      { id: "query", label: "Analyst query", x: -16, z: 30 },
      { id: "api", label: "FastAPI + JWT/RBAC", x: -3, z: 17 },
      { id: "rls", label: "PostgreSQL FORCE RLS", sub: "tenant scoped", x: 14, z: 7 },
      { id: "hybrid", label: "Hybrid retrieval", sub: "pgvector HNSW + GIN, RRF", x: 17, z: -11 },
      { id: "gate", label: "Evidence and citation gate", sub: "template fallback if thin", x: 4, z: -25 },
      { id: "answer", label: "Cited compliance explanation", x: -6, z: -40 },
    ],
  },
  {
    id: "mukwano",
    minute: 31,
    title: "Mukwano",
    kicker: "Group funding for diaspora circles.",
    summary: "Every contribution writes a new ledger row, never an edit, and a circle lock stops concurrent overspend.",
    // src: content.ts L310-331, L550-617
    what:
      "A governance-first group-funding platform: diaspora Circles pool money toward projects back home. Database triggers keep the ledger append-only, a per-circle row lock stops concurrent overspend and double-funding, contribution endpoints are idempotent, and refresh tokens rotate with reuse detection and a 5-minute TOTP step-up. The demo uses admin-verified contributions; no real money moves.",
    part:
      "Designed and built the monorepo end to end: the React frontend, the Fastify API, the Prisma schema and migrations, the ledger triggers, per-circle row locking, token rotation and TOTP step-up, and the CI suite, including concurrency tests that reproduced and fixed three treasury race conditions.",
    stack: ["TypeScript", "Fastify", "React", "PostgreSQL", "Prisma", "Stripe", "Vitest", "Playwright"],
    results: [
      "202 tests: 153 API tests (unit and Postgres integration), 43 web unit tests and 6 Playwright end-to-end tests",
      // Verified: refs/Mukwano-/packages/api/prisma/migrations/20261206120000_ledger_append_only_trigger/migration.sql
      // installs BEFORE UPDATE and BEFORE DELETE triggers on ledger_entries that raise an exception.
      "Append-only ledger enforced in the database, not only in the API",
    ],
    links: [
      { label: "Live", href: "https://mukwano-web.vercel.app" },
      { label: "Case study", href: `${PORTFOLIO}/projects/mukwano` },
      { label: "Code", href: "https://github.com/LevronC/Mukwano-" },
    ],
    // src: CONTENT.md passing move (verified against Mukwano- ARCHITECTURE.md)
    move: [
      { id: "contribution", label: "Member contribution", x: 18, z: 29 },
      { id: "verify", label: "Admin verification", x: 4, z: 18 },
      { id: "api", label: "Fastify API", sub: "middleware guards", x: -14, z: 6 },
      { id: "lock", label: "Per-circle row lock", sub: "SELECT FOR UPDATE", x: -11, z: -12 },
      { id: "ledger", label: "Append-only ledger entry", sub: "DB trigger", x: 12, z: -22 },
      { id: "balance", label: "Updated circle treasury balance", x: -6, z: -37 },
    ],
  },
  {
    id: "floor",
    minute: 39,
    title: "Floor-Level Localization",
    kicker: "Which floor did you park on?",
    summary:
      "Barometer, GPS and turn readings decoded into the most likely floor sequence with a banded Hidden Markov Model.",
    // src: content.ts L335-344, L458-471
    what:
      "Infers which parking-garage floor a car is on at every step of a trip from noisy phone sensors (barometer, GPS with dropout, turn count), using Hidden Markov Models and the Viterbi algorithm. Team project with Cornelius Mulyokela, CSCI 311 Algorithms Analysis (Fall 2026).",
    part: "The naive baseline algorithm, plus the simulator and parameter-sweep experiment pipeline.",
    stack: ["Python", "JavaScript"],
    results: [
      "68.3% vs 50.2% per-step accuracy at high sensor noise: an 18 point gain, growing to 43 points on longer floor stays",
      "Banded Viterbi runs in O(F² + TF)",
      "38 Python unittest tests",
    ],
    links: [
      { label: "Case study", href: `${PORTFOLIO}/projects/floor-level-localization/` },
      { label: "Code", href: "https://github.com/LevronC/Floor---Level-Localization" },
    ],
    // src: CONTENT.md passing move (verified against README.md, simulation.py, hmm_model.py)
    move: [
      { id: "readings", label: "Barometer, GPS and turn readings", x: -6, z: 30 },
      { id: "sim", label: "Garage simulator", sub: "with GPS dropout", x: 12, z: 14 },
      { id: "hmm", label: "Banded HMM", sub: "log-emission model", x: -3, z: -2 },
      { id: "viterbi", label: "Viterbi decoder", sub: "dynamic programming", x: -15, z: -18 },
      { id: "map", label: "MAP floor path estimate", x: 0, z: -35 },
    ],
    embed: {
      src: `${PORTFOLIO}/projects/floor-localization/`,
      title: "Floor-Level Localization simulator",
    },
  },
];

/** Replay angle as named on the broadcast bug, by the preset on screen. */
export const REPLAY_LABELS: Readonly<Record<string, string>> = {
  "high-tactical": "High tactical camera",
  reverse: "Reverse-angle replay",
  "behind-goal-south": "Replay from behind the goal",
};

export const MOMENTS_BY_ID: Readonly<Record<string, Moment>> = Object.fromEntries(MOMENTS.map((m) => [m.id, m]));

/** First-half stoppage shown on the fourth official's board. */
export const FIRST_HALF_ADDED_MINUTES = 2;
