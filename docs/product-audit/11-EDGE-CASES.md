# 11 · Operational failure playbook

M1 means represent a recoverable interface now. Deferred scenarios require mock coverage before enabling that channel. Concurrent and provider cases additionally require integration tests regardless of UI.

| Scenario | Mock timing | Expected result |
| --- | --- | --- |
| A customer orders while a restaurant is closing. | M1 | Check cutoff on server, offer next valid time, honor already accepted work |
| A product becomes unavailable during checkout. | M1 | Return exact removed line and safe alternatives, preserve other lines and require consent |
| A product price changes while it is in the cart. | M1 | Show price difference and new expiry, refuse old quote |
| Two customers reserve the last available table simultaneously. | Before reservations | Lock overlapping capacity, return alternatives to loser |
| Multiple customers order from the same table. | Before QR | Give each guest a grant and request key, sum separately under one visit lock |
| A restaurant rejects an order after payment. | M1 cash / before cards | Release reserved benefits, void authorization or queue refund with reference |
| A payment succeeds but order creation fails. | Before cards | Persist payment intent first, reconcile unmatched capture, do not fulfil twice, alert finance |
| The customer submits the same order twice. | M1 | Reuse submission key and show same order after timeout |
| A business loses its internet connection. | M1 | Show last sync, stop new intake after heartbeat threshold, reconcile missed tickets before resuming |
| A kitchen printer stops working. | M1 | Keep visible kitchen queue, require acknowledgement and mark reprints |
| A driver becomes unavailable. | M1 | Call shift lead, reassign or agree revised promise, record failure |
| A customer provides an incorrect delivery address. | M1 | Require contact and approved re-quote, never silently substitute address |
| A QR code is scanned outside the restaurant. | Before QR | Allow read-only browse, require fresh staff confirmation for writes |
| A customer leaves without paying. | Before QR | Keep unpaid exception open, require manager write-off and retain visit evidence |
| A reservation customer does not arrive. | Before reservations | Apply grace, mark no-show, release hold and allow reviewed correction |
| A business temporarily stops accepting orders. | M1 | Block new submissions immediately, keep accepted queue, explain reopening |
| A business owner manages multiple branches. | M1 | Show selected branch persistently, discard unsafe cross-branch edits |
| A business subscription expires during active operations. | M1 | Freeze new sales after grace, preserve fulfilment, invoices and open cases |
| A restaurant receives more orders than it can prepare. | M1 | Throttle slots, pause intake and disclose revised ETA before acceptance |
| Employees attempt unauthorized actions. | M1 | Deny action on server and log actor, resource and denial without leaking details |
| Two employees edit the same order simultaneously. | M1 | Reject second stale version, show latest event and require fresh intent |
| A payment or delivery provider sends a duplicate callback. | Before integrations | Verify signature and event ID, deduplicate atomically, acknowledge repeat without another event |

Also test a midnight handoff, DST gap and repeated hour in Europe/Sarajevo, suspended merchant with confirmed bookings, cancellation racing acceptance, last loyalty reward used on two devices, refund after close, old QR after table reuse, edited allergen after submission and loss of an admin device. Freeze the original promise, resolve one event under a lock, retain history and alert the accountable role. Represent financial and security exceptions in M1, remaining cases before the relevant feature launches.
