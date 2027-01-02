import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogue, cuisines, occasions } from '../shared/catalogue.mjs';
import { policy } from '../shared/policy.mjs';
import {
  byId,
  countDishes,
  dishLimit,
  InputError,
  limits,
  minutesFor,
  missingEquipment,
  quote,
  quoteInput,
  scheduleChecks,
  variants,
} from '../shared/planner.mjs';
import { suggestions } from '../shared/suggestions.mjs';

const menu = (...keys) => keys.map((key) => byId(key.includes('.') ? key : key + '.veg'));
const baseline = {
  cuisines: ['North Indian'],
  occasion: 'Birthday',
  people: 3,
  hours: 1,
  diet: 'Veg',
  ids: ['paneer-butter-masala.veg'],
};
const kitchen = { burners: 1, mixer: true, cooker: true, oven: false };
const immediate = { when: 'Now', prepared: [] };
const now = Date.parse('2030-03-16T04:30Z');

test('published variants include per-person ingredients, positive minutes, prep and equipment data', () => {
  assert.equal(variants.length, 112);
  assert.ok(catalogue.every((x) => x.status === 'published'));
  assert.equal(new Set(variants.map((x) => x.id)).size, variants.length);
  for (const v of variants) {
    assert.ok(Number.isInteger(v.minutes) && v.minutes > 0);
    assert.ok(Number.isInteger(v.batchMinutes) && v.batchMinutes >= 0);
    assert.ok(
      v.ingredients.length > 0 && v.ingredients.every((i) => i.name && i.quantity > 0 && i.unit),
    );
    assert.ok(
      v.prep.every((p) => p.minutes > 0 && p.instructions && policy.advancePrep.includes(p.kind)),
    );
    assert.ok(Array.isArray(v.equipment) && Array.isArray(v.utensils));
    if (v.diet === 'veg') {
      for (const i of v.ingredients.filter((i) => /kimchi/i.test(i.name))) {
        assert.ok(v.fishFreeKimchi);
        assert.match(i.name, /fish-free/i);
      }
    }
  }
});
test('minimum duration and INR quote at each headcount, with no price accepted from client', () => {
  for (const people of Array.from({ length: 14 }, (_, n) => n + 1)) {
    const minimum = people <= 5 ? 1 : people <= 8 ? 2 : people <= 11 ? 3 : 4;
    for (const hours of [1, 2, 3, 4]) {
      const result = quote({
        ...baseline,
        hours,
        people,
        totalINR: 1,
        price: { totalINR: 1 },
        minutes: 0,
      });
      assert.equal(result.minimum.hours, minimum);
      assert.equal(result.ok, hours >= minimum);
      if (!result.ok) {
        assert.equal(result.price, null);
        assert.match(result.errors[0], /serves up to/);
      } else {
        assert.equal(result.price.totalINR, [299, 499, 699, 899][hours - 1]);
        assert.equal(result.price.currency, 'INR');
        assert.equal(result.price.policyVersion, policy.version);
      }
    }
  }
});
test('validate input for menu ownership, variant, group, equipment and schedule', () => {
  for (const data of [
    { people: 0 },
    { people: 15 },
    { people: 2.5 },
    { people: '5' },
    { hours: 5 },
    { hours: 0 },
    { ids: [] },
    { cuisines: ['Other'] },
    { cuisines: ['South Indian'] },
    { cuisines: [] },
    { occasion: 'Other' },
    { diet: 'Maybe' },
    { ids: ['butter-chicken.nonveg'] },
    { ids: ['__proto__'] },
    { ids: ['momos.veg'] },
    { ids: ['invalid'] },
    { ids: [...baseline.ids, ...baseline.ids] },
    { slot: immediate },
    { kitchen },
    { kitchen: { ...kitchen, oven: 'true' }, slot: immediate },
    { slot: { when: 'Now', prepared: ['fake'] }, kitchen },
    { slot: { when: 'Other', prepared: [] }, kitchen },
  ]) {
    assert.throws(() => quote({ ...baseline, ...data }), InputError, JSON.stringify(data));
  }
});
test('tier dish limits, small groups and the seventh dish', () => {
  assert.deepEqual(
    policy.tiers.map((t) => dishLimit(t, 5)),
    [4, 6, 6, 6],
  );
  assert.deepEqual(
    policy.tiers.map((t) => dishLimit(t, 6)),
    [4, 6, 6, 6],
  );
  assert.deepEqual(
    policy.tiers.map((t) => dishLimit(t, 7)),
    [4, 6, 8, 10],
  );
  // Isolate the count rule from cooking time and exercise each exact cap.
  const items = Array.from({ length: 11 }, (_, n) => ({
    id: String(n),
    group: 'regular',
    minutes: 1,
    batchMinutes: 0,
  }));
  for (const [i, n] of [4, 6, 8, 10].entries()) {
    const people = [5, 8, 11, 14][i];
    assert.ok(limits(people, items.slice(0, n), i).ok);
    const tooMany = limits(people, items.slice(0, n + 1), i);
    assert.ok(!tooMany.ok);
    assert.equal(tooMany.upgrade?.hours, [2, 3, 4, undefined][i]);
  }
  const seven = menu('upma', 'idli', 'uttapam', 'rasam', 'payasam', 'filter-coffee', 'vada');
  assert.equal(limits(6, seven, 3).minimum, null);
  assert.match(limits(6, seven, 3).errors.join(' '), /maximum is 6/);
  assert.equal(limits(7, seven, 3).ok, true);
});
test('exempt items use time, breads count together and composite mains count', () => {
  const free = menu('steamed-rice', 'jeera-rice', 'salad', 'raita', 'chutney', 'papad');
  assert.equal(countDishes(free), 0);
  assert.equal(limits(5, free, 0).minutes, 65);
  assert.equal(limits(5, free, 0).upgrade.hours, 2);
  assert.equal(
    countDishes([
      ...free,
      ...menu('plain-paratha', 'roti', 'garlic-naan', 'aloo-paratha', 'malabar-parotta'),
    ]),
    1,
  );
  assert.equal(
    countDishes(menu('schezwan-fried-rice', 'kimchi-fried-rice', 'biryani', 'rajma-chawal')),
    2,
  );
});
test('time exactly fits, upgrades on excess and stops at the longest tier', () => {
  const items = menu('paneer-butter-masala', 'garlic-naan');
  assert.equal(limits(5, items, 0).minutes, 60);
  assert.ok(limits(5, items, 0).ok);
  const added = limits(5, [...items, ...menu('papad')], 0);
  assert.equal(added.minutes, 64);
  assert.equal(added.upgrade.hours, 2);
  assert.match(added.errors[0], /64 min/);
  const full = menu('dal-makhani', 'chole-bhature', 'malai-kofta', 'rajma-chawal', 'papad');
  assert.equal(limits(4, full, 3).minutes, 242);
  assert.equal(limits(4, full, 3).minimum, null);
  assert.match(limits(4, full, 3).errors.join(' '), /longest/);
  const [v] = items;
  assert.equal(minutesFor(v, 5), v.minutes);
  for (const [p, n] of [
    [6, 1],
    [8, 1],
    [9, 2],
    [11, 2],
    [12, 3],
    [14, 3],
  ])
    assert.equal(minutesFor(v, p), v.minutes + n * v.batchMinutes);
});
test('Now needs separate confirmation of soaking, fermentation and marination', () => {
  const all = menu(
    'masala-dosa',
    'idli',
    'appam',
    'rajma-chawal',
    'chole-bhature',
    'dal-makhani',
    'tandoori-chicken.nonveg',
  );
  for (const x of all) {
    assert.match(scheduleChecks([x], immediate, now).errors[0], /Confirm/);
    assert.equal(scheduleChecks([x], { ...immediate, prepared: [x.id] }, now).errors.length, 0);
  }
  const data = {
    ...baseline,
    cuisines: ['South Indian'],
    ids: ['idli.veg', 'masala-dosa.veg'],
    kitchen,
  };
  const partial = quote({ ...data, slot: { ...immediate, prepared: ['idli.veg'] } }, now);
  assert.equal(partial.price, null);
  assert.match(partial.errors[0], /Masala Dosa/);
  assert.doesNotMatch(partial.errors[0], /Idli/);
  assert.equal(
    quote({ ...data, slot: { ...immediate, prepared: data.ids } }, now).price.totalINR,
    299,
  );
  assert.ok(quote({ ...baseline, slot: immediate, kitchen }, now).ok);
});
test('Later uses future IST dates, rejects rollover and flags short prep lead times', () => {
  const items = menu('idli');
  const slot = { when: 'Later', prepared: [], date: '2030-03-16', time: '10:01' };
  for (const bad of [
    { time: '10:00' },
    { date: '2030-02-29' },
    { date: '2030-04-31' },
    { time: '24:00' },
    { date: '' },
    { time: 'bad' },
  ])
    assert.ok(scheduleChecks(items, { ...slot, ...bad }, now).errors.length);
  const early = scheduleChecks(items, slot, now);
  assert.equal(early.errors.length, 0);
  assert.match(early.warnings[0], /Idli/);
  assert.equal(scheduleChecks(items, { ...slot, prepared: ['idli.veg'] }, now).warnings.length, 0);
  assert.equal(scheduleChecks(items, { ...slot, date: '2030-03-17' }, now).warnings.length, 0);
});
test('missing tools list affected dishes and only warn', () => {
  const items = menu('tandoori-chicken.nonveg', 'rajma-chawal', 'paneer-butter-masala');
  const empty = { burners: 0, mixer: false, oven: false, cooker: false };
  assert.deepEqual(
    missingEquipment(items, empty).map((w) => w.name),
    ['burner', 'oven', 'pressure cooker', 'mixer'],
  );
  assert.deepEqual(missingEquipment(items, { ...kitchen, oven: true }), []);
  const result = quote({ ...baseline, kitchen: empty, slot: immediate });
  assert.ok(result.ok);
  assert.equal(result.warnings.length, 2);
  assert.match(result.warnings.join(' '), /mixer for Paneer Butter Masala/);
});
test('suggestions fit every cuisine subset, diet, occasion, legal headcount and tier', () => {
  let cases = 0;
  for (let mask = 1; mask < 2 ** cuisines.length; mask++) {
    const regions = cuisines.filter((_, i) => mask & (1 << i));
    for (const occasion of occasions)
      for (const diet of ['Veg', 'Non-veg'])
        for (const [tier, t] of policy.tiers.entries())
          for (let people = 1; people <= t.people; people++) {
            const d = { cuisines: regions, diet, occasion, people, tier };
            const menus = suggestions(d);
            assert.ok(
              menus.length >= policy.menuSuggestions.min &&
                menus.length <= policy.menuSuggestions.max,
            );
            assert.equal(
              new Set(
                menus.map((s) =>
                  s.items
                    .map((v) => v.id)
                    .sort()
                    .join(),
                ),
              ).size,
              menus.length,
            );
            for (const { items, minutes, cuisine } of menus) {
              assert.ok(regions.includes(cuisine));
              assert.ok(
                items.length >= 2 && items.every((item) => item.cuisines.includes(cuisine)),
              );
              assert.equal(
                items.some((v) => v.diet === 'nonveg'),
                diet === 'Non-veg',
              );
              const result = quote(quoteInput({ ...d, items }, false));
              assert.equal(result.ok, true);
              assert.equal(result.minutes, minutes);
            }
            cases++;
          }
  }
  assert.equal(cases, 14136);
  assert.deepEqual(suggestions({ ...baseline, tier: 0, people: 6 }), []);
});
