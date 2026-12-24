# GovWatch audit, 24 December 2026

The live site (https://govwatch.vercel.app, linked from arne.ai/projects/govwatch) loads quickly, but its one feature is almost certainly dead: Google has shut down both AI models that search calls. The repo still installs, builds and lints, on a Next.js version with known critical security holes. What matters most is getting search working again, patching Next.js, and fixing the results and error screens, which look broken on a phone.

## Ranked table

Screenshots are in `pr-shots/before/`. They show a local production build with made-up search answers.

| # | Area | What is wrong, with evidence | Fix | What the user gets | Size | Risk | Files touched | Needs row |
|---|---|---|---|---|---|---|---|---|
| 1 | Search | Search calls `text-embedding-004` (shut down 14 Jan 2026) and `gemini-2.0-flash` (shut down 1 Jun 2026): `backend/app/services/embeddings.py:25`, `:293`, `:402`. Dates are from [Google's list](https://aistudio.google.com/docs/deprecations). I did not run a live search. | Move to `gemini-embedding-2` and `gemini-3.6-flash`, with names in one config place. Old and new vectors cannot be mixed, so write to a new Pinecone namespace and add a backfill command. **Needs the Mac:** keys, the backfill, then the deploy. | Search answers again | M | high | `embeddings.py`, `config.py`, `run_embeddings.py`, `contracts.py` | – |
| 2 | Security | `next` 15.1.7 (`frontend/package.json`) is in range for a critical remote code execution hole in the App Router ([GHSA-9qr9-h5gf-34mp](https://github.com/advisories/GHSA-9qr9-h5gf-34mp), fixed in 15.1.9). `npm audit --omit=dev`: 13 packages, 2 critical, 8 high. | `next` and `eslint-config-next` to 15.5.31 (9 days old), latest React 19 at least 7 days old, then `npm audit fix`. Leave Next 16 and Tailwind 4 alone. | A site that is safe to leave online | S | low | `frontend/package.json`, `package-lock.json` | – |
| 3 | Security | Answers go into the page as raw HTML: `frontend/components/search-results.tsx:122`, `:137`. An `<img onerror>` in a test answer ran its script. The answer is built from scraped pages and the visitor's question. | Render the answer as React elements. Keep green dollar amounts, bold text and dates. | No injected code | S | low | `search-results.tsx` | – |
| 4 | Security | `GET /contracts/test/process-embeddings` is public on the live server (in its `/openapi.json`) and starts a full scrape and embedding run. Its own comment says "Remove this in production" (`backend/app/routes/contracts.py:157`). Search has no length cap (60,000 characters accepted) or rate limit. | Remove the route; `python -m app.services.run_embeddings` does the same job. Cap questions at 500 characters and add a simple per-address limit. | Strangers cannot run up the Gemini bill | S | medium: check that no outside scheduler calls the route | `contracts.py`, `main.py` | – |
| 5 | Interface | Failures show server internals: `API error: 500 - {"detail":"404 NOT_FOUND…` (`error-server-phone.png`), and "CORS policies might be blocking the request" (`error-connection-phone.png`). A 2-letter question returns 500 instead of 400, because `contracts.py:180` catches its own error. | One plain error beside the search box with a "Try again" button. Return correct status codes and keep details in the server log. | An error people understand and can act on | S | low | `page.tsx`, `search-results.tsx`, `lib/api.ts`, `contracts.py` | – |
| 6 | Interface | Results overflow the phone: the page becomes 445 px wide on a 390 px screen (`results-phone.png`). A sentence before a bullet list is broken into fake bullets with stray `**` (`search-results.tsx:116`). | Let result cards shrink. Parse line by line, with a small test. Sources become a plain list: branch, date, link. | Readable answers on a phone | S | low | `search-results.tsx` | 3 |
| 7 | Interface | After the first search, the box is rebuilt on every keystroke (`frontend/app/page.tsx:67` defines a component inside the page). Typing `abc` at the start of "Navy contracts" gave `aNavy contractsbc`. | One search box component for every state. | Editing a question works | S | low | `page.tsx`, `placeholders-and-vanish-input.tsx` | – |
| 8 | Speed | The sleeping backend gave no reply in 90 s, then answered in 0.6 s once awake (one observation). The page shows a small spinner with no explanation, timeout or cancel (`loading-phone.png`, `lib/api.ts:23`). | Wake the server when the page opens. After 5 s say it is starting up. Add cancel, and a timeout with retry. A paid always-on server is Arne's choice. | Visitors know why they are waiting | S | low | `lib/api.ts`, `page.tsx`, `search-results.tsx` | 5, 7 |
| 9 | Honesty | "Recent Large Contracts" is five hand-typed rows from February 2024 with no source (`page.tsx:211-257`). I could not confirm them. On a phone the Value column is cut off (`home-phone.png`; table 415 px in a 356 px box). | Keep the section, with real awards from saved announcements, each linked to its source and dated. If none can be checked, label the rows as examples. Stack rows on phones. | Numbers that can be trusted and seen | M | low | `page.tsx`, one data file | – |
| 10 | Interface | Looks unfinished: the search row sits left under a centred heading (`home-desktop.png`), nearly everything is green, there are stacked gradients and glows, the loading card is a different width from the results, and the 404 page is white and unbranded (`404-phone.png`). | Redesign home, results, About and 404 on one shared header and footer. Search is the one bright thing. Keep the name, green on near-black, serif heading, shield, typed examples and contracts table. | A page that looks finished from arne.ai | L | medium | `app/*`, `components/*`, `globals.css`, `tailwind.config.ts` | 3, 5, 6, 7, 9 |
| 11 | Access | The search input has no label, its focus ring is 20% green, and About/Home are buttons nested in links (`page.tsx:122`). Results are not announced to screen readers. The typed example never stops: 354 placeholder updates in 5 s while idle. | Label, clear focus ring, real links, live region. Type each example once then rest, stop on focus, respect reduced motion. | Works by keyboard and screen reader, calm when idle | S | low | `page.tsx`, `about/page.tsx`, search box | 7 |
| 12 | Data | The scraper loses text. When a heading appears twice on a page, the second replaces the first (`scraper.py:130`), and "Sept. 4, 2025" becomes "Unknown Date" (`scraper.py:82`). Both reproduced. Requests have no timeout (`scraper.py:50`, `contracts.py:50`). | Append to repeated headings, accept "Sept.", add timeouts and three small tests. Do it before the backfill in row 1. | Fewer missing awards and dates | S | low | `scraper.py`, `contracts.py`, new test file | – |
| 13 | Speed | Each search lists all Pinecone indexes first, only to log them (`embeddings.py:39`), and logs the first 5 characters of the key (`:34`). Blocking calls inside `async` make searches queue: with 0.3 s fake services, one took 1.2 s and four together took 4.8 s. | Connect once, drop the listing and key logging, use the async Gemini client, add timeouts. | One less network trip, and no queue behind other visitors | S | medium | `embeddings.py` | 1 |
| 14 | Checks and packages | There is no CI and there are no tests. Backend packages have known holes too (starlette 7, urllib3 8, requests 2). The backend cannot be imported without real-looking keys (`embeddings.py:15`). | One short workflow: frontend lint and build, backend import and tests, with caching. Create clients on first use. Update the backend lock file within working ranges. | Breakage is caught before it goes live | M | medium | `.github/workflows/ci.yml`, `pyproject.toml`, `poetry.lock`, `embeddings.py` | 1, 2, 12 |
| 15 | Code and docs | Dead: `hyper-text`, `button-shiny`, `input`, `searchContracts`, the commented-out stats cards, five starter SVGs, `search_with_gemini_stream`, `backend/package-lock.json`, a committed log file, and packages `motion`, `framer-motion`, `google`. Docs are wrong in the places listed below. | Delete the dead code, make the API address setting real, and cut three READMEs to one. | Easier to change | M | low | listed files, READMEs, `lib/api.ts` | 10, 13 |

Suggested order: 2, 3, 7, 6, 5, 4, 12, 1, then 8, 9, 11, 10, 13, 14, 15. Row 1 has the most value but cannot finish without the Mac.

## Speed numbers

Median of 5 cold loads: 390 px wide, 4x slower processor, 1.6 Mbps, 150 ms delay. JavaScript, CSS and font sizes are compressed KB.

| Page | First byte | Largest paint | Layout shift | JavaScript | CSS | Fonts |
|---|---|---|---|---|---|---|
| Local `/` | 152 ms | 716 ms | 0.018 | 126 | 6 | 62 |
| Local `/about` | 152 ms | 680 ms | 0.027 | 126 | 6 | 62 |
| Live `/` | 234 ms | 792 ms | 0.018 | 131 | 7 | 63 |
| Live `/about` | 231 ms | 1,828 ms | 0.027 | 131 | 7 | 63 |

`audit-scripts/` holds the measuring and screenshot scripts, for the "after" numbers. It lives only on this branch.

## Docs against code

| The docs say | The code says | True |
|---|---|---|
| "set the `NEXT_PUBLIC_API_URL` environment variable" (`README.md`, `frontend/README.md`) | `const API_BASE_URL = 'https://govwatch.onrender.com'` (`lib/api.ts:2`) | Code. The setting does nothing, so local development calls the live server. |
| "`POST /contracts/cron/weekly-embeddings`" (`backend/README.md`) | No such route here or on the live server | Code |
| "Regular scraping" (`README.md`, About page) | No schedule in the repo; there is only a command to run by hand | Code, unless a schedule is set up on Render |
| "`![GovWatch Logo](frontend/public/logo.png)`" (`README.md`) | No such file | Code |
| "see the LICENSE file" (`README.md`) | No such file, now or in history | Code |
| "Node.js 18.x+" (`README.md`) | Next 15.1.7 needs 18.18 or later | Code |
| "will connect to our FastAPI backend" (`frontend/README.md`) | It already does | Code |

## Already good

- Clean install, production build and lint all pass on Node 22. The backend installs on Python 3.13 and starts with placeholder keys.
- Both pages are static and paint quickly. Speed work on the frontend is not worth a row of its own.
- The live backend accepts requests from both `govwatch.vercel.app` and `govwatch.xyz`.
- Splitting pages by branch heading and using stable record ids are sound. Arne's project page explains both, so keep them.
- A search for common key formats across all history found none.
- There are no open pull requests, so nothing here overlaps other work.

## Could not check

- **A real search.** It would use production keys. Row 1 rests on Google's shutdown dates, not on a failure I saw.
- **What is in Pinecone**, and how recent it is.
- **The scraper against the real site.** Both defense.gov and war.gov refused this machine (403). The backfill may hit the same block.
- **Render and Vercel settings.** Vercel has deployed this repo's `main` before (last on 23 March 2025), so assume a merge goes live. The GitHub link on arne.ai points to `arush-mehrotra/govwatch`; I did not check which repo Render uses.
- **`govwatch.xyz`** does not exist in DNS any more. It is still the backend's default allowed address (`main.py:11`); whether to renew it is Arne's call.
- **Light mode.** The site has only a dark theme.
- **CI run times.** There are no workflows and no runs.
