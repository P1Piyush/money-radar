// ─── Types (mirror backend) ───────────────────────────────────────────────────

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert';
export type RiskLevel       = 'low' | 'medium' | 'high';
export type QuadrantType    = 'goldmine' | 'grind' | 'pocket_money' | 'skip';
export type CategoryType    = 'Investment' | 'Arbitrage' | 'Freelance' | 'Scheme' | 'Trend';

export interface OpportunityStep {
  id:          number;
  step_number: number;
  title:       string;
  description: string;
}

export interface OpportunitySource {
  id:                number;
  url:               string;
  credibility_score: number;
}

export interface OpportunityScore {
  market_saturation_score: number;
  skill_barrier_score:     number;
  capital_risk_score:      number;
  time_to_money_score:     number;
  evidence_quality_score:  number;
  final_score:             number;
}

export interface Opportunity {
  id:              number;
  title:           string;
  category:        CategoryType;
  summary:         string;
  difficulty:      DifficultyLevel;
  success_percent: number;
  min_earning:     number;
  max_earning:     number;
  currency:        string;
  capital_needed:  number;
  time_to_money:   string;
  risk_level:      RiskLevel;
  why_now:         string | null;
  quadrant:        QuadrantType;
  is_stale:        boolean;
  is_active:       boolean;
  created_at:      string;
  updated_at:      string;
  steps?:          OpportunityStep[];
  sources?:        OpportunitySource[];
  tags?:           string[];
  score?:          OpportunityScore | null;
  similar?:        Opportunity[];
  final_score?:    number;
}

export interface Stats {
  categories: Array<{ category: string; count: number; avg_success: number }>;
  lastRun:    string | null;
}

export interface Preferences {
  categories:    string[];
  risk_appetite: RiskLevel;
  currency:      'INR' | 'USD';
}

export interface ListFilters {
  page?:      number;
  limit?:     number;
  category?:  string;
  difficulty?: string;
  risk_level?: string;
  quadrant?:  string;
  sort?:      'newest' | 'success' | 'earning' | 'capital';
}

// ─── Base fetcher ─────────────────────────────────────────────────────────────

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });

    if (!res.ok) {
      console.error(`[API] ${init?.method ?? 'GET'} ${path} → ${res.status}`);
      return null;
    }

    const json = (await res.json()) as { data: T };
    return json.data;
  } catch (err) {
    console.error(`[API] Network error on ${path}:`, err);
    return null;
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function getOpportunities(
  filters: ListFilters = {},
): Promise<{ opportunities: Opportunity[]; total: number; hasNextPage: boolean }> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== '') params.set(k, String(v));
  });

  try {
    const res = await fetch(`${BASE}/api/opportunities?${params.toString()}`);
    if (!res.ok) return { opportunities: [], total: 0, hasNextPage: false };

    const json = (await res.json()) as {
      data: Opportunity[];
      meta: { total: number; hasNextPage: boolean };
    };
    return {
      opportunities: json.data,
      total:         json.meta.total,
      hasNextPage:   json.meta.hasNextPage,
    };
  } catch {
    return { opportunities: [], total: 0, hasNextPage: false };
  }
}

export async function getOpportunity(id: number): Promise<Opportunity | null> {
  return apiFetch<Opportunity>(`/api/opportunities/${id}`);
}

export async function getNewCount(since: string): Promise<number> {
  const result = await apiFetch<{ count: number }>(
    `/api/opportunities/new-count?since=${encodeURIComponent(since)}`,
  );
  return result?.count ?? 0;
}

export async function getStats(): Promise<Stats | null> {
  return apiFetch<Stats>('/api/opportunities/stats');
}

export async function bookmarkOpportunity(id: number): Promise<void> {
  await apiFetch(`/api/bookmarks/${id}`, { method: 'POST' });
}

export async function unbookmarkOpportunity(id: number): Promise<void> {
  await apiFetch(`/api/bookmarks/${id}`, { method: 'DELETE' });
}

export async function getBookmarks(): Promise<Opportunity[]> {
  return (await apiFetch<Opportunity[]>('/api/bookmarks')) ?? [];
}

export async function markSeen(id: number): Promise<void> {
  await apiFetch(`/api/seen/${id}`, { method: 'POST' });
}

export async function getPreferences(): Promise<Preferences | null> {
  return apiFetch<Preferences>('/api/preferences');
}

export async function savePreferences(prefs: Preferences): Promise<void> {
  await apiFetch('/api/preferences', {
    method: 'POST',
    body:   JSON.stringify(prefs),
  });
}

// ─── Formatting helpers ───────────────────────────────────────────────────────

export function formatCurrency(amount: number, currency = 'INR'): string {
  if (currency === 'INR') {
    return `₹${amount.toLocaleString('en-IN')}`;
  }
  return `$${amount.toLocaleString('en-US')}`;
}

export function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3_600_000);
  if (h < 1)  return 'Just now';
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}
