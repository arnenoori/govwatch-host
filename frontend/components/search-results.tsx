import { ArrowUpRight } from "lucide-react"
import { formatInline } from "@/components/format-answer"
import type { SearchResponse, Source } from "@/lib/api"
import { formatDate } from "@/lib/format-date"
import { parseAnswer } from "@/lib/parse-answer"

function Answer({ text }: { text: string }) {
  return (
    <div className="space-y-4 leading-7 [overflow-wrap:anywhere]">
      {parseAnswer(text).map((block, i) =>
        block.type === "bullets" ? (
          <ul key={i} className="list-disc space-y-2 pl-5 marker:text-muted-foreground">
            {block.items.map((item, j) => (
              <li key={j} className="pl-1">{formatInline(item)}</li>
            ))}
          </ul>
        ) : block.type === "numbers" ? (
          <ol key={i} className="list-decimal space-y-2 pl-6 tabular-nums marker:text-muted-foreground">
            {block.items.map((item, j) => (
              <li key={j} value={item.number} className="pl-1">{formatInline(item.text)}</li>
            ))}
          </ol>
        ) : block.type === "heading" ? (
          <h3 key={i} className="font-semibold">{formatInline(block.text)}</h3>
        ) : (
          <p key={i}>{formatInline(block.text)}</p>
        ),
      )}
    </div>
  )
}

function SourceRow({ source }: { source: Source }) {
  const isLink = /^https?:\/\//.test(source.contract_url ?? "")
  const row = (
    <>
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{source.section || "Announcement"}</span>
      <span className="shrink-0 tabular-nums text-muted-foreground">{formatDate(source.date)}</span>
      <ArrowUpRight
        className={`h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary ${isLink ? "" : "invisible"}`}
        aria-hidden
      />
    </>
  )
  const className = "group flex min-h-12 items-center gap-4 py-3 text-sm"
  if (!isLink) return <div className={className}>{row}</div>
  return (
    <a
      href={source.contract_url}
      target="_blank"
      rel="noopener noreferrer"
      className={`${className} rounded-md transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
    >
      {row}
    </a>
  )
}

export function SearchResults({ result }: { result: SearchResponse }) {
  const sources = result.sources ?? []

  return (
    <div className="mt-10 space-y-10">
      <section aria-label="Answer">
        <Answer text={result.answer || "No answer came back for this question."} />
      </section>
      {sources.length > 0 && (
        <section>
          <h2 className="heading-serif border-b pb-3 text-2xl">Sources</h2>
          <ul className="divide-y border-b">
            {sources.map((source, i) => (
              <li key={i}>
                <SourceRow source={source} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
