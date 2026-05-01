import type { Metadata } from 'next';
import Link from 'next/link';
import { Radar, Bookmark, Settings } from 'lucide-react';
import './globals.css';

export const metadata: Metadata = {
  title:       'MoneyRadar — Real Money-Making Opportunities',
  description: 'AI-powered scanner that finds real, actionable money-making opportunities in India — with difficulty, success rate, and step-by-step guides.',
  keywords:    ['money making', 'side hustle', 'India', 'investment', 'freelance', 'opportunities'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#080b10]">
        {/* Nav */}
        <header className="sticky top-0 z-40 border-b border-surface-border bg-[#080b10]/90 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 font-bold text-white">
              <Radar size={20} className="text-accent-blue" />
              <span>MoneyRadar</span>
            </Link>

            <nav className="flex items-center gap-1">
              <Link
                href="/bookmarks"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-surface-hover text-sm transition-colors"
              >
                <Bookmark size={15} />
                <span className="hidden sm:inline">Bookmarks</span>
              </Link>
              <Link
                href="/settings"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-surface-hover text-sm transition-colors"
              >
                <Settings size={15} />
                <span className="hidden sm:inline">Settings</span>
              </Link>
            </nav>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 py-6">
          {children}
        </main>

        <footer className="border-t border-surface-border mt-16 py-6 text-center text-xs text-gray-600">
          MoneyRadar — Opportunities refreshed every 6 hours via AI
        </footer>
      </body>
    </html>
  );
}
