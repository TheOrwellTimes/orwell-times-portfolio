# The Orwell Times | Engineering Portfolio

**I built The Orwell Times for iOS, Android, and the web.** This portfolio
shows how the app handles incomplete public records, upstream limits, and
local planning data. It contains selected engineering samples, not the full
application source or deployment history.

**[Open the interactive portfolio demo](https://theorwelltimes.github.io/orwell-times-portfolio/)**
| [Try the live product](https://theorwelltimes.com/the-party.html)
| [Architecture](docs/architecture.md)
| [Engineering decisions](docs/engineering-notes.md)
| [Selected code](src/)

## What To Look At

| Engineering problem | Approach | Selected implementation |
| --- | --- | --- |
| An upstream API slows down or exhausts its quota | Shared cooldown, bounded queue, injected clocks and deterministic tests | [Upstream gate](src/upstream-gate.mjs) |
| Missing records could be mistaken for zero | Match exact IDs and reporting periods; keep incomplete coverage unknown | [Coverage model](src/coverage.mjs) |
| Projections could be confused with completed actions | Integer minor units, separate annual scenarios, reversible reports | [Local ledger](src/ledger.mjs) |
| Native screens must explain loading and failure | Explicit loading, ready, partial and unavailable states | [UIKit](samples/ios/LoadingStateView.swift) / [Compose](samples/android/LoadingStateCard.kt) |

These samples are adapted and reduced from application patterns so they can
be reviewed and tested without production credentials or the private codebase.
The native files illustrate integration patterns; they are not complete apps.

## Interactive Demo

The [hosted demo](https://theorwelltimes.github.io/orwell-times-portfolio/) lets reviewers change evidence coverage,
simulate source failures, switch themes and compare completed amounts with
annual scenarios. **All demo records and amounts are synthetic.** No production
API, account, key, analytics service or financial connection is used.

Run it locally:

```sh
npm test
npm run audit:public
npm run demo
```

Open the localhost address printed by the demo server. The static `docs/`
folder can also be hosted with GitHub Pages; no build step is required.

## Product Screenshots

The actual shared application UI, rendered with synthetic QA figures. These
are test screenshots, not a person's spending records.

| Desktop / Light | Phone / Dark |
| --- | --- |
| ![Shared application dashboard in light mode with synthetic QA amounts](docs/assets/app-light.png) | ![Shared application dashboard in dark mode with synthetic QA amounts](docs/assets/app-dark.png) |

## Architecture At A Glance

![High-level client, service and data-boundary architecture](docs/assets/architecture.svg)

The production product combines native UIKit and Compose navigation with
shared web-based research tools and a Node.js backend. Upstream public records
are validated, dated and cached. Selected personal planning data stays on the
device. The standalone demo has no connection to that backend.

## Review Notes

- Dependency-free Node tests cover the selected JavaScript samples.
- Exact identity, coverage limits, failed upstreams, duplicates and reversals
  are tested rather than hidden behind a successful happy-path screenshot.
- Accessibility uses semantic controls, explicit state text and readable
  light/dark themes; no essential status is conveyed by color alone.
- No traffic, uptime, revenue or performance numbers are claimed here.
- The full app remains private. Production services, signing material, user
  data, private contact details and the original Git history are not included.

See the [publication checklist](docs/publication-review.md) for the privacy
boundary and the [scope statement](docs/scope.md) for what is intentionally
outside this portfolio. No additional open-source license is included.
