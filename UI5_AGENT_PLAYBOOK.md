# CSR Auditing Application UI5 Playbook — OData **V2**, freestyle, on-premise

**Purpose:** Frontend patterns for AI agents working in this repo. Read `AGENT_ONBOARDING.md` first.
**Stack:** Freestyle SAPUI5, manifest-first, `sap.ui.model.odata.v2.ODataModel` with batch on. App id `zcsr.checklist` (tech spec §7.2). Theme, UI5 version and shell control: `TODO-VERIFY`.
**Last Updated:** 2026-08-07 — living doc.

> ⚠️ **This app is OData V2.** If you are about to write `bindContext()`, `requestObject()`, `autoExpandSelect`, `$auto` groups or bound actions — stop. This project uses `read()` / `create()` / `update()` / `createEntry()` / `createKey()` / `submitChanges()` and `/Date(ms)/` payloads. Verify the actual UI5 version with `sap.ui.version` on the dev system once one exists; do not pin from memory.

> ⚠️ **Nothing here has been observed in code — there is no code.** Every pattern below is *prescribed* from `docs/source/CSR_Technical_Specification.docx` §7.2 and the functional requirements, not extracted from a working app. When the first views land, rewrite each section to describe what the code actually does and delete anything that did not survive contact with the build.

---

## 1. Bootstrap & Dev Loop

**There is no dev loop yet.** No `package.json`, no `webapp/`, no `ui5.yaml`, no local run. An agent cannot verify runtime behaviour, cannot build, and cannot lint. Do not claim otherwise.

**Do not write `index.html` or `manifest.json` until the OData service URI and BSP application name are confirmed on-system.** Neither is stated in any source document (`AGENT_ONBOARDING.md` §6 item 7). A manifest with a plausible-but-guessed `uri` is worse than no manifest — it looks verified, gets copied, and takes months to catch.

### Deployment (intended)

Deploy via `/UI5/UI5_REPOSITORY_LOAD` to the FES 2022 hub, package `ZCSR`, with a tile registered in the launchpad catalog. Transport, host and client: `TODO-VERIFY`.

---

## 2. Manifest & Model

When the manifest is written:

- **Create the OData model in `manifest.json`, not in `Component.js`.** Pick one. Doing both yields two model instances and a class of bugs where a write goes to the model the view is not bound to.
- **`useBatch: true`.** The detail view fans out header + items + attachments + reviews + AI flags; batching keeps that to one round trip. The spec assumes batch is on.
- **`refreshAfterChange`** — decide deliberately. Autosave issues a `MERGE` on every debounced item change; a blanket refresh after each one will make a long checklist feel heavy.
- The service is expected to be **exclusive to this app**, not shared with the sibling CES apps. Confirm before widening anything — `TODO-VERIFY`.

### Named models

| Name | Type | Created in | Holds |
|---|---|---|---|
| (default) | `v2.ODataModel` | `manifest.json` | The `ZCSR_CHECKLIST` service |
| `i18n` | `ResourceModel` | `manifest.json` | Texts |
| `view` / `ui` | `JSONModel` | per-controller | Transient UI state — busy flags, edit mode, validation message list |

**The single property that gates admin-only UI comes from the backend, never from a client-side role check.** Administrator capability (reassign, catalog maintenance, `GenerateInstances`) must be surfaced as a backend-supplied flag on the header or a dedicated read. Do not read the user's roles in the browser and branch on them — `sap.ushell` user identity is display-and-payload only.

---

## 3. Data Access Patterns

### Reading a checklist

One read with `$expand`, not five reads:

```javascript
var sPath = this.getModel().createKey("/ChecklistHeaderSet", { HeaderGuid: sGuid });
this.getModel().read(sPath, {
    urlParameters: { "$expand": "ToItems,ToAttachments,ToReviews,ToAiFlags" },
    success: function (oData) { /* ... */ },
    error:   function (oError) { /* ... */ }
});
```

Navigation properties are `ToItems`, `ToAttachments`, `ToReviews`, `ToAiFlags` (tech spec §6.2). `ChecklistItem` also carries `ToAttachments` for per-question evidence.

### Autosave

Debounced `MERGE` on item change, ~2 s idle (tech spec §7.2). Send only the changed properties — a full `update()` on `ChecklistItemSet` will overwrite `ValidState` and the audit fields the server owns.

### Status changes — function imports only

Every state transition goes through a function import. **The UI must never set `Status` via a property update**; the server owns the transition matrix and will reject illegal moves as a business exception.

```javascript
this.getModel().callFunction("/SubmitChecklist", {
    method: "POST",
    urlParameters: { HeaderGuid: sGuid },
    success: function (oData) { /* submitted */ },
    error:   function (oError) { /* itemized validation failures — see below */ }
});
```

`SubmitChecklist`, `StartReview`, `CompleteReview`, `ReassignChecklist`, `GenerateInstances`, `TriggerAiTriage`, `ExportEvidence` (tech spec §6.4).

### Error handling — the itemized "what's missing" display

This is the app's headline UX promise (FR-7, PRD §7 "Tell me what's missing"), and it constrains the frontend concretely.

`SubmitChecklist` returns **all** validation failures in a single response: a leading message plus a details collection, raised server-side as `/IWBEP/CX_MPC_BUSI_EXCEPTION` with a message container (tech spec §6.5). The UI parses that details collection and maps each entry to its `QuestionId` through `sap.ui.core.MessageManager`, so every failing field lights up at once.

