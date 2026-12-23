# CSR Auditing — UI5-native mockup (`mockup-ui5/`)

Interactive client-demo mockup of the CSR Auditing Application built on **genuine
SAPUI5 1.108 controls** with the **sap_horizon** theme — the exact control set the
production freestyle apps (`checklist/`, `catalog/`) will use. It replaces the earlier
vanilla-HTML imitation in `mockup/` as the design reference.

## What it is / is not

| Real | Simulated |
|---|---|
| SAPUI5 1.108 runtime, sap.m + sap.ui.layout controls, Horizon theme | OData — a `JSONModel` over `data.js` stands in for `ZCSR_CHECKLIST_SRV` |
| Control inventory of the planned apps (see below) | Status changes happen client-side; the real app calls the service's function imports only |
| Verbatim catalog texts from the Q1 seed workbooks (`ZCSR_QCATALOG_seed_v0001.xlsx`) | Sign & Submit signature (server applies it in the real app) |
| Client mirror of the `ZCL_CSR_VALIDATION` rules (RESP_REQUIRED / NA_ALLOWED / ATTACH_MODE N·O·R) | AI triage findings are canned examples; advisory-only banner is real behavior |

No XML views and no Component.js — the app is built imperatively in one `app.js` so the
mockup stays a single self-contained folder. The production build (per
`ClaudeCode/PROMPT-build-frontend.md`) uses proper MVC; the **controls and layouts carry
over 1:1**.

## Run it

Serve the folder over HTTP (file:// won't work — UI5 loads modules via XHR):

```sh
cd mockup-ui5
python3 -m http.server 8080
# open http://localhost:8080/index.html
```

By default the bootstrap loads SAPUI5 **1.108.19** from `https://ui5.sap.com`.
Override with `?sdk=`:

- `?sdk=local` → `resources/sap-ui-core.js` (a local runtime copied next to index.html)
- `?sdk=/sap/public/bc/ui5_ui5/resources/sap-ui-core.js` → the FES 2022 runtime when
  hosted on the SAP box

## Screens

1. **Worklist** — KPI GenericTiles (live counts), cascading LOB → Segment ComboBox
   filters, responsive growing Table (ObjectIdentifier, ProgressIndicator, ObjectNumber
   AI-flag count, ObjectStatus status).
2. **Checklist detail (analyst)** — ObjectHeader; Instructions/Notes Panel (Section I
   texts); one Panel per procedure (Section P) with Show more/less requirement text,
   expandable Example, required TextArea (green = input, per the legacy worksheet),
   N/A Switch, UploadSet evidence (yellow = optional evidence); autosave hint;
   **Sign & Submit** with itemized MessagePopover of blockers — click an entry to jump
   to the field (ValueState.Error).
3. **Review queue** — StandardListItems sorted AI-flags-first; opening a Submitted item
   moves it to Under Review.
4. **Review detail** — signed banner, **AI pre-review findings** Panel (advisory-only
   strip, High/Medium/Low ObjectStatus), **Return to Analyst** (Dialog, note mandatory)
   / **Complete Review**.
5. **Admin** — status counts, Generate Q4 / Reassign stubs.
6. **Catalog** — versioned catalog (Released immutable / Draft editable), Release
   dialog with mandatory valid-from DatePicker.

## Files

- `index.html` — bootstrap (theme `sap_horizon`, libs `sap.m,sap.ui.layout`, `?sdk=` switch)
- `app.js` — the whole app, `sap.ui.define` module `zcsr/app`
- `data.js` — `window.ZCSR_DATA`: 24 catalog rows + 6 checklist instances from the seed workbooks
- `css/zcsr.css` — the only custom CSS: green/yellow legacy-worksheet color coding and comment strips

Verified headless (Playwright) against OpenUI5 1.108.19: full analyst flow
(blocked submit → fill → attach → sign), reviewer flow (queue → AI panel →
return-with-note blocking on empty note), Admin, Catalog — zero console errors.
