import express from 'express';
import mongoose from 'mongoose';
import next from 'next';
import { policy } from '../shared/policy.mjs';
import { catalogue, cuisines, occasions, services } from '../shared/catalogue.mjs';
import './models.mjs';
import { readCatalogue } from './catalogue.mjs';
import { indexCatalogue, quote, InputError } from '../shared/planner.mjs';

const dev = process.argv.includes('--dev');
const hostname = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);
mongoose.set('autoIndex', false);
if (process.env.MONGODB_URI) {
  await mongoose.connect(process.env.MONGODB_URI, {
    autoCreate: false,
    autoIndex: false,
    serverSelectionTimeoutMS: 5000,
  });
}
const snapshot = mongoose.connection.readyState === 1 ? await readCatalogue() : null;
const menu = snapshot ?? catalogue;
const menuIndex = indexCatalogue(menu);
if (process.env.MONGODB_URI && !snapshot)
  console.warn('Using bundled recipes. No matching database snapshot was found.');
const app = next({ dev, hostname, port, webpack: true });
await app.prepare();
const server = express();
server.disable('x-powered-by');
server.get('/api/health', (_req, res) =>
  res.json({
    phase: 2,
    catalogueSource: snapshot ? 'mongodb' : 'bundled',
    preview: true,
    database: mongoose.connection.readyState === 1 ? 'connected' : 'offline',
  }),
);
server.get('/api/preview', (_req, res) =>
  res.json({ policy, cuisines, occasions, services, catalogue: menu }),
);
server.post('/api/quote', express.json({ limit: '32kb' }), (req, res, next) => {
  try {
    const result = quote(req.body, Date.now(), menuIndex);
    res.status(result.ok ? 200 : 422).json(result);
  } catch (error) {
    if (error instanceof InputError)
      return res.status(400).json({ ok: false, errors: [error.message] });
    next(error);
  }
});
server.use('/api/quote', (err, req, res, next) => {
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large')
    return res.status(err.status).json({ ok: false, errors: ['Submit a valid menu as JSON.'] });
  next(err);
});
server.use((req, res) => app.getRequestHandler()(req, res));
const http = server.listen(port, hostname, (err) => {
  if (err) throw err;
  console.log('Kukkaro at http://' + hostname + ':' + port);
});
async function stop() {
  http.close();
  await mongoose.disconnect();
  await app.close();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
