# 04 · Business operations

A single operator can handle a shift without additional staff screens. See section 22.2 for conditional navigation and fallback duties.

## Activate and configure

Customer partner form → Admin.newVenue (admin/dashboard.js:13–20) → optional pending review → admin/shops.js:69 → Subs.apply. New venues get default hours, service flags and seeded geometry with an empty menu. Approval can be bypassed by configuration. Require ownership verification, operator invite, correct location, configured channel, published item and a test ticket before visibility. Separate public listing, standalone menu, pickup, delivery, QR and reservation permissions. core/modules.js:8–44 combines subscription, toggles and setup links. It guards some busy tables and keeps reservation navigation available. Hiding a link gives no access control.

Support one legal business with many branches and employees from day one. Business defaults include brand, invoice identity, contract, approved staff templates and shared menu library. Branch owns address, timezone, hours, closures, stock, prices, menu revision, preparation limits, order channels, zones, thresholds, tables, booking policy, printers, notifications and shift cash. Apply plan ceiling → branch override → current operating state. Prevent a branch from enabling an unpaid service. Show effective values and allow reverting to defaults.

## Menu and fulfilment

business/menu.js:16–92 covers availability, category movement, item photo, price checks, parts, conflicting dietary labels and option groups. Save mutates live records directly. Add draft, preview, publish, rollback and immutable order snapshots. Daily weekday offers and menu translation helpers exist (extras.js:21–60). Reuse one model with presets. Pizza needs size and extras, cafés milk and cup options, bakeries batch limits and cutoff, fast food combo substitutions, restaurants courses and dayparts. Defer complex bundles, timed menus, bulk editing and separate channel catalogs.

business/orders.js:36–151 combines dashboard, filtered board, audible simulation, timers, notes, accept with prep, delay, rejection with optional stock removal and no-show. Staff entry auto-advances and warns below minimum without enforcing customer rules (entry.js:9–39). Define manager overrides with reasons. History and print exist (history.js:11–42, extras.js:81). Browser print has no guaranteed kitchen acknowledgement. Add an overdue queue, mute indicator, backup display, reprint count and outage recovery. Offer a separate preparation board only when requested. Keep these actions on the main ticket otherwise. Station routing and line-level work can wait.

Delivery uses manually painted map cells, radii and zone pricing (delivery.js:12–50). Keep merchant dispatch with named shift responsibility and failed delivery action. A channel status cannot prove a driver accepted or delivered. Delay fleet, routes and external dispatch.

## Front of house

tables.js:17–83 supports areas, numbering, capacity, QR printing, code replacement, open orders and settlement. Table deletion checks orders, so review future reservations too. Require active visit, waiter ownership, blocked table and clean-up states before reuse. reservations.js:12–48 groups today, future and past with staff entry, decisions, seating and missed actions. Add overlap-safe assignment, edit and blackout handling before a graphical calendar. A floor plan is optional.

## Money, staff and retention

manage.js:37–51 supports counted close and deletes a closing on reopen. reports.js:11–20 compares finished periods through yesterday and includes completed value. History, customer reviews and loyalty cards provide fragments of CRM. Keep per-branch limited history and a support relay. Require a journal of collections, returns and variance, period locks and accountant review. Label rolling 30 days separately from calendar month. CSV is available, native Excel unverified.

loyalty.js:121–137 edits local staff with PIN checks. core/loyalty.js:8–22 defines owner and waiter for that feature. It cannot secure other pages. Offers, paid placements, messaging credits, stamps, reversal logs and anomaly flags are unusually detailed for the pilot (offers.js:30, marketing.js:34, messages.js:49, core/loyalty.js:136–143). Preserve as research. Prioritize reliable shifts first.
