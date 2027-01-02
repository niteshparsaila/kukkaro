import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { catalogue, cuisines, occasions } from '../shared/catalogue.mjs';
import { policy } from '../shared/policy.mjs';
import { Dish, User, Chef, ScheduleHold, Challenge, Rating, Offer } from '../server/models.mjs';

test('initial rate cards and service constraints match the brief', () => {
  assert.deepEqual(
    policy.tiers.map((t) => [t.hours, t.rupees, t.people, t.dishes]),
    [
      [1, 299, 5, 4],
      [2, 499, 8, 6],
      [3, 699, 11, 8],
      [4, 899, 14, 10],
    ],
  );
  assert.deepEqual(policy.smallParty, { throughPeople: 6, dishCap: 6 });
  assert.deepEqual(policy.dishWeights, {
    regular: 1,
    bread: 1,
    rice: 0,
    salad: 0,
    raita: 0,
    chutney: 0,
    papad: 0,
  });
  assert.deepEqual(policy.extraTime, { minutes: 30, rupees: 100, customerApproval: true });
  assert.equal(policy.offerSeconds, 60);
  assert.equal(policy.ingredientsIncluded, false);
});
test('all catalogue records validate against the same MongoDB schema without a server', async () => {
  assert.equal(occasions.length, 6);
  assert.equal(catalogue.length, 90);
  assert.equal(new Set(catalogue.map((x) => x.key)).size, catalogue.length);
  for (const row of catalogue) await new Dish(row).validate();
  assert.deepEqual(
    cuisines.map((c) => catalogue.filter((x) => x.cuisines.includes(c) && !x.common).length),
    [23, 20, 15, 12, 14],
  );
  assert.equal(catalogue.filter((x) => x.common && x.cuisines.length === 5).length, 8);
});
test('alternate names resolve to a single dish across cuisines', () => {
  const find = (name) => catalogue.filter((x) => x.name === name || x.aliases.includes(name));
  for (const [first, second, regions] of [
    ['Momo', 'Momos', ['Chinese', 'Nepalese']],
    ['Dum Aloo', 'Aloo Dum', ['North Indian', 'Nepalese']],
  ]) {
    assert.equal(find(first).length, 1);
    assert.deepEqual(find(first), find(second));
    assert.deepEqual(find(first)[0].cuisines, regions);
  }
});
test('draft recipe cannot be published with missing metadata', async () => {
  const dish = new Dish(catalogue.find((x) => x.key === 'idli'));
  dish.status = 'published';
  dish.variants[0].ingredients = [];
  await assert.rejects(dish.validate(), /complete recipes/);
});
test('vegetarian kimchi requires the fish-free flag', async () => {
  const dish = new Dish(catalogue.find((x) => x.key === 'kimchi-fried-rice'));
  dish.variants.find((v) => v.diet === 'veg').fishFreeKimchi = false;
  await assert.rejects(dish.validate(), /fish-free/);
});
test('verification defaults, time windows and role boundaries', async () => {
  const user = new User({ phone: '+919000000000', roles: ['admin', 'wrong'] });
  await assert.rejects(user.validate());
  const chef = new Chef({
    user: user._id,
    cuisines: [cuisines[0]],
    ratingCount: 0,
    ratingSum: 0,
    available: [{ start: new Date(10000), end: new Date(1000) }],
  });
  assert.equal(chef.active, false);
  await assert.rejects(chef.validate(), /available/);
});
test('overlap index, challenge TTL, pending offers and one review per author are declared', async () => {
  const keys = (model, key) =>
    model.schema.indexes().find(([k]) => JSON.stringify(k) === JSON.stringify(key))?.[1];
  assert.ok(keys(ScheduleHold, { chef: 1, minutes: 1 }).unique);
  assert.ok(keys(Rating, { booking: 1, author: 1 }).unique);
  assert.equal(keys(Offer, { booking: 1 }).partialFilterExpression.status, 'pending');
  assert.equal(keys(Challenge, { expiresAt: 1 }).expireAfterSeconds, 0);
  const id = new mongoose.Types.ObjectId();
  const bad = new ScheduleHold({ booking: id, chef: id, minutes: [new Date(321)] });
  await assert.rejects(bad.validate(), /minutes/);
});
