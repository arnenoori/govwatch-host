import type { ReactNode } from "react"

const MARKS = /(\*\*[^*]+\*\*|\$[\d,]+(?:\.\d+)?[MBK]?|\b\d{4}-\d{2}-\d{2}\b)/

// Marks bold text, dollar amounts and dates. Everything else stays plain text,
// so markup inside an answer is shown and never run.
export function formatInline(text: string): ReactNode[] {
  return text.split(MARKS).map((part, i) => {
    // With one capture group, split() puts every match at an odd position
    if (i % 2 === 0) return part
    if (part.startsWith("**")) {
      return <strong key={i} className="font-semibold">{formatInline(part.slice(2, -2))}</strong>
    }
    if (part.startsWith("$")) {
      return <span key={i} className="font-medium tabular-nums text-primary">{part}</span>
    }
    return <span key={i} className="whitespace-nowrap">{part}</span>
  })
}
