const API_BASE_URL = "https://govwatch.onrender.com"

interface Source {
  contract_url?: string
  date?: string
  section?: string
}

interface SearchResponse {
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

async function requestSearch(query: string): Promise<SearchResponse> {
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
  try {
    return (await response.json()) as SearchResponse
  } catch {
    throw new SearchError("unavailable")
  }
}

// The answer and its sources, as the text stream SearchResults reads
export async function searchContractsStream(query: string): Promise<ReadableStream<Uint8Array>> {
  const { answer, sources: found } = await requestSearch(query)
  const sources = found ?? []

  let text = answer || "No answer provided"
  if (sources.length > 0) {
    text += "\n\n--- Sources ---\n"
    sources.forEach((source, index) => {
      text += `\n${index + 1}. ${source.contract_url || "Unknown source"} (${source.date || "Unknown date"})`
      if (source.section) text += ` - ${source.section}`
    })
  }

  const { readable, writable } = new TransformStream()
  const writer = writable.getWriter()
  writer.write(new TextEncoder().encode(text))
  writer.close()
  return readable
}
