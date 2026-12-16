'use strict';
/* Categories of the home page: business types (row 1), food and drink (row 2), cuisine types and the filters.
   The keys are fixed: venues and dishes refer to them. Admin edits the copies in state (Kategorije i gradovi). */

/* key | bs | en | one, bs | one, en | drawing | suggested food and drink ('*' = all) */
const TYPE_TEXT = `
restaurant|Restorani|Restaurants|Restoran|Restaurant|mixed|traditional_food,grill,roast_meat,pizza,pasta_risotto,seafood,healthy_food,breakfast,desserts,coffee_drinks
pizzeria|Pizzerije|Pizzerias|Pizzerija|Pizzeria|pizza|pizza,pasta_risotto,sandwiches,healthy_food,desserts,coffee_drinks
cevapi_shop|Ćevabdžinice|Cevapi Shops|Ćevabdžinica|Cevapi Shop|cevapi|cevapi,grill,coffee_drinks
burek_shop|Buregdžinice|Burek Shops|Buregdžinica|Burek Shop|burek|pies,coffee_drinks
traditional_cookhouse|Aščinice|Traditional Cookhouses|Aščinica|Traditional Cookhouse|dolma|traditional_food,roast_meat,pies,grill,coffee_drinks
grill_house|Roštiljnice|Grill Houses|Roštiljnica|Grill House|skewer|grill,cevapi,burgers,fried_food,coffee_drinks
roast_house|Pečenjare|Roast Meat Restaurants|Pečenjara|Roast Meat Restaurant|roast|roast_meat,grill,traditional_food,coffee_drinks
fast_food|Brza hrana|Fast Food|Brza hrana|Fast Food|fries|burgers,pizza,wraps,sandwiches,fried_food,grill,coffee_drinks
kebab_shop|Doner i kebab|Doner & Kebab Shops|Doner i kebab|Doner & Kebab Shop|kebab|wraps,sandwiches,fried_food,coffee_drinks
bakery|Pekare|Bakeries|Pekara|Bakery|bread|bakery_products,pies,sandwiches,pizza,desserts,coffee_drinks
pastry_shop|Slastičarne|Pastry Shops|Slastičarna|Pastry Shop|cake:dark|desserts,coffee_drinks
cafe|Kafići|Cafés|Kafić|Café|coffee|coffee_drinks,desserts,breakfast,sandwiches
bistro|Bistroi|Bistros|Bistro|Bistro|toast|breakfast,sandwiches,traditional_food,pasta_risotto,healthy_food,coffee_drinks
pub|Pubovi|Pubs|Pub|Pub|beer|coffee_drinks,burgers,grill,pizza,fried_food
burger_bar|Burger barovi|Burger Bars|Burger bar|Burger Bar|burger|burgers,sandwiches,fried_food,coffee_drinks
sandwich_bar|Sendvič barovi|Sandwich Bars|Sendvič bar|Sandwich Bar|sandwich|sandwiches,wraps,bakery_products,coffee_drinks
creperie|Palačinkarnice|Creperies|Palačinkarnica|Creperie|pancake|desserts,coffee_drinks
ice_cream_shop|Sladoledarnice|Ice Cream Shops|Sladoledarnica|Ice Cream Shop|icecream|desserts,coffee_drinks
seafood_restaurant|Riblji restorani|Seafood Restaurants|Riblji restoran|Seafood Restaurant|fish|seafood,pasta_risotto,healthy_food,coffee_drinks
steakhouse|Steakhouse|Steakhouses|Steakhouse|Steakhouse|steak|grill,roast_meat,burgers,coffee_drinks
healthy_food_restaurant|Restorani zdrave hrane|Healthy Food Restaurants|Restoran zdrave hrane|Healthy Food Restaurant|bowl|healthy_food,breakfast,sandwiches,coffee_drinks
vegetarian_restaurant|Vegetarijanski restorani|Vegetarian Restaurants|Vegetarijanski restoran|Vegetarian Restaurant|veggie|healthy_food,traditional_food,pasta_risotto,pizza,coffee_drinks
sushi_bar|Sushi barovi|Sushi Bars|Sushi bar|Sushi Bar|sushi|asian_food,seafood,coffee_drinks
asian_restaurant|Azijski restorani|Asian Restaurants|Azijski restoran|Asian Restaurant|noodles|asian_food,seafood,fried_food,healthy_food,coffee_drinks
juice_bar|Sok barovi|Juice Bars|Sok bar|Juice Bar|juice:orange|coffee_drinks,healthy_food
food_truck|Food truck|Food Trucks|Food truck|Food Truck|truck|burgers,wraps,sandwiches,pizza,fried_food,coffee_drinks
cloud_kitchen|Kuhinje za dostavu|Cloud Kitchens|Kuhinja za dostavu|Cloud Kitchen|takeaway|*
`;
const TYPE_SEED = TYPE_TEXT.trim().split('\n').map(line => { const [id, name, nameEn, one, oneEn, art, foods] = line.split('|'); return { id, name, nameEn, one, oneEn, art, foods: foods.split(','), active: true }; });

