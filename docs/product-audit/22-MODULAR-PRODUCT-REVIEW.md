# 22 · Shop choice and operating rules

**Partner decision record · This section supersedes the earlier single pilot assumption wherever it conflicts.** The previous 52/100 assessment describes the original source. It is not a score for this proposal. [Open the interactive partner preview](partners.html) in Bosnian or English.

## Confirmed direction

A venue may choose only a digital menu, only reservations, only table ordering, pickup, delivery or a combination. Each shop chooses marketplace plus link or direct link only. Admin configures the selected services with the shop. Waiter, kitchen and driver screens are optional. Every enabled ordering mode must work with one operator. Review function and logic now. Security and production hardening remain a later release gate.

## Evidence from the current mockup

I exercised all 16 combinations of the existing delivery, pickup, table and booking flags in an isolated browser. I gave one seeded branch the full package, cleared its test orders and bookings in memory, switched off unrelated modules, and inspected the generated venue card, rendered profile, dish dialog and shop navigation. The menu and listing are not independent switches today. This was a visibility test, not 16 full purchase journeys.

| Observed combinations | Customer mismatch | Business mismatch |
| --- | --- | --- |
| No ordering, with or without bookings | Card says Dine-in only. Profile says Pickup only. Dish dialog has notes without a submit button | Live orders, history, reviews, menu and intake switch still appear |
| Table orders without pickup or delivery, with or without bookings | Pickup only appears on the profile. A user outside a table can start adding a dish | Table tools appear, but no separate waiter workspace |
| Pickup and table together, with or without bookings and no delivery | Pickup only can appear alongside table ordering | One general board, no staff-specific routing |
| All 16 combinations | Booking action appeared for all eight enabled combinations. Dish submit appeared in the 14 combinations with ordering | Orders, history and intake toggle appeared in all 16, including two without ordering |

Evidence under js/ unless indicated. customer/browse.js:12–22,37–44,166–194,220–230 hardcode the marketplace frame, fallback service labels, payment notice and dish form. business/orders.js:9–30,36–44 builds navigation and a sales dashboard. core/modules.js:8–46 lacks dedicated waiter, kitchen and driver switches. customer/ordering.js:64–70 checks table context later in the journey. An add button alone does not prove a remote order can be placed.

I also exercised Subs.update with empty test subscriptions. Adding orders enabled **both** pickup and delivery and produced a 34 KM recurring amount. Reservations alone produced **21 KM** including the 9 KM menu. core/plans.js:35–59 always includes menu, and adding a paid service can turn its modules on. admin/invoices.js:53–65 also fixes menu into package definitions. The public price is undecided.

## 1 · Customer view first

| ID and priority | What exists | What to add or change | Observable acceptance |
| --- | --- | --- | --- |
| MIX-01 P0 | Venue query opens the general customer layout | Separate direct landing from marketplace navigation. Use stable links for menu, booking and each table | Direct-only venue works by URL but appears in no results, suggestions, ads, featured rows, nearby cards or sitemap. A shared link is still accessible to anyone who has it |
| MIX-02 P0 | Category filters support intersecting service types | Add explicit menu and reservations labels, distinguish offers delivery from delivers here. Show either all selected services or clearly named any mode | A bookings-only listing has Book a table and no prep time. Unknown address offers a coverage check |
| MIX-03 P0 | Read-only mode hides dish submit | Show categories, prices including sizes, allergens, ingredient details, search, language and sold-out state. Remove editable notes and quantity | A café menu never asks for sign-in, delivery address, cash or table identity. Extras can be read without creating a cart |
| MIX-04 P0 | Booking box sits above menu and owned bookings live in order history | Give a booking-only link a full booking screen, independent My reservations, change, cancel, call and directions | No dish setup required. Show pending versus confirmed and offer alternate times when full |
| MIX-05 P0 | Table scan picker, per-table links, guest orders and service calls | Separate a printed menu QR from an ordering QR. Show table confirmation before add. Allow additional rounds and bill request | Opening the ordinary link never selects a table. No online checkout for a QR-only branch. At the table show own ticket and agreed bill view |
| MIX-06 P0 | Checkout has a service selector and one replaceable cart | Choose service before configuring items. Keep one branch per checkout, show differences if service changes | Pickup removes fee, address and travel. Delivery rechecks coverage. A changed price, option or removed dish requires reconfirmation |
| MIX-07 P1 | Basic hours, paused state and live status | Separate venue hours, acceptance by channel, bookable future times and reopen estimate. Add an order problem shortcut | Pausing delivery leaves pickup, menu and future bookings usable. A closed restaurant can still take tomorrow’s booking |
| MIX-08 P1 | Promos, stamps, feed, favorites and reviews | Opt in to each extra. Keep transactional alerts independent from marketing | A direct-only café guest sees no unrelated campaigns. A saved public venue that becomes unlisted disappears from public recommendations |

For a venue offering several services, use its link intent first. A table scan goes to that table. A reservation link goes straight to slots. A general link shows the chosen actions with a configurable primary button. Do not destroy an unrelated marketplace cart while browsing a standalone page.

## 2 · Shop view

