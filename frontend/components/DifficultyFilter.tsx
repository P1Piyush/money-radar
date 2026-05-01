'use client';

import type { DifficultyLevel } from '@/lib/api';

const DIFFICULTIES: Array<{ value: DifficultyLevel | 'all'; label: string }> = [
  { value: 'all',    label: 'All' },
  { value: 'easy',   label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard',   label: 'Hard' },
  { value: 'expert', label: 'Expert' },
];

const COLOR: Record<string, string> = {
  all:    'text-gray-300 border-surface-border bg-surface-card',
  easy:   'text-accent-green  border-accent-green/30  bg-accent-green/10',
  medium: 'text-accent-yellow border-accent-yellow/30 bg-accent-yellow/10',
  hard:   'text-accent-orange border-accent-orange/30 bg-accent-orange/10',
  expert: 'text-accent-red    border-accent-red/30    bg-accent-red/10',
};

interface Props {
  selected:           (DifficultyLevel | 'all')[];
  onDifficultyChange: (difficulties: (DifficultyLevel | 'all')[]) => void;
}

export default function DifficultyFilter({ selected, onDifficultyChange }: Props) {
  function toggle(value: DifficultyLevel | 'all') {
    if (value === 'all') {
      onDifficultyChange(['all']);
      return;
    }
    const without = selected.filter(v => v !== 'all');
    const next    = without.includes(value)
      ? without.filter(v => v !== value)
      : [...without, value];
    onDifficultyChange(next.length === 0 ? ['all'] : next);
  }

  return (
    <div className="flex gap-2 flex-wrap">
      {DIFFICULTIES.map(({ value, label }) => {
        const isActive = selected.includes(value);
        return (
          <button
            key={value}
            onClick={() => toggle(value)}
            className={`
              px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150
              ${isActive
                ? `${COLOR[value]} opacity-100`
                : 'text-gray-500 border-surface-border bg-surface-card hover:text-gray-300'
              }
            `}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
