import { policy } from './policy.mjs';
import { occasions } from './catalogue.mjs';
import { byId, limits } from './planner.mjs';

// Six lead pairings per cuisine and preference, in occasion order. Each line has
// a core menu, then optional accompaniments. A + requests a non-veg variant.
const pairings = {
  'North Indian': [
    [
      ['Paratha brunch', 'aloo-paratha raita', 'chutney dum-aloo'],
      ['Lunch at home', 'rajma-chawal salad', 'papad aloo-paratha'],
      ['Paneer feast', 'paneer-butter-masala roti', 'raita jeera-rice dal-makhani'],
      ['Chaat party', 'pav-bhaji salad', 'pani-puri samosa'],
      ['Biryani table', 'biryani raita', 'papad malai-kofta garlic-naan'],
      ['Dhaba favourites', 'kadai-paneer plain-paratha', 'salad samosa jeera-rice'],
    ],
    [
      ['Sunday curry', 'butter-chicken+ steamed-rice', 'garlic-naan salad dal-makhani'],
      ['Tikka lunch', 'chicken-tikka-masala+ salad', 'roti raita jeera-rice'],
      ['Biryani feast', 'biryani+ raita', 'tandoori-chicken+ chutney shahi-paneer'],
      ['Butter chicken night', 'butter-chicken+ roti', 'pani-puri jeera-rice salad'],
      ['Tandoori platter', 'tandoori-chicken+ chutney', 'salad biryani+ raita'],
      ['Tikka & crunch', 'tandoori-chicken+ salad papad', 'plain-paratha kadai-paneer chutney'],
    ],
  ],
  'South Indian': [
    [
      ['Dosa brunch', 'masala-dosa chutney', 'filter-coffee vada'],
      ['Everyday tiffin', 'idli chutney', 'upma filter-coffee'],
      ['Hyderabadi spread', 'hyderabadi-biryani raita', 'payasam vada'],
      ['Sweet finish', 'uttapam payasam', 'chutney filter-coffee'],
      ['Festive breakfast', 'pongal vada', 'chutney payasam'],
      ['Crispy classics', 'rava-dosa chutney', 'filter-coffee idli'],
    ],
    [
      ['Chettinad lunch', 'chettinad-chicken+ steamed-rice', 'rasam payasam'],
      ['Chicken & roti', 'chettinad-chicken+ roti', 'salad filter-coffee'],
      ['Hyderabadi feast', 'hyderabadi-biryani+ raita', 'payasam vada'],
      ['Curry party', 'chettinad-chicken+ salad', 'malabar-parotta payasam'],
      ['Biryani night', 'hyderabadi-biryani+ papad', 'rasam payasam'],
      ['Late supper', 'hyderabadi-biryani+ salad', 'chettinad-chicken+ raita'],
    ],
  ],
  Chinese: [
    [
      ['Wok favourites', 'hakka-noodles veg-manchurian', 'crispy-corn spring-rolls'],
      ['Rice bowl', 'chilli-paneer fried-rice', 'sweet-corn-soup'],
      ['Schezwan spread', 'gobi-manchurian schezwan-fried-rice', 'hot-and-sour-soup momo'],
      ['Rolls & noodles', 'spring-rolls hakka-noodles', 'honey-chilli-potato'],
      ['Dumpling table', 'momo hot-and-sour-soup', 'fried-rice chilli-paneer'],
      ['Snack night', 'crispy-corn honey-chilli-potato', 'hakka-noodles spring-rolls'],
    ],
    [
      ['Chilli chicken night', 'chilli-chicken+ hakka-noodles', 'crispy-corn spring-rolls'],
      ['Kung Pao lunch', 'kung-pao-chicken+ fried-rice', 'sweet-corn-soup'],
      ['Dragon platter', 'dragon-chicken+ schezwan-fried-rice', 'hot-and-sour-soup momo+'],
      ['Noodle party', 'hakka-noodles+ crispy-corn', 'spring-rolls+ chilli-paneer'],
      ['Dumpling feast', 'momo+ sweet-corn-soup', 'chilli-chicken+ fried-rice'],
      ['Rolls & crunch', 'spring-rolls+ crispy-corn', 'fried-rice+ honey-chilli-potato'],
    ],
  ],
  Korean: [
    [
      ['Seoul brunch', 'kimchi-fried-rice kimchi-jeon', 'bingsu mandu'],
      ['Noodle bowl', 'ramyeon korean-corn-cheese', 'kimbap'],
      ['Bibimbap table', 'bibimbap bingsu', 'japchae mandu'],
      ['Street treats', 'korean-corn-dog tteokbokki', 'bingsu'],
      ['Dumpling night', 'mandu bingsu', 'kimchi-fried-rice korean-corn-cheese'],
      ['K-drama snacks', 'tteokbokki korean-corn-cheese', 'ramyeon kimchi-jeon'],
    ],
    [
      ['Seoul weekend', 'kimchi-fried-rice+ kimchi-jeon', 'bingsu mandu+'],
      ['Ramyeon lunch', 'ramyeon+ korean-corn-cheese', 'kimbap+'],
      ['Bowl & dessert', 'bibimbap+ bingsu', 'japchae kimchi-jeon'],
      ['Chicken party', 'korean-fried-chicken+ korean-corn-cheese', 'bingsu kimbap'],
      ['Mandu feast', 'mandu+ bingsu', 'kimchi-fried-rice+ japchae'],
      ['Street bites', 'korean-corn-dog+ tteokbokki', 'ramyeon+ korean-corn-cheese'],
    ],
  ],
  Nepalese: [
    [
      ['Momo break', 'momo chutney', 'gundruk-soup chowmein'],
      ['Everyday dal bhat', 'dal-bhat-tarkari salad', 'papad aloo-sadeko'],
      ['Newari table', 'chatamari aloo-sadeko', 'yomari gundruk-soup'],
      ['Noodle party', 'chowmein laphing', 'momo chutney'],
      ['Kathmandu supper', 'thukpa chatamari', 'sel-roti chutney'],
      ['Spicy bites', 'laphing aloo-sadeko', 'chowmein momo'],
    ],
    [
      ['Momo lunch', 'momo+ chutney', 'gundruk-soup chowmein'],
      ['Thukpa bowl', 'thukpa+ aloo-sadeko', 'sel-roti'],
      ['Sekuwa feast', 'sekuwa+ steamed-rice', 'chutney yomari'],
      ['Noodle party', 'chowmein+ laphing', 'momo+ chutney'],
      ['Jhol momo table', 'jhol-momo+ salad', 'chatamari+ yomari'],
      ['Choila & bites', 'choila+ aloo-sadeko', 'laphing chowmein+'],
    ],
  ],
};

