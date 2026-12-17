# 07 · Cross-role journeys

Read kitchen, waiter and driver steps as responsibilities. One operator may perform them without any specialist screens. Only run workflows for the selected services.

The last column records local behavior and gaps. Other columns describe target operation. Short file names map to 01. Customer actions use customer/, merchant actions business/, platform actions admin/ and shared rules core/. Notify the initiating role on every outcome and affected counterpart on status changes. Use a durable inbox plus urgent staff alert for new work, email for contracts, receipts and bookings, and an on-call alert for unresolved failures. Search and draft changes stay on screen. Admin reads exceptions only.

| Journey and precondition | Customer | Business | Platform | Expected outcome, data and money | Alternative or failure | Current trace |
| --- | --- | --- | --- | --- | --- | --- |
| 1. Business registration and approval — Partner submits / valid contact | Submit and track | Provide proof and correct gaps | Verify then approve | Pending → active, create business and branch, no charge until agreed start | Return duplicate application or decline with reason | account:75 → shops:69, configurable auto-live lacks verification |
| 2. Business subscription activation — Plan selected / verified owner | See eligible services | Confirm price and date | Authorize plan | Trial → active, snapshot terms and open billing period | Decline price or hold missing payment proof | billing:60 → plans:67, local activation |
| 3. Business menu creation and publication — Manager saves / approved taxonomy | Read latest offer | Preview and publish | Moderate disputed claims | Draft → published, freeze revision, preserve sold prices | Reject invalid allergens or roll back | menu:54 → browse:166, direct edits |
| 4. Customer discovery and business selection — Search / active listing | Choose city and filters | Maintain accurate availability | Curate terms and visibility | Results → selected branch, create draft on add, no charge | No results or outside area prompts alternatives | categories:57 → browse:28, geometry simulated |
| 5. Online delivery order — Member submits / address covered | Confirm fee and cash | Accept, prepare, dispatch, collect | Monitor exceptions | New → delivered, store snapshot and cash event | Pause, price change or failed address returns to review or dispatch desk | ordering:80 → orders:136 → dashboard:43, no delivery evidence |
| 6. Customer pickup order — Member submits / pickup enabled | Confirm time and show reference | Accept, prepare, verify reference, collect | Trace dispute | New → ready → collected, one receipt link | No-show with reason, leave unpaid | ordering:80 → orders:129, no collection proof |
| 7. Manual phone order — Caller requests / authorized staff | Confirm phone details verbally | Enter items, read total, confirm source | Review overrides | Staff ticket → preparing, record tender due | Below minimum requires logged override, retry via reference | entry:33 auto-advances and warns only |
| 8. QR code table order — Guest scans / active table | Verify seat, send ticket | Approve presence, accept | Investigate suspicious activity | Visit opens → ticket, tab due | Invalid code gives menu only, remote attempt denied | dinein:35 → domain:288, reusable code |
| 9. Additional ordering during a table session — Guest adds / visit open | Send another ticket | Accept into same visit | Review dispute only | Append order, update unpaid total | Locked bill refuses add, duplicate key returns original | domain:295 aggregates table without visit |
| 10. Kitchen order preparation — Cashier accepts / valid ticket | Read ETA | Kitchen starts and marks ready | Monitor delays | Accepted → preparing → ready, timestamp lines, no collection | Stock failure prompts rejection or agreed change, printer failure uses board | orders:86 and 129, no station acknowledgement |
| 11. Driver assignment and delivery — Dispatch / ready delivery | Read revised ETA | Assign, acknowledge, hand off and reconcile | Escalate stuck job | Assigned → delivered, record collection independently | Unavailable driver reassigns, failed delivery remains open for resolution | domain:227 only delivery step |
| 12. Table reservation — Member selects / enabled slot | Submit party and note | Confirm capacity or decline | Review incident | Pending → confirmed, hold inventory, no deposit | Lost race offers next slots, no-show releases | booking:29 → modules:92, nullable assignment |
| 13. Reservation modification and cancellation — Guest requests change / upcoming | Choose replacement or cancel | Approve and release old hold | Review late dispute | Swap or cancel atomically, no fee by default | Conflict preserves original, late request routes to host | booking:52 cancellation only |
| 14. Customer payment — Cash offered / amount due | Verify receipt and change | Count and record tender | Reconcile variance | Due → collected, append journal and POS reference | Insufficient cash or mismatch remains due | domain:308 and 329, non-table assumption |
| 15. Order cancellation and refund — Cancel or dispute / owned ticket | Cancel new or request help | Stop work if allowed, verify tender | Approve and reconcile exception | Cancelled or rejected, release benefits, refund only collected amounts | Accepted race routes to manager, failed return remains payable | ordering:122 → loyalty:91, no refund journal |
| 16. Customer complaint — Member reports / order exists | Choose issue and follow case | Respond with permitted facts | Assign, resolve and notify | Open → resolved, retain messages, separate adjustment | Urgent safety case escalates, duplicate links to existing case | account:44 → manage:27, limited branch routing |
| 17. Customer review and business response — Completed order / eligible reviewer | Submit once | Publish response | Moderate appeal | Pending review → visible, update rating, no payment | Duplicate refused, disputed content hidden pending decision | account:35 → business/manage:60, moderation incomplete |
| 18. Business subscription expiration — Term ends / unpaid renewal | See affected services unavailable | Finish obligations and renew | Review grace and invoice | Active → grace → restricted, stop new sales and preserve balances | Payment restores access, unresolved orders stay visible | plans:64, no verified dunning |
| 19. Business suspension — Operator intervenes / documented reason | See unavailable or receive case update | Stop intake and resolve existing work | Suspend, review and reinstate | Active → suspended, log reason and billing cutoff | Emergency safety stop cancels with remediation, appeal stays logged | shops:69 → plans:69, no obligation queue |
| 20. Temporary business closure — Manager pauses / branch active | See pause and recheck draft | Finish queue, set reopening | Observe persistent outage | Open → paused, retain accepted prices, no new charge | Stale checkout rejected, extended closure alerts bookings | orders:33 → domain:56, no timed recovery |

