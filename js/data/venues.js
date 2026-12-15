'use strict';
const TYPE_ONE = { restaurant: ['Restoran', 'Restaurant'], pizzeria: ['Pizzerija', 'Pizzeria'], cafe: ['Kafić', 'Café'], fastfood: ['Brza hrana', 'Fast food'], bakery: ['Pekara', 'Bakery'] };
/* Demo venues, people and reviews. Everything here is fictional. */

const CITY_SEED = [
  ['tuzla', 'Tuzla'], ['sarajevo', 'Sarajevo'], ['mostar', 'Mostar'], ['banjaluka', 'Banja Luka'], ['zenica', 'Zenica'],
];
const TYPE_SEED = [ // id, bs, en, drawing (singular names are in TYPE_ONE)
  ['restaurant', 'Restorani', 'Restaurants', 'mixed'], ['pizzeria', 'Pizzerije', 'Pizzerias', 'pizza'],
  ['cafe', 'Kafići', 'Cafés', 'coffee'], ['fastfood', 'Brza hrana', 'Fast food', 'burger'], ['bakery', 'Pekare', 'Bakeries', 'croissant'],
];
const CUISINE_SEED = [
  ['bosnian', 'Bosanska', 'Bosnian'], ['grill', 'Roštilj', 'Grill'], ['italian', 'Italijanska', 'Italian'],
  ['burgers', 'Burgeri', 'Burgers'], ['doner', 'Doner i tortilje', 'Doner & wraps'], ['asian', 'Azijska', 'Asian'],
  ['fish', 'Riba', 'Fish'], ['pies', 'Pite i peciva', 'Pies & pastries'], ['desserts', 'Slatko i kafa', 'Sweets & coffee'],
];

/* hours: 'mon-sat open-close; sun open-close' shortened to [weekday, saturday, sunday]; null = closed
   zones: up to three, nearest first: [fee KM, extra minutes]; the shape on the map follows ZONE_KM
   menu: dish ids from dishes.js; "id:price" overrides the library price */
