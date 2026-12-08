# Hoomies Fantasy — Build Plan (UI-only mock build)

> Source blueprint: `hoomies_frontend_ui_ux_plan.md` (design/UX source of truth).
> **Palette override:** the "Clean Pitch" palette (light, white-based; `src/shared/styles/tokens.css`) supersedes blueprint §2 (Night Pitch / Electric Lime).
> Mode: **UI pages on mock data**. No real API/auth yet. Real API gets wired later by swapping repositories.

## Architecture (feature-based clean architecture)
```
src/
  app/                       # thin route files only; compose feature UI
  features/<feature>/
    domain/types.ts          # entity types (pure TS, no React)
    data/repository.ts       # repository interface
    data/mock-repository.ts  # mock impl: async, simulated latency, flags for empty/error states
    data/fixtures.ts         # mock data (only place fixtures live)
    hooks/                   # TanStack Query hooks calling the repository
    components/              # feature UI
    index.ts                 # public API; other features import only from here
  shared/
    ui/  motion/  pitch/  lib/  styles/
```
Rules:
- presentation → hooks → repository interface → domain. Components never import fixtures.
- Features never import another feature's internals (only its `index.ts`).
- Later: add `data/api-repository.ts` per feature (types generated from OpenAPI) and switch the binding. No UI changes.

## Token-saving tactics
- Build one tier per session and review it in the browser before starting the next.
- One shared primitive set (Button, Card, Badge, Sheet, Table, Skeleton, Tabs, Input). Pages are mostly composition.
- Small fixtures: about 30 players, 6 teams, 5 gameweeks.
- One screenshot QA pass per tier (375px + 1440px).
- No unit/e2e tests in mock phase. Run only lint + typecheck + build.
- Architecture rules live in `CLAUDE.md`.

## Tier A — Core (est. 80–130k output / 5–10M processed)
- [x] Scaffold Next.js (App Router) + TS + Tailwind + pnpm; TanStack Query, lucide-react, sonner
- [x] Night Pitch tokens (`src/shared/styles/tokens.css`), fonts (Space Grotesk + Inter), reduced-motion base
- [x] `shared/ui` primitives
- [x] App shell: sidebar + top bar (desktop), bottom nav + More sheet (mobile), league switcher
- [x] Features: `leagues`, `team`, `players`, `leaderboard` (types, fixtures, mock repos, hooks)
- [x] Landing page (hero, SVG pitch-line draw)
- [x] Auth UI: login, register (UI only)
- [x] League overview dashboard
- [x] My Team: SVG tactical pitch, select slot, set captain (local), list alternative
- [x] Player market: search, position filter, pagination, player detail drawer + inline SVG price trend
- [x] Leaderboard (desktop table / mobile cards, "You" row)
- [x] Loading / empty / error states via mock flags
- [x] `CLAUDE.md` with architecture rules
- [x] lint + typecheck + build pass; screenshots 375/1440

