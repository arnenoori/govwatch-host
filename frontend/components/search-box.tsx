"use client"

import { useEffect, useState, useSyncExternalStore, type Ref } from "react"
import { ButtonSearch } from "@/components/ui/button-search"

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
      className="relative flex w-full max-w-2xl items-center gap-2"
    >
      <input
        type="text"
        aria-label="Ask about defense contracts"
        enterKeyHint="search"
        onFocus={() => setHasFocused(true)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={example}
        className="h-12 w-full min-w-0 rounded-full border border-muted bg-secondary/50 px-4 text-lg text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary"
        autoComplete="off"
      />
      <ButtonSearch ref={submitRef} isLoading={isLoading} />
    </form>
  )
}
