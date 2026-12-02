# HOLIEN milestones

[Current SenditGo delivery roadmap](https://melissa-frontend-holieninnovation.github.io/holien-milestones-site/) · [December planning snapshot](https://melissa-frontend-holieninnovation.github.io/holien-milestones-site/v1.9/) · [September portfolio](https://melissa-frontend-holieninnovation.github.io/holien-milestones-site/v1.5/)

The current plan runs through May 2027. Monthly and weekly views share the same dates. Select a lane, release package and feature for its scope, status and dependencies. The AU queue orders comparable requests by their original submission time. Release gates distinguish targets and forecasts from completed activity.

## Update the roadmap

The public input is `roadmap/schedule.json`. Export it from the maintained schedule using the stakeholder field allowlist, then run the following commands from the repository root.

```sh
python3 roadmap/build.py
python3 -m unittest discover -s roadmap
```

GitHub Pages serves the root of `main`. Check the generated HTML, SVG, public input, dated snapshots and browser requests before publishing. Increment the permalink when opening a new planning revision.

## Earlier timelines

Versions 1.6–1.8 retain the November-to-March planning snapshots. Versions 1.2–1.5 and the legacy v3 alias retain the earlier portfolio timelines. The dates in those archives reflect their original planning period.
