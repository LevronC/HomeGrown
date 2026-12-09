# Matchday 27: Content

Source of truth: `~/Cheptoyek_Levi_Portfolio/src/content.ts` (repo wins on any conflict), cross-checked against `/refs/resume.pdf` and project repos in `/refs/` (`GRIPPER`, `Mukwano-`, `Floor---Level-Localization`).
Draft site copy follows `BRIEF.md` 3.3 and 3.4: no banned words, no em/en dashes in site copy, no emoji, every number sourced.

Rules:
- Every fact keeps its `<!-- src: ... -->` note.
- `[CONFIRM: ...]` items go to Levi. Do not resolve them by guessing.

---

### Global

- Name: Levi Cheptoyek <!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L195 -->
- Shirt: No. 27, `CHEPTOYEK` on the back <!-- src: BRIEF.md 1, 3.2 -->
- Position: Central midfielder, No. 8 role, wearing 27 <!-- src: Levi Section E -->
- Education: B.S. Computer Science, Stetson University, class of 2028 (GPA 3.67/4.0 in resume) <!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L200, refs/resume.pdf -->
- Minors: Finance, and Civic and Social Responsibility <!-- src: refs/resume.pdf (not in content.ts) -->
- Looking for: Summer 2027 software engineering internships <!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L201 -->
- Contact: `kweritlevi@gmail.com` · `linkedin.com/in/levi-cheptoyek` · `github.com/LevronC` <!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L177-179 -->
- Resume: `https://cheptoyek-levi-portfolio.vercel.app/resume.pdf` <!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L176 -->
- Quick view link: `https://cheptoyek-levi-portfolio.vercel.app/`

---

### Section 0: Pre-match

Facts: from Kween, Uganda (Mount Elgon); studies in DeLand, Florida. <!-- src: Levi, stated; [CONFIRM: wording of origin line] -->
Match date & kickoff (solar-computed for Spec Martin, Oct 24, 2026 EDT, so full time lands ~11 min before 6:46 p.m. EDT sunset): `4:40 p.m. EDT`, Saturday, October 24, 2026. <!-- src: Levi Section E + NOAA solar calculation -->

Draft copy:
- Line 1 (over Mount Elgon): "Kween, Uganda."
- Line 2 (settling over Spec Martin): "DeLand, Florida. Home ground."
- Kickoff line: "Kickoff 4:40 p.m. EDT. Spec Martin Stadium."

---

### Section 1: Team news

Lineup card:
- `LEVI CHEPTOYEK · 27 · Central Midfielder (No. 8)`
- `Stetson University · B.S. Computer Science · Class of 2028`
- Minors: `Finance · Civic and Social Responsibility` <!-- src: refs/resume.pdf -->
- One line on what he builds: "Backend, AI retrieval and fintech systems." <!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L203 ("Building backend, AI retrieval, and fintech systems.") -->

Player stats (broadcast stat strip under the card): <!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L212-229 -->

| Stat | Value | Source |
|---|---|---|
| IT ticket resolution with my RAG tool (AdventHealth) | 30 to 12 min | `content.ts#L213-216` |
| Test coverage I raised on internal tools (AdventHealth) | 10% to 60% | `content.ts#L217-220` |
| p99 hybrid search latency over 50k chunks (Gripper) | 111 to 130 ms | `content.ts#L221-224` |
| Unit, integration and E2E tests in CI (Mukwano) | 202 | `content.ts#L225-228` |

---

### Section 2: Team sheet (4-3-3, own goal at the bottom)

<!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L393-420; role grouping per BRIEF.md 6.4; Section E slot updates -->

| Line | Position | Label (as shown) |
|---|---|---|
| GK | 1 | Testing and security: pytest, Vitest, Playwright, Postgres row-level security |
| Defence | RB 2 | PostgreSQL |
| Defence | RCB 5 | pgvector |
| Defence | LCB 4 | Docker, GitHub Actions |
| Defence | LB 3 | AWS, Azure, Vercel |
| Midfield | DM 6 | SQL, Prisma, SQLAlchemy, Redis |
| Midfield | RCM **27** | Python, FastAPI |
| Midfield | LCM 10 | TypeScript, Node.js, Fastify, REST APIs |
| Attack | RW 7 | React, Next.js |
| Attack | ST 9 | RAG and hybrid retrieval, embeddings evaluation |
| Attack | LW 11 | LangChain, sentence-transformers |

