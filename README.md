# Klopa – presentation mockup

The QR table module now records three staff requests. A guest can send menu items, call a waiter, or ask for the bill. These requests appear as cards in the existing Business → Live orders columns, alongside delivery and pickup orders, and respond to the table filter. A waiter can accept a table order and choose a preparation time, or refuse it with a reason. Accepted table orders move to In progress and complete automatically when their time expires; the completed card blinks for five minutes so staff can verify the table. Staff then confirm completion or correct the outcome with a recorded reason. A correction can reopen the request for five minutes or record that it was not completed. The waiter can add five minutes while it is in progress. Preparation choices for delivery and pickup include 5 and 90 minutes. Staff enter food orders in their own POS. Business → Tables contains QR codes and timing settings. QR requests do not enter the kitchen, payment, or POS workflow. A QR-only shop can enable Tables and the digital menu without pickup or delivery.

The browser-local demo plays sound while the business page is open. Locked-screen push notifications, a shared staff shift roster, and guaranteed first-person assignment across devices require the future server and notification service. A 3-hour QR session is the configurable default.

**Business → Delivery** shows the live OpenStreetMap editor in the shop’s city. Pin the shop, select a zone, tap its boundary points, then choose **Finish boundary**. Use **Test location** to check pricing and **Publish zones** to apply the draft. The lower number wins where zones overlap. Demo grid shops retain their existing rules until a live plan is published. Published zones use confirmed street map pins at checkout. Older addresses need a new pin for those shops. The editor needs internet access and an HTTP or HTTPS page. On Windows, double-click **Start Klopa.cmd** with Python 3 installed and keep its window open. It opens the editor at `http://127.0.0.1:8000`. Order details and the driver screen include a direct Google Maps route link.

KLOPA helps shops organize online orders, table orders, and reservations on a phone or tablet. Shops enter sales in their own POS or cash register manually. The mockup does not connect to those systems.

For shops using the simple order workflow, **Business → Orders → Timed completion** can mark accepted delivery and pickup orders complete when the selected preparation time expires. Staff can extend the time. Every completed pickup or delivery order has **Correct outcome** on the board and in Order history. Staff choose **Still in progress** or **Customer did not receive**, select an issue type, and write a reason. The correction is recorded in the order notes and correction history. If cash collection was already confirmed, the issue is recorded while the completed and collected status stays intact. The timed setting applies to newly accepted orders.

A clickable demo of a restaurant marketplace for Bosnia and Herzegovina. It has three views: **Customer (Kupac)**, **Business (Objekat)** and **Admin**. Customers order delivery or pickup; at a scanned QR table they send menu items or a service request to the waiter. Delivery and pickup need a sign-in with Google or email; at the table nobody has to sign in. Payment is handled by the shop outside this tool.

There is no server, no real payment and no real data. All names, phone numbers, orders and reviews are made up.

## How to open it

Double-click `index.html` for the offline demo. For drawing on a real street map, open **Start Klopa.cmd** and keep its window open. The browser stores demo changes separately for the file and local web server versions.

- The dark bar at the top switches between the three views. **Promjene** in the same bar is the change log: a timeline of every update, with links to the place in the demo.
- **Resetuj demo** returns everything to the starting state. Do this before every presentation.
- `index.html?venue=pizzeria-roma` opens one venue directly. The other addresses are the `id` values in `js/data/venues.js`.
- Add `&daily=1` for the daily offer, `&rate=1` for the review page, or `&lang=de` for the menu in German (`tr` for Turkish, `en` for English).
- `index.html?venue=pizzeria-roma&t=CODE` is the address inside a table's QR code. It opens the menu for that table.
- **BS / EN** changes the language.
- Orders and changes are saved in the browser. Two windows of the same browser stay in sync, so you can show the customer in one and the business in the other.

Between 21:00 and 9:00 the venues behave as if it were 12:30, so an evening presentation does not show everything closed. You can turn this off under Admin → Postavke platforme → Demo sat.

