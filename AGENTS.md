# Repository Instructions

- Before creating any commit that will be pushed to `origin/main`, run `npm run content:sync` from the repository root first.
- After `npm run content:sync` completes, include any required generated file updates in the commit, then push to `origin/main`.

## UI Rules

- All app UI must follow `docs/DESIGN_SYSTEM.md` (color tokens, radii, control heights, Tailwind v3.4 compatibility, workspace invariants, ad/conversion budget).
- Reuse existing primitives instead of one-off styles: `components/ui/`, `components/workspace/TranslatorShell.tsx`, and `components/layout/ToolPageLayout.tsx`.
- Before finishing any UI change, run `npm run lint:ui` and fix all reported violations (Tailwind v4-only utilities, raw `blue-*` classes, unprotected dual-pane flex rows).
