---
name: Lower League Manager
description: Calm, practical, trustworthy matchday ledger for amateur football clubs and leagues.
colors:
  pitch-green: "#12613a"
  pitch-green-deep: "#0b462a"
  pitch-green-soft: "#e4f0e8"
  pitch-green-bright: "#6fd19a"
  pitch-green-bright-hover: "#96e3b6"
  pitch-green-night-soft: "#1b3327"
  warm-paper: "#f5f4ee"
  chalk: "#ffffff"
  ink: "#17231d"
  moss-gray: "#4f6057"
  rule-gray: "#d6ddd7"
  ink-on-pitch: "#08120c"
  night-paper: "#0f1713"
  night-surface: "#16221c"
  night-ink: "#edf4ef"
  night-moss: "#b3c5ba"
  night-rule: "#2b3d33"
  ember: "#c2410c"
  ember-bright: "#fbbf24"
  card-yellow: "#efc34d"
  card-red: "#d94f43"
typography:
  display:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "clamp(2.1rem, 5vw, 3.4rem)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  headline:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "clamp(1.45rem, 3vw, 1.9rem)"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1.05rem"
    fontWeight: 700
    lineHeight: 1.3
  brand:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1.05rem"
    fontWeight: 750
    lineHeight: 1.6
    letterSpacing: "-0.01em"
  lead:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "clamp(1.05rem, 2vw, 1.2rem)"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "0.8rem"
    fontWeight: 700
    lineHeight: 1.6
    letterSpacing: "0.08em"
  subtitle:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1.1rem"
    fontWeight: 700
    lineHeight: 1.3
  body-sm:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "0.95rem"
    fontWeight: 400
    lineHeight: 1.5
  support:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  score:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "clamp(2rem, 6vw, 3rem)"
    fontWeight: 750
    lineHeight: 1
    letterSpacing: "-0.03em"
rounded:
  xs: "0.45rem"
  sm: "0.5rem"
  md: "0.75rem"
  lg: "0.9rem"
  event-card: "0.14rem"
spacing:
  "2xs": "0.4rem"
  xs: "0.5rem"
  sm: "0.75rem"
  md: "1rem"
  lg: "1.25rem"
  xl: "1.5rem"
  "2xl": "2rem"
  gutter: "clamp(1rem, 4vw, 2rem)"
  page-padding: "clamp(2.5rem, 6vw, 4.5rem)"
  section-gap: "clamp(3rem, 6vw, 4.5rem)"
components:
  skip-link:
    backgroundColor: "{colors.pitch-green}"
    textColor: "{colors.chalk}"
    rounded: "{rounded.sm}"
    padding: "0.6rem 0.9rem"
  site-header:
    backgroundColor: "{colors.chalk}"
    textColor: "{colors.ink}"
    height: "4rem"
  brand:
    textColor: "{colors.ink}"
    typography: "{typography.brand}"
  eyebrow:
    textColor: "{colors.pitch-green}"
    typography: "{typography.label}"
  feature-card:
    backgroundColor: "{colors.chalk}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "1.25rem 1.3rem"
  callout:
    backgroundColor: "{colors.pitch-green-soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "1.25rem 1.4rem"
  site-footer:
    textColor: "{colors.moss-gray}"
    padding: "1.5rem 0"
  link:
    textColor: "{colors.pitch-green}"
  link-hover:
    textColor: "{colors.pitch-green-deep}"
---

# Design System: Lower League Manager

## Overview

**Creative North Star: "The Touchline Ledger"**

Lower League Manager should feel like a well-kept touchline ledger: calm, orderly, and easy to trust. Warm paper tones and forest-green ink carry the page, plain words label every action, and tables get the space and precision they deserve. Decoration stays out of the way; every visual choice should help a volunteer record a result or a supporter read the standings without friction.

The system is **calm, practical, and trustworthy**. It translates the order and legibility of a volunteer's record book into a responsive, accessible web interface: information is the main event, paper and surface tones separate regions, 1px rules define boundaries, and green is reserved for interaction and emphasis. Explicitly rejected are **broadcast sports graphics** (neon highlight bars, aggressive all-caps tickers, glossy dark panels, hype-driven motion) and **legacy sports-plugin sites** (unspaced data walls, beveled buttons, flashing widgets, cluttered sidebars, poor mobile behavior).

**Key Characteristics:**

