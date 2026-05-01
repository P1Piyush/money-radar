// ─── Enums ────────────────────────────────────────────────────────────────────

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'expert';
export type RiskLevel       = 'low' | 'medium' | 'high';
export type QuadrantType    = 'goldmine' | 'grind' | 'pocket_money' | 'skip';
export type CategoryType    = 'Investment' | 'Arbitrage' | 'Freelance' | 'Scheme' | 'Trend';
export type AgentStatus     = 'success' | 'failed' | 'partial';

// ─── Core entities ────────────────────────────────────────────────────────────

export interface OpportunityStep {
  id?:            number;
  opportunity_id?: number;
  step_number:    number;
  title:          string;
  description:    string;
}

export interface OpportunitySource {
  id?:              number;
  opportunity_id?:  number;
  url:              string;
  credibility_score: number;
}

export interface OpportunityScore {
  id?:                     number;
  opportunity_id?:         number;
  market_saturation_score: number;
  skill_barrier_score:     number;
  capital_risk_score:      number;
  time_to_money_score:     number;
  evidence_quality_score:  number;
  final_score:             number;
  created_at?:             string;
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
  score?:          OpportunityScore;
}

// ─── DTO for creating from AI output ─────────────────────────────────────────

export interface CreateOpportunityDTO {
  title:           string;
  category:        string;
  summary:         string;
  difficulty:      DifficultyLevel;
  success_percent: number;
  min_earning:     number;
  max_earning:     number;
  currency:        string;
  capital_needed:  number;
  time_to_money:   string;
  risk_level:      RiskLevel;
  why_now:         string;
  steps:           OpportunityStep[];
  sources:         OpportunitySource[];
  tags:            string[];
}

// ─── Search result from Serper / free APIs ───────────────────────────────────

export interface SearchResult {
  title:   string;
  url:     string;
  snippet: string;
  date?:   string;
}

// ─── Agent run result ─────────────────────────────────────────────────────────

export interface AgentResult {
  agentName:     string;
  opportunities: CreateOpportunityDTO[];
  error?:        string;
}

// ─── API response envelopes ───────────────────────────────────────────────────

export interface ApiSuccess<T> {
  data: T;
  meta: {
    requestId: string;
    timestamp: string;
  };
}

export interface ApiError {
  error: {
    code:    string;
    message: string;
  };
}

export interface PaginatedMeta {
  requestId:   string;
  timestamp:   string;
  total:       number;
  page:        number;
  limit:       number;
  hasNextPage: boolean;
}