const VENUE_SEED = [
  { id: 'pizzeria-roma', name: 'Pizzeria Roma', city: 'tuzla', type: 'pizzeria', cuisines: ['italian'], color: '#b8391f', cover: '#f6c66a', logo: 'R', art: ['pizza', 'pizza:veg', 'pasta:red'],
    owner: 'Selma Mujkić', phone: '035 555 101', address: 'Turalibegova 14', rating: [4.8, 214], prep: 25, min: 12, hours: ['10:00-23:00', '10:00-00:00', '12:00-23:00'], weight: 10,
    zones: [[2, 10], [3, 15], [3.5, 18]],
    desc: 'Pizza iz peći na bukovo drvo i paste kakve se prave kod kuće.', descEn: 'Pizza from a beech-wood oven and pasta made like at home.',
    menu: 'margarita,capri,fourcheese,diavola,bosanska,vege,tuna,calzone,carbonara,bolognese,pesto,lasagne,gnocchi,cezar,grcka,sezonska,paradajz,tiramisu,lava,limunada,cola,voda,izvorska' },
  { id: 'soni-han', name: 'Ćevabdžinica Soni Han', city: 'tuzla', type: 'restaurant', cuisines: ['grill', 'bosnian'], color: '#5b2c1d', cover: '#e9a27c', logo: 'SH', art: ['cevapi', 'mixed', 'skewer'],
    owner: 'Edin Halilović', phone: '035 555 102', address: 'Kazandžijska 3', rating: [4.9, 356], prep: 20, min: 10, hours: ['08:00-22:00', '08:00-23:00', '10:00-22:00'], weight: 9,
    zones: [[2, 10], [3, 15], [4, 20]],
    desc: 'Ćevapi s roštilja na ćumur i somun koji stiže još topao.', descEn: 'Ćevapi from a charcoal grill and flatbread that arrives still warm.',
    menu: 'cevapi:7.5,pljeska,sudzukice,raznjici,file,mijesano,punjena,begova,teleccorba,grah,shopska,sezonska,povrce,ajvars,kajmaks,somuns,baklava,bosnkafa,jogurt,cola,voda' },
  { id: 'kafe-panonika', name: 'Kafe Panonika', city: 'tuzla', type: 'cafe', cuisines: ['desserts'], color: '#1f6673', cover: '#a8d5d3', logo: 'KP', art: ['coffee', 'cake', 'croissant'],
    owner: 'Lejla Suljić', phone: '035 555 103', address: 'Šetalište uz jezera 8', rating: [4.6, 128], prep: 15, min: 8, hours: ['07:30-22:00', '08:00-23:00', '09:00-22:00'], weight: 5,
    zones: [[2, 10], [2.5, 12]],
    desc: 'Kafa iz lokalne pržionice, doručak cijeli dan i kolači iz naše kuhinje.', descEn: 'Locally roasted coffee, all-day breakfast and cakes from our kitchen.',
    menu: 'bosnkafa,espresso,makijato,kapucino,latte,icelatte,caj,toplacok,omlet,avotost,granola,tostm,sendvic,cheesecake,tiramisu,bananabread,palacinke,kroasan,limunada,cijedena,smoothie,voda' },
  { id: 'brzi-griz', name: 'Brzi Griz', city: 'tuzla', type: 'fastfood', cuisines: ['doner', 'burgers'], color: '#d18a00', cover: '#f5d873', logo: 'BG', art: ['wrap', 'fries', 'wings'],
    owner: 'Mirza Kadić', phone: '035 555 104', address: 'Aleja Alije Izetbegovića 41', rating: [4.4, 189], prep: 15, min: 8, hours: ['10:00-01:00', '10:00-02:00', '12:00-01:00'], weight: 8,
    zones: [[2, 10], [2.5, 12], [3, 15]],
    desc: 'Doner, tortilje i burgeri do kasno u noć.', descEn: 'Doner, wraps and burgers until late at night.',
    menu: 'doner,durum,tortilja,falafel,quesadilla,donertanjir,nuggets,krilca,klasik:7,cheese:8,chickenburger,pomfrit,wedges,onionrings,piletinasal,ayran,cola,voda,izvorska' },

  { id: 'kod-nane', name: 'Aščinica Kod Nane', city: 'sarajevo', type: 'restaurant', cuisines: ['bosnian'], color: '#35603d', cover: '#c5d6a4', logo: 'KN', art: ['dolma', 'soup', 'stew'],
    owner: 'Amina Softić', phone: '033 555 201', address: 'Mali Ćurčiluk 9', rating: [4.9, 402], prep: 20, min: 12, hours: ['08:00-19:00', '08:00-18:00', null], weight: 10,
    zones: [[2, 10], [3, 15], [4, 25]],
    desc: 'Domaća kuhinja po receptima iz stare bilježnice, svaki dan svježe.', descEn: 'Home cooking from an old family notebook, fresh every day.',
    menu: 'dolma,bosanski,japrak,grah,klepe,musaka,teleca,begova,teleccorba,paradajz,shopska,sezonska,somuns,tufahija,baklava,hurmasica,bosnkafa,sokzova,jogurt,voda' },
  { id: 'burgeraj', name: 'Burgeraj', city: 'sarajevo', type: 'fastfood', cuisines: ['burgers'], color: '#2a1a1f', cover: '#f2b33d', logo: 'B!', art: ['burger', 'fries', 'burger:green'],
    owner: 'Tarik Hodo', phone: '033 555 202', address: 'Kolodvorska 22', rating: [4.7, 298], prep: 25, min: 12, hours: ['11:00-23:00', '11:00-01:00', '12:00-23:00'], weight: 10,
    zones: [[3, 15], [2.5, 12], [4, 22]],
    desc: 'Svježe mljeveno domaće meso, zemička iz kvarta i krompir rezan rukom.', descEn: 'Freshly ground local beef, buns from the neighbourhood and hand-cut fries.',
    menu: 'klasik,cheese,bbq,kajmakburger,chickenburger,vegeburger,nuggets,krilca,pomfrit:3.5,wedges,onionrings,cezar,lava,cheesecake,limunada,cola,voda,izvorska' },
  { id: 'slatka-coska', name: 'Slatka Ćoška', city: 'sarajevo', type: 'cafe', cuisines: ['desserts'], color: '#9a3c62', cover: '#f3c2cf', logo: 'SĆ', art: ['cake:dark', 'icecream', 'baklava'],
    owner: 'Nejra Begović', phone: '033 555 203', address: 'Titova 30', rating: [4.8, 176], prep: 15, min: 10, hours: ['08:00-22:00', '08:00-23:00', '09:00-22:00'], weight: 6,
    zones: [[2, 10], [2.5, 12], [3.5, 20]],
    desc: 'Torte, baklava i sladoled od pravog mlijeka.', descEn: 'Cakes, baklava and ice cream made with real milk.',
    menu: 'cheesecake,tiramisu,lava,trilece,krempita,baklava:4.5,tufahija,hurmasica,palacinke,sladoled,sundae,bosnkafa,espresso,kapucino,latte,icelatte,salep,toplacok,limunada,voda' },
  { id: 'pekara-zrno', name: 'Pekara Zrno', city: 'sarajevo', type: 'bakery', cuisines: ['pies'], color: '#8a5a22', cover: '#ecd3a0', logo: 'Z', art: ['bread', 'croissant', 'bagel'],
    owner: 'Jasmin Kurtović', phone: '033 555 204', address: 'Grbavička 17', rating: [4.7, 142], prep: 10, min: 6, hours: ['06:00-20:00', '06:00-18:00', '07:00-14:00'], weight: 5,
    zones: [[2, 10], [3, 15]],
    desc: 'Hljeb s kvasom i peciva, pečeni od četiri ujutro.', descEn: 'Sourdough and pastries, baked from four in the morning.',
    menu: 'hljebkvas,hljebraz,kukuruza,somunp,lepinja,kroasan,kroasancok,kifla,pogacice,djevrek,hotdogp,pizzaslice,strudla,sirnica,zeljanica,sendvic,tostm,jogurt,kapucino,cijedena,voda' },

  { id: 'neretvanski-tanjir', name: 'Neretvanski Tanjir', city: 'mostar', type: 'restaurant', cuisines: ['fish', 'grill'], color: '#1f5d7a', cover: '#9fcfdc', logo: 'NT', art: ['fish', 'salad', 'fish:pink'],
    owner: 'Ivana Marić', phone: '036 555 301', address: 'Obala Neretve 5', rating: [4.8, 231], prep: 35, min: 20, hours: ['11:00-23:00', '11:00-00:00', '11:00-23:00'], weight: 6,
    zones: [[3, 12], [3, 15], [4, 20]],
    desc: 'Pastrmka iz Bune, morska riba i roštilj uz rijeku.', descEn: 'Trout from the Buna, sea fish and grilled meat by the river.',
    menu: 'pastrmka,brancin,orada,lignje,losos,ribljac,begova,biftek,file,mijesano,shopska,grcka,povrce,pomfrit,baklava,tufahija,bosnkafa,sokzova,limunada,voda' },
  { id: 'pizza-bura', name: 'Pizza Bura', city: 'mostar', type: 'pizzeria', cuisines: ['italian'], color: '#3a6b4c', cover: '#f3b08f', logo: 'PB', art: ['pizza:ham', 'pizza:white', 'salad'],
    owner: 'Dario Knezović', phone: '036 555 302', address: 'Bulevar 48', rating: [4.5, 119], prep: 25, min: 12, hours: ['11:00-23:00', '11:00-00:00', '12:00-23:00'], weight: 5,
    zones: [[2.5, 12], [3, 15], [5, 25]],
    desc: 'Tijesto odmara 48 sati, a pizza izlazi za devedeset sekundi.', descEn: 'The dough rests for 48 hours and the pizza bakes in ninety seconds.',
    menu: 'margarita,capri,fourcheese:10,diavola,vege,tuna,calzone,bolognese,carbonara,lasagne,grcka,cezar,tiramisu,palacinke,limunada,cola,voda,izvorska' },
  { id: 'kafe-na-obali', name: 'Kafe Na Obali', city: 'mostar', type: 'cafe', cuisines: ['desserts'], color: '#6a4c8c', cover: '#d6c6ea', logo: 'NO', art: ['juice:orange', 'pancake', 'coffee'],
    owner: 'Maja Pehar', phone: '036 555 303', address: 'Šetalište 2', rating: [4.5, 87], prep: 15, min: 8, hours: ['07:00-22:00', '08:00-23:00', '08:00-22:00'], weight: 3, closed: true,
    zones: [[2, 10], [2.5, 12]],
    desc: 'Kafa, palačinke i svježe cijeđeni sokovi uz pogled na Neretvu.', descEn: 'Coffee, pancakes and fresh juice with a view of the Neretva.',
    menu: 'bosnkafa,espresso,makijato,kapucino,latte,icelatte,caj,omlet,tostm,palacinke,krempita,cheesecake,sladoled,sundae,limunada,cijedena,smoothie,voda' },

  { id: 'vrbas-grill', name: 'Vrbas Grill', city: 'banjaluka', type: 'restaurant', cuisines: ['grill', 'bosnian'], color: '#7c1f1f', cover: '#e8b48a', logo: 'VG', art: ['cevapi', 'steak', 'fries'],
    owner: 'Nikola Savić', phone: '051 555 401', address: 'Veselina Masleše 12', rating: [4.7, 264], prep: 25, min: 12, hours: ['09:00-22:00', '09:00-23:00', '11:00-21:00'], weight: 8,
    zones: [[2, 10], [3, 15], [3.5, 18]],
    desc: 'Banjalučki ćevapi u pločicama i domaći kajmak.', descEn: 'Banja Luka style ćevapi and homemade kajmak.',
    menu: 'cevapi:8,pljeska,punjena,sudzukice,raznjici,file,mijesano,biftek,teleccorba,grah,shopska,sezonska,pomfrit,kajmaks,ajvars,somuns,palacinke,bosnkafa,jogurt,cola,voda' },
  { id: 'wok-kutija', name: 'Wok Kutija', city: 'banjaluka', type: 'fastfood', cuisines: ['asian'], color: '#b02a3c', cover: '#f4a98e', logo: 'WK', art: ['noodles', 'rice', 'nuggets'],
    owner: 'Jelena Tomić', phone: '051 555 402', address: 'Kralja Petra I 60', rating: [4.6, 153], prep: 20, min: 12, hours: ['11:00-23:00', '11:00-23:00', '13:00-22:00'], weight: 6,
    zones: [[2.5, 12], [3, 15], [4, 22]],
    desc: 'Rezanci i riža iz vrelog woka, spremni za dvadeset minuta.', descEn: 'Noodles and rice from a hot wok, ready in twenty minutes.',
    menu: 'padthai,noodlesbeef,noodlesveg,kungpao,curry,teriyaki,friedrice,shrimp,springrolls,krilca,tomyum,miso,bananabread,limunada,cola,voda,izvorska' },
  { id: 'pekara-jutro', name: 'Pekara Jutro', city: 'banjaluka', type: 'bakery', cuisines: ['pies'], color: '#c2571a', cover: '#f8dca0', logo: 'J', art: ['croissant', 'burek', 'bread'],
    owner: 'Dragana Ilić', phone: '051 555 403', address: 'Jevrejska 25', rating: [4.5, 98], prep: 10, min: 5, hours: ['05:30-20:00', '06:00-19:00', '07:00-13:00'], weight: 4,
    zones: [[2, 10], [3, 15]],
    desc: 'Topla peciva, pite i hljeb za dobar početak dana.', descEn: 'Warm pastries, pies and bread for a good start to the day.',
    menu: 'burek,sirnica,krompirusa,kroasan,kroasancok,kifla,pogacice,djevrek,hotdogp,pizzaslice,strudla,hljebkvas,hljebraz,lepinja,sendvic,jogurt,espresso,kapucino,voda' },

  { id: 'kod-mehe', name: 'Buregdžinica Kod Mehe', city: 'zenica', type: 'bakery', cuisines: ['pies', 'bosnian'], color: '#4a5c1f', cover: '#d9cf8d', logo: 'KM', art: ['burek', 'yogurt', 'burek:green'],
    owner: 'Mehmed Spahić', phone: '032 555 501', address: 'Školska 6', rating: [4.9, 311], prep: 15, min: 8, hours: ['06:30-20:00', '06:30-20:00', '07:00-15:00'], weight: 7,
    zones: [[2, 10], [2.5, 12], [3, 16]],
    desc: 'Pite ispod sača, jufka se razvlači pred vama.', descEn: 'Pies baked under the bell, pastry stretched while you watch.',
    menu: 'burek,sirnica,zeljanica,krompirusa,tikvenjaca,buredzici,klepe,begova,sezonska,somuns,hurmasica,baklava,bosnkafa,jogurt,ayran,voda' },
  { id: 'pizza-talija', name: 'Pizza Talija', city: 'zenica', type: 'pizzeria', cuisines: ['italian', 'burgers'], color: '#27486e', cover: '#f3cf9a', logo: 'T', art: ['pizza:white', 'burger', 'pizza'],
    owner: 'Adnan Čaušević', phone: '032 555 502', address: 'Londža 11', rating: [4.4, 134], prep: 25, min: 10, hours: ['10:00-23:00', '10:00-00:00', '12:00-22:00'], weight: 5,
    zones: [[2, 10], [2.5, 12], [4, 20]],
    desc: 'Porodične pizze, burgeri i pohovani zalogaji za društvo.', descEn: 'Family pizzas, burgers and fried bites for sharing.',
    menu: 'margarita,capri,diavola,bosanska,vege,tuna,calzone,bolognese,klasik,cheese,nuggets,pomfrit,onionrings,sezonska,cezar,palacinke,cola,voda,izvorska' },

  // New registrations waiting for admin approval
  { id: 'vegeteka', name: 'Vegeteka', city: 'sarajevo', type: 'restaurant', cuisines: ['bosnian'], color: '#3c7a3a', cover: '#cfe3a8', logo: 'V', art: ['salad', 'burger:green', 'bowl'], status: 'pending',
    owner: 'Hana Muratović', phone: '033 555 205', address: 'Logavina 40', rating: [0, 0], prep: 20, min: 10, hours: ['10:00-21:00', '10:00-21:00', null], weight: 0,
    zones: [[2, 10], [2.5, 12]],
    desc: 'Biljna kuhinja sa sastojcima s pijace Markale.', descEn: 'Plant-based cooking with ingredients from the Markale market.',
    menu: 'vegeburger,falafel,noodlesveg,povrce,wedges,paradajz,shopska,sezonska,grcka,avotost,granola,bananabread,limunada,cijedena,smoothie,caj,izvorska' },
  { id: 'rostilj-most', name: 'Roštilj Kod Mosta', city: 'zenica', type: 'restaurant', cuisines: ['grill'], color: '#6b3b16', cover: '#e6bd8f', logo: 'RM', art: ['skewer', 'cevapi', 'bread'], status: 'pending',
    owner: 'Kenan Imamović', phone: '032 555 503', address: 'Kamberovića polje 2', rating: [0, 0], prep: 25, min: 12, hours: ['10:00-22:00', '10:00-23:00', '12:00-21:00'], weight: 0,
    zones: [[2, 10]],
    desc: 'Roštilj na ćumur u blizini gradske arene.', descEn: 'Charcoal grill near the city arena.',
    menu: 'cevapi,pljeska,sudzukice,raznjici,file,mijesano,punjena,shopska,sezonska,pomfrit,ajvars,kajmaks,somuns,baklava,jogurt,cola,voda' },
];

