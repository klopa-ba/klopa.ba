# 16 · Gap analysis and conclusions

The table counts the 469 inventory entries. The 27 configuration checks in 22 are a separate follow-up covering combinations of those features.

| Scope | Total | Complete | Partial | Mock only | Broken | Missing | Duplicate | Not required |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Customer | 127 | 7 | 92 | 6 | 1 | 15 | 3 | 3 |
| Business | 204 | 4 | 157 | 3 | 0 | 40 | 0 | 0 |
| Admin | 117 | 0 | 69 | 4 | 0 | 43 | 1 | 0 |
| Shared | 21 | 0 | 5 | 1 | 4 | 10 | 0 | 1 |

## Decision record

| Question | Finding or recommendation | Evidence |
| --- | --- | --- |
| 1 Existing | Discovery, menus, cash checkout, tracking, table orders, booking, staff boards, reports, plans, CRM and marketing share seeded state | 01–05 |
| 2 Missing | Branch tenancy, real identity, verified payments, incident and remedy handling, external messaging and trusted storage | 02, 10, README:277–283 |
| 3 Incomplete or broken | Stale stock error, unconfirmed reprice, invalid route crash, assumed cash and moving history | 10, 19 |
| 4 Visual or simulated | Scan frame uses a picker, Google selects demo identity, email challenge is local, booking notices are recorded only, invoice sent and paid are local flags. QR drawing and print actions do exist | dinein:5, signin:16–28, modules:98, invoices:23–27 |
| 5 Excess complexity | Multiple status shortcuts, campaign placement controls, message credits, loyalty fraud dashboards and custom pricing before core recovery | 04–05, 08 |
| 6 Missing screens | Branch and staff access, approval evidence, draft publication, changed cart, unpaid handoff, dispute and refund, incident and privacy queues | 09, 17 |
| 7 Missing journeys | Secure merchant activation through first sale, simultaneous checkout recovery, cash return, failed delivery, booking amendment and visit revocation | 07, 11 |
| 8 Connected views | Yes within a shared demo. No independent authenticated clients, atomic coordination or delivery guarantee | app:80, store:13, 19 |
| 9 Permissions | Presentation roles and loyalty PINs are insufficient. Use scoped grants | 06 |
| 10 Logic inconsistencies | Manual minimum warning versus online block, service completion versus payment, derived versus persisted holds, date shifting versus real invoices | 04, 08, 10 |
| 11 Exposure | Tenant leakage, lost writes, replayable table entry, inaccurate cash, duplicate handling and operational outages | 10, 14 |
| 12 Mockup exit | Demonstrate failures, financial outcomes and role boundaries on the critical journeys | 17 |
| 13 Functional demo | Seeded two-tenant cash pickup with approval, published menu, versioned checkout, kitchen, collection and oversight | 18 |
| 14 Defer | Advanced revenue models, loyalty, ads, geofleet, cards, floor plan and integrations. Release QR and reservations only after their safety gates | 02, 18 |
| 15 Stack | Typed modular monolith, PostgreSQL, role-based web interfaces and an outbox worker | 15 |
| 16 Decisions | Seller, commercial terms, branch scope, intake rules, tender, dispute ownership, booking inventory and QR presence | 21 |
| 17 Blueprint | Useful discovery reference. Requires significant improvements before specification freeze | 00, 20 |

## What would change the recommendation

Approve the unresolved P0 decisions, run the M1 scenarios and attach observed outcomes. Re-score the same gates. Architecture and security preparation require separate implementation evidence. Moving an untested button into another view earns no credit.
