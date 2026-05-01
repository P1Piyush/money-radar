import { batchSearch, fetchRedditRSS } from './searcher.js';
import { analyzeOpportunity } from './analyzer.js';
import type { AgentResult } from '../types/opportunity.js';

const CATEGORY = 'Freelance';

const QUERIES = [
  'highest paying freelance skills India 2025',
  'Upwork trending skills demand 2025',
  'Fiverr best gigs earning 2025',
  'new AI tools freelance opportunity 2025',
  'remote work skills India high demand 2025',
];

export async function runSkillAgent(): Promise<AgentResult> {
  const agentName = 'skillAgent';
  console.log(`[${new Date().toISOString()}] [${agentName}] Starting`);

  try {
    const [batchResults, freelanceRSS, nomadRSS] = await Promise.allSettled([
      batchSearch(QUERIES),
      fetchRedditRSS('freelance'),
      fetchRedditRSS('digitalnomad'),
    ]);

    const allResults = [
      ...(batchResults.status  === 'fulfilled' ? batchResults.value.flat() : []),
      ...(freelanceRSS.status  === 'fulfilled' ? freelanceRSS.value       : []),
      ...(nomadRSS.status      === 'fulfilled' ? nomadRSS.value            : []),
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
