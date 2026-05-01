import { pool } from '../db/connection.js';

/** Levenshtein distance between two strings */
function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  return dp[m][n];
}

/** Similarity as percentage (0–100) */
function similarity(a: string, b: string): number {
  const normalA = a.toLowerCase().trim();
  const normalB = b.toLowerCase().trim();
  if (normalA === normalB) return 100;
  if (normalA.includes(normalB) || normalB.includes(normalA)) return 85;
  const maxLen = Math.max(normalA.length, normalB.length);
  if (maxLen === 0) return 100;
  const dist = levenshtein(normalA, normalB);
  return Math.round((1 - dist / maxLen) * 100);
}

/** Returns true if the title is too similar (>70%) to any recent opportunity */
export function isDuplicate(title: string, existingTitles: string[]): boolean {
  for (const existing of existingTitles) {
    if (similarity(title, existing) > 70) {
      console.log(
        `[${new Date().toISOString()}] [Dedup] Skipping duplicate: "${title}" ≈ "${existing}"`,
      );
      return true;
    }
  }
  return false;
}

/** Fetch titles of opportunities created in the last 7 days */
export async function getRecentTitles(): Promise<string[]> {
  try {
    const [rows] = await pool.query<TitleRow[]>(
      `SELECT title FROM opportunities
       WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
       ORDER BY created_at DESC
       LIMIT 500`,
    );
    return rows.map(r => r.title);
  } catch (err) {
    console.error(`[${new Date().toISOString()}] [Dedup] Failed to fetch recent titles:`, err);
    return [];
  }
}

import type { RowDataPacket } from 'mysql2';
interface TitleRow extends RowDataPacket {
  title: string;
}
