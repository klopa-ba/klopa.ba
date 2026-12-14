# Klopa – presentation mockup

A clickable demo of a restaurant marketplace for Bosnia and Herzegovina. It has three views: **Customer (Kupac)**, **Business (Objekat)** and **Admin**. Customers order delivery, pickup, or straight to their table by scanning a QR code. Payment is always in cash.

There is no server, no real payment and no real data. All names, phone numbers, orders and reviews are made up.

## How to open it

Double-click `index.html`. It needs no installation and works offline. Use a current version of Chrome, Edge or Firefox.

- The dark bar at the top switches between the three views.
- **Resetuj demo** returns everything to the starting state. Do this before every presentation.
- `index.html?venue=pizzeria-roma` opens one venue directly. The other addresses are the `id` values in `js/data/venues.js`.
- `index.html?venue=pizzeria-roma&t=CODE` is the address inside a table's QR code. It opens the menu for that table.
- **BS / EN** changes the language.
- Orders and changes are saved in the browser. Two windows of the same browser stay in sync, so you can show the customer in one and the business in the other.

Between 21:00 and 9:00 the venues behave as if it were 12:30, so an evening presentation does not show everything closed. You can turn this off under Admin → Postavke platforme → Demo sat.

## Presentation script (8 minutes)

**Before you start:** open `index.html` and click **Resetuj demo**.

### 1. Customer, 2 minutes

1. On the home page, point out the search, the filters and the featured venues, which pay to come first.
2. Open **Pizzeria Roma**. Show the opening hours, delivery areas and menu.
3. Open a pizza, choose a size and an extra, set the quantity to 2 and add it to the cart.
4. Open **Korpa** and continue to checkout. The address is already filled in.
5. Tick **Treba mi kusur**, enter 50 and place the order.
   *"There is no card. The courier knows in advance what change to bring."*
6. Show the tracking page with the estimated arrival. Remember the order number.

### 2. Business, 1.5 minutes

1. Click **Objekat** in the top bar and open **Narudžbe uživo**. The order is in the **Nova** column.
2. Click **Prihvati** and choose 25 min.
   *"The customer sees this estimate straight away."*
3. Point out the red timers: these customers have waited 20 minutes or longer.
4. Move the order through to **Dostavljeno**.
5. Switch **Koraci narudžbe** to **3 koraka**: the board now has only Nova, U toku and Završena. Switch back.
   *"A small kitchen does not need six steps. Each venue chooses."*
6. Click **Simuliraj novu narudžbu** to show the sound and the alert.
7. Open **Blagajna**: the cash from the order is already in the daily report.

### 3. Ordering at the table and loyalty, 2 minutes

1. In **Stolovi**, show the table statuses. Table 9 is asking for the bill.
2. Open **Stolovi i QR kodovi**, tap table 5 and click **Otvori meni kao gost**. This is what the guest sees after scanning.
3. Add a dish worth at least 10 KM and click **Pošalji u kuhinju**. No address, no phone number.
4. Back in **Objekat**, the order is marked **Sto 5**. Accept it and move it to **Posluženo**.
5. In **Stolovi**, open table 5 and click **Naplaćeno, oslobodi sto**. Amra's loyalty card goes from 7 to 8 stamps.
   *"Delivery never earns a stamp. Guests have to come in."*
6. Open **Vjernost gostiju** to show the rules and the most loyal guests.

### 4. Reports, 1 minute

1. Open **Izvještaji** and switch between Jučer, 7, 14 and 30 dana.
2. Point out the sentence at the top, the sales by service and the busiest hours.
3. Filter by **Za stolom**, then click **Preuzmi za Excel**.

### 5. Admin, 1.5 minutes

1. Click **Admin**. The order you just completed is part of the totals.
   *"Our revenue comes from commission, subscriptions and featured listings."*
2. Open **Objekti**, approve **Vegeteka** and show that each venue has its own commission or subscription.
3. Open **Baneri i promocije** and approve a featured listing request. The venue moves to the top of the customer home page.
4. Open **Kupci** and show the customers with several orders they never picked up. They can be blocked, which is the main protection in a cash-only system.

**If something goes wrong:** click **Resetuj demo** and start again.

## Rules worth knowing

- **Order steps:** switching between 3 steps and all steps never loses an order. Orders in progress show up in the matching column.
- **Orders at the table:** the guest pays at the end. The money counts in **Blagajna** once staff settle the table.
- **Commission at the table** is a separate setting in Admin → Postavke platforme. It starts at 0 %.
- **Loyalty:** a stamp is added when staff settle the bill, at most one per guest per day, above the minimum bill. Staff can also add a visit by phone number for guests who ordered from a waiter.
- **Reports** end yesterday, because today is not finished. Each period is compared with the one before it, and yesterday with the same day last week.
- **Scanning with a real phone:** the code works, but there is no server, so an order placed on a phone stays on that phone. In a presentation, use **Otvori meni kao gost**. When the page is opened by double-clicking, the codes point to `klopa.ba`.

## Folder structure

```
index.html              Loads the styles and scripts in order
css/
  tokens.css            Colours, spacing, text sizes
  components.css        Buttons, forms, tables, receipts, charts
  customer.css          Customer view
  workspace.css         Business and Admin views
  dinein.css            Tables, QR codes, loyalty cards, service labels
  reports.css           Business reports
js/
  data/
    venues.js           Cities, types, venues, customers, reviews
    dishes.js           Dishes, allergens, options
    seed.js             Builds the starting state and 60 days of orders
    texts.js            All interface texts in Bosnian and English
  core/
    i18n.js             Language, KM amounts, dates
    art.js              Food drawings and icons
    qr.js               Draws QR codes, works offline
    store.js            Saving in the browser, reset, sync between windows
    domain.js           Rules: opening hours, cart, order statuses, statistics
    ui.js               Shared interface parts
  customer/             browse.js, ordering.js, dinein.js, account.js
  business/             orders.js, tables.js, menu.js, reports.js, loyalty.js, manage.js
  admin/                dashboard.js, manage.js
  app.js                Navigation, events and start-up
```

## Common changes

| Change | Where |
|---|---|
| Name, colours | `UI.logo` in `js/core/ui.js`, `css/tokens.css` |
| Add or edit a venue | `VENUE_SEED` in `js/data/venues.js` |
| Dishes and prices | `js/data/dishes.js` |
| Tables, dine-in and loyalty in the demo | `DINE_SEED` in `js/data/venues.js` |
| Which venues use 3 steps | `SIMPLE_WORKFLOW` in `js/data/venues.js` |
| Any interface text | `js/data/texts.js` |
| Commission, subscription and promotion prices | Admin → Postavke platforme, or `settings` in `js/data/seed.js` |

After changing a data file, click **Resetuj demo** to load it.

## From demo to real product

- **Data:** pages read and write only through `state` and `Store`. A real version replaces `js/core/store.js` with calls to a server.
- **Rules:** prices, minimum order, statuses and commission are calculated in `js/core/domain.js`. A real server must calculate them again and not trust the browser.
- **Not included:** sign-in and permissions, phone number confirmation, notifications, maps, a courier view, invoices and fiscal receipts.
- **Photos:** food drawings stand in for photos. A business can already upload a photo for each dish.