- Levi's own dot (`27`) sits in the RCM (No. 8) slot, replacing traditional number `8` (`Levi Section E`).
- `Next.js` joins `React` in `RW 7`; `D3.js` sits on the bench (`Levi Section E`).
- Bench (7 named substitutes): `Java`, `C++`, `C#`, `JavaScript`, `Sentry`, `D3.js` <!-- src: refs/resume.pdf -->, `Bash` <!-- src: refs/resume.pdf (or SQL Server / MongoDB) -->.
  - Note: `content.ts` lists `Java, C++, C#, JavaScript, Sentry` in `skillsSection`, `Next.js` in `more` (HHI) and `clientWork` (Global Mission), and `refs/resume.pdf` additionally lists `C, Bash, PowerShell, PyTorch, Copilot Studio, D3.js, SQL Server, MongoDB, GCP, Linux, ServiceNow, Epic, Salesforce, Selenium, Power Automate`.

---

### Section 3: First half (three moments)

#### 12'. Gripper (default showpiece replay)
<!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L295-308, L474-548; /refs/GRIPPER -->
- What: Multi-tenant investment compliance and hybrid research-retrieval platform for student investment funds.
- How: Two-layer tenant isolation (app-level `institution_id` + PostgreSQL `ENABLE`/`FORCE ROW LEVEL SECURITY` with restricted `gripper_app` role); deterministic `Decimal` IPS rule evaluation; hybrid retrieval (pgvector HNSW cosine + PostgreSQL GIN full-text fused with Reciprocal Rank Fusion, `k = 60`) with an insufficient-evidence fallback and citation validation.
- Stack: Python, FastAPI, React, TypeScript, PostgreSQL, pgvector, Redis.
- Results:
  - `111 to 130 ms` p99 hybrid search latency over 50,000 synthetic chunks (`hash_test` vectors) <!-- src: content.ts#L517-520 -->
  - `100% Hit@5` on a 36-query synthetic evaluation set <!-- src: content.ts#L522-525 -->
  - `409` automated tests collected in `/refs/GRIPPER/backend` via `pytest --collect-only -q` (`198` unit tests passed locally in `1.31s`; `210` `integration` tests require Postgres+pgvector and Redis; `2` `model` tests including 1 overlap with integration). Note: `content.ts` says `400+` and `resume.pdf` says `401`.
- Links:
  - Live: `https://gripper-ten.vercel.app`
  - Code: `https://github.com/LevronC/GRIPPER`
  - Demo: `https://cheptoyek-levi-portfolio.vercel.app/demos/gripper/`
  - Case study: `https://cheptoyek-levi-portfolio.vercel.app/projects/gripper`
- Passing move (6 nodes, verified against `/refs/GRIPPER/backend/app/api/endpoints.py` and `/refs/GRIPPER/docs/DATABASE_SECURITY.md`, `LLM.md`):
  `Analyst query -> FastAPI + JWT/RBAC -> PostgreSQL FORCE RLS (tenant scoped) -> Hybrid retrieval (pgvector HNSW + GIN RRF) -> Evidence and citation gate (template fallback if thin) -> Cited compliance explanation`
- Draft copy: "12'. Gripper. Compliance for student investment funds. Each institution sees only its own records, and when retrieved evidence is thin, it declines rather than guessing."

#### 31'. Mukwano
<!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L310-331, L550-617; /refs/Mukwano- -->
- What: Governance-first group-funding platform for diaspora Circles to pool money toward projects back home.
- How: Append-only PostgreSQL ledger enforced by database `BEFORE UPDATE`/`BEFORE DELETE` triggers; per-circle `SELECT ... FOR UPDATE` row locking against concurrent overspend and double-funding; idempotent contribution endpoints; rotating refresh tokens with reuse detection and 5-minute TOTP step-up. Demo runs in `DEMO_MODE=true` with admin-verified contributions; no real money moves.
- Stack: TypeScript, Fastify, React, PostgreSQL, Prisma, Stripe, Vitest, Playwright.
- Result: `202` tests verified across `/refs/Mukwano-` (`153` API tests listed via `vitest list` [`17` unit + `136` Postgres integration], `43` web unit tests passed via `vitest run`, `6` Playwright E2E tests listed via `playwright test --list`).
- Links:
  - Live: `https://mukwano-web.vercel.app`
  - Code: `https://github.com/LevronC/Mukwano-`
  - Case study: `https://cheptoyek-levi-portfolio.vercel.app/projects/mukwano`