## Redesign pass — "Clean Pitch" (light minimal + landing story + Rive keeper)
- [x] Tokens swapped to Clean Pitch (paper `#F6F7F4`, white surfaces, pitch green `#1F7A4D` as the one accent, night `#0E2A1D` for hero/stadium only); `cyan` removed; `color-scheme: light`
- [x] Hardcoded colours fixed (pulse-star glow, pitch, team pitch, button, input, medals, crest fixtures); no `c7ff3d / 5de6d0 / 080d0b` left in `src`
- [x] In-app pitch is a soft light field (`--color-pitch` + `--color-pitch-line`); no grain, glows or gradients in the app
- [x] Shell: white sidebar, soft-green pill for the active item, nav grouped Play / League, slimmer top bar, bottom nav 4 + More
- [x] Overview reduced to 3 parts: gameweek hero row (GW, deadline, one CTA) → team snapshot + top-5 table → "Next up" list; market pulse dropped
- [x] Team / Market / Leaderboard restyled: row-divider tables, quiet segmented filters, single-panel mobile lists
- [x] Landing scroll story (GSAP 3.15 + ScrollTrigger, MotionPath, DrawSVG, SplitText, Flip; `/` only): night hero with cursor football (inertia, spin, click-to-kick, touchline bounces), leaning player markers, magnetic CTAs → kick-off MotionPath (night fades to paper) → pinned Build your five (bench → 2-1-1 → 1-2-1, armband last) → passing move with points tally → pinned table race (Flip) → matchday scoreboard roll + shoot-into-the-net CTA
- [x] Touch: no cursor ball or magnetic CTAs. Reduced motion: static end states, no pins (verified)
- [x] Rive goalkeeper authored with the Rive CLI 1.6 (RML source + generator in `rive/keeper/`, shipped `public/rive/keeper.riv`); view model `Keeper` (lookX, isTyping, isHiding, isPeeking, success, fail) on state machine `Login`; all states verified headlessly (`screenshots/redesign/rive/`)
- [x] Login + register: split screen (white form card, keeper on a soft pitch panel; small keeper above the form on mobile); lazy `@rive-app/react-canvas` 4.36.0; static SVG keeper for reduced motion or load failure; mock submit → catch (success) or "fail" in the email → ball slips past
- [x] Docs: CLAUDE.md design-language rules updated
- [x] Real players + 5-a-side: the 17 league players from the salary sheet (price = new salary, 2 decimals; games + pts/game in market, drawer, slot panel, squad list; FWD → ATT), `SQUAD_RULES` in team domain (5 starters incl. 1 GK + 1 sub, 2-1-1/1-2-1/1-1-2, budget 55.00), compact five-a-side `Pitch` + bench tray, friends as managers (8) in leaderboard/leagues, landing "Build your five" (`screenshots/five-a-side/`)

