# MoneyRadar

AI-powered scanner that finds real money-making opportunities in India — refreshed every 6 hours.

## Tech Stack

- **Frontend**: Next.js 14, Tailwind CSS, TypeScript → Vercel
- **Backend**: Fastify, Node.js, TypeScript → Railway
- **Database**: MySQL → Railway
- **AI**: Google Gemini 2.0 Flash (`@google/generative-ai`)
- **Web Search**: Serper.dev API
- **Cron**: `node-cron` (inside Fastify, every 6 hours)

## Project Structure

```
moneyradar/
├── backend/
│   ├── src/
│   │   ├── agent/         # AI agents (market, arbitrage, skill, scheme, trend)
│   │   ├── db/            # MySQL pool + schema
│   │   ├── routes/        # Fastify route handlers
│   │   ├── types/         # Shared TypeScript interfaces
│   │   └── index.ts       # Entry point
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── app/               # Next.js App Router pages
    ├── components/        # Reusable UI components
    ├── lib/api.ts         # Typed fetch wrapper
    ├── .env.local.example
    └── package.json
```

## Prerequisites

- Node.js 20+
- MySQL 8+ instance (Railway or local)
- Gemini API key: https://aistudio.google.com/app/apikey
- Serper API key: https://serper.dev

## Getting API Keys

### Gemini API (Google AI)
1. Go to https://aistudio.google.com/app/apikey
2. Click "Create API key"
3. Copy the key → paste into `backend/.env` as `GEMINI_API_KEY`

### Serper.dev
1. Sign up at https://serper.dev
2. Go to Dashboard → API Key
3. Copy the key → paste into `backend/.env` as `SERPER_API_KEY`

## Local Development

### 1. Clone the repo

```bash
git clone https://github.com/your-username/moneyradar.git
cd moneyradar
```

### 2. Backend setup

```bash
cd backend
npm install

# Copy env and fill in values
cp .env.example .env
# Edit .env with your API keys and DB credentials

# Run schema against your MySQL instance
mysql -h HOST -u USER -p < src/db/schema.sql

# Start dev server (auto-restarts on changes)
npm run dev
```

Backend runs on `http://localhost:3001`

### 3. Frontend setup

```bash
cd ../frontend
npm install

# Copy env
cp .env.local.example .env.local
# NEXT_PUBLIC_API_URL=http://localhost:3001  (already set)

npm run dev
```

Frontend runs on `http://localhost:3000`

### 4. Trigger first scan (dev)

```bash
curl -X POST http://localhost:3001/api/admin/run-agent
```

Watch Railway/terminal logs — scan takes ~2-3 minutes.

## Deployment

### Railway (Backend + MySQL)

1. Create a Railway project at https://railway.app
2. Add a **MySQL** plugin — copy the connection string
3. Add a **Node.js** service, connect your GitHub repo, set root to `/backend`
4. Set environment variables in Railway:
   ```
   GEMINI_API_KEY=your_key
   SERPER_API_KEY=your_key
   DB_HOST=...      (from Railway MySQL)
   DB_PORT=3306
   DB_USER=...
   DB_PASSWORD=...
   DB_NAME=money_radar
   PORT=3001
   FRONTEND_URL=https://your-app.vercel.app
   CRON_SCHEDULE=0 */6 * * *
   NODE_ENV=production
   ```
5. In Railway shell: `mysql -h HOST -u USER -p money_radar < src/db/schema.sql`
6. Deploy — Railway auto-detects `npm start` from package.json

### Vercel (Frontend)

1. Import repo at https://vercel.com/new
2. Set **Root Directory** to `frontend`
3. Add environment variable:
   ```
   NEXT_PUBLIC_API_URL=https://your-backend.railway.app
   ```
4. Deploy

## API Reference

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/opportunities` | Paginated list with filters |
| GET | `/api/opportunities/:id` | Full detail + steps, sources, score |
| GET | `/api/opportunities/new-count?since=` | Count of new since timestamp |
| GET | `/api/opportunities/stats` | Category counts + last scan time |
| POST | `/api/bookmarks/:id` | Bookmark |
| DELETE | `/api/bookmarks/:id` | Unbookmark |
| GET | `/api/bookmarks` | All bookmarks |
| POST | `/api/seen/:id` | Mark as seen |
| GET | `/api/preferences` | Get preferences |
| POST | `/api/preferences` | Save preferences |
| GET | `/api/health` | Health check |
| POST | `/api/admin/run-agent` | Manual trigger (dev only) |
| GET | `/api/admin/agent-runs` | Last 10 run logs |

## How It Works

1. Every 6 hours, 5 AI agents run in parallel
2. Each agent searches Serper.dev with category-specific queries + free APIs (NSE, Reddit, RBI, Google Trends)
3. Search results are sent to Gemini 2.0 Flash for structured analysis
4. Each opportunity is deduplicated (Levenshtein similarity), scored (5-factor formula), and saved
5. Opportunities older than 72h are marked stale
6. Frontend polls the API and displays results with filters