- Passing move (6 nodes, verified against `/refs/Mukwano-/ARCHITECTURE.md`):
  `Member contribution -> Admin verification -> Fastify API + middleware guards -> Per-circle row lock (SELECT FOR UPDATE) -> Append-only ledger entry (DB trigger) -> Updated circle treasury balance`
- Draft copy: "31'. Mukwano. Group funding for diaspora circles. Every contribution writes a new ledger row, never an edit, and a circle lock stops concurrent overspend."

#### 44'. Floor-Level Localization
<!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L335-344, L458-471; /refs/Floor---Level-Localization -->
- What: Infers which parking-garage floor a car is on at every step of a trip from noisy phone sensors (barometer, GPS with dropout, turn count), using Hidden Markov Models and the Viterbi algorithm. Team project with Cornelius Mulyokela, CSCI 311 Algorithms Analysis (Fall 2026).
- Levi's part: the naive baseline algorithm, plus the simulator and parameter-sweep experiment pipeline.
- Stack: Python, JavaScript.
- Results: `68.3%` vs `50.2%` per-step accuracy at high sensor noise (`18` percentage point gain, growing to `43` points on longer floor stays); banded Viterbi runs in `O(F^2 + TF)`; `38` Python `unittest` tests (`README.md`).
- Links:
  - Case study: `https://cheptoyek-levi-portfolio.vercel.app/projects/floor-level-localization/`
  - Code: `https://github.com/LevronC/Floor---Level-Localization`
- Embed: `https://cheptoyek-levi-portfolio.vercel.app/projects/floor-localization/` (bare simulator, lazy-loaded).
- Passing move (5 nodes, verified against `/refs/Floor---Level-Localization/README.md`, `simulation.py`, `hmm_model.py`):
  `Barometer, GPS and turn readings -> Garage simulator (with GPS dropout) -> Banded HMM log-emission model -> Viterbi dynamic-programming decoder -> MAP floor path estimate`
- Draft copy: "44'. Floor-Level Localization. Which floor did you park on? Barometer, GPS and turn readings decoded into the most likely floor sequence with a banded Hidden Markov Model. Built with Cornelius Mulyokela; my part was the naive baseline and the simulator."

---

### Section 4: Half-time

Facts:
- From Kween, Uganda; first-generation college student. <!-- src: Levi, stated -->
- `[CONFIRM: include family athletic heritage? Your call, and your wording]`
- `[CONFIRM: 2 to 4 sentences, in your own words, on why software and how you work. Placeholder draft below for Levi to rewrite]`

---

### Section 5: Second half (transfers and loan spells)

Parent club: Stetson University (joined Sep 2024). Airtel Uganda (May to Aug 2024) is shown as his first club in Uganda before transferring to Stetson; internships after joining Stetson are shown as loan spells, and ongoing roles at Stetson are first-team.
<!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L234-288; Levi Section A framing -->

| Window | Club | Role | Type | One line (from `content.ts`) |
|---|---|---|---|---|
| May to Aug 2024 | Airtel Uganda (Remote / Kampala) | Data Engineering Intern | First club (Uganda) -> Transfer to Stetson | Automated SQL pipelines tracking 10 KPIs, cutting manual reporting by `[CONFIRM: 10 hrs/week (content.ts) vs 22 hrs/week (resume.pdf)]`; Python Bluetooth/serial tools cutting device setup time by 60% across 50+ devices |
| May to Aug 2025 | `[CONFIRM: The Salvation Army / AdventHealth Enterprise IT / both]` | `[CONFIRM: IT Intern / Enterprise IT Intern]` | Loan | `content.ts`: The Salvation Army, authentication, access management, website maintenance and donation-tracking system reliability. `resume.pdf`: AdventHealth Enterprise IT Intern, supported nurses and hospital staff, designed RAG framework for troubleshooting guides |
| Jun to Aug 2026 | AdventHealth (DeLand, FL) | Software Engineering Intern | Loan | RAG assistant inside ServiceNow for 5 to 10 IT staff across a 50+ hospital system, cutting resolution from 30 to 12 minutes; raised test coverage from 10% to 60%; HIPAA-oriented role checks |
| Sep 2024 to present | Stetson Honors Scholarship Program | Senior Digital Media & IT Manager | First team | Built and run the student portal (Honors Nexus) for 100+ honors students; trained 20+ students in web development and deployment |