## Landing ball journey + penalty game + player card
- [x] Hero penalty game (`landing/components/penalty-game.tsx`): aim arc + reticle and click (mouse), swipe up from the ball or tap the goal (touch), Left / Middle / Right buttons (keyboard, screen readers). Outcomes goal / save / post / bar / wide / over, net ripple, frame shake, Goals n/5 with icon pips, Reset + Play again, aria-live result
- [x] Rive hero keeper authored with the Rive CLI: `rive/hero-keeper/generate.py` → `scene.rml` → `public/rive/hero-keeper.riv` (view model `HeroKeeper`: lookX, diveL, diveR, jump; state machine `Penalty`). Lazy-loaded; SVG stand-in (`hero-keeper.tsx`) for reduced motion / failure, dived with GSAP
- [x] One persistent ball (`ball-journey.tsx` + `ball-store.ts`): J = sum of leg scroll progress; drawn between live `<BallStop>` rects (hero spot → kick-off centre spot → five centre → Bahr's feet → 5 pass nodes along `.pm-track-*` → your table row (rides the Flip climb) → matchday spot). Owners (hero game, matchday shot) only offset it; any scroll returns it to its stop
- [x] Build your five: ball lands on the centre spot, flips edge-on into Bahr's card, four cards fan out from behind, all five spread into the 2-1-1 (omar, amgad, belal, bahr C, mando; static landing copy, no fixtures); ball pops back out at Bahr's feet
- [x] `PlayerCard` + `CardFrame` in `shared/ui/player-card.tsx` (`toPlayerCard` in players)
- **Swap in the designed card:** export your SVG with `viewBox="0 0 100 140"` (5:7), make it a component (e.g. `src/shared/ui/card-frames/hoomies-frame.tsx`, `aria-hidden`, `absolute inset-0 size-full`, colours via `var(--color-*)`), then either replace the body of `CardFrame` in `src/shared/ui/player-card.tsx` (every card changes) or pass `frame={<HoomiesFrame />}` per card. Keep the top ~55% light enough for the rating/avatar and the bottom band for name + stats, or move the content blocks in `PlayerCard`.

## Tier B — Competition + social (est. +60–100k / +4–8M)
- [x] Gameweeks list + detail (status timeline)
- [x] Matches list + match detail (lineups, stats overview)
- [x] Reservations list + detail + RSVP
- [x] Cards inventory + activation confirm
- [x] Notifications inbox + bell badge
- [x] Forgot/reset/verify email UI, league create/join + onboarding empty state
- [ ] QA pass (route smoke tests only so far; no screenshot/visual pass)

## Tier C — Admin + polish (est. +80–120k / +5–10M)
- [x] Admin home, members, applications/link requests, rules editor, market updates, scoring
- [ ] GSAP page intros, transfer/captain microinteractions
- [ ] Rive crest (no-team / onboarding state) with SVG fallback
- [ ] Empty-state illustrations, a11y + reduced-motion pass
- [ ] QA pass

## Later — Real API (needs OpenAPI file in this folder)
- [x] Generate types with `openapi-typescript`; shared http client (bearer, refresh lock, 204, error normalization)
- [x] Auth session + route guards
- [x] Per feature: `api-repository.ts` + DTO mappers, swap binding
- [ ] Vitest + Playwright for core flows

## Status / next up
_(updated at the end of each run)_

**2026-11-13 — Admin console + password/verification flows done; Tier B complete.** `pnpm lint`, `pnpm exec tsc --noEmit` and `pnpm build` pass (26 routes). Headless-Chrome pass in fixture mode (`NEXT_PUBLIC_DATA_SOURCE=mock`): all eight admin tabs render real fixture data with no console errors, and every league section + auth route returns content with no errors.
- Admin (`features/admin`, `/leagues/[leagueId]/admin`, Admin on the dial for admins/owners): one tabbed page — Members, Requests, Roster, Competition, Meetups, Rules, Market, Scoring. Role guard renders the league's "not allowed" state for non-admins. ~30 TanStack Query hooks (`hooks/use-admin.ts`) over `AdminRepository`; every mutation invalidates `["admin", leagueId]` and toasts. All eight tabs have loading/empty/error states.
- `mock-repository.ts` enforces the real state machine (no locking a draft, no price publish while a gameweek is `OPEN`, no points award before `FINALIZED`), so server-side rejections are exercised and surfaced; `api-repository.ts` is wired to the same contract.
- Auth: `forgotPassword` / `resetPassword` / `verifyEmail` / `resendVerification` added to the repository, mock + API implementations, hooks and `password-forms.tsx`. New static routes `/forgot-password`, `/reset-password`, `/verify-email` (the last two read `token` behind `<Suspense>`); login's "Forgot password?" is now a real link. The mock verify call resolves immediately, so with a token the page shows "Email verified"; without one it explains the link flow.
- Tier B was already built out in the same tree (gameweeks + detail, matches + detail, meetups + RSVP, cards + activation, activity inbox + header bell badge, league create/join onboarding); this run closed the remaining checkbox. Added the standard `loading.tsx` re-export to every new league route (admin, activity, cards, gameweeks + detail, matches + detail, meetups, players, settings) so navigations stay instant and the dev URL-data warning is gone.
Gaps: no screenshot/visual QA pass yet (headless DOM checks only); admin writes are mock-only until a backend is configured; Vitest/Playwright still deferred. Fixture mode needs `NEXT_PUBLIC_DATA_SOURCE=mock` or an empty `NEXT_PUBLIC_API_BASE_URL` — with neither, `config.ts` targets the local backend and `RequireSession` redirects league routes to `/login`.

**2026-10-20 — Create-or-join onboarding done (post-login no-league screen).** `pnpm lint`, `pnpm exec tsc --noEmit` and `pnpm build` pass.
- `/leagues` with no memberships no longer dead-ends on a link to `/register`: it renders `LeagueOnboarding` — two side-by-side panels, "Join with an invite code" (code field, `HSL-4K2P` shape, uppercase display) and "Create my league" (name 3–60 + optional description).
- New repository methods `createLeague` / `joinLeague` on `LeaguesRepository` (`POST /leagues`, `POST /leagues/join`) with mock implementations, plus hooks `useCreateLeague` / `useJoinLeague` (invalidate the league list so the switcher learns about it; create toasts the invite code to share). Both route straight into `/leagues/<id>` on success; server rejections show inline by the field.
- New standalone route `/leagues/join` (static, wins over `[leagueId]`) for adding another league from inside one; the switcher's "Create or join a league" row points there instead of the Coming Soon placeholder. It keeps `RequireSession`, no AppShell (no league id yet).
- `config.ts`: the hardcoded base URL became the fallback (`NEXT_PUBLIC_API_BASE_URL ?? http://localhost:5000`), so the env var overrides it again and the lint warning is gone. `.env.example` updated to match.
Gaps: no league edit/invite-code-rotate screen yet (owners see the code only in the create toast); the create panel sends `description` but the domain type has no field for it (server-side only for now); `/leagues/join` isn't in the dial.

**2026-10-20 — Real API wiring done (the first three "Later — Real API" boxes; tests still open).** `pnpm lint`, `pnpm exec tsc --noEmit` and `pnpm build` pass; the app runs on the fixtures with `NEXT_PUBLIC_DATA_SOURCE=mock` or an empty `NEXT_PUBLIC_API_BASE_URL` (the base URL otherwise falls back to the local dev backend).
- Connection: `NEXT_PUBLIC_API_BASE_URL` (origin, no trailing slash) + `NEXT_PUBLIC_DATA_SOURCE=mock` to force fixtures while a URL is set — documented in `.env.example`. `pnpm gen:api` regenerates `src/shared/api/schema.ts` from `openapi.yaml`.
- `src/shared/api/`: `schema.ts` (openapi-typescript) · `config.ts` (`isApiEnabled`) · `session.ts` (JWT + refresh token in `localStorage`, single-flight refresh so parallel 401s share one rotation) + `session-hooks.ts` (`useSession`/`useSessionHydrated`, deliberately outside the barrel so Server Components can import it) · `http.ts` (`apiFetch`, `ApiError` with status/code, 401 → refresh → one retry) · `mappers.ts` (positions, centipoints, derived crest/initials).
- Wired features each gained `data/api-repository.ts` and a one-line binding in `data/index.ts`: auth (login/register + `RequireSession` guard), leagues (list + detail fan-out; `/leagues` redirects to the fixture in mock mode and resolves `FirstLeague` in API mode), players (list fetched wide then filtered/sorted/paged in memory, detail + price-history sparkline, market movers), team (rules → `TeamRules`, formation-ordered slots, `signPlayer`, captain), leaderboard (standings + gameweek-delta points).
- Transfers are real: `useSignPlayer` (one idempotency key per attempt) → `POST /teams/me/transfers` → refetched `MyTeam`; `Dossier` (now takes `leagueId`) and the player drawer call it instead of the old mock toast, and the drawer surfaces the `signingCheck` reason before you confirm.
- API gaps are derived in the repositories/mappers, never faked in UI: crest code/color + manager initials from names, `season` from the activation year, `nextMatch`/`lastResult` = null (no club identity in the spec), `games/points/ppg` = 0 on squads, list-endpoint price/rating deltas = 0, gameweek `SCORING` → `LOCKED`, API `ST` ↔ app `ATT`. `INELIGIBLE` joined `PlayerStatus` (players + team squad) instead of faking SUSPENDED.
- Session rules: 404 on `teams/me` = no team yet; server rejections surface as plain `Error` messages through the existing toasts/error states; mock mode keeps `?mock=empty|error|slow` (api repositories bypass `mockCall`, so `?mock=` only affects fixtures).
Gaps: no Vitest/Playwright yet; captain is readable only through `localStorage` (`hoomies:captain`, reconciled against the open gameweek + squad) because the spec has no captain-read endpoint; a transfer doesn't invalidate leaderboard keys (standings don't change on a transfer); Tier B screens (gameweeks, matches) still use fixtures; `?mock=` is inert in API mode.

