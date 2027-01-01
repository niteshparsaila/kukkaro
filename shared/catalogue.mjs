// Draft identities for the screen prototype. Recipes and combinations are a later phase.
// A trailing + denotes separate veg/non-veg variants, * denotes non-veg only.
export const cuisines = ['North Indian', 'South Indian', 'Chinese', 'Korean', 'Nepalese'];
export const occasions = [
  'Weekend Vibes',
  'Day-to-Day Food',
  'Special Occasion',
  'Birthday',
  'New Year',
  "Bachelor's Party",
];
export const equipment = ['burner', 'oven', 'pressure cooker', 'mixer'];
export const services = [
  'Washing',
  'Chopping',
  'Marinating',
  'Cooking',
  'Serving setup',
  'Basic kitchen cleanup',
];
const names = {
  'North Indian':
    'Butter Chicken*|Paneer Butter Masala|Dal Makhani|Chole Bhature|Rajma Chawal|Palak Paneer|Kadai Paneer|Shahi Paneer|Aloo Paratha|Garlic Naan|Tandoori Chicken*|Chicken Tikka Masala*|Biryani+|Malai Kofta|Samosa|Pani Puri|Pav Bhaji|Rogan Josh*|Dum Aloo',
  'South Indian':
    'Masala Dosa|Idli|Vada|Uttapam|Rava Dosa|Upma|Pongal|Sambar Rice|Curd Rice|Lemon Rice|Bisi Bele Bath|Appam|Puttu|Pesarattu|Hyderabadi Biryani+|Chettinad Chicken*|Malabar Parotta|Rasam|Payasam|Filter Coffee',
  Chinese:
    'Hakka Noodles+|Veg Manchurian|Gobi Manchurian|Chilli Chicken*|Chilli Paneer|Fried Rice+|Schezwan Fried Rice+|Spring Rolls+|Momos+|Hot and Sour Soup+|Sweet Corn Soup+|Kung Pao Chicken*|Honey Chilli Potato|Dragon Chicken*|Crispy Corn',
  Korean:
    'Kimchi Fried Rice+|Bibimbap+|Tteokbokki+|Korean Fried Chicken*|Ramyeon+|Kimbap+|Japchae+|Korean Corn Dog+|Korean Corn Cheese|Mandu+|Kimchi Jeon+|Bingsu',
  Nepalese:
    'Momo+|Jhol Momo+|Thukpa+|Chowmein+|Sel Roti|Dal Bhat Tarkari|Aloo Dum|Chatamari+|Sekuwa*|Choila*|Gundruk Soup|Yomari|Laphing|Aloo Sadeko',
  Common: 'Steamed Rice|Jeera Rice|Roti|Plain Paratha|Salad|Raita|Chutney|Papad',
};
const canonical = { Momos: 'Momo', 'Aloo Dum': 'Dum Aloo' };
const types = {
  rice: [
    'Steamed Rice',
    'Jeera Rice',
    'Fried Rice',
    'Kimchi Fried Rice',
    'Schezwan Fried Rice',
    'Sambar Rice',
    'Curd Rice',
    'Lemon Rice',
    'Bisi Bele Bath',
  ],
  bread: ['Roti', 'Plain Paratha', 'Aloo Paratha', 'Garlic Naan', 'Malabar Parotta'],
  salad: ['Salad'],
  raita: ['Raita'],
  chutney: ['Chutney'],
  papad: ['Papad'],
};
const prep = {
  'Masala Dosa': 'ferment',
  Idli: 'ferment',
  Appam: 'ferment',
  Uttapam: 'ferment',
  'Rajma Chawal': 'soak',
  'Chole Bhature': 'soak',
  'Dal Makhani': 'soak',
  'Tandoori Chicken': 'long-marination',
};
const dishes = new Map();
for (const [region, items] of Object.entries(names)) {
  for (const raw of items.split('|')) {
    const alias = raw.replace(/[+*]$/, '');
    const name = canonical[alias] || alias;
    const key = name.toLowerCase().replaceAll(' ', '-');
    if (!dishes.has(key))
      dishes.set(key, {
        key,
        name,
        aliases: [],
        cuisines: [],
        common: region === 'Common',
        status: 'draft',
        group: Object.keys(types).find((g) => types[g].includes(name)) || 'regular',
        variants: (raw.endsWith('+')
          ? ['veg', 'nonveg']
          : [raw.endsWith('*') ? 'nonveg' : 'veg']
        ).map((diet) => ({
          diet,
          minutes: null,
          ingredients: [],
          equipment: [],
          prep: prep[name] ? [{ kind: prep[name] }] : [],
          fishFreeKimchi: diet === 'veg' && name.includes('Kimchi'),
        })),
      });
    const dish = dishes.get(key);
    if (alias !== name) dish.aliases.push(alias);
    dish.cuisines.push(...(dish.common ? cuisines : [region]));
  }
}
export const catalogue = [...dishes.values()];
