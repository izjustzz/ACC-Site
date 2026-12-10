# AWS Student Builder Group — website

New site for the AWS Student Builder Group (GWU student club), built from scratch.
It replaces an older site that lived in the same repo — **do not look for, reference, or reuse the old site's code.**

Note: the club was previously called "Cloud Club". The domain still says that; the name on the site is **AWS Student Builder Group**.

## Stack
- **Astro 7**, static output only (GitHub Pages). Node ≥ 22.
- Plain CSS: design tokens on `:root` in `src/styles/global.css` (dark overrides live under `:root[data-theme='dark']`, switched by the nav's toggle in `src/scripts/theme.ts` and saved in localStorage; light is the default, and an inline script in `Base.astro` applies a saved choice before paint). Use tokens, never hard-coded colors, component styles scoped in `.astro` files. No Tailwind.
- Fonts: Geist + Geist Mono (Google Fonts, loaded in `Base.astro`).
- Keep client JS minimal; interactive pieces are plain TS modules in `src/scripts/`.

## Commands
- `npm run dev` — dev server on :4321 (also defined in `.claude/launch.json` for the preview pane)
- `npm run build` — static build to `dist/`
- `npm run preview` — serve the build

## Structure
- `src/pages/index.astro` — home page (currently just the hero)
- `src/layouts/Base.astro` — `<head>`, meta, fonts
- `src/components/Hero.astro` — framed hero card: nav, copy, corner micro-type, sparkles, service strip
- `src/components/Nav.astro`, `ServiceStrip.astro`, `Sparkle.astro`
- `src/scripts/particle-cloud.ts` — canvas ASCII-character cloud (the user chose this over the earlier dot cloud): condenses on load, clears space around the copy (`[data-cloud-clearing]`), reacts to the pointer, breathes. It sizes itself to fit **between the nav and the bottom strip** — keep it clear of both. On narrow screens the cloud sits above the copy instead of around it. Respects `prefers-reduced-motion`.
- `public/CNAME` — custom domain (`gwuawscloudclub.com`); must stay in `public/`.

## Design direction
- Minimal, editorial, light: framed white card on a grey page, small centered nav with black pill button, two-tone headline (grey line / black line), tiny uppercase mono micro-type. Inspired by "Reboot" (dot-matrix halftone) and an editorial product-page reference.
- Brand colors (navy `#003181`, blue `#2074D5`, mint `#9FFCEA`, green `#38EF7D`, teal) are **accents only**, not fills. Prioritize aesthetics over strict brand rules.
- **Avoid trendy "AI-looking" effects** — no glows under buttons, no rainbow/gradient blobs. The user rejected the button glow.
- **Logos:** the robot mascot (`public/brand/mark.png`, transparent) is the nav/footer mark and favicon; the round "AWS Builder Group" badge is used for the apple-touch icon and the share image (`public/og.jpg`). Full-size originals live in the git-ignored `Logos/` folder.
- Nav links and CTAs are placeholders (`#about`, `#join`, …) until those pages exist.
- Always check changes at desktop and mobile (375px) widths.

## Git & deploy
- Repo: `izjustzz/ACC-Site`. Work happens on **`redesign`**. **`main` is the live old site — don't push to it** until the user decides to go live.
- `.github/workflows/deploy.yml` builds with `withastro/action` and deploys to Pages on push to `main` only.
- The user handles git themselves in VS Code — give step-by-step instructions rather than committing/pushing unless asked.
- Go-live steps (when the user is ready):
  1. On GitHub, create an `old-site` branch from `main` as a backup.
  2. Repo Settings → Pages → Source → **GitHub Actions**.
  3. `git push origin redesign:main --force` (histories are unrelated, so a normal merge/PR won't work).
  4. Confirm the Actions run goes green.

## Working with the user
- Discuss and agree on direction before building anything substantial.
- Build one section at a time; the hero is done, the rest of the home page is next.
