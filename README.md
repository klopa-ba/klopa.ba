# Klopa – presentation mockup

A clickable demo of a restaurant marketplace for Bosnia and Herzegovina. It has three views: **Customer (Kupac)**, **Business (Objekat)** and **Admin**. Customers order delivery, pickup, or straight to their table by scanning a QR code. Delivery and pickup need a sign-in with Google or email; at the table nobody has to sign in. Payment is always in cash.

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

## Presentation script (10 minutes)

**Before you start:** open `index.html` and click **Resetuj demo**.

### 1. Customer, 2 minutes

1. On the home page, point out the search and the filters, then slide the rows **Besplatna dostava**, **Akcije** and **Istaknuti objekti** sideways. Only venues whose paid promotion Admin approved are in them.
2. Open **Pizzeria Roma**. Show the venue's message, free delivery, the promo code, recommended dishes and the dish search. Tap the code **DOBRODOSLI** to use it.
3. Open a pizza, choose a size and an extra, leave out one ingredient, set the quantity to 2 and add it to the cart.
4. Open **Korpa**. The whole order is on one page: dishes, address, time, note and total. The saved address is already chosen. Switch between **Kuća** and **Posao**: the delivery price and time can change. Only a note and a time are left to fill in.
5. Tick **Treba mi kusur**, enter 50 and place the order.
   *"There is no card. The courier knows in advance what change to bring."*
6. Show the tracking page with the estimated arrival. Remember the order number.

### 2. Business, 1.5 minutes

1. Click **Objekat** in the top bar and open **Narudžbe uživo**. The order is in the **Nova** column.
2. Click **Prihvati** and choose 25 min.
   *"The customer sees this estimate straight away."*
3. Point out the timers: yellow means five minutes left, red means the limit has passed.
4. Move the order through to **Dostavljeno**.
5. Switch **Koraci narudžbe** to **3 koraka**: the board now has only Nova, U toku and Završena. Switch back.
   *"A small kitchen does not need six steps. Each venue chooses."*
6. Click **Simuliraj novu narudžbu** to show the sound and the alert. Tables and online orders sound different; open **Zvukovi** to hear and change them.
7. Point out the red allergy note, the green and red labels for added and removed ingredients, and the drive time on delivery orders.
8. Click **Odbij** on a new order, tick the dish that ran out and decline. The customer sees which dish is missing, and it is switched off in the menu.
9. Open **Blagajna**: the cash from the order is already in the daily report.

### 3. Ordering at the table and loyalty, 2 minutes

1. In **Stolovi**, show the table statuses. Table 9 is asking for the bill. Open a table with orders and click **Prikaži u Narudžbama uživo**: its orders are highlighted and the rest fade.
2. Open **Stolovi i QR kodovi**, tap table 5 and click **Otvori meni kao gost**. This is what the guest sees after scanning.
3. Add a dish worth at least 10 KM, open the cart and click **Pošalji konobaru**. No address, no phone number.
4. Back in **Objekat**, the order is marked **Sto 5**. Accept it and move it to **Posluženo**.
5. In **Stolovi**, open table 5 and click **Naplaćeno, oslobodi sto**. Amra's loyalty card goes from 7 to 8 stamps.
6. Open **Vjernost gostiju** to show the rules and the most loyal guests. Choose where guests earn stamps and where they use the reward: **Online**, **U objektu** or both.
   *"Stamps for online orders, reward only in the venue: that brings delivery customers through the door."*
7. As Amra, open **Kafe Panonika**. The card is full, so put a cheesecake in the cart and tick **Iskoristi nagradu**.

### 4. Zones and order history, 2.5 minutes

1. Open **Dostava i zone**. Choose **Zona 1**, drag over the map, then click **Poništi zadnju izmjenu**. Use **Provjeri mjesto** to see what a customer at that place pays.
   *"No street lists. You paint where you drive."*
2. Click **Nova narudžba**, choose a table, tap two dishes and send. This is for guests without a phone and for phone orders.
3. Open **Sve narudžbe**, search for a phone number or a dish, open an order and add an internal note.
4. Open **Akcije i kodovi**. Filter by **Online**, **U objektu** or both, and change where a code works.
   *"Want more people in the venue? Switch the discount to U objektu."*

### 5. Without a profile, optional

1. In **Kupac → Profil**, click **Odjavi se**.
2. Put a dish in the cart and continue. Sign in with **Google** (choose the new account) or with any email and the code `123456`. Name and phone are asked once.
3. Click **Dodaj adresu**, choose Kuća, Posao or Drugo, type the street and mark it on the map. The next order only needs a choice.
4. To show ordering without signing in, click **Skeniraj kod stola** instead. At the table nothing has to be typed: the order goes to the waiter straight from the cart.

### 6. Notifications and messages to customers, 1.5 minutes

