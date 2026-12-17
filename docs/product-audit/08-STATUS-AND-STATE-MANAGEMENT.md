# 08 · State contracts

Staff labels indicate who performs the action when that optional workspace is active. Otherwise the operator updates the same record. See 22 for assisted activation and visibility.

Current core/domain.js:5–9,227–242 maps new, accepted, preparing, ready, delivering, completed and exceptions. Simple mode can jump straight from preparing to completed. Customer steps omit ready for some channels. Orders.move writes a supplied status without enforcing the graph. core/modules.js:54–61 derives expired and done for display while holds uses persisted status. A pending booking that appears expired may still consume overlapping inventory. core/plans.js:64 periodically applies services. None of these are independent concurrent state machines enforced by a trusted service.

## Proposed allowlist

Each arrow is a permitted command by the stated actor. A slash indicates alternatives. Automatic work runs against the latest version. All absent transitions fail with conflict, including terminal reversals. Store actor, time, previous and new state, command key and reason. Commit the event with the record and notify only after commit.

| Aggregate | Normal path and actor | Exceptions, automation and invalid examples | Notice and money |
| --- | --- | --- | --- |
| Order | Member/staff creates new → cashier accepts → kitchen preparing → ready → driver dispatched → delivered or cashier picked up or waiter served → closed | Member cancels new only, cashier rejects through preparing with reason, manager handles later failures, auto-escalate timeout. No pickup dispatch or early close | Guest and shift each step, restore benefits on void, close after financial disposition |
| Payment | Cashier due → collected. Later provider initiated → authorized → captured | Provider failure or expiry before capture, void authorization on cancellation, no client capture or assumed cash | Receipt to payer, unmatched provider result to finance |
| Refund | Agent requested → independent approved → processing → settled | Reject with reason or retry failed attempt under same key, cap cumulative amount, no refund of unpaid cash | Notify payer and finance, append negative entry |
| Delivery | Dispatch queued → assigned → acknowledged → in transit → delivered | Reassign before pickup, failure → retry or returned, auto flag overdue, no dispatch before ready | Recipient and dispatch see ETA, reconcile cash separately |
| Reservation | Host or auto pending → confirmed → seated → finished | Decline pending, cancel pending or confirmed, timeout pending, host no-show after grace, no duplicate holds | Guest and host receive changes, release inventory, no pilot deposit |
| Table visit | Waiter open → active → bill locked → settled → closed | Manager unlock before collection only, expire participant grants on close, no add while locked or close with live tickets | Notify participants and cashier, unresolved debt needs approved write-off |
| Business | Applicant draft → pending → verified → active | Reviewer returns for changes, platform suspends or reactivates after review, archive after obligations. Branch pause is separate | Notify owner and affected buyers, preserve debts |
| Employee | Manager invited → user active → manager suspended or revoked | Expire unused invitations, require reissue after revocation, never remove last owner | Notify user and owner, invalidate sessions |
| Subscription | Owner trial → active → grace → restricted → ended | Automatic period checks, cleared payment restores grace or restricted to active, cancellation at term, no retroactive repricing | Notify owner and billing, protect outstanding fulfilment |
| Support | Requester open → agent assigned → in progress → resolved → closed | Waiting for reply may resume, auto escalate overdue, reopen by policy, no silent delete | Public replies to requester, internal notes private, separate credit decision |
| Promotion | Merchant draft → reviewer approved → scheduled → live → expired | Reject to draft, pause and revalidate before resume, stop permanently, no redemption outside approved interval | Inform merchant, freeze funded discount per sale |

Simple mode should group labels only. A ticket can be served while unpaid, or refunded after completion. Keep service, payment, entitlement and complaint states independent. Enforce unique version per transition and re-read on conflict. A provider callback cannot reopen a cancelled order.
