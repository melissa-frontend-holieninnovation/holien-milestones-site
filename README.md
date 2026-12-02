# SenditGo roadmap

[Current Gantt roadmap](https://melissa-frontend-holieninnovation.github.io/holien-milestones-site/) · [Archived roadmaps](https://melissa-frontend-holieninnovation.github.io/holien-milestones-site/archive/)

The root URL is the single current roadmap. It uses the compact bars, coloured lanes and release markers of V1.5 with the current SenditGo scope and December 2026–May 2027 planning window. V1.5's historical portfolio scope and dates are archived.

The chart displays the remaining stage of each delivery package. Solid bars are booked work; dashed bars are proposed reservations, forecasts or targets. A reserved test window is not a promised completion date. Undated decisions, the ordered priority queue and completed history remain searchable in the feature register. Source urgency, planning priority and engineering priority stay separate.

Several AU reports share one implementation or acceptance package. Their source records link to that package rather than creating duplicate capacity. Queue ordering uses the original submission timestamps, with the explicitly protected roster UX opportunity and current incident follow-up explained in the records.

## Delivery plan and cadence

| Planned delivery | Scope |
| --- | --- |
| **11 December 2026** | Web V2 prototype; assigning orders to a future date; notifications filtered by fleet; GA4 for App and Web |
| **24 December 2026** | Web V2 theme and aesthetic updates, retaining existing behaviour |
| **8 January 2027** | Order Management, Edit Order/direct POD and Orders/Run Sheets list behaviour, with distinct readiness gates |
| **22 January 2027** | Create Order/Create-Import and manager-controlled Order Redistribution / Express Dispatch, with equal P1 planning priority |

Delivery is fortnightly from 11 December. The 25 December cycle is explicitly moved to **24 December**; subsequent dates remain 8/22 January, 5/19 February, 5/19 March, 2/16/30 April and 14/28 May. **31 May is a separate business target**, not a release-cycle date. Later cycle scope still needs allocation.

The current QA workbook (version 4, 2 December) retains its booked platform work through 9 December, then 10–11 December preparation. These bookings and existing accepted results are not restarted by the calendar correction. Proposed Insight, Driver Reporting and OM acceptance reservations on 14–15, 16–17 and 18–23 December remain unbooked timeboxes, not guaranteed completion. The OM reservation supports the 8 January release.

The approved look-only migration estimate is approximately **24.5 agent-days**. The 24 December delivery target supersedes the old January–March reservation, but accepted progress, remaining effort and independent-QA coverage still need reconciliation. No parallel Web/App engineer or completed effort is invented. Exact theme and January OM implementation/acceptance slots remain open against the user-set dates.

The **8 January OM** scope comprises the existing concurrency/lock/selection integration, the agreed V2 List/Map increment, active-driver/future-shift handling, Edit Order/direct POD and the Orders/Run Sheet list slice. **Create Order/Create-Import and manager-controlled Order Redistribution / Express Dispatch are planned for 22 January**, the next biweekly release, with equal P1 planning priority. Their earlier contract/readback checkpoints remain in place; implementation and independent acceptance slots remain to be allocated. Existing released work is a baseline, not a new build. Unresolved business/API rules remain blockers; other management lists, cash/sample/new-SKU decisions, rewards and driver self-redistribution are not silently added.

The old March/April OM reservation is superseded. Its derived April/May Route/Roster slots are withdrawn for reforecasting, while scope and dependencies remain. Remaining App implementation, full integration and UAT still require allocation within the shared Melissa + AI capacity.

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
