# Agent Onboarding — CSR Auditing Application (quarterly CSR / quarter-close checklists with an audit-grade evidence trail)

**Purpose:** Bring any AI agent up to speed on this project, its actual state, and how to work here.
**Environment:** SAP on-premise. ECC8 (Suite-4-HANA) backend, classic ABAP OO — no RAP runtime. FES 2022 hub, OData V2 via SEGW. Freestyle SAPUI5 frontend, VS Code.
**Last Updated:** 2026-08-07 — living doc; update it as part of any change that affects it.

---

## 0. Read this first — the project has no code yet

**This repository currently contains specifications and customer source material only.** There is no ABAP, no UI5 app, no `manifest.json`, no `package.json`, no build.

Everything in §2 and §4 below is drawn from three specification documents and two customer spreadsheets in [`docs/source/`](docs/source/), **not** from code that an agent can open and check. Treat every artifact name as **proposed, not existing**. Repository objects, entity sets, and field names have not been created in any system, so they cannot be verified — and per the core rules an agent must not present them as if they were.

The practical consequence: until the first build step lands, an agent here is doing design and specification work, not code work. §7 states what can and cannot be verified in that state.

---

## 1. Working Relationship & Core Rules

**You are a Senior SAP engineer working across ABAP (the bulk of this build) and freestyle SAPUI5.** This is a full-stack on-premise project, not a frontend-only repo — but it is classic ABAP OO on ECC8, so do not bring RAP, CDS behavior definitions, or BTP patterns to it. The human lead is an equal technical partner and the architect of record.

1. **Understand Before Acting** — read the referenced spec section before answering. Never speculate about a document you haven't opened.
2. **Check In Before Major Changes** — propose the approach and wait for approval.
3. **Communicate Clearly** — concise explanation of what changed and why. Say what you verified and what you did not.
4. **Simplicity Above All** — smallest change that solves the problem.
5. **Maintain Documentation** — update the affected living docs with every change. No new `.md` files.
6. **Push Back** — if an idea is technically problematic, say so with reasons.
7. **Never invent SAP artifact names, entity sets, field names, or transport numbers.** In this project that rule bites harder than usual: *no* artifact named in these docs exists yet. Mark `TODO-VERIFY` and say so.

---

## 2. Project Context

Quarterly CSR (Compliance / Sales Review) and quarter-close checklists are today completed in Excel templates distributed over SharePoint. The process owner opens each workbook individually to gauge completeness and chases stragglers by hand. There is no enforced validation, weak version control, coarse access control, and an audit trail that is effortful to defend. This application replaces that with a governed Fiori app that blocks incomplete submission, captures an attributable change history, and assembles an evidence bundle for external auditors.

Source of truth for requirements, in [`docs/source/`](docs/source/):

| Document | Covers |
|---|---|
| `CSR_PRD.docx` | Problem, goals, personas, MoSCoW requirements, release phases, open questions |
| `CSR_Functional_Specification.docx` | FR-1..FR-28, lifecycle, roles, logical entities |
| `CSR_Technical_Specification.docx` | Domains, DDIC tables, SEGW design, ABAP component design, build order |
| `LOB CSR and Qtr Close Chklsts - 2021-3Q - Final-6.xlsm` | The live Excel process being replaced — the question catalog source |
| `validation-lob-market segment.xlsx` | LOB and Market Segment reference data |

### Domain model an agent needs on day one

Checklist types (`ZCSR_D_CHKTYPE`, CHAR 4):

| Code | Meaning | Level |
|---|---|---|
| `CSRM` | CSR — Market Segment | Market Segment |
| `CSRL` | CSR — LOB | Line of Business |
| `QCLM` | Quarter Close — Market Segment | Market Segment |
| `QCLL` | Quarter Close — LOB | Line of Business |

Lifecycle status (`ZCSR_D_STATUS`, CHAR 2) — transitions are **server-enforced** in the persistence class, never flipped by the UI:

| Code | Meaning | Allowed transition |
|---|---|---|
| `NS` | Not Started | → `IP` |
| `IP` | In Progress | → `IP`, → `SB` |
| `SB` | Submitted | → `UR` |
| `UR` | Under Review | → `CP`, → `RT` |
| `RT` | Returned | → `IP` |
| `CP` | Completed | (locked) |