/* Venues where guests order at the table.
   perDay: average table orders a day in the demo history   areas: [area, tables, seats]
   loyalty: [visits to a reward, minimum bill KM, 'amount' | 'percent' | 'dish', value or dish id, where stamps are earned, where the reward is used]
            places: 'venue' (default) | 'online' | 'both' */
const DINE_SEED = {
  'pizzeria-roma': { perDay: 10, areas: [['Sala', 8, 4], ['Bašta', 4, 4]], loyalty: [8, 10, 'amount', 10] },
  'soni-han': { perDay: 4, areas: [['Sala', 10, 4]], loyalty: [10, 8, 'dish', 'cevapi'] },
  'kafe-panonika': { perDay: 3, areas: [['Sala', 6, 2], ['Terasa', 6, 4]], loyalty: [6, 5, 'dish', 'cheesecake', 'both'] },
  'kod-nane': { perDay: 3, areas: [['Sala', 8, 4]], loyalty: [8, 10, 'percent', 20, 'both', 'venue'] },
  burgeraj: { perDay: 2, areas: [['Sala', 6, 4]] },
  'neretvanski-tanjir': { perDay: 2, areas: [['Sala', 8, 4], ['Uz rijeku', 6, 4]], loyalty: [6, 20, 'amount', 15] },
  'vrbas-grill': { perDay: 2, areas: [['Sala', 10, 4]] },
};
/** Venues that take reservations: guests at the same time, guests in one reservation, confirmed at once. */
const BOOKING_SEED = { 'pizzeria-roma': [24, 8, false], 'kod-nane': [20, 8, true], 'neretvanski-tanjir': [30, 12, true], 'soni-han': [16, 6, true], 'kafe-panonika': [12, 4, true] };
/** Modules some venues have switched off in the demo. */
const OFF_SEED = { 'pekara-zrno': ['reports'], 'pekara-jutro': ['promotions', 'cash'] };
/** Venues that work with three steps only: New, In progress, Completed. */
const SIMPLE_WORKFLOW = ['kafe-panonika', 'brzi-griz', 'slatka-coska', 'pekara-zrno', 'kafe-na-obali', 'pekara-jutro', 'kod-mehe'];

