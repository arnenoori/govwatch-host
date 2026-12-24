const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "https://govwatch.onrender.com").replace(/\/+$/, "")

// The server sleeps when nobody uses it and can take well over a minute to start
const TIMEOUT_MS = 150_000

export interface Source {
  contract_url?: string
  date?: string
  section?: string
}

export interface SearchResponse {
  answer: string
  sources?: Source[]
}

export type SearchFailure = "unreachable" | "tooSlow" | "tooMany" | "badQuestion" | "unavailable"

export class SearchError extends Error {
  constructor(readonly failure: SearchFailure) {
    super(failure)
    this.name = "SearchError"
  }
}

// Starts the sleeping server while the visitor is still typing. Nothing depends on the reply.
export function wakeServer() {
  fetch(API_BASE_URL, { mode: "no-cors" }).catch(() => {})
}

// Aborting `search` cancels it. Running out of time aborts it too, with the reason to show.
export async function searchContracts(query: string, search: AbortController): Promise<SearchResponse> {
  const { signal } = search
  const timer = setTimeout(() => search.abort(new SearchError("tooSlow")), TIMEOUT_MS)
  try {
    const response = await fetch(`${API_BASE_URL}/contracts/search?query=${encodeURIComponent(query)}`, {
      method: "POST",
      signal,
    }).catch(() => {
      signal.throwIfAborted()
      // The browser gives the same error for no network, a stopped server and a blocked request
      throw new SearchError("unreachable")
    })
    if (response.status === 429) throw new SearchError("tooMany")
    if (response.status === 400 || response.status === 422) throw new SearchError("badQuestion")
    if (!response.ok) throw new SearchError("unavailable")

    const body: SearchResponse | null = await response.json().catch(() => null)
    signal.throwIfAborted()
    if (!body || typeof body !== "object") throw new SearchError("unavailable")
    // The server sends null when the model gives no answer. The sources still help.
    return { ...body, answer: body.answer ?? "" }
  } finally {
    clearTimeout(timer)
  }
}
