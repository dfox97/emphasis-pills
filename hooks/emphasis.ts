// Pure part of the mod: the vocabulary, the line parser and the reply-style prompt.
// Vocabulary, icons and prompt are adapted from pi-emphasis by John Lindquist (MIT):
// https://github.com/johnlindquist/pi-emphasis

export type Tone = 'success' | 'error' | 'warning' | 'danger' | 'mode' | 'owner' | 'neutral'

const g = (cp: number) => String.fromCodePoint(cp)

// Colours for a dark terminal: [text, panel]. Solid tones put dark ink on a bright panel.
export const TONES: Record<Tone, { fg: string; bg: string }> = {
  success: { fg: '#8fe3a8', bg: '#1d3a28' },
  error: { fg: '#ff9aa6', bg: '#4a1f27' },
  warning: { fg: '#f6cf6a', bg: '#47391a' },
  danger: { fg: '#1a1a1a', bg: '#ec5b67' },
  mode: { fg: '#1a1a1a', bg: '#5fcfe3' },
  owner: { fg: '#1a1a1a', bg: '#7aa2ff' },
  neutral: { fg: '#c8d3f5', bg: '#2a3250' },
}

// Rounded Nerd Font caps at each end of a pill. Set to '' for square chips.
export const CAP_LEFT = g(0xe0b6)
export const CAP_RIGHT = g(0xe0b4)

export const COLORS = {
  bold: '#82aaff',
  code: 'permission',
  tick: 'success',
  cross: 'error',
  arrow: 'claude',
}

// Canonical words per tone. The `core` lists are what the prompt teaches.
export const VOCABULARY: Record<Exclude<Tone, 'neutral'>, { core: string[]; also: string[] }> = {
  error: { core: ['Failed', 'Blocked', 'Broken', 'Unsafe'], also: ['rejected', 'down'] },
  warning: {
    core: ['Needs you', 'Decision', 'Unverified', 'Partial', 'Skipped', 'In progress', 'Pending', 'At risk'],
    also: ['review', 'todo', 'stale', 'draft'],
  },
  success: {
    core: ['Done', 'Passed', 'Observed', 'Fixed', 'Live', 'Recommended', 'Keep'],
    also: ['ready', 'merged', 'safe', 'verified', 'shipped', 'approved', 'healthy'],
  },
  danger: { core: ['Costs money', 'Destructive', 'Irreversible'], also: [] },
  mode: { core: ['Brainstorm', 'Investigate', 'Preview', 'Implement', 'Qualify'], also: [] },
  owner: { core: ['Owned', 'Shared', 'Foreign'], also: [] },
}
export const CONTEXT_WORDS = ['Inferred', 'New', 'Changed', 'Optional']

const SYNONYMS: Record<string, string> = {
  complete: 'Done', completed: 'Done', ok: 'Done', finished: 'Done',
  pass: 'Passed',
  fail: 'Failed', failing: 'Failed', error: 'Failed',
  waiting: 'Pending',
  'needs review': 'Review',
}

const PILL_ICONS: Record<string, number> = {
  done: 0xf00c, passed: 0xf00c, verified: 0xf00c, ready: 0xf00c,
  observed: 0xf06e, recommended: 0xf005, fixed: 0xf0ad, live: 0xf135, shipped: 0xf135, approved: 0xf164,
  failed: 0xf00d, rejected: 0xf00d, blocked: 0xf05e, broken: 0xf127, unsafe: 0xf132, down: 0xf063,
  'needs you': 0xf007, decision: 0xf126, unverified: 0xf128, 'at risk': 0xf071,
  'in progress': 0xf110, pending: 0xf017, partial: 0xf042, skipped: 0xf04e,
  inferred: 0xf0eb, new: 0xf067, changed: 0xf040, optional: 0xf10c,
  'costs money': 0xf155, destructive: 0xf1f8, irreversible: 0xf023,
  review: 0xf06e, stale: 0xf1da, draft: 0xf044, safe: 0xf132, todo: 0xf0ae,
  brainstorm: 0xf0eb, investigate: 0xf002, preview: 0xf06e, implement: 0xf0ad, qualify: 0xf0c3,
  owned: 0xf007, shared: 0xf0c0, foreign: 0xf023,
  keep: 0xf08d, merged: 0xf126, healthy: 0xf004,
}

