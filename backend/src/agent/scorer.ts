import type { CreateOpportunityDTO, OpportunityScore, QuadrantType } from '../types/opportunity.js';

/**
 * SUCCESS_SCORE formula:
 * (market_saturation × 0.25) + (skill_barrier × 0.20) +
 * (capital_risk × 0.20) + (time_to_money × 0.15) + (evidence_quality × 0.20)
 */

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function difficultyToSkillBarrier(difficulty: string): number {
  switch (difficulty) {
    case 'easy':   return 85;
    case 'medium': return 60;
    case 'hard':   return 35;
    case 'expert': return 15;
    default:       return 50;
  }
}

function riskToCapitalScore(riskLevel: string, capitalNeeded: number): number {
  const riskBase = riskLevel === 'low' ? 80 : riskLevel === 'medium' ? 55 : 30;
  // Penalise for high capital (>50k INR)
  const capitalPenalty = Math.min(30, Math.floor(capitalNeeded / 50_000) * 5);
  return clamp(riskBase - capitalPenalty);
}

function timeToMoneyScore(timeToMoney: string): number {
  const t = timeToMoney.toLowerCase();
  if (t.includes('day') || t.includes('immediate') || t.includes('week')) return 90;
  if (t.includes('1 month') || t.includes('1-2 month'))                   return 75;
  if (t.includes('month'))                                                  return 55;
  if (t.includes('year'))                                                   return 30;
  return 50;
}

function earningsToSaturationScore(minEarning: number, maxEarning: number, category: string): number {
  const avg = (minEarning + maxEarning) / 2;
  // Higher potential earnings → less saturated niche (inverse proxy)
  const earningScore = Math.min(90, 30 + Math.floor(avg / 5_000) * 3);

  // Category saturation adjustment
  const categoryPenalty: Record<string, number> = {
    Investment: 5,
    Arbitrage: 10,
    Freelance: 15,
    Scheme: 0,
    Trend: 5,
  };
  const penalty = categoryPenalty[category] ?? 10;
  return clamp(earningScore - penalty);
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function scoreOpportunity(
  opportunity: CreateOpportunityDTO,
  sourceCount: number,
): OpportunityScore {
  const market_saturation_score = earningsToSaturationScore(
    opportunity.min_earning,
    opportunity.max_earning,
    opportunity.category,
  );

  const skill_barrier_score = difficultyToSkillBarrier(opportunity.difficulty);

  const capital_risk_score = riskToCapitalScore(
    opportunity.risk_level,
    opportunity.capital_needed,
  );

  const time_to_money_score = timeToMoneyScore(opportunity.time_to_money);

  // Cap evidence quality at 60 if fewer than 2 sources
  const rawEvidence = clamp(40 + sourceCount * 10);
  const evidence_quality_score = sourceCount < 2 ? Math.min(60, rawEvidence) : clamp(rawEvidence);

  const final_score = clamp(
    market_saturation_score * 0.25 +
    skill_barrier_score     * 0.20 +
    capital_risk_score      * 0.20 +
    time_to_money_score     * 0.15 +
    evidence_quality_score  * 0.20,
  );

  console.log(
    `[${new Date().toISOString()}] [Scorer] "${opportunity.title}" → final_score=${final_score}`,
  );

  return {
    market_saturation_score,
    skill_barrier_score,
    capital_risk_score,
    time_to_money_score,
    evidence_quality_score,
    final_score,
  };
}

/**
 * Quadrant determination based on effort vs reward.
 * effort  = average of skill_barrier + capital_risk (higher = more effort)
 * reward  = (success_percent + time_to_money_score) / 2
 */
export function determineQuadrant(effort: number, reward: number): QuadrantType {
  const highEffort = effort >= 50;
  const highReward = reward >= 50;

  if (!highEffort && highReward) return 'goldmine';    // easy + high return
  if (highEffort  && highReward) return 'grind';       // hard but pays
  if (!highEffort && !highReward) return 'pocket_money'; // easy + low return
  return 'skip';                                        // hard + low return
}
