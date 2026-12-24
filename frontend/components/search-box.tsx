"use client"

import { useEffect, useState, type Ref } from "react"
import { ButtonSearch } from "@/components/ui/button-search"

const TYPE_MS = 50
const DELETE_MS = 30
const PAUSE_MS = 1500

// Types each example out, deletes it and moves on, for as long as `active` is true
function useTypedExample(examples: string[], active: boolean) {
  const [{ index, length, deleting }, setStep] = useState({ index: 0, length: 0, deleting: false })
  const text = examples[index]

  useEffect(() => {
    if (!active) return
    const typedOut = !deleting && length === text.length
    const delay = typedOut ? PAUSE_MS : deleting ? DELETE_MS : TYPE_MS
    const timer = setTimeout(() => {
      if (typedOut) setStep({ index, length, deleting: true })
      else if (deleting && length === 0) setStep({ index: (index + 1) % examples.length, length: 0, deleting: false })
      else setStep({ index, length: length + (deleting ? -1 : 1), deleting })
    }, delay)
    return () => clearTimeout(timer)
  }, [active, index, length, deleting, text, examples.length])

  return text.slice(0, length)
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
  const example = useTypedExample(examples, value === "")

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
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={example}
        className="h-12 w-full min-w-0 rounded-full border border-muted bg-secondary/50 px-4 text-lg text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/20"
        autoComplete="off"
      />
      <ButtonSearch ref={submitRef} isLoading={isLoading} />
    </form>
  )
}
