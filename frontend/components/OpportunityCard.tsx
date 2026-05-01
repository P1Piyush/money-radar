'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Heart, Clock, Zap, TrendingUp } from 'lucide-react';
import type { Opportunity } from '@/lib/api';
import { bookmarkOpportunity, unbookmarkOpportunity, formatCurrency, timeAgo } from '@/lib/api';
import DifficultyBadge from './DifficultyBadge';
import SuccessBar      from './SuccessBar';

interface Props {
  opportunity:  Opportunity;
  isBookmarked?: boolean;
  onBookmarkChange?: (id: number, bookmarked: boolean) => void;
}

const QUADRANT_CONFIG = {
  goldmine:     { label: 'Goldmine',     className: 'text-accent-green  bg-accent-green/10  border-accent-green/25' },
  grind:        { label: 'Grind',        className: 'text-accent-yellow bg-accent-yellow/10 border-accent-yellow/25' },
  pocket_money: { label: 'Pocket Money', className: 'text-accent-blue   bg-accent-blue/10   border-accent-blue/25' },
  skip:         { label: 'Skip',         className: 'text-gray-400      bg-gray-800          border-gray-700' },
};

const CATEGORY_COLORS: Record<string, string> = {
  Investment: 'text-accent-purple bg-accent-purple/10 border-accent-purple/25',
  Arbitrage:  'text-accent-orange bg-accent-orange/10 border-accent-orange/25',
  Freelance:  'text-accent-blue   bg-accent-blue/10   border-accent-blue/25',
  Scheme:     'text-accent-green  bg-accent-green/10  border-accent-green/25',
  Trend:      'text-accent-yellow bg-accent-yellow/10 border-accent-yellow/25',
};

export default function OpportunityCard({ opportunity: opp, isBookmarked = false, onBookmarkChange }: Props) {
  const [bookmarked, setBookmarked] = useState(isBookmarked);
  const [loading,    setLoading]    = useState(false);

  const quadrantCfg  = QUADRANT_CONFIG[opp.quadrant]  ?? QUADRANT_CONFIG.grind;
  const categoryColor = CATEGORY_COLORS[opp.category] ?? 'text-gray-400 bg-gray-800 border-gray-700';

  async function toggleBookmark(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (loading) return;
    setLoading(true);
    try {
      if (bookmarked) {
        await unbookmarkOpportunity(opp.id);
        setBookmarked(false);
        onBookmarkChange?.(opp.id, false);
      } else {
        await bookmarkOpportunity(opp.id);
        setBookmarked(true);
        onBookmarkChange?.(opp.id, true);
      }
    } finally {
      setLoading(false);
    }
  }

  const whyNow = opp.why_now
    ? opp.why_now.length > 100
      ? opp.why_now.slice(0, 97) + '…'
      : opp.why_now
    : null;

  return (
    <Link href={`/opportunity/${opp.id}`} className="block group">
      <article className="
        relative h-full
        bg-surface-card border border-surface-border rounded-xl p-5
        transition-all duration-200
        group-hover:border-accent-blue/40 group-hover:bg-surface-hover
        group-hover:shadow-lg group-hover:shadow-accent-blue/5
        group-hover:-translate-y-0.5
      ">
        {/* Stale badge */}
        {opp.is_stale && (
          <div className="absolute top-3 right-10 text-[10px] text-gray-500 bg-gray-800 px-1.5 py-0.5 rounded-full border border-gray-700">
            Stale
          </div>
        )}

        {/* Bookmark button */}
        <button
          onClick={toggleBookmark}
          disabled={loading}
          className="absolute top-3 right-3 p-1.5 rounded-lg text-gray-500 hover:text-accent-red hover:bg-accent-red/10 transition-colors"
          aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark'}
        >
          <Heart
            size={16}
            className={bookmarked ? 'fill-accent-red text-accent-red' : ''}
          />
        </button>

        {/* Header row */}
        <div className="flex items-start gap-2 mb-3 pr-8">
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${categoryColor}`}>
            {opp.category}
          </span>
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${quadrantCfg.className}`}>
            {quadrantCfg.label}
          </span>
        </div>

        {/* Title */}
        <h3 className="text-sm font-semibold text-white leading-snug mb-3 line-clamp-2 group-hover:text-accent-blue transition-colors">
          {opp.title}
        </h3>

        {/* Earning range */}
        <div className="mb-3">
          <div className="flex items-baseline gap-1">
            <span className="text-base font-bold text-white">{formatCurrency(opp.min_earning, opp.currency)}</span>
            <span className="text-gray-500 text-xs">—</span>
            <span className="text-base font-bold text-accent-green">{formatCurrency(opp.max_earning, opp.currency)}</span>
            <span className="text-[11px] text-gray-400 ml-0.5">/mo</span>
          </div>
        </div>

        {/* Success bar */}
        <div className="mb-3">
          <SuccessBar percent={opp.success_percent} />
        </div>

        {/* Meta row */}
        <div className="flex items-center gap-3 mb-3 flex-wrap">
          <DifficultyBadge difficulty={opp.difficulty} />

          <span className="flex items-center gap-1 text-xs text-gray-400">
            <Clock size={11} />
            {opp.time_to_money}
          </span>

          {opp.capital_needed > 0 && (
            <span className="flex items-center gap-1 text-xs text-gray-400">
              <TrendingUp size={11} />
              {formatCurrency(opp.capital_needed, opp.currency)} capital
            </span>
          )}
        </div>

        {/* Why now */}
        {whyNow && (
          <p className="flex items-start gap-1.5 text-xs text-gray-400 leading-relaxed">
            <Zap size={11} className="text-accent-yellow mt-0.5 shrink-0" />
            {whyNow}
          </p>
        )}

        {/* Footer */}
        <div className="mt-3 pt-3 border-t border-surface-border flex justify-between items-center">
          <span className="text-[11px] text-gray-600">{timeAgo(opp.created_at)}</span>
          <span className="text-[11px] text-accent-blue opacity-0 group-hover:opacity-100 transition-opacity">
            View guide →
          </span>
        </div>
      </article>
    </Link>
  );
}