## Show the modular mockup to partners

Open **index.html** and click **Primjeri / Examples** in the top bar. These are working venues in the same local demo. Selecting an example keeps Customer, Business and Admin on the same venue. Use the language switch to present in Bosnian or English. Do not reset between steps. Reset only if you want to discard the demo changes.

1. **Kafe Lipa** — open the customer view and tap a drink. Read the options without a cart. In Business choose Edit menu draft, change an item, preview and publish. Compare the public menu before and after. The regular editor still allows immediate changes.
2. **Bistro Bašta** — bookings only, 12 KM per month before VAT. Book as guest with a sample name and phone. Edit the booking, open Business to see the arrival, then return to the guest record and cancel. In Reservations → Rules, block a future interval and try to book it. Guest records belong to this browser.
3. **Pekara Sunce** — pickup without a delivery address. Choose a pastry, place the order and use the same venue’s live board to accept and hand over. Confirm collection separately.
4. **Pizza Park** — delivery and pickup. Choose the service before adding food. In Business → Shop services pause delivery and confirm that pickup still works. Both share one online service price.
5. **Restoran Una** — start signed in with the Tuzla demo profile, order at least 12 KM for delivery, accept in Live orders, start and finish in Kitchen, then assign a name in Driver. Mark a failed attempt, retry, deliver and confirm collection. Compare the till before and after collection. No staff screen adds a charge.
6. **Kafe Most** — choose Try table 1. This signs out the demo customer. Send menu items as a guest, request assistance or the bill, then use Business → Orders to take and close each request. The shop records sales in its own POS. To show a dedicated waiter screen, enable Waiter together with admin. Sign back in for online checkout.

7. **Bistro Park** — search in Tuzla with Digital menu and Reservations selected. Choose Reserve a table on the result, or open the profile to browse dishes and choose a time. The combined price is 21 KM per month before VAT. In Admin add pickup to the same venue with owner confirmation. Reopen the same profile and show that the menu now accepts orders alongside bookings.

Every venue has one profile at `index.html?venue=ID`. Existing links ending in `&menu=1` or `&reserve=1` jump to sections of that profile. Direct-link-only venues stay out of search.

### Demonstrate the reservation calendar

Pizzeria Roma starts with a drawn floor plan: Sala with the sections Prozor, Glavna sala, Privatna sala and Bar (22 tables), and Bašta (4 tables). Eight tables already have guests, so **Live** shows the number of guests and the filled seats at each table. Open **Business → Reservations → Reservation tables** to edit the floor plan directly. It starts with the shop’s existing tables. Add floors and sections, drag and resize tables, and add fixtures. Watch the save result in the editor toolbar. The gear button opens the floor plan settings: sitting time, the “next” label, grid size, and JSON import and export of the plan. Tables with matching numbers keep their KLOPA IDs and QR codes. The saved geometry appears in the calendar and customer picker.

In **Calendar**, choose a day. Use **Timeline** to see bookings and blocked times by table. Tap a free slot to open the reservation form or tap a bar to review or edit a booking. Drag a bar to reschedule or reassign a booking. Drag the right edge to change its duration. KLOPA checks hours, capacity and existing reservations before saving. Open the **Live** tab to see table status, start a reservation, seat arrivals or walk-ins, move guests and free tables.

On the customer profile, select a time and pick one or more available tables on the saved plan. Specific table requests go to the shop for review. In **List → New requests**, staff can confirm the requested assignment or choose different tables. Brzi Griz has sample tables and works without QR ordering.

At **Bistro Park**, request a reservation for seven guests to show the customer flow. The shop’s party and seating limits still apply. Requests that need multiple tables hold a suggested set of tables until staff confirm, decline, or the request expires. Staff can confirm the suggested tables or choose a different available combination.

### Demonstrate reservation approval

