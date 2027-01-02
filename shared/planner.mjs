import { catalogue, cuisines, occasions } from './catalogue.mjs';
import { policy, rupees } from './policy.mjs';
import {
  delightPlan,
  delightTier,
  heatSources,
  validSources,
  packRequirements,
} from './delight.mjs';

export function indexCatalogue(rows) {
  const entries = rows
    .filter((x) => x.status === 'published')
    .flatMap(({ variants, ...dish }) =>
      variants.map((v) => ({
        ...dish,
        ...v,
        id: dish.key + '.' + v.diet,
        name: dish.name + (variants.length > 1 ? (v.diet === 'veg' ? ' (veg)' : ' (non-veg)') : ''),
      })),
    );
  return new Map(entries.map((x) => [x.id, x]));
}
const lookup = indexCatalogue(catalogue);
export const variants = Array.from(lookup.values());
export const byId = (id) => lookup.get(id);
export const maxPeople = Math.max(...policy.tiers.map((t) => t.people));
export const longest = policy.tiers.at(-1);
export const dishLimit = (tier, people) =>
  people <= policy.smallParty.throughPeople
    ? Math.min(tier.dishes, policy.smallParty.dishCap)
    : tier.dishes;
export const minutesFor = (item, people) =>
  item.minutes +
  item.batchMinutes *
    Math.max(0, Math.ceil((people - policy.batch.includedPeople) / policy.batch.extraPeople));
export const fitsDiet = (dish, label) => label === 'Non-veg' || dish.diet === 'veg';
export const timeLabel = (m) =>
  m < 60 ? m + ' min' : Math.floor(m / 60) + ' hr' + (m % 60 ? ' ' + (m % 60) + ' min' : '');

export function countDishes(items) {
  const counted = new Set();
  return items.reduce((sum, x) => {
    if (policy.groupCountsOnce.includes(x.group)) {
      if (counted.has(x.group)) return sum;
      counted.add(x.group);
    }
    return sum + policy.dishWeights[x.group];
  }, 0);
}
export function limits(people, items, index, options = {}) {
  const tier = policy.tiers[index];
  const dishes = countDishes(items);
  const sequential = items.reduce((sum, x) => sum + minutesFor(x, people), 0);
  const isPack = options.pack === policy.delight.id;
  const plan = isPack ? delightPlan(items, options.diet) : null;
  const errors = [];
  if (isPack) {
    if (!plan) errors.push('Choose exactly one main for your diet, steamed rice, roti and salad.');
    if (tier.hours !== delightTier.hours)
      errors.push(
        'The Delight pack is a one-hour visit. Choose the regular menu for a longer visit.',
      );
    if (plan && options.kitchen) errors.push(...packRequirements(plan, options.kitchen));
  }
  const availableZones = options.kitchen
    ? heatSources(options.kitchen).total
    : policy.delight.zones;
  const withinPack = plan && people <= delightTier.people && tier.hours === delightTier.hours;
  const noZones = availableZones === 0;
  const needsLonger =
    isPack && (people > delightTier.people || availableZones < policy.delight.zones);
  const canOverlap = withinPack && availableZones >= policy.delight.zones;
  const minutes = canOverlap ? plan.minutes : sequential;
  const cap = dishLimit(tier, people);
  const minimum = policy.tiers.find(
    (t) => people <= t.people && dishes <= dishLimit(t, people) && minutes <= t.hours * 60,
  );
  if (people > maxPeople)
    errors.push('The largest visit serves ' + maxPeople + ' people. Reduce the group size.');
  else if (people > tier.people)
    errors.push('A ' + tier.hours + ' hr visit serves up to ' + tier.people + ' people.');
  if (dishes > cap) {
    if (dishes > dishLimit(longest, people)) {
      const prefix =
        people <= policy.smallParty.throughPeople
          ? 'For groups of ' + policy.smallParty.throughPeople + ' or fewer'
          : 'For any visit';
      errors.push(
        prefix +
          ', the maximum is ' +
          dishLimit(longest, people) +
          ' counted dishes. Remove ' +
          (dishes - dishLimit(longest, people)) +
          '.',
      );
    } else errors.push('You chose ' + dishes + ' counted dishes. This visit allows ' + cap + '.');
  }
  if (minutes > tier.hours * 60 && (!isPack || !errors.length)) {
    errors.push(
      'Cooking needs about ' +
        minutes +
        ' min. ' +
        (minutes > longest.hours * 60
          ? 'Remove items to fit the longest visit (' + longest.hours * 60 + ' min).'
          : 'Your current visit has ' + tier.hours * 60 + ' min.'),
    );
  }
  const upgrade =
    minimum && minimum.hours > tier.hours && (!isPack || (needsLonger && !noZones))
      ? minimum
      : null;
  return {
    tier,
    minutes,
    sequential,
    plan: canOverlap && !errors.length ? plan : null,
    dishes,
    cap,
    minimum: minimum || null,
    upgrade,
    errors,
    ok: errors.length === 0,
  };
}
export function visitLimits(d) {
  return limits(d.people, d.items, d.tier, { pack: d.pack, diet: d.diet, kitchen: d });
}
export function missingEquipment(items, kitchen) {
  const has = {
    burner: heatSources(kitchen).total > 0,
    oven: kitchen.oven,
    'pressure cooker': kitchen.cooker,
    mixer: kitchen.mixer,
  };
  return Object.entries(has).flatMap(([name, present]) => {
    const need = items.filter((x) => x.equipment.includes(name)).map((x) => x.name);
    return !present && need.length ? [{ name, dishes: need }] : [];
  });
}
export function scheduleChecks(items, slot, now = Date.now()) {
  const errors = [],
    warnings = [];
  const prep = items.filter((x) => x.prep.length > 0);
  const remaining = prep.filter((x) => !slot.prepared.includes(x.id));
  if (slot.when === 'Now' && remaining.length) {
    errors.push(
      'Confirm advance prep for ' + remaining.map((x) => x.name).join(', ') + ', or choose Later.',
    );
  }
  if (slot.when === 'Later') {
    const stamp = slot.date + 'T' + slot.time;
    const instant = Date.parse(stamp + ':00' + policy.zoneOffset);
    const valid =
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(stamp) &&
      Number.isFinite(instant) &&
      new Date(stamp + 'Z').toISOString().slice(0, 16) === stamp;
    if (!valid || instant <= now) errors.push('Select a future date and time in India.');
    else
      for (const item of remaining) {
        const lead = item.prep.reduce((sum, p) => sum + p.minutes, 0);
        if (instant - now < lead * 60000)
          warnings.push(
            item.name +
              ' needs about ' +
              timeLabel(lead) +
              ' of advance prep. Have it ready or pick a later time.',
          );
      }
  }
  return { errors, warnings };
}

