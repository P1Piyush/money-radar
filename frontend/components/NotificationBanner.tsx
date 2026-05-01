'use client';

import { useEffect, useState } from 'react';
import { Zap, X } from 'lucide-react';
import { getNewCount } from '@/lib/api';

const STORAGE_KEY = 'moneyradar_last_visit';

export default function NotificationBanner() {
  const [count,    setCount]   = useState(0);
  const [visible,  setVisible] = useState(false);

  useEffect(() => {
    const lastVisit = localStorage.getItem(STORAGE_KEY) ?? new Date(0).toISOString();

    getNewCount(lastVisit).then(n => {
      if (n > 0) {
        setCount(n);
        setVisible(true);
      }
    });

    // Update last visit timestamp
    localStorage.setItem(STORAGE_KEY, new Date().toISOString());
  }, []);

  if (!visible) return null;

  return (
    <div className="
      flex items-center justify-between gap-3
      bg-accent-green/10 border border-accent-green/30
      text-accent-green text-sm font-medium
      px-4 py-2.5 rounded-xl mb-4
    ">
      <span className="flex items-center gap-2">
        <Zap size={15} className="shrink-0" />
        {count} new {count === 1 ? 'opportunity' : 'opportunities'} since your last visit
      </span>
      <button
        onClick={() => setVisible(false)}
        className="text-accent-green/60 hover:text-accent-green transition-colors"
        aria-label="Dismiss"
      >
        <X size={14} />
      </button>
    </div>
  );
}