const LABEL_ICONS: Record<string, number> = {
  finding: 0xf002, terminal: 0xf120, folder: 0xf07b, file: 0xf15b, branch: 0xf126, review: 0xf06e,
  ideas: 0xf0eb, cause: 0xf0e7, fix: 0xf0ad, risk: 0xf071, limits: 0xf071, next: 0xf061,
  rollback: 0xf0e2, undo: 0xf0e2, options: 0xf0ca, result: 0xf11e, why: 0xf059, how: 0xf013,
  cost: 0xf155, rule: 0xf0e3, example: 0xf121, checked: 0xf00c, pills: 0xf02b, colors: 0xf1fc,
  icons: 0xf005, scoreboard: 0xf080, verdict: 0xf0e3, effect: 0xf140, evidence: 0xf06e,
  plan: 0xf0ae, status: 0xf012, decision: 0xf126,
}

const ACTION_ICONS: Record<string, number> = {
  check: 0xf046, do: 0xf0a4, next: 0xf061, unblock: 0xf09c, left: 0xf141,
  run: 0xf04b, guard: 0xf132, undo: 0xf0e2, see: 0xf08e,
}

// Every known word (lowercase) -> [canonical display word, tone].
const KNOWN = new Map<string, [string, Tone]>()
for (const [tone, { core, also }] of Object.entries(VOCABULARY) as [Tone, { core: string[]; also: string[] }][]) {
  for (const w of [...core, ...also]) KNOWN.set(w.toLowerCase(), [w.charAt(0).toUpperCase() + w.slice(1), tone])
}
for (const w of CONTEXT_WORDS) KNOWN.set(w.toLowerCase(), [w, 'neutral'])
for (const [syn, canon] of Object.entries(SYNONYMS)) {
  const hit = KNOWN.get(canon.toLowerCase())
  if (hit) KNOWN.set(syn, hit)
}
const KNOWN_KEYS = [...KNOWN.keys()].sort((a, b) => b.length - a.length)

export type Pill = { icon: string; text: string; tone: Tone }

/** A `[[label]]`'s look: the longest known word it opens with sets icon and tone; the rest is detail. */
export function readPill(label: string): Pill | null {
  const clean = label.replace(/\s+/g, ' ').trim()
  if (!clean) return null
  const lower = clean.toLowerCase()
  for (const key of KNOWN_KEYS) {
    if (lower === key || lower.startsWith(key + ' ') || lower.startsWith(key + ':')) {
      const [word, tone] = KNOWN.get(key)!
      const detail = clean.slice(key.length)
      const cp = PILL_ICONS[word.toLowerCase()]
      return { icon: cp ? g(cp) : '', text: word + detail, tone }
    }
  }
  return { icon: '', text: clean, tone: 'neutral' }
}

/** The icon for a bold label (`Cause`, `Next:`), or '' for none. */
export function labelIcon(label: string, atLineStart: boolean): string {
  const word = label.trim().replace(/:$/, '').toLowerCase()
  const endsColon = /:\s*$/.test(label)
  if (atLineStart && LABEL_ICONS[word]) return g(LABEL_ICONS[word])
  if (endsColon && ACTION_ICONS[word]) return g(ACTION_ICONS[word])
  return ''
}

// ---------- inline tokens ----------

export type Run =
  | { kind: 'text'; text: string; bold?: boolean; italic?: boolean }
  | { kind: 'code'; text: string }
  | { kind: 'pill'; pill: Pill }
  | { kind: 'mark'; text: string; color: string; dim?: boolean; bold?: boolean }
  | { kind: 'icon'; text: string; bold?: boolean }
  | { kind: 'link'; text: string; href: string }