- Warm paper background and chalk-white surfaces with deep ink-green text; forest green is the single accent hue (brightened in dark mode).
- System sans-serif typography with fluid display and headline sizes, clear weight hierarchy, and comfortable line lengths.
- 1px structural rules, modest corner radii (0.45rem–0.9rem), and a single hairline card shadow.
- Soft green tinted callouts and a high-contrast ember focus ring; light and dark color schemes are both first-class.
- Flat, tonal depth: hierarchy comes from surface contrast and borders, never heavy shadows.

## Colors

A grounded pitch-and-paper palette: forest green ink on warm off-white paper, with a single ember accent reserved for keyboard focus.

### Primary

- **Pitch Green** (`#12613a` light / `#6fd19a` dark, `pitch-green` / `pitch-green-bright`): the single accent hue for links, the brand mark, the eyebrow label, and primary actions.
- **Pitch Green Deep** (`#0b462a` light / `#96e3b6` dark, `pitch-green-deep` / `pitch-green-bright-hover`): hover and pressed states for green text and accent controls.
- **Pitch Green Soft** (`#e4f0e8` light / `#1b3327` dark, `pitch-green-soft` / `pitch-green-night-soft`): quiet tinted background for callouts and status notices.
- **Ink on Pitch** (`#ffffff` on light-mode green / `#08120c` on dark-mode bright green, `chalk` / `ink-on-pitch`): text and icon fills placed on solid green or ember surfaces.

### Neutral

- **Warm Paper** (`#f5f4ee` light / `#0f1713` dark, `warm-paper` / `night-paper`): page background in both color schemes.
- **Chalk** (`#ffffff` light / `#16221c` dark, `chalk` / `night-surface`): cards, header, and raised content surfaces; in light mode it also serves as light text on green fills.
- **Ink** (`#17231d` light / `#edf4ef` dark, `ink` / `night-ink`): primary body and heading text.
- **Moss Gray** (`#4f6057` light / `#b3c5ba` dark, `moss-gray` / `night-moss`): secondary copy, lead paragraphs, and footer text.
- **Rule Gray** (`#d6ddd7` light / `#2b3d33` dark, `rule-gray` / `night-rule`): 1px borders around cards and callouts, plus header and footer dividers.

### Focus

- **Ember** (`#c2410c` light / `#fbbf24` dark, `ember` / `ember-bright`): reserved exclusively for the 3px focus outline.
- **Card Yellow / Card Red** (`#efc34d` / `#d94f43`, `card-yellow` / `card-red`): the only non-green semantic colors, used solely for yellow- and red-card icons in the live event timeline.

### Named Rules

**The One Green Rule.** Forest green is the only accent hue; every link, brand mark, eyebrow, and primary action draws from the pitch-green family. Never introduce a second accent color; dark mode brightens green instead of shifting its hue.

**The Warm Paper Rule.** Large surfaces stay neutral: warm paper for the page, chalk or night-surface for content. Keep green for interaction, emphasis, and soft callout tints so that text and tables remain the dominant visual.

**The Ember-Only-Focus Rule.** Ember and ember-bright mark keyboard focus and nothing else. Never use orange for decoration, validation, status badges, or chart series.

## Typography

**Display / Body / Label Fonts:** A single native sans stack — `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`. It keeps the toolkit fast with zero webfont requests and reads as plain, dependable, and club-agnostic.

### Hierarchy

- **Display** (700, `clamp(2.1rem, 5vw, 3.4rem)`, line-height 1.1, tracking -0.03em, balanced wrapping): the single hero H1 on a page.
- **Headline** (700, `clamp(1.45rem, 3vw, 1.9rem)`, line-height 1.2, tracking -0.02em): section H2 headings.
- **Title** (700, 1.05rem, line-height 1.3): feature-card titles, page titles, and team names.
- **Brand** (750, 1.05rem, line-height 1.6, tracking -0.01em): the wordmark beside the brand mark.
- **Lead** (400, `clamp(1.05rem, 2vw, 1.2rem)`, line-height 1.6, measure up to 40rem): the hero introduction.
- **Body** (400, 1rem, line-height 1.6): default copy.
- **Body Small** (0.95rem, line-height 1.5): compact UI copy, card descriptions, nav links, and dense tables.
- **Support** (0.875rem, line-height 1.5): hints, footers, table headings, small buttons, and secondary event details.
- **Label** (700, 0.8rem, line-height 1.6, tracking 0.08em, uppercase): the eyebrow above the hero headline, badges, and compact timeline labels.
- **Subtitle** (700, 1.1rem, line-height 1.3): panel headings, callout titles, and event-feed headings.
- **Score** (750, `clamp(2rem, 6vw, 3rem)`, line-height 1, tracking -0.03em, tabular numerals): the live match scoreboard.

### Named Rules

