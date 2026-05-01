'use client';

import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, SearchX } from 'lucide-react';
import { getOpportunities, getStats, timeAgo } from '@/lib/api';
import type { Opportunity, Stats } from '@/lib/api';
import OpportunityCard    from '@/components/OpportunityCard';
import CategoryFilter     from '@/components/CategoryFilter';
import DifficultyFilter   from '@/components/DifficultyFilter';
import SortBar            from '@/components/SortBar';
import NotificationBanner from '@/components/NotificationBanner';
import SkeletonCard       from '@/components/SkeletonCard';
import type { DifficultyLevel } from '@/lib/api';

const PAGE_SIZE = 12;

export default function HomePage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [total,         setTotal]         = useState(0);
  const [hasNextPage,   setHasNextPage]   = useState(false);
  const [page,          setPage]          = useState(1);
  const [loading,       setLoading]       = useState(true);
  const [loadingMore,   setLoadingMore]   = useState(false);
  const [stats,         setStats]         = useState<Stats | null>(null);

  const [category,    setCategory]    = useState('All');
  const [difficulties, setDifficulties] = useState<(DifficultyLevel | 'all')[]>(['all']);
  const [sort,         setSort]         = useState<'newest' | 'success' | 'earning' | 'capital'>('newest');

  // `currentPage` is passed in so `page` state is NOT in the dependency array —
  // this prevents the callback from being recreated on every "load more" click.
  const fetchOpportunities = useCallback(async (reset: boolean, currentPage: number) => {
    if (reset) setLoading(true);
    else       setLoadingMore(true);

    const filters: Parameters<typeof getOpportunities>[0] = {
      page:  currentPage,
      limit: PAGE_SIZE,
      sort,
    };
    if (category !== 'All') filters.category = category;
    if (!difficulties.includes('all') && difficulties.length > 0) {
      filters.difficulty = difficulties[0];
    }

    const result = await getOpportunities(filters);

    if (reset) {
      setOpportunities(result.opportunities);
      setPage(1);
    } else {
      setOpportunities(prev => [...prev, ...result.opportunities]);
      setPage(currentPage);
    }

    setTotal(result.total);
    setHasNextPage(result.hasNextPage);
    setLoading(false);
    setLoadingMore(false);
  }, [category, difficulties, sort]); // `page` intentionally excluded — passed as arg instead

  // Initial load + filter changes
  useEffect(() => {
    void fetchOpportunities(true, 1);
  }, [fetchOpportunities]);

  // Stats
  useEffect(() => {
    getStats().then(s => setStats(s));
  }, []);

  return (
    <>
      <NotificationBanner />

      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-2xl font-bold text-white">
            Money-Making Opportunities
          </h1>
          {stats?.lastRun && (
            <span className="flex items-center gap-1.5 text-xs text-gray-500">
              <RefreshCw size={11} />
              Last scan {timeAgo(stats.lastRun)}
            </span>
          )}
        </div>
        <p className="text-sm text-gray-400">
          {total > 0 ? `${total} opportunities found` : 'AI-powered scanning in progress…'}
        </p>
      </div>

      {/* Filters */}
      <div className="space-y-3 mb-6">
        <CategoryFilter active={category} onCategoryChange={cat => { setCategory(cat); }} />

        <div className="flex items-center gap-4 flex-wrap">
          <DifficultyFilter
            selected={difficulties}
            onDifficultyChange={setDifficulties}
          />
          <div className="ml-auto">
            <SortBar sort={sort} onSortChange={setSort} />
          </div>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: PAGE_SIZE }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : opportunities.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <SearchX size={40} className="text-gray-600 mb-4" />
          <p className="text-gray-400 font-medium">No opportunities found</p>
          <p className="text-gray-600 text-sm mt-1">
            Try changing your filters or check back in a few hours after the next scan.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {opportunities.map(opp => (
              <OpportunityCard key={opp.id} opportunity={opp} />
            ))}
          </div>

          {hasNextPage && (
            <div className="mt-8 flex justify-center">
              <button
                onClick={() => fetchOpportunities(false, page + 1)}
                disabled={loadingMore}
                className="
                  px-6 py-2.5 rounded-xl text-sm font-medium
                  bg-surface-card border border-surface-border
                  text-gray-300 hover:text-white hover:border-gray-500
                  disabled:opacity-50 disabled:cursor-not-allowed
                  transition-all
                "
              >
                {loadingMore ? 'Loading…' : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