const INLINE =
  /(`+)([^`]*?)\1|\[\[([^[\]\n]{1,32})\]\]|\*\*([^*\n]+?)\*\*|__([^_\n]+?)__|(?<![*\w])\*([^*\n]+?)\*(?![*\w])|\[([^\]\n]+)\]\((https?:\/\/[^)\s]+|file:[^)\s]+)\)|([✓✔])|([✗✘])|(→)|([├└]──|│)/g

/** Splits one line (no list marker) into styled runs. */
export function parseInline(line: string, opts: { bold?: boolean; lineStart?: boolean } = {}): Run[] {
  const runs: Run[] = []
  let last = 0
  const plain = (text: string) => {
    if (text) runs.push({ kind: 'text', text, bold: opts.bold })
  }
  for (const m of line.matchAll(INLINE)) {
    const at = m.index!
    // Escaped with a backslash: leave as typed.
    if (at > 0 && line[at - 1] === '\\') continue
    plain(line.slice(last, at))
    last = at + m[0].length
    if (m[1] !== undefined) runs.push({ kind: 'code', text: m[2] ?? '' })
    else if (m[3] !== undefined) {
      const pill = readPill(m[3])
      if (pill) runs.push({ kind: 'pill', pill })
      else plain(m[0])
    } else if (m[4] !== undefined || m[5] !== undefined) {
      const inner = (m[4] ?? m[5])!
      const icon = labelIcon(inner, opts.lineStart === true && at === 0 && runs.length === 0)
      if (icon) runs.push({ kind: 'icon', text: icon + ' ', bold: true })
      runs.push(...parseInline(inner, { bold: true }))
    } else if (m[6] !== undefined) runs.push({ kind: 'text', text: m[6], italic: true, bold: opts.bold })
    else if (m[7] !== undefined) runs.push({ kind: 'link', text: m[7], href: m[8] ?? '' })
    else if (m[9] !== undefined) runs.push({ kind: 'mark', text: m[9], color: COLORS.tick, bold: opts.bold })
    else if (m[10] !== undefined) runs.push({ kind: 'mark', text: m[10], color: COLORS.cross, bold: opts.bold })
    else if (m[11] !== undefined) runs.push({ kind: 'mark', text: m[11], color: COLORS.arrow, bold: opts.bold })
    else if (m[12] !== undefined) runs.push({ kind: 'mark', text: m[12], color: 'inactive', dim: true })
  }
  plain(line.slice(last))
  return runs
}

// ---------- blocks ----------

export type Block =
  | { kind: 'md'; text: string }
  | { kind: 'line'; indent: string; marker: string; body: string }
  | { kind: 'gap' }

const FENCE = /^ {0,3}(`{3,}|~{3,})/
const HEADING = /^ {0,3}#{1,6}\s/
const TABLE_OR_QUOTE = /^\s*[|>]/
const LIST = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/
const TREE = /^(\s*)((?:[│ ]\s*)*[├└]──|│)/
const HAS_PILL = /\[\[[^[\]\n]{1,32}\]\]/
const BOLD_LEAD = /^\s*(?:[-*+]|\d{1,9}[.)])?\s*(?:[├└]──\s*)?\*\*([^*`\n]{1,32})\*\*/
const ACTION_LEAD = /\*\*(check|do|next|unblock|left|run|guard|undo|see):\*\*/i

/** Whether a line needs our own drawing rather than the stock markdown renderer. */
function isOurs(line: string): boolean {
  if (HEADING.test(line) || TABLE_OR_QUOTE.test(line)) return false
  if (HAS_PILL.test(line) || TREE.test(line) || ACTION_LEAD.test(line)) return true
  const lead = BOLD_LEAD.exec(line)
  return lead !== null && labelIcon(lead[1] ?? '', true) !== ''
}

