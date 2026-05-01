'use client';

import { ArrowUpDown } from 'lucide-react';

const OPTIONS = [
  { value: 'newest',  label: 'Newest' },
  { value: 'success', label: 'Highest Success %' },
  { value: 'earning', label: 'Highest Earning' },
  { value: 'capital', label: 'Lowest Capital' },
] as const;

type SortValue = typeof OPTIONS[number]['value'];

interface Props {
  sort:         SortValue;
  onSortChange: (sort: SortValue) => void;
}

export default function SortBar({ sort, onSortChange }: Props) {
  return (
    <div className="flex items-center gap-2">
      <ArrowUpDown size={14} className="text-gray-500 shrink-0" />
      <select
        value={sort}
        onChange={e => onSortChange(e.target.value as SortValue)}
        className="
          bg-surface-card border border-surface-border text-gray-300 text-sm
          rounded-lg px-3 py-1.5 outline-none
          hover:border-gray-500 focus:border-accent-blue transition-colors
          cursor-pointer
        "
      >
        {OPTIONS.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}
