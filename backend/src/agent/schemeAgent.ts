import { batchSearch } from './searcher.js';
import { analyzeOpportunity } from './analyzer.js';
import type { AgentResult } from '../types/opportunity.js';

const CATEGORY = 'Scheme';

const QUERIES = [
  'government scheme startup grant India 2025',
  'MSME loan subsidy India 2025',
  'startup India DPIIT grant 2025',
  'state government scheme entrepreneur 2025',
  'hackathon prize money India 2025',
  'fellowship grant young entrepreneur India 2025',
];

export async function runSchemeAgent(): Promise<AgentResult> {
  const agentName = 'schemeAgent';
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
