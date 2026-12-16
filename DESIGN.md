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

<!-- impeccable:design-map -->
Name: Lower League Manager
Colors: primary: pitch-green #12613a; tertiary: ember #c2410c; neutral: warm-paper #f5f4ee; primary: pitch-green-deep #0b462a; primary: pitch-green-soft #e4f0e8; primary: pitch-green-bright #6fd19a (+15 more in the sidecar)
Fonts: system-ui (display, headline, title, brand, lead, body, label, subtitle, body-sm, support, score)
Type sizes: display clamp(2.1rem, 5vw, 3.4rem), headline clamp(1.45rem, 3vw, 1.9rem), title 1.05rem, brand 1.05rem, lead clamp(1.05rem, 2vw, 1.2rem), body 1rem, label 0.8rem, subtitle 1.1rem, body-sm 0.95rem, support 0.875rem, score clamp(2rem, 6vw, 3rem)
Spacing: 2xs 0.4rem, xs 0.5rem, sm 0.75rem, md 1rem, lg 1.25rem, xl 1.5rem, 2xl 2rem, gutter clamp(1rem, 4vw, 2rem), page-padding clamp(2.5rem, 6vw, 4.5rem), section-gap clamp(3rem, 6vw, 4.5rem)
Radius: xs 0.45rem, sm 0.5rem, md 0.75rem, lg 0.9rem, event-card 0.14rem
North Star: "The Touchline Ledger"
Rules:
- The One Green Rule. Forest green is the only accent hue; every link, brand mark, eyebrow, and primary action draws from the pitch-green family.
- The Warm Paper Rule. Large surfaces stay neutral: warm paper for the page, chalk or night-surface for content.
- The Ember-Only-Focus Rule. Ember and ember-bright mark keyboard focus and nothing else.
- The Tight Heading, Relaxed Body Rule. Headlines tighten tracking and leading (-0.03em/1.1 for display, -0.02em/1.2 for headline) while body copy keeps a 1.6 line-height and a 40rem measure.
- The Quiet Scoreboard Rule. No display faces, no all-caps headings, and no decorative type.
- The 72rem Ledger Rule. All page content lives inside the centered 72rem container with fluid gutters.
- The Generous Section Gap Rule. Use `clamp(3rem, 6vw, 4.5rem)` between major sections and keep internal gaps at 1rem or less.
- (+4 more)
Don't:
- Don't add heavy, ambient, floating, or glow shadows, or nest cards inside cards.
- Don't use colored left-border side stripes on callouts or cards; use a full 1px border and a soft background tint.
- Don't use broadcast sports graphics: neon highlight bars, aggressive all-caps tickers, glossy dark panels, or hype-driven motion.
- Don't imitate legacy sports-plugin sites: unspaced data walls, beveled buttons, flashing widgets, cluttered sidebars, or poor mobile behavior.
- Don't introduce a second accent hue or use ember/orange outside the focus outline.
- Don't use pill or capsule containers, sharp 0px corners, or radii above 0.9rem.
- Don't add decorative fonts, webfont requests, or a second type family.
- Don't hard-code club names, crests, or club-specific colors into the design system; the palette is club-agnostic.
Components (10): Skip Link, Eyebrow, Feature Card, Callout, Site Footer, Not Yet Built, Primary Button, Secondary Button, Text Input, Text Link
Full: .impeccable/design-full.md (read a section when you need its detail)