/**
 * Splits a reply into stock-markdown chunks and lines we draw ourselves.
 * Returns null when nothing in it needs us, so the stock renderer draws it untouched.
 */
export function parseBlocks(text: string): Block[] | null {
  const lines = text.split('\n')
  const blocks: Block[] = []
  let md: string[] = []
  let fence: string | null = null
  let any = false

  const flushMd = () => {
    while (md.length && !md[0]?.trim()) md.shift()
    while (md.length && !md.at(-1)?.trim()) md.pop()
    if (md.length) blocks.push({ kind: 'md', text: md.join('\n') })
    md = []
  }
  const gap = () => {
    if (blocks.length && blocks.at(-1)?.kind !== 'gap') blocks.push({ kind: 'gap' })
  }

  for (const line of lines) {
    if (fence) {
      md.push(line)
      const close = FENCE.exec(line)
      const mark = close?.[1] ?? ''
      if (mark && mark[0] === fence[0] && mark.length >= fence.length && !line.trim().slice(mark.length).trim()) fence = null
      continue
    }
    const open = FENCE.exec(line)
    if (open) {
      md.push(line)
      fence = open[1] ?? null
      continue
    }
    if (!line.trim()) {
      if (md.length) md.push(line)
      else gap()
      continue
    }
    if (isOurs(line)) {
      any = true
      const hadBlankBefore = md.length > 0 && !md.at(-1)?.trim()
      flushMd()
      if (hadBlankBefore) gap()
      const list = LIST.exec(line)
      if (list) blocks.push({ kind: 'line', indent: list[1] ?? '', marker: list[2] + ' ', body: list[3] ?? '' })
      else {
        const indent = /^\s*/.exec(line)![0]
        blocks.push({ kind: 'line', indent, marker: '', body: line.slice(indent.length) })
      }
      continue
    }
    md.push(line)
  }
  flushMd()
  while (blocks.at(-1)?.kind === 'gap') blocks.pop()
  while (blocks[0]?.kind === 'gap') blocks.shift()
  return any ? blocks : null
}

// ---------- the reply style the model is taught ----------

const titled = (keys: string[]) => keys.map(k => k.charAt(0).toUpperCase() + k.slice(1)).join(', ')
const pills = (words: string[]) => words.map(w => `[[${w}]]`).join(', ')

export function replyGuidance(): string {
  const v = VOCABULARY
  return `# Reply style (emphasis-pills)

This terminal draws \`[[Word]]\` as a coloured pill with an icon, and adds icons to bold lead labels and \`├──\` trees. Use them only where they carry information; never lengthen a reply to fit them in.

- **Pills** mark a state or an ask beside its subject, in reports, results and asks. A short answer or a plain explanation needs none. One per bullet; a known word may carry detail, as in [[Passed 12/12]] or [[Failed: 3 tests]]. Use only these words:
  - Red: ${pills(v.error.core)}. Yellow: ${pills(v.warning.core)}. Green: ${pills(v.success.core)}.
  - Solid red, before any action that has the consequence: ${pills(v.danger.core)}.
  - Cyan, kind of work, only to open a substantial report: ${pills(v.mode.core)}.
  - Blue, for things changed outside the task's own files: ${pills(v.owner.core)}. Soft blue, context: ${pills(CONTEXT_WORDS)}.
- **Asks and problems carry their action**: after [[Needs you]], [[Decision]], [[Failed]], [[Blocked]] or a solid red pill, give the one fact the user needs, after a bold lead-in with the colon inside the bold: ${titled(Object.keys(ACTION_ICONS)).split(', ').map(w => `**${w}:**`).join(' ')}.
- **Structure** only when it is real: bold lead labels such as **Cause:**, **Fix:**, **Result:**, **Evidence:**, **Plan:**; tree rows as plain indented lines with no list dash, outside code fences.
- **Keep pills out** of headings, tables, blockquotes, code fences, copyable text, and anything written to files, commits or other tools.`
}