**The Tight Heading, Relaxed Body Rule.** Headlines tighten tracking and leading (-0.03em/1.1 for display, -0.02em/1.2 for headline) while body copy keeps a 1.6 line-height and a 40rem measure. Preserve that contrast rather than tightening body copy to match headings.

**The Quiet Scoreboard Rule.** No display faces, no all-caps headings, and no decorative type. Numerals in tables should use `tabular-nums` so columns line up, and numbers never compete with headings for attention.

## Layout

The layout follows a fluid, centered single-column ledger. The container is `min(100% - 2 * clamp(1rem, 4vw, 2rem), 72rem)`: content never exceeds 72rem, and inline gutters scale from 1rem to 2rem. The header spans full width with a 4rem minimum height; main content carries vertical padding of `clamp(2.5rem, 6vw, 4.5rem)`.

Prose measures are capped for readability: the hero sits within 46rem, and lead paragraphs and section intros within 40rem. Feature cards use an auto-fitting CSS grid (`repeat(auto-fit, minmax(min(100%, 16rem), 1fr))`) with a 1rem gap, so layouts adapt without explicit breakpoints. Dark mode is a token swap under `prefers-color-scheme: dark`, not a separate layout.

Spacing follows a compact rem rhythm: 0.4rem, 0.5rem, 0.75rem, 1rem, 1.25rem, 1.5rem, and 2rem. Major sections and the status callout separate from what precedes them with `clamp(3rem, 6vw, 4.5rem)`; card and callout padding stays at 1.25rem block padding with 1.3rem–1.4rem inline padding.

### Named Rules

**The 72rem Ledger Rule.** All page content lives inside the centered 72rem container with fluid gutters. Do not add full-bleed content or a second container width without a deliberate exception.

**The Generous Section Gap Rule.** Use `clamp(3rem, 6vw, 4.5rem)` between major sections and keep internal gaps at 1rem or less. Larger spacing marks structural breaks; it never pads the inside of a card.

## Elevation & Depth

Depth is **flat and tonal**. Hierarchy comes from three layers — warm paper page, chalk or night-surface card, and soft green callout tint — each separated by a 1px rule-gray border rather than shadow. The only shadow in the system is a hairline lift on feature cards.

**Shadow Vocabulary:**

- `card-lift` — `0 1px 2px rgb(0 0 0 / 4%)` — feature cards, action tiles, crest chips, minute bubbles, and event cards.

Focus is an outline, not elevation: a 3px solid ember (or ember-bright in dark mode) outline with a 2px offset on every `:focus-visible` element.

### Named Rules

**The Hairline Lift Rule.** The only permitted shadow is `0 1px 2px rgb(0 0 0 / 4%)` on feature cards. Never add ambient, floating, modal, or glow shadows; use borders and tonal surfaces for every other layer.

**The Tint, Not Stripe Rule.** Callouts use a full 1px rule-gray border and a pitch-green-soft background tint. Never mark a callout or card with a colored left-side stripe.

## Shapes

The shape language is **modest and rule-bound**: gently rounded rectangles framed by solid 1px rule-gray borders. Radii stay small enough to feel like a printed ledger rather than an app template.

- `xs` — 0.45rem — brand mark (favicon) inside the header.
- `sm` — 0.5rem — skip link and small controls.
- `md` — 0.75rem — callouts and notices.
- `lg` — 0.9rem — feature cards.
- `event-card` — 0.14rem — tiny yellow/red card icons in the live event timeline (the only radius below `xs`).

Borders are always 1px solid `rule-gray` (`#d6ddd7`) in light mode or `night-rule` (`#2b3d33`) in dark mode. The skip link uses the same rounded form at 0.5rem. Nothing is clipped; there are no pill or capsule containers in the system, and the only stroke thicker than 1px is the 3px focus outline.

### Named Rules

**The Ledger Corner Rule.** Corners stay between 0.45rem and 0.9rem using the exact `xs`–`lg` radius tokens. The tiny `event-card` icon is the sole exception at 0.14rem. Do not use pill shapes, heavily rounded cards, or sharp 0px corners.

**The 1px Rule Rule.** Every framed surface is defined by a 1px solid rule-gray (or night-rule) border. Reserve thicker strokes for the 3px focus outline; never use decorative 2px+ borders.

## Components

### Skip Link

**Character:** an accessible escape hatch that stays out of sight until keyboard users need it. Positioned absolute at top 0.75rem and left 0.75rem with z-index 10, translated up by 200% until focused. Solid pitch-green background, chalk/on-pitch text, 0.5rem radius, padding 0.6rem 0.9rem, 700 weight, no underline. On `:focus` it returns to its resting position; it shares the global 3px ember focus outline.

