import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"

// The page reads the same text out to screen readers, so nothing here announces itself
export function SearchWaiting({ text, onCancel }: { text: string; onCancel: () => void }) {
  return (
    <div className="mt-4 flex w-full max-w-2xl items-start gap-3 px-4 text-sm">
      <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-primary" aria-hidden />
      <p className="min-h-[3.75rem] min-w-0 flex-1 text-foreground sm:min-h-5">{text}</p>
      <Button type="button" variant="link" className="-mt-2.5 px-0" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  )
}
