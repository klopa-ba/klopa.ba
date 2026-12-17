# 23 · Formulas and partner decisions

Use [the partner preview](partners.html) to change quantities, discounts, booking capacity and the selected services. This document distinguishes existing behavior from proposed corrections. Amounts are illustrative KM. Use integer hundredths for money, round each discount once, and display two decimals. No new prices have been agreed.

## Customer and checkout

| Rule and evidence in js/ | Calculation and example | Decision or boundary test |
| --- | --- | --- |
| Line total · core/domain.js:18–21,154–158 | Quantity × (channel price + selected option deltas). Two 10 KM items with 1 KM extra each cost 22 KM | Store the selected price and option labels at submit. A later change requires review. A size delta applies once |
| Minimum · core/domain.js:171–179 | Missing = max(0, minimum − merchandise subtotal). 11.50 against 12 leaves 0.50. Exactly 12 qualifies | Current threshold precedes discounts and excludes delivery. Apply only to delivery. Decide whether authorized phone orders can override |
| Delivery fee · core/domain.js:58–65,173 | Require coverage first. Within zone use zero for free-delivery code or positive threshold met, else zone fee. At 25 on threshold 25, fee 0 | Outside zone is unavailable, never a zero-fee quote. Switching to pickup clears the fee. Show conditional free delivery as Free from 25 KM |
| Code · core/domain.js:188–201 | Percentage reduction = min(subtotal, stated cap if any, rounded subtotal × rate). Fixed amount cannot exceed subtotal. At 22 and 10%, reduction 2.20 | Validate dates, channel, usage, loyalty and minimum. Limit one code. Recheck on service change |
| Reward · core/domain.js:174–177 and core/loyalty.js:77–81 | Online reward follows code. Amount capped by remaining food, percentage on remaining food, item reward uses highest eligible unit. At table apply at settlement | Decide if rewards stack and whether extras qualify. Reverse reserved benefit once on cancellation |
| Cash due · customer/ordering.js:80–94 | Subtotal − code − reward + delivery. 22 − 2.20 − 0 + 3 = 22.80. Change from 30 is 7.20 | Reject insufficient tender if change requested. Separate requested change from collected cash. No automatic fees or tips |
| Promise · core/categories.js:34–37 and core/domain.js:245 | Immediate order ETA = acceptance time or creation estimate + preparation + zone travel. 12.10 plus 20 and 12 minutes gives 12.42. Pickup uses 20 minutes only | Scheduled promises use selected time. Validate lead, stock and opening at fulfilment time. Notify on a later accepted time |
| Travel · core/domain.js:63 | Estimated route km = straight distance × 1.35. Drive minutes = max(3, round(route km ÷ 25 × 60 + 2)). At 5 km straight line estimate 18 min | This is a separate demo estimate. Use the published zone time for the promise and avoid adding travel twice |

## Booking, table and shift

- **Booking capacity today.** core/modules.js:51–100 uses 30-minute steps, 30-day horizon, lead for customers and one hold duration per venue. It checks all overlapping parties against the seat count. Slots stop 60 minutes before closing regardless of hold duration. A 21.00 start with closing at 22.00 and a 120-minute stay can exceed closing.
- **Proposed scheduling.** Require start at or after the bookable opening and lead cutoff. Require end plus reset buffer by service close unless an explicit late-seating policy allows otherwise. For intervals [start,end), two bookings overlap when start A is before end B and start B is before end A. Back-to-back is valid with zero buffer. Expired and cancelled holds must be released.
- **Seats versus tables.** Proposed free seats = minimum remaining capacity over every overlapping time segment. With 20 places and 16 concurrently held, four fit and five do not. Two separate two-seat tables cannot guarantee one table of four. For assigned mode require a free suitable table or approved join. Preserve the old booking if an edit fails. An existing booking excludes itself during the edit.
- **Table total.** Sum active-visit tickets excluding cancelled and rejected items, subtract settled allocations and approved credits only once. Display pending and served subtotals separately. With two served tickets of 14 and 9 and 10 already allocated, 13 remains. The partial payment example is proposed. core/domain.js:295–319 currently settles together after live orders finish. Keep one cash bill initially.
- **One-person mode.** Acceptance, preparation, handoff and payment are separate facts even on one screen. Dedicated waiter, kitchen or driver views only redistribute actions. Do not count their copies as new orders. An operator can close a delivered order with unpaid status only through an explicit exception.
- **Shift reconciliation.** Expected till = opening float + recorded cash collections − cash returns + cash in − cash out. Variance = counted − expected. With 50 float, 160 collected, 10 returned and 195 counted, expected 200 and variance −5. Preserve corrections and actual collection date.

## Shop and admin reports

