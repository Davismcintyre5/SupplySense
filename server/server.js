import './dnsSet.js';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import env from './config/env.js';
import loggerMiddleware from './middleware/loggerMiddleware.js';
import maintenanceMiddleware from './middleware/maintenanceMiddleware.js';
import routes from './routes/index.js';
import { startScheduler } from './services/syncScheduler.js';
import { startExpiryChecker } from './services/expiryChecker.js';

const app = express();

connectDB();

const rawOrigins = process.env.CORS_ORIGINS || '';
const corsOrigins = rawOrigins
  ? rawOrigins.split(',').map(s => s.trim()).filter(Boolean)
  : [env.CLIENT_APP_URL, env.ADMIN_APP_URL].filter(Boolean);

app.use(cors({ origin: corsOrigins, credentials: true }));
app.use('/api/payment/stripe/webhook', express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(loggerMiddleware);
app.use(maintenanceMiddleware);

app.get('/', (req, res) => {
  res.json({
    name: 'SupplySense Systems API',
    version: '1.0.0',
    baseUrl: env.BASE_URL,
    clientUrl: env.CLIENT_APP_URL,
    adminUrl: env.ADMIN_APP_URL,
    endpoints: { api: '/api', health: '/health' }
  });
});

app.get('/api', (req, res) => {
  res.json({ message: 'SupplySense API', version: '1.0.0', health: '/health' });
});

app.get('/health', async (req, res) => {
  const mongooseState = mongoose.connection.readyState;
  const states = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  res.json({ status: 'ok', timestamp: new Date().toISOString(), uptime: process.uptime(), database: states[mongooseState] || 'unknown', environment: env.NODE_ENV, version: '1.0.0' });
});

app.use('/api', routes);

app.use((req, res) => { res.status(404).json({ message: 'Route not found.' }); });
app.use((err, req, res, next) => { console.error('\x1b[31mUnhandled error:\x1b[0m', err); res.status(500).json({ message: 'Internal server error.' }); });

const PORT = env.PORT;
app.listen(PORT, () => {
  console.log('\n\x1b[35m╔══════════════════════════════════════╗\x1b[0m');
  console.log('\x1b[35m║\x1b[0m      \x1b[33mSupplySense Systems API\x1b[0m          \x1b[35m║\x1b[0m');
  console.log('\x1b[35m╚══════════════════════════════════════╝\x1b[0m\n');
  console.log(`\x1b[32m🚀 Server running in ${env.NODE_ENV} mode\x1b[0m`);
  console.log(`\x1b[36m   Base URL:    ${env.BASE_URL}\x1b[0m`);
  console.log(`\x1b[36m   Client URL:  ${env.CLIENT_APP_URL}\x1b[0m`);
  console.log(`\x1b[36m   Admin URL:   ${env.ADMIN_APP_URL}\x1b[0m`);
  console.log(`\x1b[36m   AI Engine:   ${env.AI_ENGINE_URL}\x1b[0m`);
  console.log(`\x1b[32m   CORS origins:\x1b[0m ${corsOrigins.join(', ')}\n`);
  startScheduler();
  startExpiryChecker(); 
});

export default app;