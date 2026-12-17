# 18 · Delivery roadmap

**Product review comes first.** Demonstrate each service independently in M1, using the sequence in 22. Later timings are proposed build order only. Scope security implementation after product review and before live use.

These stages are ordered by dependencies. Dates and budget remain open. Use inventory IDs as traceable acceptance checks within a smaller number of work packages.

| Milestone | Scope and sequence | Evidence required to leave |
| --- | --- | --- |
| M1 · Complete interactive mockup | Product and operations decide D1–D6. Execute 17 in order, include all core error branches and label future services | Signed scripts, accessibility observations, decision log and explicit exclusions. No production promises |
| M2 · Functional demo | Build all P0 foundations and a narrow cash pickup slice on real authentication, API and database with synthetic fixtures | Independent sessions for two tenants, one cashier and one customer. Negative access, recovery and ledger tests pass in CI. No real customers |
| M3 · Commercial MVP | Finish P1, harden cash pickup and merchant delivery, onboarding, audit, support, SaaS invoices, consent, backup, monitoring and trained operators | Pilot branch and accountant sign-off, reconciliation and restore evidence, incident drill and monitored trial with rollback |
| M4 · Expansion | P2 reservations and secure QR as separate pilots, improved menus and reports. P3 payments, integrations and richer marketing. P4 only with measured demand | Revisit liability, coverage, operational load and unit economics for each release |

## Implementation order after M1

1. **Engineering foundation** · SYS-001/002/008/010 and SEC-001/002. Establish repository boundaries, migrations, two businesses and three branches, CI, time controls, authentication and explicit role tests. No public writes until isolation passes.
2. **Merchant eligibility** · SHOP-005/014/095, ADMIN-021/024/063. Link owner, branch, enabled plan and verified status. Expose only published branches. Seed plan terms for the demo.
3. **Sellable catalog** · SHOP-028/030/038/040, CUST-005/029. Publish a priced item, disable it and prove discovery and quote agree.
4. **Checkout** · ORDER-001/009/019/020/022, SYS-004. Commit one pickup order under retry, freeze items and reject stale carts. Demonstrate sign-in recovery.
5. **Shift** · SYS-003, SHOP-050/057/058/060, PAY-001. Exercise acknowledgement, rejection, ready, pickup, unpaid and collected. Reconcile admin lookup to the immutable record.
6. **Commercial controls** · complete remaining P1 criteria from 19. Run delivery failures, limited support access, receipt linkage, privacy requests, email, recovery and shift training. Avoid introducing a new ordering channel during stabilization.

Start with an invited branch and controlled hours. Watch duplicate references, unmatched cash, rejected quotes, time to acknowledgement, queue lag, unresolved incidents and dispatch failures. Pause intake on suspected isolation failure, missing tickets or unreconciled money. Keep existing orders reachable, reconcile from the journal, restore the last safe release and obtain operator clearance before reopening.