In **Business → Reservations → List → Reservation rules**, select **Ručno / Manual**. Request a table for tomorrow from the customer profile. In Business, review it under **New requests** and confirm or decline. Confirmed bookings for tomorrow appear under **Od sutra / From tomorrow**. Switch to **Automatski / Automatic** to demonstrate instant confirmation for eligible requests without a specific table preference.

### Change a shop’s services

In Business → Shop services select the exact channels, staff screens, price plan and listing preference. Request a change. Open Admin → Venues → Shop requests or use the demo shortcut. Review the before/after monthly price, confirm the owner’s agreement and publish. For a new branch, configure its catalog, tables and delivery zone as appropriate before publishing and approving. Bookings alone require no products. Individual pricing omits the menu for reservations alone. The Sales bundle remains a fixed price until explicitly changed. Pausing intake does not change billing.

The guest links are available under Shop services. Use the local links or Examples for the presentation. Printed codes need a hosted site with matching records. Opening the same local file on another device does not share changes. Example links include `?venue=demo-menu&menu=1`, `?venue=demo-booking&reserve=1` and `?venue=demo-team`. A direct-only link is unlisted and shareable.

Version 18 adds the examples to existing version 17 data. Previously completed online orders retain their historical assumed collection. New online orders require an explicit cash confirmation. Do not use real customer data.

## Presentation script (10 minutes)

**Before you start:** open `index.html` and click **Resetuj demo**.

### 1. Customer, 2 minutes

1. On the home page, point out the search and the filters. Click **Burgeri** in the food row, then also **Pizza**: venues with either one are shown, with the matching dishes on the card. Open **Filteri** and choose for example **Vegetarijansko**: the button says how many venues are left. Click **Poništi filtere**, then slide the rows **Izdvojeni brendovi**, **Besplatna dostava**, **Akcije** and **Istaknuti objekti** sideways. Only venues whose paid promotion Admin approved are in them.
   Amra lives in Tuzla, so only venues from Tuzla are shown. Click the account picture, then **Drugi račun**, and choose **Haris** (Sarajevo) or **Ante** (Mostar): the whole page changes. After signing out, the venues of all towns are shown. Go back to Amra for the next steps.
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
9. Click **Potvrdi naplatu** on the completed ticket. Confirm, then open **Blagajna** to see the recorded collection.

### 3. Ordering at the table and loyalty, 2 minutes

1. In **Stolovi**, show the table statuses. Table 9 is asking for the bill. Open a table with orders and click **Prikaži u Narudžbama uživo**: its orders are highlighted and the rest fade.
2. Open **Stolovi i QR kodovi**, tap table 5 and click **Otvori meni kao gost**. This is what the guest sees after scanning.
3. Add a dish worth at least 10 KM, open the cart and click **Pošalji konobaru**. No address, no phone number.
4. Back in **Objekat**, the order is marked **Sto 5**. Accept it and move it to **Posluženo**.
5. In **Stolovi**, open table 5 and click **Naplaćeno, oslobodi sto**. Amra's loyalty card goes from 7 to 8 stamps.
6. Open **Vjernost gostiju**. Every guest has a card with its own number. Open a card to see its history, replace a lost number, block it or remove it.
7. Click **Upiši pečat**. The waiter needs the bill number, the code from the guest's phone and their own PIN (the yellow DEMO line shows both). Try the same bill twice: it is refused.
   *"A waiter cannot give stamps to friends: no guest, no code, no stamp."*
8. Open **Dnevnik**. It shows who did what and when, and nobody can delete it. At the top are three things worth checking: one waiter gave the same card 5 stamps.
9. Open **Pravila** to choose where guests earn stamps and where they use the reward: **Online**, **U objektu** or both.
   *"Stamps for online orders, reward only in the venue: that brings delivery customers through the door."*
10. As Amra, open **Kafe Panonika**. The card is full, so put a cheesecake in the cart and tick **Iskoristi nagradu**.

### 4. Zones and order history, 2.5 minutes