**2026-10-20 — Landing preloader + framed trophy-wall hero done.** `pnpm lint`, `pnpm exec tsc --noEmit` and `pnpm build` pass; no console errors in the QA run. Screenshots: `screenshots/framed-hero/` (contact sheets per width: preloader 250ms/1.5s/3.5s/handoff/done + scroll 0-150% at 1440, 768, 375, 320; reduced motion 1440 + 375; hero/penalty game after the scene).
- `Preloader`: 3:2 card + viewfinder readout, six-blade iris (GSAP proxy `r`, twist = (1 - r/open)·40°), frames swap behind the shut iris every 208ms (iris 52ms each way), outlined HOOMIES wordmark = `role=progressbar`, Skip + Esc, plays on every load of / (reload included; scroll reset to top), waits for fonts + real photos (capped 3.5s), then grows to full bleed (1.2s, inner 1.18) and unmounts over the identical FramedHero plate.
- `FramedHero`: sticky stage (no GSAP pin), plate/mat tween from the stage to the measured `.fh-slot`, flanking "The season, / framed." + CTAs, then the trophy wall (WALL list from the comp as a 1440x900 artboard on lg; single column below lg) and the natural sticky exit into the penalty-game Hero. The site header moved here; Hero's title is now an h2.
- Photos: real shots in `public/landing/celebrations/` (4 supplied by the owner: Messi, Ronaldo, Griezmann, Salah, all small, 380–772px; 3 from Wikimedia Commons: Pelé PD, Shakhtar CC BY-SA 2.0, Cristiano Ronaldo Siuu by YantsImages CC BY-SA 4.0 = hero plate (2125px)). Credits are in the Matchday footer. Swap in higher-res, licensed shots before launch.
Gaps: scroll rail has no labels (they collided with the CTA column at 1440); the "[PHOTO n] PLACEHOLDER" tag from the comp is omitted; phones' wall travels with the frame as one column (parallax is per item only); tuned headless at 1440x900, 768x1024, 375x812, 320x568, not on real devices; on a client-side navigation to `/` the inline intro script doesn't run (`decideIntro()` in the Preloader covers it; untested whether React logs a dev warning for the script tag there).