## Proposed order contract


```mermaid
sequenceDiagram
 participant C as Customer
 participant S as Order service
 participant B as Branch
 participant A as Operations
 C->>S: Submit quote and retry key
 alt Quote or eligibility changed
 S-->>C: Review changes
 else Valid
 S->>S: Commit order, lines and event
 S-->>C: Reference and pending status
 S-->>B: New ticket
 alt Accepted
 B->>S: Accept with time and version
 S-->>C: Promise and progress
 B->>S: Record handoff and separate tender
 S-->>C: Outcome and receipt reference
 else Refused or timed out
 S-->>C: Reason and next action
 S-->>A: Escalate unmatched payments
 end
 end
```

## Access and publication


```mermaid
flowchart LR
 A[Application] --> B{Verified?}
 B -->|No| C[Corrections]
 C --> A
 B -->|Yes| D[Grant owner and plan]
 D --> E{Branch and menu ready?}
 E -->|Yes| F[Publish eligible channels]
 E -->|No| G[Private setup]
 F --> H[Pause new intake]
 H --> I[Resolve existing commitments]
```

## Visits and bookings


```mermaid
flowchart TD
 A[Requested time] --> B{Lock capacity}
 B -->|Conflict| C[Offer alternatives]
 B -->|Available| D[Confirm and hold]
 D --> E[Seat and open visit]
 F[Walk in] --> E
 E --> G[Approve guest grant]
 G --> H[Send ticket]
 H -->|Another round| H
 H --> I{All served?}
 I -->|No| H
 I -->|Yes| J[Lock bill and collect]
 J --> K[Close and revoke grants]
```