1. Open **Dostava i zone**. Pin the shop, select **Zona 1**, and tap points around its boundary. Finish the boundary, then use **Provjeri lokaciju** to check what a customer at that location pays.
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
3. In **Admin → Objekti**, open **Pizzeria Roma → Usluge objekta**. Disable delivery, confirm the agreement, publish and compare the customer view. Restore delivery the same way.
   *"Every venue uses only what it needs."*

### 8. Reports, 1 minute

1. Open **Izvještaji** and switch between Jučer, 7, 14 and 30 dana.
2. Point out the sentence at the top, the sales by service and the busiest hours.
3. Filter by **Za stolom**, then click **Preuzmi za Excel**.

### 9. Daily offer, languages and reviews, 1.5 minutes

1. In **Objekat → Dnevna ponuda**, add a dish for today with its own price. Show the QR card and open the page as a guest.
2. Open **Jezici menija**, then the German QR code. As a guest, switch the menu between **Bosanski**, **English**, **Deutsch** and **Türkçe**.
3. Open **Google recenzije**: the card, the reminder after an order and the private messages from guests.
   *"Every guest can leave a Google review or write to the owner. We never hide one from the other."*

### 10. Admin: packages, invoices and CRM, 2.5 minutes

1. Click **Admin** and open **Objekti**. New registrations and package requests are at the top. Approve **Vrbas Grill: Paket Sve**.
2. Open **Vrbas Grill → Paket i računi**. The new package is charged from today, the old one until the end of the month.
   *"The owner can ask in the app, or just call us, and we turn it on here."*
3. Click **Podaci** and **Meni**: everything about the venue can be edited for the owner.
4. In **Pregled**, show what the venue used this month. In **Bilješke i historija**, add a note and a reminder.
5. Open **Računi**, choose last month and click **Pripremi račune**. Open one, add a discount, then click **Pošalji** and **Označi plaćeno**.
6. In **Paketi i cijene**, show that every price can be changed. In **Postavke platforme**, switch **PDV** on and off.

### 11. Admin: marketing and customers, 2.5 minutes

1. Click **Admin**. The order you just completed is part of the totals.
   *"Every venue gets 3 months free and then pays a small monthly price, without commission. We earn from marketing."*
2. Open **Objekti** and approve **Vegeteka**. Its 3 free months start now.
3. Open **Marketing**. **Pregled** shows the income, and how many people saw, opened and ordered from every paid place. Below are the campaigns that end soon and the venues that never advertised.
4. In **Zahtjevi**, approve the request of **Buregdžinica Kod Mehe**. The venue appears in the free delivery row on the customer home page.
5. In **Pozicije**, choose a town. You see who is first, second and third in every row, and what is free. Move a venue with the arrows, or click **Dodaj objekat** on a free position.
   Click **Nova kampanja**, choose **Kafe Panonika** and position **1**: it is taken, so the form shows the date when it is free and which positions are free today. The venue sees the same in **Objekat → Reklama na Klopi → Izaberi poziciju**.
   *"A venue buys first place in its own town, and always knows when it can get it."*
   The same page has the banners, the premium place at the top of the home page with its own price in every town, and the small logos of **Izdvojeni brendovi**. Move a whole row with ↑ and ↓: every town can have its own order. In **Zahtjevi**, approve the banner of **Burgeraj**, then sign in as Haris (Sarajevo) to see it.
   *"The most visible place on Klopa, sold separately in every town."*
6. In **Kampanje**, show the list and the **Plan** for six weeks. Click **Nova kampanja** to give a venue a place yourself; price 0 is a gift.
7. In **Postavke**, show the prices, the number of positions per town and the banner prices of every town.
8. In **Zaštita**, show the attempts to advertise past Klopa: a phone number in a text and a false old price. Click **Upozori** or **Zaustavi marketing**.
9. Open **Kupci** and show the customers with several orders they never picked up. They can be blocked, which is the main protection in a cash-only system.

**If something goes wrong:** click **Resetuj demo** and start again.

## Rules worth knowing

