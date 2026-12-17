# 19 · QA evidence and acceptance suite

## Executed on the unchanged prototype

Isolated headless Chrome, file URL, new temporary profiles, synthetic data. JS-driven DOM clicks, input events, form requestSubmit and direct route/domain calls via browser automation. These are smoke probes, not physical mouse, camera or touch tests. One fresh seed contained 18 venues, 3,930 orders and 14 bookings. No external order or message was sent.

| Probe | Observed outcome | Boundary |
| --- | --- | --- |
| Static inventory | 57 individual JS parses succeeded, 77 tracked paths indexed | Does not exercise runtime imports |
| Home | Pizzeria pill returned one match. Entering roma retained pizzeria-roma | One account and city, no full filter cross-product |
| Delivery | Opened venue by router, first dish dialog and submit, cart showed 11.50 plus 2.00 KM. Below the 12 KM minimum by 0.50, submission created zero orders. Set quantity to three in memory and rendered again. Submission created exactly one delivery K-4931 at 36.50 KM and opened tracking | Demo clock and saved address. Initial orders can change by seed |
| Business handoff | Switched view, opened board, accepted and advanced through accepted, preparing, ready, delivering and completed | One browser, no concurrent sessions. The first under-minimum attempt left an existing seeded ticket last in the list. On the corrected run both the returned customer tracking page and admin list contained the newly created ID |
| Money | Stats.paid returned this completed delivery with no paidAt | Reproduces assumed collection, no cash exchanged |
| Complaint | Opened a complaint on the completed delivery, submitted text, selected resolved and added a response through admin. The customer order displayed that response | No cash adjustment or business response tested |
| Menu stock | Clicked a checked availability input on the business menu. The item became unavailable and onMenu returned false | Single browser rule check |
| Pickup | Different fresh profile, switch to pickup, submit opened order reference, cancel and confirm yielded cancelled | New order only |
| Guest visit | Signed out and entered a free table via Tables.enter, added dish and clicked placeTable, guest order appeared as new. Advanced with Orders.move, paid set excluded served order, Tables.settle returned 11.50, session cleared, same code entered again | Helper-assisted. No physical scan, distinct device or staff settlement UI proof |
| Booking | Selected enabled time radio, submitted booking, booking count grew from 14 to 15 and the new record was pending, orders page opened, confirmed cancellation yielded cancelled | First attempt queried a button instead of radio. Corrected selector passed. No outbound message |
| Capacity | Removed table definitions in memory, used a free staff slot with two guests. Bookings.problem returned no error and add returned confirmed with null table | Controlled helper test. Valid only if pooled seats are the intended promise |
| Route sweep | All 47 registered pages invoked across four layouts, no missing data-act/form/input/change target in sampled DOM. Another sweep saw 46 distinct hash role/page pairs with zero unknown registrations | Some pages may be fallback or empty, modal and dynamic variants unverified. No ordinary journey console exception observed in captured sweep |
| Widths | 390, 768, 1440 × 844, observed page widths 375, 753, 1425 on sampled pages in 09 | Scrollbars included, no visual or device certification |
| Stock race | Set current dish unavailable in memory after rendering cart. cartItems threw on null item. Pickup form repeat logged an exception, added zero orders and remained on cart | Controlled state injection, not a measured two-tab race |
| Price race | Changed item price in memory by +2 after cart render. Pickup submitted at 12 instead of 10 KM without reconfirmation | Injected state, no actual financial loss |
| Bad URL | Set malformed encoded venue hash ending in a lone percent sign, route threw URIError | Expected recoverable invalid-link screen |

Normal sign-in, all CRUD permutations, physical printer and QR readability, public URLs, multi-tab simultaneous saves, provider delivery, backup, performance under load, real permissions, complete accessibility and cross-browser rendering remain unverified. No persisted test harness was added.

## Release suite, not yet executed

Use a frozen local service day, two tenants A and B, two A branches, an owner, a branch-only cashier, kitchen, support, finance and two members. Seed an open and suspended listing, 10 KM item, 2 KM delivery, minimum 10 and a sold-out variant. Test totals in minor units. For every row, use the role in 06 and dependencies in 02. Perform the action named in the second column and assert the third. Run the fourth as a related control on the same fixture. A per-feature condition and its control must both pass. Attach request, safe event IDs and screenshots. Mark blocked cases explicitly.