1. In **Objekat → Poruke kupcima**, buy a few messages from the price list, choose who gets the message, type a title and a text, and send it.
   *"No SMS and no email cost. The message goes straight into the app."*
2. Switch to **Kupac**: the bell shows a new notification. Open it, then click the message to open the venue.
3. The bell works in all three views. It shows a timeline of orders, guests, venues and messages, and each view has its own filters.
4. Click the picture in the top right corner: the green dot and the menu show who is signed in. After **Odjavi se** the **Prijava** button takes its place.

### 7. Table reservations and modules, 1.5 minutes

1. In **Kupac**, open **Pizzeria Roma** and click **Izaberi vrijeme**. Choose guests, day and time, then send the request.
2. In **Objekat → Rezervacije**, the request waits at the top. Click **Potvrdi**. The guest gets a notification.
   *"No phone calls. The table, the time and the number of guests are in one list."*
3. Open **Moduli** and switch something off, for example **Dostava**. It disappears from the menu on the left and from the customer page. Switch it back on.
   *"Every venue uses only what it needs."*

### 8. Reports, 1 minute

1. Open **Izvještaji** and switch between Jučer, 7, 14 and 30 dana.
2. Point out the sentence at the top, the sales by service and the busiest hours.
3. Filter by **Za stolom**, then click **Preuzmi za Excel**.

### 9. Admin, 1.5 minutes

1. Click **Admin**. The order you just completed is part of the totals.
   *"Every venue gets 3 months free and then pays a small monthly price. We earn from marketing."*
2. Open **Objekti** and approve **Vegeteka**. Its 3 free months start now.
3. Open **Marketing** and approve the request of **Buregdžinica Kod Mehe**. The venue appears in the free delivery row on the customer home page. Below, **Prodaja poruka** shows which venues bought messages and how many they have left.
4. In the same place, show the attempts to advertise past Klopa: a phone number in a text and a false old price. Click **Upozori** or **Zaustavi marketing**.
5. Open **Kupci** and show the customers with several orders they never picked up. They can be blocked, which is the main protection in a cash-only system.

**If something goes wrong:** click **Resetuj demo** and start again.

## Rules worth knowing

- **Order steps:** switching between 3 steps and all steps never loses an order. Orders in progress show up in the matching column.
- **Modules:** in Moduli a venue switches on or off delivery, pickup, tables, reservations, loyalty, offers and codes, promotion, messages, reports and cash. A module that is off leaves the menu and the customer page, but its data is kept. Delivery, pickup, tables or reservations: at least one stays on. Tables cannot be switched off while a table has an open bill.
- **Reservations:** the venue sets how many guests can have a reservation at the same time, the biggest group, how long a table is kept and how late a guest can reserve. They are confirmed at once or by staff. Times follow the opening hours, up to 30 days ahead. If the venue has tables, the smallest free one that fits is suggested. A guest needs a profile and can have one reservation per venue per day; staff can enter phone reservations for anyone. Switching the module off stops new reservations, and those already made stay valid.
- **Delivery zones** are numbers 1, 2 and 3, painted on the map. Each has its own price, minimum order, ride time and free delivery limit. The longest distance is set in Admin → Postavke platforme.
- **The maps are simplified drawings**, not street maps, so the demo works offline.
- **Sign-in** is a demo: it does not contact Google and sends no email. A real version needs a Google client ID and a server that sends and checks the codes.
- **Messages to customers** reach only people who switched offers on and did not mute the venue. A venue buys from 1 to 1000 messages at once; the more it buys, the less one costs. It can send straight away, as often as it wants, and messages do not expire. One sending uses one message, however many customers get it. The price goes on the monthly bill. Admin sets the price list in Postavke platforme.
- **Price for venues:** 3 months free from the day of approval, then 17 KM a month (about 10 US dollars) and no commission. Both numbers are in Admin → Postavke platforme. Commission is still possible for a single venue, if you agree on it.
- **Marketing is paid:** the rows on the home page, the featured place and offer badges in the venue list need approval from Admin. Messages do not. On its own page a venue shows its offers for free. A venue can buy a row only for an offer it really has. The first place in a row changes every day.
- **Favourite venues:** when a venue starts free delivery or a discount of at least 10 %, customers who have it as a favourite get a notification. Klopa writes the text from the menu and sends at most one alert per venue in 7 days. Customers can mute a venue.
- **No advertising past Klopa:** phone numbers, links, emails and social networks are stopped in descriptions, dishes, messages and replies. Names cannot contain words such as *akcija* or *popust*. The old price of a reduced dish must be a price it really had; after a price rise the lower price counts for 30 days. Admin sees every attempt and can warn the venue or stop its marketing. The word list is `Guard` in `js/core/marketing.js`. It does not read text inside photos.
- **Notifications** are shown inside the app. The timeline covers 14 days for venues and Admin and 30 days for customers.
- **Saved addresses** belong to a city. In the cart the customer sees only the addresses in the venue's city.
- **Guests without a profile** can order only in the venue: at the table with the QR code, or through staff. Staff can also enter phone orders for them. Their orders stay on that device and move to the profile if they create one or sign in. Only guests with a profile collect stamps.
- **Promotions** work online, in the venue or both. The venue sets this for each promo code, reduced dish and message. Free delivery is always online. Offers for the venue only are also shown online, to bring people in.
- **Promo codes** are paid for by the venue and lower the amount on which commission is calculated.
- **Drive time** is shown only to the venue. It is an estimate from the pin: the straight line plus a third, at 25 km/h, plus two minutes to park. It is not live traffic. The time promised to the customer still uses the ride time of the zone.
- **Declining** is possible until the food is ready.
- **Orders entered by staff** carry no commission and skip the **Nova** step.
- **Waiting limits** for tables and pickup are set in Postavke objekta. For delivery the limit is the prep time plus the ride to the zone.
- **Orders at the table:** the guest pays at the end. The money counts in **Blagajna** once staff settle the table.
- **Commission at the table** is a separate setting in Admin → Postavke platforme. It starts at 0 % and matters only for venues on commission.
- **Loyalty:** the venue sets two things separately: where stamps are earned and where the reward is used (online, in the venue or both). At the table a stamp is added when staff settle the bill, online when the order is delivered or picked up. There is at most one stamp per guest per day, above the minimum amount without delivery. Staff can also add a stamp by phone number.
- **Reward online:** the customer ticks it in the cart. It never covers the delivery fee. If the order is declined or cancelled, the stamps go back to the card; if the customer does not pick it up, they do not.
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
  shop.css              Maps, zones, offers, order history, staff entry
  feed.css              Notifications, messages, account picture
  marketing.css         Home page rows, marketing pages
  modules.css           Modules page, reservations
