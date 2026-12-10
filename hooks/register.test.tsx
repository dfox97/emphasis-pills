import { expect, test } from 'claude-code/testing'

const REPLY = {
  plugin: 'emphasis-pills',
  surface: 'terminal',
  component: 'AssistantMessage',
} as const

const SAMPLE = [
  '[[Implement]] [[Fixed]] The container was **dead**, so `POST /login` was refused.',
  '',
  '### Evidence it is really fixed',
  '',
  '├── **Container** [[Live]] up, healthy',
  '└── **Indexers** [[Passed 11/11]] all answer',
  '',
  '```bash',
  'docker compose up -d [[Failed]]',
  '```',
  '',
  '- **Cause:** port forwarding failed [[Observed]] in logs',
  '',
  '[[Needs you]] **Do:** say the word.',
].join('\n')

test('pills, trees and lead labels are drawn; fences and headings stay markdown', async $ => {
  const ui = await $.ui.mount({ ...REPLY, props: { text: SAMPLE, isFirstOfReply: true } })

  expect(await ui.find({ type: 'Text', text: /Passed 11\/11/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Needs you/ })).toBeDefined()
  expect(await ui.find({ type: 'Markdown', text: /### Evidence/ })).toBeDefined()
  // A pill inside a code fence is left as typed, inside the markdown chunk.
  expect(await ui.find({ type: 'Markdown', text: /\[\[Failed\]\]/ })).toBeDefined()
  await ui.unmount()
})

test('a reply with nothing to decorate is left to the stock renderer', async $ => {
  const ui = await $.ui.mount({ ...REPLY, props: { text: 'Plain **reply**.', isFirstOfReply: true } })

  expect(await ui.find({ type: 'Text', text: / / })).toBeUndefined()
  await ui.unmount()
})

test('the reply style is added to the system prompt', async ($, on) => {
  on('prompt.compose', () => ({ sections: [{ id: 'intro', text: 'engine intro', scope: 'shared' }] }))

  const { sections } = await $.prompt.compose({
    model: 'claude-opus-5-5',
    promptModel: 'claude-opus-5-5',
    surfaces: ['terminal'],
    tools: [],
    outputStyle: null,
    traits: [],
  })

  const ours = sections.find(s => s.id === 'emphasis-pills:reply-style')
  expect(ours?.text).toContain('[[Needs you]]')
  expect(ours?.scope).toBe('session')
  // Lite: well under pi-emphasis's ~2,500-token rules (about 4 characters a token).
  expect(ours?.text.length ?? 0).toBeLessThan(2600)
  expect(ours?.text).not.toContain('Label every reply')
  expect(ours?.text).toContain('first line and last line')
  expect(ours?.text).toContain('**Checked** [[Passed]]')
  expect(sections[0]?.id).toBe('intro')
})
