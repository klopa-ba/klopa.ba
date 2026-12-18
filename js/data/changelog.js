'use strict';
/* Change log, shown under "Promjene" in the top bar. THE NEWEST UPDATE GOES FIRST.
   Add one update every time the mockup changes, in the same commit. The number of the update is counted automatically.

   { date: 'YYYY-MM-DD', title, titleEn, note, noteEn (both optional), items: [[area, kind, Bosnian, English, link], …] }
   area: customer | business | admin | demo      kind: new | change | fix | remove
   link (optional): the page that shows the change, for example '#admin/marketing/positions' */
const CHANGELOG = [
  { date: '2026-12-18', title: 'Gosti za stolovima na tlocrtu', titleEn: 'Guests at the tables on the floor plan',
    items: [
      ['business','new','Na stolu se vidi broj gostiju, a obojena mjesta pokazuju koliko ljudi sjedi ili dolazi.','Each table shows the number of guests, and coloured seats show how many people sit there or are coming.','#business/reservations'],
      ['business','change','Zauzeti stolovi imaju jaču plavu boju.','Occupied tables have a stronger blue.','#business/reservations'],
      ['business','new','Uživo: kad dođe vrijeme rezervacije, sto i Pregled dana nude „Posjedni goste“ i „Nisu došli“, a sto sa gostima „Oslobodi sto“. Dugmad rade i kad pomjerite klizač vremena.','Live: when a booking’s time comes, the table and the day overview offer “Seat guests” and “No-show”, and a table with guests offers “Free table”. The buttons also work after you move the time slider.','#business/reservations'],
      ['business','change','Prije vremena rezervacije „Nisu došli“ je sivo i piše od kada se može označiti.','Before the booking time, “No-show” is grey and says from when it can be marked.','#business/reservations'],
      ['business','new','Kad pomjerite klizač vremena, sto pokazuje da gledate drugo vrijeme i dugme „Sada“.','When you move the time slider, the table shows that you are looking at another time, with a “Now” button.','#business/reservations'],
      ['demo','fix','Start Klopa.cmd uvijek daje najnovije datoteke, pa obično osvježavanje pokazuje izmjene.','Start Klopa.cmd always serves the newest files, so a normal reload shows changes.'],
      ['demo','change','Pizzeria Roma: gost za stolom 7 kasni 30 minuta, da se vide „Posjedni goste“ i „Nisu došli“. Rezervacije primaju do 80 gostiju u isto vrijeme (bilo je 24).','Pizzeria Roma: the guest for table 7 is 30 minutes late, to show “Seat guests” and “No-show”. Reservations take up to 80 guests at the same time (was 24).','#business/reservations'],
      ['demo','change','Pizzeria Roma ima novi tlocrt: Prozor, Glavna sala, Privatna sala i Bar sa 22 stola, zidovima, ulazom i šankom, plus Bašta sa 4 stola. Osam stolova već ima goste.','Pizzeria Roma has a new floor plan: Window, Main hall, Private room and Bar with 22 tables, walls, entrance and bar counter, plus a Garden with 4 tables. Eight tables already have guests.','#business/reservations']
    ] },
  { date: '2026-12-18', title: 'Tlocrt je dio Klope', titleEn: 'The floor plan is part of KLOPA',
    items: [
      ['business','change','Uređivač, Uživo i Kalendar rade direktno u stranici Rezervacije, bez posebnog okvira, i prate jezik Klope.','The editor, Live and Calendar run directly in the Reservations page, without a separate frame, and follow the KLOPA language.','#business/reservations'],
      ['business','new','Dugme postavki tlocrta: trajanje rezervacije, oznaka „sljedeća“, veličina mreže, uvoz i izvoz tlocrta.','Floor plan settings button: booking length, the “next” label, grid size, plan import and export.','#business/reservations'],
      ['business','fix','Gosti označeni kao „sjede“ prije više dana više se ne prikazuju sa 00:00–00:01 i „prekoračeno“.','Guests marked as seated days ago no longer show 00:00–00:01 and “overdue”.','#business/reservations'],
      ['demo','fix','Demo se ponovo otvara u novom pregledniku. Prije je stranica ostajala prazna.','The demo opens again in a new browser. Before, the page stayed blank.'],
      ['customer','fix','Izbor stola u obrascu rezervacije zauzima punu širinu.','The table pick in the booking form uses the full width.'],
      ['business','remove','Uklonjeni su zasebna mapa klopa-floor-engine, njen demo i odvojeni gornji red sa jezikom i načinima rada; to sada rade kartice i jezik Klope.','Removed the separate klopa-floor-engine folder, its demo and its own top bar with language and modes; KLOPA tabs and language do this now.']
    ] },
  { date: '2026-12-18', title: 'Povezan uređivač, pregled uživo i kalendar', titleEn: 'Connected floor editor, live view and calendar',
    items: [
      ['business','fix','Izmjene tlocrta se spremaju automatski, a poruka prikazuje rezultat spremanja.','Floor changes save automatically and the editor shows the result.','#business/reservations'],
      ['business','change','Uživo je dostupan u glavnom meniju rezervacija. Pregled uživo i kalendar koriste isti obrazac sa trajanjem i izborom stolova.','Live has its own Reservations tab. Live and Timeline use the same booking form with duration and table selection.','#business/reservations']
    ] },
  { date: '2026-12-18', title: 'Tlocrt i kalendar rezervacija', titleEn: 'Reservation floor plan and calendar',
    items: [
      ['business','change','Lista prikazuje današnje rezervacije, broj gostiju i nove zahtjeve za pregled.','The list shows today’s reservations, guest totals, and new requests to review.','#business/reservations'],
      ['business','new','Kalendar uključuje vremensku liniju i stanje sale uživo. Pomjeranje rezervacija provjerava raspoloživost.','Calendar includes the timeline and live floor. Moving bookings checks availability.','#business/reservations'],
      ['business','change','Stolovi za rezervacije otvaraju uređivač tlocrta direktno u Klopi.','Reservation tables opens the floor plan editor directly in KLOPA.','#business/reservations']
    ] },
  { date: '2026-12-18', title: 'Uređivač tlocrta u rezervacijama', titleEn: 'Floor plan editor in Reservations',
    items: [
      ['business','new','Uredite spratove, zone, stolove i objekte u vizuelnom uređivaču. Sačuvani tlocrt se prikazuje u kalendaru.','Edit floors, sections, tables and objects visually. The saved plan appears in the calendar.','#business/reservations'],
      ['customer','change','Izaberite slobodan sto na istom tlocrtu koji koristi objekat.','Choose an available table on the same plan the shop uses.']
    ] },
  { date: '2026-12-18', title: 'Pregled karte i pokretanje demoa', titleEn: 'Street overview and demo launcher',
    items: [['business','fix','Demo otvoren s diska prikazuje pregled ulica. Pokrenite Start Klopa.cmd za crtanje zona.','The demo shows a street overview when opened from disk. Start Klopa.cmd opens the drawing editor.','#business/delivery']] },
  { date: '2026-12-18', title: 'Ulična karta u postavkama dostave', titleEn: 'Street map in delivery settings',
    items: [['business','fix','Stvarna ulična karta sada je glavni uređivač zona i otvara se u gradu objekta.','The real street map is now the main zone editor and opens in the shop’s city.','#business/delivery']] },
  { date: '2026-12-18', title: 'Zone dostave na uličnoj karti', titleEn: 'Delivery zones on a street map',
    items: [
      ['business','new','Označite objekat, nacrtajte granice i provjerite cijene na uličnoj karti prije objave.','Pin the shop, draw boundaries and test pricing on a street map before publishing.','#business/delivery'],
      ['customer','new','Objavljene granice određuju dostupnost dostave, naknadu i minimalnu narudžbu.','Published boundaries determine delivery availability, fees and the minimum order.']
    ] },
  { date: '2026-12-18', title: 'Prevlačenje stolova', titleEn: 'Drag tables on the floor plan',
    items: [['business','new','Prevucite sto mišem ili dodirom na prazno mjesto. Gosti vide sačuvani raspored.','Drag a table to an empty spot with a mouse or touch. Guests see the saved arrangement.','#business/reservations']] },
  { date: '2026-12-18', title: 'Uređivanje plana stolova', titleEn: 'Edit tables directly on the floor plan',
    items: [
      ['business','new','Dodajte sto na prazno mjesto ili premjestite postojeći sto unutar prostora ili na drugi sprat.','Add tables to empty spaces or move existing tables within or between areas.','#business/reservations'],
      ['customer','change','Raspored prikazuje stvarne pozicije stolova i dostupnost za izabrani termin.','The plan shows the saved table positions and availability for the selected time.']
    ] },
  { date: '2026-12-18', title: 'Mreža stolova i vremenska linija', titleEn: 'Floor grids and reservation timeline',
    items: [
      ['business','new','Prostor ima podesiv broj redova i kolona. Stolovi imaju položaj i oblik.','Areas have adjustable rows and columns. Tables have positions and shapes.','#business/reservations'],
      ['business','new','Vremenska linija prikazuje rezervacije po stolu i satu.','The timeline shows reservations by table and hour.','#business/reservations'],
      ['customer','new','Gost može navesti željeni prostor uz izbor konkretnog stola.','Guests can request an area or choose a specific table.']
    ] },
  { date: '2026-12-18', title: 'Vizuelni raspored rezervacija', titleEn: 'Reservation floor layout',
    items: [
      ['business','new','Dodajte spratove i prostore te uredite stolove kroz kartice rasporeda.','Add floors and areas and edit tables using layout cards.','#business/reservations'],
      ['customer','new','Gost vidi stolove po prostorima i bira slobodne stolove za termin.','Guests see tables by area and select available tables for their time.'],
      ['business','change','Objekat može promijeniti traženi sto prije potvrde rezervacije.','The venue can change the requested table before confirming.','#business/reservations']
    ] },
  { date: '2026-12-18', title: 'Automatski završetak za stolom', titleEn: 'Table order automatic completion fix',
    items: [['business','fix','Narudžbe za stolom prelaze u završene kad istekne izabrano vrijeme pripreme.','Table orders move to Completed when the selected preparation time expires.','#business/orders']] },
  { date: '2026-12-18', title: 'Dva brojača na kartici', titleEn: 'Two timers on each card',
    items: [['business','change','Ukupno čekanje je uz broj narudžbe, a preostalo vrijeme je desno.','Elapsed time sits beside the order number and the completion countdown appears on the right.','#business/orders']] },
  { date: '2026-12-18', title: 'Vrijeme na karticama', titleEn: 'Timing on order cards',
    items: [['business','change','Narudžbe u toku prikazuju ukupno čekanje, trajanje pripreme, preostalo vrijeme i planirani završetak.','In-progress cards show total waiting time, preparation duration, remaining time and planned completion.','#business/orders']] },
  { date: '2026-12-18', title: 'Jači okvir i vrijeme završetka', titleEn: 'Stronger alerts and completion time',
    items: [['business','fix','Crveni okvir od 5 px mijenja boju, a preuzeti zahtjev prikazuje planirani završetak i preostalo vrijeme.','The 5 px warning changes color, and accepted table requests show their planned finish and remaining time.','#business/orders']] },
  { date: '2026-12-18', title: 'Podsjetnici za stolove', titleEn: 'Table order reminders',
    items: [
      ['business','fix','Nove narudžbe za stolom dobijaju žuti okvir, zatim crveni pulsirajući okvir prema rokovima.','New table orders turn yellow, then pulse red at the configured thresholds.','#business/orders'],
      ['business','new','Zvuk se ponavlja dok zahtjev čeka preuzimanje. Narudžbe za stolom ostaju otvorene do odgovora.','Sound repeats while requests await action. Table orders stay open until staff respond.','#business/orders']
    ] },
  { date: '2026-12-18', title: 'Uređivanje završenih stolova', titleEn: 'Edit completed table orders',
    items: [
      ['business','change','Poslužene narudžbe ne prikazuju čekanje naplate ni dodatnu potvrdu.','Served table orders no longer show a payment wait or require another confirmation.','#business/orders'],
      ['business','change','Završene narudžbe imaju Uredi za promjenu ishoda uz razlog.','Completed orders have Edit to change the outcome with a reason.','#business/orders']
    ] },
  { date: '2026-12-18', title: 'Potvrda završenih zahtjeva', titleEn: 'Confirm completed requests',
    items: [
      ['business','new','Automatski završena QR narudžba može se potvrditi ili ispraviti uz obavezan razlog.','An automatically completed QR order can be confirmed or corrected with a required reason.','#business/orders'],
      ['business','change','Završeni sto više ne nudi novi unos ni otvaranje menija kao gost.','A completed table no longer offers a new order or open menu as guest.','#business/orders'],
      ['business','change','Vrijeme za preuzimanje i dostavu sada uključuje 5 i 90 minuta.','Pickup and delivery time choices now include 5 and 90 minutes.','#business/orders']
    ] },
  { date: '2026-12-18', title: 'Zahtjevi za stolove u Narudžbama', titleEn: 'Table requests in Live orders',
    items: [
      ['business','change','Narudžbe sa QR stola su kartice u postojećim kolonama Narudžbi i koriste filter Stolovi.','QR table orders appear in the existing Live orders columns and table filter.','#business/orders'],
      ['business','new','Konobar prihvata zahtjev uz vrijeme pripreme ili ga odbija uz razlog.','A waiter accepts with a preparation time or refuses with a reason.','#business/orders'],
      ['business','new','Prihvaćen zahtjev se završava po vremenu, a svježe završena kartica treperi radi provjere.','An accepted request completes on time, and the recently completed card blinks for follow-up.','#business/orders'],
      ['customer','change','Gost vidi ako je zahtjev odbijen.','Guests see when a request is declined.','#customer/venue/demo-tables']
    ] },
  { date: '2026-12-18', title: 'QR zahtjevi za stolom', titleEn: 'QR table requests',
    items: [
      ['customer','change','Skenirani sto šalje zahtjev za narudžbu, poziv ili račun bez kuhinjskog i naplatnog toka.','A scanned table sends an order, waiter or bill request without kitchen or payment steps.','#customer/venue/demo-tables'],
      ['customer','new','Uz narudžbu za sto pošaljite napomenu konobaru.','Add a note for the waiter to a table order.','#customer/venue/demo-tables'],
      ['business','new','Preuzmite i zatvorite zahtjeve sa stolova u meniju Narudžbe.','Take and close table requests in Orders.','#business/orders'],
      ['business','change','QR objekti vide samo zahtjeve za stolove umjesto toka narudžbi i blagajne.','QR only shops see table requests instead of order and cash workflows.','#business/orders'],
      ['business','new','Podesite trajanje QR sesije, pauze, podsjetnike i automatsko zatvaranje.','Configure QR session length, cooldowns, reminders and automatic closure.','#business/tables']
    ] },
  { date: '2026-12-18', title: 'Ispravka završene narudžbe', titleEn: 'Correct a completed order',
    items: [
      ['business','change','Svaka završena online narudžba ima ispravku ishoda s vrstom problema i obaveznim opisom.','Every completed online order has an outcome correction with an issue type and required explanation.','#business/orders'],
      ['business','new','Historija čuva ispravke i razloge radi praćenja problema.','Order history keeps corrections and reasons for follow-up.','#business/history']
    ] },
  { date: '2026-12-18', title: 'Ishod dostave i stvarne ulice', titleEn: 'Delivery outcome and real streets',
    items: [
      ['business','change','Ispravite automatski završenu narudžbu i upišite razlog ako je još u toku ili nije preuzeta.','Correct an automatically completed order with a reason if it is still in progress or was not received.','#business/orders'],
      ['business','new','Otvorite adresu dostave direktno u Google Maps.','Open the delivery address directly in Google Maps.','#business/orders'],
      ['business','new','U zonama pregledajte ulice na OpenStreetMap karti za gradove u demu.','See real city streets from OpenStreetMap beside the zone editor.','#business/delivery']
    ] },
  { date: '2026-12-18', title: 'Pregled vremena narudžbe', titleEn: 'Order timing overview',
    items: [
      ['business','change','Detalji narudžbe prikazuju prijem, prihvatanje, planirani završetak i preostalo vrijeme.','Order details show placed, accepted, planned fulfillment and remaining time.','#business/orders']
    ] },
  { date: '2026-12-18', title: 'Vremenski završetak online narudžbi', titleEn: 'Timed completion for online orders',
    items: [
      ['business','new','Jednostavni tok može automatski završiti dostavu ili preuzimanje nakon izabranog vremena.','Simple workflow can complete delivery or pickup after the selected time.','#business/orders'],
      ['business','change','Nakon automatskog završetka ispravite ishod ako je narudžba još u toku ili kupac nije preuzeo.','Correct an automatically completed order if it is still in progress or the customer did not receive it.','#business/orders']
    ] },
  { date: '2026-12-17', title: 'Zahtjevi za veće grupe', titleEn: 'Requests for larger parties',
    items: [
      ['customer','new','Pošaljite zahtjev za grupu kojoj treba više stolova.','Request a reservation for a party that needs multiple tables.','#customer/venue/demo-profile'],
      ['business','change','Zahtjevi koji traže više stolova čekaju da objekat odabere stolove i potvrdi dolazak.','Requests that need multiple tables wait for the shop to select tables and confirm.','#business/reservations']
    ] },
  { date: '2026-12-17', title: 'Slobodni stolovi po terminu', titleEn: 'Table availability by time',
    items: [
      ['business','new','U kalendaru odaberite termin i dodirnite slobodan sto za novu rezervaciju.','Choose a time in the calendar and tap a free table to start a reservation.','#business/reservations'],
      ['business','new','Odaberite više slobodnih stolova za jednu grupu i provjerite ukupan broj mjesta.','Select multiple free tables for one party and check their combined capacity.','#business/reservations'],
      ['customer','change','Potvrđena grupna rezervacija prikazuje brojeve svih dodijeljenih stolova.','A confirmed group booking shows all assigned table numbers.','#customer/venue/brzi-griz']
    ] },
  { date: '2026-12-17', title: 'Kalendar i stolovi za rezervacije', titleEn: 'Reservation calendar and tables',
    items: [
      ['business','new','Pregledajte rezervacije po danu i stolu te odaberite slobodan sto pri potvrdi.','Browse reservations by day and table and choose an available table when confirming.','#business/reservations'],
      ['business','new','Dodajte i uredite stolove direktno u rezervacijama.','Add and edit tables directly in Reservations.','#business/reservations'],
      ['customer','fix','Rezervacija prikazuje broj dodijeljenog stola, a zauzeti stolovi se ne nude ponovo u istom terminu.','Reservations show the assigned table number, and occupied tables are excluded from overlapping time slots.','#customer/venue/brzi-griz']
    ] },
  { date: '2026-12-17', title: 'Potvrda rezervacija i uređivanje profila', titleEn: 'Reservation approvals and profile editing',
    items: [
      ['business','change','Birajte ručnu ili automatsku potvrdu na listi rezervacija. Datum i status su uvijek vidljivi.','Choose manual or automatic confirmation on the reservation list. Each booking shows its date and status.','#business/reservations'],
      ['business','new','Uredite profil i radno vrijeme s početne stranice.','Edit the profile and hours from the dashboard.','#business/home'],
      ['admin','change','Odaberite usluge i način potvrde s vlasnikom. Dodatni alati su dostupni u izborniku Svi alati objekta.','Choose services and approval mode with the owner. Additional tools are under All shop tools.','#admin/venue/demo-profile~services']
    ] },
  { date: '2026-12-17', title: 'Jedan profil za svaki objekat', titleEn: 'One profile for each shop',
    items: [
      ['customer','change','Pogledajte meni, rezervišite sto i naručite na istom profilu, zavisno od ponude objekta.','Browse the menu, reserve and order on one profile according to the services offered.','#customer/venue/demo-profile'],
      ['customer','new','Rezervišite sto direktno iz rezultata pretrage.','Reserve a table directly from search results.','#customer/home'],
      ['business','change','Linkovi za meni i rezervacije vode na dijelove istog profila.','Menu and reservation links open sections of the same profile.','#business/services']
    ] },
  { date: '2026-12-17', title: 'Usluge po izboru objekta', titleEn: 'Each venue chooses its services',
    note: 'Otvorite Primjere na vrhu stranice i odaberite jedan od šest objekata.', noteEn: 'Open Examples at the top of the page and choose one of six venues.',
    items: [
      ['customer', 'new', 'Digitalni meni radi bez korpe, a sto se može rezervisati, promijeniti ili otkazati bez prijave.', 'Menus work without a cart. Guests can book, change and cancel without signing in.', '#customer/venue/demo-booking'],
      ['customer', 'fix', 'Provjerite izmijenjenu ponudu prije potvrde narudžbe.', 'Review changed items and prices before confirming an order.', '#customer/venue/demo-pickup'],
      ['business', 'new', 'Zatražite usluge, pauzirajte prijem i preuzmite linkove za goste.', 'Request services, pause intake and get links for guests.', '#business/services'],
      ['business', 'new', 'Konobar, kuhinja i vozač imaju dodatne ekrane bez doplate.', 'Waiter, kitchen and driver screens are optional and included at no extra charge.', '#admin/venue/demo-team~services'],
      ['business', 'change', 'Pregledajte nacrt menija prije objave i evidentirajte naplatu odvojeno od predaje.', 'Preview menu drafts before publishing and record collection separately from handoff.', '#business/menu'],
      ['admin', 'new', 'Zajedno s vlasnikom odaberite usluge i vidljivost, provjerite cijenu i objavite izmjene.', 'Agree on services and visibility with the owner, check the price and publish.', '#admin/venue/demo-booking~services'],
    ] },
  { date: '2026-12-16', title: 'Nove vrste objekata, hrana i piće i filteri', titleEn: 'New business types, food and drink, and filters',
    note: 'Crteži, halal i oznake ishrane u demou su primjer. Pravi objekti ih sami unose.', noteEn: 'Drawings, halal and dietary labels in the demo are an example. Real venues enter them themselves.',
    items: [
      ['customer', 'new', 'Prvi red: 27 vrsta objekata, npr. Ćevabdžinice, Buregdžinice, Aščinice, Burger barovi.', 'First row: 27 business types, e.g. Cevapi Shops, Burek Shops, Traditional Cookhouses, Burger Bars.', '#customer/home'],
      ['customer', 'change', 'Drugi red: 18 kategorija hrane i pića umjesto ranije 24 vrste hrane.', 'Second row: 18 food and drink categories instead of the earlier 24 kinds of food.', '#customer/home'],
      ['customer', 'new', 'Možete izabrati više vrsta i više kategorija odjednom, npr. Pizza i Burgeri.', 'You can choose several types and categories at once, e.g. Pizza and Burgers.', '#customer/home'],
      ['customer', 'change', 'Kategorije bez ijednog objekta se ne prikazuju. Izabrana ostaje, da se može isključiti.', 'Categories without a venue are not shown. A chosen one stays, so it can be switched off.', '#customer/home'],
      ['customer', 'new', 'Dugme Filteri: ocjena, udaljenost, raspon cijena, besplatna dostava, promocije, vrijeme dostave i pripreme, vrsta kuhinje, halal, vegetarijansko, vegansko i bez glutena.', 'The Filters button: rating, distance, price range, free delivery, promotions, delivery and preparation time, cuisine type, halal, vegetarian, vegan and gluten-free.', '#customer/home'],
      ['customer', 'new', 'Poredaj po udaljenosti: Najbliže.', 'Sort by distance: Nearest.', '#customer/home'],
      ['customer', 'change', 'Kartica objekta pokazuje vrijeme do vrata kupca, a ne samo pripremu.', 'The venue card shows the time to the customer\'s door, not only the preparation.', '#customer/home'],
      ['business', 'new', 'Postavke → Kategorije objekta: više vrsta, hrana i piće, vrsta kuhinje i halal.', 'Settings → Categories of the venue: several types, food and drink, cuisine type and halal.', '#business/settings'],
      ['business', 'new', 'Uz svako jelo: kategorija na početnoj stranici i oznake Vegansko i Bez glutena. Oznaka koja ne ide uz alergen se ne može sačuvati.', 'For every dish: its category on the home page and the labels Vegan and Gluten-free. A label that contradicts an allergen cannot be saved.', '#business/menu'],
      ['business', 'new', 'Pri registraciji Klopa predlaže hranu i piće prema vrsti objekta. Prijedlog se može promijeniti.', 'At registration Klopa suggests food and drink for the business type. The suggestion can be changed.', '#customer/partner'],
      ['admin', 'change', 'Kategorije i gradovi imaju pet kartica: Gradovi, Vrste objekata, Hrana i piće, Vrste kuhinje, Filteri.', 'Categories and cities has five tabs: Cities, Venue types, Food and drink, Cuisine types, Filters.', '#admin/catalog/types'],
      ['admin', 'new', 'Svaka kategorija se može sakriti i pomjeriti gore ili dolje, a svaka vrsta objekta ima svoju predloženu hranu.', 'Every category can be hidden and moved up or down, and every business type has its own suggested food.', '#admin/catalog/types'],
      ['admin', 'new', 'Svaki dodatni filter se može isključiti.', 'Every additional filter can be switched off.', '#admin/catalog/filters'],
    ] },
  { date: '2026-12-16', title: 'Manje kategorije i vrste hrane sa sličicama', titleEn: 'Smaller categories and kinds of food with pictures',
    items: [
      ['customer', 'change', 'Vrste objekata su sada mala dugmad u jednom redu, umjesto velikih kartica.', 'Venue types are now small buttons in one row instead of big cards.', '#customer/home'],
      ['customer', 'new', 'Red sa 24 vrste hrane, npr. Pizza, Ćevapi, Doner, Kuhano, Doručak. Rezultat odmah pokazuje koja jela odgovaraju.', 'A row with 24 kinds of food, e.g. Pizza, Ćevapi, Doner, Home cooking, Breakfast. The result shows at once which dishes match.', '#customer/home'],
      ['customer', 'new', 'Kad izaberete vrstu objekta, npr. Pekare, ostaju samo vrste hrane koje pekare nude.', 'When you choose a venue type, e.g. Bakeries, only the kinds of food that bakeries offer stay.', '#customer/home'],
      ['business', 'new', 'Objekat se sam pojavljuje u vrsti hrane čim ima takvo jelo u meniju.', 'A venue appears in a kind of food by itself as soon as it has such a dish on the menu.', '#business/menu'],
      ['admin', 'new', 'Kategorije i gradovi → Vrste hrane: dodajte novu, npr. Sushi, i izaberite crtež.', 'Categories and cities → Kinds of food: add a new one, e.g. Sushi, and choose its drawing.', '#admin/catalog'],
      ['customer', 'remove', 'Padajući meni Sve kuhinje. Zamijenile su ga sličice.', 'The All cuisines drop-down. The pictures replace it.'],
    ] },
  { date: '2026-12-16', title: 'Početni grad, izdvojeni brendovi i redoslijed redova', titleEn: 'Starting town, featured brands and the order of the rows',
    note: 'Početni grad u demou je Sarajevo. Mijenja se u Admin → Marketing → Pozicije.', noteEn: 'The starting town in the demo is Sarajevo. Change it in Admin → Marketing → Positions.',
    items: [
      ['admin', 'fix', 'Novi grad se odmah vidi u Pozicijama, banerima, cijenama i pretrazi, i dok još nema objekata.', 'A new town is at once in Positions, banners, prices and search, even before it has venues.', '#admin/catalog'],
      ['admin', 'fix', 'Nova vrsta objekta odmah dobija svoju sličicu na početnoj stranici, a Admin joj bira crtež.', 'A new venue type gets its tile on the home page at once, and Admin chooses its drawing.', '#admin/catalog'],
      ['customer', 'change', 'Posjetilac bez izabranog grada vidi banere i redove jednog početnog grada, a ispod sve objekte po gradovima.', 'A visitor without a town sees the banners and rows of one starting town, and below them all venues by town.', '#customer/home'],
      ['customer', 'new', 'Gradovi su dugmad na početnoj stranici. Izabrani grad se pamti za sljedeću posjetu.', 'Towns are buttons on the home page. The chosen town is remembered for the next visit.', '#customer/home'],
      ['customer', 'new', 'Red Izdvojeni brendovi s malim logotipima.', 'The Featured brands row with small logos.', '#customer/home'],
      ['business', 'new', 'Objekat može kupiti mjesto u redu Izdvojeni brendovi.', 'A venue can buy a place in the Featured brands row.', '#business/marketing'],
      ['admin', 'new', 'Svaki grad ima svoj redoslijed redova, npr. Akcije prve, Besplatna dostava druga. Može se primijeniti na sve gradove.', 'Every town has its own order of rows, e.g. Deals first, Free delivery second. It can be used for all towns.', '#admin/marketing/positions'],
      ['admin', 'change', 'Baneri, brendovi i svi redovi su na jednom mjestu: Marketing → Pozicije.', 'Banners, brands and all rows are in one place: Marketing → Positions.', '#admin/marketing/positions'],
      ['admin', 'remove', 'Stavka Baneri u meniju i redoslijed redova u Postavkama. Oboje je sada u Pozicijama.', 'The Banners menu item and the row order in Settings. Both are now in Positions.'],
    ] },
  { date: '2026-12-16', title: 'Baneri kao premium mjesto po gradu', titleEn: 'Banners as a premium place per town',
    note: 'Cijene u demou su primjer. Mijenjaju se u Admin → Marketing → Postavke.', noteEn: 'The prices in the demo are an example. Change them in Admin → Marketing → Settings.',
    items: [
      ['customer', 'change', 'Baneri na vrhu početne stranice prikazuju se po gradu kupca i imaju oznaku Promovisano.', 'Banners at the top of the home page follow the town of the customer and are marked as Promoted.', '#customer/home'],
      ['business', 'new', 'Objekat vidi kad je koja pozicija banera slobodna u njegovom gradu, bira termin i sam uređuje tekst, boju i sliku.', 'A venue sees when each banner position is free in its town, chooses the dates and designs the text, colour and picture.', '#business/marketing'],
      ['business', 'change', 'Datumi slobodnih pozicija se sada vide odmah na stranici, za sva plaćena mjesta.', 'The dates of free positions are now visible at once on the page, for every paid place.', '#business/marketing'],
      ['admin', 'new', 'Svaki grad ima svoju cijenu banera za 7, 14 i 30 dana.', 'Every town has its own banner price for 7, 14 and 30 days.', '#admin/marketing/settings'],
      ['admin', 'change', 'Stranica Baneri pokazuje plaćene banere po gradu i poziciji, a ispod su Klopine obavijesti.', 'The Banners page shows the paid banners per town and position, with the Klopa notices below.', '#admin/marketing/positions'],
      ['admin', 'new', 'Baner se prije objave pregleda u Zahtjevima, zajedno sa slikom i tekstom.', 'A banner is checked in Requests before publishing, together with its picture and text.', '#admin/marketing/requests'],
      ['admin', 'remove', 'Besplatan baner koji vodi na objekat. Poklon se sada daje kao kampanja s cijenom 0.', 'A free banner that links to a venue. A gift is now a campaign with the price 0.'],
    ] },
  { date: '2026-12-16', title: 'Dnevnik promjena', titleEn: 'Change log',
    items: [
      ['demo', 'new', 'Stranica Promjene u gornjoj traci: šta je dodano, promijenjeno ili uklonjeno, s linkom na mjesto u demou.', 'The Changes page in the top bar: what was added, changed or removed, with a link to the place in the demo.'],
      ['demo', 'new', 'Broj pored Promjene pokazuje koliko ima novosti od vaše zadnje posjete.', 'The number next to Changes shows how many updates there are since your last visit.'],
    ] },
  { date: '2026-12-16', title: 'Objekti po gradu i pozicije u redovima', titleEn: 'Venues by town and positions in the rows',
    note: 'Demo računi: Amra (Tuzla), Haris (Sarajevo) i Ante (Mostar). Mijenjaju se klikom na sliku profila, pa Drugi račun.', noteEn: 'Demo accounts: Amra (Tuzla), Haris (Sarajevo) and Ante (Mostar). Click the profile picture, then Switch account.',
    items: [
      ['customer', 'change', 'Prijavljeni kupac vidi samo objekte, redove, banere i ponude iz grada svoje adrese. Bez prijave se vide svi gradovi.', 'A signed-in customer sees only venues, rows, banners and offers from the town of their address. Without signing in, all towns are shown.', '#customer/home'],
      ['customer', 'new', 'Tri demo računa, po jedan za Tuzlu, Sarajevo i Mostar.', 'Three demo accounts, one each for Tuzla, Sarajevo and Mostar.'],
      ['customer', 'change', 'Poruke i obavještenja o ponudama stižu samo kupcima iz istog grada.', 'Messages and offer alerts go only to customers from the same town.'],
      ['admin', 'new', 'Marketing → Pozicije: ko je prvi, drugi i treći u svakom redu, po gradu. Objekti se pomjeraju strelicama.', 'Marketing → Positions: who is first, second and third in every row, per town. Venues are moved with arrows.', '#admin/marketing/positions'],
      ['admin', 'new', 'Kad je pozicija zauzeta, kampanja pokazuje datum kad se oslobađa i koje su druge slobodne.', 'When a position is taken, the campaign shows the date when it is free and which others are available.', '#admin/marketing/campaigns'],
      ['business', 'new', 'Objekat sam bira poziciju, početak i trajanje reklame, a Klopa odobrava.', 'The venue chooses the position, start and length of its promotion, and Klopa approves.', '#business/marketing'],
      ['customer', 'remove', 'Svakodnevna rotacija redova. Redoslijed sada određuje plaćena pozicija.', 'Daily rotation of the rows. The paid position now decides the order.'],
    ] },
  { date: '2026-12-15', title: 'Sigurne kartice vjernosti i novi Admin marketing', titleEn: 'Secure loyalty cards and new Admin marketing',
    note: 'Demo PIN-ovi u Pizzeriji Roma: vlasnik 1111, konobari 2222 i 3333.', noteEn: 'Demo PINs at Pizzeria Roma: owner 1111, waiters 2222 and 3333.',
    items: [
      ['business', 'new', 'Svaka kartica vjernosti ima svoj broj i QR kod. Mogu se dodati, ukloniti, blokirati, ispraviti i zamijeniti.', 'Every loyalty card has its own number and QR code. Cards can be added, removed, blocked, corrected and replaced.', '#business/loyalty'],
      ['business', 'new', 'Dnevnik aktivnosti koji se ne može obrisati, s upozorenjima na sumnjive pečate.', 'An activity log that cannot be deleted, with warnings about suspicious stamps.', '#business/loyalty'],
      ['business', 'new', 'Radnici s PIN-om i dnevnim limitom. Jedan račun daje jedan pečat.', 'Workers with a PIN and a daily limit. One bill gives one stamp.', '#business/loyalty'],
      ['customer', 'new', 'Kartica u aplikaciji s kodom koji se mijenja svake minute.', 'A card in the app with a code that changes every minute.', '#customer/profile'],
      ['admin', 'change', 'Marketing podijeljen na pregled, zahtjeve, kampanje, poruke, zaštitu i postavke.', 'Marketing is split into overview, requests, campaigns, messages, protection and settings.', '#admin/marketing'],
      ['admin', 'new', 'Kampanje se prave, zakazuju, pauziraju i zaustavljaju, uz plan za šest sedmica.', 'Campaigns can be created, scheduled, paused and stopped, with a six-week plan.', '#admin/marketing/campaigns'],
      ['admin', 'new', 'Prikazi, klikovi i narudžbe za svako plaćeno mjesto.', 'Views, clicks and orders for every paid place.', '#admin/marketing'],
      ['business', 'remove', 'Stranica Moduli. Module sada uključuje samo Admin, a objekat može poslati zahtjev.', 'The Modules page. Only Admin switches modules now, and a venue can send a request.'],
    ] },
  { date: '2026-12-15', title: 'Paketi, računi i stranica objekta u Adminu', titleEn: 'Packages, invoices and the venue page in Admin',
    items: [
      ['admin', 'new', 'Jednostavni mjesečni paketi i pojedinačne usluge, uz 3 mjeseca besplatno.', 'Simple monthly packages and single services, with 3 months free.', '#admin/plans'],
      ['admin', 'new', 'Mjesečni računi: pretplata, reklama i poruke na jednom mjestu, uz PDV po izboru.', 'Monthly invoices: subscription, promotion and messages in one place, with optional VAT.', '#admin/invoices'],
      ['admin', 'new', 'Puna stranica svakog objekta: podaci, paket, računi, bilješke, historija i sve postavke.', 'A full page for every venue: data, package, invoices, notes, history and all settings.', '#admin/venue/pizzeria-roma'],
      ['admin', 'change', 'Promjena paketa usred mjeseca naplaćuje svaki paket za njegove dane.', 'Changing a package in the middle of a month charges each one for its own days.'],
      ['business', 'new', 'Dnevna ponuda za svaki dan u sedmici, jezici menija (njemački i turski) i Google recenzije.', 'A daily offer for every weekday, menu languages (German and Turkish) and Google reviews.', '#business/home'],
      ['admin', 'remove', 'Provizija po narudžbi.', 'Commission per order.'],
    ] },
  { date: '2026-12-14', title: 'Moduli i rezervacije stolova', titleEn: 'Modules and table reservations',
    items: [
      ['customer', 'new', 'Rezervacija stola: broj gostiju, dan i vrijeme, uz potvrdu i podsjetnik 2 sata ranije.', 'Table reservations: guests, day and time, with a confirmation and a reminder 2 hours before.', '#customer/venue/pizzeria-roma'],
      ['business', 'new', 'Stranica Rezervacije: potvrda ili odbijanje, izbor stola, unos telefonskih rezervacija i pravila.', 'The Reservations page: confirm or decline, choose a table, enter phone reservations and set the rules.', '#business/reservations'],
      ['business', 'new', 'Moduli se mogu uključiti i isključiti, a podaci ostaju sačuvani.', 'Modules can be switched on and off, and the data is kept.'],
    ] },
  { date: '2026-12-14', title: 'Prijava, obavještenja, plaćena reklama i novi logo', titleEn: 'Sign-in, notifications, paid promotion and the new logo',
    items: [
      ['customer', 'new', 'Prijava Google računom ili emailom (samo demo), slika profila i sačuvane adrese.', 'Sign-in with Google or email (demo only), a profile picture and saved addresses.', '#customer/profile'],
      ['customer', 'change', 'Cijela online narudžba je na jednoj stranici, a narudžba za stolom ide odmah konobaru.', 'The whole online order is on one page, and a table order goes straight to the waiter.', '#customer/cart'],
      ['customer', 'new', 'Redovi Besplatna dostava, Akcije i Istaknuti objekti na početnoj stranici.', 'The rows Free delivery, Deals and Featured venues on the home page.', '#customer/home'],
      ['demo', 'new', 'Zvono s obavještenjima za kupce, objekte i Admin.', 'A bell with notifications for customers, venues and Admin.', '#customer/notifications'],
      ['business', 'new', 'Kupovina poruka kupcima, od 1 do 1000, po cjenovniku.', 'Messages to customers, from 1 to 1000, bought from a price list.', '#business/messages'],
      ['admin', 'new', 'Odobravanje plaćenih mjesta i zaštita od reklame mimo Klope.', 'Approval of paid places and protection against advertising past Klopa.', '#admin/marketing/rules'],
      ['customer', 'remove', 'Vrijeme vožnje i ukupna potrošnja se više ne prikazuju kupcu.', 'Drive time and total spent are no longer shown to customers.'],
      ['demo', 'change', 'Novi KLOPA logo i ikona aplikacije.', 'New KLOPA logo and app icon.'],
    ] },
  { date: '2026-12-14', title: 'Zone dostave, kodovi i historija narudžbi', titleEn: 'Delivery zones, codes and order history',
    items: [
      ['business', 'new', 'Zone dostave crtaju se na mapi, svaka sa svojom cijenom i minimumom.', 'Delivery zones are painted on a map, each with its own price and minimum.', '#business/delivery'],
      ['business', 'new', 'Nova narudžba: osoblje unosi telefonske narudžbe i goste bez telefona.', 'New order: staff enter phone orders and guests without a phone.', '#business/new'],
      ['business', 'new', 'Sve narudžbe s pretragom i internim bilješkama.', 'All orders with search and internal notes.', '#business/history'],
      ['business', 'new', 'Akcije i promo kodovi: online, u objektu ili oboje.', 'Deals and promo codes: online, in the venue or both.', '#business/promotions'],
      ['business', 'change', 'Vjernost gostiju: posebno se bira gdje se skupljaju pečati, a gdje koristi nagrada.', 'Loyalty: where stamps are earned and where the reward is used are chosen separately.', '#business/loyalty'],
      ['customer', 'new', 'Naručivanje za stolom bez računa.', 'Ordering at the table without an account.'],
    ] },
  { date: '2026-12-14', title: 'Naručivanje za stolom, vjernost i izvještaji', titleEn: 'Table ordering, loyalty and reports',
    items: [
      ['customer', 'new', 'Gost skenira QR kod na stolu, naruči, pozove konobara ili zatraži račun.', 'A guest scans the QR code on the table, orders, calls the waiter or asks for the bill.', '#customer/home'],
      ['business', 'new', 'Stolovi sa statusom i QR kodovima za štampu.', 'Tables with their status and printable QR codes.', '#business/tables'],
      ['business', 'new', 'Pečati vjernosti s nagradom za punu karticu.', 'Loyalty stamps with a reward for a full card.', '#business/loyalty'],
      ['business', 'new', 'Izvještaji za jučer, 7, 14 i 30 dana, s preuzimanjem za Excel.', 'Reports for yesterday, 7, 14 and 30 days, with a download for Excel.', '#business/reports'],
      ['business', 'change', 'Objekat bira 3 koraka narudžbe ili sve korake.', 'A venue chooses 3 order steps or the full workflow.', '#business/orders'],
      ['customer', 'fix', 'Narudžba za preuzimanje više ne piše „Na dostavi“.', 'A pickup order no longer says "On delivery".'],
    ] },
  { date: '2026-12-14', title: 'Prva verzija', titleEn: 'First version',
    note: 'Običan HTML, CSS i JavaScript. Bez servera, svi podaci su izmišljeni.', noteEn: 'Plain HTML, CSS and JavaScript. No server, all data is made up.',
    items: [
      ['customer', 'new', 'Pretraga i filteri, stranica objekta, korpa, dostava ili preuzimanje, praćenje narudžbe i recenzije. Plaćanje gotovinom.', 'Search and filters, venue pages, cart, delivery or pickup, order tracking and reviews. Payment in cash.', '#customer/home'],
      ['business', 'new', 'Pregled, narudžbe uživo, meni, radno vrijeme, blagajna i odgovori na recenzije.', 'Dashboard, live orders, menu, opening hours, cash and review replies.', '#business/home'],
      ['admin', 'new', 'Pregled platforme, objekti, narudžbe, kupci, baneri, prijave problema i postavke.', 'Platform dashboard, venues, orders, customers, banners, complaints and settings.', '#admin/home'],
      ['demo', 'new', '16 aktivnih objekata u 5 gradova, bosanski i engleski jezik.', '16 active venues in 5 towns, in Bosnian and English.'],
    ] },
];