- **Order steps:** switching between 3 steps and all steps never loses an order. Orders in progress show up in the matching column.
- **Packages:** Start (17 KM), Prodaja (59 KM) and Sve (99 KM), or only the digital menu (9 KM) with single services. All prices and contents are in Admin → Paketi i cijene. A new price applies to new subscriptions; venues that already pay keep theirs. Admin can also agree on a special price with one venue.
- **Changing a package in the legacy billing page:** the new one is charged from that day and the old one until the end of the month, so for those days both are charged. A change made by mistake can be undone the same day at no cost. Days are counted exactly, for example 17 of 31.
- **Free months:** 3 months from the day of approval. Only the subscription is free; marketing and messages are always charged.
- **Who can change it:** a venue sends a request from **Paket i računi**, and Admin approves it. Admin can also change it directly.
- **When a service ends**, its pages and its part of the customer page stop working. The data is kept.
- **Invoices** are prepared for a finished month: subscription, places on the home page and messages. A draft can get an extra line or a discount. The number, date, VAT rate and company details are fixed when it is sent. Sent invoices cannot be edited. It is not a fiscal receipt; check the final form with an accountant.
- **VAT** is off at the start. The switch is in Admin → Postavke platforme. Prices are without VAT.
- **Suspending a venue** hides it at once. The subscription is charged until the end of the month.
- **Daily offer:** a dish for certain weekdays appears only on those days and can be ordered like any other dish.
- **Menu languages:** German and Turkish. The automatic translation in the demo uses a small dictionary (`js/data/translations.js`). A real version needs a translation service. Fields without a translation appear in English.
- **Google reviews:** every guest sees both the Google link and the private message, because Google forbids sending only happy guests to leave a review. The demo does not open a real Google page.
- **Promotion results** in the reports are estimates: orders that follow a click on a paid row, a message in the last 3 days or a promo code.
- **Visits** are counted as numbers per day, without any data about the person.
- **Modules:** Admin publishes the agreed services with the owner. Shop staff can pause individual channels during a shift. Live commitments stay accessible. The Moduli page controls additional features.
- **Reservations:** the venue sets how many guests can have a reservation at the same time, the biggest group, how long a table is kept and how late a guest can reserve. They are confirmed at once or by staff; the guest is told in the app, and by email and SMS if the venue chooses (not really sent in the demo). Times follow the opening hours, up to 30 days ahead. If the venue has tables, the smallest free one that fits is suggested. A guest needs a profile and can have one reservation per venue per day; staff can enter phone reservations for anyone. Switching the module off stops new reservations, and those already made stay valid.
- **Delivery zones** are numbers 1, 2 and 3, drawn on the street map. Each has its own price, minimum order, ride time and free delivery limit. The longest distance is set in Admin → Postavke platforme.
- The legacy demo grid works offline. The OpenStreetMap overview and editor need internet access.
- **Sign-in** is a demo: it does not contact Google and sends no email. A real version needs a Google client ID and a server that sends and checks the codes.
- **Messages to customers** reach only people who switched offers on and did not mute the venue. A venue buys from 1 to 1000 messages at once; the more it buys, the less one costs. It can send straight away, as often as it wants, and messages do not expire. One sending uses one message, however many customers get it. The price goes on the monthly bill. Admin sets the price list in Paketi i cijene.
- **Marketing is paid:** the rows on the home page, the featured place and offer badges in the venue list need approval from Admin. Messages do not. On its own page a venue shows its offers for free. A venue can buy a row only for an offer it really has.
- **Campaigns:** every approved place is a campaign with a start, an end and a price. Every town has its own rows with numbered positions. One position belongs to one venue at a time, and a venue has one position in a row. If the chosen position is taken, the campaign starts when it is free, and the form offers the other free positions. Position 1 is shown first, also when the venue is closed. All positions cost the same. After a long pause the position may already be promised to somebody else; then the campaign continues on another free one. A pause moves the end by the same time. Admin can create, change, pause and stop campaigns, switch a place off for sale, and let requests be approved automatically. What was approved stays on the bill.
- **Views and clicks:** a place counts as seen once per visit of the home page. An order belongs to a place when the customer opened the venue from it.
- **Favourite venues:** when a venue starts free delivery or a discount of at least 10 % (Admin can change it or switch the alerts off), customers who have it as a favourite get a notification. Klopa writes the text from the menu and sends at most one alert per venue in 7 days. Customers can mute a venue.
- **No advertising past Klopa:** phone numbers, links, emails and social networks are stopped in descriptions, dishes, messages and replies. Names cannot contain words such as *akcija* or *popust*. The old price of a reduced dish must be a price it really had; after a price rise the lower price counts for 30 days. Admin sees every attempt and can warn the venue or stop its marketing. Admin can add blocked words in Marketing → Zaštita; the fixed list is `Guard` in `js/core/marketing.js`. Admin can also hide a message that was already sent. It does not read text inside photos.
- **Notifications** are shown inside the app. The timeline covers 14 days for venues and Admin and 30 days for customers.
- **Categories** (`js/data/categories.js`): the first row are 27 business types, the second 18 food and drink categories. A venue can have several of both. A dish gets its category from its drawing, or from the category chosen for the dish; a side dish can be left out. The venue can also tick categories that are not on the menu. The food suggested for a business type is ticked at registration and never limits the venue.
- **Filter rules:** inside business types, food, cuisine types and price ranges one match is enough (OR). Services and dietary needs must all match (AND), and so must different groups. Food and dietary needs have to fit the same dish. Categories that lead to no venue are hidden, but a chosen one stays visible so it can be switched off. The rules are in `Filters.match` and `Filters.offered` in `js/core/categories.js`.
- **Additional filters:** distance needs a saved address. Delivery time is preparation plus the ride to the customer's zone. The price range is the middle dish price without drinks and sides; the limits are `PRICE_STEPS`. Halal is ticked by the venue. Vegetarian, vegan and gluten-free are labels on dishes and are refused when they contradict an allergen. The **Promocije** and **Besplatna dostava** filters show every venue that really has such an offer, also without paid marketing. Admin can switch each filter off.
- **New towns and venue types** from **Kategorije i gradovi** appear everywhere at once, also without venues. Always read towns from `Town.list()`. A new town uses the general prices and order of rows until Admin changes them.
- **Banners** are the most expensive paid place. Every town has 3 positions and its own prices. The venue chooses the dates and designs the banner; Admin always checks it before it is shown, also when other requests are approved automatically. Klopa's own notices are free and come after the paid ones. Contact details are stopped in banners too.
- **Town of the customer:** a signed-in customer sees only the venues, rows, banners and offers of the town of the chosen address. Another address changes the town. Guests and customers without an address see the banners and rows of one starting town (Sarajevo in the demo, set in **Marketing → Pozicije**) and below them all venues, grouped by town. They choose a town with one click and it is remembered. Admin can also choose "first position of every town" instead of a starting town. A direct link to a venue in another town still works and says where the venue is. Messages and favourite alerts go only to customers of the same town.
- **Saved addresses** belong to a city. In the cart the customer sees only the addresses in the venue's city.
- **Guests without a profile** can order only in the venue: at the table with the QR code, or through staff. Staff can also enter phone orders for them. Their orders stay on that device and move to the profile if they create one or sign in. Only guests with a profile collect stamps.
- **Promotions** work online, in the venue or both. The venue sets this for each promo code, reduced dish and message. Free delivery is always online. Offers for the venue only are also shown online, to bring people in.
- **Promo codes** are paid for by the venue. A code can be limited to guests with a loyalty card.
- **Drive time** is shown only to the venue. It is an estimate from the pin: the straight line plus a third, at 25 km/h, plus two minutes to park. It is not live traffic. The time promised to the customer still uses the ride time of the zone.
- **Declining** is possible until the food is ready.
- **Orders entered by staff** skip the **Nova** step.
- **Waiting limits** for tables and pickup are set in Postavke objekta. For delivery the limit is the prep time plus the ride to the zone.
- **Orders at the table:** the guest pays at the end. The money counts in **Blagajna** once staff settle the table.
- **Loyalty:** the venue sets two things separately: where stamps are earned and where the reward is used (online, in the venue or both). At the table a stamp is added when staff settle the bill, online when the order is delivered or picked up. There is at most one stamp per guest per day, above the minimum amount without delivery.
- **Loyalty cards:** every card has a random number with a check digit, so numbers cannot be guessed in order and a typing mistake finds nobody. A guest with a profile sees the card in the app with a code that changes every minute. A guest without one gets a printed card with a QR code.
- **Stamps by hand:** they need the card number, the bill number, the guest's code and the worker's PIN. One bill gives one stamp, one card gets one stamp per day, a worker has a daily limit and cannot use a card with their own phone number. Rewards at the table also need a PIN. The owner can switch off the code and the bill number in Pravila.
- **Workers:** the waiter opens cards and gives stamps and rewards. Only the owner corrects, blocks, replaces and removes cards, reverses entries, and changes workers and rules. After 5 wrong PINs the entry is locked for 2 minutes. Admin needs no PIN and is written in the log as Klopa.
- **Activity log:** entries are numbered, cannot be deleted and include refused tries. A mistake is reversed with a new entry. The owner is warned about 3 or more manual stamps on one card by one worker, 3 refused tries, stamps outside opening hours, wrong PINs, and rewards from stamps of a single worker. The limits are in `Loyalty.alerts` in `js/core/loyalty.js`.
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
  services.css          Service selection, examples and team workspaces
  modules.css           Modules page, reservations
  changelog.css         Timeline of the change log
  loyalty.css           Loyalty cards, activity log, PIN fields, Admin marketing
  plans.css             Packages, invoices, venue page in Admin, languages, daily offer
  floor.css             Floor plan in Reservations and the guest's table pick; every rule stays inside .fe-root
