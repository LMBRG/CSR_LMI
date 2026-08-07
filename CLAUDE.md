# CSR Auditing Application — quarterly CSR / quarter-close checklists with an audit-grade evidence trail

Replaces a manual Excel-and-SharePoint quarterly checklist process for RMS finance analysts with a governed SAP Fiori application: enforced completeness, server-captured electronic signature, attributable change history, and an evidence bundle assembled for external auditors. Data stays in the landscape; attachments are retained as audit evidence with a SHA-256 tamper-evidence hash.

Target deployment: BSP application `TODO-VERIFY` (package `ZCSR`) against the OData **V2** service `TODO-VERIFY` on the FES 2022 hub, ECC8 backend.

> ⚠️ **The project has no code yet.** This repo holds specifications and customer source material only — see `AGENT_ONBOARDING.md` §0. Every SAP artifact named in these docs is *proposed*, not created. Nothing can be built, run, or tested.

---

## The four living docs

Read the relevant one before non-trivial work. **Do not create new `.md` files — edit these.**

| Doc | What's in it |
|---|---|
| `AGENT_INSTRUCTIONS.txt` | How we work together; the full copy-paste onboarding prompt |
| `AGENT_ONBOARDING.md` | Project state, domain model, layout, guardrails, **§6 known defects**, **§7 testing** |
| `UI5_AGENT_PLAYBOOK.md` | Frontend patterns and house style |
| `README.md` | Human-facing overview, build and deploy |

Run **`/onboard`** for full orientation, including a check that you actually read them.

---

## Non-negotiables

1. **This app is OData V2.** `read()` / `create()` / `update()` / `createEntry()` / `createKey()` / `submitChanges()`, and `/Date(ms)/` payloads. Writing `bindContext()`, `requestObject()`, `autoExpandSelect`, `$auto` groups or bound actions means you are following a V4 playbook — stop. The backend is ECC8 classic ABAP OO with SEGW DPC/MPC: no RAP, no CDS behavior definitions, no BTP.

2. **You cannot verify anything at runtime, and right now you cannot verify anything by building either** — there is no code, no build, and no test infrastructure. What you *can* verify is that a claim traces to a section of a document in `docs/source/`. **Never report a change as "working"** — state what you checked and name what you did not.

3. **Never invent SAP artifact names** — entity sets, field names, service paths, transport numbers, BSP application names. There is no metadata snapshot to check against and no system to query, so *every* such name is unverified until someone confirms it on-system. Mark uncertainty `TODO-VERIFY` and say so.

4. **Never commit `.env`, `.env*`, `*.env` or `.envMF4`** — they hold live deployment credentials. Verify with `git check-ignore`, not by eye.

5. **`AGENT_ONBOARDING.md` §6 lists the known defects** — here they are specification contradictions found by reading the specs against the customer's real workbooks, and several block a build step. Do not fix them opportunistically inside an unrelated change — raise, get a decision, fix focused. When you resolve one, mark it **RESOLVED in place**; never delete or renumber (the Playbook cross-references them by number).

6. **Business rules belong in the service, not the client.** FR-8 is explicit: client-side validation is convenience only and is not authoritative. Status transitions happen exclusively through the function imports (`SubmitChecklist`, `StartReview`, `CompleteReview`, `ReassignChecklist`) — the UI never flips `Status` via a property update. Action enablement comes from backend state and the user's `ZCSR_ASSIGN` scope, not from client-side role guesses.

7. **AI output is advisory, never gating.** An LLM outage, timeout, or malformed response yields zero flags and must never block a submission.

---

## Working rules

- Remote: `https://gitlab.us.lmco.com/rms-prr-2023/ces-csr.git` (private; the group displays as **RMS-CES** but its path is `rms-prr-2023`). Default branch `main`, currently the only one — branching convention `TODO-VERIFY`.
- Smallest change that solves the problem. Check in before major changes.
- Update the affected living docs as part of every task.
- Push back on ideas that are technically problematic.
