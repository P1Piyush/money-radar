'use client';

import { useEffect, useState } from 'react';
import { Settings, Check } from 'lucide-react';
import { getPreferences, savePreferences } from '@/lib/api';
import type { Preferences, RiskLevel } from '@/lib/api';

const ALL_CATEGORIES = ['Investment', 'Arbitrage', 'Freelance', 'Scheme', 'Trend'];
const RISK_LEVELS: RiskLevel[] = ['low', 'medium', 'high'];

export default function SettingsPage() {
  const [prefs,   setPrefs]   = useState<Preferences>({
    categories:    ['Investment', 'Freelance', 'Trend'],
    risk_appetite: 'medium',
    currency:      'INR',
  });
  const [loading, setLoading] = useState(true);
  const [saved,   setSaved]   = useState(false);

  useEffect(() => {
    getPreferences().then(p => {
      if (p) setPrefs(p);
      setLoading(false);
    });
  }, []);

  function toggleCategory(cat: string) {
    setPrefs(prev => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter(c => c !== cat)
        : [...prev.categories, cat],
    }));
    setSaved(false);
  }

  async function handleSave() {
    await savePreferences(prefs);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  if (loading) {
    return (
      <div className="max-w-lg mx-auto animate-pulse-slow space-y-4">
        <div className="h-8 w-40 rounded bg-surface-card" />
        <div className="h-40 rounded-xl bg-surface-card" />
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="flex items-center gap-2 text-xl font-bold text-white mb-8">
        <Settings size={20} className="text-accent-blue" />
        Preferences
      </h1>

      {/* Category preferences */}
      <section className="bg-surface-card border border-surface-border rounded-xl p-5 mb-4">
        <h2 className="text-sm font-semibold text-white mb-4">Categories to track</h2>
        <div className="space-y-2">
          {ALL_CATEGORIES.map(cat => {
            const checked = prefs.categories.includes(cat);
            return (
              <label
                key={cat}
                className="flex items-center gap-3 cursor-pointer group"
              >
                <div
                  onClick={() => toggleCategory(cat)}
                  className={`
                    w-5 h-5 rounded border-2 flex items-center justify-center transition-all shrink-0
                    ${checked
                      ? 'bg-accent-blue border-accent-blue'
                      : 'border-surface-border group-hover:border-gray-500'
                    }
                  `}
                >
                  {checked && <Check size={12} className="text-white" />}
                </div>
                <span className="text-sm text-gray-300 group-hover:text-white transition-colors">
                  {cat}
                </span>
              </label>
            );
          })}
        </div>
      </section>

      {/* Risk appetite */}
      <section className="bg-surface-card border border-surface-border rounded-xl p-5 mb-4">
        <h2 className="text-sm font-semibold text-white mb-4">Risk appetite</h2>
        <div className="flex gap-3">
          {RISK_LEVELS.map(level => {
            const active = prefs.risk_appetite === level;
            const color  = level === 'low' ? 'accent-green' : level === 'medium' ? 'accent-yellow' : 'accent-red';
            return (
              <button
                key={level}
                onClick={() => { setPrefs(p => ({ ...p, risk_appetite: level })); setSaved(false); }}
                className={`
                  flex-1 py-2.5 rounded-xl text-sm font-semibold capitalize border transition-all
                  ${active
                    ? `bg-${color}/15 border-${color}/40 text-${color}`
                    : 'bg-surface-hover border-surface-border text-gray-400 hover:text-white'
                  }
                `}
              >
                {level}
              </button>
            );
          })}
        </div>
      </section>

      {/* Currency */}
      <section className="bg-surface-card border border-surface-border rounded-xl p-5 mb-6">
        <h2 className="text-sm font-semibold text-white mb-4">Display currency</h2>
        <div className="flex gap-3">
          {(['INR', 'USD'] as const).map(cur => (
            <button
              key={cur}
              onClick={() => { setPrefs(p => ({ ...p, currency: cur })); setSaved(false); }}
              className={`
                flex-1 py-2.5 rounded-xl text-sm font-semibold border transition-all
                ${prefs.currency === cur
                  ? 'bg-accent-blue/15 border-accent-blue/40 text-accent-blue'
                  : 'bg-surface-hover border-surface-border text-gray-400 hover:text-white'
                }
              `}
            >
              {cur === 'INR' ? '₹ INR' : '$ USD'}
            </button>
          ))}
        </div>
      </section>

      <button
        onClick={handleSave}
        className={`
          w-full py-3 rounded-xl font-semibold text-sm transition-all
          ${saved
            ? 'bg-accent-green text-white border border-accent-green'
            : 'bg-accent-blue text-white hover:bg-accent-blue/90'
          }
        `}
      >
        {saved ? '✓ Saved' : 'Save preferences'}
      </button>
    </div>
  );
}
