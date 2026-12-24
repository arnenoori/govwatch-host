"use client"

import { useEffect, useRef, useState } from "react"
import { SearchBox } from "@/components/search-box"
import { SearchErrorNotice } from "@/components/search-error"
import { SearchResults } from "@/components/search-results"
import { SearchWaiting } from "@/components/search-waiting"
import { searchContracts, SearchError, wakeServer, type SearchFailure, type SearchResponse } from "@/lib/api"

const EXAMPLE_QUESTIONS = [
  "Show me contracts over $10M in California last year",
  "Which contractors received the most funding in 2023?",
  "Find missile defense systems contracts",
  "Search for Navy contracts awarded to small businesses",
  "Show me aircraft procurement contracts since 2020",
]

const SLOW_AFTER_MS = 5000

export function Search() {
  const [searchValue, setSearchValue] = useState("")
  const [result, setResult] = useState<SearchResponse | null>(null)
  const [lastQuestion, setLastQuestion] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isSlow, setIsSlow] = useState(false)
  const [wasCancelled, setWasCancelled] = useState(false)
  const [error, setError] = useState<SearchFailure | null>(null)

  const submitRef = useRef<HTMLButtonElement>(null)
  const running = useRef<AbortController | null>(null)

  useEffect(() => {
    wakeServer()
    return () => running.current?.abort()
  }, [])

  const runSearch = async (question: string) => {
    const query = question.trim()
    if (!query) return

    setLastQuestion(query)
    setResult(null)
    setWasCancelled(false)
    if (query.length < 3 || query.length > 500) {
      setError("badQuestion")
      return
    }

    const search = new AbortController()
    running.current = search
    setIsLoading(true)
    setError(null)
    setIsSlow(false)
    const slowTimer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS)
    try {
      setResult(await searchContracts(query, search))
    } catch (err) {
      if (err instanceof SearchError) setError(err.failure)
      else if (!search.signal.aborted) setError("unavailable")
    } finally {
      clearTimeout(slowTimer)
      setIsLoading(false)
    }
  }

  // Cancel and "Try again" go away when pressed, so both hand their keyboard focus to the search button
  const cancel = () => {
    submitRef.current?.focus()
    running.current?.abort()
    setWasCancelled(true)
  }

  const retry = () => {
    submitRef.current?.focus()
    // Ask what the box says now: it may have been edited since the error
    runSearch(searchValue.trim() || lastQuestion)
  }

  const sourceCount = result?.sources?.length ?? 0
  const waitingText = isSlow
    ? "The search server may be starting up. That can take a minute or two."
    : "Reading the announcements"
  const status = isLoading
    ? waitingText
    : result
      ? `Answer ready, ${sourceCount} ${sourceCount === 1 ? "source" : "sources"}`
      : wasCancelled
        ? "Search cancelled"
        : ""

  return (
    <div>
      <SearchBox
        value={searchValue}
        onChange={setSearchValue}
        onSubmit={() => runSearch(searchValue)}
        submitRef={submitRef}
        isLoading={isLoading}
        examples={EXAMPLE_QUESTIONS}
      />
      {/* Always on the page, so screen readers notice when its text changes */}
      <p role="status" className="sr-only">{status}</p>
      {error && <SearchErrorNotice failure={error} onRetry={retry} />}
      {isLoading && <SearchWaiting text={waitingText} onCancel={cancel} />}
      {result && <SearchResults result={result} />}
    </div>
  )
}