function resolve(keys) {
  return keys
    .split(' ')
    .map((key) => (key.endsWith('+') ? byId(key.slice(0, -1) + '.nonveg') : byId(key + '.veg')));
}
export function suggestions({ cuisines, occasion, diet, people, tier }) {
  if (!diet || !occasions.includes(occasion) || !limits(people, [], tier).ok) return [];
  const position = occasions.indexOf(occasion);
  const menus = [];
  // Visit cuisines in rounds. Keep the occasion's first choice, then offer
  // a contrasting menu and a third option for the same occasion.
  for (const offset of [0, 2, 5, 1, 3, 4]) {
    for (const cuisine of cuisines) {
      const [title, core, extras] =
        pairings[cuisine][Number(diet === 'Non-veg')][(position + offset) % occasions.length];
      const items = resolve(core);
      if (!limits(people, items, tier).ok) continue;
      for (const extra of resolve(extras)) {
        if (limits(people, [...items, extra], tier).ok) items.push(extra);
      }
      if (
        menus.some(
          (m) => m.items.length === items.length && m.items.every((x) => items.includes(x)),
        )
      )
        continue;
      menus.push({ title, cuisine, items, minutes: limits(people, items, tier).minutes });
      if (menus.length >= policy.menuSuggestions.max) return menus;
    }
  }
  return menus;
}