- Unit tests cover options, stock, promo caps, threshold equality, midnight intervals, timezones and every allowed and forbidden transition in 08.
- Integration tests submit identical commands concurrently, interleave accept/cancel, disable stock, interrupt a transaction and retry. Verify one outcome, no orphan, correct event count and denied cross-scope access.
- Browser tests cover all 20 journeys in 07 with separate contexts, BS/EN, keyboard, narrow screens and offline recovery. Exercise the 22 failures in 11 before the affected release.
- Shift acceptance includes muted device, printer loss, reconnect, payout variance, privacy request and disaster recovery. Monitor queue delay against an operator-approved peak target. No unresolved critical or high issue in the enabled path.
- The 57 P0 and 180 P1 rows below are specifications for future tests. They are not pass results.

| ID and gate | Action under test | Expected result | Companion check |
| --- | --- | --- | --- |
| CUST-001 P0 | Homepage | Load the active city with a useful zero-result page | Exclude a suspended venue and retain the matching city after refresh |
| CUST-005 P0 | Business discovery | Return published eligible branches only | Exclude a suspended venue and retain the matching city after refresh |
| CUST-018 P0 | Business availability | Disable new sales immediately on pause | Exclude a suspended venue and retain the matching city after refresh |
| CUST-024 P0 | Business information | Show branch name and operator | Compare the public view with the published revision and hide draft changes |
| CUST-029 P0 | Menu | Serve only the published revision | Compare the public view with the published revision and hide draft changes |
| CUST-036 P0 | Product availability | Disable sold-out items and prevent stale submission | Compare the public view with the published revision and hide draft changes |
| CUST-041 P0 | Available ordering methods | Hide disabled channels across entry points | Compare the public view with the published revision and hide draft changes |
| ORDER-001 P0 | Add products to cart | Add one priced line and update count | Reject a changed quote without losing edits or creating a ticket |
| ORDER-002 P0 | Edit product quantities | Reprice quantity changes and enforce bounds | Reject a changed quote without losing edits or creating a ticket |
| ORDER-003 P0 | Remove products | Remove the final line into an empty cart | Reject a changed quote without losing edits or creating a ticket |
| ORDER-009 P0 | Delivery or pickup selection | Remove delivery fees when switching to pickup | Reject a changed quote without losing edits or creating a ticket |
| ORDER-019 P0 | Payment methods | Identify cash due without booking collection | Reject a changed quote without losing edits or creating a ticket |
| ORDER-020 P0 | Order confirmation | Return one reference on repeat submit | Reject a changed quote without losing edits or creating a ticket |
| ORDER-022 P0 | Validation and error handling | Return a changed-items screen when a line disappears | Reject a changed quote without losing edits or creating a ticket |
| ORDER-023 P0 | Order confirmation | Reuse checkout confirmation | Show the latest event to the owner and deny a second account |
| ORDER-025 P0 | Live order status | Recover the latest state after reconnect | Show the latest event to the owner and deny a second account |
| CUST-044 P0 | Registration | Verify a new contact once and reject replay | Persist only on the verified account and deny access after logout |
| CUST-045 P0 | Login | Issue a revocable session only after verification | Persist only on the verified account and deny access after logout |
| SHOP-005 P0 | Location and branch creation | Create a branch linked to exactly one business | Keep incomplete applications private and publish once after approval |
| SHOP-011 P0 | Menu configuration | Require a published sellable item before activation | Keep incomplete applications private and publish once after approval |
| SHOP-014 P0 | Account activation | Activate only verified owners with a ready branch | Keep incomplete applications private and publish once after approval |
| SHOP-017 P0 | Active orders | Exclude terminal orders immediately | Match one pending and one cancelled fixture without adding either to sales |
| SHOP-018 P0 | Pending orders | Flag unacknowledged new orders by age | Match one pending and one cancelled fixture without adding either to sales |
| SHOP-028 P0 | Menu creation | Create a draft isolated from live orders | Reject invalid drafts and expose only the published revision at this branch |
| SHOP-030 P0 | Products | Archive a dish without altering old receipts | Reject invalid drafts and expose only the published revision at this branch |
| SHOP-038 P0 | Pricing | Reject negative amounts and store exact minor units | Reject invalid drafts and expose only the published revision at this branch |
| SHOP-040 P0 | Product availability | Remove unavailable items from new sales | Reject invalid drafts and expose only the published revision at this branch |
| SHOP-050 P0 | Incoming orders | Alert once and retain until acknowledged | Check a single event per command and reject stale changes with current status |
| SHOP-055 P0 | Pickup orders | Show pickup code without an address | Check a single event per command and reject stale changes with current status |
| SHOP-057 P0 | Accepting orders | Allow only one concurrent acceptance | Check a single event per command and reject stale changes with current status |
| SHOP-058 P0 | Rejecting orders | Notify reason and restore reserved benefits | Check a single event per command and reject stale changes with current status |
| SHOP-060 P0 | Updating order status | Reject invalid transitions even after retry | Check a single event per command and reject stale changes with current status |
| DEL-002 P0 | Pickup | Block dispatch on pickup | Recheck branch and service eligibility on submission and keep failed handoffs unpaid |
| SHOP-092 P0 | Employee accounts | Issue individual identities and deny shared logins | Revoke access immediately and record the actor without exposing credentials |
| SHOP-094 P0 | Roles and permissions | Reject actions outside the assigned role | Revoke access immediately and record the actor without exposing credentials |
| SHOP-095 P0 | Branch assignments | Deny a valid employee at another branch | Revoke access immediately and record the actor without exposing credentials |
| SHOP-098 P0 | Employee access restrictions | Deny deep links and exports after revocation | Revoke access immediately and record the actor without exposing credentials |
| SHOP-117 P0 | Branch settings | Keep overrides independent across two branches | Apply a saved change only to this branch while preserving accepted work |
| SHOP-121 P0 | Ordering availability | Revalidate pause at commit | Apply a saved change only to this branch while preserving accepted work |
| ADMIN-021 P0 | Business approval | Disallow self-approval | Log reviewer and reason and block new sales until eligible |
| ADMIN-023 P0 | Business activation | Gate listing on verified readiness | Log reviewer and reason and block new sales until eligible |
| ADMIN-024 P0 | Business suspension | Disable new orders while retaining active queue | Log reviewer and reason and block new sales until eligible |
| ADMIN-027 P0 | Branch management | Link two branches without sharing orders | Log reviewer and reason and block new sales until eligible |
| ADMIN-063 P0 | Feature entitlements | Check entitlement on each write | Reconcile effective dates and prevent a second charge for the same contract period |
| ADMIN-103 P0 | Administrator accounts | Require individual MFA-protected admin sign-in | Deny a non-admin request and log the privileged operation with time and scope |
| ADMIN-104 P0 | Roles and permissions | Deny support access to finance writes | Deny a non-admin request and log the privileged operation with time and scope |
| ADMIN-105 P0 | Audit logs | Retain tamper-evident actor and scope history | Deny a non-admin request and log the privileged operation with time and scope |
| PAY-001 P0 | Cash collection journal | Require a unique collection event and exclude completed unpaid delivery from cash | Repeat after reload and retain evidence of the result |
| SEC-001 P0 | Tenant and branch isolation | Deny cross-tenant list, detail, mutation, export and event subscription | Repeat after reload and retain evidence of the result |
| SEC-002 P0 | Session expiry and recovery | Reject reused login codes and return to an intact cart after reauthentication | Repeat after reload and retain evidence of the result |
| SYS-001 P0 | Durable transactional data | Roll back an interrupted order with no orphan lines or events | Repeat after reload and retain evidence of the result |
| SYS-002 P0 | Idempotent commands and version checks | Return same order for duplicate key and reject stale updates with conflict | Repeat after reload and retain evidence of the result |
| SYS-003 P0 | Event delivery and reconnect | Replay missed updates in sequence without duplicate tickets | Repeat after reload and retain evidence of the result |
| SYS-004 P0 | Availability and quote expiry | Reject changed price or stock without exception and require new confirmation | Repeat after reload and retain evidence of the result |
| SYS-008 P0 | Test suite and release controls | Block a release on a failed isolation or order transition test | Repeat after reload and retain evidence of the result |
| SYS-010 P0 | Server time and historical integrity | Reopen next day without moving any recorded timestamp | Repeat after reload and retain evidence of the result |
| SHOP-136 P0 | Standalone menu and service links | Hide unlisted venue from search while keeping approved direct link | Switch to marketplace and confirm listing without changing the direct URL |
| CUST-002 P1 | Location selection | Confirm a manual pin when location permission is denied | Exclude a suspended venue and retain the matching city after refresh |
| CUST-003 P1 | City selection | Switch towns and remove the previous results | Exclude a suspended venue and retain the matching city after refresh |
| CUST-004 P1 | Address selection | Recompute fee and ETA on saved address change | Exclude a suspended venue and retain the matching city after refresh |
| CUST-006 P1 | Business categories | Match either selected type within the city | Exclude a suspended venue and retain the matching city after refresh |
| CUST-007 P1 | Food and beverage categories | Link drinks and dishes to canonical IDs | Exclude a suspended venue and retain the matching city after refresh |
| CUST-008 P1 | Search | Match folded BS names and clear a zero-result query | Exclude a suspended venue and retain the matching city after refresh |
| CUST-010 P1 | Combined filters | Require every selected service and match diets on one dish | Exclude a suspended venue and retain the matching city after refresh |
| CUST-017 P1 | Opening hours | Show overnight and holiday cutoffs | Exclude a suspended venue and retain the matching city after refresh |
| CUST-019 P1 | Delivery area validation | Reject a pin outside coverage before checkout | Exclude a suspended venue and retain the matching city after refresh |
| CUST-020 P1 | Estimated delivery and preparation times | Show a range updated on acceptance | Exclude a suspended venue and retain the matching city after refresh |
| CUST-021 P1 | Minimum order requirements | Show remaining spend to the exact threshold | Exclude a suspended venue and retain the matching city after refresh |
| CUST-022 P1 | Delivery fees | Match the quoted zone charge to checkout | Exclude a suspended venue and retain the matching city after refresh |
| CUST-025 P1 | Business locations | Disambiguate same-name locations by street | Compare the public view with the published revision and hide draft changes |
| CUST-026 P1 | Contact information | Expose the approved service number only | Compare the public view with the published revision and hide draft changes |
| CUST-027 P1 | Opening hours | Display local open and close times | Compare the public view with the published revision and hide draft changes |
| CUST-028 P1 | Special opening hours | Show exception dates ahead of regular hours | Compare the public view with the published revision and hide draft changes |
| CUST-030 P1 | Menu categories | Hide categories with no sellable items | Compare the public view with the published revision and hide draft changes |
| CUST-032 P1 | Product descriptions | Keep translated description tied to the correct item | Compare the public view with the published revision and hide draft changes |
| CUST-033 P1 | Ingredients | Show retained and removable ingredients separately | Compare the public view with the published revision and hide draft changes |
| CUST-034 P1 | Allergens | Update declared allergens after each extra and flag unknowns | Compare the public view with the published revision and hide draft changes |
| CUST-037 P1 | Product variations | Show size-specific unit prices | Compare the public view with the published revision and hide draft changes |
| CUST-038 P1 | Product modifiers | Enforce permitted choices and maximum count | Compare the public view with the published revision and hide draft changes |
| CUST-039 P1 | Add-ons and extras | Include extras once in the line total | Compare the public view with the published revision and hide draft changes |
| CUST-043 P1 | Business-specific policies | Display cancellation and fulfilment terms before purchase | Compare the public view with the published revision and hide draft changes |
| ORDER-004 P1 | Customize products | Keep distinct configurations separate | Reject a changed quote without losing edits or creating a ticket |
| ORDER-005 P1 | Product notes | Preserve the exact line note on its ticket | Reject a changed quote without losing edits or creating a ticket |
| ORDER-006 P1 | Order notes | Show order note once on staff view | Reject a changed quote without losing edits or creating a ticket |
| ORDER-007 P1 | Multiple product variants | Keep two sizes at their own prices | Reject a changed quote without losing edits or creating a ticket |
| ORDER-008 P1 | Required and optional modifiers | Block missing required choices and allow no extras | Reject a changed quote without losing edits or creating a ticket |
| ORDER-011 P1 | Address management | Select only an owned address in the correct city | Reject a changed quote without losing edits or creating a ticket |
| ORDER-012 P1 | Contact information | Validate reachable contact before submission | Reject a changed quote without losing edits or creating a ticket |
| ORDER-016 P1 | Delivery fees | Recalculate after pin changes | Reject a changed quote without losing edits or creating a ticket |
| ORDER-018 P1 | Tax and pricing breakdown | Show final BAM amount including applicable taxes before submit | Reject a changed quote without losing edits or creating a ticket |
| ORDER-024 P1 | Order history | Return only this account’s orders newest first | Show the latest event to the owner and deny a second account |
| ORDER-026 P1 | Estimated preparation time | Display the accepted preparation promise | Show the latest event to the owner and deny a second account |
| ORDER-027 P1 | Estimated delivery time | Include travel once and show revised ETA | Show the latest event to the owner and deny a second account |
| ORDER-028 P1 | Order cancellation | Allow cancellation only before acceptance | Show the latest event to the owner and deny a second account |
| ORDER-030 P1 | Order receipts | Show immutable paid and due amounts with receipt source | Show the latest event to the owner and deny a second account |
| ORDER-031 P1 | Refund requests | Create one tracked cash adjustment request per dispute | Show the latest event to the owner and deny a second account |
| ORDER-032 P1 | Customer complaints | Issue a case reference tied to the order | Show the latest event to the owner and deny a second account |
| ORDER-033 P1 | Missing or incorrect products | Identify affected lines and quantities in a case | Show the latest event to the owner and deny a second account |
| ORDER-034 P1 | Contacting the business | Connect to the right branch without exposing private numbers | Show the latest event to the owner and deny a second account |
| ORDER-035 P1 | Contacting customer support | Return a support reference and response window | Show the latest event to the owner and deny a second account |
| CUST-048 P1 | Profile management | Require re-verification for contact change | Persist only on the verified account and deny access after logout |
| CUST-049 P1 | Saved addresses | Keep default address per city private | Persist only on the verified account and deny access after logout |
| CUST-051 P1 | Order history | Reuse order list | Persist only on the verified account and deny access after logout |
| CUST-054 P1 | Marketing consent | Record opt-in version and honor withdrawal instantly | Persist only on the verified account and deny access after logout |
| CUST-055 P1 | Privacy settings | Display current permissions and export route | Persist only on the verified account and deny access after logout |
| CUST-056 P1 | Account deletion | Authenticate deletion request and show retention exceptions | Persist only on the verified account and deny access after logout |
| CUST-057 P1 | Customer support | Open and revisit an owned case | Persist only on the verified account and deny access after logout |
| SHOP-001 P1 | Business registration | Issue a pending application number | Keep incomplete applications private and publish once after approval |
| SHOP-002 P1 | Business verification | Require documented reviewer approval before activation | Keep incomplete applications private and publish once after approval |
| SHOP-003 P1 | Business category selection | Require at least one active type | Keep incomplete applications private and publish once after approval |
| SHOP-004 P1 | Business profile setup | Prevent publishing without legal and public names | Keep incomplete applications private and publish once after approval |
| SHOP-006 P1 | Contact information | Verify operator contact before granting control | Keep incomplete applications private and publish once after approval |
| SHOP-007 P1 | Working hours | Reject overlapping hours | Keep incomplete applications private and publish once after approval |
| SHOP-008 P1 | Supported ordering methods | Require at least one configured channel for listing | Keep incomplete applications private and publish once after approval |
| SHOP-010 P1 | Delivery configuration | Require coverage before delivery goes live | Keep incomplete applications private and publish once after approval |
| SHOP-012 P1 | Employee invitations | Expire invitations after single use | Keep incomplete applications private and publish once after approval |
| SHOP-013 P1 | Subscription selection | Show plan cost and effective date before confirmation | Keep incomplete applications private and publish once after approval |
| SHOP-015 P1 | Daily orders | Count today’s branch tickets once | Match one pending and one cancelled fixture without adding either to sales |
| SHOP-016 P1 | Revenue | Separate completed value from collected cash | Match one pending and one cancelled fixture without adding either to sales |
| SHOP-022 P1 | Cancelled orders | Exclude voids from sales and count by reason | Match one pending and one cancelled fixture without adding either to sales |
| SHOP-027 P1 | Operational alerts | Escalate unacknowledged tickets to the shift lead | Match one pending and one cancelled fixture without adding either to sales |
| SHOP-029 P1 | Menu categories and subcategories | Preserve category order and reject orphan item links | Reject invalid drafts and expose only the published revision at this branch |
| SHOP-031 P1 | Product variants | Validate each size price | Reject invalid drafts and expose only the published revision at this branch |
| SHOP-032 P1 | Modifier groups | Reject a deleted group still in use | Reject invalid drafts and expose only the published revision at this branch |
| SHOP-033 P1 | Required and optional modifiers | Validate minimum and maximum counts on submit | Reject invalid drafts and expose only the published revision at this branch |
| SHOP-034 P1 | Add-ons | Add the selected price exactly once | Reject invalid drafts and expose only the published revision at this branch |
| SHOP-035 P1 | Ingredients | Require review after recipe changes | Reject invalid drafts and expose only the published revision at this branch |
| SHOP-036 P1 | Allergens | Block contradictory labels and require declaration review | Reject invalid drafts and expose only the published revision at this branch |
| SHOP-041 P1 | Temporary out-of-stock status | Restore stock only on explicit action or configured expiry | Reject invalid drafts and expose only the published revision at this branch |
| SHOP-049 P1 | Menu preview | Preview final prices and allergens without publishing | Reject invalid drafts and expose only the published revision at this branch |
| SHOP-054 P1 | Delivery orders | Show validated destination and fee | Check a single event per command and reject stale changes with current status |
| SHOP-059 P1 | Setting preparation times | Publish the chosen ETA to the customer | Check a single event per command and reject stale changes with current status |
| SHOP-061 P1 | Cancelling orders | Record authorized cancellation and release capacity | Check a single event per command and reject stale changes with current status |
| SHOP-064 P1 | Printing order tickets | Print one numbered copy and label repeats | Check a single event per command and reject stale changes with current status |
| SHOP-066 P1 | Order history | Keep immutable detail after catalog change | Check a single event per command and reject stale changes with current status |
| SHOP-067 P1 | Order search and filters | Combine time and status and reset pagination | Check a single event per command and reject stale changes with current status |
| SHOP-068 P1 | Order notifications | Recover missed alerts after reconnect | Check a single event per command and reject stale changes with current status |
| SHOP-069 P1 | Customer communication | Relay delay to customer with timestamp | Check a single event per command and reject stale changes with current status |
| SHOP-070 P1 | Issue management | Link unresolved issue to shift owner | Check a single event per command and reject stale changes with current status |
| DEL-001 P1 | Business-managed delivery | Name the responsible branch at dispatch | Recheck branch and service eligibility on submission and keep failed handoffs unpaid |
| DEL-005 P1 | Delivery zones | Return one zone for a boundary point | Recheck branch and service eligibility on submission and keep failed handoffs unpaid |
| DEL-006 P1 | Delivery radius | Reject points past the configured radius | Recheck branch and service eligibility on submission and keep failed handoffs unpaid |
| DEL-007 P1 | Delivery fees | Charge exact quoted zone amount | Recheck branch and service eligibility on submission and keep failed handoffs unpaid |
| DEL-008 P1 | Minimum order value | Reject below-minimum subtotal and accept equality | Recheck branch and service eligibility on submission and keep failed handoffs unpaid |
| DEL-010 P1 | Estimated delivery times | Add travel time only for delivery | Recheck branch and service eligibility on submission and keep failed handoffs unpaid |
| DEL-013 P1 | Delivery status | Require dispatch before delivered | Recheck branch and service eligibility on submission and keep failed handoffs unpaid |
| DEL-014 P1 | Delivery instructions | Deliver instructions to assigned staff only | Recheck branch and service eligibility on submission and keep failed handoffs unpaid |
| DEL-016 P1 | Failed deliveries | Record failure reason and contact attempt without collecting automatically | Recheck branch and service eligibility on submission and keep failed handoffs unpaid |
| SHOP-085 P1 | Customer order history | Return only local fulfilled orders with masked contacts | Limit results to this branch and redact unrelated account fields |
| SHOP-089 P1 | Customer complaints | Route branch complaint with masked customer and response deadline | Limit results to this branch and redact unrelated account fields |
| SHOP-093 P1 | Employee invitations | Bind expiring invite to branch and verified email | Revoke access immediately and record the actor without exposing credentials |
| SHOP-096 P1 | Account activation and deactivation | Invalidate all grants on departure | Revoke access immediately and record the actor without exposing credentials |
| SHOP-097 P1 | Employee activity logs | Record actor and before/after for each role change | Revoke access immediately and record the actor without exposing credentials |
| SHOP-099 P1 | Gross sales | Separate gross value before discounts | Reconcile the period against collected cash and separate unpaid orders |
| SHOP-100 P1 | Net sales | Deduct discounts and returns exactly once | Reconcile the period against collected cash and separate unpaid orders |
| SHOP-102 P1 | Taxes | Expose approved tax basis by line | Reconcile the period against collected cash and separate unpaid orders |
| SHOP-103 P1 | Delivery fees | Reconcile delivery charges separately | Reconcile the period against collected cash and separate unpaid orders |
| SHOP-104 P1 | Platform fees | Separate plan charge from food sales | Reconcile the period against collected cash and separate unpaid orders |
| SHOP-106 P1 | Refunds | Link every cash return to original collection | Reconcile the period against collected cash and separate unpaid orders |
| SHOP-108 P1 | Outstanding payments | List unresolved dues and age | Reconcile the period against collected cash and separate unpaid orders |
| SHOP-110 P1 | Subscription invoices | Match issued invoice number and balance to admin | Reconcile the period against collected cash and separate unpaid orders |
| SHOP-116 P1 | General information | Publish validated public contact changes | Apply a saved change only to this branch while preserving accepted work |
| SHOP-118 P1 | Opening hours | Apply branch-local overnight hours | Apply a saved change only to this branch while preserving accepted work |
| SHOP-119 P1 | Holiday hours | Apply date exception ahead of weekly hours | Apply a saved change only to this branch while preserving accepted work |
| SHOP-120 P1 | Temporary closures | Stop new sales and show reopening time | Apply a saved change only to this branch while preserving accepted work |
| SHOP-123 P1 | Delivery settings | Reject overlapping or unpriced zones | Apply a saved change only to this branch while preserving accepted work |
| SHOP-126 P1 | Notification settings | Check audible and visible alert delivery | Apply a saved change only to this branch while preserving accepted work |
| SHOP-128 P1 | Language and currency | Format BAM and fall back to BS for missing translations | Apply a saved change only to this branch while preserving accepted work |
| SHOP-129 P1 | Subscription management | Show current and future entitlements separately | Apply a saved change only to this branch while preserving accepted work |
| ADMIN-001 P1 | Total registered businesses | Count distinct businesses across branches | Reconcile counts to distinct source records under the same filter |
| ADMIN-002 P1 | Active businesses | Count active businesses once | Reconcile counts to distinct source records under the same filter |
| ADMIN-003 P1 | Pending businesses | Link pending count to review list | Reconcile counts to distinct source records under the same filter |
| ADMIN-004 P1 | Suspended businesses | Exclude suspended accounts from active count | Reconcile counts to distinct source records under the same filter |
| ADMIN-007 P1 | Total orders | Split placed and completed totals | Reconcile counts to distinct source records under the same filter |
| ADMIN-019 P1 | Operational alerts | Surface outstanding incidents by severity | Reconcile counts to distinct source records under the same filter |
| ADMIN-020 P1 | Business registration requests | Queue each application once | Log reviewer and reason and block new sales until eligible |
| ADMIN-022 P1 | Business verification | Store reviewer evidence reference and date | Log reviewer and reason and block new sales until eligible |
| ADMIN-025 P1 | Business profile management | Require reason for public edits | Log reviewer and reason and block new sales until eligible |
| ADMIN-026 P1 | Business categories | Map to active canonical types | Log reviewer and reason and block new sales until eligible |
| ADMIN-028 P1 | Business subscription plans | Version changes at effective date | Log reviewer and reason and block new sales until eligible |
| ADMIN-030 P1 | Business activity history | Append each status change with actor | Log reviewer and reason and block new sales until eligible |
| ADMIN-031 P1 | Business support cases | Open a case scoped to the correct business | Log reviewer and reason and block new sales until eligible |
| ADMIN-033 P1 | Customer accounts | Mask customer data outside assigned case | Require case scope and log the decision with unrelated contacts masked |
| ADMIN-034 P1 | Account status | Reflect current restriction with reason | Require case scope and log the decision with unrelated contacts masked |
| ADMIN-038 P1 | Customer complaints | Find all linked messages for one case | Require case scope and log the decision with unrelated contacts masked |
| ADMIN-039 P1 | Account suspension | Revoke sessions and document appeal | Require case scope and log the decision with unrelated contacts masked |
| ADMIN-040 P1 | Account deletion requests | Track request through verified completion | Require case scope and log the decision with unrelated contacts masked |
| ADMIN-041 P1 | Data privacy requests | Deliver export only to verified owner | Require case scope and log the decision with unrelated contacts masked |
| ADMIN-042 P1 | Business types | Merge synonyms while keeping old references | Publish a single canonical ID and reject an existing normalized alias |
| ADMIN-043 P1 | Food categories | Enforce normalized unique names | Publish a single canonical ID and reject an existing normalized alias |
| ADMIN-044 P1 | Beverage categories | Map drinks without duplicate synonyms | Publish a single canonical ID and reject an existing normalized alias |
| ADMIN-046 P1 | Allergen definitions | Version approved definitions and retain historic declarations | Publish a single canonical ID and reject an existing normalized alias |
| ADMIN-048 P1 | Cities | Prevent duplicate city within jurisdiction | Publish a single canonical ID and reject an existing normalized alias |
| ADMIN-052 P1 | Global order monitoring | Search scoped tickets by reference | Locate an affected order by ID and record a scoped follow-up without editing its price |
| ADMIN-054 P1 | Failed orders | Flag stuck orders at deadline | Locate an affected order by ID and record a scoped follow-up without editing its price |
| ADMIN-055 P1 | Cancelled orders | Show actor and cancellation reason | Locate an affected order by ID and record a scoped follow-up without editing its price |
| ADMIN-056 P1 | Disputed orders | Link disputed items to open case | Locate an affected order by ID and record a scoped follow-up without editing its price |
| ADMIN-057 P1 | Refund requests | Track refund disposition without editing order value | Locate an affected order by ID and record a scoped follow-up without editing its price |
| ADMIN-059 P1 | Delivery issues | Escalate overdue dispatch with owner | Locate an affected order by ID and record a scoped follow-up without editing its price |
| ADMIN-060 P1 | Operational incidents | Open one incident per correlated outage | Locate an affected order by ID and record a scoped follow-up without editing its price |
| ADMIN-061 P1 | Escalations | Route overdue cases to duty lead | Locate an affected order by ID and record a scoped follow-up without editing its price |
| ADMIN-062 P1 | Subscription plans | Preserve signed price after plan edits | Reconcile effective dates and prevent a second charge for the same contract period |
| ADMIN-065 P1 | Billing cycles | Close calendar month once | Reconcile effective dates and prevent a second charge for the same contract period |
| ADMIN-066 P1 | Monthly subscriptions | Use agreed start and end dates | Reconcile effective dates and prevent a second charge for the same contract period |
| ADMIN-071 P1 | Invoices | Lock issued totals and correct by credit | Reconcile effective dates and prevent a second charge for the same contract period |
| ADMIN-072 P1 | Payments | Match one confirmed bank reference to the invoice | Reconcile effective dates and prevent a second charge for the same contract period |
| ADMIN-074 P1 | Failed payments | Flag overdue balance without deleting live work | Reconcile effective dates and prevent a second charge for the same contract period |
| ADMIN-075 P1 | Subscription cancellation | Stop renewal at agreed boundary | Reconcile effective dates and prevent a second charge for the same contract period |
| ADMIN-077 P1 | Monthly SaaS subscription | Reuse monthly contract | Reconcile effective dates and prevent a second charge for the same contract period |
| ADMIN-088 P1 | Legal pages | Publish effective terms with version and date | Show the approved localized version to signed-out users and retain its revision |
| ADMIN-090 P1 | Help center | Expose complaint and support steps without login | Show the approved localized version to signed-out users and retain its revision |
| ADMIN-093 P1 | Customer support tickets | Create one case from an owned order | Keep internal notes private and show the latest public resolution to the reporter |
| ADMIN-094 P1 | Business support tickets | Verify business contact and branch | Keep internal notes private and show the latest public resolution to the reporter |
| ADMIN-095 P1 | Ticket categories | Require a valid issue type | Keep internal notes private and show the latest public resolution to the reporter |
| ADMIN-096 P1 | Ticket priority | Route urgent safety reports ahead of general questions | Keep internal notes private and show the latest public resolution to the reporter |
| ADMIN-097 P1 | Ticket assignment | Assign exactly one accountable agent | Keep internal notes private and show the latest public resolution to the reporter |
| ADMIN-098 P1 | Internal notes | Exclude private notes from public replies | Keep internal notes private and show the latest public resolution to the reporter |
| ADMIN-099 P1 | Communication history | Retain chronological messages with sender | Keep internal notes private and show the latest public resolution to the reporter |
| ADMIN-100 P1 | Resolution status | Show resolution date and allow controlled reopening | Keep internal notes private and show the latest public resolution to the reporter |
| ADMIN-101 P1 | Escalation workflows | Escalate missed deadlines once | Keep internal notes private and show the latest public resolution to the reporter |
| ADMIN-106 P1 | Security events | Alert on repeated privileged denials | Deny a non-admin request and log the privileged operation with time and scope |
| ADMIN-107 P1 | Login activity | Show session creation and revocation times | Deny a non-admin request and log the privileged operation with time and scope |
| ADMIN-108 P1 | Platform configuration | Audit configuration changes and restore previous value | Deny a non-admin request and log the privileged operation with time and scope |
| ADMIN-110 P1 | Maintenance mode | Stop intake while leaving existing work accessible | Deny a non-admin request and log the privileged operation with time and scope |
| ADMIN-113 P1 | System health monitoring | Page duty owner on queue stall | Deny a non-admin request and log the privileged operation with time and scope |
| ADMIN-114 P1 | Data retention settings | Apply approved purge dates and honor legal holds | Deny a non-admin request and log the privileged operation with time and scope |
| ADMIN-115 P1 | Backup and recovery requirements | Restore an isolated backup and reconcile event counts | Deny a non-admin request and log the privileged operation with time and scope |
| PAY-002 P1 | Cash close and reopen | Record counted variance and require a second actor for a logged reopening | Repeat after reload and retain evidence of the result |
| SEC-003 P1 | Safe media pipeline | Reject disguised files and strip location metadata before publication | Repeat after reload and retain evidence of the result |
| SEC-004 P1 | Abuse and dependency controls | Block excessive attempts and fail releases with unaccepted critical findings | Repeat after reload and retain evidence of the result |
| SEC-005 P1 | Incident response | Run containment drill with revoked sessions and recorded notification decision | Repeat after reload and retain evidence of the result |
| SEC-006 P1 | Data map and jurisdiction review | Approve a purpose, owner, retention rule and legal basis for each personal field | Repeat after reload and retain evidence of the result |
| SYS-005 P1 | Offline and retry states | Resolve ambiguous submissions before retry and display last sync | Repeat after reload and retain evidence of the result |
| SYS-006 P1 | Malformed route handling | Open a malformed encoded path and recover to a usable home | Repeat after reload and retain evidence of the result |
| SYS-007 P1 | Keyboard and touch accessibility | Complete checkout with keyboard and return focus to modal opener at 200% zoom | Repeat after reload and retain evidence of the result |
| CUST-058 P1 | In-app notification feed | Show a rejection once and preserve read state per user | Repeat after reload and retain evidence of the result |
| SYS-012 P1 | Fiscal receipt handoff | Trace a sale and correction to external receipt references without issuing twice | Repeat after reload and retain evidence of the result |