business/orders.js:37 currently uses Stats.paid for today and Stats.revenue for yesterday. core/domain.js:325–330 includes served unpaid tables in completed value and treats completed non-table orders as paid. With 100 completed and 20 uncollected each day, the dashboard can compare 80 to 100 and imply a 20% decline despite equal collections. Compare the same measure and elapsed period on both days.

| Proposed metric | Formula | Example or guard |
| --- | --- | --- |
| Service adoption | Distinct branches live for service ÷ eligible branches | One branch offering four services counts once overall. Distinguish sold, published and temporarily paused |
| Menu usage | Count menu opens, QR opens and item views by origin | Scans are events. Do not label them unique diners |
| Booking show rate | Seated ÷ (seated + no-shows) for elapsed confirmed visits | 18 arrivals and 2 misses gives 90%. Exclude future, cancelled and pending |
| Order acceptance | Accepted at least once ÷ requests reaching merchant decision | Exclude customer withdrawal before decision. Show unanswered requests separately |
| Food value | Completed food line amounts before discounts. Show discounts, delivery and corrections separately | Do not include cancelled or rejected tickets. Publish exact GMV basis |
| Average order value | Sum of completed final ticket totals ÷ completed ticket count | A shared table can contain multiple orders. Show visit average separately |
| Outstanding | Agreed amount due after credits − net payments applied | A failed delivery stays unresolved until reviewed. Do not mark it collected |
| Preparation | Ready timestamp − preparation start. Show median and late count | If quick mode lacks a timestamp show unavailable. Do not invent zero minutes |
| Ad performance · core/marketing.js:93–95 | Clicks ÷ impressions, attributed completed orders ÷ clicks | Report campaign separately from organic. With zero denominator show unavailable |
| Monthly recurring revenue | Sum effective monthly contracted recurring charges at date, excluding one-offs, tax and free periods | Show contracted, billed, received and overdue separately. Direct-only branches contribute subscription income too |

## Admin and shop pricing discussion

Current defaults in core/plans.js:7–17,35–59,78–105. An individual subscription adds the base menu once, plus selected paid services. Pickup and delivery share the online charge. The amounts below use full months without trial, VAT, negotiated overrides or one-off purchases.

| Shop request | Current individual calculation | Partner question |
| --- | --- | --- |
| Menu only | 9 KM | Does the printed read-only QR come with it? |
| Bookings only | 9 + 12 = 21 KM | Recommend considering 12 KM standalone using the existing booking component. Decide whether a separate platform fee is justified |
| Table ordering only | 9 + 19 = 28 KM | Should QR service include the underlying item catalog? |
| Pickup, delivery or both | 9 + 25 = 34 KM | Keep the shared charge while letting shops enable either one independently? |
| All four ordering and booking channels | 9 + 25 + 19 + 12 = 65 KM | Current Sales package is 59 KM including languages. Offer the cheaper bundle without activating unwanted features |
| Optional staff screens | No separate price found | Choose included or paid. Never add a charge simply because a role exists |

Current Start, Sales and Everything packages are 17, 59 and 99 KM. Compare only packages that cover the requested services, plus any uncovered add-ons. Show the lowest comparable offer and explain differences. Keep all unselected features off. Never force a package change.

- **Current proration.** Per recurring line = round(monthly price × billable calendar days ÷ days in month, 2). First charged day follows the free-through date. End date is exclusive. Example 25 × 12 ÷ 30 = 10 KM. For an invoice add approved one-offs once, apply the configured tax rate to the agreed base and separate it from customer food receipts. No tax applicability is assumed here.
- **Plan change.** A pre-existing line may continue until month end while a new package starts today. This can overlap paid service coverage. Show remaining current charges, proposed credits and next month separately. Recommend scheduling downgrades at the boundary and crediting duplicated coverage on immediate upgrades.
- **Price versus activation.** Current plan lines store a price but package contents are looked up dynamically. Version the accepted service list too. An admin price edit must not silently change a shop’s agreed features. Pause is operational. Contract cancellation changes future billing.
- **Owner agreement.** Record the previous configuration, new selections, optional staff screens, effective date, price summary and confirmation by admin and owner. Show the current configuration until cutover.

## Six-minute partner walkthrough

1. Start with Café. Show the read-only menu, no ordering, and direct link. Switch to marketplace. Ask whether the owner expects any other tools.
2. Select Bookings only. Change the party from four to five. Review the missing menu requirement and price choice. Decide whether guests need an account or a verified booking link.
3. Select Table QR. Ask who handles a second round and the bill. Enable waiter, then turn it off and confirm the operator still sees calls.
4. Select Bakery. Verify no delivery address. Select Pizzeria. Lower quantity to one and observe the minimum, then raise it to three for free delivery.
5. Turn kitchen and driver on individually. Compare the Shop view before and after. Remove delivery and confirm driver clears automatically.
6. Open Admin. Review visibility, setup, effective price and remaining work. Record which standalone services to demonstrate first. These decisions precede further implementation.
