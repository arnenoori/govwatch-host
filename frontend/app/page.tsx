"use client"

import { ContractsTable } from "@/components/contracts-table"
import { Shield } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { SearchBox } from "@/components/search-box"
import { ButtonAbout } from "@/components/ui/button-about"
import { SearchResults } from "@/components/search-results"
import { SearchWaiting } from "@/components/search-waiting"
import { SearchErrorNotice } from "@/components/search-error"
import { searchContracts, SearchError, wakeServer, type SearchFailure, type SearchResponse } from "@/lib/api"

// Uncomment these imports if you re-enable the stats cards
// import { Button } from "@/components/ui/button"
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
// import { BarChart3, Building2, DollarSign, FileText } from "lucide-react"

const EXAMPLE_QUESTIONS = [
  "Show me contracts over $10M in California last year",
  "Which contractors received the most funding in 2023?",
  "Find missile defense systems contracts",
  "Search for Navy contracts awarded to small businesses",
  "Show me aircraft procurement contracts since 2020",
]

const SLOW_AFTER_MS = 5000

export default function Home() {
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
    <div className="flex min-h-screen flex-col bg-background hero-pattern">
      <header className="border-b border-muted">
        <div className="mx-auto w-full max-w-[800px] px-4 sm:px-6 lg:px-8 flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold glow text-primary">GovWatch</span>
          </div>
          <nav className="flex gap-6">
            <ButtonAbout href="/about" label="About" />
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="py-24">
          <div className="mx-auto w-full max-w-[800px] px-4 sm:px-6 lg:px-8">
            <h1 className="heading-serif mb-4 text-center text-6xl font-normal text-primary">
              Search DoD Contract Spending
            </h1>
            <p className="mb-12 text-center text-xl text-muted-foreground">
              Ask questions in plain English about Department of Defense contracts and spending
            </p>
            <div className="flex flex-col items-start">
              <SearchBox
                value={searchValue}
                onChange={setSearchValue}
                onSubmit={() => runSearch(searchValue)}
                submitRef={submitRef}
                isLoading={isLoading}
                examples={EXAMPLE_QUESTIONS}
              />
              {error && <SearchErrorNotice failure={error} onRetry={retry} />}
              {/* Always on the page, so screen readers notice when its text changes */}
              <p role="status" className="sr-only">{status}</p>
              {isLoading && <SearchWaiting text={waitingText} onCancel={cancel} />}
              {result && <SearchResults result={result} />}
            </div>
          </div>
        </section>

        <section className="py-8 mb-16">
          <div className="mx-auto w-full max-w-[800px] px-4 sm:px-6 lg:px-8">
            {/* Stats cards commented out since frontend is static
            <div className="mb-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="bg-secondary/50 border-muted rounded-2xl">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Contracts</CardTitle>
                  <FileText className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">142,384</div>
                  <p className="text-xs text-muted-foreground">+20.1% from last year</p>
                </CardContent>
              </Card>
              <Card className="bg-secondary/50 border-muted rounded-2xl">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Value</CardTitle>
                  <DollarSign className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">$245.6B</div>
                  <p className="text-xs text-muted-foreground">+12.3% from last year</p>
                </CardContent>
              </Card>
              <Card className="bg-secondary/50 border-muted rounded-2xl">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Contractors</CardTitle>
                  <Building2 className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">2,464</div>
                  <p className="text-xs text-muted-foreground">+4.75% from last year</p>
                </CardContent>
              </Card>
              <Card className="bg-secondary/50 border-muted rounded-2xl">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Average Contract</CardTitle>
                  <BarChart3 className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-primary">$1.72M</div>
                  <p className="text-xs text-muted-foreground">-3.2% from last year</p>
                </CardContent>
              </Card>
            </div>
            */}

            <ContractsTable />
          </div>
        </section>
      </main>

      <footer className="border-t border-muted py-6">
        <div className="mx-auto w-full max-w-[800px] px-4 sm:px-6 lg:px-8 text-center text-sm text-muted-foreground">
          GovWatch - Making Department of Defense spending transparent and accessible.
        </div>
      </footer>
    </div>
  )
}

