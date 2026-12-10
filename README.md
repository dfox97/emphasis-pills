# emphasis-pills

Coloured status pills, label icons and a consistent reply shape for Claude Code, after
[pi-emphasis](https://github.com/johnlindquist/pi-emphasis).

- **Prompt:** a `prompt.compose` hook adds a "Reply style" section to the system prompt, so Claude
  writes `[[Word]]` pills (`[[Passed 11/11]]`, `[[Needs you]]`, `[[Implement]]`), bold lead labels
  (`**Cause:**`, `**Next:**`) and `├──` trees where they carry information. The rules are kept lite
  (about 500 tokens, cached after the first call) and aim at quick reading: the outcome on the first
  line, the next step or ask on the last, and as little as possible between. The drawing runs locally and costs no tokens.
- **Drawing:** a `ui.render` hook on `AssistantMessage` draws those lines itself: rounded pills
  coloured by tone (red failures, yellow asks, green settled, solid red consequences, cyan kind of
  work, blue ownership, soft blue context), Nerd Font icons on pills and labels, coloured ✓ ✗ →, and
  dim tree lines. Everything else (headings, tables, code fences, plain paragraphs) still goes through
  Claude Code's own markdown renderer.
<img width="1146" height="661" alt="image" src="https://github.com/user-attachments/assets/48b30f8f-481e-4a8f-9e50-0b7ac7c37ef9" />

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install emphasis-pills --marketplace dfox97/emphasis-pills
```

Answer `y` to add the marketplace, then pick a scope. From a shell:

```
claude plugin install emphasis-pills --marketplace dfox97/emphasis-pills
```

## Notes

Needs a Nerd Font in the terminal. Colours are tuned for a dark theme; change `TONES` and `COLORS` in
`hooks/emphasis.ts`, or set `CAP_LEFT` and `CAP_RIGHT` to `''` for square chips.

Only the drawing changes: `/copy`, ctrl+o and the saved transcript keep the raw `[[…]]` markers.
Pills are not drawn inside headings, tables, blockquotes or code fences.
