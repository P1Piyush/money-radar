import 'dotenv/config';
import Fastify from 'fastify';
import cors    from '@fastify/cors';
import helmet  from '@fastify/helmet';
import cron    from 'node-cron';
import { testConnection } from './db/connection.js';
import { opportunityRoutes } from './routes/opportunities.js';
import { preferenceRoutes }  from './routes/preferences.js';
import { adminRoutes }       from './routes/admin.js';
import { runAllAgents, isTableEmpty } from './agent/orchestrator.js';

const PORT           = Number(process.env.PORT ?? 3001);
const FRONTEND_URL   = process.env.FRONTEND_URL ?? 'http://localhost:3000';
const CRON_SCHEDULE  = process.env.CRON_SCHEDULE ?? '0 */6 * * *';

async function start(): Promise<void> {
  const fastify = Fastify({ logger: true });

  // ─── Plugins ────────────────────────────────────────────────────────────────
  await fastify.register(cors, {
    origin:      FRONTEND_URL,
    credentials: true,
  });

  await fastify.register(helmet, {
    contentSecurityPolicy: false, // API-only, no HTML served
  });

  // ─── Routes ─────────────────────────────────────────────────────────────────
  await fastify.register(opportunityRoutes);
  await fastify.register(preferenceRoutes);
  await fastify.register(adminRoutes);

  // ─── DB connectivity check ───────────────────────────────────────────────────
  await testConnection();

  // ─── Seed run if table is empty ──────────────────────────────────────────────
  const empty = await isTableEmpty();
  if (empty) {
    console.log(`[${new Date().toISOString()}] [Bootstrap] Table empty — running initial agent scan`);
    runAllAgents().catch(err => {
      console.error(`[${new Date().toISOString()}] [Bootstrap] Initial agent run failed:`, err);
    });
  }

  // ─── Cron schedule ───────────────────────────────────────────────────────────
  if (!cron.validate(CRON_SCHEDULE)) {
    console.warn(`[${new Date().toISOString()}] [Cron] Invalid schedule "${CRON_SCHEDULE}", using default`);
  }

  cron.schedule(cron.validate(CRON_SCHEDULE) ? CRON_SCHEDULE : '0 */6 * * *', () => {
    console.log(`[${new Date().toISOString()}] [Cron] Scheduled agent run starting`);
    runAllAgents().catch(err => {
      console.error(`[${new Date().toISOString()}] [Cron] Scheduled agent run failed:`, err);
    });
  });

  console.log(`[${new Date().toISOString()}] [Cron] Scheduled: "${CRON_SCHEDULE}"`);

  // ─── Start server ────────────────────────────────────────────────────────────
  await fastify.listen({ port: PORT, host: '0.0.0.0' });
  console.log(`[${new Date().toISOString()}] [Server] MoneyRadar backend listening on port ${PORT}`);
}

start().catch(err => {
  console.error(`[${new Date().toISOString()}] [Server] Fatal startup error:`, err);
  process.exit(1);
});
