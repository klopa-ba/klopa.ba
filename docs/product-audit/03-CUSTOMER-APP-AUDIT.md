# 03 · Customer experience

For the single-service and direct-link review, including conflicting service labels reproduced in Chrome, see section 22.1.

## Find a venue

Home combines account city, town picker and saved address with promoted rows, favorites and live text search (customer/browse.js:28–47, 102–140). Sorting prioritizes open venues before the requested sort. Filters.match in core/categories.js:57–76 intersects city, types, services and food. Types and foods each use OR within their group. Services use AND, including reservations where offered. Diets must match the same item. Food-only filtering can fall back to venue tags when no current dish matches. Unknown distance can pass a limit. A venue offering delivery may still be outside this address’s zone. Distinguish “offers delivery” from “delivers here”, show unknown distance explicitly and test a combined pizza, vegan, pickup and reservation query. No dedicated recents, autocomplete or personalized ranking verified. Paid placement needs a visible label.

## Understand the offer

customer/browse.js:156–232 renders offer strip, contact, address, hours, menu search, categories, dish dialog, parts, extras and prices. core/domain.js:40 mixes base rating and new reviews. Special closure logic exists at :49, but a branch chooser, future exceptions calendar, seller terms and verified allergen changes for modifiers need explicit designs. A listed allergen and an allergy keyword alert cannot establish food safety. Keep unknowns visible.

## Buy and recover

A pending replacement is confirmed before switching venues (browse.js:240–256). Keep one active branch and service per checkout. Do not silently combine kitchens, minima, fulfilment promises or receipts. Later retain independent drafts with separate submission. Cart.put merges identical serialized choices, omissions and notes and caps merged quantity at 20. Cart.detail reprices from current data. Cart.prune can drop items or change service during render. Require a review of removed items, old/new totals and consent before continuing.

ordering.js:46–94 provides saved address, later time, notes, cash and change validation. Delivery and pickup require a profile. Guest ordering is scoped in concept to tables. Retain that limit for launch. Show one tax-inclusive final price where applicable, delivery charge, discount and cash due. Defer tips, cards, scheduling and service fees. Show pending acknowledgement, timeout lookup and retry with the same key.

Tracking, cancellation while new, reorder, receipt detail, complaints, reviews and profile edits exist (ordering.js:103–122, account.js:7–66). Separate a printable order summary from the merchant receipt. Add disputed line selection, case timeline, refund result, account export, deletion and verified contact recovery. The demo email challenge and account picker establish no identity. An offers toggle alone cannot prove consent.

## At the venue

dinein.js:5–19 uses a picker for scanning. app.js:30–37 also accepts direct links. Table calls, extra tickets, unpaid served orders and settlement share the table identifier. No reliable visit boundary between parties. Show table confirmation, staff approval, own tickets, shared total only by permission, request acknowledgement, closed and expired states. Default to staff-collected single cash bill. Defer splitting.

booking.js:29–52 checks account, party, time and existing bookings, stores notes and allows cancellation. Add inventory-backed confirmation, unavailable alternatives, atomic change, reminder consent and no-show dispute. Defer deposits, waitlists and seating preferences. Never promise an assigned table when only seats are tracked.
