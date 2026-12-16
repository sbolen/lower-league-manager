# Contributing to Lower League Manager

Thanks for your interest in improving Lower League Manager.

## Licensing of contributions

Lower League Manager is released under the [MIT License](./LICENSE). By submitting a
contribution (code, documentation, or other material), you agree that your contribution is your
own original work and that it may be distributed under the MIT License.

Do not copy code, styles, templates, or assets from GPL/AGPL projects such as SportsPress or
AnWP Football Leagues. Those projects may be used as feature inspiration only.

Do not commit club-specific content — real club crests, player photos, player personal details, or
private operational data — to the open-source repository. Use the fictional sample data for demos
and tests.

## Development workflow

1. Use Node.js 26 (see `.nvmrc`) or another version supported by `engines` in `package.json`.
2. Install dependencies with `npm install`.
3. Start the local dev server with `npm run dev`.
4. Before opening a pull request, run:

   ```sh
   npm run check
   npm run build
   ```

`npm run check` runs type checking, formatting checks, and the unit test suite. CI runs the same
checks on every pull request.

## Code style

- Use American English spellings in all copy, documentation, comments, and identifiers ("Match
  Center", "color", "canceled", "gray", etc.).
- Formatting is enforced by Prettier; run `npm run format` to apply it.
- Keep TypeScript strict and avoid `any` where a precise type is practical.
- Public pages should remain accessible, mobile-friendly, and usable without client-side
  JavaScript unless interactivity requires it.
- Add unit tests for calculation logic such as standings and stat aggregation.
