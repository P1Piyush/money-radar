import axios from 'axios';
import type { SearchResult } from '../types/opportunity.js';

const SERPER_API_KEY = process.env.SERPER_API_KEY!;
const SERPER_URL     = 'https://google.serper.dev/search';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

// ─── Core Serper search with exponential-backoff retry ───────────────────────

export async function search(query: string): Promise<SearchResult[]> {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(`[${new Date().toISOString()}] [Searcher] Querying: "${query}" (attempt ${attempt})`);

      const { data } = await axios.post<SerperResponse>(
        SERPER_URL,
        { q: query, num: 10, gl: 'in', hl: 'en' },
        {
          headers: {
            'X-API-KEY':    SERPER_API_KEY,
            'Content-Type': 'application/json',
          },
          timeout: 15_000,
        },
      );

      const results: SearchResult[] = (data.organic ?? []).map(r => ({
        title:   r.title   ?? '',
        url:     r.link    ?? '',
        snippet: r.snippet ?? '',
        date:    r.date,
      }));

      console.log(`[${new Date().toISOString()}] [Searcher] Got ${results.length} results for "${query}"`);
      return results;

    } catch (err: unknown) {
      const isRateLimit = axios.isAxiosError(err) && err.response?.status === 429;
      const isLast      = attempt === maxAttempts;

      if (isLast) {
        console.error(`[${new Date().toISOString()}] [Searcher] All attempts failed for "${query}":`, err);
        return [];
      }

      const delay = isRateLimit
        ? 60_000                          // 1 min if rate-limited
        : Math.pow(2, attempt) * 1_000;  // 2s, 4s backoff

      console.warn(`[${new Date().toISOString()}] [Searcher] Attempt ${attempt} failed, retrying in ${delay}ms`);
      await sleep(delay);
    }
  }

  return [];
}

export async function batchSearch(queries: string[]): Promise<SearchResult[][]> {
  const results: SearchResult[][] = [];
  for (const q of queries) {
    results.push(await search(q));
    await sleep(500); // polite gap between requests
  }
  return results;
}

// ─── Free data fetchers ───────────────────────────────────────────────────────

// NSE's API blocks server-side requests (requires browser cookies + session).
// We use Serper instead, which reliably returns structured news about top gainers.
export async function fetchNSEData(): Promise<SearchResult[]> {
  console.log(`[${new Date().toISOString()}] [Searcher] Fetching NSE top gainers via Serper`);
  return search('NSE top gainers today India stock market');
}

export async function fetchRedditRSS(subreddit: string): Promise<SearchResult[]> {
  try {
    console.log(`[${new Date().toISOString()}] [Searcher] Fetching r/${subreddit} RSS`);
    const { data } = await axios.get<string>(
      `https://www.reddit.com/r/${subreddit}/hot.json?limit=10`,
      {
        headers: { 'User-Agent': 'MoneyRadar/1.0' },
        timeout: 10_000,
      },
    );

    const parsed = typeof data === 'string' ? JSON.parse(data) : data;
    const posts  = (parsed?.data?.children ?? []) as RedditPost[];

    return posts.map(p => ({
      title:   p.data.title,
      url:     `https://reddit.com${p.data.permalink}`,
      snippet: p.data.selftext?.slice(0, 300) ?? p.data.title,
      date:    new Date(p.data.created_utc * 1000).toISOString(),
    }));
  } catch (err) {
    console.error(`[${new Date().toISOString()}] [Searcher] Reddit fetch failed for r/${subreddit}:`, err);
    return [];
  }
}

// Google Trends' public API prepends an XSSI guard and requires browser-like
// session cookies — unreliable from server environments.
// We search each keyword via Serper and merge the results instead.
export async function fetchGoogleTrends(keywords: string[]): Promise<SearchResult[]> {
  console.log(
    `[${new Date().toISOString()}] [Searcher] Fetching trending searches via Serper for: ${keywords.join(', ')}`,
  );

  const queries = keywords.map(kw => `${kw} trending India 2025 opportunities`);
  const batched = await batchSearch(queries);
  return batched.flat();
}

export async function fetchRBIUpdates(): Promise<SearchResult[]> {
  try {
    console.log(`[${new Date().toISOString()}] [Searcher] Fetching RBI updates`);
    const { data } = await axios.get<string>(
      'https://www.rbi.org.in/scripts/rss.aspx',
      { timeout: 10_000 },
    );

    const items   = data.match(/<item>([\s\S]*?)<\/item>/g) ?? [];
    return items.slice(0, 8).map(item => {
      const title   = (item.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/)   ?? [])[1] ?? 'RBI Update';
      const link    = (item.match(/<link>(.*?)<\/link>/)                     ?? [])[1] ?? 'https://rbi.org.in';
      const pubDate = (item.match(/<pubDate>(.*?)<\/pubDate>/)               ?? [])[1];
      const desc    = (item.match(/<description><!\[CDATA\[(.*?)\]\]><\/description>/) ?? [])[1] ?? '';

      return { title, url: link, snippet: desc.slice(0, 300), date: pubDate };
    });
  } catch (err) {
    console.error(`[${new Date().toISOString()}] [Searcher] RBI fetch failed:`, err);
    return [];
  }
}

// ─── Response type helpers ────────────────────────────────────────────────────

interface SerperResponse {
  organic?: Array<{
    title?:   string;
    link?:    string;
    snippet?: string;
    date?:    string;
  }>;
}

interface RedditPost {
  data: {
    title:        string;
    permalink:    string;
    selftext?:    string;
    created_utc:  number;
  };
}

