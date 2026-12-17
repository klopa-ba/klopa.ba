# 13 · Backend contract outline

Design proposal. One versioned HTTP API under /v1. Public projections, /me resources, /businesses/{business}/branches/{branch} operations and /admin capabilities share command services. Use GET for reads, POST for creation and transitions, PATCH with expected version for edits and DELETE for removable drafts. Return a stable error code, field issues, safe message, current version and correlation ID. Use 401 for expired login, 403 or concealed 404 for denied scope, 409 for conflicts, 422 for invalid fields and 429 for throttling.

| Domain | Operations and purpose | Data and actors | Checks | Dependencies or adapters |
| --- | --- | --- | --- | --- |
| Authentication | start challenge, verify, rotate, sign out | User, session / public then owner | Single-use expiry, throttles, MFA | Identity provider, mail |
| Authorization | resolve grants, check action | Membership, policy / internal | Default deny, fresh branch scope | Identity, audit |
| Users | read, edit, export, delete request | Profile, address, consent / self | Reverify sensitive changes | Auth, privacy jobs |
| Businesses | apply, verify, suspend, resume | Business, proof / owner and reviewer | Separate reviewer, require reason | Auth, files, audit |
| Branches | create, configure, pause | Settings, hours / owner or manager | Validate timezone, service and scope | Business, plans |
| Discovery | search, filter, retrieve public branch | Published index / public | Allowlist sort and bound page size | Branches, menu, maps |
| Taxonomy | list, propose, merge, retire | Terms and aliases / public read, curator writes | Reject alias collision, keep redirects | Discovery, audit |
| Menus | draft, preview, publish, revert | Revision / manager | One published revision, version guard | Taxonomy, products |
| Products | edit, archive, set stock | Recipe, modifiers / manager | Prices, allergen review, option bounds | Menu, storage |
| Cart | read, add, change, remove, reprice | Lines / owner or visit | Scope line and validate quantity | Products, offers |
| Checkout | quote, submit, lookup retry | Quote, address / owner or staff | Atomic eligibility, expiry, idempotency | Orders, delivery, pricing |
| Orders | list, accept, reject, prepare, hand off, cancel | Snapshot and events / owner read, scoped staff | State graph, optimistic version, redact contacts | Checkout, outbox |
| Payments | record cash, allocate, later authorize and capture | Tender / cashier or trusted callback | Check amount, currency, duplicate reference | Orders, POS reference, later PSP |
| Refunds | request, approve, execute, reconcile | Refund / support and finance | Independent approval and collected cap | Payments, journal, PSP later |
| Delivery | validate area, dispatch, report failure | Zone, attempt / dispatcher, later assignee | Coordinate bounds and time-limited contact | Orders, licensed geocoder |
| QR | issue, rotate, exchange, revoke | Locator and grant / manager, guest | Bound expiry, throttles, approve presence | Tables, sessions |
| Tables | open visit, add round, call, lock, settle | Table, participant / waiter and grant holder | Check occupancy and open tickets | Orders, cash, QR |
| Reservations | list slots, hold, confirm, change, cancel, seat | Allocation / member, host | Lock overlaps, party and cutoff checks | Branch, tables, notifications |
| Employees | invite, assign, revoke | Membership / owner or delegated manager | No privilege escalation or last-owner removal | Identity, mail |
| Subscriptions | quote change, activate, renew, restrict | Plan and entitlement / owner and finance | Validate effective dates and open obligations | Business, billing, scheduler |
| Billing | draft, issue, reconcile, credit, close shift | Invoice, journal / finance or scoped cashier | Immutable issue and unique period line | Subscriptions, payments, accounting export |
| Promotions | schedule, approve, redeem, reverse | Offer and redemption / marketing and owner | Consent, caps and atomic use | Menu, checkout |
| Reviews | submit, reply, flag, moderate | Review / verified buyer, merchant, moderator | One per completed order, sanitize | Orders, case queue |
| Notifications | list, acknowledge, deliver, retry | Inbox and preference / recipient, worker | Deduplicate, opt-out and redact | Outbox, email, SMS, push later |
| Reporting | aggregate, export, check job | Read model / manager or finance | Scope filters, cap range, neutralize formulas | Ledger, order events, files |
| Support | open, assign, reply, escalate, close | Ticket / requester or assigned agent | Private notes excluded from responses | Orders, notifications |
| Storage | request upload, finalize, authorize read | Media / scoped uploader | Validate content, quarantine, short signed URL | Object store, scanner |
| Administration | configure, review incidents, maintenance | Flags and incident / privileged operator | Step-up, approvals, reversible change | Policy, monitoring |
| Audit | append, search, export redacted log | Event / system writer, auditor read | Restrict append, prevent overwrite, log reads | All commands, archival storage |
| Integrations | register, receive, retry, reconcile | Provider event / service identity | Verify signature, time, replay and secret rotation | Inbox, worker, provider adapters |

## Three contracts to settle first

- POST /v1/quotes accepts branch, channel, item IDs, selections and optional address ID. Return a short-lived quote, revision, available handoff times, line breakdown and final total. The server owns price.
- POST /v1/orders accepts quote ID, notes and a client retry key. Return order ID, status, version and receipt summary only after commit. A repeated equivalent request returns the same result. A stale quote returns differences without charging.
- POST /v1/orders/{id}/accept requires expected version and preparation minutes. Validate actor and queue, emit one accepted event, return updated promise. A losing cashier reloads current state.

## Delivery of events

Use authenticated server-sent events for queue, stock, status, ETA, calls, occupancy, reservation and suspension changes. Send minimal IDs and versions, reauthorize on reconnect and revocation, resume by cursor or fetch a fresh snapshot. Use polling fallback. Reserve WebSockets for demonstrated bidirectional needs. Never confirm orders via an optimistic socket message.

Background workers send notifications, expire holds, enforce renewal dates, scan uploads, reconcile payment attempts, generate invoices and exports, refresh reports, apply retention and alert on stale queues. Use transactional outbox, bounded retries, deduplication, dead-letter review and operator replay. Authorization, quote validation, seat reservation, order acceptance and cash acknowledgement remain synchronous.
