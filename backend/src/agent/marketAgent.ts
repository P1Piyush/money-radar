import { batchSearch, fetchNSEData, fetchRBIUpdates } from './searcher.js';
import { analyzeOpportunity } from './analyzer.js';
import type { AgentResult } from '../types/opportunity.js';

const CATEGORY = 'Investment';

const QUERIES = [
  `best investment opportunities India ${new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' })}`,
  'stock market opportunity this week India',
  'mutual fund SIP returns 2025',
  'gold silver price opportunity India',
  'SGB sovereign gold bond 2025 open',
  'FD interest rates highest bank India 2025',
];

export async function runMarketAgent(): Promise<AgentResult> {
  const agentName = 'marketAgent';
  console.log(`[${new Date().toISOString()}] [${agentName}] Starting`);

  try {
    const [batchResults, nseResults, rbiResults] = await Promise.allSettled([
      batchSearch(QUERIES),
      fetchNSEData(),
      fetchRBIUpdates(),
    ]);

    const allResults = [
      ...(batchResults.status === 'fulfilled'
        ? batchResults.value.flat()
        : []),
      ...(nseResults.status === 'fulfilled' ? nseResults.value : []),
      ...(rbiResults.status === 'fulfilled' ? rbiResults.value : []),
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
