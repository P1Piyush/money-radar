import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { pool } from '../db/connection.js';
import { randomUUID } from 'crypto';
import type { RowDataPacket, ResultSetHeader } from 'mysql2';

const meta = () => ({ requestId: randomUUID(), timestamp: new Date().toISOString() });

// ─── Zod schemas ──────────────────────────────────────────────────────────────

const ListQuerySchema = z.object({
  page:       z.coerce.number().int().positive().default(1),
  limit:      z.coerce.number().int().min(1).max(50).default(12),
  category:   z.string().optional(),
  difficulty: z.string().optional(),
  risk_level: z.string().optional(),
  quadrant:   z.string().optional(),
  sort:       z.enum(['newest', 'success', 'earning', 'capital']).default('newest'),
});

const IdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

const SinceQuerySchema = z.object({
  since: z.string(),
});

// ─── Plugin ───────────────────────────────────────────────────────────────────

export async function opportunityRoutes(fastify: FastifyInstance): Promise<void> {

  // GET /api/opportunities
  fastify.get('/api/opportunities', async (req, reply) => {
    const query = ListQuerySchema.safeParse(req.query);
    if (!query.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: query.error.message } });
    }

    const { page, limit, category, difficulty, risk_level, quadrant, sort } = query.data;
    const offset = (page - 1) * limit;

    const conditions: string[] = ['o.is_active = TRUE'];
    const params: unknown[]    = [];

    if (category)   { conditions.push('o.category = ?');   params.push(category); }
    if (difficulty) { conditions.push('o.difficulty = ?'); params.push(difficulty); }
    if (risk_level) { conditions.push('o.risk_level = ?'); params.push(risk_level); }
    if (quadrant)   { conditions.push('o.quadrant = ?');   params.push(quadrant); }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const orderMap: Record<string, string> = {
      newest:  'o.created_at DESC',
      success: 'o.success_percent DESC',
      earning: 'o.max_earning DESC',
      capital: 'o.capital_needed ASC',
    };
    const orderBy = orderMap[sort] ?? 'o.created_at DESC';

    const [rows]  = await pool.query<RowDataPacket[]>(
      `SELECT o.*, os.final_score
       FROM opportunities o
       LEFT JOIN opportunity_scores os ON os.opportunity_id = o.id
       ${where}
       ORDER BY ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM opportunities o ${where}`,
      params,
    );
    const total = (countRows[0] as { total: number }).total;

    return reply.send({
      data: rows,
      meta: { ...meta(), total, page, limit, hasNextPage: offset + limit < total },
    });
  });

  // ⚠️  Static sub-routes MUST be registered before the parameterised /:id route.
  //     Fastify's radix tree handles this correctly regardless of order, but
  //     we keep them here explicitly to make the intent clear.

  // GET /api/opportunities/stats
  fastify.get('/api/opportunities/stats', async (_req, reply) => {
    const [categoryStats] = await pool.query<RowDataPacket[]>(
      `SELECT category, COUNT(*) AS count, ROUND(AVG(success_percent), 1) AS avg_success
       FROM opportunities WHERE is_active = TRUE
       GROUP BY category`,
    );

    const [latestRun] = await pool.query<RowDataPacket[]>(
      `SELECT MAX(finished_at) AS last_run FROM agent_runs WHERE status != 'failed'`,
    );

    return reply.send({
      data: { categories: categoryStats, lastRun: (latestRun[0] as { last_run: string | null }).last_run },
      meta: meta(),
    });
  });

  // GET /api/opportunities/new-count
  fastify.get('/api/opportunities/new-count', async (req, reply) => {
    const query = SinceQuerySchema.safeParse(req.query);
    if (!query.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Missing since param' } });
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS count FROM opportunities
       WHERE created_at > ? AND is_active = TRUE`,
      [query.data.since],
    );

    return reply.send({ data: { count: (rows[0] as { count: number }).count }, meta: meta() });
  });

  // GET /api/opportunities/:id
  fastify.get('/api/opportunities/:id', async (req, reply) => {
    const param = IdParamSchema.safeParse(req.params);
    if (!param.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid id' } });
    }
    const { id } = param.data;

    const [[opp]] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM opportunities WHERE id = ? AND is_active = TRUE',
      [id],
    );
    if (!opp) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Opportunity not found' } });

    const [steps]   = await pool.query<RowDataPacket[]>(
      'SELECT * FROM opportunity_steps WHERE opportunity_id = ? ORDER BY step_number',
      [id],
    );
    const [sources] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM opportunity_sources WHERE opportunity_id = ?',
      [id],
    );
    const [tags]    = await pool.query<RowDataPacket[]>(
      'SELECT tag FROM opportunity_tags WHERE opportunity_id = ?',
      [id],
    );
    const [[score]] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM opportunity_scores WHERE opportunity_id = ?',
      [id],
    );

    // Similar opportunities (same category, excluding this one)
    const [similar] = await pool.query<RowDataPacket[]>(
      `SELECT id, title, category, difficulty, success_percent, min_earning, max_earning,
              currency, quadrant, capital_needed, time_to_money, risk_level
       FROM opportunities
       WHERE category = ? AND id != ? AND is_active = TRUE
       ORDER BY success_percent DESC
       LIMIT 3`,
      [opp['category'], id],
    );

    return reply.send({
      data: {
        ...opp,
        steps,
        sources,
        tags:    tags.map((t: RowDataPacket) => (t as { tag: string }).tag),
        score:   score ?? null,
        similar,
      },
      meta: meta(),
    });
  });

  // POST /api/bookmarks/:id
  fastify.post('/api/bookmarks/:id', async (req, reply) => {
    const param = IdParamSchema.safeParse(req.params);
    if (!param.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid id' } });
    }
    try {
      await pool.query(
        'INSERT IGNORE INTO opportunity_bookmarks (opportunity_id) VALUES (?)',
        [param.data.id],
      );
      return reply.status(201).send({ data: { bookmarked: true }, meta: meta() });
    } catch {
      return reply.status(500).send({ error: { code: 'DB_ERROR', message: 'Could not bookmark' } });
    }
  });

  // DELETE /api/bookmarks/:id
  fastify.delete('/api/bookmarks/:id', async (req, reply) => {
    const param = IdParamSchema.safeParse(req.params);
    if (!param.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid id' } });
    }
    await pool.query('DELETE FROM opportunity_bookmarks WHERE opportunity_id = ?', [param.data.id]);
    return reply.send({ data: { bookmarked: false }, meta: meta() });
  });

  // GET /api/bookmarks
  fastify.get('/api/bookmarks', async (_req, reply) => {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT o.*
       FROM opportunity_bookmarks b
       JOIN opportunities o ON o.id = b.opportunity_id
       WHERE o.is_active = TRUE
       ORDER BY b.created_at DESC`,
    );
    return reply.send({ data: rows, meta: meta() });
  });

  // POST /api/seen/:id
  fastify.post('/api/seen/:id', async (req, reply) => {
    const param = IdParamSchema.safeParse(req.params);
    if (!param.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid id' } });
    }
    await pool.query(
      'INSERT INTO user_seen (opportunity_id) VALUES (?)',
      [param.data.id],
    );
    return reply.status(201).send({ data: { seen: true }, meta: meta() });
  });
}
