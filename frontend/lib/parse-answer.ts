export type AnswerBlock =
  | { type: "text" | "heading"; text: string }
  | { type: "bullets"; items: string[] }
  | { type: "numbers"; items: { number: number; text: string }[] }

const BULLET = /^\s*[*•-]\s+(.*)$/
const NUMBER = /^\s*(\d{1,3})[.)]\s+(.*)$/
const HEADING = /^\s*#{1,6}\s+(.*)$/
// "---" between parts, or the row of dashes under a table heading
const RULE = /^\s*(?:([-*_])(?:\s*\1){2,}|\|[\s|:-]+\|)\s*$/

// Reads an answer line by line. An indented line under a list item belongs to that item, and
// lines of text run together until a blank line. Table rows keep a line each.
export function parseAnswer(answer: string): AnswerBlock[] {
  const blocks: AnswerBlock[] = []
  let afterBlank = true

  for (const line of answer.split(/\r?\n/)) {
    if (!line.trim() || RULE.test(line)) {
      afterBlank = true
      continue
    }
    const text = line.trim()
    const last = blocks.at(-1)
    const bullet = BULLET.exec(line)
    const number = NUMBER.exec(line)
    const heading = HEADING.exec(line)

    if (bullet) {
      if (last?.type === "bullets") last.items.push(bullet[1])
      else blocks.push({ type: "bullets", items: [bullet[1]] })
    } else if (number) {
      const item = { number: Number(number[1]), text: number[2] }
      if (last?.type === "numbers") last.items.push(item)
      else blocks.push({ type: "numbers", items: [item] })
    } else if (heading) {
      blocks.push({ type: "heading", text: heading[1] })
    } else if (last?.type === "bullets" && /^\s{2,}/.test(line)) {
      last.items[last.items.length - 1] += " " + text
    } else if (last?.type === "numbers" && /^\s{2,}/.test(line)) {
      last.items[last.items.length - 1].text += " " + text
    } else if (last?.type === "text" && !afterBlank && !text.startsWith("|")) {
      last.text += " " + text
    } else {
      blocks.push({ type: "text", text })
    }
    afterBlank = false
  }
  return blocks
}
