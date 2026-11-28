# Architecture

This is an intentionally high-level system view. It omits production hosts,
service addresses, authentication configuration, resource IDs and private
deployment details.

```mermaid
flowchart TD
    I[iOS - UIKit] --> S[Shared research interface]
    A[Android - Compose] --> S
    W[Responsive web] --> S
    S --> B[Node.js service boundary]
    B --> V[Identity and coverage validation]
    B --> Q[Bounded upstream requests and cooldown]
    V --> C[Dated cache and saved editions]
    Q --> P[Official public-record providers]
    S --> L[Device-local planning data]
    P --> V
```

## Responsibilities

**Native clients:** platform navigation, accessibility, theme integration and
availability-aware use of system APIs. Native source samples in this repository
show a small loading-state pattern, not the complete app.

**Shared interface:** comparable data presentation across the web and embedded
native tools. It differentiates loading, saved, unavailable, partial and verified
results. It never labels missing coverage as a confirmed zero.

**Service boundary:** validates requests and identities, limits request fan-out,
retains dated records and exposes explicit source status. Credentials belong on
the service side and are not present in this showcase.

**Data boundary:** official records are evidence with a reporting period, not a
guarantee of completeness. A payment to a campaign and independent spending about
a candidate are different relationships. A filing date is not a retrieval date.

**Local planning:** completed self-reported actions, reversals and hypothetical
annual scenarios remain separate. Local persistence is not a claim of encrypted
storage. This demo uses only in-memory synthetic values and stores no personal
records.

## What The Demo Actually Runs

The static demo imports the same small coverage, ledger and gate modules tested
in this repository. Its source controls pass synthetic HTTP responses through
the gate with a synthetic clock; no external API is used.
