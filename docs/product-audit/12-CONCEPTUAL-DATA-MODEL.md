# 12 · Conceptual data model

Proposal only. Replace state.venues and nested fixtures (data/seed.js:33–61 and data/business.js:37) with a legal tenant and one or more locations. Use stable opaque IDs, version and created/updated instants. B means business_id, L means both business_id and branch_id, U means user_id, P means platform. Include scope on every child and composite foreign key. Required fields follow the entity name, ? marks optional. Public IDs never grant access.



```mermaid
erDiagram
 USER ||--o| PROFILE : owns
 PROFILE ||--o{ ADDRESS : saves
 CITY ||--o{ BRANCH : locates
 BUSINESS ||--|{ BRANCH : operates
 BUSINESS ||--o{ EMPLOYEE : engages
 USER ||--o{ EMPLOYEE : joins
 EMPLOYEE ||--o{ GRANT_RECORD : receives
 ROLE ||--o{ GRANT_RECORD : assigns
 BRANCH ||--o{ MENU : publishes
 MENU ||--o{ CATEGORY : contains
 CATEGORY ||--o{ PRODUCT : lists
 PRODUCT ||--o{ VARIANT : prices
 PRODUCT }o--o{ MODIFIER_GROUP : permits
 MODIFIER_GROUP ||--o{ MODIFIER : offers
 PRODUCT }o--o{ INGREDIENT : includes
 INGREDIENT }o--o{ ALLERGEN : declares
 BRANCH ||--o{ ZONE : covers
 BRANCH ||--o{ CART : scopes
 CART ||--o{ CART_LINE : contains
 CART |o--o| SALES_ORDER : becomes
 BRANCH ||--o{ SALES_ORDER : receives
 SALES_ORDER ||--|{ ORDER_ITEM : freezes
 ORDER_ITEM ||--o{ ITEM_OPTION : records
 SALES_ORDER ||--|{ ORDER_EVENT : tracks
 SALES_ORDER ||--o{ PAYMENT : funds
 PAYMENT ||--o{ REFUND : offsets
 SALES_ORDER ||--o| DELIVERY : dispatches
 DRIVER |o--o{ DELIVERY : carries
 BRANCH ||--o{ AREA : divides
 AREA ||--o{ DINING_TABLE : groups
 DINING_TABLE ||--o{ QR_CODE : identifies
 DINING_TABLE ||--o{ VISIT : hosts
 VISIT |o--o{ SALES_ORDER : groups
 BRANCH ||--o{ RESERVATION : holds
 RESERVATION ||--|{ BOOKING_EVENT : tracks
 RESERVATION }o--o{ DINING_TABLE : allocates
 BUSINESS ||--o{ SUBSCRIPTION : buys
 PLAN ||--o{ SUBSCRIPTION : defines
 SUBSCRIPTION ||--o{ INVOICE : bills
 BUSINESS ||--o{ SETTLEMENT : reconciles
 SALES_ORDER ||--o| REVIEW : supports
 SALES_ORDER |o--o{ TICKET : concerns
```

## Logical records and constraints

| Scope | Entities and fields | Integrity and access indexes |
| --- | --- | --- |
| P / U | User provider+subject, status. Profile display name, phone?, locale. Address city, street, pin?, instructions?. Consent purpose, version, decision, time | Unique provider+subject, index owner and city, enforce one default per city |
| P | City jurisdiction, name. BusinessType, FoodCategory, Cuisine, Allergen, DietaryTag code, locale names, active. Alias kind, locale, normalized name | Unique code and alias per kind/locale, keep retired aliases and branch links |
| B / L | Business legal identity, status. Branch public name, city, address, timezone, status. Settings key, value, effective range. Hours weekday, interval. Exception date and reason | Unique slug per business, index city + published state, one effective override per key |
| B / L | Employee user, status. Grant employee, role, branch?, expiry?. RolePermission role, permission. Invite digest, expiry, intended contact | Unique active membership, index user + branch, branch-null allowed only for explicit business grants |
| L | Zone shape, fee, minimum, free threshold?, travel estimate. Menu revision, status, interval. Category name, rank. Product category, name, price, availability, media? | Spatial index and boundary precedence, unique menu revision and one live version per channel/time, index category + rank |
| B / L | Variant product, price. ModifierGroup min, max. Modifier group, price delta. ProductGroup links. Ingredient name. Recipe product or option, ingredient. Allergen declaration version, source | Unique link pairs, min ≤ max, no cross-business recipes, version declarations |
| L / U | Cart owner or guest digest, channel, expiry. CartLine product, variant?, qty, selections, note?. Quote revision, total, expiry | Index owner and branch. Positive quantity and exactly one principal |
| L | SalesOrder reference, source, channel, customer?, visit?, snapshot address?, quote, totals, status. OrderItem name, qty, unit, allergens, note?. ItemOption label, delta. OrderEvent version, actor, state, time | Unique branch reference, unique principal + operation + retry key, unique order + version. Index branch/status/time and owner/time |
| L | Payment order, method, amount, status, collectedAt?, providerRef?. Refund payment, amount, reason, approval. Shift and JournalEntry actor, signed amount, source, receiptRef? | Unique provider and journal keys. Index shift and collectedAt. Allocation joins support one table tender across orders |
| L | Driver employee, availability. Delivery order, driver?, destination snapshot, state, failure?, evidence? | Unique delivery per order, attempt history, index assignee + open status |
| L | Area name. DiningTable label, seats. QRCode digest, issued, revoked?. Visit table, opened, state, closed?. Participant grant digest, expiry. Call kind, state | Unique label by branch and one open visit per table. Unique active grant digest |
| L | Reservation start, end, guests, contact, customer?, note?, status. Allocation table?, units. BookingEvent version, actor, status | Index branch + interval. Exclude conflicting active allocations or lock capacity buckets. Unique booking version |
| B / L / U | Promotion code, rules, period. Redemption order, amount. Review order, stars, reply?. Favorite user, branch. Notification recipient, type, event, seen? | Unique redemption key, one review per order, unique favorite pair, index inbox by recipient/time |
| P / B | Plan version, price, services. Subscription plan, dates, scope, price snapshot. Invoice period, number, totals, status. Settlement period, net, reference | Unique invoice number by issuer, unique charge source and period, index due date. Separate payouts from SaaS |
| P / B / L | Ticket requester, scope, subject, priority, assignee?, order?. Message author, visibility, body. Media owner, key, scan state | Index queue/status/age. Immutable visibility after send. Private object keys unique |
| P with scope | AuditLog actor, action, resource, outcome, time. IntegrationEvent provider, external ID, digest, result. Outbox event, sequence, attempts | Append-only audit, unique provider + event, ordered retries indexed by next attempt |

## Transactions and retention

Store integer minor units with BAM currency and explicit rounding at line and tax boundaries. Capture immutable product, address, discount, tax and terms snapshots. Persist UTC instants and branch timezone plus service date. Atomically reserve limits, freeze quote, create order and outbox. Serialize inventory, visit close, tender allocations, refund cap and period close. Call providers after commit. Reject retry key reuse with a different payload.

Purge abandoned drafts, expired grants and delivery contact access promptly. Separate account identity from retained commercial evidence. Keep financial documents, corrections and audit evidence under approved jurisdiction-specific schedules, legal holds and restricted access. Anonymize analytics and redact case notes. Enforce deletion in derived stores and replay tombstones after backup restoration. Exact periods require sign-off in 14.
