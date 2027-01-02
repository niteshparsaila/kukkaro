import test from 'node:test';
import assert from 'node:assert/strict';
import { policy } from '../shared/policy.mjs';
import {
  byId,
  quote,
  quoteInput,
  visitLimits,
  missingEquipment,
  InputError,
} from '../shared/planner.mjs';
import { delightPlan, heatSources } from '../shared/delight.mjs';
import { Booking } from '../server/models.mjs';

const { mains, sides } = policy.delight;
const base = {
  cuisines: ['North Indian'],
  occasion: 'Day-to-Day Food',
  pack: 'delight',
  diet: 'Veg',
  people: 5,
  hours: 1,
  ids: [mains.Veg[0], ...sides],
  kitchen: { gasBurners: 2, inductionZones: 0, cooker: true, mixer: true, oven: false },
  slot: { when: 'Now', prepared: [] },
};
const kitchen = (gasBurners, inductionZones) => ({ ...base.kitchen, gasBurners, inductionZones });
test('all four main choices per diet fit the 299 INR pack with the three fixed sides', () => {
  assert.deepEqual(
    mains.Veg.map((id) => byId(id).name),
    ['Paneer Butter Masala', 'Kadai Paneer', 'Palak Paneer', 'Shahi Paneer'],
  );
  assert.deepEqual(
    mains['Non-veg'].map((id) => byId(id).name),
    ['Chicken Sukha', 'Mutton Sukha', 'Mutton Curry', 'Chicken Curry'],
  );
  assert.deepEqual(
    sides.map((id) => byId(id).name),
    ['Steamed Rice', 'Roti', 'Salad'],
  );
  for (const [diet, choices] of Object.entries(mains))
    for (const main of choices)
      for (let people = 1; people <= 5; people++)
        for (const zones of [
          [2, 0],
          [3, 0],
          [0, 2],
          [1, 1],
          [2, 1],
        ]) {
          const data = { ...base, people, diet, ids: [...sides, main], kitchen: kitchen(...zones) };
          const q = quote({ ...data, totalINR: 1, minutes: 5, plan: { minutes: 3 } });
          assert.ok(q.ok);
          assert.equal(q.price.totalINR, 299);
          assert.equal(q.minimum.hours, 1);
          assert.equal(q.counted, 2);
          assert.ok(q.sequential > 60 && q.minutes <= 60 && q.minutes > 45);
          assert.equal(q.plan.main, byId(main).name);
          assert.equal(q.minutes, q.plan.minutes);
          assert.equal(q.warnings.length, 0);
          const custom = quote({ ...data, pack: undefined });
          assert.equal(custom.ok, false);
          assert.equal(custom.minutes, q.sequential);
          assert.equal(custom.minimum.hours, 2);
        }
});
test('no zone is shared by two dishes and time is reserved for serving and cleanup', () => {
  for (const [diet, choices] of Object.entries(mains))
    for (const main of choices) {
      const plan = delightPlan([main, ...sides].map(byId), diet);
      const [curry, rice, dough, salad, roti, cleanup] = plan.tasks;
      assert.equal(curry.start, 0);
      assert.ok(rice.start < curry.end);
      assert.equal(rice.zone, roti.zone);
      assert.ok(rice.end <= roti.start);
      assert.ok(dough.start >= rice.start && dough.end <= salad.start && salad.end <= rice.end);
      assert.ok(cleanup.start >= Math.max(curry.end, roti.end));
      assert.equal(cleanup.end, plan.minutes);
      assert.equal(cleanup.end - cleanup.start, 5);
      assert.equal(roti.end - roti.start + dough.end - dough.start, byId('roti.veg').minutes);
    }
});
test('pack cannot be spoofed with two mains, missing sides, mixed diets, extra items, too many guests or another duration', () => {
  const [a, b] = mains.Veg;
  for (const extra of [
    { ids: [a, b, ...sides] },
    { ids: [a, b, ...sides.slice(1)] },
    { ids: sides },
    { ids: [a, ...sides.slice(0, 2)] },
    { ids: [a, ...sides, 'raita.veg'] },
    { diet: 'Non-veg' },
    { people: 6 },
    { hours: 2 },
    { hours: 4 },
    { ids: ['malai-kofta.veg', ...sides] },
  ]) {
    const q = quote({ ...base, ...extra });
    assert.equal(q.ok, false);
    assert.equal(q.price, null);
    assert.ok(q.errors.length);
  }
  assert.throws(() => quote({ ...base, pack: 'other' }), InputError);
  assert.throws(() => quote({ ...base, ids: ['chicken-curry.nonveg', ...sides] }), InputError);
  assert.throws(() => quote({ ...base, ids: [a, a, ...sides] }), InputError);
});
test('a single hob requires a longer regular visit, and no hob gets an actionable error', () => {
  for (const combo of [
    [1, 0],
    [0, 1],
  ]) {
    const q = quote({ ...base, kitchen: kitchen(...combo) });
    assert.equal(q.ok, false);
    assert.equal(q.minimum.hours, 2);
    assert.equal(q.price, null);
    assert.match(q.errors.join(' '), /2 cooking zones/);
    const regular = quote({ ...base, pack: undefined, hours: 2, kitchen: kitchen(...combo) });
    assert.equal(regular.price.totalINR, 499);
    assert.equal(regular.warnings.length, 0);
  }
  const none = quote({ ...base, kitchen: kitchen(0, 0) });
  assert.equal(none.ok, false);
  assert.match(none.errors[0], /induction/);
  assert.equal(missingEquipment([byId('roti.veg')], kitchen(0, 1)).length, 0);
  assert.equal(missingEquipment([byId('roti.veg')], kitchen(0, 0))[0].name, 'burner');
});
test('pressure cooker is necessary for the accelerated mutton mains only', () => {
  for (const main of mains['Non-veg']) {
    const data = {
      ...base,
      diet: 'Non-veg',
      ids: [main, ...sides],
      kitchen: { ...base.kitchen, cooker: false },
    };
    const q = quote(data);
    if (main.startsWith('mutton')) {
      assert.equal(q.ok, false);
      assert.match(q.errors.join(' '), /pressure cooker/);
      assert.equal(q.price, null);
      assert.equal(q.plan, null);
      assert.equal(quote({ ...data, kitchen: base.kitchen }).ok, true);
    } else assert.ok(q.ok);
  }
});
test('new kitchen fields round-trip through the UI, API and booking schema, with legacy gas compatibility', () => {
  const d = { ...base, ...base.kitchen, ...base.slot, items: base.ids.map(byId), tier: 0 };
  const request = quoteInput(d);
  assert.deepEqual(request.kitchen, base.kitchen);
  assert.equal(request.pack, 'delight');
  assert.equal(quote(request).minutes, visitLimits(d).minutes);
  assert.equal(quote(quoteInput(d, false)).scope, 'menu');
  const booking = new Booking({
    pack: base.pack,
    kitchen: { gasBurners: 0, inductionZones: 2, pressureCooker: true, mixer: false, oven: false },
  });
  assert.equal(booking.kitchen.inductionZones, 2);
  assert.equal(booking.kitchen.gasBurners, 0);
  assert.equal(booking.pack, 'delight');
  assert.equal(heatSources({ burners: 3 }).total, 3);
  for (const bad of [
    { inductionZones: -1 },
    { gasBurners: 1.5 },
    { inductionZones: '2' },
    { gasBurners: null },
    { burners: 2 },
    { inductionZones: { toString: 'x' } },
  ]) {
    assert.throws(() => quote({ ...base, kitchen: { ...base.kitchen, ...bad } }), InputError);
  }
});
