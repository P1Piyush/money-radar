import { batchSearch, fetchGoogleTrends } from './searcher.js';
import { analyzeOpportunity } from './analyzer.js';
import type { AgentResult } from '../types/opportunity.js';

const CATEGORY = 'Trend';

const QUERIES = [
  'emerging business niche India 2025',
  'viral product selling opportunity India',
  'new platform early mover advantage 2025',
  'YouTube niche untapped India 2025',
  'Amazon KDP opportunity India 2025',
];

const TREND_KEYWORDS = ['side hustle', 'passive income', 'freelance India'];

export async function runTrendAgent(): Promise<AgentResult> {
  const agentName = 'trendAgent';
  console.log(`[${new Date().toISOString()}] [${agentName}] Starting`);

  try {
    const [batchResults, trendsResults] = await Promise.allSettled([
      batchSearch(QUERIES),
      fetchGoogleTrends(TREND_KEYWORDS),
    ]);

    const allResults = [
      ...(batchResults.status   === 'fulfilled' ? batchResults.value.flat() : []),
      ...(trendsResults.status  === 'fulfilled' ? trendsResults.value       : []),
    ];

    console.log(`[${new Date().toISOString()}] [${agentName}] Total results: ${allResults.length}`);

    const opportunity = await analyzeOpportunity(allResults, CATEGORY);

    if (!opportunity) {
      return { agentName, opportunities: [], error: 'Analyzer returned null' };
    }

    console.log(`[${new Date().toISOString()}] [${agentName}] Done — found: "${opportunity.title}"`);
    return { agentName, opportunities: [opportunity] };

  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[${new Date().toISOString()}] [${agentName}] Fatal error:`, err);
    return { agentName, opportunities: [], error: message };
  }
}