/** How far zones 1, 2 and 3 reach in the demo, in km. Each venue can change the shape on its map. */
const ZONE_KM = [1.6, 3, 5];

/** How many messages to customers a venue still has. */
const MESSAGES_LEFT = { 'pizzeria-roma': 17, 'kafe-panonika': 4 };

/** Waiters of the venues with a loyalty programme: [name, phone]. Their demo PINs are 2222 and 3333; the owner's is 1111. */
const STAFF_SEED = {
  'pizzeria-roma': [['Dino Kovač', '061 700 201'], ['Lana Perić', '061 700 202']], 'soni-han': [['Armin Hodžić', '061 700 203'], ['Sara Bašić', '061 700 204']], 'kafe-panonika': [['Ema Delić', '061 700 205'], ['Vedran Jurić', '061 700 206']],
  'kod-nane': [['Faris Begić', '061 700 207'], ['Nejra Zukić', '061 700 208']], 'neretvanski-tanjir': [['Luka Marić', '063 700 209'], ['Ana Bošnjak', '063 700 210']],
};
/** Printed loyalty cards: [venue, guest, phone, opened days ago, by worker, stamps: [days ago, hour, worker, bill number, amount]]. The first one looks suspicious on purpose. */
const CARD_SEED = [
  ['pizzeria-roma', 'Adnan Kurtović', '061 700 310', 9, 'u2', [[8, 21, 'u2', 'R-2188', 10], [6, 22, 'u2', 'R-2231', 10], [4, 20.5, 'u2', 'R-2291', 10.5], [3, .6, 'u2', 'R-2319', 10], [2, 21, 'u2', 'R-2350', 10]]],
  ['pizzeria-roma', 'Senada Husić', '062 700 311', 24, 'u3', [[24, 13.5, 'u3', 'R-1840', 23], [15, 19, 'u3', 'R-2010', 31.5], [5, 14, 'u1', 'R-2262', 18]]],
  ['pizzeria-roma', 'Mirza Alić', '061 700 312', 17, 'u3', [[17, 18, 'u3', 'R-1975', 27], [7, 20, 'u2', 'R-2209', 34]]],
  ['kod-nane', 'Hajra Selimović', '062 700 313', 20, 'u3', [[20, 12.5, 'u3', '1104', 16], [10, 13, 'u2', '1188', 21]]],
  ['kafe-panonika', 'Jasmin Tokić', '061 700 314', 12, 'u2', [[12, 9, 'u2', '4471', 7.5], [5, 9.5, 'u3', '4602', 8]]],
];