| ID and priority | Setup and working screen | Controls and fallback |
| --- | --- | --- |
| MIX-09 P0 | Guided setup with administrator | Owner chooses branch, listing mode, services, primary action, contact, hours, optional staff tools and language. Show current, requested and effective configuration side by side |
| MIX-10 P0 | Home adapts to active work | Menu only opens editor and public preview. Bookings only opens today and next arrivals. Orders open the queue. Mixed mode shows urgent tickets, calls and arrivals in time order |
| MIX-11 P0 | Menu and pricing | Category, item, price, size, extras, required choices, translation, photo, ingredients, allergens, sold out until, preview, publish and restore last version. Ordering requires a catalog internally, not a separate public menu link |
| MIX-12 P0 | Booking desk | Online and phone bookings, opening windows, party limit, duration, buffer, lead, block dates, walk-ins, automatic or manual approval, reminder choice, amendment, cancellation and no-show. Table assignment optional for pooled capacity |
| MIX-13 P0 | One-person order handling | Receive, accept with time, reject with reason, prepare, hand over, collect, resolve failure and print on demand. No additional staff login required. Give a reason for manual exceptions |
| MIX-14 P0 | Table and QR controls | Generate, preview, print and reissue separate read-only or table codes. Number tables, record capacity, acknowledge calls, add a round, lock bill, settle and clear. Retain unresolved debt |
| MIX-15 P1 | Pause and exceptions | Pause individual channels until a time or manually. Keep current tickets, confirmed bookings and refunds accessible in an outstanding work view |
| MIX-16 P1 | Simple sales and usage reports | Menu shows opens and scans. Bookings show arrivals and no-shows. Orders show accepted, cancelled, completed and collected. Only show reports tied to selected services |
| MIX-17 P2 | Optional waiter screen | When selected for table service, show assigned tables, open calls, rounds and handoff. When off, move these tasks to the operator |
| MIX-18 P2 | Optional kitchen screen | When selected for any ordering, show item quantities, changes, notes, age and ready. When off, keep preparation on the same shop ticket |
| MIX-19 P2 | Optional driver screen | When selected for delivery, show assignment, address, instructions and outcome. When off, merchant dispatches and records the outcome on the main board |
| MIX-20 P2 | Optional growth and advanced controls | Hide loyalty, campaigns, paid placement, messages, extra reports, printer routing, split billing and advanced pricing until explicitly requested. Keep a single Request a change entry |

Shop staff may pause service for the shift. Permanent service, channel or staff-screen changes follow joint setup. Disabling a staff screen with open work requires reassignment before hiding it. Disabling a sales channel immediately stops new requests after the agreed cutoff. Preserve existing work and financial history. Changing visibility alone does not cancel reservations, rotate table codes or change the invoice.

## 3 · Admin view

business/billing.js:44–65 already lets the shop request a plan or service. admin/shops.js:13–16,113–141 provides request handling and price previews. business/modules.js:5–21 already limits switches to admin. Keep this useful foundation. Add the missing joint review and publication step.

| ID and priority | Admin function | Required behavior |
| --- | --- | --- |
| MIX-21 P0 | Setup queue | Requested → configuring → waiting on shop → confirmed → scheduled or live. Return corrections with reasons. One change set per branch revision. Keep existing service live until cutover |
| MIX-22 P0 | Independent switches | Separate permitted by contract, selected by shop, configured, visible and temporarily accepting. Purchasing a bundle never publishes all its services |
| MIX-23 P0 | Readiness preview | Check both customer entry paths and shop navigation. List missing setup per service, price before and after, next invoice and start date. Record joint confirmation before publishing |
| MIX-24 P0 | Visibility and links | Keep public listing independent from direct availability. Remove unlisted branches from all public indexes and promotions. Preview old links and redirect only within the same venue |
| MIX-25 P1 | Operational exceptions | Filter by branch, visibility, service, setup state and unanswered requests. Show unacknowledged orders, failed handoffs, unresolved bills and booking conflicts only where applicable |
| MIX-26 P1 | Subscription reconciliation | Separate recurring price, current invoice, free days, one-off items and pending changes. Warn about duplicate coverage and require approval for a new price |
| MIX-27 P1 | Performance by service | Separate direct and marketplace origin from fulfilment type. Count branches once overall. Use relevant denominators, never punish a bookings-only shop for zero orders |

## Rules that apply to every combination

- Store five independent choices for public menu, table ordering, reservations, pickup and delivery. A publishable branch has at least one. The optional read-only menu uses the same product data as ordering. A menu QR is simply its link encoded for printing.
- Live service = active branch AND agreement covers service AND shop selected it AND setup passes AND joint publication is effective. Show a temporarily paused service with an accurate reopening message. Hide unselected services entirely.
- Marketplace result = listed AND published AND matching filters. Direct link = published AND requested service is available on that link. Suppress paid placement when unlisted. Existing confirmations remain reachable through their own links.
- Can submit = live service AND accepting at requested time AND valid current inputs. Delivery needs a covered destination. Pickup needs handoff hours. QR needs an open table visit. Reservations use booking policy, independent of today’s kitchen status. Menus stay readable while closed.
- Waiter requires table orders in this proposal, kitchen any order service, driver delivery. All start off. The main board is authoritative if a dedicated screen is disabled or disconnected. One action updates one shared ticket.
- Show only action-relevant fields. Preserve prior sales, existing work and request history separately. No silent fallback to pickup, no menu prerequisite for bookings and no automatic charge merely for changing a dashboard view.

## Suggested sequence for the next mockup review

1. MIX-01–04, 09–10, 21–24. Demonstrate menu only and bookings only on a direct link. Switch the same venue into search. Confirm all unwanted navigation disappears.
2. MIX-05–06, 11–14. Rehearse table, pickup and delivery independently with one staff member. Compare two orders with different fulfillment methods.
3. MIX-07–08, 15–16, 25–27. Test pause, closed states, active obligations, reports and subscription changes.
4. MIX-17–20. Enable one staff view at a time, then disable it during a shift and transfer the remaining work.
5. Confirm the calculation examples in 23 with the partners. Complete security and production work before using real customers.

P0 here means essential to faithfully demonstrate a chosen configuration. The build may still start with one vertical slice. A shop never has to adopt every service on the roadmap.