img/                    Logo and app icon
js/
  data/
    venues.js           Cities, types, venues, customers, reviews
    maps.js             Simplified city maps and venue positions
    dishes.js           Dishes, allergens, options, labels, ingredients
    seed.js             Builds the starting state and 60 days of orders
    texts.js            All interface texts in Bosnian and English
  core/
    i18n.js             Language, KM amounts, dates
    art.js              Food drawings and icons
    map.js              Draws maps and zones, works out the zone of a place
    qr.js               Draws QR codes, works offline
    store.js            Saving in the browser, reset, sync between windows
    domain.js           Rules: opening hours, cart, order statuses, statistics
    marketing.js        Paid places, plans, favourite alerts, checks against free advertising
    modules.js          Modules a venue can switch off, rules for reservations
    ui.js               Shared interface parts
    feed.js             Notifications, rules for messages to customers, account picture
  customer/             signin.js, addresses.js, browse.js, ordering.js, dinein.js, booking.js, account.js
  business/             orders.js, entry.js, history.js, tables.js, menu.js, delivery.js, offers.js, marketing.js, messages.js, reports.js, loyalty.js, manage.js, reservations.js, modules.js
  admin/                dashboard.js, manage.js, marketing.js
  app.js                Navigation, events and start-up
```

## Common changes

| Change | Where |
|---|---|
| Logo | `img/logo.svg`, `img/icon.svg`, `img/icon-180.png` |
| Colours | `css/tokens.css` |
| Add or edit a venue | `VENUE_SEED` in `js/data/venues.js` |
| Dishes and prices | `js/data/dishes.js` |
| Tables, dine-in and loyalty in the demo | `DINE_SEED` in `js/data/venues.js` |
| Reservations and switched-off modules in the demo | `BOOKING_SEED`, `OFF_SEED` in `js/data/venues.js` |
| Which venues use 3 steps | `SIMPLE_WORKFLOW` in `js/data/venues.js` |
| City maps, where venues are | `js/data/maps.js` |
| Zone prices | `zones` in `VENUE_SEED`, `js/data/venues.js` |
| Promo codes, free delivery, messages in the demo | `OFFER_SEED` in `js/data/venues.js` |
| Paid places in the demo | `AD_SEED` in `js/data/venues.js` |
| Any interface text | `js/data/texts.js` |
| Free months, monthly price, marketing prices | Admin → Postavke platforme, or `settings` in `js/data/seed.js` |

After changing a data file, click **Resetuj demo** to load it.

## From demo to real product

- **Data:** pages read and write only through `state` and `Store`. A real version replaces `js/core/store.js` with calls to a server.
- **Rules:** prices, minimum order, statuses and commission are calculated in `js/core/domain.js`. A real server must calculate them again and not trust the browser.
- **Not included:** real sign-in and permissions, phone number confirmation by SMS, push notifications on a phone while the app is closed, real street maps, a courier view, VAT, invoices and fiscal receipts.
- **Photos:** food drawings stand in for photos. A business can already upload a photo for each dish.
