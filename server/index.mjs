import express from 'express';
import mongoose from 'mongoose';
import next from 'next';
import { policy } from '../shared/policy.mjs';
import { catalogue, cuisines, occasions, services } from '../shared/catalogue.mjs';
import './models.mjs';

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
const app = next({ dev, hostname, port, webpack: true });
await app.prepare();
const server = express();
server.disable('x-powered-by');
server.get('/api/health', (_req, res) =>
  res.json({
    phase: 1,
    preview: true,
    database: mongoose.connection.readyState === 1 ? 'connected' : 'offline',
  }),
);
server.get('/api/preview', (_req, res) =>
  res.json({ policy, cuisines, occasions, services, catalogue }),
);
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
