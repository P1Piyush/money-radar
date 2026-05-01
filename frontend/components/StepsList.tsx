'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { OpportunityStep } from '@/lib/api';

interface Props {
  steps: OpportunityStep[];
}

export default function StepsList({ steps }: Props) {
  const [expanded, setExpanded] = useState<number[]>([]);

  const sorted = [...steps].sort((a, b) => a.step_number - b.step_number);

  function toggle(id: number) {
    setExpanded(prev =>
      prev.includes(id) ? prev.filter(v => v !== id) : [...prev, id],
    );
  }

  if (sorted.length === 0) {
    return <p className="text-gray-500 text-sm">No steps available.</p>;
  }

  return (
    <ol className="space-y-3">
      {sorted.map(step => {
        const isOpen = expanded.includes(step.id ?? step.step_number);
        return (
          <li key={step.id ?? step.step_number}>
            <button
              className="w-full flex items-start gap-3 text-left group"
              onClick={() => toggle(step.id ?? step.step_number)}
            >
              {/* Step number circle */}
              <span className="
                shrink-0 w-7 h-7 rounded-full
                flex items-center justify-center
                text-xs font-bold
                bg-accent-blue/15 text-accent-blue border border-accent-blue/30
                group-hover:bg-accent-blue group-hover:text-white transition-colors mt-0.5
              ">
                {step.step_number}
              </span>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white text-sm leading-snug">
                    {step.title}
                  </span>
                  <span className="shrink-0 text-gray-500 group-hover:text-gray-300 transition-colors">
                    {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </span>
                </div>

                {isOpen && (
                  <p className="mt-2 text-sm text-gray-400 leading-relaxed">
                    {step.description}
                  </p>
                )}
              </div>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
