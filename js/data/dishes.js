'use strict';
/* Dish library. Venues pick dishes from here (see venues.js), so each dish is described once.
   In the real product every venue owns its menu; seed.js already copies dishes into each venue. */

const ALLERGENS = {
  g: ['Gluten', 'Gluten'], m: ['Mlijeko', 'Milk'], e: ['Jaja', 'Eggs'], n: ['Orašasti plodovi', 'Nuts'],
  s: ['Soja', 'Soy'], f: ['Riba', 'Fish'], t: ['Sezam', 'Sesame'], c: ['Celer', 'Celery'],
  u: ['Senf', 'Mustard'], r: ['Rakovi', 'Crustaceans'],
};

const MENU_CATEGORIES = {
  pizza: ['Pizze', 'Pizzas'], pasta: ['Paste', 'Pasta'], grill: ['Sa roštilja', 'From the grill'],
  cooked: ['Kuhana jela', 'Home cooking'], soups: ['Supe i čorbe', 'Soups'], salads: ['Salate', 'Salads'],
  pies: ['Pite', 'Pies'], burgers: ['Burgeri', 'Burgers'], wraps: ['Doneri i tortilje', 'Doner & wraps'],
  sides: ['Prilozi', 'Sides'], asian: ['Iz woka', 'From the wok'], fish: ['Riba', 'Fish'],
  breakfast: ['Doručak', 'Breakfast'], pastry: ['Peciva', 'Pastries'], bread: ['Hljeb i somuni', 'Breads'],
  cakes: ['Kolači i deserti', 'Cakes & desserts'], coffee: ['Kafa', 'Coffee'], hot: ['Topli napici', 'Hot drinks'],
  drinks: ['Hladni napici', 'Cold drinks'], icecream: ['Sladoled', 'Ice cream'],
};

/* Option groups: [id, bs, en, 'single'|'multi', [[bs, en, extra price], ...]]
   'single' = the customer must choose one; 'multi' = any number, optional. */
const OPTION_GROUPS = [
  ['pizzaSize', 'Veličina', 'Size', 'single', [['Mala (25 cm)', 'Small (25 cm)', 0], ['Srednja (32 cm)', 'Medium (32 cm)', 3.5], ['Porodična (45 cm)', 'Family (45 cm)', 9]]],
  ['pizzaExtras', 'Dodaci', 'Extras', 'multi', [['Dodatni sir', 'Extra cheese', 1.5], ['Pureća šunka', 'Turkey ham', 2], ['Šampinjoni', 'Mushrooms', 1], ['Masline', 'Olives', 1], ['Pavlaka', 'Sour cream', 1]]],
  ['grillSize', 'Porcija', 'Portion', 'single', [['Mala', 'Small', 0], ['Velika', 'Large', 4]]],
  ['grillExtras', 'Uz to', 'Add', 'multi', [['Kajmak', 'Kajmak cream', 2], ['Ajvar', 'Ajvar', 1.5], ['Luk', 'Onion', 0], ['Dodatni somun', 'Extra somun bread', 1]]],
  ['burgerSize', 'Meso', 'Patty', 'single', [['Jedna pljeskavica', 'Single patty', 0], ['Dvije pljeskavice', 'Double patty', 4]]],
  ['burgerExtras', 'Dodaci', 'Extras', 'multi', [['Cheddar', 'Cheddar', 1], ['Goveđa slanina', 'Beef bacon', 2], ['Jalapeño', 'Jalapeño', 0.5], ['Jaje na oko', 'Fried egg', 1]]],
  ['sauces', 'Sosevi', 'Sauces', 'multi', [['Kečap', 'Ketchup', 0], ['Majoneza', 'Mayonnaise', 0], ['Ljuti sos', 'Hot sauce', 0], ['Sos od bijelog luka', 'Garlic sauce', 0.5]]],
  ['spice', 'Ljutina', 'Heat', 'single', [['Blago', 'Mild', 0], ['Srednje', 'Medium', 0], ['Ljuto', 'Hot', 0]]],
  ['milk', 'Mlijeko', 'Milk', 'single', [['Obično', 'Regular', 0], ['Bez laktoze', 'Lactose-free', 0.5], ['Zobeno', 'Oat', 1]]],
  ['pieSize', 'Količina', 'Amount', 'single', [['250 g', '250 g', 0], ['400 g', '400 g', 2.5], ['1 kg', '1 kg', 13]]],
  ['dairy', 'Uz pitu', 'With your pie', 'multi', [['Jogurt 0,25 l', 'Yoghurt 0.25 l', 1.5], ['Kisela pavlaka', 'Sour cream', 1]]],
  ['fishSide', 'Prilog', 'Side', 'single', [['Blitva s krompirom', 'Chard with potatoes', 0], ['Pomfrit', 'Fries', 0], ['Salata', 'Salad', 0]]],
];