**2026-10-20 — Market as a game menu ("Choose your line…" → "Choose your signing") done.** `pnpm lint`, `pnpm exec tsc --noEmit` and `pnpm build` pass; no console errors in the QA run. Screenshots: `screenshots/market-menu/` (picker + `?position=MID` at 320/375/768/1440, picker hover/focus/loading, GK roster (3 players), deep link `?p=3esmat&position=MID`, keyboard-moved rim window, confirm + signed toast, drawer, reduced motion (static stage twin), `?mock=error|empty|slow`).
- The market is now a `night` surface (documented exception in CLAUDE.md). New tokens: `night-raised`, `night-line`, `chalk`, `chalk-muted`; `.night-stage` / `.night-theme` in base.css.
- Step 1 `PositionPicker`: 4 slanted cut-paper posters (staggered heights, art breaks the frame, caption plate, sibling dim + lift + line-draw on hover/focus), budget meter, 4 skeleton parallelograms, error/empty states. Mobile = 4 slanted strips with the art cropped right.
- Step 2 `PositionRoster`: huge name, `night-raised` arena disc with the re-themed Rive stage (`public/rive/market-stage.riv`, night palette) + PlayerCard, `DiamondRoster` (5-slot window on the rim; chevrons, wheel, Arrows/Home/End/Enter; horizontal row below lg), `Dossier` (name bar, rating pips, RTG box + position badge, dotted stat rail, squad slot row with the swap-out marked, unchanged sign/confirm flow), notched Back ribbon (back chip on mobile), sort + expandable search.
How to try: `/leagues/sunday-league/market` → pick a poster → browse with the diamonds / wheel / arrows / swipe → Sign a player you don't own (e.g. `?position=DEF&p=khedr`).
Gaps: the art is static SVG (no Rive); the rim window jumps (no slide) when it scrolls; the lg arena aspect is fixed (10/11), so very long names shrink rather than wrap; signing is still a mock toast.

