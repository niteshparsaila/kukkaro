// Kukkaro's planning portions are per guest. Minutes are for the first batch,
// plus the additional time per larger batch. Prep before arrival is separate.
// Ingredient names carry no portion multipliers. Compile them once on import.
function portions(spec) {
  return spec.split('|').map((entry) => {
    const match = entry.match(/^(.+) ([0-9.]+)(g|ml|pc)$/);
    if (!match) throw new Error('Invalid ingredient: ' + entry);
    const [, name, qty, unit] = match;
    return { name, quantity: Number(qty), unit };
  });
}
const soak = (minutes, instructions) => ({ kind: 'soak', minutes, instructions });
const ferment = (minutes, instructions) => ({ kind: 'ferment', minutes, instructions });
const marinate = (minutes, instructions) => ({ kind: 'long-marination', minutes, instructions });
const batter = ferment(
  720,
  'Have fermented rice and urad dal batter ready, or use ready-made batter.',
);
const hob = ['burner'],
  blender = ['burner', 'mixer'],
  pressure = ['burner', 'pressure cooker'];
const recipes = new Map();
function set(
  key,
  minutes,
  batchMinutes,
  ingredients,
  equipment = hob,
  prep = [],
  utensils = [],
  diet = 'veg',
) {
  const id = key + '.' + diet;
  if (recipes.has(id)) throw new Error('Duplicate recipe ' + id);
  recipes.set(id, {
    diet,
    minutes,
    batchMinutes,
    ingredients: portions(ingredients),
    equipment,
    prep,
    utensils,
    fishFreeKimchi: diet === 'veg' && /fish-free vegetarian kimchi/i.test(ingredients),
  });
}
function meat(key, min, extra, items, gear, prep, tools) {
  set(key, min, extra, items, gear, prep, tools, 'nonveg');
}
function both(key, minutes, extra, items, veg, nonveg, gear, prep, tools) {
  set(key, minutes[0], extra, items + '|' + veg, gear, prep, tools);
  meat(key, minutes[1], extra, items + '|' + nonveg, gear, prep, tools);
}

const masala =
  'Onion 45g|Tomato 70g|Ginger garlic paste 6g|Garam masala 2g|Cooking oil 8ml|Salt 1g';
const makhani =
  'Tomato 100g|Butter 12g|Cream 15ml|Ginger garlic paste 5g|Kashmiri chilli 1g|Kasuri methi 1g|Salt 1g';
const tadka = 'Mustard seeds 1g|Curry leaves 1g|Cooking oil 6ml|Salt 1g';
const biryani = 'Basmati rice 85g|Onion 50g|Curd 35g|Biryani masala 4g|Mint 4g|Ghee 8g|Salt 1g';
const wok = 'Spring onion 12g|Garlic 4g|Soy sauce 7ml|Cooking oil 8ml|Vinegar 3ml';
const chilli = wok + '|Capsicum 35g|Onion 30g|Cornflour 12g|Red chilli sauce 8ml';
const korean = 'Sesame oil 5ml|Sesame seeds 2g|Garlic 3g|Spring onion 10g|Soy sauce 6ml';
const vegKimchi = 'Fish-free vegetarian kimchi 60g';
const vegetables = 'Carrot 25g|Cabbage 35g|Capsicum 20g';
const steam = ['Steamer or steaming basket'];
const flat = ['Flat tawa'];
const momoBase = 'Momo wrappers 6pc|Spring onion 12g|Ginger 4g|Garlic 3g|Cooking oil 5ml|Salt 1g';
const momoVeg = 'Cabbage 55g|Carrot 25g|Paneer 30g';
const momoChicken = 'Minced chicken 100g|Onion 20g';

// Indian home cooking. The two mutton estimates assume a pressure cooker.
const sukha = masala + '|Grated coconut 16g|Coriander powder 3g|Curry leaves 2g|Black pepper 1g';
const curry =
  masala + '|Coriander powder 3g|Chilli powder 1g|Turmeric 0.5g|Coriander leaves 4g|Water 90ml';
