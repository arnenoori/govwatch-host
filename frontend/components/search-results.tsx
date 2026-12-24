import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ExternalLink, FileText } from "lucide-react"
import { formatInline } from "@/components/format-answer"
import type { SearchResponse, Source } from "@/lib/api"
import { parseAnswer } from "@/lib/parse-answer"

interface SearchResultsProps {
  result: SearchResponse | null
  isLoading: boolean
}

function Answer({ text }: { text: string }) {
  return (
    <div className="space-y-5 [overflow-wrap:anywhere]">
      {parseAnswer(text).map((block, i) =>
        block.type === "bullets" ? (
          <ul key={i} className="space-y-3">
            {block.items.map((item, j) => (
              <li key={j} className="border-l-2 border-primary/20 py-1 pl-4 leading-relaxed">
                {formatInline(item)}
              </li>
            ))}
          </ul>
        ) : block.type === "numbers" ? (
          <ol key={i} className="list-decimal space-y-3 pl-6 leading-relaxed marker:text-muted-foreground">
            {block.items.map((item, j) => (
              <li key={j} value={item.number}>{formatInline(item.text)}</li>
            ))}
          </ol>
        ) : block.type === "heading" ? (
          <h3 key={i} className="font-semibold">{formatInline(block.text)}</h3>
        ) : (
          <p key={i} className="leading-relaxed text-foreground/90">{formatInline(block.text)}</p>
        ),
      )}
    </div>
  )
}

function SourceRow({ source }: { source: Source }) {
  const isLink = /^https?:\/\//.test(source.contract_url ?? "")
  const row = (
    <>
      <span className="min-w-0 flex-1 text-foreground [overflow-wrap:anywhere]">{source.section || "Announcement"}</span>
      <span className="shrink-0 tabular-nums text-muted-foreground">{source.date || "No date"}</span>
      {isLink && <ExternalLink className="h-4 w-4 shrink-0 text-primary/70" aria-hidden />}
    </>
  )
  const className = "flex min-h-11 items-center gap-4 py-2 text-sm"
  if (!isLink) return <div className={className}>{row}</div>
  return (
    <a href={source.contract_url} target="_blank" rel="noopener noreferrer" className={`${className} hover:underline`}>
      {row}
    </a>
  )
}

export function SearchResults({ result, isLoading }: SearchResultsProps) {
  if (isLoading) {
    return (
      <Card className="mt-6 w-full rounded-2xl border-muted bg-secondary/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-primary">Searching...</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center p-4">
            <div className="h-6 w-6 animate-spin rounded-full border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!result) return null
  const sources = result.sources ?? []

  return (
    <div className="mt-6 w-full space-y-5">
      <Card className="overflow-hidden rounded-2xl border-muted bg-secondary/40 shadow-md">
        <CardHeader className="border-b border-muted/20 bg-secondary/60 py-4">
          <CardTitle className="flex items-center gap-2 text-xl text-primary">
            <FileText className="h-4 w-4" aria-hidden />
            Search results
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <Answer text={result.answer || "No answer came back for this question."} />
        </CardContent>
      </Card>

      {sources.length > 0 && (
        <Card className="overflow-hidden rounded-2xl border-muted bg-secondary/40 shadow-md">
          <CardHeader className="border-b border-muted/20 bg-secondary/60 py-4">
            <CardTitle className="text-base text-primary">Sources</CardTitle>
          </CardHeader>
          <CardContent className="py-2">
            <ul className="divide-y divide-muted">
              {sources.map((source, i) => (
                <li key={i}>
                  <SourceRow source={source} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