/* What venues promote.
   picks: recommended dishes   sale: {dish: old price}   notes: {dish: [highlighted note bs, en]}
   free: free delivery from this many KM in zones 1, 2, 3 (0 = never)
   codes: [code, 'percent' | 'amount' | 'delivery', value, minimum order, maximum discount, once per guest, public]
   notice: message at the top of the venue page */

const OFFER_SEED = {
  'pizzeria-roma': { picks: ['margarita', 'diavola', 'lasagne', 'tiramisu'], sale: { capri: 10, calzone: [10.5, 'venue'], bolognese: [12, 'online'] }, notes: { bosanska: ['Samo vikendom', 'Weekends only'], diavola: ['Jako ljuto', 'Very hot'] }, free: [35, 45, 0],
    codes: [['DOBRODOSLI', 'percent', 10, 15, 5, true, true], ['ROMA5', 'amount', 5, 40, 0, false, false, 'both'], ['SVRATI', 'percent', 15, 20, 8, false, true, 'venue']], notice: ['Petkom i subotom peć radi do ponoći.', 'On Fridays and Saturdays the oven runs until midnight.'] },
  'soni-han': { picks: ['cevapi', 'mijesano', 'begova'], sale: { mijesano: 18 }, notes: { cevapi: ['Najprodavanije', 'Best seller'] }, free: [30, 40, 0], codes: [['SOMUN', 'amount', 3, 25, 0, true, true]] },
  'brzi-griz': { picks: ['doner', 'klasik', 'krilca'], sale: { durum: 9 }, notes: { krilca: ['Možete tražiti blaže', 'Ask for a milder version'] }, free: [20, 30, 0], codes: [['NOCNA', 'delivery', 0, 15, 0, false, true]] },
  'kod-nane': { picks: ['dolma', 'klepe', 'begova', 'tufahija'], notes: { klepe: ['Do isteka zaliha', 'While stocks last'] }, free: [30, 0, 0], codes: [['NANA10', 'percent', 10, 20, 6, true, true, 'both']] },
  burgeraj: { picks: ['bbq', 'kajmakburger', 'wedges'], sale: { cheese: 10.5 }, free: [30, 40, 60], codes: [['BURGER', 'percent', 15, 25, 8, true, true], ['ZAJEDNO', 'amount', 5, 30, 0, false, true, 'venue']] },
  'neretvanski-tanjir': { picks: ['pastrmka', 'lignje', 'shopska'], notes: { brancin: ['Ulov dana', 'Catch of the day'] }, free: [50, 0, 0] },
  'wok-kutija': { picks: ['padthai', 'teriyaki', 'springrolls'], sale: { curry: 13 }, free: [25, 35, 0], codes: [['WOK5', 'amount', 5, 30, 0, true, true]] },
  'kod-mehe': { picks: ['burek', 'sirnica', 'klepe'], free: [20, 0, 0] },
};