meat('chicken-sukha', 38, 7, sukha + '|Chicken 160g', hob, [], ['Kadai']);
meat('mutton-sukha', 55, 9, sukha + '|Mutton 165g|Water 60ml', pressure, [], ['Kadai']);
meat('mutton-curry', 53, 8, curry + '|Mutton 165g', pressure);
meat('chicken-curry', 40, 7, curry + '|Chicken 160g', hob, [], ['Deep pan']);

// North India
meat('butter-chicken', 40, 6, makhani + '|Boneless chicken 150g|Curd 30g', blender, [
  marinate(120, 'Have the chicken marinated in curd and spices before the visit.'),
]);
set('paneer-butter-masala', 30, 5, makhani + '|Paneer 110g|Cashews 12g', blender);
set('dal-makhani', 75, 8, 'Whole urad dal 60g|Kidney beans 15g|' + makhani, pressure, [
  soak(480, 'Have whole urad dal and kidney beans soaked overnight.'),
]);
set(
  'chole-bhature',
  60,
  10,
  masala + '|Chickpeas 75g|Chole masala 4g|Flour 90g|Curd 20g|Cooking oil for frying 25ml',
  pressure,
  [soak(480, 'Have chickpeas soaked and bhature dough rested before arrival.')],
  ['Kadai', 'Rolling pin'],
);
set('rajma-chawal', 48, 6, masala + '|Kidney beans 75g|Basmati rice 70g', pressure, [
  soak(480, 'Have kidney beans soaked overnight or use pre-cooked beans.'),
]);
set(
  'palak-paneer',
  32,
  4,
  'Spinach 155g|Paneer 95g|Garlic 5g|Green chilli 2g|Cream 10ml|Cumin 1g|Ghee 8g|Salt 1g',
  blender,
);
set('kadai-paneer', 28, 5, masala + '|Paneer 105g|Capsicum 50g|Coriander seeds 2g');
set('shahi-paneer', 35, 4, masala + '|Paneer 100g|Cashews 15g|Cream 20ml|Cardamom 0.5g', blender);
set(
  'aloo-paratha',
  38,
  10,
  'Wheat flour 90g|Potato 120g|Coriander 5g|Green chilli 2g|Carom seeds 1g|Ghee 10g|Salt 1g',
  hob,
  [],
  [...flat, 'Rolling pin'],
);
set(
  'garlic-naan',
  30,
  8,
  'Flour 90g|Curd 25g|Baking powder 2g|Butter 10g|Garlic 6g|Coriander 3g|Salt 1g',
  ['oven'],
  [],
  ['Baking tray'],
);
meat(
  'tandoori-chicken',
  42,
  12,
  'Chicken 200g|Curd 45g|Lemon juice 7ml|Ginger garlic paste 8g|Tandoori masala 6g|Butter 8g',
  ['oven'],
  [marinate(240, 'Have chicken ready in a spiced curd marinade.')],
  ['Roasting tray'],
);
meat(
  'chicken-tikka-masala',
  45,
  7,
  masala + '|Boneless chicken 150g|Curd 35g|Tikka masala 5g|Cream 12ml',
  hob,
  [marinate(120, 'Have chicken tikka pieces marinated before the cook arrives.')],
);
both('biryani', [42, 52], 8, biryani, 'Mixed vegetables 120g|Paneer 35g', 'Chicken 155g');
set(
  'malai-kofta',
  55,
  10,
  masala + '|Paneer 75g|Potato 75g|Cornflour 12g|Cashews 12g|Cream 15ml',
  blender,
);
set(
  'samosa',
  45,
  10,
  'Flour 55g|Potato 95g|Green peas 20g|Cumin 2g|Coriander 3g|Cooking oil 20ml|Salt 1g',
  hob,
  [],
  ['Kadai', 'Rolling pin'],
);
set(
  'pani-puri',
  25,
  5,
  'Puri shells 6pc|Potato 70g|Mint 15g|Coriander 12g|Tamarind 12g|Chaat masala 3g|Boondi 10g',
  blender,
);
set(
  'pav-bhaji',
  36,
  5,
  'Pav 2pc|Potato 110g|Tomato 65g|Cauliflower 45g|Green peas 25g|Pav bhaji masala 5g|Butter 15g|Onion 25g',
  pressure,
  [],
  ['Masher'],
);
meat(
  'rogan-josh',
  65,
  9,
  'Mutton 180g|Curd 50g|Fennel powder 3g|Dry ginger 2g|Kashmiri chilli 3g|Ghee 10g|Salt 1g',
  pressure,
);
set('dum-aloo', 34, 6, masala + '|Baby potatoes 155g|Curd 35g|Fennel seeds 1g');

