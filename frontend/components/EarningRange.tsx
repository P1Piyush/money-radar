import { formatCurrency } from '@/lib/api';

interface Props {
  min:      number;
  max:      number;
  currency: string;
}

export default function EarningRange({ min, max, currency }: Props) {
  return (
    <div className="flex items-baseline gap-1">
      <span className="text-lg font-bold text-white">{formatCurrency(min, currency)}</span>
      <span className="text-gray-500 text-sm">—</span>
      <span className="text-lg font-bold text-accent-green">{formatCurrency(max, currency)}</span>
      <span className="text-xs text-gray-400 ml-0.5">/mo</span>
    </div>
  );
}
