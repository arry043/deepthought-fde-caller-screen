---
version: alpha
name: IBM-Carbon-caller-screen
source: "IBM DESIGN.md from getdesign.md (VoltAgent/awesome-design-md, design-md/ibm/DESIGN.md), chosen 15 Dec 2026"
description: "Carbon Design System applied to a cold-call caller screen: white canvas, charcoal ink, IBM Blue as the single accent, square corners (0-2px), hairline borders, no shadows, no gradients. IBM Plex Sans throughout; Plex Mono only for stage numbers, timers and data labels. Dense, flat, engineered — an operations tool, not a marketing page."
colors:
  primary: "#0f62fe"
  primary-hover: "#0050e6"
  blue-60: "#0043ce"
  blue-80: "#002d9c"
  on-primary: "#ffffff"
  ink: "#161616"
  ink-muted: "#525252"
  ink-subtle: "#8c8c8c"
  canvas: "#ffffff"
  surface-1: "#f4f4f4"
  surface-2: "#e0e0e0"
  inverse-canvas: "#161616"
  inverse-surface-1: "#262626"
  inverse-ink: "#ffffff"
  inverse-ink-muted: "#c6c6c6"
  hairline: "#e0e0e0"
  hairline-strong: "#161616"
  semantic-success: "#24a148"
  semantic-warning: "#f1c21b"
  semantic-error: "#da1e28"
typography:
  fontFamily: "IBM Plex Sans, Helvetica Neue, Arial, sans-serif"
  monoFamily: "IBM Plex Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
  display: { fontSize: 42px, fontWeight: 300, lineHeight: 1.20 }
  headline: { fontSize: 32px, fontWeight: 400, lineHeight: 1.25 }
  card-title: { fontSize: 24px, fontWeight: 400, lineHeight: 1.33 }
  subhead: { fontSize: 20px, fontWeight: 400, lineHeight: 1.40 }
  body: { fontSize: 16px, fontWeight: 400, lineHeight: 1.50, letterSpacing: 0.16px }
  body-sm: { fontSize: 14px, fontWeight: 400, lineHeight: 1.29, letterSpacing: 0.16px }
  body-emphasis: { fontSize: 14px, fontWeight: 600, lineHeight: 1.29, letterSpacing: 0.16px }
  caption: { fontSize: 12px, fontWeight: 400, lineHeight: 1.33, letterSpacing: 0.32px }
  button: { fontSize: 14px, fontWeight: 400, lineHeight: 1.29, letterSpacing: 0.16px }
rounded: { none: 0px, xs: 2px }
spacing: { xxs: 4px, xs: 8px, sm: 12px, md: 16px, lg: 24px, xl: 32px, xxl: 48px }
---

# Caller Screen — design rules (IBM Carbon, via getdesign.md)

## Why this one
A caller mid-conversation needs an operations console: dense, flat, high
contrast, zero decoration. Carbon's square geometry, hairlines and single
blue accent read as enterprise software. Rejected: dark/purple systems
(Linear et al.) — they read as generic AI SaaS, which this tool must not.

## Rules (strict)
1. **Square everything.** Border radius 0, at most 2px. No pills except
   status tags. No drop shadows; hierarchy = surface change + 1px hairline.
2. **One accent.** IBM Blue `#0f62fe` for primary action, links, focus,
   active stage. Green/yellow/red only for call outcome semantics.
3. **Type:** IBM Plex Sans only. Light (300) for large stage titles,
   400 body, 600 emphasis. Plex Mono for stage numbers, counts, dates.
   Body letter-spacing 0.16px (Carbon detail).
4. **Inputs:** `#f4f4f4` fill, no border except 1px bottom rule in
   `#8c8c8c`; focus = 2px blue outline inset (Carbon focus treatment).
5. **Buttons:** square, 14px, left-aligned label with space for an arrow;
   primary blue, secondary charcoal, tertiary white with blue text.
   Minimum tap target 48px — this is a thumb-first tool.
6. **No gradients, no glass, no emoji, no illustration.** Icons, if any,
   are plain text glyphs (→, ←, ✓) set in Plex.
7. **Stage distinction by composition, not color.** Each of the 8 stages
   has its own layout (see `src/stages/`): identity check, statement
   banner, decision fork, notebook, hero quote, objection table,
   commitment ticket, closing receipt. Same tokens throughout.
8. **One stage per screen.** Stages move as slides (translateX track),
   never a long scrolling page. Start, call, summary and past-calls are
   separate screens under a fixed 48px top bar.
9. **Focus visible everywhere:** 2px solid `#0f62fe`, offset 2px.
   `prefers-reduced-motion` disables slide animation.