// South India
set(
  'masala-dosa',
  35,
  12,
  'Fermented dosa batter 160g|Potato 90g|Onion 30g|Turmeric 1g|' + tadka,
  hob,
  [batter],
  flat,
);
set(
  'idli',
  23,
  9,
  'Fermented idli batter 150g|Cooking oil 2ml',
  hob,
  [batter],
  ['Idli stand and steamer'],
);
set(
  'vada',
  32,
  8,
  'Urad dal 70g|Pepper 1g|Ginger 4g|Green chilli 2g|Curry leaves 2g|Cooking oil 20ml|Salt 1g',
  blender,
  [soak(240, 'Have the urad dal soaked for grinding or provide vada batter.')],
  ['Kadai'],
);
set(
  'uttapam',
  25,
  10,
  'Fermented dosa batter 150g|Onion 30g|Tomato 30g|Green chilli 2g|Cooking oil 8ml',
  hob,
  [batter],
  flat,
);
set(
  'rava-dosa',
  28,
  11,
  'Semolina 40g|Rice flour 30g|Flour 15g|Onion 20g|Cumin 2g|Cooking oil 8ml|Salt 1g',
  hob,
  [],
  flat,
);
set('upma', 20, 4, 'Semolina 70g|Onion 25g|Carrot 20g|Green peas 15g|' + tadka);
set(
  'pongal',
  27,
  4,
  'Rice 55g|Moong dal 35g|Ghee 10g|Pepper 2g|Cumin 2g|Cashews 6g|Salt 1g',
  pressure,
);
set(
  'sambar-rice',
  35,
  6,
  'Rice 60g|Toor dal 40g|Mixed vegetables 90g|Sambar powder 4g|Tamarind 8g|' + tadka,
  pressure,
);
set('curd-rice', 23, 4, 'Rice 60g|Curd 120g|Milk 20ml|Ginger 3g|' + tadka);
set('lemon-rice', 25, 4, 'Rice 75g|Lemon juice 10ml|Peanuts 15g|Turmeric 1g|Chana dal 5g|' + tadka);
set(
  'bisi-bele-bath',
  42,
  6,
  'Rice 65g|Toor dal 40g|Mixed vegetables 90g|Bisi bele bath powder 6g|Tamarind 10g|Ghee 8g|' +
    tadka,
  pressure,
);
set(
  'appam',
  30,
  10,
  'Fermented appam batter 160g|Coconut milk 25ml|Cooking oil 3ml',
  hob,
  [ferment(600, 'Have fermented rice and coconut appam batter ready.')],
  ['Appam pan'],
);
set('puttu', 25, 9, 'Puttu flour 80g|Grated coconut 30g|Salt 1g', hob, [], ['Puttu steamer']);
set(
  'pesarattu',
  30,
  11,
  'Whole green gram 80g|Rice 10g|Ginger 4g|Green chilli 2g|Onion 30g|Cooking oil 6ml|Salt 1g',
  blender,
  [soak(360, 'Have green gram and rice soaked for the batter.')],
  flat,
);
both(
  'hyderabadi-biryani',
  [45, 52],
  8,
  biryani + '|Saffron 0.05g|Fried onions 15g|Rose water 2ml',
  'Mixed vegetables 120g',
  'Chicken 155g',
  hob,
  [],
  ['Heavy pot with lid'],
);
meat(
  'chettinad-chicken',
  40,
  7,
  masala + '|Chicken 165g|Grated coconut 20g|Pepper 3g|Curry leaves 2g|Fennel seeds 2g',
  blender,
);
set('malabar-parotta', 48, 14, 'Flour 105g|Sugar 3g|Cooking oil 15ml|Salt 1g', hob, [], flat);
set('rasam', 18, 3, 'Tomato 80g|Tamarind 6g|Garlic 4g|Rasam powder 4g|Coriander 4g|' + tadka);
set(
  'payasam',
  24,
  4,
  'Milk 180ml|Vermicelli 25g|Sugar 20g|Cardamom 0.5g|Ghee 5g|Cashews 6g|Raisins 6g',
);
set(
  'filter-coffee',
  12,
  3,
  'Filter coffee powder 12g|Milk 125ml|Sugar 6g',
  hob,
  [],
  ['Coffee filter'],
);