const STREETS = {
  tuzla: ['Slavka Mičića 12', 'Armije BiH 7', 'Rudarska 33', 'Maršala Tita 102', 'Husinskih rudara 18'],
  sarajevo: ['Ferhadija 21', 'Zmaja od Bosne 50', 'Hamdije Čemerlića 9', 'Logavina 14', 'Radnička 5'],
  mostar: ['Kneza Domagoja 8', 'Maršala Tita 77', 'Alekse Šantića 3', 'Splitska 16'],
  banjaluka: ['Gundulićeva 24', 'Bulevar vojvode Stepe 90', 'Aleja svetog Save 11', 'Majke Jugovića 4'],
  zenica: ['Titova 46', 'Bulevar kralja Tvrtka 13', 'Prve zeničke brigade 2', 'Masarykova 29'],
};

/* Demo customer first; noShows drives the "risky customer" flag in Admin. */
const CUSTOMER_SEED = [
  ['Amra Hodžić', 'tuzla', 0], ['Emir Salkić', 'tuzla', 0], ['Dženana Mehić', 'tuzla', 0], ['Faruk Osmanović', 'tuzla', 4], ['Ajla Tursunović', 'tuzla', 0], ['Senad Brkić', 'tuzla', 0], ['Ines Delić', 'tuzla', 1],
  ['Haris Mešić', 'sarajevo', 0], ['Merima Zukić', 'sarajevo', 0], ['Adi Fazlić', 'sarajevo', 0], ['Sara Kovačević', 'sarajevo', 0], ['Vedad Čolić', 'sarajevo', 3], ['Lamija Hasić', 'sarajevo', 0], ['Damir Alić', 'sarajevo', 1], ['Belma Ramić', 'sarajevo', 0],
  ['Ante Zovko', 'mostar', 0], ['Marija Raguž', 'mostar', 0], ['Elvir Penava', 'mostar', 0], ['Lucija Bošnjak', 'mostar', 0],
  ['Milan Đurić', 'banjaluka', 0], ['Tijana Lukić', 'banjaluka', 0], ['Stefan Babić', 'banjaluka', 5], ['Maja Vidović', 'banjaluka', 0], ['Ognjen Kos', 'banjaluka', 0],
  ['Nermin Huskić', 'zenica', 0], ['Azra Begić', 'zenica', 0], ['Anel Čosić', 'zenica', 0], ['Medina Suljić', 'zenica', 0],
  ['Jasna Imširović', 'tuzla', 0], ['Almir Hadžić', 'tuzla', 0], ['Nina Petrović', 'tuzla', 0], ['Kemal Bešić', 'tuzla', 0], ['Emina Gutić', 'tuzla', 0], ['Dino Jahić', 'tuzla', 0], ['Vesna Tadić', 'tuzla', 0], ['Samir Karić', 'tuzla', 0], ['Aida Selimović', 'tuzla', 0], ['Goran Ilić', 'tuzla', 0],
];