**2026-10-19 — Rotary dial shell + market select screen done.** `pnpm lint`, `pnpm exec tsc --noEmit` and `pnpm build` pass; no browser console errors across the QA run. Screenshots: `screenshots/rotary-market/` (dial rest / mid-drag / snapped / keyboard at 1440 + 375, overview, market with different players + confirm + signing burst, reduced motion, `?mock=empty|error|slow`, 320px overflow check; Rive captures in `rive/`).
- Shell: sidebar + bottom bar replaced by `RotaryNav` (`features/app-shell`): Rive dial (`public/rive/rotary-dial.riv`, built from scratch in RML) over a real `<nav aria-label="League">` of Links (aria-current, roving tabindex). Drag/flick with momentum + snap, mouse wheel, click, arrows/Home/End/Escape + Enter. Static SVG twin for reduced motion / load failure. Dial: Overview, My team, Market, Leaderboard, Gameweeks, Matches, Players, Meetups, Cards (+ Admin for admins).
- Overview: `GameweekHero` (giant GW numeral, live d/h/m/s countdown, season pip track, one CTA) → `LivePitch` (tap any of your five or the sub for their card + numbers) + `TableRace` (Season / GW toggle re-sorts with View Transitions) → `NextUpStrip` tickets. Old overview parts are still exported but unused.
- Market: `PlayerSelect` replaces the table: Rive walk-out stage (`public/rive/market-stage.riv`: ghost position word, rating ring, swap whip, signing burst) + PlayerCard, stat bars (rating, form, pts/game "—" at 0 games, salary, salary change), roster listbox (arrows/Home/End, Enter = details drawer), quiet segmented filters + search inside the screen, budget meter. Sign follows `team.rules` via `signingCheck` (like-for-like swap, budget, in-squad, status) and is still a mock toast. Old `player-market.tsx` deleted.
- Added `loading.tsx` to league routes (fixes the dev "URL data outside Suspense" instant-navigation warning).
How to try: `/leagues/sunday-league`, then drag or scroll the dial (desktop: left edge; phone: bottom dome), or Tab into it and use the arrows + Enter. Market: `/leagues/sunday-league/market`, then arrows / swipe / roster, and Sign a player you don't own (e.g. `?p=3esmat`).
Rebuild Rive: `python3 rive/rotary-dial/generate.py && rive rive/rotary-dial --once && cp rive/rotary-dial/build/rotary-dial.riv public/rive/` (same for `market-stage`).
Gaps: the .riv files are unsigned (`--once`; no `rive login`); dial physics were tuned with a mouse and headless drags, not real phones (touch flick feel, iOS safe-area dome); the dial's Rive slots are fixed at 10 (adding a section means regenerating the RML); the market stage embeds the full Space Grotesk Bold (~86KB, not subset: no fontTools); signing doesn't change data yet (mock toast); Activity/Settings are only reachable from the header.

**2026-10-19 — Ball journey + penalty game + player card done.** lint, typecheck and build pass. Screenshots: `screenshots/ball-journey/` (1440 + 375: hero aim/shot/goal, legs and checkpoints 04-13, five flip/card/fan/spread/done, reduced-motion hero + five; Rive keeper states in `rive/`).
How to play: `/` → aim at the goal and click (or swipe up from the ball on a phone, or the Left/Middle/Right buttons); top corners beat the keeper. Then scroll.
Rebuild the hero keeper: `python3 rive/hero-keeper/generate.py && rive rive/hero-keeper --once && cp rive/hero-keeper/build/hero-keeper.riv public/rive/`.
Gaps: keeper guesses at random (no aim reading); the hidden five leg uses five-pin progress 0.80-0.88, retune if the pin length changes; ball journey timing tuned on 1440x900 and 375x812 only; the hero keeper .riv is unsigned (`--once`).

**2026-10-19 — Real players + 5-a-side done.** lint, typecheck and build pass; `grep -ri "\bXI\b|eleven|15-man|FWD" src` is empty. Screenshots: `screenshots/five-a-side/` (team + market at 375/1440, landing "Build your five" mid/end at 375/1440).
Mock team (eyad): omar (GK), amgad + belal (DEF), bahr (MID, captain), mando (ATT); sub 3bassy. 53.58 of 55.00 used. The requested khedr + farghal came to 61.68, so belal and 3bassy keep it legal.
Gaps: no swaps/transfers/formation switching on My Team yet (formation comes from `rules.formation`); player status is all AVAILABLE (sheet has none); leaderboard totals and the landing table race points are still made up; match fixtures still use the generated clubs.


**2026-10-19 — Redesign pass done ("Clean Pitch").** lint, typecheck and build pass. Screenshots: `screenshots/redesign/` (every page at 375 + 1440, landing scroll checkpoints, login idle/typing/hidden/peeking/fail, reduced-motion landing + login, Rive state captures in `rive/`).