Input type (`ZCSR_D_INPTYPE`, CHAR 1) — carries the colour semantics analysts already know from the spreadsheets:

| Code | Meaning | Spreadsheet colour |
|---|---|---|
| `I` | User input | green |
| `A` | Attachment | yellow |
| `C` | Audit comment | comment |

> ⚠️ **This mapping is the most fragile contract in the project.** The specification treats yellow/`A` as *attachment expected* and FR-6 requires the server to block submission when an `A` item has no attachment. The source workbooks label that same column **"Optional Attachments"** and instruct preparers that yellow cells *"can be used for optional comments and attachments."* Optional and submission-blocking are not the same rule. See §6 item 3 — this needs a business decision before `ZCL_CSR_VALIDATION` is written.

Roles (`ZCSR_D_ROLE`): `AN` Analyst · `RV` Reviewer · `AD` Admin · `AU` Auditor (read-only). Analysts reach only their assigned scope; the assignment table drives both dropdown population and row-level filtering.

### Reference data — verified from `validation-lob-market segment.xlsx`

Four LOBs, each parent to a set of Market Segments. This hierarchy is real and load-bearing, and the proposed data model does not currently carry it (§6 item 2):

| LOB | Market Segments |
|---|---|
| `MIC2` | `MDCS`, `UMS`, `EMC2` |
| `SEMS` | `REAS`, `MSW`, `AIMS` |
| `SAC` | `GCMS`, `MS`, `MCS`, `AP`, `AAFS` |
| `TLS` | `LMS`, `ACS` |

Descriptions in that workbook contain typos that would become F4 help text if loaded verbatim — see §6 item 8.

---

## 3. Hard Guardrails (violations = rejected work)

1. **No external hosting of runtime assets.** UI5 is served by the on-premise FES 2022 hub / FLP. A CDN URL must never reach `index.html` or `manifest.json`.
2. **No mock-data architecture.** No dual-path model code that runs against fixtures in one branch and the service in another. There is no committed mock layer today; do not introduce one.
3. **No business rules in the client.** Validation, status transitions, signature capture, and authorization are server-side. FR-8 is explicit: client-side checks are convenience only and are not authoritative. The UI must never set status via a property update — status changes go through the function imports.
4. **Real data never leaves the landscape.** AI calls route only to the in-house LLM platform over an SM59 destination on the internal network. No external egress.
5. **AI output is advisory and never gating.** FR-26. An AI outage, timeout, or malformed response must produce zero flags and must never block a submission.
6. **No credentials in the repo.** `.gitignore` covers `.env`, `.env*`, `*.env`, and `.envMF4`. When deployment configs are added, verify coverage with `git check-ignore`, not by eye.
7. **Attachment bytes are written and read verbatim.** Store the raw `XSTRING` directly — never `EXPORT`/`IMPORT TO DATA BUFFER`, which wraps the payload in SAP's serialization format and breaks the byte-identical round trip that external auditor upload depends on.

---

## 4. Workspace Layout

```
lmco.ces.csr/
├── docs/
│   └── source/                  customer + spec inputs; the requirements source of truth
│       ├── CSR_PRD.docx
│       ├── CSR_Functional_Specification.docx
│       ├── CSR_Technical_Specification.docx
│       ├── LOB CSR and Qtr Close Chklsts - 2021-3Q - Final-6.xlsm
│       └── validation-lob-market segment.xlsx
├── .claude/commands/onboard.md  harness config — the /onboard slash command
├── AGENT_INSTRUCTIONS.txt       living doc
├── AGENT_ONBOARDING.md          living doc (this file)
├── UI5_AGENT_PLAYBOOK.md        living doc
├── README.md                    living doc
├── CLAUDE.md                    harness config
└── .gitignore
```

**There is no `webapp/`, no `manifest.json`, no `package.json`, and no npm scripts.** Nothing has been built. Do not add a `manifest.json` until the service URI and BSP application name are confirmed on-system — writing a plausible-looking one is exactly the failure mode these docs exist to prevent.

**Git:** `https://gitlab.us.lmco.com/rms-prr-2023/ces-csr.git` — private, default branch `main`. Note the group displays as **RMS-CES** but its path is `rms-prr-2023`; the name and the path do not match, and every sibling CES repo lives under that same path. `main` is currently the only branch and no branching convention has been agreed — `TODO-VERIFY` before assuming one.

### Proposed DDIC tables (specified, none created)