Also played for (client and web work, compact list): <!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L374-390 -->
- Honors Nexus: student portal for the Stetson Honors Scholarship Program (`https://www.honorsnexus.com/`)
- Global Mission Church of Christ: bilingual English/Italian Next.js site with `next-intl` and Resend email (`https://www.globalmissionchurchofchrist.org/en`)
- MoConsulting: website for a legal nurse consulting practice (`https://mo-consulting-legal-nurse-consultin-eight.vercel.app/`)

Honours (club-honours list format): <!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L425-433 -->
- Algoverse AI Research Program (2026): selected for a mentored AI research cohort of about 60 participants `[CONFIRM: current status]`
- Roland George Investments Program: Quantitative Analyst, student-managed equity fund (~$1M AUM)
- IMC Trading Launchpad: Finalist 2025
- AT&T Technology Development Program: 2025
- AWS Certified Cloud Practitioner
- Harvard CS50

Armband (leadership; captain's armband graphic on the left arm): <!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L434-440 -->
- AI Council and Stetson Honor Council (President) `[CONFIRM: exact title and council split; resume notes "Shape campus AI-use policy; hear AI-related integrity cases"]`
- ColorStack (Vice President) `[CONFIRM]`
- CodePath (President of Communications) `[CONFIRM]`
- African Students Association (VP of International Affairs) `[CONFIRM]`

---

### Section 6: Home end (DeLand)

<!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L245-253, L271-277, L346-353 -->
- Hispanic Health Initiatives, Database & Web Design Intern, Sep 2025 to present: migrated 20+ years of legacy program records into a normalized PostgreSQL schema, shipped the bilingual Next.js site (`https://hhi2001.org`, Playwright tests), administers Salesforce and integrated it via Omatic Cloud.
- Rising Against All Odds, Systems & Data Assistant, Sep 2024 to Aug 2025: SQL dashboards and improved clinical intake workflows for faster operational reporting.
- Bonner Program at Stetson: community service (`refs/resume.pdf`). `[CONFIRM: one line on what Bonner means to you]`
- Draft copy: "The home end. Work done for people in this town, not for a grade." `[CONFIRM: tone]`

---

### Section 7: Stoppage time

- `[CONFIRM: what you are working on right now. Candidates from earlier notes: a Copilot Studio version of the ticket assistant and a Power Automate approval flow for HHI hours submission, both over Winter of Service.]`
- Board shows added minutes; copy under it is one or two lines.

---

### Section 8: Full time

- Final score graphic: `"FT"` only, no score (`Levi Section E`).
- Copy: "Full time. Open to Summer 2027 software engineering internships." <!-- src: ~/Cheptoyek_Levi_Portfolio/src/content.ts#L201 -->
- Links: email (`kweritlevi@gmail.com` with copy button), LinkedIn, GitHub, resume PDF, Quick view.
- Footer: "Built by Levi Cheptoyek." (add Google/Earth Studio attribution only if the optional bonus fly-in or v2 tactical cam is enabled).

---

### Open `[CONFIRM]` items remaining for Levi

1. Summer 2025 internship: The Salvation Army (`content.ts`), AdventHealth Enterprise IT (`resume.pdf`), or both?
2. Airtel Uganda hours saved: `10 hours a week` (`content.ts`) vs `22 hrs/week` (`resume.pdf`).
3. Leadership titles: keep `content.ts` titles as listed above, and clarify `AI Council and Stetson Honor Council (President)`?
4. Algoverse AI Research Program (2026) current status.
5. Section 0 origin line wording (`Kween, Uganda.` / `DeLand, Florida. Home ground.`).
6. Section 4 Half-time copy (2 to 4 sentences in your own words on why software and how you work) and whether family athletic heritage is included.
7. Section 6 Bonner Program one-liner and Home End tone (`"Work done for people in this town, not for a grade."`).
8. Section 7 Stoppage time: what you are working on right now.
9. CivicPulse AI visibility: stays off (`SHOW_CIVIC_PULSE_AI = false` in `content.ts`) unless you want it toggled on.
