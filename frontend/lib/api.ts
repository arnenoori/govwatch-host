const API_BASE_URL = "https://govwatch.onrender.com"

export interface Source {
  contract_url?: string
  date?: string
  section?: string
}

export interface SearchResponse {
  answer: string
  sources?: Source[]
}

export type SearchFailure = "unreachable" | "tooMany" | "badQuestion" | "unavailable"

export class SearchError extends Error {
  constructor(readonly failure: SearchFailure) {
    super(failure)
    this.name = "SearchError"
  }
}

export async function searchContracts(query: string): Promise<SearchResponse> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/contracts/search?query=${encodeURIComponent(query)}`, { method: "POST" })
  } catch {
    // The browser gives the same error for no network, a stopped server and a blocked request
    throw new SearchError("unreachable")
  }
  if (response.status === 429) throw new SearchError("tooMany")
  if (response.status === 400 || response.status === 422) throw new SearchError("badQuestion")
  if (!response.ok) throw new SearchError("unavailable")
  const body: SearchResponse | null = await response.json().catch(() => null)
  if (!body || typeof body !== "object") throw new SearchError("unavailable")
  // The server sends null when the model gives no answer. The sources still help.
  return { ...body, answer: body.answer ?? "" }
}