/* key | bs | en | drawing of the tile | drawings of the dishes that belong here ('pizza*' = with all variants) | included products, bs | included products, en */
const FOOD_TEXT = `
pizza|Pizza|Pizza|pizza|pizza*|Pizza, calzone|Pizza, calzone
cevapi|Ćevapi|Cevapi|cevapi|cevapi|Sve vrste ćevapa|All kinds of cevapi
burgers|Burgeri|Burgers|burger|burger*|Hamburgeri, cheeseburgeri, chicken burgeri|Hamburgers, cheeseburgers, chicken burgers
wraps|Doner i tortilje|Doner & Wraps|kebab|wrap*,kebab,mixed:doner|Doner, kebab, gyros, tacos, tortilje|Doner, kebab, gyros, tacos, tortillas
grill|Roštilj|Grill|skewer|skewer,steak,chicken,mixed,sausage,cevapi:dark|Pljeskavice, sudžukice, ražnjići, steak, piletina|Pljeskavica, sudžukice, skewers, steak, chicken
traditional_food|Domaća jela|Traditional Food|stew|stew,dolma,klepe,lasagne:musaka,soup*|Kuhana jela, čorbe, supe, grah, sarma, dolme, klepe|Home-cooked dishes, soups, beans, sarma, dolma, klepe
roast_meat|Pečenje|Roast Meat|roast|roast|Janjetina, teletina, pečena piletina|Lamb, veal, roast chicken
pies|Pite|Bosnian Pies|burek|burek*|Burek, sirnica, zeljanica, krompiruša, tikvenica|Burek, cheese, spinach, potato and courgette pie
sandwiches|Sendviči|Sandwiches|sandwich|sandwich|Sendviči, tost, panini, hot dog|Sandwiches, toasties, panini, hot dogs
bakery_products|Peciva|Bakery Products|croissant|croissant*,bagel,bread|Hljeb, kiflice, kroasani, somuni, slana i slatka peciva|Bread, rolls, croissants, flatbread, savoury and sweet pastries
pasta_risotto|Tjestenina i rižoto|Pasta & Risotto|pasta:red|pasta*,lasagne|Tjestenina, lazanje, njoke, rižoto|Pasta, lasagne, gnocchi, risotto
seafood|Riba|Fish & Seafood|fish|fish*,nuggets:squid|Riba, lignje, škampi, morski plodovi|Fish, squid, prawns, seafood
healthy_food|Zdrava hrana|Healthy Food|salad|salad,veggie|Salate, proteinski obroci, zdrave zdjele|Salads, protein meals, healthy bowls
breakfast|Doručak|Breakfast|eggs|eggs,toast,bowl|Jaja, omleti, kaše, doručak plate|Eggs, omelettes, porridge, breakfast plates
desserts|Slatko|Desserts|cake|cake*,baklava,apple,pancake,icecream|Kolači, torte, palačinke, sladoled, waffle, krofne|Cakes, pancakes, ice cream, waffles, doughnuts
coffee_drinks|Kafa i piće|Coffee & Drinks|coffee|coffee*,dzezva,tea,juice*,can,water,yogurt,beer|Kafa, čaj, sokovi, smoothie, milkshake, voda, alkoholna pića|Coffee, tea, juices, smoothies, milkshakes, water, alcoholic drinks
asian_food|Azijska hrana|Asian Food|noodles|noodles*,rice*,sushi,nuggets:rolls|Sushi, ramen, noodles, wok, curry|Sushi, ramen, noodles, wok, curry
fried_food|Pržena hrana|Fried Food|fries|fries,nuggets,nuggets:rings,wings|Pomfrit, nuggets, krilca, pohovana piletina|Fries, nuggets, wings, fried chicken
`;
const FOOD_SEED = FOOD_TEXT.trim().split('\n').map(line => { const [id, name, nameEn, art, arts, text, textEn] = line.split('|'); return { id, name, nameEn, art, arts: arts.split(','), text, textEn, active: true }; });

/** Cuisine types: where the food comes from. It is a filter, not a row. */
const CUISINE_SEED = [['bosnian', 'Bosanska', 'Bosnian'], ['balkan', 'Balkanska', 'Balkan'], ['italian', 'Italijanska', 'Italian'], ['mediterranean', 'Mediteranska', 'Mediterranean'], ['turkish', 'Turska', 'Turkish'], ['american', 'Američka', 'American'], ['asian', 'Azijska', 'Asian'], ['mexican', 'Meksička', 'Mexican'], ['international', 'Internacionalna', 'International']]
  .map(([id, name, nameEn]) => ({ id, name, nameEn, active: true }));

/** The filters customers can use. Admin can switch each one off. */
const FILTER_IDS = ['open', 'rating', 'distance', 'price', 'free', 'promo', 'delivery', 'prep', 'cuisine', 'halal', 'vege', 'vegan', 'gf'];
