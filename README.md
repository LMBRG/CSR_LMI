# CSR Auditing Application — Quarterly Checklist & Audit Platform

Replaces the manual Excel-and-SharePoint quarterly checklist process used by RMS finance analysts with a governed SAP Fiori application. Analysts complete CSR and quarter-close checklists for their assigned Market Segment or Line of Business; the system blocks incomplete submission with an itemized list of what is missing, captures a server-side electronic signature, retains attachments as tamper-evident audit evidence, and assembles an evidence bundle for external auditors. Data stays inside the landscape.

> ⚠️ **Prototype phase — no code has been written yet.** This repository currently holds the specifications and the customer's source spreadsheets. See [`AGENT_ONBOARDING.md`](AGENT_ONBOARDING.md) §0 for what that means in practice, and §6 for the specification conflicts that need decisions before the build starts.

| | |
|---|---|
| **App id** | `zcsr.checklist` (tech spec §7.2) |
| **BSP application** | `TODO-VERIFY` (package `ZCSR`) |
| **Type** | Freestyle SAPUI5, manifest-first |
| **Backend** | SAP ECC8 (Suite-4-HANA), classic ABAP OO — no RAP |
| **Service** | `TODO-VERIFY` — **OData V2**, SEGW project `ZCSR_CHECKLIST`, FES 2022 hub |
| **Languages** | `TODO-VERIFY` |

---

## Getting started

There is nothing to install and nothing to run. No `package.json`, no `webapp/`, no build.

To understand the project, read the source material in [`docs/source/`](docs/source/) in this order:

1. `CSR_PRD.docx` — the problem, who it's for, and what success looks like
2. `CSR_Functional_Specification.docx` — FR-1..FR-28, the lifecycle, the roles
3. `CSR_Technical_Specification.docx` — DDIC model, SEGW design, ABAP components, build order
4. `LOB CSR and Qtr Close Chklsts - 2021-3Q - Final-6.xlsm` — the live Excel process being replaced
5. `validation-lob-market segment.xlsx` — LOB and Market Segment reference data

The two spreadsheets are the customer's actual working process and are authoritative on how the business operates today. Where a specification contradicts them, that is a defect — several are already logged in `AGENT_ONBOARDING.md` §6.

### Credentials

Deployment credential files (`.env`, `.env*`, `*.env`, `.envMF4`) are gitignored and must never be committed. No credential file exists in the repo yet; when one is added, confirm coverage with `git check-ignore`, not by eye.

### Scripts

None. There is no `package.json`.

### Landscapes

| Config | Host | Client | Transport |
|---|---|---|---|
| `TODO-VERIFY` | `TODO-VERIFY` | `TODO-VERIFY` | `TODO-VERIFY` |

No landscape has been recorded. Deployment is expected via `/UI5/UI5_REPOSITORY_LOAD` to the FES 2022 hub with a launchpad tile, but no host, client, transport or BSP application name appears in any source document.

---

## Structure

```
docs/source/       specifications and customer spreadsheets — requirements source of truth
.claude/commands/  harness config (the /onboard slash command)
*.md, *.txt        the four living docs and CLAUDE.md
```

Full detail in `AGENT_ONBOARDING.md` §4.

### How it is meant to work

Checklist instances are generated per period per scope from a **versioned question catalog**, so an annual change to the questions creates a new catalog version without disturbing historical submissions. What an analyst can see and edit is driven entirely from the backend: the assignment table both populates their scope dropdowns and filters rows in `GET_ENTITYSET`, so unauthorized rows never leave the database. Every state change — submit, review, reassign — runs through an OData function import that owns validation, the transition matrix, and the signature; the UI never changes status directly. An AI triage pass flags likely-problem submissions for reviewers, and is strictly advisory: it never approves, rejects, or blocks anything.

## Testing

There is no automated test infrastructure, no build, and no running application. Nothing can be compiled or executed. See `AGENT_ONBOARDING.md` §7 for what can and cannot be verified in this state, and the human checklist of what needs confirming on-system.

## Documentation

Four living docs, all at the repo root. Edit them; do not add new ones.

- [`AGENT_INSTRUCTIONS.txt`](AGENT_INSTRUCTIONS.txt) — working relationship, core rules, agent onboarding prompt
- [`AGENT_ONBOARDING.md`](AGENT_ONBOARDING.md) — project state, domain model, layout, guardrails, known issues, checklist
- [`UI5_AGENT_PLAYBOOK.md`](UI5_AGENT_PLAYBOOK.md) — frontend patterns for this project
- `README.md` — this file

`CLAUDE.md` and `.claude/commands/onboard.md` are agent harness config, not documentation — thin pointers to the above.

## Notes

Repository: **https://gitlab.us.lmco.com/rms-prr-2023/ces-csr** (private).

Two name mismatches worth knowing about, neither of them an error:

- The GitLab group displays as **RMS-CES** but its path is `rms-prr-2023`. Every sibling CES repo lives under that same path.
- The local working directory is `lmco.ces.csr`, which matches neither the repository name (`ces-csr`) nor the eventual BSP application name.

Branch: `main` is the default and currently the only branch. No branching convention has been agreed — `TODO-VERIFY`.

Developer of record: `TODO-VERIFY`.
