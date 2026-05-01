import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { pool } from '../db/connection.js';
import { randomUUID } from 'crypto';
import type { RowDataPacket } from 'mysql2';

const meta = () => ({ requestId: randomUUID(), timestamp: new Date().toISOString() });

const PreferencesBodySchema = z.object({
  categories:    z.array(z.string()).min(1),
  risk_appetite: z.enum(['low', 'medium', 'high']),
  currency:      z.enum(['INR', 'USD']).default('INR'),
});

export async function preferenceRoutes(fastify: FastifyInstance): Promise<void> {

  // GET /api/preferences
  fastify.get('/api/preferences', async (_req, reply) => {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM user_preferences WHERE id = 1',
    );

    if (!rows[0]) {
      return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Preferences not set' } });
    }

    const pref = rows[0] as { categories: string; risk_appetite: string; currency: string };
    return reply.send({
      data: {
        ...pref,
        categories: typeof pref.categories === 'string'
          ? (JSON.parse(pref.categories) as string[])
          : pref.categories,
      },
      meta: meta(),
    });
  });

  // POST /api/preferences
  fastify.post('/api/preferences', async (req, reply) => {
    const body = PreferencesBodySchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: body.error.message },
      });
    }

    const { categories, risk_appetite, currency } = body.data;

    await pool.query(
      `INSERT INTO user_preferences (id, categories, risk_appetite, currency)
       VALUES (1, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         categories    = VALUES(categories),
         risk_appetite = VALUES(risk_appetite),
         currency      = VALUES(currency),
         last_seen_at  = NOW()`,
      [JSON.stringify(categories), risk_appetite, currency],
    );

    return reply.send({ data: { saved: true }, meta: meta() });
  });
}
