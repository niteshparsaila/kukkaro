import { isDeepStrictEqual } from 'node:util';
import { Dish } from './models.mjs';
import { catalogue } from '../shared/catalogue.mjs';

// The client is compiled with one recipe release. Only serve a matching
// snapshot. Never merge a partial import with the browser's release.
export async function readCatalogue() {
  const rows = await Dish.find({ key: { $in: catalogue.map((row) => row.key) } })
    .select('-_id -__v -createdAt -updatedAt')
    .lean();
  const index = new Map(rows.map((doc) => [doc.key, doc]));
  const ordered = catalogue.map((doc) => index.get(doc.key));
  if (!isDeepStrictEqual(ordered, catalogue)) return null;
  return ordered;
}

export async function importCatalogue() {
  const docs = catalogue.map((row) => new Dish(row));
  await Promise.all(docs.map((doc) => doc.validate()));
  await Dish.collection.createIndex({ key: 1 }, { unique: true });
  const now = new Date();
  // Insert missing records only. Preserve existing recipes and their timestamps.
  const result = await Dish.collection.bulkWrite(
    docs.map((doc) => ({
      updateOne: {
        filter: { key: doc.key },
        update: { $setOnInsert: { ...doc.toObject(), createdAt: now, updatedAt: now, __v: 0 } },
        upsert: true,
      },
    })),
  );
  return {
    inserted: result.upsertedCount,
    matched: result.matchedCount,
    consistent: Boolean(await readCatalogue()),
  };
}