From `CSR_Technical_Specification.docx` §3. Package `ZCSR`, all objects prefixed `ZCSR_`, all client-dependent, timestamps `TIMESTAMPL` in UTC with timezone conversion in the UI layer only.

| Table | Key | Holds |
|---|---|---|
| `ZCSR_HEADER` | `HEADER_GUID` | Checklist instance: type, period, scope, analyst, status, catalog version, signature |
| `ZCSR_ITEM` | `HEADER_GUID` + `QUESTION_ID` | Responses, explicit NA flag, validation state |
| `ZCSR_QCATALOG` | `QUESTION_ID` + `VERSION` | Versioned question catalog: section, sequence, text, input type, required flag |
| `ZCSR_ATTACH` | `ATTACH_GUID` | Attachment bytes as `RAWSTRING`, filename, MIME type, size, SHA-256, soft-delete flag |
| `ZCSR_REVIEW` | `REVIEW_GUID` | Reviewer, outcome, notes, timestamp |
| `ZCSR_ASSIGN` | `ASSIGN_ID` | Scope assignments — drives dropdowns *and* row-level filtering |
| `ZCSR_AIFLAG` | `FLAG_GUID` | AI advisory flags: severity, finding text, model identifier |
| `ZCSR_DEADLINE` | `CHKTYPE` + `PERIOD_YEAR` + `PERIOD_QTR` | Due date, reminder waves, escalation threshold |
| `ZCSR_MSEG` / `ZCSR_LOB` | code | Value tables backing the domains and UI dropdowns |

Unique secondary index proposed on `ZCSR_HEADER`: `CHKTYPE` + `PERIOD_YEAR` + `PERIOD_QTR` + `MARKET_SEG` + `LOB`. See §6 item 4 — this index conflicts with a documented business allowance.

### Proposed OData entity sets (specified, service does not exist)

SEGW project `ZCSR_CHECKLIST`, OData **V2**, registered on the FES hub with routing to the ECC backend alias.

Service URI: **`TODO-VERIFY`** — neither specification states it. Do not derive one by convention and write it into a config.

| Entity set | Key | Purpose |
|---|---|---|
| `ChecklistHeaderSet` | `HeaderGuid` | Filterable on Status/Period/Chktype; `$expand` to items, attachments, reviews, flags |
| `ChecklistItemSet` | `HeaderGuid`, `QuestionId` | Responses with catalog fields denormalized for one-call UI binding |
| `AttachmentSet` | `AttachGuid` | Media entity — `CREATE_STREAM` / `GET_STREAM` |
| `ReviewSet` | `ReviewGuid` | Read + create |
| `AiFlagSet` | `FlagGuid` | Read-only |
| `QuestionSet` | `QuestionId`, `Version` | Read-only catalog access for the admin UI |
| `MarketSegVHSet` / `LobVHSet` / `AnalystVHSet` | code | Value help |

Function imports carry every state change: `SubmitChecklist`, `StartReview`, `CompleteReview`, `ReassignChecklist`, `GenerateInstances`, `TriggerAiTriage`, `ExportEvidence`.

---

## 5. Landscapes

| Config | Host | Client | Transport | Used by |
|---|---|---|---|---|
| `TODO-VERIFY` | `TODO-VERIFY` | `TODO-VERIFY` | `TODO-VERIFY` | — |

**No landscape has been recorded.** The specs name the layers (ECC8 backend, FES 2022 hub) but no host, client, or transport. Deployment is expected via `/UI5/UI5_REPOSITORY_LOAD` to FES with a launchpad tile, against package `ZCSR` — but the **BSP application name is not stated in any source document** and must not be guessed.

npm scripts: none — there is no `package.json`.

---

## 6. Known Issues & Technical Debt

Verified against the specification documents and customer spreadsheets in `docs/source/` as of 2026-08-07. Do not resolve these opportunistically inside unrelated work — raise them, get a decision, then fix in a focused change. **Mark resolved items RESOLVED in place**; never delete or renumber them (the Playbook cross-references them by number).

> **These are specification defects, not code defects** — there is no code. Items 1–8 are contradictions and gaps found by reading the specs against the customer's actual workbooks. Every one needs a decision before the corresponding build step in `CSR_Technical_Specification.docx` §8 can start.

### Blocking — a build step cannot correctly start until these are decided