**Do not** show only the leading message, and **do not** re-run submission field-by-field to discover failures — the server already returned them all. A generic "form incomplete" toast is a requirements violation, not a styling choice.

### Dates

Wire format is `/Date(ms)/` — normal for V2, not legacy. Backend timestamps are `TIMESTAMPL` in **UTC**; conversion to the user's timezone happens in the UI layer only (tech spec §1). Never send a locally-formatted date string back.

### Attachments

`AttachmentSet` is a **media entity** (tech spec §6.3). Upload with `sap.m.UploadSet` against the media entity: `POST` with a slug header carrying `HeaderGuid` / `QuestionId` / filename; the backend computes the SHA-256 and writes the metadata. Download returns the original bytes with the original MIME type and `Content-Disposition` filename — byte-identical round trip, which external auditor upload depends on. Delete is a soft delete; the row stays for the audit trail.

CSRF token handling is the standard V2 model behaviour — do not hand-roll it.

---

## 4. UI Patterns

Four views are specified (tech spec §7.2):

| View | Purpose |
|---|---|
| `Worklist` | Role-aware list of the user's checklists |
| `ChecklistDetail` | Sectioned form; colour semantics via formatter → CSS classes |
| `ReviewQueue` | Submitted checklists sorted by AI flag severity |
| `AdminBoard` | Status matrix across scopes, reassign action |

### Colour semantics — formatter to CSS class, never inline

FR-2 requires preserving the green / yellow / comment field language analysts already know from the spreadsheets. Map `Inptype` (`I` / `A` / `C`) to a CSS class in a formatter and style it in the app's stylesheet. Do not set colours inline in XML and do not encode the meaning in more than one place.

> **What the colours mean is not settled.** `AGENT_ONBOARDING.md` §6 item 3: the spec treats yellow/`A` as submission-blocking, the source workbooks call the same column "Optional Attachments". Until that is decided, do not build required-field indicators on top of `A`.

### Row actions

Bind enablement to backend-supplied state — the header `Status` and the user's scope — not to a client-side role guess. Rendering decisions in a formatter (icon, colour, severity state) are fine; permission decisions are not.

### Dialogs

Load with `Fragment.load`, keep a single instance per controller, and destroy on close. Attaching a fragment to the view without destroying it leaks a dialog per navigation.

### i18n

Every user-visible string goes through `i18n`. A key added to one bundle and not the others is an incomplete change. Shipped locales: `TODO-VERIFY` — decide before the first view.

---

## 5. The `sap.ushell` Guard

Standalone runs have no FLP; production runs inside it. **Guard every ushell access:**

```javascript
var oUser;
try {
    if (sap.ushell && sap.ushell.Container && sap.ushell.Container.getService) {
        var oUserInfo = sap.ushell.Container.getService('UserInfo');
        oUser = oUserInfo && oUserInfo.getUser ? oUserInfo.getUser() : null;
    }
} catch (oErr) { /* standalone */ }
if (!oUser) {
    oUser = { getId: function () { return "LOCAL_USER"; },
              getFullName: function () { return "Local User"; } };
}
```

**Also guard the boot path.** If the router is initialized from a service callback, it must initialize on **both** success and error — otherwise any failure leaves the app blank with no message. The V2 gotcha: the option is `error`, not `fail`; a callback named `fail` is never invoked and the error path silently never runs.

User identity in the client is display-and-payload only. **Authorization is server-side** — two-layered, per tech spec §5: `AUTHORITY-CHECK` on `Z_CSR_CHK` guards every create/update/action, and `GET_ENTITYSET` inner-joins `ZCSR_ASSIGN` so unauthorized rows never leave the database. The client filters nothing for security.

### Reminder deep links

Reminder e-mails carry a deep link to the tile with `HeaderGuid` in the URL hash (FR-20, tech spec §7). The routing pattern for `ChecklistDetail` must accept that GUID, and the controller must handle the case where the target checklist is outside the recipient's scope — the server will return nothing, and the view must say so rather than sit blank.

---

## 6. House Style

Conventions are not yet established by code. Set them with the first commit and record them here:

- Strict mode in every controller; `sap.ui.define` with named dependencies.
- Hungarian-ish UI5 prefixes (`o` object, `s` string, `b` boolean, `a` array) — the house convention across the sibling CES repos.
- Formatters in a single `model/formatter.js`, mixed into controllers — one location, referenced not duplicated.
- **Busy indicator discipline:** every `setBusy(true)` needs a matching `setBusy(false)` in **both** the success and the error callback. A busy dialog left up by an unhandled error is indistinguishable from a hang.
- Logging through `sap/base/Log`, not `console`.

### Do not

- Do not hardcode the service URI, BSP name, or any transport number anywhere.
- Do not build a mock-data path alongside the real model.
- Do not patch generated control DOM ids — they are not a stable contract.
- Do not commit certificate bypasses or proxy credentials.
- Do not implement any business rule the server is specified to own: validation, status transitions, signature capture, or scope filtering.

---

## 7. Agent Workflow

1. Read `AGENT_ONBOARDING.md`, this playbook, and the relevant section of the source spec in `docs/source/`. Check §6 — your "bug" may already be a known specification conflict.
2. Confirm the change does not need a backend or service change. If the service lacks something, say so; do not work around it client-side.
3. Implement the smallest change.
4. Walk the checklist in Onboarding §7. Report what you verified **and what you could not** — which, until there is a build, is nearly everything at runtime.
5. Update the affected docs. State anything needing on-system action (transport, FLP content, service change).
