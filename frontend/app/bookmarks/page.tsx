'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bookmark, Compass } from 'lucide-react';
import { getBookmarks } from '@/lib/api';
import type { Opportunity } from '@/lib/api';
import OpportunityCard from '@/components/OpportunityCard';
import SkeletonCard    from '@/components/SkeletonCard';

export default function BookmarksPage() {
  const [bookmarks,  setBookmarks]  = useState<Opportunity[]>([]);
  const [loading,    setLoading]    = useState(true);

  useEffect(() => {
    getBookmarks().then(data => {
      setBookmarks(data);
      setLoading(false);
    });
  }, []);

  function handleUnbookmark(id: number, bookmarked: boolean) {
    if (!bookmarked) {
      setBookmarks(prev => prev.filter(b => b.id !== id));
    }
  }

  return (
    <div>
      <h1 className="flex items-center gap-2 text-xl font-bold text-white mb-6">
        <Bookmark size={20} className="text-accent-blue" />
        Bookmarks
      </h1>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : bookmarks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Compass size={40} className="text-gray-600 mb-4" />
          <p className="text-gray-400 font-medium">No bookmarks yet</p>
          <p className="text-gray-600 text-sm mt-1 mb-6">
            Save opportunities you want to revisit using the heart icon.
          </p>
          <Link
            href="/"
            className="px-5 py-2.5 bg-accent-blue text-white rounded-xl text-sm font-medium hover:bg-accent-blue/90 transition-colors"
          >
            Browse Opportunities
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {bookmarks.map(opp => (
            <OpportunityCard
              key={opp.id}
              opportunity={opp}
              isBookmarked
              onBookmarkChange={handleUnbookmark}
            />
          ))}
        </div>
      )}
    </div>
  );
}
