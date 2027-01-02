import mongoose from 'mongoose';
import { importCatalogue } from './catalogue.mjs';

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('Set MONGODB_URI to the development database for the menu import.');
try {
  await mongoose.connect(uri, {
    autoCreate: false,
    autoIndex: false,
    serverSelectionTimeoutMS: 5000,
  });
  const { inserted, matched, consistent } = await importCatalogue();
  console.log('Recipes inserted', inserted, 'Existing records preserved', matched);
  if (!consistent) {
    console.error(
      'The stored menu differs from the release. Check existing recipes before restarting. No existing documents were replaced.',
    );
    process.exitCode = 1;
  }
} finally {
  await mongoose.disconnect();
}
