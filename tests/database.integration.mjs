import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { Dish } from '../server/models.mjs';
import { catalogue } from '../shared/catalogue.mjs';
import { readCatalogue, importCatalogue } from '../server/catalogue.mjs';
import { quote, indexCatalogue } from '../shared/planner.mjs';

test('MongoDB menu import, quote, repeat import and edited-document protection', async () => {
  const uri = process.env.KUKKARO_TEST_URI;
  assert.ok(uri, 'Use KUKKARO_TEST_URI with an empty disposable test database.');
  try {
    await mongoose.connect(uri, {
      autoCreate: false,
      autoIndex: false,
      serverSelectionTimeoutMS: 5000,
    });
    assert.ok(
      mongoose.connection.name.endsWith('_test'),
      'Choose an isolated database ending in _test',
    );
    assert.equal(
      await Dish.countDocuments(),
      0,
      'Integration test requires an empty dishes collection',
    );
    assert.equal(await readCatalogue(), null);
    assert.deepEqual(await importCatalogue(), { inserted: 90, matched: 0, consistent: true });
    const records = await readCatalogue();
    assert.deepEqual(records, catalogue);
    const index = indexCatalogue(records);
    assert.equal(index.size, 112);
    const q = quote(
      {
        occasion: 'Birthday',
        cuisines: ['North Indian'],
        diet: 'Veg',
        ids: ['paneer-butter-masala.veg'],
        people: 3,
        hours: 1,
      },
      Date.now(),
      index,
    );
    assert.equal(q.price.totalINR, 299);
    const prior = await Dish.find().sort({ key: 1 }).lean();
    assert.deepEqual(await importCatalogue(), { inserted: 0, matched: 90, consistent: true });
    assert.deepEqual(await Dish.find().sort({ key: 1 }).lean(), prior);
    // Make sure a local change is detected and not silently overwritten.
    await Dish.updateOne({ key: 'idli' }, { $set: { 'variants.0.minutes': 99 } });
    assert.deepEqual(await importCatalogue(), { inserted: 0, matched: 90, consistent: false });
    assert.equal((await Dish.findOne({ key: 'idli' })).variants[0].minutes, 99);
    assert.equal(await readCatalogue(), null);
  } finally {
    await mongoose.disconnect();
  }
});