### Site Header and Brand

**Character:** a quiet masthead, like the top rule of a ledger page. The header has a chalk (`--color-surface`) background, a 1px bottom border in rule-gray, and a minimum height of 4rem. The brand is an inline-flex link with 0.65rem gap, minimum height 2.75rem, 1.05rem/750 text with -0.01em tracking, and ink color that does not change on hover. Its 2rem square mark (the pitch-line favicon) uses a 0.45rem radius. There is no navigation menu yet; when added, links use the link color and keep the 3px ember focus outline.

### Eyebrow

**Character:** a small uppercase kicker that names the page's purpose before the headline. Label typography (0.8rem, 700, 0.08em tracking, uppercase) in pitch-green, with no margin or background chip. It sits above the display heading with a 0.5rem gap below the heading's top edge.

### Feature Card

**Character:** a plain index card — readable at a glance, never loud. Chalk or night-surface background, 1px rule-gray/night-rule border, 0.9rem radius, padding 1.25rem 1.3rem, and the single hairline `card-lift` shadow. The title is 1.05rem/700 at line-height 1.3 with a 0.4rem gap above supporting copy; supporting copy is 0.96rem in moss-gray with no bottom margin. Cards are informational list items, not interactive, so they have no hover or active styling. Cards sit in the auto-fitting feature grid with 1rem gaps and no nested cards.

### Callout

**Character:** a margin note with a soft green wash. Pitch-green-soft (`#e4f0e8` light / `#1b3327` dark) background, full 1px rule-gray border, 0.75rem radius, padding 1.25rem 1.4rem. Its title is 1.1rem/700 at line-height 1.3 with a 0.4rem gap above body copy. The callout uses a full border and tint — never a colored left stripe. No hover or active states.

### Site Footer

**Character:** the ledger's closing rule. A 1px top border in rule-gray/night-rule, 1.5rem block padding, and 0.875rem moss-gray text. The inner row uses flex-wrap with space-between alignment and a 0.5rem 1.5rem gap; each line is a plain paragraph with no margin. Links inside the footer, when added, follow the standard link tokens.

### Not Yet Built

Buttons, form inputs, chips, and data tables are not implemented in the placeholder site. When the admin area and public pages introduce them, build from the tokens above: pitch-green fill with chalk text for primary actions; chalk/night-surface with a 1px rule-gray border and 0.5rem–0.75rem radius for secondary controls and inputs; moss-gray helper text; the 3px ember focus outline with 2px offset; and tabular numerals in tables. Re-run `/impeccable document` once those components exist.

## Do's and Don'ts

### Do:

- **Do** use pitch-green (`#12613a`) in light mode and pitch-green-bright (`#6fd19a`) in dark mode as the only accent hue, for links, brand mark, eyebrow, and primary actions.
- **Do** keep the page on warm-paper (`#f5f4ee` / `#0f1713`) and content surfaces on chalk (`#ffffff`) or night-surface (`#16221c`), separated by 1px rule-gray (`#d6ddd7`) or night-rule (`#2b3d33`) borders.
- **Do** keep corner radii within the `xs`–`lg` scale (0.45rem, 0.5rem, 0.75rem, 0.9rem).
- **Do** show a 3px solid ember (`#c2410c` light / `#fbbf24` dark) outline with 2px offset on every `:focus-visible` element.
- **Do** keep the single hairline shadow `0 1px 2px rgb(0 0 0 / 4%)` on feature cards only.
- **Do** use the system sans stack, fluid clamp sizes, and 40rem–46rem prose measures.
- **Do** use `tabular-nums` for numeric table columns when tables are introduced.
- **Do** support both light and dark color schemes with the paired tokens; dark mode swaps values, not layout.

### Don't:

- **Don't** add heavy, ambient, floating, or glow shadows, or nest cards inside cards.
- **Don't** use colored left-border side stripes on callouts or cards; use a full 1px border and a soft background tint.
- **Don't** use broadcast sports graphics: neon highlight bars, aggressive all-caps tickers, glossy dark panels, or hype-driven motion.
- **Don't** imitate legacy sports-plugin sites: unspaced data walls, beveled buttons, flashing widgets, cluttered sidebars, or poor mobile behavior.
- **Don't** introduce a second accent hue or use ember/orange outside the focus outline.
- **Don't** use pill or capsule containers, sharp 0px corners, or radii above 0.9rem.
- **Don't** add decorative fonts, webfont requests, or a second type family.
- **Don't** hard-code club names, crests, or club-specific colors into the design system; the palette is club-agnostic.
