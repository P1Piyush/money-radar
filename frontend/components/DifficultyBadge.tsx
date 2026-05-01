import type { DifficultyLevel } from '@/lib/api';

interface Props {
  difficulty: DifficultyLevel;
}

const CONFIG: Record<DifficultyLevel, { label: string; className: string; icon: string }> = {
  easy:   { label: 'Easy',   className: 'bg-accent-green/15  text-accent-green  border-accent-green/30',  icon: '◆' },
  medium: { label: 'Medium', className: 'bg-accent-yellow/15 text-accent-yellow border-accent-yellow/30', icon: '◈' },
  hard:   { label: 'Hard',   className: 'bg-accent-orange/15 text-accent-orange border-accent-orange/30', icon: '◉' },
  expert: { label: 'Expert', className: 'bg-accent-red/15   text-accent-red    border-accent-red/30',    icon: '⬟' },
};

export default function DifficultyBadge({ difficulty }: Props) {
  const { label, className, icon } = CONFIG[difficulty] ?? CONFIG.medium;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${className}`}
    >
      <span className="text-[9px]">{icon}</span>
      {label}
    </span>
  );
}