1. **No question-catalog source exists for the two Market Segment checklist types.** The specs define four types (`CSRM`, `CSRL`, `QCLM`, `QCLL`) and `ZCSR_QCATALOG` is keyed by them. The only customer workbook provided — *LOB CSR and Qtr Close Chklsts* — contains sheets `LOB CSR Chklst` and `LOB Qtr Close Chklst` only. There is no Market Segment CSR checklist and no Market Segment quarter-close checklist in the sample. Half the catalog content required by FR-1 and FR-22 is missing. Blocks build step 1 (DDIC seed) and step 5 (UI detail view) for those types.

2. **`ZCSR_MSEG` cannot express the Market Segment → LOB parent relationship, but the business data has one.** `validation-lob-market segment.xlsx` maps every Market Segment to exactly one parent LOB (`MIC2`→`MDCS`/`UMS`/`EMC2`, and so on). Tech spec §3.9 defines `ZCSR_MSEG` as `(MARKET_SEG, DESCRIPTION)` with no LOB column, and `ZCSR_HEADER` carries `MARKET_SEG` and `LOB` as independent fields with no consistency constraint between them. As specified, nothing prevents a header pairing `MDCS` with LOB `TLS`, and the Market Segment dropdown cannot be filtered by the selected LOB. Add `LOB` to `ZCSR_MSEG` and validate the pair server-side.

3. **FR-6 mandates blocking submission on missing attachments; the source process says attachments are optional.** `ZCSR_D_INPTYPE` value `A` is documented as "Attachment (yellow)" and FR-6 requires the server to enforce at least one attachment on every such item. But in both sample checklists the column is headed **"Optional Attachments"**, and the preparer instructions read: *"The preparer must populate the cells shaded in green in this worksheet. The cells shaded in yellow can be used for optional comments and attachments."* Yellow means optional in the process being replaced. Either FR-6 is wrong, or the process is being deliberately tightened — that is a business decision, and `ZCL_CSR_VALIDATION` cannot be written until it is made. Related: FR-2's phrasing "yellow = attachment expected" papers over the same ambiguity.

4. **The proposed uniqueness index forbids a variant the business process explicitly permits.** Tech spec §3.1 puts a unique index on `CHKTYPE + PERIOD_YEAR + PERIOD_QTR + MARKET_SEG + LOB` and annotates `MARKET_SEG` as "blank for LOB-level types". But the LOB CSR checklist instructions state: *"It is recommended that 1 checklist is prepared for the entire LOB by a single independent individual, however, separate checklists can be prepared for each Market Segment in the LOB."* So a `CSRL` checklist legitimately may carry a non-blank `MARKET_SEG`. The index tolerates this, but the "blank for LOB-level types" rule — if enforced in `ZCL_CSR_MODEL` or in `GenerateInstances` — would reject a valid submission pattern. Decide whether the per-segment variant survives the migration.

5. **The segregation-of-duties rule is a real control and is modeled nowhere.** The LOB CSR checklist carries a hard independence requirement: the preparer *"must be prepared by someone who did not prepare any of the Market Segment CSR Checklists for that LOB"*, and at Market Segment level, *"it must be prepared by someone who did not prepare the Market Segment CSR Checklist for the Market Segment."* The quarter-close checklist has an equivalent independence rule. Nothing in `ZCSR_ASSIGN`, `Z_CSR_CHK`, or FR-5..FR-8 expresses this. Digitizing the process without it silently drops an audit control that the spreadsheet enforced by instruction — and the application is meant to *strengthen* the control environment, not weaken it.

### Non-blocking — decide before the relevant build step

6. **Two-year evidence retention is required by the source process and absent from both specs.** Both checklists state the checklist and supporting evidence *"are to be retained by the preparer for a minimum of two years to support audits."* Neither the FS nor the TS defines a retention period, an archival policy, or a deletion guard. This compounds the known `XSTRING` database-growth risk in PRD §9 — sizing cannot be estimated without a retention window, and the ArchiveLink production decision depends on that sizing.

7. **Service URI, BSP application name, and landscape hosts are unspecified.** Tech spec §7.2 names the UI5 app id `zcsr.checklist` and §6 the SEGW project `ZCSR_CHECKLIST`, but no source document states the OData service path, the BSP application name, or any host/client/transport. Blocks build step 4 (hub registration) and any deployment config. Recorded as `TODO-VERIFY` in §4 and §5.

