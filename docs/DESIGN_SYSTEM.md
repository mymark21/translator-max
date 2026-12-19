# Translator Max Design System

Engineering spec for all app UI. Tokens, radii, and patterns below are enforced by
`npm run lint:ui` (`scripts/lint-ui.js`) where machine-checkable.

## 1. Color Tokens

| Role | Token family | Typical usage |
| --- | --- | --- |
| Primary brand | `indigo` (`indigo-600` / `indigo-700`) | Primary buttons, links, focus rings, active tabs |
| Neutral | `slate` | Page background `bg-slate-50`, text `text-slate-900`, borders `border-slate-200` |
| Pro identity | `gold` (`gold-*` + `.pro-gold-chip` / `.pro-gold-cta`) | Every Pro badge, Pro CTA, Pro upsell accent |
| Success / status | `emerald` / `amber` / `red` | Status, quota, warnings, errors |
| Surfaces | `white` + `border-slate-200` | Cards, panes, inputs on `bg-slate-50` |

Hard rules:

- **Forbid raw `blue-*`** in app UI. Use `indigo-*` instead. The only exception is an
  explicit third-party brand button (e.g. Facebook share button in `SharePrompt.tsx`).
- **Forbid raw `gray-*`** in app UI. Use `slate-*`.
- Never use `blue-*` / `gray-*` for brand accents, hover states, icons, or text.
- Status colors are semantic only; do not use them decoratively.

## 2. Radius & Control Heights

- Primary cards / panels: `rounded-2xl`
- Buttons, inputs, selects, textareas: `rounded-xl`
- Badges, chips, pills, avatars: `rounded-full`
- Buttons:

| Size | Height | Notes |
| --- | --- | --- |
| `sm` | `h-8` | Compact toolbar / icon actions |
| `md` | `h-9` | Default action button |
| `lg` | `h-11` | Primary page CTA |

- Icon-only buttons keep a minimum 32×32px hit area and an `aria-label`.
- Use shared primitives from `components/ui/` before writing one-off classes.

## 3. Tailwind v3.4 Strict Compatibility

The project runs Tailwind CSS **v3.4**. Tailwind v4-only utilities are invalid and
must not be used:

- Forbidden: `shadow-2xs`, `shadow-xs`, `backdrop-blur-xs`
- Use instead:
  - `shadow-sm` / `shadow-md` (standard utilities)
  - `shadow-card` / `shadow-subtle` (defined in `tailwind.config.js`)
  - `backdrop-blur-sm`
  - `.no-scrollbar` for hidden scrollbars on scrollable strips

## 4. Workspace & Interaction Invariants

### Dual-pane translator layout

- MUST use `grid grid-cols-1 lg:grid-cols-2` with **`min-w-0` on both panes**.
- Never use `flex flex-col lg:flex-row` + `flex-1` panes without `min-w-0`; flex
  children with long unbroken text will overflow the page horizontally.
- Wrap translator pages in `components/workspace/TranslatorShell.tsx`; wrap tool
  pages in `components/layout/ToolPageLayout.tsx`.

### Output pane header

- Visible action buttons in the output header: **max 3**.
- Secondary actions (share, download variants, TTS, history, etc.) belong in a
  `More ▾` menu or the bottom `Export ▾` menu.
- Never render marketing, share-reward, or Pro banners **inside** the translation
  output pane.

### Symmetric footer bars

Both panes end with a matching footer bar:

- Left pane footer: `Clear` + character counter/quota chip + `Translate` / `Stop`.
- Right pane footer: status/latency indicator + `Export ▾` + `Copy`.

## 5. Minimal-Presence Ad & Conversion Budget

- **No 314px right sidebar ad rail.** Workspace is centered at `max-w-6xl`.
- Navbar has **at most 1 restrained Pro button**; no `Share +10` pill in the navbar.
- Ads:
  - **Unified top-strip placement on all translator pages**: ONE calm, centered
    `beforeToolAd` strip between the page Title/Description and the translator
    workspace, rendered via `ToolPageLayout` (or `FileWorkspace` for file pages).
  - Exact fixed sizes to guarantee zero CLS: `AD_SIZES.TOP_STRIP` — `320×100`
    Large Mobile Banner on `<1024px`, `728×90` leaderboard at `lg` (`1024–1279px`),
    and `970×90` large leaderboard at `xl` (`≥1280px`) for US/UK/CA/AU RPM.
    The AdSlot frame uses a tight `4px` padding so the 320px creative fits inside
    360px phones with `px-4` page padding without clipping.
  - **AdSense script loading architecture**: a tiny synchronous inline
    `<script id="tm-adsense-boot">` in `<head>` (`app/layout.tsx`, production
    only) reads `tm:pro_hint` / `tm:auth_hint` / `tm:free_hint` from
    `localStorage` and injects `adsbygoogle.js` at t = 0ms during HTML parse for
    guests and verified-free returning users (free hint TTL 15 min). Pro hints
    always bail; auth hints without a fresh free hint bail until
    `SubscriptionContext` verifies. No server-side cookies/headers are read, so
    Static SSG is preserved. `AdSenseScript` is the fail-closed client fallback
    (`strategy="afterInteractive"`) and never mounts a duplicate script if the
    `<head>` boot script already injected `#google-adsense`.
  - Keep a `mb-5 sm:mb-6` (20–24px) bottom gap between the ad strip and the
    workspace to protect against accidental clicks on the language selector /
    input bar, and tighten the header bottom margin to `mb-3 sm:mb-4`.
  - **No `afterToolAd` sandwiching on translator pages** (do not render a second
    ad below the workspace on the same page).
  - At most **1 subtle mid-content ad** on long pages (blog, landing, long docs)
    below the fold.
  - Reserve fixed height on ad slots to prevent CLS.
- Contextual Pro/Share prompts:
  - Only **outside** the translator card.
  - High-intent triggers only: character count ≥ 2000, PDF export, or ≥ 3
    translations in a session.
  - Dismissible for the session (do not re-show after dismiss until reload).

## 6. Verification

Before finishing any UI change run:

```bash
npm run lint:ui
```

It must exit with code 0 (zero violations) and report any file:line violations for
all four rules: Tailwind v4 utilities (`tailwind-v4-utility`), legacy `blue-*`
classes (`legacy-blue`), raw `gray-*` classes (`legacy-gray`), and unprotected
dual-pane flex rows (`dual-pane-flex-row`).
