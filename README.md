# SenditGo roadmap

[Current Gantt roadmap](https://melissa-frontend-holieninnovation.github.io/holien-milestones-site/) · [Archived roadmaps](https://melissa-frontend-holieninnovation.github.io/holien-milestones-site/archive/)

The root URL is the single current roadmap, retaining the compact typography, coloured lanes and release markers of V1.5. Older versions remain archived.

Each delivery feature has one row with visible **Start** and **Release / target** columns. The row shows design/scope, API readiness or a required-by date, implementation, code readiness, testing finish and release. Coloured segments follow stage dates. Blank readiness dates remain open.

Agreed targets are retained separately from conditional forecasts. Solid points have dated evidence or confirmation; forecast work is outlined or dashed. A forecast does not change a target, reserve a test session or record a test pass. Start dates describe the remaining-work plan unless explicitly labelled otherwise.

## Agreed targets and provisional forecast

| Agreed target | Delivery scope | Separate provisional forecast |
| --- | --- | --- |
| **11 December 2026** | Web V2 prototype; future-date assignment; fleet-filtered notifications; GA4 for Web and App | 11 December, subject to feature acceptance and release approval |
| **24 December 2026** | Web V2 theme and aesthetics, preserving existing behaviour | Shared controls on 8 January; page coverage on 19 February |
| **8 January 2027** | Order Management, order details, proof of delivery, lists and future planning | Principal packages on 19 February; remaining follow-ups on 5 March |
| **22 January 2027** | Create Order/import and manager-controlled redistribution | 19 March |
| **30 April 2027** | Web and Driver App V2 completion target | Currently identified full-scope forecast: **9 July 2027** |

These are provisional estimates, not revised commitments. They remain subject to readiness, acceptance and release approval. The target/forecast differences are visible so that the plan can be reviewed before dates are committed.

Delivery is every two weeks from 11 December. The 25 December window moves to **24 December** for this roadmap; later windows retain the original two-week sequence. The calendar extends through the latest forecast. **30 April is the completion target**, aligned with the fortnightly window. The February–April target plan is proposed, not capacity-validated. Later windows retain the separate baseline forecast until recalibration.

## Target delivery sequence

- December: visual migration and prototype validation.
- January: OM, Edit Order/direct POD, Create Order/import and manager-controlled redistribution.
- February: Route Planning, Roster Management and core Driver App workflow.
- March: Driver App navigation, scanning, POD, location, recovery and operational indicators.
- April: remaining V2 enhancements, integrated acceptance and staged rollout, targeting 30 April.

## Public scope

This repository contains generic feature descriptions and delivery dates. The private plan retains operational feedback, priority decisions, source links, task evidence and detailed estimates. The two views use the same feature dates. This public export excludes the private intake register and staffing model.

The prototype, aesthetic update and functional V2 increments are separate deliveries. Testing belongs to each feature; standalone QA session reservations are not shown as delivery bars. The existing website scope and recorded review date remain present, with no inferred website launch date.

## Update and verify

The public input is `roadmap/schedule.json`. A feature timeline checkpoint contains only `date`, `confidence` and a short public `note`. The `release` point is the conditional forecast; `targetRelease` is the agreed target. Do not add private identifiers, feedback text, task links, internal priorities or resource assumptions.

Run from the repository root:

```sh
python3 roadmap/build.py
python3 -m unittest discover -s roadmap
node --check roadmap/timeline.js
```

GitHub Pages serves the root of `main`. Check generated HTML/SVG parity, target/forecast differences, stage dates, filtering, deep links and archive links before publishing. The renderer expands the chart to include later feature releases.

All ten older versions remain under `archive/` with historical notices. Their original version URLs redirect to the current roadmap. They are not maintained as parallel schedules.