// Chinese
both(
  'hakka-noodles',
  [23, 29],
  6,
  'Noodles 90g|' + vegetables + '|' + wok,
  'French beans 25g',
  'Boneless chicken 75g',
);
set(
  'veg-manchurian',
  34,
  8,
  vegetables +
    '|' +
    wok +
    '|Flour 15g|Cornflour 18g|Red chilli sauce 8ml|Cooking oil for frying 20ml',
);
set('gobi-manchurian', 31, 7, 'Cauliflower 140g|Flour 20g|' + chilli);
meat('chilli-chicken', 33, 7, 'Boneless chicken 150g|' + chilli);
set('chilli-paneer', 27, 6, 'Paneer 110g|' + chilli);
both(
  'fried-rice',
  [24, 29],
  5,
  'Rice 80g|' + wok + '|' + vegetables,
  'Green peas 20g',
  'Egg 1pc|Chicken 55g',
);
both(
  'schezwan-fried-rice',
  [25, 30],
  5,
  'Rice 80g|Vegetarian Schezwan sauce 15g|' + wok + '|' + vegetables,
  'French beans 25g',
  'Chicken 75g',
);
both(
  'spring-rolls',
  [30, 35],
  8,
  'Egg-free spring roll wrappers 3pc|' + vegetables + '|' + wok,
  'Bean sprouts 20g',
  'Minced chicken 65g',
);
both('momo', [38, 43], 12, momoBase, momoVeg, momoChicken, hob, [], steam);
both(
  'hot-and-sour-soup',
  [19, 24],
  4,
  'Mushrooms 35g|Pepper 1g|Cornflour 6g|' + wok,
  'Vegetable stock 220ml|Tofu 40g',
  'Chicken stock 220ml|Chicken 55g',
);
both(
  'sweet-corn-soup',
  [17, 22],
  4,
  'Sweet corn 70g|Carrot 15g|Cornflour 6g|Pepper 1g|Spring onion 5g',
  'Vegetable stock 215ml',
  'Chicken stock 215ml|Chicken 55g',
);
meat(
  'kung-pao-chicken',
  30,
  6,
  'Boneless chicken 135g|Peanuts 20g|Dried chilli 3g|Capsicum 40g|Cornflour 6g|' + wok,
);
set('honey-chilli-potato', 28, 8, 'Potato 145g|Honey 12g|Sesame seeds 3g|' + chilli);
meat('dragon-chicken', 35, 8, 'Boneless chicken 145g|Cashews 15g|Dried chilli 3g|' + chilli);
set(
  'crispy-corn',
  18,
  5,
  'Sweet corn 110g|Cornflour 16g|Lemon juice 4ml|Chilli powder 1g|Cooking oil 15ml|Salt 1g',
);

