import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const requiredVars = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'] as const;
for (const v of requiredVars) {
  if (!process.env[v]) {
    throw new Error(`[DB] Missing required env var: ${v}`);
  }
}

export const pool = mysql.createPool({
  host:               process.env.DB_HOST!,
  port:               Number(process.env.DB_PORT ?? 3306),
  user:               process.env.DB_USER!,
  password:           process.env.DB_PASSWORD!,
  database:           process.env.DB_NAME!,
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
  enableKeepAlive:    true,
  keepAliveInitialDelay: 10000,
  timezone:           '+00:00',
});

export async function testConnection(): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.query('SELECT 1');
    console.log(`[${new Date().toISOString()}] [DB] Connection pool healthy`);
  } finally {
    conn.release();
  }
}
