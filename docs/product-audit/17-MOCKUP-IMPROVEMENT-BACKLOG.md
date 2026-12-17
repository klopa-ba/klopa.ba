# 17 · Ordered mockup backlog

**First review the standalone configurations in 22.** Demonstrate menu only, bookings only, QR only and each online channel before adding staff screens. Use cards below for the applicable workflows. No dedicated kitchen, waiter or driver is a prerequisite.

One card per independently reviewable change. This is proposed work. Each M1 interaction should be visibly labeled as simulated where it stands in for a backend. Preserve the existing tokens and Bosnian/English text conventions.

| Rank / priority | Owner and scope | Depends on | Exit demonstration |
| --- | --- | --- | --- |
| 01 P0 | Product · role and branch switch, SEC-001 SHOP-095 | Decision D1 | Owner switches two locations, cashier sees one, forbidden deep link shows denial without previous data |
| 02 P0 | Operations · approval and listing, ADMIN-021 SHOP-014 | 01 and D2 | Unverified or empty branch stays private, verified complete branch appears, suspended venue stops new checkout |
| 03 P0 | Merchant UX · publish revision, SHOP-028 SHOP-040 | 02 | Draft price invisible, preview shows final allergens, publish invalidates a stale cart |
| 04 P0 | Customer UX · quote review, SYS-004 ORDER-022 | 03 and D3 | Show old/new amount, removed line and revised fee, preserve notes and block until confirmed |
| 05 P0 | Checkout · repeat and timeout, SYS-002 SYS-003 | 04 | Double submit yields one reference, ambiguous result offers lookup, missed events catch up |
| 06 P0 | Shift lead · queue and conflicts, SHOP-057 SHOP-060 | 05 | Two staff accept once, customer sees one promise, stale cancellation becomes a request |
| 07 P0 | Finance · due to collected, PAY-001 PAY-002 | 06 and D4 | Completed unpaid ticket excluded from till, collection appears once, reversal retains both entries |
| 08 P0 | Platform · pause and suspension, ADMIN-024 | 06 | Stop new intake with reason while existing work and complaints remain reachable |
| 09 P1 | Delivery · coverage and failed handoff, DEL-005 DEL-016 | 07 and D5 | Outside pin refused, failed attempt stays unpaid, branch resolves with reason |
| 10 P1 | Support · dispute and remedy, ORDER-031 ADMIN-057 | 07 and D6 | One case per issue, branch response masked, finance confirms capped return, guest sees resolution |
| 11 P1 | Design QA · blocked, offline and accessible states, SYS-005 SYS-007 | 04–10 | Keyboard checkout, expiry, muted alerts, zoom, local date and long text pass review |
| 12 P1 | Operator · shift and incident rehearsal, SEC-005 SYS-012 | 07–11 | Printer failure, privacy request and fiscal correction have clear owners and evidence |
| 13 P2 | Host · reservation conflict, RES-004 RES-008 | D7 | Two parties compete for last slot, one wins, failed amendment retains original |
| 14 P2 | Waiter · verified visit, QR-010 QR-018 | 07 and D8 | Two guests add tickets, lock, settle, revoke. Old grant cannot read or order |

For M1 close cards 01–12 and record explicit deferral or walkthrough of 13–14. Size each after confirming policies. Do not spend this cycle implementing external providers.
