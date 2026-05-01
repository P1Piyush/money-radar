import { pool } from '../db/connection.js';
import { isDuplicate, getRecentTitles } from './deduplicator.js';
import { scoreOpportunity, determineQuadrant } from './scorer.js';
import { runMarketAgent }    from './marketAgent.js';
import { runArbitrageAgent } from './arbitrageAgent.js';
import { runSkillAgent }     from './skillAgent.js';
import { runSchemeAgent }    from './schemeAgent.js';
import { runTrendAgent }     from './trendAgent.js';
import type { CreateOpportunityDTO, OpportunityScore } from '../types/opportunity.js';
import type { ResultSetHeader } from 'mysql2';

// ─── Save one opportunity and all its relations ───────────────────────────────

async function saveOpportunity(
  opp: CreateOpportunityDTO,
  score: OpportunityScore,
): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Determine quadrant from scoring
    const effort  = (score.skill_barrier_score + score.capital_risk_score) / 2;
    const reward  = (opp.success_percent + score.time_to_money_score) / 2;
    const quadrant = determineQuadrant(effort, reward);

    const [oppResult] = await conn.query<ResultSetHeader>(
      `INSERT INTO opportunities
         (title, category, summary, difficulty, success_percent,
          min_earning, max_earning, currency, capital_needed,
          time_to_money, risk_level, why_now, quadrant)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        opp.title, opp.category, opp.summary, opp.difficulty,
        opp.success_percent, opp.min_earning, opp.max_earning,
        opp.currency, opp.capital_needed, opp.time_to_money,
        opp.risk_level, opp.why_now, quadrant,
      ],
    );

    const oppId = oppResult.insertId;

    // Steps
    if (opp.steps.length > 0) {
      const stepValues = opp.steps.map(s => [oppId, s.step_number, s.title, s.description]);
      await conn.query(
        'INSERT INTO opportunity_steps (opportunity_id, step_number, title, description) VALUES ?',
        [stepValues],
      );
    }

    // Sources
    if (opp.sources.length > 0) {
      const srcValues = opp.sources.map(s => [oppId, s.url, s.credibility_score]);
      await conn.query(
        'INSERT INTO opportunity_sources (opportunity_id, url, credibility_score) VALUES ?',
        [srcValues],
      );
    }

    // Tags
    if (opp.tags.length > 0) {
      const tagValues = opp.tags.map(t => [oppId, t]);
      await conn.query(
        'INSERT INTO opportunity_tags (opportunity_id, tag) VALUES ?',
        [tagValues],
      );
    }

    // Score
    await conn.query(
      `INSERT INTO opportunity_scores
         (opportunity_id, market_saturation_score, skill_barrier_score,
          capital_risk_score, time_to_money_score, evidence_quality_score, final_score)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        oppId,
        score.market_saturation_score,
        score.skill_barrier_score,
        score.capital_risk_score,
        score.time_to_money_score,
        score.evidence_quality_score,
        score.final_score,
      ],
    );

    await conn.commit();
    console.log(`[${new Date().toISOString()}] [Orchestrator] Saved: "${opp.title}" (id=${oppId})`);
  } catch (err) {
    await conn.rollback();
    console.error(`[${new Date().toISOString()}] [Orchestrator] Save failed for "${opp.title}":`, err);
    throw err;
  } finally {
    conn.release();
  }
}

// ─── Main coordinator ─────────────────────────────────────────────────────────

export async function runAllAgents(): Promise<void> {
  const startedAt = new Date();
  console.log(`[${startedAt.toISOString()}] [Orchestrator] ===== Agent run starting =====`);

  // Log run start for all agents
  const agentNames = ['marketAgent', 'arbitrageAgent', 'skillAgent', 'schemeAgent', 'trendAgent'];
  const runIds: Record<string, number> = {};

  for (const name of agentNames) {
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO agent_runs (agent_name, status, started_at) VALUES (?, ?, NOW())',
      [name, 'partial'],
    );
    runIds[name] = result.insertId;
  }

  // Fetch existing titles for dedup
  const recentTitles = await getRecentTitles();
  console.log(`[${new Date().toISOString()}] [Orchestrator] Loaded ${recentTitles.length} recent titles for dedup`);

  // Run all agents in parallel
  const results = await Promise.allSettled([
    runMarketAgent(),
    runArbitrageAgent(),
    runSkillAgent(),
    runSchemeAgent(),
    runTrendAgent(),
  ]);

  // Process each agent result
  for (const settled of results) {
    if (settled.status === 'rejected') {
      console.error(`[${new Date().toISOString()}] [Orchestrator] Agent rejected:`, settled.reason);
      continue;
    }

    const agentResult = settled.value;
    const runId       = runIds[agentResult.agentName];
    let savedCount    = 0;

    for (const opp of agentResult.opportunities) {
      if (isDuplicate(opp.title, recentTitles)) continue;

      try {
        const score = scoreOpportunity(opp, opp.sources.length);
        await saveOpportunity(opp, score);
        recentTitles.push(opp.title); // prevent self-duplication in same run
        savedCount++;
      } catch (err) {
        // Log error but continue with other opportunities
        console.error(
          `[${new Date().toISOString()}] [Orchestrator] Failed to save opportunity:`,
          err,
        );
        if (runId) {
          await pool.query(
            'INSERT INTO agent_errors (agent_run_id, error_message) VALUES (?, ?)',
            [runId, err instanceof Error ? err.message : String(err)],
          );
        }
      }
    }

    // Update agent run status
    if (runId) {
      const status = agentResult.error
        ? (savedCount > 0 ? 'partial' : 'failed')
        : 'success';

      await pool.query(
        `UPDATE agent_runs
         SET status = ?, opportunities_found = ?, error_message = ?, finished_at = NOW()
         WHERE id = ?`,
        [status, savedCount, agentResult.error ?? null, runId],
      );
    }

    console.log(
      `[${new Date().toISOString()}] [Orchestrator] ${agentResult.agentName}: saved ${savedCount} opportunities`,
    );
  }

  // Mark opportunities older than 72h as stale
  const [staleResult] = await pool.query<ResultSetHeader>(
    `UPDATE opportunities
     SET is_stale = TRUE
     WHERE created_at < DATE_SUB(NOW(), INTERVAL 72 HOUR)
       AND is_stale = FALSE`,
  );
  console.log(
    `[${new Date().toISOString()}] [Orchestrator] Marked ${staleResult.affectedRows} opportunities as stale`,
  );

  const durationMs = Date.now() - startedAt.getTime();
  console.log(
    `[${new Date().toISOString()}] [Orchestrator] ===== Run complete in ${durationMs}ms =====`,
  );
}

/** Check if the opportunities table is empty */
export async function isTableEmpty(): Promise<boolean> {
  const [rows] = await pool.query<CountRow[]>('SELECT COUNT(*) AS cnt FROM opportunities');
  return rows[0].cnt === 0;
}

import type { RowDataPacket } from 'mysql2';
interface CountRow extends RowDataPacket {
  cnt: number;
}