img/                    Logo and app icon
js/
  data/
    categories.js       Business types, food and drink, cuisine types, list of filters
    venues.js           Cities, venues, customers, reviews
    maps.js             Simplified city maps and venue positions
    dishes.js           Dishes, allergens, options, labels, ingredients
    seed.js             Builds the starting state and 60 days of orders
    business.js         Demo packages, contacts, notes, invoices, daily dishes
    translations.js     Dictionary for German and Turkish
    changelog.js        Text of the change log
    texts.js            All interface texts in Bosnian and English
  core/
    i18n.js             Language, KM amounts, dates
    art.js              Food drawings and icons
    changelog.js        The page Promjene (change log)
    banners.js          Banners: how they look, the form and what each town sees
    positions.js        Choosing a position in a row, for Admin and venues
    categories.js       Rules of categories and filters, category fields in forms
    map.js              Draws maps and zones, works out the zone of a place
    qr.js               Draws QR codes, works offline
    store.js            Saving in the browser, reset, sync between windows
    domain.js           Rules: opening hours, cart, order statuses, statistics
    loyalty.js          Loyalty cards, workers with a PIN, activity log, warnings
    marketing.js        Paid places and campaigns, favourite alerts, checks against free advertising
    setup.js            Service choices, pricing and seven demo profiles
    modules.js          Modules that can be switched off, rules for reservations
    floor-engine.js     KLOPA side of the floor plan: turns tables and bookings into plan data, checks every change
    plans.js            Services, packages, invoices, visit counters, venue history
    services.js         Daily offer, menu languages, result of promotion
    ui.js               Shared interface parts
    feed.js             Notifications, rules for messages to customers, account picture
  customer/             services.js, signin.js, addresses.js, browse.js, ordering.js, dinein.js, booking.js, account.js, extras.js
  business/             services.js, operations.js, orders.js, entry.js, history.js, tables.js, menu.js, delivery.js, offers.js, marketing.js, messages.js, reports.js, loyalty.js, manage.js, reservations.js, billing.js, extras.js, modules.js
  admin/                dashboard.js, shops.js, invoices.js, manage.js, marketing.js, catalog.js
  floor/                The floor plan, part of the page (no frame). Texts are the fe.* keys in texts.js
    state.js            Plan data, undo and redo
    logic.js            Seats around tables, sections, table status, overlapping bookings
    render.js           Draws the plan; drag, zoom, pinch, fit to screen
    editor.js           Sections, tables, walls, doors, windows, bar, plants, labels; floors; shortcuts
    live.js             Live floor: seat guests, walk-ins, move guests, no-shows, day overview
    timeline.js         Bookings per table; drag to move, drag the edge to change the length
    dialogs.js          Reservation form
    app.js              Toolbars, modes, time slider
    bridge.js           Puts the plan into the page after every render and talks to floor-engine.js
  app.js                Navigation, events and start-up
