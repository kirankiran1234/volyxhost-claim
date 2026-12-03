import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import './db.js';
import { startBillingLoop } from './billing.js';
import publicRoutes from './routes/public.js';
import authRoutes from './routes/auth.js';
import serverRoutes from './routes/servers.js';
import economyRoutes from './routes/economy.js';
import ticketRoutes from './routes/tickets.js';
import adminRoutes from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3100);
const HOST = process.env.HOST || '127.0.0.1';

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/servers', serverRoutes);
app.use('/api/economy', economyRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api', ticketRoutes); // exposes /api/crash-helper/analyze
app.use('/api/admin', adminRoutes);
app.use('/api', (err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err?.message || 'Internal server error' });
});

const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('VolyxHost Claim API running. Build frontend with npm run build.');
  });
}

app.listen(PORT, HOST, () => {
  console.log(`VolyxHost Claim listening on http://${HOST}:${PORT}`);
  startBillingLoop();
});