/* Labels a venue can put on a dish: [bs, en, pill colour] */
const DISH_LABELS = { hot: ['Ljuto', 'Hot', 'red'], vege: ['Vegetarijansko', 'Vegetarian', 'green'], vegan: ['Vegansko', 'Vegan', 'green'], gf: ['Bez glutena', 'Gluten-free', 'blue'], fresh: ['Novo', 'New', 'blue'], big: ['Za dvoje', 'For two', 'amber'] };
const LABEL_SEED = { hot: 'diavola,sudzukice,kungpao,curry,tomyum,wedges,krilca', vege: 'margarita,fourcheese,vege,pesto,gnocchi,sirnica,zeljanica,krompirusa,tikvenjaca,shopska,grcka,granola,avotost', vegan: 'povrce,sezonska,noodlesveg,falafel,vegeburger', gf: 'file,biftek,teleca,shopska,sezonska,grcka,povrce,pastrmka,losos', fresh: 'gnocchi,quesadilla,teriyaki,trilece', big: 'mijesano' };

/** Food category of a dish where its drawing is not enough. '-' = a side dish, not in any category. */
const FOOD_FIX = { somuns: '-', povrce: '-', ajvars: '-', kajmaks: '-', tostm: 'sandwiches', ribljac: 'seafood', tomyum: 'asian_food', miso: 'asian_food' };
/** Allergens that a dish with this label cannot have. */
const LABEL_STOPS = { vege: ['f', 'r'], vegan: ['m', 'e', 'f', 'r'], gf: ['g'] };

/* Ingredients a guest can leave out: "bs:en" pairs. */
const PART_TEXT = `
margarita|bosiljak:basil
capri|šunka:ham, šampinjoni:mushrooms
fourcheese|gorgonzola:gorgonzola
diavola|feferoni:chillies, sudžuk:sudžuk
bosanska|kajmak:kajmak, pečena paprika:roasted pepper
vege|tikvice:courgette, šampinjoni:mushrooms, kukuruz:sweetcorn, masline:olives
tuna|crveni luk:red onion, masline:olives
calzone|šunka:ham, gljive:mushrooms
carbonara|slanina:bacon, parmezan:parmesan
cevapi|luk:onion, somun:flatbread
pljeska|luk:onion, somun:flatbread
sudzukice|luk:onion
raznjici|paprika:pepper, luk:onion
punjena|suho meso:smoked beef, luk:onion
begova|pavlaka:sour cream, bamija:okra
klepe|pavlaka:sour cream, bijeli luk:garlic
shopska|krastavac:cucumber, paprika:pepper, sir:cheese
cezar|krutoni:croutons, parmezan:parmesan
grcka|crveni luk:red onion, masline:olives, feta:feta
piletinasal|kukuruz:sweetcorn, dresing:dressing
klasik|paradajz:tomato, salata:lettuce, sos:sauce
cheese|karamelizirani luk:caramelised onion
bbq|slanina:bacon, BBQ sos:BBQ sauce
kajmakburger|ajvar:ajvar, pečena paprika:roasted pepper
chickenburger|kupus salata:coleslaw
doner|salata:salad, sos:sauce, luk:onion
durum|povrće:vegetables, sos:sauce
tortilja|kukuruz:sweetcorn, sir:cheese
falafel|humus:hummus
quesadilla|paprika:pepper
donertanjir|salata:salad, luk:onion
padthai|kikiriki:peanuts, limeta:lime
kungpao|kikiriki:peanuts, paprika:pepper
teriyaki|sezam:sesame
friedrice|jaja:eggs, grašak:peas
pastrmka|bijeli luk:garlic
lignje|tartar sos:tartare sauce
sendvic|rukola:rocket, sir:cheese
palacinke|plazma keks:crushed biscuits
`;

