interface Props {
  percent: number;
}

export default function SuccessBar({ percent }: Props) {
  const clamped = Math.max(0, Math.min(100, percent));

  const color =
    clamped < 40  ? 'bg-accent-red'
    : clamped < 70 ? 'bg-accent-yellow'
    :                'bg-accent-green';

  const textColor =
    clamped < 40  ? 'text-accent-red'
    : clamped < 70 ? 'text-accent-yellow'
    :                'text-accent-green';

  return (
    <div className="space-y-1">
      <div className="flex justify-between items-center">
        <span className="text-xs text-gray-400">Success rate</span>
        <span className={`text-xs font-bold ${textColor}`}>{clamped}%</span>
      </div>
      <div className="h-1.5 bg-surface-border rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
