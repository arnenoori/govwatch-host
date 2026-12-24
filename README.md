# GovWatch

Ask plain questions about the Department of Defense's daily contract announcements. The answer links back to the announcements it came from.

Live at [govwatch.vercel.app](https://govwatch.vercel.app).

## How it works

1. A scraper reads the announcement pages on defense.gov and splits each day into its branch sections (Navy, Army and so on).
2. Gemini turns each section into a vector, and Pinecone stores it with the date, the link and the first 1,000 characters.
3. A question becomes a vector too. The five closest sections go to Gemini, which answers from those alone.

The scraper runs when someone runs it. Nothing in this repo schedules it.

| Folder | What it is |
|---|---|
| `frontend/` | The site: Next.js and Tailwind, on Vercel |
| `backend/` | Search and scraper: FastAPI, on Render |

## Run the frontend

Needs Node.js 22.

```bash
cd frontend
npm install
npm run dev
```

It opens on http://localhost:3000 and searches the live backend. To use your own, change `API_BASE_URL` at the top of `frontend/lib/api.ts` to `http://localhost:8000`, and leave that change out of your commit.

## Run the backend

Needs Python 3.11 or later and [Poetry](https://python-poetry.org) 2 or later.

```bash
cd backend
poetry install
poetry run start
```

It runs on http://localhost:8000. Settings go in `backend/.env`:

| Name | For |
|---|---|
| `PINECONE_API_KEY` | Stored sections. The index is called `govwatch`. |
| `GEMINI_API_KEY` | Vectors and answers |
| `FRONTEND_URL` | The one site allowed to call the backend from a browser. Set it to `http://localhost:3000` for local work. |

Without the keys the server still starts, but searches fail.

`POST /contracts/search?query=...` takes a question of 3 to 500 characters. It allows 10 searches a minute per address and 60 in total.

## Fetch contracts

The last week:

```bash
poetry run python -m app.services.run_embeddings
```

A longer range, or everything again after changing the embedding model in `backend/app/config.py`. The dry run needs no keys and shows whether the site can be read. Both end with a list of any page they could not make sense of:

```bash
poetry run python -m app.services.backfill --from 2025-02-01 --dry-run
poetry run python -m app.services.backfill --from 2025-02-01
```

## Checks

`.github/workflows/checks.yml` runs these on every pull request:

```bash
cd frontend && npm run lint && npm test && npm run build
cd backend && poetry run pytest
```
