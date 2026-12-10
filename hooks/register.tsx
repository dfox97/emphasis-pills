import type { Register } from 'claude-code'

import { CAP_LEFT, CAP_RIGHT, COLORS, TONES, parseBlocks, parseInline, replyGuidance } from './emphasis'
import type { Pill, Run } from './emphasis'

const NBSP = ' '
const SECTION_ID = 'emphasis-pills:reply-style'

export const register: Register = on => {
  // Teach the reply style: one section at the end of the system prompt.
  on('prompt.compose', async ($, e, next) => {
    const result = await next(e)
    if (e.surfaces.length === 0) return result
    return { sections: [...result.sections, { id: SECTION_ID, text: replyGuidance(), scope: 'session' }] }
  })

  // Draw the pills, label icons and trees in Claude's replies.
  on('ui.render', { component: 'AssistantMessage' }, ($, e, next) => {
    if (e.props.isSummary) return next(e)
    const blocks = parseBlocks(e.props.text)
    if (!blocks) return next(e)

    const { Box, Text, Markdown, Link } = $.ui.resolve(e)

    const pill = (p: Pill) => {
      const { fg, bg } = TONES[p.tone]
      const label = (p.icon ? p.icon + ' ' : '') + p.text.replace(/ /g, NBSP)
      return (
        <Text>
          {CAP_LEFT ? <Text color={bg}>{CAP_LEFT}</Text> : <Text backgroundColor={bg}>{NBSP}</Text>}
          <Text color={fg} backgroundColor={bg} bold>{label}</Text>
          {CAP_RIGHT ? <Text color={bg}>{CAP_RIGHT}</Text> : <Text backgroundColor={bg}>{NBSP}</Text>}
        </Text>
      )
    }

    const run = (r: Run) => {
      switch (r.kind) {
        case 'text':
          return <Text bold={r.bold} italic={r.italic} color={r.bold ? COLORS.bold : undefined}>{r.text}</Text>
        case 'code':
          return <Text color={COLORS.code}>{r.text}</Text>
        case 'pill':
          return pill(r.pill)
        case 'mark':
          return <Text color={r.color} dimColor={r.dim} bold={r.bold}>{r.text}</Text>
        case 'icon':
          return <Text color={COLORS.bold} bold={r.bold}>{r.text}</Text>
        case 'link':
          return <Link href={r.href}>{r.text}</Link>
      }
    }

    const rows = blocks.map(b => {
      if (b.kind === 'gap') return <Text> </Text>
      if (b.kind === 'md') return <Markdown text={b.text} />
      const body = <Text>{parseInline(b.body, { lineStart: true }).map(run)}</Text>
      if (!b.indent && !b.marker) return body
      return (
        <Box flexDirection="row">
          <Text>{b.indent}{b.marker}</Text>
          <Box flexShrink={1}>{body}</Box>
        </Box>
      )
    })

    return <Box flexDirection="column">{rows}</Box>
  })
}
