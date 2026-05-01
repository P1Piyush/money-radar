import { batchSearch } from './searcher.js';
import { analyzeOpportunity } from './analyzer.js';
import type { AgentResult } from '../types/opportunity.js';

const CATEGORY = 'Arbitrage';

const QUERIES = [
  'price difference Amazon Flipkart arbitrage India 2025',
  'domain flipping profit India 2025',
  'crypto arbitrage opportunity India legal 2025',
  'ticket resale profit BookMyShow 2025',
  'wholesale retail margin business India 2025',
];

export async function runArbitrageAgent(): Promise<AgentResult> {
  const agentName = 'arbitrageAgent';
  console.log(`[${new Date().toISOString()}] [${agentName}] Starting`);

  try {
    const batchResults = await batchSearch(QUERIES);
    const allResults   = batchResults.flat();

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
