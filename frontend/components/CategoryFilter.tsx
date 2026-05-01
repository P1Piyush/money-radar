'use client';

const CATEGORIES = ['All', 'Investment', 'Arbitrage', 'Freelance', 'Scheme', 'Trend'] as const;

const ICONS: Record<string, string> = {
  All:        '⚡',
  Investment: '📈',
  Arbitrage:  '🔄',
  Freelance:  '💻',
  Scheme:     '🏛️',
  Trend:      '🔥',
};

interface Props {
  active:           string;
  onCategoryChange: (category: string) => void;
}

export default function CategoryFilter({ active, onCategoryChange }: Props) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
      {CATEGORIES.map(cat => {
        const isActive = active === cat;
        return (
          <button
            key={cat}
            onClick={() => onCategoryChange(cat)}
            className={`
              flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium
              whitespace-nowrap border transition-all duration-150 flex-shrink-0
              ${isActive
                ? 'bg-accent-blue text-white border-accent-blue shadow-lg shadow-accent-blue/20'
                : 'bg-surface-card text-gray-400 border-surface-border hover:text-white hover:border-gray-500'
              }
            `}
          >
            <span className="text-xs">{ICONS[cat]}</span>
            {cat}
          </button>
        );
      })}
    </div>
  );
}
