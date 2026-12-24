"use client"

import { useEffect, useState, useSyncExternalStore, type Ref } from "react"
import { Search } from "lucide-react"

const TYPE_MS = 50
const DELETE_MS = 30
const PAUSE_MS = 1500

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (onChange) => {
      const query = matchMedia(REDUCED_MOTION)
      query.addEventListener("change", onChange)
      return () => query.removeEventListener("change", onChange)
    },
    () => matchMedia(REDUCED_MOTION).matches,
    () => false,
  )
}

// Types each example once and rests on the last. Shows a whole example at once when `still`.
function useTypedExample(examples: string[], still: boolean) {
  const [{ index, length, deleting }, setStep] = useState({ index: 0, length: 0, deleting: false })
  const text = examples[index]
  const typedOut = !deleting && length === text.length
  const finished = typedOut && index === examples.length - 1

  useEffect(() => {
    if (still || finished) return
    const delay = typedOut ? PAUSE_MS : deleting ? DELETE_MS : TYPE_MS
    const timer = setTimeout(() => {
      if (typedOut) setStep({ index, length, deleting: true })
      else if (deleting && length === 0) setStep({ index: index + 1, length: 0, deleting: false })
      else setStep({ index, length: length + (deleting ? -1 : 1), deleting })
    }, delay)
    return () => clearTimeout(timer)
  }, [still, finished, typedOut, index, length, deleting])

  return still ? text : text.slice(0, length)
}

interface SearchBoxProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  isLoading: boolean
  examples: string[]
  submitRef: Ref<HTMLButtonElement>
}

export function SearchBox({ value, onChange, onSubmit, isLoading, examples, submitRef }: SearchBoxProps) {
  const [hasFocused, setHasFocused] = useState(false)
  const reducedMotion = usePrefersReducedMotion()
  const example = useTypedExample(examples, hasFocused || reducedMotion)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!isLoading) onSubmit()
      }}
      className="flex items-center gap-2 rounded-2xl border border-input bg-secondary p-1.5 transition-shadow focus-within:border-ring focus-within:ring-1 focus-within:ring-ring"
    >
      <input
        type="text"
        aria-label="Ask about defense contracts"
        enterKeyHint="search"
        onFocus={() => setHasFocused(true)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={example}
        className="h-11 min-w-0 flex-1 text-ellipsis bg-transparent pl-3.5 text-base placeholder:text-muted-foreground focus:outline-none sm:text-lg"
        autoComplete="off"
      />
      {/* The box around it has 16px corners and a 6px gap, so 10px keeps the curves parallel */}
      <button
        ref={submitRef}
        type="submit"
        // Not `disabled`, which would drop keyboard focus. The form ignores a second submit.
        aria-disabled={isLoading}
        className="flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-primary font-medium text-primary-foreground transition-[transform,background-color,opacity] hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground active:scale-[0.96] aria-disabled:opacity-50 sm:px-5"
      >
        <Search className="h-5 w-5 sm:hidden" aria-hidden />
        <span className="sr-only sm:not-sr-only">Search</span>
      </button>
    </form>
  )
}