How to run: `pnpm dev` → `/` (move the mouse over the hero and click the pitch), then `/login` (type an email, focus the password, toggle Show; an email containing "fail" makes the keeper concede) → `/leagues/sunday-league`.
Rebuild the keeper: `python3 rive/keeper/generate.py && rive rive/keeper --once && cp rive/keeper/build/keeper.riv public/rive/`.

Known gaps / rough edges:
- The keeper .riv is unsigned (`--once`); fine for the web runtime (no scripts). `rive push` to hand it to a designer needs `rive login`.
- Landing pins (XI, table) add ~4 viewports of scroll; tune `end` values after real-device feedback. ScrollTrigger refreshes on resize only.
- After a success celebration the keeper's arms snap back to the arms layer (the app navigates away first, so it is rarely seen).
- Market "Transfer in" still only toasts; My Team still lacks swaps (unchanged from Tier A). No dark theme by design.

Next up: the remaining Tier C polish (GSAP page intros + transfer/captain microinteractions, Rive crest with SVG fallback, empty-state illustrations, a11y + reduced-motion pass) and a real screenshot/visual QA pass over the Tier B screens and admin console. Vitest + Playwright for the core flows (login → league → transfer → captain → admin write) is still open.

**2026-12-06 — Transfers, bench replacement and substitutions fixed.** lint, typecheck, tests and build pass (`eslint src tests --max-warnings=0`, `tsc --noEmit`, `pnpm test`, `pnpm build`).
- One domain source of truth in `features/team/domain/lineup.ts`: the formation is derived from the players actually owned (`resolveFormation`/`buildLineup`), never from a hardcoded shape. Transferability is decided by rebuilding the squad after the exit (`canSwap`/`swapBlockReason`): any starter or bench player can go out, in any line, as long as the resulting XI still has a keeper, one player in every outfield line and a legal formation. The incoming starter must remain a starter; a bench replacement must remain on the bench.
- Mock and API repositories use the same rule. Transfers stay one atomic request/call, preserve squad size, budget, team-player limit and eligibility, and reject an explicit invalid outgoing player instead of silently picking someone else. The captain is cleared when they leave or drop to the bench.
- My Team now has bench ↔ XI substitution (cross-position when the new XI is legal), recalculated formation and immediate pitch/list/panel/budget updates through the React Query cache (no reload). The market's "Find a replacement" and the squad board open all positions (`?position=ALL&out=<id>`); invalid lines/targets show the exact reason and a "choose another player" action.
- Tests: `tests/team-lineup.test.ts` (11 tests) covers formation derivation, starter DEF→MID / MID→ATT / ATT→DEF where legal, invalid cross-position swaps, bench DEF→MID/ATT/GK, substitutions, illegal XIs, squad size, full-squad exits, atomic over-budget rejection, cross-position transfer persistence, bench replacement, captain clearing and persisted lineups. `npm test` runs them on Node's built-in runner with the small `tests/ts-hooks.mjs` resolver (`@/` + extensionless imports).
- Gap: `openapi.yaml` exposes no manager-lineup write (only `POST /transfers`), so in API mode a substitution is reconciled through the same `localStorage` pattern as the captain (`hoomies:lineup`); it is never allowed to invent players and is discarded when the server squad no longer matches. Mock mode persists fully in memory. No browser E2E yet (Vitest/Playwright still open). `next build` also warns that Next 16.4.2 has a known security advisory; the build continues after a retry.

**2026-12-08 — Replacement budget uses the server balance.** The sign/replace check compared the incoming price with `remaining + outgoing.price`, but `remaining` was derived from the squad's *current* prices. A salary review after purchase therefore silently changed the money on screen (one player bought for 8 was later priced 1,000, so a 9,962 balance looked like 8,970), and affordable replacements were blocked as "over budget". `loadMyTeam` now uses the server's authoritative `budgetUnits` (`budgetFromRemaining`), so the screen and `POST /transfers` agree: the incoming player is checked against `remaining + sale` and salary moves no longer alter the balance. Added regression tests in `tests/team-lineup.test.ts` (sale covers the gap; exact-boundary mock transfer; balance not derived from today's prices) and in the backend `transfers.service.spec.ts` (sale credited before the check; rejection only when the sale still leaves a shortfall). 14 frontend tests and 31 backend tests pass, `tsc` and `eslint --max-warnings=0` clean.