```

## Change log

Every change of the mockup gets an entry in `js/data/changelog.js`, in the same commit. The newest update goes first, with a Bosnian and an English sentence for every item. The page **Promjene**, the version numbers and the badge for new updates follow from that file.

## Common changes

| Change | Where |
|---|---|
| Logo | `img/logo.svg`, `img/icon.svg`, `img/icon-180.png` |
| Colours | `css/tokens.css` |
| Add or edit a venue | `VENUE_SEED` in `js/data/venues.js` |
| Business types, food categories, suggested food | `js/data/categories.js` |
| Dishes and prices | `js/data/dishes.js` |
| Tables, dine-in and loyalty in the demo | `DINE_SEED` in `js/data/venues.js` |
| Reservations and switched-off modules in the demo | `BOOKING_SEED`, `OFF_SEED` in `js/data/venues.js` |
| Which venues use 3 steps | `SIMPLE_WORKFLOW` in `js/data/venues.js` |
| City maps, where venues are | `js/data/maps.js` |
| Zone prices | `zones` in `VENUE_SEED`, `js/data/venues.js` |
| Promo codes, free delivery, messages in the demo | `OFFER_SEED` in `js/data/venues.js` |
| Paid places in the demo | `promoRequests` in `js/data/seed.js` and `buy` in `js/data/business.js` |
| Paid banners in the demo | `BANNER_SEED` in `js/data/business.js`, prices `bannerTown` in `js/data/seed.js` |
| Workers, PINs and printed loyalty cards in the demo | `STAFF_SEED`, `CARD_SEED` in `js/data/venues.js` |
| Demo accounts, one per town | `DEMO_ACCOUNTS` in `js/customer/signin.js` |
| Prices and limits of paid places | Admin → Marketing → Postavke |
| Change log | `js/data/changelog.js` |
| Any interface text | `js/data/texts.js` |
| Packages, prices, free months | Admin → Paketi i cijene, or `newPackages` and `newServicePrices` in `js/core/plans.js` |
| Your company, bank account, VAT | Admin → Postavke platforme, or `settings` in `js/data/seed.js` |
| Packages, notes and daily dishes in the demo | `js/data/business.js` |

After changing a data file, click **Resetuj demo** to load it.

## From demo to real product

- **Data:** pages read and write only through `state` and `Store`. A real version replaces `js/core/store.js` with calls to a server.
- **Rules:** prices, minimum order and statuses are calculated in `js/core/domain.js`, subscriptions and invoices in `js/core/plans.js`. A real server must calculate them again and not trust the browser. The same goes for PINs, card codes and the activity log: here they live in the browser, so the demo shows how the protection works but does not secure anything yet.
- **Not included:** real sign-in and permissions, phone number confirmation by SMS, push notifications on a phone while the app is closed, real street maps, a courier view, real email and SMS, automatic translation, online payment of invoices and fiscal receipts.
- **Photos:** food drawings stand in for photos. A business can already upload a photo for each dish.
