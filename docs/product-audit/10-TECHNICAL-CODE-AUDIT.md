# 10 · Code and reliability findings

Static inspection used the tracked tree at 987691c, shell references, declaration and action indexing, targeted handler reads and JS parsing. Chrome probes are recorded in 19. No changes to application files. Severity refers to consequences of using the behavior in a live system.

| Impact and evidence | Failure mechanism | Required change |
| --- | --- | --- |
| Critical · app:12,25–40 and admin/shops:50 | Role selector and hash route choose unrestricted views. Store exposes all records to the browser | Server policy before all reads and writes, including nested resources and exports |
| Critical · core/store:8–26 and app:60–85 | A pull before a command cannot make two independent saves atomic. Data and revision are separate writes. Save catches quota errors but callers can still show success | Use database transactions, deduplication keys and acknowledged responses |
| Critical · customer/ordering:78–94 and core/domain:154–165 | Runtime stock removal left cartItems dereferencing null. Runtime price increase from 10 to 12 KM was accepted without review after an in-memory change | Compare a versioned quote and return structured differences before creating any ticket |
| High · customer/ordering:82–89, core/domain:69, core/services:12 | Later time checks for a number without recomputing available slots. Daily eligibility uses current weekday. Current opening check does not itself require active status | Validate branch, service, slot, lead, stock and menu for fulfilment time at commit |
| High · core/domain:227–239, business/orders:129–151 | Transition writer trusts caller. Advance calculates the next step from latest state, so repeated commands may skip work | Compare expected version and validate explicit transition and actor |
| Critical · core/domain:235,308–329, business/manage:37–51 | Completed delivery counted in paid set with null paidAt. Served unpaid tables enter revenue. Day groups use creation date. Reopen deletes count | Separate service metrics, collections by tender date and adjustment ledger |
| Critical for QR · core/domain:274–294,316–318 | Stored timestamp is not checked for expiry. Closing clears local visit without invalidating QR re-entry. File URLs point to a public base instead of the local seed | Use public menu locator plus independently expiring visit grant |
| High for reservations · core/modules:59–96, business/reservations:36–46 | Seat count and table assignment differ. Manual reassignment checks available list without an explicit seat check in change handler. Derived expiry and stored holds diverge | Choose inventory semantics, lock and recheck overlaps, expire holds consistently |
| High · core/store:10,30–57, core/domain:45–46 | Version mismatch reseeds, dates move on reopen, demo time changes after hours. Invoice dates stay fixed | Separate fixtures from migrations and preserve UTC events with local service dates |
| Medium · app:38–41 | Malformed percent encoding throws URIError in route. Unknown role/page fallback does not cover decoding | Decode safely and show recoverable invalid-link page |
| Medium · app:49–71 and core/ui:97 | String templates, optional handler lookup and client photo processing require careful context handling | Escape text and attributes, allowlist URLs, validate uploads server-side and check handler binding in CI |

## Maintainability and scale

Cart.price and shared dish and booking forms already reduce duplication. Check parallel submission paths in customer/ordering:80, customer/dinein:35 and business/entry:33 against one command schema. Normalize venue versus business/branch, table versus visit, dineIn flag versus dinein channel, and completed versus paid. Centralize time limits, map radius, table codes, quantity caps and calendar period policy. Do not port presenter simulation or demo access codes.

Full root replacement and whole-store serialization make work grow with history. Filters.match scans dishes, Stats repeatedly filters orders, app.js polls and runs Subs.sync every 1.5 seconds. Profile real data before indexing beyond 12. Avoid storing image payloads in application records. Use paged reads and compact deltas. JS file order and shared globals make renames fragile. Break by domain with typed contracts and testable rule modules.

All 57 JS sources parsed individually. Shell scripts and styles exist. img/logo.svg and icon.svg resolve through core/ui.js:44, icon-180.png through index.html:10. Art, maps and QR also use generated graphics. No redundant installed packages identified. No proven dead handler, missing shell asset or specific CSS cascade collision in sampled paths. Dynamic handlers, external links, print styles and inactive variants are unverified. A static absence is not proof of absence across every state.
