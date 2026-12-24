"use client"

import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"

const SLOW_AFTER_MS = 5000

export function SearchWaiting({ onCancel }: { onCancel: () => void }) {
  const [isSlow, setIsSlow] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div role="status" className="mt-4 flex w-full max-w-2xl items-start gap-3 px-4 text-sm">
      <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-primary" aria-hidden />
      <p className="min-h-[3.75rem] sm:min-h-5 min-w-0 flex-1 text-foreground">
        {isSlow
          ? "The search server may be starting up. That can take a minute or two."
          : "Reading the announcements"}
      </p>
      <Button type="button" variant="link" className="-mt-2.5 px-0" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  )
}
