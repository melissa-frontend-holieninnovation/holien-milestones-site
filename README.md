# SenditGo roadmap

[Current Gantt roadmap](https://melissa-frontend-holieninnovation.github.io/holien-milestones-site/) · [Archived roadmaps](https://melissa-frontend-holieninnovation.github.io/holien-milestones-site/archive/)

## Current approved public view

The root `index.html` is the approved compact V1.5-style public roadmap, updated 11 December 2026. It is a self-contained bilingual HTML document with a single embedded public schedule (the application/json data element), five stage colours, monthly timeline, release markers, and date details on hover. Solid release markers represent actual or reported-live scoped releases, while outlined markers represent targets and forecasts. Unscheduled scope is kept separate from dated bars. No private ticket links or internal register are included.

For future updates, reconcile the embedded public schedule with the planning source while preserving the compact renderer, stage semantics and bilingual parity. Do not publish private source identifiers, internal ticket links, priority data or resource assumptions. Verify both languages and the exact published artifact.

**Migration boundary:** the older detailed renderer and its schedule in `roadmap/`, and `jira-milestones.svg`, are retained as legacy source/reference. They are not the current public presentation. Do not run the legacy build into the root or overwrite the approved compact view until its generator and tests have been migrated. All historical archives remain unchanged.

## Previous detailed renderer (historical documentation)

[Current Gantt roadmap](https://melissa-frontend-holieninnovation.github.io/holien-milestones-site/) · [Archived roadmaps](https://melissa-frontend-holieninnovation.github.io/holien-milestones-site/archive/)

The root URL is the single current roadmap, retaining the compact typography, coloured lanes and release markers of V1.5. Older versions remain archived.

Each delivery feature has one row with visible **Start** and **Release / target** columns. The row shows design/scope, API readiness or a required-by date, implementation, code readiness, testing finish and release. Coloured segments follow stage dates. Blank readiness dates remain open.

Agreed targets are retained separately from conditional forecasts. Solid points have dated evidence or confirmation; forecast work is outlined or dashed. A forecast does not change a target, reserve a test session or record a test pass. Start dates describe the remaining-work plan unless explicitly labelled otherwise.

## Target delivery plan

All planned Web and Driver App V2 features target completion by **30 April 2027**. The dated feature stages are accelerated target allocations, not capacity-validated commitments. Actual checkpoints are preserved; API required-by dates are not readiness evidence. Earlier estimates are superseded as the active schedule.

| Target cycle | Scope |
| --- | --- |
| 2026-12-11 · Agreed target | Web V2 prototype, future-date assignment, fleet notifications and GA4 |
| 2026-12-24 · Agreed target | Web V2 theme and aesthetics |
| 2027-01-08 · Agreed target | Order Management, order details, proof of delivery, lists and future planning |
| 2027-01-22 · Agreed target | Create Order and import; manager-controlled order redistribution |
| 2027-02-05 · Readiness checkpoint | Release checkpoint |
| 2027-02-19 · Agreed target | Route Planning and Roster Management; Core driver journey |
| 2027-03-05 · Agreed target | Product scan feedback; Driver support contacts; Driver navigation and location |
| 2027-03-19 · Agreed target | Scanning and proof recovery; Continue at another eligible stop; Operational completion indicators |
| 2027-04-02 · Agreed target | Driver tutorial and guided practice; Fleet Web navigation |
| 2027-04-16 · Agreed target | Continuous lists; Management list sorting and filtering; Role templates and permissions |
| 2027-04-30 · Completion target | Integrated V2 rollout |

Testing is included within each feature. Final integrated acceptance and staged rollout occupy the 19–30 April target window. Readiness, accepted scope and approval are still required. The website's independent launch approval and unresolved scope remain undated.

## Public scope

This repository contains generic feature descriptions and delivery dates. The private plan retains operational feedback, priority decisions, source links, task evidence and detailed estimates. The two views use the same feature dates. This public export excludes the private intake register and staffing model.

The prototype, aesthetic update and functional V2 increments are separate deliveries. Testing belongs to each feature; standalone QA session reservations are not shown as delivery bars. The existing website scope and recorded review date remain present, with no inferred website launch date.

## Update and verify

Historical only: the superseded detailed renderer used `roadmap/schedule.json`. The current input is the embedded JSON in root `index.html`. A feature timeline checkpoint contains only `date`, `confidence` and a short public `note`. The `release` point is the active planned release (Target or Forecast confidence); `targetRelease` records the target. Never infer actual readiness or release approval from a planned date. Do not add private identifiers, feedback text, task links, internal priorities or resource assumptions.

The following commands apply only to the historical renderer; do not execute the legacy build into the current root:

```sh
python3 roadmap/build.py
python3 -m unittest discover -s roadmap
node --check roadmap/timeline.js
```

GitHub Pages serves the root of `main`. Verify compact renderer topology, bilingual text, exact feature IDs and stage dates, approved versus forecast markers, privacy, and the deployed SHA before publishing. The 11 Dec compact view retains all 48 feature records; the legacy SVG is historical, not a competing current schedule.

All ten older versions remain under `archive/` with historical notices. Their original version URLs redirect to the current roadmap. They are not maintained as parallel schedules.
