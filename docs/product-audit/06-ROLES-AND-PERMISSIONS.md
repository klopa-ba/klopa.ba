# 06 · Permissions and separation of duties

Waiter, kitchen and driver are optional assignments. When disabled, an authorized operator performs these tasks from the main board. A booking host can manage reservations without the waiter module.

Current roles are a presentation selector (app.js:4–12), guest/profile state (core/domain.js:82–100) and loyalty-specific owner/waiter checks (core/loyalty.js:8–22). Admin can enter business view (admin/shops.js:50). No server policy. Below is a proposed allowlist. MVP roles can be bundles on individual accounts. Keep owner and platform identities separate.

| Role and timing | Pages and readable scope | Allowed writes and deletion | Additional approval or restriction |
| --- | --- | --- | --- |
| Guest · MVP | Public discovery, branch, menu, own draft | Edit or clear draft, submit inquiry | Sign in to buy, later grant for one visit |
| Registered · MVP | Guest plus own account, orders, cases | Edit profile and addresses, remove saved data, place and cancel new orders, submit case | Reverify contact, export and deletion |
| Owner · MVP | Own business, branches, reports, billing, team | Create branches, invite managers, change plans, archive after close | MFA and dual control for ownership transfer |
| Business administrator · later | Delegated business configuration and staff | Edit brand, invite non-owners, revoke staff | Owner controls billing and delegation |
| Branch manager · MVP | Assigned branch settings, stock, queue, shift, cases | Publish menu, pause, assign work, approve cancellation, archive dishes | Second approver for own variance or refund |
| Restaurant manager · alias | Same branch screens | Use branch manager bundle | No extra role until duties differ |
| Cashier · MVP | Branch tickets, necessary contacts, cash shift | Accept, reject, dispatch, collect, request reversal, print | Manager approves reversal and reopening |
| Waiter · QR release | Assigned floor, visits, arrivals | Seat, add, acknowledge calls, request close | Cash permission separately granted |
| Kitchen · optional | Branch production queue, item notes only | Start and mark ready | No customer details, edits or refunds |
| Driver · later | Current assignment and delivery contact | Acknowledge, record outcome | Expire contact access at handoff |
| Marketing manager · later | Approved catalog and aggregate audiences | Draft campaigns and pause own ads | Owner approves spend, no raw list export |
| Super administrator · emergency | Recovery and privileged grants | Time-limited recovery actions | Two custodians, MFA and retrospective review |
| Platform administrator · MVP | System health, taxonomy, business status | Approve, suspend, manage terms and flags | No unrestricted tenant edits, independent high-risk approval |
| Onboarding specialist · MVP bundle | Applications and evidence references | Check documents, request corrections | Cannot approve own submission |
| Customer support · MVP | Assigned cases and masked timeline | Assign, reply, escalate, request block or refund | Logged case access, no payout writes |
| Finance administrator · MVP | Invoices, journal, exceptions | Issue, reconcile, propose credits | Independent approval for credits and adjustments |
| Sales and account manager · later | Business contacts and authorized CRM | Notes, reminders, propose price | Finance authorizes exceptions |
| Content moderator · later | Flagged public content and reports | Hide, restore, decide appeals by assignment | Independent reviewer on appeal |

Every other action is denied. Never hard-delete monetary or decision history through staff screens. Resolve user → active membership → permitted business and branch → action → object ownership, including nested IDs, files, search, reports, caches and live subscriptions. Require explicit branch selection on writes. Keep platform access in a separate policy with purpose, case, expiry and audit. Test peer branches and unrelated tenants even for a user belonging to both businesses.
