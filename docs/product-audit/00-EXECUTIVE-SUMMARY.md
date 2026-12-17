# KLOPA · Development readiness

**Updated product direction.** Start with the [partner walkthrough](partners.html), section 22 for the 27 modular requirements and section 23 for the calculations. Every shop chooses marketplace or direct link only. Admin sets up services with the owner. Menu, bookings, table ordering, pickup and delivery work independently. Waiter, kitchen and driver screens are optional and start off. The score below applies to the original prototype.

**52/100 · REQUIRES SIGNIFICANT IMPROVEMENTS**

17 December 2026 · source 987691c · interactive presentation prototype for Bosnia and Herzegovina

KLOPA demonstrates the customer, merchant and operator experience well enough for a guided pilot design review. It is not ready to serve as the complete blueprint for a live marketplace. A customer can place an order, a merchant can advance it and an administrator can find it. All three use the same browser state. This proves a local handoff. It gives no evidence of secure access between independent businesses.

## What to do first

1. Agree who sells, collects, issues a receipt, handles disputes and owns each branch. Confirm the proposed pilot in 21.
2. Prototype a changed-price review, unavailable items, explicit cash collection, lost connection and access denied. A controlled checkout accepted a 10 → 12 KM change without confirmation. One completed delivery counted as paid with no collection timestamp (10, 19).
3. Rehearse a complete cash pickup shift with two tenants and conflicting staff actions. Then build one seeded demonstration with real identity, server checks and transactional records.
4. Add merchant delivery, support, compliance and recovery controls before commercial use. Gate QR and reservations independently. Delay advanced advertising, loyalty, card payments and fleet operations.

## Readiness calculation

This measures the existing prototype as a specification, before these recommendations. Each dimension has five observable criteria, equally weighted at 20. Award credit only for the stated evidence, which can be code or an executed check as labeled. Missing and unverified criteria receive zero. Overall = 26 passed out of 50 × 100 = 52. These are judgment-based criteria, not probability, development effort or a percentage of production code. A failed identity, isolation, financial integrity or safe-order gate blocks release regardless of average.

| Dimension | Score / 100 | Credited criteria with section evidence | Unmet or unverified |
| --- | --- | --- | --- |
| Customer application | 80 | Discovery and search exercised (19), Cart to reference exercised (19), Pickup cancellation exercised (19), Booking submission and cancellation exercised (19) | Safe price and stock reconfirmation (10) |
| Business application | 60 | Live acceptance to completion (19), Menu editing rules (04), Table cash settlement (19) | Branch-specific grants (06), Explicit delivery cash proof (10) |
| Admin application | 60 | Order lookup visibility (19), Application decision logic (05), Catalog duplicate checks (05) | Privileged access audit (06), Reconciled invoice settlement (05) |
| Functional completeness | 60 | Member ordering (19), Guest table ticket (19), Reservation request (19) | Verified onboarding (04), End-to-end remedy and refund (05) |
| UX/UI completeness | 60 | Shared visual system (09), Sampled widths without page overflow (19), Validation and confirmation patterns (09) | Keyboard journey verified (09), Offline and expired-session recovery (09) |
| Workflow completeness | 60 | Delivery handoff across views (19), Pickup cancellation (19), Guest order through settlement via helpers (19) | Booking modification without capacity loss (07), Suspension with obligation queue (07) |
| Business logic | 40 | Shared pricing function (10), Channel-specific next step (08) | Atomic revalidation (10), Enforced transition guard (08), Independent cash ledger (10) |
| Technical architecture preparation | 40 | Domain and view separation (01), Identifiable shared persistence seam (01) | Executable API boundary (13), Automated release tests (19), Deployment and monitoring definition in source (01) |
| Database preparation | 40 | Connected seeded entities (01), Order line snapshots and history (10) | Tenant foreign keys (12), Transaction constraints (12), Migration and recovery proof (10) |
| Security preparation | 20 | Some local ownership checks (ordering.js line 104) | Verified identity (06), Server branch policy (06), Tamper-resistant privileged log (14), Revocable table grants (10) |
| Overall development readiness | 52 | Equal mean of ten dimensions | Gates still apply |

## How to use the audit

Open index.html for interactive filtering and the full reading set. 01–05 locate capabilities. 06–11 explain boundaries and failures. 12–15 are proposals. 16 answers the product questions. 17–21 contain the next work, tests, gates and decisions. The inventory has 469 scoped rows, including 11 narrowly completed demo interactions, 323 partial, 14 simulated, 5 broken, 108 missing, 4 repeated and 4 excluded. Several rows describe different consequences of the same underlying problem. The long checklist is not a launch commitment.

No application files, dependencies or infrastructure were changed. No production, multi-device, legal or accessibility certification was performed.
