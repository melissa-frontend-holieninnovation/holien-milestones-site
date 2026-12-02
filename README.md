# SenditGo roadmap

[Current Gantt roadmap](https://melissa-frontend-holieninnovation.github.io/holien-milestones-site/) · [Archived roadmaps](https://melissa-frontend-holieninnovation.github.io/holien-milestones-site/archive/)

The root URL is the single current roadmap. It uses the compact bars, coloured lanes and release markers of V1.5 with the current SenditGo scope and December 2026–May 2027 planning window. V1.5's historical portfolio scope and dates are archived.

The chart displays the remaining stage of each delivery package. Solid bars are booked work; dashed bars are proposed reservations, forecasts or targets. A reserved test window is not a promised completion date. Undated decisions, the ordered priority queue and completed history remain searchable in the feature register. Source urgency, planning priority and engineering priority stay separate.

Several AU reports share one implementation or acceptance package. Their source records link to that package rather than creating duplicate capacity. Queue ordering uses the original submission timestamps, with the explicitly protected roster UX opportunity and current incident follow-up explained in the records.

## Scheduling basis

The current QA workbook, version 4 updated 2 December at 14:00 Taipei, books 33 remaining half-day platform slots through 9 December. It assumes three concurrent execution streams with shared human steps and has no spare buffer. The 32 AU Gap Test cases concern future-date and Notification Centre behaviour only; they do not include all OM, GPS or P0 acceptance. The newer 14:40 engineering update is used for build and export readiness.

| Window | Meaning |
| --- | --- |
| 2 Dec afternoon–7 Dec morning | Booked Web AU Gap Tests for the two named features |
| 2–8 Dec | Remaining booked iOS and Android analytics checks, subject to exact build/device readiness |
| 7 Dec afternoon–8 Dec | Booked Web analytics verification |
| 3–9 Dec | Daily export reconciliation; preserve scoped checks already accepted |
| 9 Dec | Eligible fix retests, results consolidation and the candidate scope freeze |
| 10–11 Dec | Release preparation and conditional approval of accepted scope |
| 14–15 / 16–17 / 18–23 Dec | Proposed shared-QA reservations for Insight, Driver Reporting and coordinated OM acceptance respectively |
| 24 Dec–3 Jan | No staffed delivery assumed without confirmed coverage |
| 4–7 / 11–12 / 13–15 Jan | Proposed driver, account/roster and completion field-verification reservations |

New acceptance reservations are timeboxes, not effort estimates or team commitments. Active critical incidents require immediate triage and explicit displacement of lower-priority booked work. Ordinary Web regression has no allocation in the current December workbook. No source ticket, priority queue or QA workbook was changed by this roadmap.

The long-range baseline uses the confirmed shared Melissa + AI implementation capacity for Web and Driver App. No parallel App implementation stream is allocated. The visual plan has a sourced total of approximately 24.5 agent-days plus soak. With zero unverified December progress credited, 31 staffed weekdays at 80% usable capacity from 4 January reach 22 February; proposed parity/soak follows 23 February–2 March. The remaining 20% is maintenance capacity, not another full-time product stream.

Later Web package lengths preserve provisional planning budgets, with implementation and independent acceptance in sequence. Company leave and actual remaining effort are unconfirmed. The calendar conservatively accounts for relevant Taiwan and AU holiday availability; it does not assert HOLIEN's attendance policy. App core, proof, guidance, full-scope integration and independent UAT remain ordered but capacity-unallocated. May is a business target requiring a bounded accepted manifest, not a promised full Web/App rollout.

## Current scope

The initial Web V2 foundation combines the shared design system, reusable components and compatible structural changes using existing APIs. Order Management, Roster and Route Planning retain their V1 workflows initially; larger workflow and API changes follow incrementally. Direct POD access is tracked with existing order work. The route-preview API remains available while the V2 preview UI stays hidden.

Individual Web prototype reviews are planned for mid-December, followed by the App IA review in the following week; participant bookings remain open. Driver App prototype testing has no agreed date. Year-end prototype readiness is a target. App operational indicators and completion tracking are in scope; points and rewards are deferred. Driver self-redistribution is a decision to review, separate from manager-controlled Express Dispatch. Automatic GPS coverage remains subject to technical review and the battery/POD trade-off.

The Edit Order scope includes recipient details and existing-SKU quantities under lifecycle rules, with the existing Run Sheet entry retained. Precise status/field eligibility, ERP overwrite behaviour, route/ETA effects and App consistency remain decision gates. Completed-order POD visibility does not authorise completed-order editing. Cash collection, sample deliveries and ERP-absent SKU handling are separate open decisions; no new SKU or ERP write-back is implied.

## Update the roadmap

The public input is `roadmap/schedule.json`. Export it from the maintained schedule using the stakeholder field allowlist, then run the following commands from the repository root.

```sh
python3 roadmap/build.py
python3 -m unittest discover -s roadmap
```

GitHub Pages serves the root of `main`. Update that stable URL rather than publishing another active version. Check the generated HTML, SVG, public input, archive links and browser behaviour before publishing. Keep private ticket links and evidence out of the public files.

## Archived timelines

All ten earlier published versions are retained under `archive/`, with a visible historical-snapshot notice. Their original version URLs redirect to the current roadmap. The archived files preserve their original scope and dates; they are not maintained as parallel delivery plans. Underlying delivery records and evidence remain intact.