// Korean. Plant-based stocks and sauces for all vegetarian preparations.
both(
  'kimchi-fried-rice',
  [26, 30],
  5,
  'Rice 80g|' + korean,
  'Tofu 50g|' + vegKimchi,
  'Egg 1pc|Chicken 55g|Kimchi 60g',
);
both(
  'bibimbap',
  [35, 39],
  8,
  'Rice 80g|Spinach 35g|Carrot 35g|Mushrooms 35g|Vegetarian gochujang 15g|' + korean,
  'Tofu 65g',
  'Chicken 75g|Egg 1pc',
);
both(
  'tteokbokki',
  [23, 27],
  5,
  'Rice cakes 140g|Vegetarian gochujang 20g|Cabbage 40g|' + korean,
  'Vegetable stock 125ml|Tofu 35g',
  'Anchovy stock 125ml|Fish cake 50g',
);
meat(
  'korean-fried-chicken',
  36,
  9,
  'Chicken 170g|Potato starch 25g|Gochujang 15g|Honey 12g|Cooking oil 25ml|' + korean,
);
both(
  'ramyeon',
  [16, 20],
  4,
  'Ramyeon noodles 95g|Mushrooms 35g|Gochugaru 2g|' + korean,
  'Vegetable stock 315ml|Tofu 50g',
  'Chicken stock 315ml|Egg 1pc',
);
both(
  'kimbap',
  [35, 40],
  9,
  'Short grain rice 75g|Gim sheet 1pc|Carrot 30g|Cucumber 30g|Pickled radish 20g|' + korean,
  'Tofu 50g',
  'Egg 1pc|Tuna 45g',
  hob,
  [],
  ['Rolling mat'],
);
both(
  'japchae',
  [28, 33],
  7,
  'Sweet potato noodles 75g|Carrot 25g|Spinach 30g|Mushrooms 30g|' + korean,
  'Tofu 50g',
  'Chicken 75g',
);
both(
  'korean-corn-dog',
  [27, 30],
  7,
  'Flour 45g|Milk 35ml|Egg-free breadcrumbs 20g|Sugar 5g|Cooking oil 20ml|Baking powder 2g',
  'Vegetarian mozzarella 65g',
  'Chicken sausage 1pc|Mozzarella 25g',
  hob,
  [],
  ['Skewers'],
);
set(
  'korean-corn-cheese',
  15,
  5,
  'Sweet corn 100g|Vegetarian mozzarella 35g|Eggless mayonnaise 12g|Butter 5g|Spring onion 5g',
);
both(
  'mandu',
  [38, 43],
  11,
  'Dumpling wrappers 6pc|Chives 12g|Cabbage 40g|' + korean,
  'Tofu 60g|Mushrooms 30g',
  'Minced chicken 85g',
  hob,
  [],
  steam,
);
both(
  'kimchi-jeon',
  [22, 27],
  7,
  'Flour 40g|Rice flour 12g|Cooking oil 10ml|Spring onion 8g',
  vegKimchi,
  'Kimchi 60g|Prawns 55g',
);
set(
  'bingsu',
  12,
  4,
  'Ice 150g|Milk 50ml|Condensed milk 25ml|Mango 65g|Sweet red beans 25g',
  ['mixer'],
  [],
  ['Ice-capable blender'],
);

