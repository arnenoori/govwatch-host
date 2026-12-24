import { AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { SearchFailure } from "@/lib/api"

const MESSAGES: Record<SearchFailure, string> = {
  unreachable: "We could not reach the search server. Check your connection, then try again.",
  tooSlow: "The search server took too long to answer. It may be awake now, so try again.",
  tooMany: "Too many searches in a short time. Wait a minute, then try again.",
  badQuestion: "Ask a question of 3 to 500 characters.",
  unavailable: "Search is not working right now. Try again in a few minutes.",
}

export function SearchErrorNotice({ failure, onRetry }: { failure: SearchFailure; onRetry: () => void }) {
  return (
    <div role="alert" className="mt-4 flex w-full max-w-2xl flex-wrap items-center gap-x-4 gap-y-2 px-4 text-sm">
      <p className="flex min-w-0 flex-1 basis-60 items-start gap-2 text-foreground">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden />
        {MESSAGES[failure]}
      </p>
      {/* Asking the same thing again cannot fix a question that is too short or too long */}
      {failure !== "badQuestion" && (
        <Button type="button" variant="link" className="px-0" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}
