import assert from "node:assert/strict"
import { test } from "node:test"
import { parseAnswer } from "./parse-answer.ts"

const text = (value: string) => ({ type: "text", text: value })
const numbers = (...items: [number, string][]) => ({ type: "numbers", items: items.map(([number, text]) => ({ number, text })) })
const bullets = (...items: string[]) => ({ type: "bullets", items })

test("a sentence before a list stays a sentence", () => {
  assert.deepEqual(parseAnswer("The **Navy** made two awards:\n* **Boeing**, $5,000\n* Raytheon\n\nOptions are extra."), [
    text("The **Navy** made two awards:"),
    bullets("**Boeing**, $5,000", "Raytheon"),
    text("Options are extra."),
  ])
})

test("asterisks inside a sentence are not bullets", () => {
  assert.deepEqual(parseAnswer("Small business* awards and 2 * 3"), [text("Small business* awards and 2 * 3")])
})

test("blank lines between bullets keep one list, and indented lines stay with their bullet", () => {
  assert.deepEqual(parseAnswer("- One\n  more\n\n- Two"), [bullets("One more", "Two")])
})

test("a total, heading or number after a bullet is not part of that bullet", () => {
  assert.deepEqual(parseAnswer("1. **Navy**\n   * Boeing $5M\n2. **Army**\n   * Oshkosh $3M\nTotal: $8M\n### Options\n---\nNone"), [
    numbers([1, "**Navy**"]),
    bullets("Boeing $5M"),
    numbers([2, "**Army**"]),
    bullets("Oshkosh $3M"),
    text("Total: $8M"),
    { type: "heading", text: "Options" },
    text("None"),
  ])
})

test("a year at the start of a sentence is not a list number", () => {
  assert.deepEqual(parseAnswer("2025. That was the year."), [text("2025. That was the year.")])
})

test("table rows keep a line each", () => {
  assert.deepEqual(parseAnswer("| Company | Value |\n|---|---|\n| Boeing | $5M |"), [
    text("| Company | Value |"),
    text("| Boeing | $5M |"),
  ])
})

test("a numbered list keeps the numbers it was given", () => {
  assert.deepEqual(parseAnswer("1. Boeing\n   Seattle\n3. Lockheed"), [numbers([1, "Boeing Seattle"], [3, "Lockheed"])])
})