// Nepalese
both(
  'jhol-momo',
  [48, 53],
  11,
  momoBase + '|Tomato 70g|Sesame seeds 9g|Coriander 5g|Chilli 2g',
  momoVeg,
  momoChicken,
  blender,
  [],
  steam,
);
both(
  'thukpa',
  [25, 30],
  5,
  'Noodles 80g|Cabbage 30g|Carrot 25g|Spring onion 10g|Ginger 4g|Garlic 4g|Cooking oil 6ml',
  'Vegetable stock 260ml|Mushrooms 40g',
  'Chicken stock 260ml|Chicken 80g',
);
both(
  'chowmein',
  [24, 29],
  6,
  'Noodles 90g|' + vegetables + '|' + wok,
  'Mushrooms 30g',
  'Chicken 80g',
);
set(
  'sel-roti',
  34,
  9,
  'Rice 75g|Sugar 18g|Ghee 10g|Cardamom 0.5g|Cooking oil 18ml',
  blender,
  [soak(360, 'Have rice soaked before grinding the batter.')],
  ['Kadai'],
);
set(
  'dal-bhat-tarkari',
  48,
  7,
  'Rice 70g|Masoor dal 45g|Mixed vegetables 110g|Cumin 2g|Garlic 4g|Turmeric 1g|Ghee 7g|Salt 1g',
  pressure,
);
both(
  'chatamari',
  [25, 32],
  8,
  'Rice flour 75g|Onion 25g|Tomato 25g|Coriander 4g|Cooking oil 7ml|Salt 1g',
  'Mushrooms 55g|Capsicum 25g',
  'Minced chicken 70g|Egg 1pc',
  hob,
  [],
  flat,
);
meat(
  'sekuwa',
  35,
  10,
  'Boneless chicken 160g|Mustard oil 8ml|Ginger garlic paste 7g|Cumin 2g|Timur 1g|Lemon juice 6ml|Salt 1g',
  ['oven'],
  [marinate(120, 'Have chicken pieces marinated in spices and mustard oil.')],
  ['Skewers'],
);
meat(
  'choila',
  30,
  7,
  'Boneless chicken 145g|Mustard oil 10ml|Garlic 6g|Ginger 4g|Fenugreek 1g|Green chilli 3g|Salt 1g',
);
set(
  'gundruk-soup',
  22,
  4,
  'Ready-fermented gundruk 20g|Tomato 55g|Onion 25g|Garlic 4g|Turmeric 1g|Mustard oil 6ml|Salt 1g',
);
set('yomari', 42, 10, 'Rice flour 80g|Chaku 32g|Sesame seeds 12g|Ghee 5g', hob, [], steam);
set(
  'laphing',
  16,
  5,
  'Ready-made mung starch sheets 130g|Cucumber 35g|Chilli oil 10ml|Soy sauce 8ml|Vinegar 5ml|Garlic 3g',
  [],
);
set(
  'aloo-sadeko',
  22,
  4,
  'Potato 145g|Sesame seeds 12g|Mustard oil 8ml|Lemon juice 7ml|Coriander 5g|Green chilli 2g|Salt 1g',
);

// Common accompaniments
set('steamed-rice', 18, 3, 'Rice 70g|Water 140ml');
set('jeera-rice', 22, 3, 'Basmati rice 70g|Cumin 2g|Ghee 5g|Salt 1g');
set('roti', 20, 9, 'Wheat flour 65g|Water 42ml', hob, [], [...flat, 'Rolling pin']);
set(
  'plain-paratha',
  25,
  10,
  'Wheat flour 85g|Ghee 8g|Salt 1g|Water 50ml',
  hob,
  [],
  [...flat, 'Rolling pin'],
);
set('salad', 7, 3, 'Cucumber 55g|Tomato 35g|Onion 20g|Lemon juice 4ml', []);
set('raita', 6, 2, 'Curd 90g|Cucumber 35g|Roasted cumin 1g|Salt 0.5g', []);
set('chutney', 8, 2, 'Coriander 15g|Mint 6g|Green chilli 1g|Lemon juice 4ml|Salt 0.5g', ['mixer']);
set('papad', 4, 3, 'Papad 1pc');

export function recipe(key, diet) {
  const value = recipes.get(key + '.' + diet);
  if (!value) throw new Error('Missing variant ' + key + ' ' + diet);
  return value;
}
