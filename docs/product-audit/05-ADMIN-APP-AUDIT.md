# 05 · Platform operations

Admin and the owner configure services together. See sections 22.3 and 23 for the activation sequence and pricing conflicts.

## What operators actually have

admin/dashboard.js:23–39 computes completed GMV, active customers from orders, city/type breakdowns, top venues and tasks. Subscription income uses current paying venues times selected days divided by 30. This is an estimate, unsuitable for recognized revenue or historic MRR. Multi-type counts can overlap. Define GMV as agreed completed goods value with explicit fee, discount and return columns. Count distinct legal businesses and branches independently. Track MRR from effective recurring contracts excluding one-offs. Add stuck intake, unresolved cases, notification failures and reservation exceptions.

admin/shops.js:18–71 provides applications, venue creation, direct business access and suspension. :113–156 includes package preview, negotiated pricing, notes and reminders. Replace unrestricted role switching with limited case access. Require proof, reviewer, reason, effective date and a queue for existing obligations. admin/manage.js:6–27 aggregates customer spend, risk, blocking and complaints with open/progress/resolved states. Add verified subject requests, appeals, assignment, severity, internal notes separated from replies, deadlines and escalation. admin/dashboard.js:43–55 searches global orders by period, city, venue, status and text. A comparable global reservation incident view is missing.

## Catalog and content

admin/catalog.js:4–7, 41–57 manages cities, types, foods including drinks, cuisines and filter controls. Folded primary name equality prevents some duplicates. A synonym or translation can bypass equality. Use canonical IDs, localized aliases unique within kind, moderation of suggested terms, merge redirects and a usage preview. Businesses choose canonical tags but may label local menu sections. Allergens and labels are code-defined (data/dishes.js:5,39–45). Version them centrally under food review. Add regional jurisdiction, policies, complaints help and template history before broad CMS tooling.

admin/marketing.js:63–109,147–208 has placements, banners, scheduling, campaign changes, message balances and abuse controls. Separate ad sales from moderation. Preserve an organic path. Audit who approved a claim and the period paid for.

## Monetization decision

Start with monthly SaaS, a manually verified bank payment and an agreed grace period. core/plans.js:42–70 handles dated lines, free periods and suspension. admin/invoices.js:21–49 prepares drafts, sets sent/paid locally and can revert payment. Neither bank reconciliation nor actual message delivery is established. Lock issued documents, append credits and separate venue sales from platform invoices.

| Model | Fit and gate |
| --- | --- |
| Monthly subscription | Closest fit. Pilot one price per branch with explicit included services |
| Annual | Defer until renewal, cancellation and prorating are agreed |
| Commission | Needs agreed base, refunds and verifiable cash orders |
| Fixed per order | Needs definitions for voids, staff entry and repeated table tickets |
| Freemium | Needs limits and support cost data |
| Paid promotion | Simulated. Require labeled slots, attribution and make-good rules |
| Hybrid | Defer until both ledgers reconcile independently |

Settings at admin/manage.js:30–50 are shared demo switches. Missing operating surfaces include administrator lifecycle, audit search, incident dashboard, maintenance, data retention, backup verification and provider health.
