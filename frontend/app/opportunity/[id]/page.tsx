'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Heart, Clock, TrendingUp, AlertTriangle,
  ExternalLink, ChevronDown, ChevronUp, Zap, Star,
} from 'lucide-react';
import { getOpportunity, bookmarkOpportunity, unbookmarkOpportunity, formatCurrency, timeAgo } from '@/lib/api';
import type { Opportunity } from '@/lib/api';
import DifficultyBadge from '@/components/DifficultyBadge';
import SuccessBar      from '@/components/SuccessBar';
import EarningRange    from '@/components/EarningRange';
import StepsList       from '@/components/StepsList';
import OpportunityCard from '@/components/OpportunityCard';

const RISK_COLOR: Record<string, string> = {
  low:    'text-accent-green  bg-accent-green/10  border-accent-green/30',
  medium: 'text-accent-yellow bg-accent-yellow/10 border-accent-yellow/30',
  high:   'text-accent-red    bg-accent-red/10    border-accent-red/30',
};

export default function OpportunityDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [opp,         setOpp]         = useState<Opportunity | null>(null);
  const [loading,     setLoading]     = useState(true);
  const [bookmarked,  setBookmarked]  = useState(false);
  const [showScore,   setShowScore]   = useState(false);

  useEffect(() => {
    const id = Number(params.id);
    if (isNaN(id)) { router.push('/'); return; }

    getOpportunity(id).then(data => {
      setOpp(data);
      setLoading(false);
    });
  }, [params.id, router]);

  async function toggleBookmark() {
    if (!opp) return;
    if (bookmarked) {
      await unbookmarkOpportunity(opp.id);
      setBookmarked(false);
    } else {
      await bookmarkOpportunity(opp.id);
      setBookmarked(true);
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto animate-pulse-slow space-y-4">
        <div className="h-5 w-24 rounded bg-surface-card" />
        <div className="h-8 w-3/4 rounded bg-surface-card" />
        <div className="h-40 rounded-xl bg-surface-card" />
      </div>
    );
  }

  if (!opp) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-400">Opportunity not found.</p>
        <button onClick={() => router.push('/')} className="mt-4 text-accent-blue text-sm hover:underline">
          ← Back to feed
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Back */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white mb-6 transition-colors"
      >
        <ArrowLeft size={15} /> Back
      </button>

      {/* Title block */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <span className="text-xs px-2 py-0.5 rounded-full bg-surface-card border border-surface-border text-gray-400">
            {opp.category}
          </span>
          <DifficultyBadge difficulty={opp.difficulty} />
          <span className={`text-xs px-2 py-0.5 rounded-full border capitalize ${RISK_COLOR[opp.risk_level]}`}>
            {opp.risk_level} risk
          </span>
          <span className="ml-auto text-xs text-gray-600">{timeAgo(opp.updated_at)}</span>
        </div>

        <h1 className="text-2xl font-bold text-white leading-snug mb-3">{opp.title}</h1>
        <p className="text-gray-400 leading-relaxed">{opp.summary}</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="bg-surface-card border border-surface-border rounded-xl p-3 text-center">
          <p className="text-xs text-gray-500 mb-1">Success Rate</p>
          <p className="text-xl font-bold text-white">{opp.success_percent}%</p>
        </div>
        <div className="bg-surface-card border border-surface-border rounded-xl p-3 text-center">
          <p className="text-xs text-gray-500 mb-1">Capital Needed</p>
          <p className="text-base font-bold text-white">
            {opp.capital_needed > 0 ? formatCurrency(opp.capital_needed, opp.currency) : 'None'}
          </p>
        </div>
        <div className="bg-surface-card border border-surface-border rounded-xl p-3 text-center">
          <p className="text-xs text-gray-500 mb-1">Time to Money</p>
          <p className="text-sm font-bold text-white flex items-center justify-center gap-1">
            <Clock size={12} className="text-accent-blue" />{opp.time_to_money}
          </p>
        </div>
        <div className="bg-surface-card border border-surface-border rounded-xl p-3 text-center">
          <p className="text-xs text-gray-500 mb-1">Score</p>
          <p className="text-xl font-bold text-accent-blue">{opp.score?.final_score ?? '—'}</p>
        </div>
      </div>

      {/* Earning range */}
      <div className="bg-surface-card border border-surface-border rounded-xl p-4 mb-6">
        <p className="text-xs text-gray-500 mb-2">Monthly Earning Range</p>
        <EarningRange min={opp.min_earning} max={opp.max_earning} currency={opp.currency} />
        <div className="mt-3">
          <SuccessBar percent={opp.success_percent} />
        </div>
      </div>

      {/* Why Now */}
      {opp.why_now && (
        <div className="bg-accent-yellow/5 border border-accent-yellow/20 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <Zap size={14} className="text-accent-yellow" />
            <span className="text-sm font-semibold text-accent-yellow">Why Now</span>
          </div>
          <p className="text-sm text-gray-300 leading-relaxed">{opp.why_now}</p>
        </div>
      )}

      {/* Steps */}
      <section className="mb-6">
        <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <TrendingUp size={16} className="text-accent-blue" />
          Step-by-Step Guide
        </h2>
        <div className="bg-surface-card border border-surface-border rounded-xl p-5">
          <StepsList steps={opp.steps ?? []} />
        </div>
      </section>

      {/* Risk factors */}
      <section className="mb-6">
        <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <AlertTriangle size={16} className="text-accent-red" />
          Risk Factors
        </h2>
        <div className="bg-surface-card border border-surface-border rounded-xl p-5">
          <div className="flex items-center gap-3 mb-3">
            <span className={`px-3 py-1 rounded-full text-xs font-semibold border capitalize ${RISK_COLOR[opp.risk_level]}`}>
              {opp.risk_level} Risk
            </span>
            <span className="text-sm text-gray-400">
              {opp.risk_level === 'low'    && 'This opportunity has relatively low financial or execution risk.'}
              {opp.risk_level === 'medium' && 'Moderate risk — plan carefully and validate before investing.'}
              {opp.risk_level === 'high'   && 'High risk. Only proceed if you can afford to lose the invested capital.'}
            </span>
          </div>
          {opp.tags && opp.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {opp.tags.map(tag => (
                <span key={tag} className="text-xs px-2 py-0.5 rounded-full bg-surface-hover border border-surface-border text-gray-400">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Sources */}
      {opp.sources && opp.sources.length > 0 && (
        <section className="mb-6">
          <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <ExternalLink size={16} className="text-accent-purple" />
            Sources
          </h2>
          <div className="bg-surface-card border border-surface-border rounded-xl divide-y divide-surface-border overflow-hidden">
            {opp.sources.map(src => (
              <a
                key={src.id}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 hover:bg-surface-hover transition-colors group"
              >
                <span className="text-sm text-gray-400 group-hover:text-white truncate max-w-xs transition-colors">
                  {src.url}
                </span>
                <div className="flex items-center gap-2 shrink-0 ml-2">
                  <div className="flex items-center gap-1 text-xs">
                    <Star size={10} className="text-accent-yellow" />
                    <span className="text-gray-400">{src.credibility_score}</span>
                  </div>
                  <ExternalLink size={11} className="text-gray-600 group-hover:text-accent-blue transition-colors" />
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Score breakdown */}
      {opp.score && (
        <section className="mb-6">
          <button
            onClick={() => setShowScore(v => !v)}
            className="w-full flex items-center justify-between p-4 bg-surface-card border border-surface-border rounded-xl hover:bg-surface-hover transition-colors"
          >
            <span className="text-sm font-semibold text-white">Score Breakdown</span>
            {showScore ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
          </button>
          {showScore && (
            <div className="bg-surface-card border border-t-0 border-surface-border rounded-b-xl px-4 pb-4 space-y-3">
              {[
                { label: 'Market Saturation', value: opp.score.market_saturation_score },
                { label: 'Skill Barrier',     value: opp.score.skill_barrier_score },
                { label: 'Capital Risk',      value: opp.score.capital_risk_score },
                { label: 'Time to Money',     value: opp.score.time_to_money_score },
                { label: 'Evidence Quality',  value: opp.score.evidence_quality_score },
              ].map(item => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-400">{item.label}</span>
                    <span className="text-white font-semibold">{item.value}</span>
                  </div>
                  <div className="h-1.5 bg-surface-border rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent-blue rounded-full"
                      style={{ width: `${item.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Bookmark CTA */}
      <div className="mb-8 flex justify-center">
        <button
          onClick={toggleBookmark}
          className={`
            flex items-center gap-2 px-6 py-3 rounded-xl font-medium text-sm
            border transition-all
            ${bookmarked
              ? 'bg-accent-red/10 border-accent-red/30 text-accent-red hover:bg-accent-red/20'
              : 'bg-surface-card border-surface-border text-gray-300 hover:border-gray-500 hover:text-white'
            }
          `}
        >
          <Heart size={16} className={bookmarked ? 'fill-accent-red' : ''} />
          {bookmarked ? 'Bookmarked' : 'Bookmark this opportunity'}
        </button>
      </div>

      {/* Similar */}
      {opp.similar && opp.similar.length > 0 && (
        <section>
          <h2 className="text-base font-semibold text-white mb-4">Similar Opportunities</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {opp.similar.map(s => <OpportunityCard key={s.id} opportunity={s} />)}
          </div>
        </section>
      )}
    </div>
  );
}