// The same price and menu checks run both on screen and at the Express boundary.
// The request never needs phone, address, payment details, names or allergy notes.
export function quoteInput(d, withDetails = true) {
  const data = {
    cuisines: d.cuisines,
    occasion: d.occasion,
    diet: d.diet,
    people: d.people,
    hours: policy.tiers[d.tier].hours,
    ids: d.items.map((i) => i.id),
  };
  if (d.pack) data.pack = d.pack;
  if (withDetails) {
    const { when, date, time, prepared, oven, cooker, mixer } = d;
    const { gas, induction } = heatSources(d);
    data.slot = { when, date, time, prepared };
    data.kitchen = { gasBurners: gas, inductionZones: induction, oven, cooker, mixer };
  }
  return data;
}
export class InputError extends Error {}
function requireInput(condition, msg) {
  if (!condition) throw new InputError(msg);
}
function list(value, allowed) {
  return (
    Array.isArray(value) &&
    value.length <= allowed.length &&
    new Set(value).size === value.length &&
    value.every((x) => allowed.includes(x))
  );
}
export function quote(input, now = Date.now(), index = lookup) {
  requireInput(input && typeof input === 'object', 'Enter a menu.');
  const { cuisines: regions, people, occasion, hours, diet, ids, slot, kitchen, pack } = input;
  requireInput(pack === undefined || pack === policy.delight.id, 'Choose an available pack.');
  const tierIndex = policy.tiers.findIndex((t) => t.hours === hours);
  requireInput(tierIndex !== -1, 'Select a listed duration.');
  requireInput(list(regions, cuisines) && regions.length, 'Choose one or more available cuisines.');
  requireInput(occasions.includes(occasion), 'Choose a listed occasion.');
  requireInput(['Veg', 'Non-veg'].includes(diet), 'Choose Veg or Non-veg.');
  requireInput(
    Number.isSafeInteger(people) && people >= policy.minPeople && people <= maxPeople,
    'Select between ' + policy.minPeople + ' and ' + maxPeople + ' people.',
  );
  requireInput(
    Array.isArray(ids) &&
      ids.length &&
      ids.length <= index.size &&
      new Set(ids).size === ids.length,
    'Select distinct dishes from the menu.',
  );
  const items = ids.map((id) => index.get(id));
  for (const v of items) {
    requireInput(
      v && v.cuisines.some((c) => regions.includes(c)),
      'Choose only dishes offered for your cuisines.',
    );
    requireInput(fitsDiet(v, diet), 'Remove non-vegetarian dishes for a veg menu.');
  }
  const result = limits(people, items, tierIndex, { pack, diet, kitchen });
  const errors = [...result.errors],
    warnings = [];
  if (slot !== undefined || kitchen !== undefined) {
    requireInput(
      slot &&
        ['Now', 'Later'].includes(slot.when) &&
        list(slot.prepared, ids) &&
        (slot.when === 'Now' || (typeof slot.date === 'string' && typeof slot.time === 'string')),
      'Check the slot and preparation selections.',
    );
    requireInput(
      kitchen &&
        validSources(kitchen) &&
        ['oven', 'cooker', 'mixer'].every((k) => typeof kitchen[k] === 'boolean'),
      'Check your kitchen details.',
    );
    const check = scheduleChecks(items, slot, now);
    errors.push(...check.errors);
    warnings.push(...check.warnings);
    for (const entry of missingEquipment(items, kitchen))
      warnings.push(
        'Missing ' +
          (entry.name === 'burner' ? 'gas or induction zone' : entry.name) +
          ' for ' +
          entry.dishes.join(', ') +
          '.',
      );
  }
  if (result.upgrade)
    errors.push(
      (pack ? 'Switch to a regular visit of at least ' : 'Choose at least ') +
        result.upgrade.hours +
        ' hr for ' +
        rupees(result.upgrade.rupees) +
        '.',
    );
  return {
    ok: !errors.length,
    scope: slot ? 'visit' : 'menu',
    errors,
    warnings,
    people,
    ids,
    hours,
    ...(pack ? { pack, plan: result.plan, sequential: result.sequential } : {}),
    counted: result.dishes,
    dishLimit: result.cap,
    minutes: result.minutes,
    minimum: result.minimum,
    price: errors.length
      ? null
      : {
          policyVersion: policy.version,
          currency: policy.currency,
          hours,
          baseINR: result.tier.rupees,
          extraINR: 0,
          totalINR: result.tier.rupees,
        },
  };
}
