# 20 · Development gates

Add these gates before the service walkthroughs.

- [ ] Demonstrate each standalone service and both discovery modes
- [ ] Confirm shop and admin agree on the activation preview and price
- [ ] Operate without kitchen, waiter and driver screens and then test optional handovers

Checked means evidence exists within the stated scope. Unchecked means pending, including controls documented here that have yet to be approved or tested. The interactive report lets a reviewer mark local session notes. It never changes the baseline score.

## Discovery
- [x] Tracked file, dependency and handler map captured in 01
- [x] Representative browser paths and controlled failures recorded in 19
- [x] Current and proposed features separated in 02
- [x] Workflows, permission model and proposed states documented in 06–08
- [x] Conceptual records, API and candidate architecture drafted in 12–15

## Before treating the mockup as a blueprint
- [ ] Product owner records D1–D6 in 21 and explicitly gates D7–D8
- [ ] Operators accept the branch, pause, queue, cancellation and unpaid cash scripts
- [ ] Changed price, unavailable stock, timeout and duplicate submission have recoverable screens
- [ ] Staff and platform roles have denial examples and approved escalation owners
- [ ] Keyboard, mobile, tablet and desktop walkthroughs include adverse states
- [ ] P0 scenarios and test fixtures have named reviewers

## Before declaring a functional demo
- [ ] Real identities with revoked sessions and two isolated tenants pass negative tests
- [ ] Migrations and synthetic fixtures rebuild a clean environment
- [ ] Trusted pricing and state changes survive concurrent retries and reload
- [ ] Independent clients recover missed events, the shop acknowledges and cash reconciles
- [ ] All P0 evidence recorded in CI with reviewed contracts and no real customer data

## Before taking live orders
- [ ] All P1 checks pass for enabled modules and jurisdictions
- [ ] Contracts, seller, taxes, receipts, complaints, allergies and privacy signed off
- [ ] Cash discrepancies, failed delivery and refunds have rehearsed ownership
- [ ] Security review covers grants, files, dependencies, abuse, logs and retention
- [ ] Provider delivery and outage fallbacks verified on local devices
- [ ] Restore, incident response, deployment rollback and intake stop tested
- [ ] Merchants trained, support staffed, launch and stop criteria approved

## Expansion
- [ ] QR visit replay and concurrent table settlement pass before ordering at tables
- [ ] Capacity locks and atomic amendments pass before reservation commitments
- [ ] Acquirer, reconciliation and legal gates pass before handling electronic funds