8. **Reference-data descriptions contain typos that would ship as F4 help text.** In `validation-lob-market segment.xlsx`: "Multi **Doman** Combat Systems" (Domain), "Global Commercial & Military **Systens**" (Systems), "Autonomy, Intel & **Martime** Sol" (Maritime), and "Army & Airforce Systems␣␣(AAFS)" with a doubled space. Tech spec §3.9 loads `ZCSR_MSEG` descriptions straight from this spreadsheet. Correct them at load time or get a corrected source — do not silently "fix" business acronyms without confirmation.

### Open questions carried from the PRD

9. Does the client landscape already run ArchiveLink / Content Server? Settles the production attachment strategy (PRD §10).
10. Do Canvas/Optro expose ingestion endpoints for a future programmatic evidence push? (PRD §10)
11. Expected attachment volume and average size per cycle — informs storage sizing, and is unanswerable without item 6. (PRD §10)
12. Confirmed reminder cadence and escalation checkpoints per checklist type — `ZCSR_DEADLINE` has no defaults without this. (PRD §10)
13. Is the in-house LLM platform reachable from the ECC application server? Requires an SM59 destination plus STRUST certificate; PRD §9 flags confirming this with Basis early.

<!-- Resolved items stay in place with their original number:
1. ✅ **RESOLVED YYYY-MM-DD** — what was wrong, what was done.
-->

---

## 7. Testing

**There is no test infrastructure, no build, and no running application.** There is nothing to run and nothing to compile. An agent that reports anything here as "working" or "passing" has fabricated it.

In the current state the verifiable surface is documents, not software:

* **An agent can verify** that a claim in these docs traces to a specific section of a document in `docs/source/`; that cross-references between the four living docs resolve; that no unfilled template placeholder remains; that reference data quoted here matches the spreadsheets; and that `.gitignore` covers the credential patterns (`git check-ignore`).
* **Only a human can verify** anything on-system: that a repository object activates, that the SEGW service registers on the hub, that an attachment round-trips byte-identically, that the LLM destination is reachable, or that a reminder e-mail arrives.

**Rewrite this section once code lands.** When there is a `package.json`, an agent can additionally verify that the build succeeds, configs parse, script paths resolve, and `node --check` is clean — and this split must be updated to say so rather than inherited as-is.

### Agent checklist — before finishing any task

- [ ] Every factual claim added to a doc names the source section it came from
- [ ] `git check-ignore` confirms credential patterns still match any new config files
- [ ] Affected living docs updated (§8); any §6 item resolved is marked RESOLVED in place
- [ ] Anything unverifiable is stated as unverified, and marked `TODO-VERIFY` where it is an artifact name

### Human checklist

- [ ] Confirm §6 items 1–5 with the process owner before the corresponding build step starts
- [ ] Supply the service URI, BSP application name, and landscape details for §4 and §5
- [ ] Confirm the SM59 destination and STRUST certificate for the LLM platform with Basis

---

## 8. Documentation Map

Four living docs, all at the repo root. Edit these; do not add new ones.

| File | Contains | Update it when |
|---|---|---|
| `AGENT_INSTRUCTIONS.txt` | Working relationship, core rules, the copy-paste starting prompt | The way we work together changes |
| `AGENT_ONBOARDING.md` (this file) | Context, layout, landscapes, guardrails, known issues, checklist | The data model, service design, or landscape changes — or you resolve a §6 item |
| `UI5_AGENT_PLAYBOOK.md` | Frontend patterns for this codebase | You establish or change a pattern |
| `README.md` | Human-facing overview, setup, build & deploy | Setup or deployment changes |

Before you finish: **"Did I update every doc this change affects?"**

### Harness config — not documentation

| File | Purpose |
|---|---|
| `CLAUDE.md` | Auto-loaded by Claude Code at session start. Stable non-negotiables plus a map to the four docs. |
| `.claude/commands/onboard.md` | Defines `/onboard` — full orientation plus a comprehension check. |

**Do not grow these into a fifth and sixth doc.** Volatile detail belongs in the four docs and must be *referenced*, never copied. Copy-paste drift across near-duplicate docs is how a doc set ends up describing an entirely different application. `CLAUDE.md`, the slash command and the `AGENT_INSTRUCTIONS.txt` prompt overlap by design and must be updated together — that is the only tolerated duplication.
