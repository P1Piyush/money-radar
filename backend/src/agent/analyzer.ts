import Groq from 'groq-sdk';
import type { SearchResult, CreateOpportunityDTO } from '../types/opportunity.js';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY! });

const MODEL      = 'llama-3.3-70b-versatile';
const MAX_TOKENS = 2048;

function buildPrompt(results: SearchResult[], category: string): string {
  const snippets = results
    .slice(0, 8)
    .map((r, i) => `[${i + 1}] ${r.title}\n${r.snippet}\nURL: ${r.url}`)
    .join('\n\n');

  const currentMonth = new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' });

  return `You are a financial analyst specialising in Indian money-making opportunities.

Analyse the following search results about "${category}" opportunities in India as of ${currentMonth}.
Extract the SINGLE best, most concrete, actionable opportunity from these results.

SEARCH RESULTS:
${snippets}

Return ONLY valid JSON (no markdown, no code fences) matching this exact schema:
{
  "title": "Concise title (max 80 chars)",
  "category": "${category}",
  "summary": "Clear 2-3 sentence summary of the opportunity",
  "difficulty": "easy|medium|hard|expert",
  "success_percent": 0-100,
  "min_earning": <monthly INR number, no commas>,
  "max_earning": <monthly INR number, no commas>,
  "currency": "INR",
  "capital_needed": <INR number, 0 if none>,
  "time_to_money": "e.g. 2-4 weeks, 1-3 months",
  "risk_level": "low|medium|high",
  "why_now": "Why this is particularly timely right now (1-2 sentences)",
  "steps": [
    { "step_number": 1, "title": "Step title", "description": "Clear action description" }
  ],
  "sources": [
    { "url": "https://...", "credibility_score": 0-100 }
  ],
  "tags": ["tag1", "tag2"]
}

Rules:
- steps: 4-7 concrete actionable steps
- sources: only URLs from the search results above
- success_percent: realistic estimate (most opportunities are 20-60%)
- min_earning and max_earning: realistic monthly INR figures
- capital_needed: realistic one-time investment required in INR
- Return ONLY the JSON object, nothing else`;
}

function parseJSON(raw: string): CreateOpportunityDTO | null {
  try {
    // Strip any accidental markdown fences
    const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    const parsed  = JSON.parse(cleaned) as CreateOpportunityDTO;

    // Basic validation
    if (
      typeof parsed.title          !== 'string' ||
      typeof parsed.category       !== 'string' ||
      typeof parsed.summary        !== 'string' ||
      typeof parsed.success_percent !== 'number' ||
      !Array.isArray(parsed.steps)              ||
      !Array.isArray(parsed.sources)
    ) {
      return null;
    }

    // Clamp numerics to safe ranges
    parsed.success_percent = Math.max(0, Math.min(100, parsed.success_percent));
    parsed.min_earning     = Math.max(0, parsed.min_earning);
    parsed.max_earning     = Math.max(parsed.min_earning, parsed.max_earning);
    parsed.capital_needed  = Math.max(0, parsed.capital_needed);

    return parsed;
  } catch {
    return null;
  }
}

export async function analyzeOpportunity(
  searchResults: SearchResult[],
  category: string,
): Promise<CreateOpportunityDTO | null> {
  if (searchResults.length === 0) {
    console.warn(`[${new Date().toISOString()}] [Analyzer] No search results for category "${category}"`);
    return null;
  }

  const prompt = buildPrompt(searchResults, category);

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      console.log(
        `[${new Date().toISOString()}] [Analyzer] Calling Groq for "${category}" (attempt ${attempt})`,
      );

      const result = await groq.chat.completions.create({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        temperature: 0.3,
        messages: [{ role: 'user', content: prompt }],
      });
      const text = result.choices[0]?.message?.content ?? '';

      console.log(`[${new Date().toISOString()}] [Analyzer] Groq responded (${text.length} chars)`);

      const parsed = parseJSON(text);
      if (parsed) {
        console.log(`[${new Date().toISOString()}] [Analyzer] Parsed: "${parsed.title}"`);
        return parsed;
      }

      console.warn(`[${new Date().toISOString()}] [Analyzer] JSON parse failed on attempt ${attempt}`);
    } catch (err) {
      console.error(`[${new Date().toISOString()}] [Analyzer] Groq error on attempt ${attempt}:`, err);
    }
  }

  console.error(`[${new Date().toISOString()}] [Analyzer] Skipping "${category}" — could not get valid JSON`);
  return null;
}
