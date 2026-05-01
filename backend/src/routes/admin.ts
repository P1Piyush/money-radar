import type { FastifyInstance } from 'fastify';
import { pool } from '../db/connection.js';
import { runAllAgents } from '../agent/orchestrator.js';
import { randomUUID } from 'crypto';
import type { RowDataPacket } from 'mysql2';

const meta = () => ({ requestId: randomUUID(), timestamp: new Date().toISOString() });

export async function adminRoutes(fastify: FastifyInstance): Promise<void> {

  // GET /api/health
  fastify.get('/api/health', async (_req, reply) => {
    let dbStatus = 'ok';
    try {
      const conn = await pool.getConnection();
      await conn.query('SELECT 1');
      conn.release();
    } catch {
      dbStatus = 'error';
    }

    const status = dbStatus === 'ok' ? 200 : 503;
    return reply.status(status).send({
      data: {
        status:    dbStatus === 'ok' ? 'healthy' : 'degraded',
        db:        dbStatus,
        uptime:    Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      },
      meta: meta(),
    });
  });

  // POST /api/admin/run-agent — dev only
  fastify.post('/api/admin/run-agent', async (_req, reply) => {
    if (process.env.NODE_ENV !== 'development') {
      return reply.status(403).send({
        error: { code: 'FORBIDDEN', message: 'Only available in development mode' },
      });
    }

    // Fire-and-forget; respond immediately
    setImmediate(() => {
      runAllAgents().catch(err => {
        console.error(`[${new Date().toISOString()}] [Admin] Manual agent run failed:`, err);
      });
    });

    return reply.status(202).send({
      data: { message: 'Agent run triggered. Check server logs for progress.' },
      meta: meta(),
    });
  });

  // GET /api/admin/agent-runs
  fastify.get('/api/admin/agent-runs', async (_req, reply) => {
    const [runs] = await pool.query<RowDataPacket[]>(
      `SELECT r.*, GROUP_CONCAT(e.error_message SEPARATOR ' | ') AS errors
       FROM agent_runs r
       LEFT JOIN agent_errors e ON e.agent_run_id = r.id
       GROUP BY r.id
       ORDER BY r.started_at DESC
       LIMIT 10`,
    );

    return reply.send({ data: runs, meta: meta() });
  });
}
