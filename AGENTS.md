# Contributor and agent conventions

## Spelling and language

- Use **American English** spellings everywhere in code, identifiers, UI copy, documentation, tests,
  commit messages, and comments — for example:
  - "Match Center", not "Match Centre"
  - "color", not "colour"
  - "behavior", not "behaviour"
  - "canceled", not "cancelled"
  - "organized", not "organised"
  - "license", not "licence"
  - "program", not "programme"
- Also use "center" (not "centre"), "gray" (not "grey"), and "canceled/canceling" (not
  "cancelled/cancelling").
- Check new public/admin copy, identifiers, comments, and docs for British spellings before finishing
  a change.
- Exception: the database/API status token `cancelled` is a legacy stored value. Keep it for
  compatibility (or migrate it deliberately) and display it in UI copy as "Canceled".
