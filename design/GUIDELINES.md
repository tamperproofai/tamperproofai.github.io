# Tamper Proof AI design guidelines

## Visual concept

Goetic magic goes cyber. The Secret Seal of Solomon, adapted from figure 78 of the Ars Goetia, represents binding the dangerous capabilities a model can contain. Use the metaphor in the artwork and describe the research and its limits plainly.

## Palette and typography

- Use near-black forest green for the ground, deeper green gradients for depth, and pale lime for live traces, focus states, and primary actions.
- Set display text in Space Grotesk and body copy in DM Sans. Use monospace for navigation, metadata, and diagram captions.
- Take cues from Keycard’s restraint, terminal interfaces, brutalist layouts, and The Matrix’s green-on-black palette. Build a visual identity from those cues without borrowing film artwork or product interfaces.

## Layout and graphics

- Give the seal the hero position. Keep the wordmark typographic.
- Use square edges, fine rules, generous space, and clearly aligned content. Keep decorative detail concentrated in the hero.
- Draw the seal symmetrically around its vertical axis. Keep the geometric frame angular and leave the historical outer circles and inscriptions out of the mark.
- Maintain the source in [seal.tex](seal.tex). Compile with `pdflatex seal.tex`, then export with `pdftocairo -svg seal.pdf mark.svg`. Update the inline hero SVG with the same paths, preserving its animation attributes.

## Small marks

- For browser tabs and the compact docs badge, use [favicon.svg](../favicon.svg). Keep the dark tile, open diamond and heavier strokes legible at 16 pixels.
- Use [mark-small.svg](../mark-small.svg) beside the wordmark on dark backgrounds. Its transparent canvas and lighter strokes suit the header and footer.
- Reserve the full framed [seal](../mark.svg) for large placements. Keep the diamond eye, curved arms, crossbar and arched foot common to all sizes.

## Motion

Let the circuit traces draw in once. Bright sparks trace the separate inner strokes, leaving the finished lines behind them. Respect reduced-motion settings and ensure the static seal reads clearly. Keep the background quiet and the text readable throughout.