/* id | category | drawing | bs | en | price KM | allergens | option groups | opis | description */
const DISH_TEXT = `
margarita|pizza|pizza|Margarita|Margherita|7|g,m|pizzaSize,pizzaExtras|Pelat, mozzarella i svježi bosiljak|Tomato, mozzarella and fresh basil
capri|pizza|pizza:ham|Capricciosa|Capricciosa|8.5|g,m|pizzaSize,pizzaExtras|Pelat, sir, pureća šunka i šampinjoni|Tomato, cheese, turkey ham and mushrooms
fourcheese|pizza|pizza:white|Četiri sira|Quattro formaggi|9.5|g,m|pizzaSize,pizzaExtras|Mozzarella, gorgonzola, parmezan i travnički sir|Mozzarella, gorgonzola, parmesan and Travnik cheese
diavola|pizza|pizza:ham|Diavola|Diavola|9|g,m|pizzaSize,pizzaExtras|Ljuti sudžuk, sir i feferoni|Spicy sudžuk sausage, cheese and chillies
bosanska|pizza|pizza:ham|Bosanska|Bosnian|9.5|g,m|pizzaSize,pizzaExtras|Suho meso, kajmak i pečena paprika|Smoked beef, kajmak and roasted pepper
vege|pizza|pizza:veg|Vegetarijana|Vegetarian|8.5|g,m|pizzaSize,pizzaExtras|Tikvice, paprika, šampinjoni, kukuruz i masline|Courgette, pepper, mushrooms, sweetcorn and olives
tuna|pizza|pizza:veg|Tuna|Tuna|9|g,m,f|pizzaSize,pizzaExtras|Tunjevina, crveni luk, masline i sir|Tuna, red onion, olives and cheese
calzone|pizza|pizza:calzone|Calzone|Calzone|9|g,m,e|pizzaExtras|Preklopljena pizza sa šunkom, sirom i gljivama|Folded pizza with ham, cheese and mushrooms
carbonara|pasta|pasta|Špagete carbonara|Spaghetti carbonara|10|g,m,e||Goveđa slanina, žumanjak i parmezan|Beef bacon, egg yolk and parmesan
bolognese|pasta|pasta:red|Tagliatelle bolognese|Tagliatelle bolognese|10.5|g,m,e,c||Juneći ragu kuhan četiri sata|Beef ragù cooked for four hours
pesto|pasta|pasta:green|Penne s pestom|Penne with pesto|9.5|g,m,n||Domaći pesto od bosiljka i oraha|House pesto with basil and walnuts
lasagne|pasta|lasagne|Lazanje iz peći|Baked lasagne|11|g,m,e,c||Juneće meso, bešamel i zapečeni sir|Beef, béchamel and baked cheese
gnocchi|pasta|pasta|Njoke s četiri sira|Four cheese gnocchi|11|g,m,e||Domaće njoke u kremastom sosu|Homemade gnocchi in a creamy sauce
cevapi|grill|cevapi|Ćevapi u somunu|Ćevapi in somun|7|g|grillSize,grillExtras|Juneće meso, topli somun i luk|Beef ćevapi, warm flatbread and onion
pljeska|grill|steak|Pljeskavica|Pljeskavica|8|g|grillExtras|Ručno oblikovana juneća pljeskavica u somunu|Hand-shaped beef patty in flatbread
sudzukice|grill|cevapi:dark|Sudžukice|Sudžukice|8|g|grillExtras|Dimljene i začinjene, s roštilja na ćumur|Smoked and spiced, grilled on charcoal
raznjici|grill|skewer|Pileći ražnjići|Chicken skewers|9|g|grillExtras|Marinirana piletina, paprika i luk|Marinated chicken, pepper and onion
file|grill|chicken|Pileći file na žaru|Grilled chicken fillet|9.5||grillExtras|Uz grilovano povrće|With grilled vegetables
teleca|grill|roast|Teletina ispod sača|Veal under the bell|18|||Sporo pečena, s mladim krompirom|Slow-roasted, with new potatoes
mijesano|grill|mixed|Miješano meso|Mixed grill|16|g|grillExtras|Ćevapi, pljeskavica, ražnjić, sudžukice i prilog|Ćevapi, patty, skewer, sudžukice and a side
biftek|grill|steak|Biftek|Beef fillet|28|m||200 g junećeg filea, maslac i začinsko bilje|200 g beef fillet, butter and herbs
punjena|grill|steak|Punjena pljeskavica|Stuffed pljeskavica|10|g,m|grillExtras|Punjena topljenim sirom i suhim mesom|Stuffed with melted cheese and smoked beef
begova|soups|soup|Begova čorba|Bey's soup|5|g,m,c||Piletina, bamija, mrkva i pavlaka|Chicken, okra, carrot and sour cream
teleccorba|soups|soup:red|Teleća čorba|Veal soup|5|g,c||Gusta, s korjenastim povrćem|Thick, with root vegetables
paradajz|soups|soup:red|Paradajz čorba|Tomato soup|4|g,c||Pečeni paradajz i domaći rezanci|Roasted tomato and homemade noodles
ribljac|soups|soup:red|Riblja čorba|Fish soup|6|f,c||Riječna riba i paprika|River fish and paprika
dolma|cooked|dolma|Dolma i sarma|Stuffed vegetables|9|m||Punjene paprike, luk i list kupusa u vlastitom sosu|Stuffed peppers, onion and cabbage in their own sauce
bosanski|cooked|stew|Bosanski lonac|Bosnian pot|10|c||Junetina i povrće, krčkano u glinenom loncu|Beef and vegetables simmered in a clay pot
japrak|cooked|dolma|Japrak|Japrak|9|m||Listovi vinove loze punjeni mesom i rižom|Vine leaves stuffed with meat and rice
grah|cooked|stew|Grah sa suhim mesom|Beans with smoked beef|7.5|g,c||Kuhan polako, sa somunom|Slow-cooked, with flatbread
klepe|cooked|klepe|Klepe|Klepe dumplings|9|g,m,e||Tijesto punjeno mesom, pavlaka i bijeli luk|Meat dumplings with sour cream and garlic
musaka|cooked|lasagne:musaka|Musaka od krompira|Potato moussaka|8.5|m,e||Slojevi krompira i mljevenog mesa|Layers of potato and minced beef
shopska|salads|salad|Šopska salata|Shopska salad|5|m||Paradajz, krastavac, paprika i sir|Tomato, cucumber, pepper and cheese
sezonska|salads|salad|Sezonska salata|Seasonal salad|4|||Svježe povrće s pijace|Fresh vegetables from the market
cezar|salads|salad|Cezar salata|Caesar salad|9|g,m,e,f,u||Piletina, krutoni, parmezan i dresing|Chicken, croutons, parmesan and dressing
grcka|salads|salad|Grčka salata|Greek salad|7|m||Feta, masline, crveni luk i origano|Feta, olives, red onion and oregano
piletinasal|salads|salad|Obrok salata s piletinom|Chicken meal salad|8.5|m,u||Zelena salata, piletina, kukuruz i jogurt dresing|Green leaves, chicken, sweetcorn and yoghurt dressing
burek|pies|burek|Burek|Burek with meat|5|g|pieSize,dairy|Ručno razvučena jufka i juneće meso|Hand-stretched pastry and beef
sirnica|pies|burek|Sirnica|Cheese pie|4.5|g,m,e|pieSize,dairy|Mladi sir i pavlaka|Fresh cheese and sour cream
zeljanica|pies|burek:green|Zeljanica|Spinach pie|4.5|g,m,e|pieSize,dairy|Špinat i sir|Spinach and cheese
krompirusa|pies|burek|Krompiruša|Potato pie|4|g|pieSize,dairy|Krompir, luk i svježe mljeveni biber|Potato, onion and freshly ground pepper
tikvenjaca|pies|burek:green|Tikvenjača|Courgette pie|4.5|g,m,e|pieSize,dairy|Tikvice i domaći kajmak|Courgette and homemade kajmak
buredzici|pies|burek|Buredžici|Buredžici|6|g,m|dairy|Mali bureci preliveni pavlakom i bijelim lukom|Small bureks topped with sour cream and garlic
klasik|burgers|burger|Klasik burger|Classic burger|8|g,e,t,u|burgerSize,burgerExtras,sauces|Juneće meso, salata, paradajz i kućni sos|Beef, lettuce, tomato and house sauce
cheese|burgers|burger:cheese|Cheeseburger|Cheeseburger|9|g,m,e,t,u|burgerSize,burgerExtras,sauces|Dvostruki cheddar i karamelizirani luk|Double cheddar and caramelised onion
bbq|burgers|burger|BBQ dimljeni|Smoky BBQ|10.5|g,m,t,u|burgerSize,burgerExtras,sauces|Goveđa slanina, dimljeni sir i BBQ sos|Beef bacon, smoked cheese and BBQ sauce
kajmakburger|burgers|burger:cheese|Kajmak burger|Kajmak burger|10|g,m,t|burgerSize,burgerExtras,sauces|Travnički kajmak, ajvar i pečena paprika|Travnik kajmak, ajvar and roasted pepper
chickenburger|burgers|burger|Hrskava piletina|Crispy chicken|8.5|g,e,t,u|burgerExtras,sauces|Panirani pileći file i kupus salata|Breaded chicken fillet and coleslaw
vegeburger|burgers|burger:green|Vege burger|Veggie burger|8.5|g,t,c|burgerExtras,sauces|Pljeskavica od leblebija i povrća|Chickpea and vegetable patty
doner|wraps|wrap:doner|Doner u lepinji|Doner in flatbread|7|g,m|sauces|Teleće i pureće meso, svježa salata i sos|Veal and turkey, fresh salad and sauce
durum|wraps|wrap:doner|Durum|Dürüm|7.5|g,m|sauces|Tanka tortilja, meso s ražnja i povrće|Thin wrap, meat from the spit and vegetables
tortilja|wraps|wrap|Pileća tortilja|Chicken tortilla|7.5|g,m|spice,sauces|Piletina, kukuruz, sir i salata|Chicken, sweetcorn, cheese and lettuce
falafel|wraps|wrap:green|Falafel tortilja|Falafel wrap|6.5|g,t|sauces|Domaći falafel, humus i svježe povrće|Homemade falafel, hummus and vegetables
quesadilla|wraps|wrap|Quesadilla|Quesadilla|8|g,m|spice|Topljeni sir, piletina i paprika|Melted cheese, chicken and peppers
donertanjir|wraps|mixed:doner|Doner tanjir|Doner plate|10|g,m|sauces|Meso, pomfrit, salata i lepinja|Meat, fries, salad and flatbread
nuggets|wraps|nuggets|Pileći medaljoni|Chicken nuggets|7|g,e|sauces|Osam komada, hrskavi|Eight pieces, crispy
krilca|wraps|wings|Pileća krilca|Chicken wings|9|s|spice,sauces|Deset komada u glazuri|Ten glazed pieces
pomfrit|sides|fries|Pomfrit|French fries|3||sauces|Hrskav, s morskom solju|Crispy, with sea salt
wedges|sides|fries|Krompir kriške|Potato wedges|4||sauces|Pečene s ljutom paprikom|Baked with hot paprika
onionrings|sides|nuggets:rings|Kolutići luka|Onion rings|4.5|g,e|sauces|Pohovani, deset komada|Battered, ten pieces
povrce|sides|salad|Grilovano povrće|Grilled vegetables|5|||Tikvica, paprika i patlidžan|Courgette, pepper and aubergine
ajvars|sides|sauce|Domaći ajvar|Homemade ajvar|2.5|||Od pečene crvene paprike|From roasted red peppers
kajmaks|sides|sauce:white|Kajmak|Kajmak|3|m||Mladi, sa Vlašića|Young, from Vlašić
somuns|sides|bread|Somun|Somun flatbread|1|g||Topao, iz peći|Warm, from the oven
padthai|asian|noodles|Pad thai|Pad thai|11|s,e,n,f|spice|Rižini rezanci, piletina, kikiriki i limeta|Rice noodles, chicken, peanuts and lime
noodlesbeef|asian|noodles|Rezanci s junetinom|Beef noodles|12|g,s,t|spice|Pšenični rezanci, brokula i soja sos|Wheat noodles, broccoli and soy sauce
noodlesveg|asian|noodles|Rezanci s povrćem|Vegetable noodles|9|g,s,t|spice|Kupus, mrkva, paprika i klice|Cabbage, carrot, pepper and sprouts
kungpao|asian|rice|Kung pao piletina|Kung pao chicken|11.5|s,n|spice|Piletina, kikiriki, paprika i riža|Chicken, peanuts, pepper and rice
curry|asian|rice:curry|Zeleni curry|Green curry|12|f,m|spice|Piletina, kokosovo mlijeko i jasmin riža|Chicken, coconut milk and jasmine rice
teriyaki|asian|rice|Teriyaki piletina|Teriyaki chicken|11.5|s,t|spice|Glazirana piletina, sezam i riža|Glazed chicken, sesame and rice
friedrice|asian|rice|Pržena riža s jajima|Egg fried rice|8|e,s|spice|Riža, jaja, grašak i mrkva|Rice, egg, peas and carrot
shrimp|asian|noodles|Rezanci sa škampima|Prawn noodles|15|g,s,r|spice|Škampi, đumbir i mladi luk|Prawns, ginger and spring onion
springrolls|asian|nuggets:rolls|Proljetne rolnice|Spring rolls|6|g,s||Četiri komada, s povrćem|Four pieces, with vegetables
tomyum|soups|soup:red|Tom yum|Tom yum|7|f,r|spice|Ljuto-kisela supa s gljivama|Hot and sour soup with mushrooms
miso|soups|soup|Miso supa|Miso soup|5|s,f||Tofu, alge i mladi luk|Tofu, seaweed and spring onion
pastrmka|fish|fish|Pastrmka na žaru|Grilled trout|14|f|fishSide|Iz hladne Bune, s bijelim lukom|From the cold Buna river, with garlic
brancin|fish|fish|Brancin|Sea bass|19|f|fishSide|Cijela riba, maslinovo ulje i limun|Whole fish, olive oil and lemon
orada|fish|fish|Orada|Sea bream|18|f|fishSide|Na žaru, s ružmarinom|Grilled, with rosemary
lignje|fish|nuggets:squid|Lignje na žaru|Grilled squid|17|f|fishSide|S tartar sosom|With tartare sauce
losos|fish|fish:pink|File lososa|Salmon fillet|21|f,m|fishSide|Maslac, kopar i limun|Butter, dill and lemon
omlet|breakfast|eggs|Omlet sa sirom|Cheese omelette|5.5|e,m,g||Tri jaja, sir i svježi hljeb|Three eggs, cheese and fresh bread
bosdorucak|breakfast|eggs|Bosanski doručak|Bosnian breakfast|9|g,m,e||Jaja, suho meso, sir, kajmak i somun|Eggs, smoked beef, cheese, kajmak and somun
avotost|breakfast|toast|Tost s avokadom|Avocado toast|8|g,e||Hljeb s kvasom, avokado i poširano jaje|Sourdough, avocado and a poached egg
granola|breakfast|bowl|Granola s jogurtom|Granola with yoghurt|6.5|g,m,n||Domaća granola, med i voće|House granola, honey and fruit
tostm|breakfast|toast|Tost sir i šunka|Ham and cheese toastie|4.5|g,m||Pureća šunka, sir i kečap|Turkey ham, cheese and ketchup
sendvic|breakfast|sandwich|Sendvič sa suhim mesom|Smoked beef sandwich|5.5|g,m||Ciabatta, suho meso, sir i rukola|Ciabatta, smoked beef, cheese and rocket
kroasan|pastry|croissant|Kroasan|Croissant|2|g,m,e||S pravim maslacem|With real butter
kroasancok|pastry|croissant:dark|Kroasan s čokoladom|Chocolate croissant|2.5|g,m,e,n||Punjen kremom od lješnjaka|Filled with hazelnut cream
kifla|pastry|croissant|Kifla sa sirom|Cheese roll|1.5|g,m,e,t||Posuta sezamom|Topped with sesame
pogacice|pastry|bread|Pogačice sa sirom|Cheese scones|1.5|g,m||Slane i prhke|Salty and flaky
pizzaslice|pastry|pizza|Pizza komad|Pizza slice|3|g,m||Sir, šunka i pelat|Cheese, ham and tomato
djevrek|pastry|bagel|Đevrek|Simit ring|1|g,t||S prženim sezamom|With toasted sesame
hotdogp|pastry|sandwich|Hrenovka u tijestu|Sausage roll|2.5|g,m,e||Pureća hrenovka u lisnatom tijestu|Turkey sausage in puff pastry
strudla|pastry|cake:apple|Štrudla s jabukom|Apple strudel|3|g,m,e||Jabuka, cimet i orasi|Apple, cinnamon and walnuts
hljebkvas|bread|bread|Hljeb s kvasom|Sourdough loaf|5|g||Fermentiran 24 sata, 700 g|Fermented for 24 hours, 700 g
hljebraz|bread|bread|Raženi hljeb|Rye bread|4|g||Sa sjemenkama, 500 g|With seeds, 500 g
somunp|bread|bread|Somun|Somun flatbread|1|g||Posut ćurekotom|Sprinkled with nigella seeds
lepinja|bread|bread|Lepinja|Lepinja|0.8|g||Mekana, za roštilj|Soft, made for grilled meat
kukuruza|bread|bread|Kukuruzni hljeb|Corn bread|3.5|g,m,e||Od domaćeg brašna|From local flour
baklava|cakes|baklava|Baklava|Baklava|4|g,n,m||Orasi i šerbe, dva komada|Walnuts and syrup, two pieces
tufahija|cakes|apple|Tufahija|Tufahija|4.5|n,m||Kuhana jabuka, orasi i šlag|Poached apple, walnuts and cream
hurmasica|cakes|baklava|Hurmašice|Hurmašice|4|g,m,e||Zalivene šerbetom|Soaked in syrup
cheesecake|cakes|cake|Cheesecake|Cheesecake|6|g,m,e||Sa šumskim voćem|With forest fruit
tiramisu|cakes|cake:coffee|Tiramisu|Tiramisu|5.5|g,m,e||Espresso i mascarpone|Espresso and mascarpone
lava|cakes|cake:dark|Čokoladni lava kolač|Chocolate lava cake|6|g,m,e||Topla sredina, servira se vruć|Molten centre, served hot
trilece|cakes|cake:coffee|Trileće|Trileće|4.5|g,m,e||Tri vrste mlijeka i karamela|Three milks and caramel
krempita|cakes|cake|Krempita|Custard slice|4|g,m,e||Hrskavo tijesto i lagana krema|Crisp pastry and light custard
palacinke|cakes|pancake|Palačinke s Eurokremom|Pancakes with chocolate|5|g,m,e,n||Dva komada, s mljevenim plazma keksom|Two pieces, with crushed biscuits
bananabread|cakes|cake:dark|Banana bread|Banana bread|4|g,e,n||S tamnom čokoladom|With dark chocolate
bosnkafa|coffee|dzezva|Bosanska kafa|Bosnian coffee|2.5|||U džezvi, s rahat lokumom|In a džezva, with Turkish delight
espresso|coffee|coffee:dark|Espresso|Espresso|2|||Kratak i jak|Short and strong
makijato|coffee|coffee|Makijato|Macchiato|2.5|m|milk|Espresso s mliječnom pjenom|Espresso with milk foam
kapucino|coffee|coffee|Cappuccino|Cappuccino|3|m|milk|Espresso, mlijeko i gusta pjena|Espresso, milk and thick foam
latte|coffee|coffee|Caffe latte|Caffe latte|3.5|m|milk|Blaga i kremasta|Smooth and creamy
icelatte|coffee|juice:coffee|Ledeni latte|Iced latte|4.5|m|milk|Dupli espresso, mlijeko i led|Double espresso, milk and ice
caj|hot|tea|Čaj|Tea|2|||Planinski, zeleni ili voćni|Mountain, green or fruit
salep|hot|coffee|Salep|Salep|3.5|m||Topli napitak s cimetom|Warm drink with cinnamon
toplacok|hot|coffee:dark|Topla čokolada|Hot chocolate|4|m|milk|Gusta, sa šlagom|Thick, with whipped cream
limunada|drinks|juice:lemon|Domaća limunada|Homemade lemonade|3|||Limun, menta i med|Lemon, mint and honey
cijedena|drinks|juice:orange|Cijeđena narandža|Fresh orange juice|4.5|||Iscijeđena po narudžbi|Squeezed to order
sokzova|drinks|juice:lemon|Sok od zove|Elderflower drink|3|||Domaći sirup|Homemade syrup
cola|drinks|can|Cola 0,33 l|Cola 0.33 l|2.5|||Ohlađena|Chilled
voda|drinks|water|Mineralna voda 0,5 l|Sparkling water 0.5 l|2|||Gazirana|Sparkling
izvorska|drinks|water|Izvorska voda 0,5 l|Spring water 0.5 l|1.5|||Negazirana|Still
jogurt|drinks|yogurt|Jogurt 0,25 l|Yoghurt 0.25 l|1.5|m||Domaći, tečni|Local drinking yoghurt
ayran|drinks|yogurt|Ayran|Ayran|2|m||Slani jogurt, dobro ohlađen|Salted yoghurt, well chilled
smoothie|drinks|juice:berry|Smoothie šumsko voće|Berry smoothie|5.5|m||Borovnica, malina i jogurt|Blueberry, raspberry and yoghurt
sladoled|icecream|icecream|Sladoled, dvije kugle|Two scoops of ice cream|3.5|m,n||Vanilija i čokolada|Vanilla and chocolate
sundae|icecream|icecream|Voćni kup|Fruit sundae|6|m||Sladoled, svježe voće i šlag|Ice cream, fresh fruit and cream
`;

const PARTS = Object.fromEntries(PART_TEXT.trim().split('\n').map(line => { const [id, list] = line.split('|'); return [id, list.split(', ').map(x => x.split(':'))]; }));
/** Library as an object: DISHES.margarita = {cat, art, name, nameEn, ...} */
const DISHES = Object.fromEntries(DISH_TEXT.trim().split('\n').map(line => {
  const [id, cat, art, name, nameEn, price, allergens, groups, desc, descEn] = line.split('|');
  return [id, { cat, art, name, nameEn, price: Number(price), allergens: allergens ? allergens.split(',') : [], groups: groups ? groups.split(',') : [], desc, descEn }];
}));