/* Guests who come once or twice, so reports show a believable mix of new and returning guests. */
const OCCASIONAL_SEED = ['Lejla', 'Adnan', 'Sanja', 'Muhamed', 'Ivana', 'Edin', 'Zerina', 'Marko', 'Alma', 'Denis', 'Selma', 'Igor'].flatMap((first, i) => ['Mustafić', 'Kovač', 'Dedić', 'Pavlović', 'Smajić', 'Hasanović', 'Nikolić'].filter((_, n) => n === i % 7 || n === (i + 3) % 7).map(last => [`${first} ${last}`, 'tuzla', 0]));

const REVIEW_SEED = [
  [5, 'Stiglo toplo i prije vremena. Naručujemo opet!'], [5, 'Najbolje što sam jeo ove godine, porcija je ogromna.'], [4, 'Odlična hrana, dostava je kasnila desetak minuta.'],
  [5, 'Ljubazan dostavljač, imao je i kusur spreman.'], [3, 'Hrana dobra, ali su zaboravili sos.'], [4, 'Ukusno i pošteno upakovano.'], [5, 'Kao kod kuće. Sve preporuke.'],
  [2, 'Pomfrit je stigao hladan, ostalo je bilo u redu.'], [5, 'Brzo, svježe i tačno kako piše u opisu.'], [4, 'Djeca oduševljena, uzimamo svake subote.'],
];
const REPLY_SEED = ['Hvala vam! Vidimo se uskoro.', 'Hvala na povratnoj informaciji, popravljamo se.', null, null];
