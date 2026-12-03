# Hoomies Fantasy — Frontend UI/UX & Implementation Blueprint

> **Audience:** Local AI coding agent implementing the frontend  
> **Product:** A private, friends-only fantasy football league platform with team building, player market, gameweeks, match tracking, scoring, cards, league administration, and real-world match reservations.  
> **Frontend stack:** Next.js App Router + TypeScript + Tailwind CSS + GSAP + SVG motion + Rive (via Rive CLI/runtime)  
> **Primary goal:** Make the product feel like entering a living football-fantasy universe—not a generic admin dashboard—while keeping every action fast, understandable, accessible, and connected to the existing backend.

---

## 0. Non-negotiable instructions for the implementation agent

1. **Inspect the existing repository and backend OpenAPI specification before coding.** Do not replace the backend contract with guessed routes or guessed DTOs.
2. Treat the API as the source of truth. The supplied OpenAPI describes endpoints under `/api/v1`; verify the actual base URL, response DTOs, request schemas, auth behavior, enum values, and error format from the backend implementation or live Swagger.
3. **Do not invent features the API does not support.** The visual system may be imaginative; the data and actions must remain real.
4. Build a polished, complete responsive product, not just a landing page or static Figma-like mockup. Loading, empty, error, permission-denied, success, and destructive-confirmation states are part of the design.
5. Prioritize a coherent visual system and excellent interaction details over using every animation library everywhere. Animation must clarify state or create atmosphere—not slow down ordinary tasks.
6. Use real API data whenever available. If temporary mock data is needed during development, isolate it behind fixtures and remove or clearly gate it before release.
7. Never hardcode IDs, user roles, league statuses, player prices, points, deadlines, or feature availability.
8. Use the exact route and payload shapes discovered in the API contract. Do not assume every endpoint accepts the same payload or that every action is available to every role.
9. Avoid a full-screen animation on every navigation. Use a short, consistent transition system and respect `prefers-reduced-motion`.
10. Before finishing, run lint, type checking, production build, and relevant tests; document any backend gaps or assumptions.

---

## 1. Product vision

### Experience concept: “The Hoomies Football Universe”

The product should feel like a premium football culture product made for a close group of friends: competitive, playful, dramatic, and slightly mysterious. Imagine a blend of a private club, a live match-day control room, and a fantasy football management game.

**Visual keywords:** nocturnal stadium, floodlights, dark pitch, electric lime, warm ivory, glassy score panels, oversized editorial typography, tactical chalk lines, subtle grain, animated crests, collectible cards, matchday tension.

**Avoid:** generic SaaS dashboards, purple-gradient AI templates, excessive glassmorphism, tiny low-contrast text, over-rounded cards everywhere, cartoon footballs, constant confetti, and animations that make tables or forms feel sluggish.

### Product principles

- **Fantasy first, usability always:** a striking visual identity wraps familiar and predictable interactions.
- **The next action is obvious:** users should quickly understand whether to build a team, submit an RSVP, set a captain, make a transfer, or check the leaderboard.
- **League context is always clear:** the active league and current gameweek should be visible in the application shell.
- **Competition feels alive:** score changes, rankings, match status, player price movements, cards, and awards should have meaningful visual feedback.
- **Friend-group identity:** support custom league names, avatars/initials, league crests, and a welcoming members experience where the API provides the necessary fields.
- **Mobile is a first-class experience:** team management and match-day actions must work comfortably on a phone.
- **Admin power should not overwhelm members:** role-specific navigation and actions should be clear, with admin controls grouped separately.

---

## 2. Recommended visual identity

### Color palette: “Night Pitch / Electric Lime”

Use a dark stadium base, vivid lime as the primary action color, and restrained cyan/amber/red semantic colors. Lime should feel like the illuminated pitch markings—not a glow effect on every component.

| Token | Hex | Purpose |
|---|---|---|
| `--bg` | `#080D0B` | Main page background; almost-black green |
| `--bg-elevated` | `#101915` | Main panels and navigation |
| `--surface` | `#15211B` | Cards, menus, secondary surfaces |
| `--surface-hover` | `#1D2D24` | Hover/active surface |
| `--border` | `#2B3B31` | Quiet separators and outlines |
| `--text` | `#F3F5EF` | Main text; warm off-white |
| `--text-muted` | `#A0ADA3` | Secondary copy |
| `--text-subtle` | `#6F7E73` | Metadata only; do not use for essential information |
| `--primary` | `#C7FF3D` | Primary CTA, selected states, key data |
| `--primary-pressed` | `#A8E625` | Pressed/active CTA |
| `--primary-ink` | `#11170B` | Text/icons on lime buttons |
| `--cyan` | `#5DE6D0` | Secondary highlight, live/technical details |
| `--amber` | `#FFBF69` | Pending, deadline, caution |
| `--danger` | `#FF6B70` | Errors, destructive actions |
| `--success` | `#72E6A6` | Success state |
| `--pitch-line` | `#314B39` | Low-opacity pitch markings |
| `--overlay` | `rgba(3, 7, 5, 0.72)` | Modal/backdrop overlay |

**Color rules**
- Lime is for the most important action or current selection, not every label.
- Use cyan sparingly for live signals or secondary emphasis.
- Amber communicates a pending deadline or warning; red communicates error/destructive state.
- Use semantic status labels and icons in addition to color.
- Gradients should be rare and atmospheric: e.g. a very subtle dark-green radial light behind the hero, not rainbow cards.
- Do not rely on glow to communicate hierarchy. Use spacing, contrast, typography, and shape first.

### Typography

Use a two-font system:
- **Display:** `Space Grotesk` or `Sora` for headings, scoreboard numbers, and editorial moments.
- **UI/body:** `Inter` or `Geist Sans` for controls, tables, descriptions, and forms.
- Use tabular numerals for points, prices, budgets, and rankings.
- Use condensed/italic display styling only for a few hero labels, not normal UI text.

Suggested scale:
- Hero title: clamp around `3.5rem–7rem`, tight line height, responsive.
- Page title: `2rem–3rem`.
- Section title: `1.125rem–1.5rem`.
- Body: `0.9375rem–1rem`.
- Metadata: `0.75rem–0.8125rem`, with adequate contrast.

### Shape, depth, and texture

- Use a consistent 8px spacing rhythm.
- Primary panels: 16–24px radius; controls: 10–12px; chips: pill shape.
- Use thin borders and subtle surface shifts before using shadows.
- Add a very low-opacity grain texture to selected hero/empty states only.
- Use tactical pitch geometry as a quiet motif: arcs, penalty-box lines, dotted routes, formation markers.
- Use custom SVG crests and player silhouettes where real imagery is unavailable. Avoid fake player photographs or logos that imply official licensing.

### Brand asset direction

Create a small, coherent asset pack:
- Abstract Hoomies crest/monogram.
- Pitch-line SVG pattern.
- Formation pitch SVG.
- Player-position markers and captain badge.
- Matchday flame/light streak accent (SVG, not a large raster).
- Card frames for special cards and awards.
- Empty-state illustrations that share one visual language.

Keep SVGs clean and editable. Prefer `currentColor`, CSS variables, and named groups so animations can target individual paths.

---

## 3. Frontend technology and architecture

### Core stack

- **Next.js App Router** with TypeScript.
- **Tailwind CSS** for layout and responsive styling; use CSS variables for design tokens.
- **GSAP** for controlled timelines, scroll reveals, route/hero transitions, and orchestrated SVG motion.
- **SVG + CSS animations** for icons, pitch lines, charts, badges, card flourishes, and small feedback moments.
- **Rive** for one or two high-value interactive brand/empty-state experiences where state-driven vector animation adds genuine value. Use the Rive runtime supported by the installed package and use Rive CLI for asset/build workflow if it fits the repository.
- **TanStack Query** for server-state caching, invalidation, loading/error management, and mutations.
- **Zod** for client-side validation that mirrors the API constraints where appropriate; backend validation remains authoritative.
- **React Hook Form** for complex forms.
- **Zustand** only for lightweight client-only UI state if needed (active modal, temporary team-builder selections, navigation state). Do not duplicate server state in Zustand.
- **Lucide React** for consistent interface icons; use custom SVGs for brand-specific visuals.
- **Recharts** only if actual trend/price/points data makes a chart useful. For bespoke simple trends, inline SVG is lighter.
- **Sonner** or an existing toast system for concise success/error feedback.
- **Vitest + React Testing Library** for component logic and interactions; Playwright for essential end-to-end flows.

Do not add all dependencies blindly. Inspect the existing package manager and repository conventions, then install only what is needed.

### Suggested folder structure

```text
src/
  app/
    (marketing)/
      page.tsx
    (auth)/
      login/page.tsx
      register/page.tsx
      forgot-password/page.tsx
      reset-password/page.tsx
      verify-email/page.tsx
    (app)/
      layout.tsx
      dashboard/page.tsx
      leagues/page.tsx
      leagues/new/page.tsx
      leagues/join/page.tsx
      leagues/[leagueId]/
        layout.tsx
        page.tsx
        team/page.tsx
        market/page.tsx
        players/page.tsx
        players/[playerId]/page.tsx
        leaderboard/page.tsx
        gameweeks/page.tsx
        gameweeks/[gameweekId]/page.tsx
        matches/page.tsx
        matches/[matchId]/page.tsx
        reservations/page.tsx
        reservations/[reservationId]/page.tsx
        cards/page.tsx
        activity/page.tsx
        settings/page.tsx
        admin/
          page.tsx
          members/page.tsx
          applications/page.tsx
          rules/page.tsx
          market-updates/page.tsx
          scoring/page.tsx
    not-found.tsx
    error.tsx
    loading.tsx
  components/
    shell/
    navigation/
    ui/
    motion/
    pitch/
    team/
    player/
    match/
    leaderboard/
    cards/
    reservations/
    admin/
  features/
    auth/
    leagues/
    team/
    players/
    market/
    gameweeks/
    matches/
    scoring/
    cards/
    reservations/
    notifications/
    rules/
  lib/
    api/
    auth/
    validation/
    query/
    motion/
    utils/
  hooks/
  styles/
    globals.css
    tokens.css
  types/
```

Adapt this structure to the existing repo instead of mechanically creating duplicates.

### API integration layer

Create one typed API client module:
- Read the API base URL from an environment variable such as `NEXT_PUBLIC_API_BASE_URL`.
- Add the `Authorization: Bearer <accessToken>` header for protected endpoints.
- Centralize JSON parsing, empty `204` responses, error normalization, and request IDs if the backend exposes them.
- Implement refresh-token rotation carefully according to the backend contract. The OpenAPI indicates refresh tokens are rotated and reuse of an old token revokes the session chain. Prevent concurrent refresh calls from racing.
- Never log tokens or passwords.
- Never assume refresh tokens are in an HTTP-only cookie: the supplied contract exposes a refresh token in the session response and accepts it in the refresh request. Confirm the intended storage/security strategy with the backend owner. Prefer secure, server-managed handling where the architecture supports it; do not put long-lived refresh tokens in `localStorage` by default.
- Handle `401` once with a controlled refresh attempt; if refresh fails, clear the session and redirect to login.
- Normalize API errors into `{ status, message, fieldErrors?, code? }` only after confirming the actual backend error shape.
- Do not show raw stack traces or internal server details to users.

**Important Next.js security note:** `NEXT_PUBLIC_*` values are public. Only the API base URL belongs there. Never expose secrets in client bundles.

### Server/client component strategy

- Use Server Components for static shell/layout, page metadata, and safe initial reads when the authentication setup supports them.
- Use Client Components for interactive forms, GSAP/Rive, filters, optimistic interactions, and team builder.
- Keep GSAP and Rive out of server-rendered paths; dynamically import browser-only experiences when necessary.
- Prevent hydration mismatches: do not render random numbers, browser-only values, or time-dependent UI differently on server and client.
- Use route-level `loading.tsx` skeletons and `error.tsx` boundaries.
- Avoid a giant client-side page component. Split features into small, testable modules.

---

## 4. Information architecture and navigation

### Desktop application shell

Use a left rail/sidebar plus a compact top bar.

**Left navigation**
1. Hoomies crest / current league selector.
2. Overview
3. My Team
4. Player Market
5. Players
6. Leaderboard
7. Gameweeks
8. Matches
9. Meetups / Reservations
10. Cards
11. Activity / Notifications
12. Settings
13. Admin section, only for roles allowed to use it.

The exact labels can be adjusted to match the backend's terminology, but don't hide a supported core feature without a product reason.

**Top bar**
- Current league name and small crest.
- Current gameweek status if available.
- Search entry point only if there is a real searchable API flow.
- Notifications button with unread count.
- User avatar/menu.
- A high-visibility primary action based on context, such as “Manage team” or “Create league”.

### Mobile navigation

- Compact top bar with league switcher and notifications.
- Bottom navigation with 4–5 most-used destinations: Overview, My Team, Market, Leaderboard, More.
- Put less-frequent features (matches, reservations, cards, settings, admin) in a well-organized “More” sheet.
- Use full-screen sheets or bottom sheets for complex mobile actions; avoid tiny hover-dependent menus.
- Keep the active league visible in the header.
- The team builder should not require horizontal scrolling to make essential choices.

### Public/authenticated boundary

- Public routes: landing page, login, register, forgot/reset password, email verification, join-by-code entry if the flow permits.
- Protected routes: all league and personal data.
- When a user opens a league deep link while signed out, preserve the intended destination and return them there after authentication.
- Do not leak private league names, membership, player/team data, invite codes, or draft reservations on public pages.

---

## 5. Page-by-page UI/UX plan

## 5.1 Landing / welcome page

Purpose: establish the world and invite users to enter it, without overwhelming them with marketing copy.

**Hero composition**
- Dark pitch background with a subtle radial stadium-light bloom.
- Large editorial headline, e.g. “Your league. Your legends. Your rules.”
- One clear primary CTA: “Enter the league” or “Get started”.
- Secondary CTA: “Join with invite code”.
- Right side or background: abstract animated pitch diagram, floating team crests, and a scoreline motif. Keep it graphic and lightweight; no giant 3D scene required.
- A short “built for your crew” line, not a long product pitch.

**Motion**
- Initial hero: 700–1000ms staged entrance; crest resolves first, title follows, CTA last.
- Draw pitch lines with SVG `stroke-dasharray` / `stroke-dashoffset`.
- Slow background light drift only if it remains subtle.
- Hovering the CTA shifts the pitch marker or crest slightly; avoid exaggerated cursor-follow effects.
- On scroll, reveal 2–3 feature blocks: build your team, compete with friends, own matchday.
- Mobile: remove expensive parallax and keep hero readable above the fold.

**Performance:** no autoplay video. Use SVG/CSS first. Rive is optional for a single interactive crest/mascot—not required to make the hero impressive.

## 5.2 Authentication

Pages: login, register, forgot password, reset password, verify email.

**Layout**
- A calm, focused split-screen on desktop: form panel and atmospheric pitch/crest illustration.
- On mobile, use a single-column form with no distracting animation behind fields.
- Keep form widths around 400–480px.
- Use explicit labels, visible password rules, clear field errors, show/hide password, and disabled/loading submit state.

**Flows**
- Register: display name, email, password; show verification-required success state based on API response.
- Login: email/password; show actionable invalid-credentials feedback without exposing whether an account exists if backend behavior requires generic errors.
- Forgot password: use neutral confirmation copy because the API returns success regardless of whether the email exists.
- Verify email: explain success/failure and provide resend verification when the backend supports it.
- Reset password: validate the form locally and render the backend result clearly.
- Change password and logout/logout-all belong in account settings.
- If a session refresh fails, explain that the session expired and prompt sign-in.

**Motion:** small field focus transitions and a short crest animation only. Never delay form submission for animation.

## 5.3 First-run onboarding

After login, determine whether the user has active leagues and whether they already have a team in the selected league.

**Empty state: no leagues**
- Headline: “Your crew’s season starts here.”
- Two equal, clear actions: “Create a league” and “Join a league”.
- A large illustrated crest / pitch with a few animated line details.
- Explain the next step in one sentence.

**Create league**
- Keep the first step minimal: name and any fields actually required by `CreateLeagueDto`.
- On success, show the invite code in a dedicated share panel. Include copy button and an explicit note that the code grants access to the league.
- Do not expose the code to unauthorized members; the API says invite codes are returned to the owner at creation and visible to ADMIN/OWNER on league details.

**Join league**
- Invite code input with paste support and clear invalid-code feedback.
- Confirm the league identity before completing the join if the API supports a safe preview; otherwise submit and show the returned league.
- Handle already-member/rejoin behavior gracefully.

**Onboarding progression**
- Enter league → review league overview → create team if needed → learn current gameweek deadline → set captain / make first meaningful action.
- Never block the user with a long tutorial. Use optional contextual tips that can be dismissed.

## 5.4 League switcher and league overview

The league overview is the user's home base.

**Header**
- League crest, name, membership role, season/status label where available.
- Current gameweek indicator with state (UPCOMING, OPEN, LOCKED, etc. only if these are actual backend enum values).
- Compact league member avatars or initials.

**Main dashboard grid**
1. **Your team snapshot:** team name, current squad/formation if available, budget/points if returned by API, captain marker.
2. **Current gameweek:** deadline/status and a clear CTA that depends on the state.
3. **League leaderboard preview:** top teams plus the signed-in user's rank if available.
4. **Upcoming match or latest result:** show actual match status and score where available.
5. **Market pulse:** recent player price/rating changes only when data exists.
6. **Reservations / meetups:** next published reservation and the user's RSVP state.
7. **Cards inventory:** count of available cards and currently active use, if returned.
8. **Activity feed:** notifications/recent updates, if supported by available API data.

Do not show empty statistic tiles just to fill space. If a module has no data, replace it with a useful action-oriented empty state.

**Visual hierarchy**
- One dominant “current gameweek” card.
- One large team/score card.
- Smaller modules underneath.
- No more than 3 primary colors visible in a single module.
- Use subtle motion for changing numbers and status; avoid animated counters that make exact scores hard to read.

## 5.5 My Team — the signature experience

This should be the most memorable interactive screen.

**Core layout**
- Desktop: central tactical pitch with formation markers; a side panel for selected player/position; a top summary row for budget, squad count, transfers, and gameweek state when supported by API.
- Mobile: pitch first, then selected-player panel and a clear “Browse players” action. Provide a list/table alternative for accessibility and smaller screens.
- Draw the pitch as custom SVG with crisp lines, a slight vignette, and low-contrast field texture.
- Player markers show a real display name/short name, position, relevant price/rating/points only if returned, and a captain marker if applicable.
- Use actual squad/formation rules from the league's effective rules; never hardcode formation constraints or budgets.

**Interactions**
- Tap a position/slot to select it.
- Add/remove/replace players using backend-supported transfers.
- Make captain using the dedicated captain endpoint and reflect success only after the API confirms it.
- Show transfer confirmation with before/after budget and squad summary when those values can be calculated reliably from current data.
- Distinguish unsaved local selection from a committed backend change.
- Warn about gameweek lock/transfer restrictions based on actual server state.
- Handle stale budget, invalid position, unavailable player, and concurrent transfer failures gracefully.
- If the user has no team, replace the pitch with a guided “Build your first squad” state.

**Animation**
- Pitch lines draw in once when entering the page.
- Player tokens animate into their positions on initial load (short, staggered, reduced-motion-aware).
- On selection, use a 150–220ms scale/border treatment and a side panel transition.
- On successful transfer, animate the outgoing marker out and incoming marker in only after server confirmation.
- Captain change: a small crest/star pulse, not confetti.
- Don't animate the whole pitch on every filter change.

**Rive use**
- Optional: a single interactive “team spirit” crest in the no-team state that reacts to hover/tap or onboarding progress.
- Do not use Rive for every player token. CSS/SVG is simpler and easier to maintain for dozens of elements.

## 5.6 Player market

Purpose: make squad decisions feel strategic and satisfying, with clear cost and eligibility information.

**Layout**
- Title + short helper copy.
- Summary strip for budget/remaining transfers/market status only if the backend provides those values.
- Search input with debounce.
- Filters for position, eligibility, archived inclusion (where allowed), and relevant sort options supported by the API.
- Desktop: filter sidebar or horizontal filter row plus a dense, readable player table/card grid.
- Mobile: filter sheet and compact player rows.
- Use the API's pagination (`page`, `limit`) and search query (`q`) rather than loading an unbounded player list.
- Player row: name, position, price, rating, eligibility/status, trend/history affordance where fields exist.
- Price history page/panel using the dedicated price-history endpoint; chart only when enough valid historical data exists.

**Player detail drawer/page**
- Player identity, position, current price/rating, eligibility/archive state.
- Price-history visualization, with accessible textual summary.
- Add/transfer action with a confirmation step.
- Show disabled reason if the player cannot be selected.
- If player updates are admin-only, hide those controls from members rather than showing broken actions.

**Microinteractions**
- Price change indicator uses an arrow and text label in addition to color.
- Filter chips animate lightly; search results update without a full page flash.
- Preserve selected filters across navigation when practical.

## 5.7 Leaderboard

This should deliver rivalry and drama without sacrificing legibility.

**Header**
- “The table never lies.” or similarly short brand voice.
- Season/league identity and ranking context.
- Show total points and rank using backend values, not client-side guesses.

**Ranking table**
- Rank, team/manager identity, points, change in rank only if historical comparison data exists.
- Highlight the signed-in user's row with a lime edge and a “You” label.
- Top three may receive restrained crest/medal treatments, not huge trophy graphics.
- Mobile: stacked ranking cards with rank, identity, and points; avoid a squeezed desktop table.

**Additional sections**
- Gameweek leaderboard / individual gameweek points.
- Awards section if the awards endpoint returns meaningful data.
- Team detail links only if the API provides enough data and permissions allow it.

**Motion**
- On data refresh, animate only changed rank/points cells.
- A finalized gameweek may get a short “results published” reveal, but never delay access to the data.
- Avoid auto-scrolling the user when rankings change.

## 5.8 Gameweeks

**Gameweek list**
- Timeline or stacked cards showing gameweek number, state, scheduled dates/deadlines if provided, and scoring/finalization status.
- Make the current/open gameweek visually distinct.
- Each item links to detail.

**Gameweek detail**
- State banner, rules version used, user's points/breakdown, standings if permitted, match list, and relevant admin actions.
- Members should see only data the backend exposes to their role and current state.
- Show a clear status timeline: Upcoming → Open → Locked → Scoring → Finalized only if these exact states are in the schema.
- Admin actions (open, lock, score, finalize) require confirmation and explicit status messaging.

**Critical UX**
- Before a lock/finalize action, explain the consequence in plain language.
- Disable invalid actions based on known state, but still handle backend rejection because state may have changed elsewhere.
- After a score/finalize mutation, invalidate affected gameweek, leaderboard, team points, and notification queries.

## 5.9 Matches and match-day center

**Match list**
- Fixtures grouped by gameweek/date where available.
- Status labels, kickoff/scheduled time, teams/sides, and score only if the API has returned them.
- Live/in-progress state should be a badge with a textual label, not just a pulsing dot.
- Use compact match cards with a consistent home/away or side A/side B layout.

**Match detail**
- Match header with status and score.
- Lineup area showing both sides and selected players if the API returns lineups.
- Match progression / events only if represented by backend data; do not invent a live event feed.
- Statistics submission area for the supported fields.
- Statistics overview showing submitted lines, conflicts, and confirmed values as returned by the API.
- Admin controls to confirm statistics, score a match, complete/cancel a match, or finalize lineups where permitted.

**Submission and confirmation flow**
- Treat stats submissions as append-only. Make it clear when a new submission is being added rather than overwriting a prior one.
- If submissions conflict, present a comparison view with each submitted version and the official/confirmed line.
- Admin confirmation should require a clear review step.
- Use audit-friendly timestamps and submitter labels if supplied by the API.

**Motion**
- Score changes can use a brief number transition.
- Match status changes should transition in the badge and update its text.
- No fake real-time updates; poll or refresh only if the backend supports it and define a sensible interval.

## 5.10 Reservations / meetups

The backend supports reservation creation, publishing, cancellation, closing, RSVP, response counts, and admin response visibility. Make the experience social and clear.

**Reservation list**
- Upcoming published reservations first, with date/time, location/details from DTO fields, status, RSVP deadline, and the user's current response if available.
- Do not show draft reservations to members; the API explicitly restricts draft visibility.
- Admins can see drafts and manage their publication state.

**Reservation detail**
- Clear event title and details.
- RSVP options based on the actual `RsvpDto` enum/shape; do not assume choices such as “yes/maybe/no” until verified.
- Deadline and current response state.
- Admin view: response counts and per-player response list if authorized.
- Admin controls: edit draft/published reservation, publish, cancel, close. Confirm cancellation and explain that closed/cancelled reservations cannot be treated like active ones.

**Design**
- Use an event ticket/card motif, small location/date iconography, and clear status chips.
- Make the RSVP action the strongest action on the page.
- Use an animated checkmark or small ticket stamp on success; keep it brief.

## 5.11 Cards / power-ups

The API includes card inventory, activation, cancellation before deadline, and admin card grants. Treat these as collectible tactical tools, but explain effects from the real card metadata/rules.

**Cards page**
- Inventory grouped by availability/status if DTOs support it.
- Each card has name, effect description, validity, and usage state only when the backend supplies them.
- Card frame design: dark surface, crisp border, one accent stripe, restrained foil-like SVG sheen on hover.
- Do not use animated 3D flips for every card; use a subtle lift and a clean detail modal.

**Activation**
- Explain the card's effect and the target gameweek before activation.
- Require explicit confirmation if activation is consequential.
- Respect the API's idempotency key requirement for activation; generate a unique key per intended action and reuse it only for retrying the same action.
- If activation can be cancelled before a deadline, show that option and explain the cutoff.
- On success, update inventory and active card state from the server response.

**Admin**
- Granting a card to another team should be in the admin area, with recipient/team confirmation and an audit-friendly success state.

## 5.12 Notifications / activity

- Bell button with unread count.
- Inbox with unread filter and cursor pagination.
- Group by date only if useful; keep newest first.
- Each item should have a meaningful icon, title, short body, timestamp, read/unread state, and deep link only when a valid destination is available.
- Actions: mark one read, mark all read.
- Use optimistic read-state updates only if rollback is implemented on failure.
- Do not invent push notifications or real-time sockets unless the backend provides them.

## 5.13 League settings and administration

Admin features must be discoverable but clearly separated from normal team play.

**Admin home**
- Compact operational overview: pending applications, pending player-link requests, gameweek status, draft reservations, pending market update, and scoring state—only for data the role can access.
- Use a task queue pattern: “Needs attention” items with direct links.
- Show the current user's role and explain why an action is unavailable if necessary.

**Members**
- Active member list, roles, joined order if returned.
- Change role, remove member, leave league, transfer ownership, rotate invite code, archive league, activate league.
- Destructive actions require confirmation. Ownership transfer must clearly explain that the previous owner becomes ADMIN if that is the backend behavior.
- Owners must transfer ownership before leaving if required by the API.

**Applications and link requests**
- Separate “Join applications” from “Link requests” because they represent different workflows.
- Each request shows applicant/player identity, submitted time, status, and any note fields supplied by the API.
- Approve/reject controls with confirmation; rejected applications may include a decision note if supported.
- Never automatically match a user to a player by name. The API says linking is explicit and must not be inferred by name.

**Rules editor**
- Use a structured form generated from the real `RuleOverridesDto` and default-rules schema, not a generic JSON textarea as the main interface.
- Group settings into meaningful sections: scoring, squad, budget/transfers, cards, deadlines, and any other actual rule categories.
- Provide a “Preview changes” action using the preview endpoint before publishing.
- Show effective values beside overrides; clarify which values inherit global defaults.
- Publish creates an immutable version. Show version number, publication time, and a history list.
- Do not imply that an existing gameweek's frozen rule version changes if the backend says it is frozen at creation.
- If an advanced JSON/debug view is useful for developers, keep it secondary.

**Player administration**
- Create/update/archive players.
- Clearly communicate that position/price/rating changes are recorded in history if the API confirms this.
- Archived players should be visually distinct and excluded from normal lists by default.
- Separate player data editing from player-link approvals.

**Market updates**
- Draft/preview/publish workflow.
- Show a before/after comparison for price/rating changes using actual response values.
- Preview the impact before publishing when the endpoint supports it.
- Clearly identify the update as draft/published and prevent double submission.

**Scoring operations**
- Match statistics review and confirmation.
- Score match.
- Score gameweek.
- Finalize gameweek and publish results.
- Show dependency and stale-calculation errors in plain language. Do not hide backend messages that explain how to recover, but sanitize technical details.

## 5.14 Profile and preferences

- Display name, email verification state, username if supported, avatar only if the API supports one.
- Profile editing from `/users/me`.
- Change password, sign out, sign out all sessions.
- Clear confirmation before signing out all devices.
- Use the backend's actual fields; do not create settings that cannot be persisted.

---

## 6. Signature interaction and motion system

Build a small motion language and reuse it consistently.

### Motion tokens

| Token | Duration | Use |
|---|---:|---|
| `instant` | 100–140ms | Button press, tiny state change |
| `quick` | 160–220ms | Dropdown, chip, selection |
| `standard` | 240–360ms | Drawer, modal, card entrance |
| `reveal` | 500–800ms | Page intro, hero reveal |
| `ambient` | 8–18s loop | Extremely subtle background drift |

Use ease-out for entrance and ease-in for exit. Use spring-like behavior sparingly and only where it feels physical. Avoid long delays between elements that block interaction.

### GSAP usage rules

Use GSAP for:
- One-time page intro sequences.
- SVG pitch-line drawing.
- Coordinated hero/empty-state sequences.
- A small number of scroll reveals on the public landing page.
- A successful team transfer animation.
- Optional leaderboard result reveal.

Do not use GSAP for:
- Every button hover.
- Basic opacity/transform transitions that CSS handles well.
- All page content on every navigation.
- Animations that affect the reading order or keyboard navigation.

Implementation rules:
- Use `gsap.context()` and clean up animations in React effects.
- Prefer transforms and opacity for performance.
- Avoid animating layout properties such as `top`, `left`, `height`, or `width` unless necessary.
- Do not animate large blur filters or huge box shadows continuously.
- Keep ScrollTrigger limited and clean it up when components unmount.
- Test with browser zoom and reduced-motion settings.

### SVG animation ideas

1. **Pitch reveal:** outline paths draw in once.
2. **Formation markers:** subtle stagger on initial team entry.
3. **Captain emblem:** brief ring/crest pulse after confirmed captain update.
4. **Market trend:** small line draws when the player detail view opens.
5. **Leaderboard movement:** rank indicator transitions only when the rank changes.
6. **Reservation confirmation:** checkmark path draw.
7. **Special card:** a thin highlight travels across the card on hover, once—not continuously.
8. **Loading state:** a rotating tactical marker or three short pitch dashes; no generic spinner where a skeleton is more informative.

Keep SVG accessible: decorative SVGs should be hidden from assistive technology; meaningful icons need labels.

### Rive CLI and runtime

Use Rive only where stateful vector animation is a clear improvement:
- Optional interactive Hoomies crest / mascot.
- One onboarding companion that reacts to progress.
- Optional special-card illustration.

Workflow:
1. Confirm Rive CLI/runtime compatibility and licensing/hosting requirements.
2. Keep `.riv` source assets organized in a dedicated `public/rive` or asset directory, following the project's build conventions.
3. Define named state-machine inputs and document them (e.g. `hover`, `pressed`, `success`, `progress`) if the chosen Rive file supports them.
4. Load the runtime only on the client and lazily where possible.
5. Provide a static SVG/PNG fallback if the asset fails or reduced motion is enabled.
6. Do not make navigation or essential status dependent on a Rive animation.
7. Do not generate a fake Rive file in code; use actual exported `.riv` assets created through the supported Rive workflow.

### Reduced motion and accessibility

- Respect `prefers-reduced-motion`.
- Disable ambient movement and scroll-triggered reveals under reduced motion.
- Replace complex sequences with immediate state changes or short fades.
- All functionality must remain available without animation.
- Ensure focus states are visible and keyboard navigation works.

---

## 7. Responsive layout and interaction quality

### Breakpoints

Use the project's Tailwind defaults unless the repository has an established system. Design around:
- Small mobile: 320–390px
- Large mobile: 391–767px
- Tablet: 768–1023px
- Desktop: 1024–1439px
- Wide: 1440px+

### Responsive requirements

- No horizontal page overflow at 320px.
- No critical action available only on hover.
- Touch targets ideally 44×44px or larger.
- Dialogs fit within mobile viewport and have a clear close/back action.
- Tables convert to stacked cards or carefully chosen horizontal scrollers; do not make the entire page scroll sideways.
- Pitch/team builder includes a list alternative.
- Forms retain readable labels and errors on narrow screens.
- Respect safe areas for bottom navigation where relevant.
- Use responsive typography with `clamp()` for large display text.

### Accessibility baseline

- Semantic headings and landmarks.
- Correct labels and descriptions for form controls.
- Keyboard-accessible dropdowns, dialogs, tabs, filters, and team selection.
- Focus trap and focus restoration for modal dialogs.
- WCAG AA contrast for body text and important controls.
- Never convey status through color alone.
- Announce async form errors/successes with an appropriate live region.
- Avoid moving content unexpectedly while users are reading.
- Use `aria-live` sparingly for score/status changes.
- Test key flows with keyboard only.

---

## 8. API feature map

Use this as a navigation and implementation checklist; verify exact DTOs and request payloads in the full OpenAPI/backend before implementing.

| Product area | Known API capabilities from supplied contract | Frontend responsibility |
|---|---|---|
| Health | `/health`, `/health/ready` | Optional development diagnostics; don't expose internals to normal users |
| Auth | register, login, refresh, logout, logout-all, verify/resend email, forgot/reset/change password | Full auth screens, session lifecycle, validation, safe error states |
| Profile | `/users/me` GET/PATCH | Profile page and edit form |
| Leagues | create/list/join/get/update, activate/archive, rotate invite code, transfer ownership, leave | League creation/join, selector, settings, membership actions |
| Members | list, set role, remove | Member management gated by permissions |
| Rules | defaults, effective rules, versions, preview, publish overrides | Rules view/editor, preview diff, version history |
| Players | list/search/paginate, create/get/update/archive | Market/player directory/detail/admin tools |
| Applications | submit, list mine, admin list, approve/reject | Join application flow and admin review queue |
| Player linking | create link request, list/review/approve/reject | Explicit link-request workflow |
| Gameweeks | list/create/get/open/lock | Timeline, detail page, admin state controls |
| Teams | list/create, get own team, transfers, transfer history, captain | Team builder, transfer flow, captain selection |
| Cards | inventory, activate/cancel, admin grant | Inventory, activation, confirmation, cancellation |
| Reservations | list/create/get/update/publish/cancel/close, RSVP, responses | Event list/detail, RSVP, admin lifecycle |
| Matches | list/create/get, lineup, finalize/start/complete/cancel | Fixture list, match center, lineup admin |
| Match statistics | submit, overview, confirm, confirmed stats, score, points | Submission and conflict-review UX |
| Scoring | score/finalize gameweek, standings, own breakdown | Results, points breakdown, admin scoring workflow |
| Notifications | list/unread count/read/read-all | Inbox, badge, mark-as-read interactions |
| Market updates | list/detail/preview/publish | Price/rating update review and publishing |
| Player price history | price history endpoint | Player price trend visualization |
| Leaderboard | league leaderboard | Ranking page |
| Awards | league awards and gameweek award | Awards display if real data exists |

### API-specific cautions

- Some endpoints return `204 No Content`; do not try to parse them as JSON.
- Use server-provided permissions and state as authoritative.
- League invite codes are role-restricted. Do not cache or expose them to ordinary members.
- Player list supports pagination and search; implement both.
- Gameweek rules are frozen when the gameweek is created according to the API description; explain version context in the UI.
- Stats submissions are append-only; the UI must not present them as simple overwrites.
- Scoring/finalization can be rejected when calculations are stale; explain the next step.
- Activation of cards has idempotency semantics; handle retry safely.
- Draft reservations are admin-only; never flash them briefly to members while loading.
- Refresh-token reuse can revoke the session chain; avoid concurrent refresh races.
- Confirm exact enum values and request DTOs from the full contract before wiring forms.

---

## 9. State management and data freshness

### Server state

Use TanStack Query (or the repository's existing equivalent):
- Stable query keys include league ID and relevant entity IDs.
- Invalidate only affected queries after mutations.
- Use pagination/cursors exactly as the API expects.
- Avoid refetching every dashboard module after a small profile change.
- Use stale times that suit the data:
  - Profile/settings: moderate.
  - League rules and player list: moderate, with explicit refresh after edits.
  - Current gameweek, match status, leaderboard: shorter if users expect freshness.
  - Notifications: refetch on route entry/focus and after read actions.
- Do not claim live updates unless WebSockets/SSE or a documented polling strategy exists.

### Client-only state

Use local component state for:
- Open drawer/modal.
- Temporary filter selections.
- Unsaved form edits.
- Team-builder selection before submit.
- Expanded table rows.

Do not store duplicate copies of server-owned scores, player prices, roles, or statuses in a global client store.

### Mutation feedback

Every mutation should have:
1. Pending/loading state.
2. Disabled duplicate-submit behavior.
3. Success feedback only after the server confirms success.
4. Error feedback with a recovery action where possible.
5. Query invalidation or reconciliation.
6. Rollback if optimistic UI was used and the mutation fails.

For irreversible/admin actions, use confirmation dialogs with the consequence described in plain language.

---

## 10. Error, empty, loading, and success states

Treat these as designed screens, not afterthoughts.

### Loading
- Use skeletons shaped like the actual content.
- Keep the page shell stable to avoid layout shift.
- Use pitch-marker placeholders for team loading and row skeletons for player tables.
- Show a compact inline pending state on actions; don't block the entire page.

### Empty
Every major feature needs a helpful empty state:
- No leagues → create/join.
- No team → build squad.
- No players match filters → clear filters.
- No gameweeks → explain whether an admin needs to create one.
- No matches → show next relevant action if available.
- No reservations → create one for admins, browse/ask admin for members.
- No cards → explain when cards are granted if rules/data support it.
- No notifications → simple calm state.
- No price history → state that history is not available yet; do not fabricate a chart.
- No awards → hide the section or show a restrained empty state depending on product priorities.

### Error
- Network error: “Couldn't connect. Try again.”
- Session expired: return to sign-in after a controlled refresh failure.
- Permission error: “You don't have permission to do that.”
- Conflict/stale state: explain that the data changed and offer refresh/retry.
- Validation error: place it beside the field and preserve valid inputs.
- Unknown server error: generic user-safe message and optional request ID if available.
- Do not swallow failures or display success toasts for failed mutations.

### Success
- Inline success for saved settings.
- Small toast for routine mutations.
- More prominent success panel for creating a league, joining a league, publishing results, or completing onboarding.
- Use animation to confirm the action, then return attention to the content.

---

## 11. Security and permissions

- Treat every client-side permission check as a presentation aid, not a security boundary. The backend must authorize all actions.
- Hide admin routes/actions from members, but still handle `403`/`404` safely.
- Never expose invite codes, drafts, private lineups, or admin-only response lists to unauthorized users.
- Never log access tokens, refresh tokens, passwords, reset tokens, or verification tokens.
- Avoid storing long-lived credentials in `localStorage`; confirm a secure strategy with the backend owner.
- Do not render unsanitized user-provided rich HTML.
- Validate URLs before rendering external links.
- Add confirmation for destructive actions and explain irreversible effects.
- Avoid revealing whether an email exists during forgot-password flow if the API intentionally returns the same response.
- Ensure private league pages are not accidentally cached/shared across users by inappropriate Next.js caching.
- Do not expose secrets through `NEXT_PUBLIC_*`.
- Keep auth and permission errors from leaking internal implementation details.

---

## 12. Performance and asset strategy

### Performance targets

Aim for a fast-feeling interface:
- Initial page shell renders quickly.
- Avoid loading GSAP, Rive, and charting libraries on every route.
- Lazy-load heavy interactive visuals.
- Keep the team pitch SVG efficient even with a full squad.
- Avoid large background videos and giant unoptimized images.
- Use `next/image` for raster assets and optimize SVGs where practical.
- Avoid repeated layout shifts when data loads.
- Use code splitting for admin tools, charts, and Rive experiences.

### Suggested loading strategy

- Core shell and basic pages: minimal JS.
- GSAP: import only on pages/components that need coordinated timelines.
- Rive: client-only and lazy-loaded; provide fallback.
- Charts: dynamically import only on price history or analytics views.
- Large tables: paginate first; virtualize only if real usage/data volume justifies it.

### Asset sourcing

- Prefer original custom SVG artwork and licensed fonts/assets.
- Do not scrape or use official club/player marks without permission.
- If the backend provides player photos or crests, use those URLs according to its asset policy.
- Use placeholders with initials or generic silhouettes when imagery is absent.
- Keep a consistent crop/aspect ratio and avoid broken-image layouts.

---

## 13. Suggested implementation phases

Do not attempt every animation and every admin workflow in one giant pass. Build vertical slices that are usable end to end.

### Phase 1 — Foundation
- Inspect repo, API docs, auth/session implementation, DTOs, and existing conventions.
- Set up design tokens, typography, base controls, shell, responsive navigation, toasts, modal/dialog primitives.
- Build API client, auth provider/session strategy, query client, error normalization.
- Create route guards and loading/error boundaries.
- Establish reduced-motion support.

**Acceptance:** app builds; auth and navigation are reliable; no token leaks; shell works on mobile and desktop.

### Phase 2 — Authentication + league entry
- Login/register/forgot/reset/verify screens.
- League list, create, join, selector, first-run onboarding.
- Role-aware league overview shell.

**Acceptance:** a user can register/login, create or join a league, see their leagues, and enter a selected league.

### Phase 3 — Core fantasy loop
- Team creation and own-team view.
- Tactical pitch/formation display.
- Player market, search, filters, pagination, player detail and price history.
- Transfers and captain selection.
- Cards inventory and activation if the user's team/gameweek state permits.

**Acceptance:** all squad actions use real API responses; errors and restrictions are clear; mobile team management works.

### Phase 4 — Competition and match day
- Leaderboard and gameweek pages.
- Match list/detail and lineup display.
- Statistics submission/review/confirmation.
- Scoring results and breakdowns.
- Awards where data exists.

**Acceptance:** users can follow standings and match/gameweek results; admin scoring workflows are guarded and understandable.

### Phase 5 — Social + administration
- Reservations and RSVP.
- Notifications inbox.
- Members/roles/applications/link requests.
- Rules preview/version history/publish.
- Player management and market update workflow.
- League lifecycle and ownership actions.

**Acceptance:** role-specific features work end to end and protected data is never exposed to members.

### Phase 6 — Signature polish
- GSAP page intros and pitch reveal.
- SVG microinteractions.
- One carefully chosen Rive interaction.
- Empty-state illustrations, refined loading states, responsive polish.
- Keyboard/accessibility review and reduced-motion pass.

**Acceptance:** animation enhances the experience without blocking actions or hurting mobile performance.

### Phase 7 — Release hardening
- Test expired sessions and concurrent refresh.
- Test 401/403/404/409/422/500 and network failure cases as applicable to actual backend responses.
- Test stale gameweek/scoring states and duplicate mutation prevention.
- Run lint, typecheck, tests, production build, accessibility spot checks, and mobile viewport checks.
- Document env vars, run commands, assumptions, and known backend gaps.

---

## 14. Quality checklist for the agent

### Visual
- [ ] Distinctive Night Pitch / Electric Lime identity applied consistently.
- [ ] Typography hierarchy and numeric alignment are deliberate.
- [ ] Dashboard has a clear primary focus and avoids empty stat-card clutter.
- [ ] Pitch/team builder looks bespoke and works on mobile.
- [ ] Tables, dialogs, cards, badges, and forms share consistent components.
- [ ] No generic gradient overload or constant glow.

### Interaction
- [ ] Every button has a real action or is clearly disabled with a reason.
- [ ] Loading/success/error states exist for every mutation.
- [ ] No duplicate submissions for consequential actions.
- [ ] Filters, pagination, drawers, and forms work by keyboard and touch.
- [ ] All animations respect reduced-motion settings.
- [ ] No essential state is communicated only by color or animation.

### API correctness
- [ ] API base URL is environment-configured.
- [ ] Request/response DTOs match the actual OpenAPI/backend.
- [ ] `204` responses are handled without JSON parsing.
- [ ] Auth refresh rotation is race-safe.
- [ ] Server state is invalidated after mutations.
- [ ] Admin features are role-gated in the UI and enforced by backend.
- [ ] Draft reservations and restricted invite codes are not exposed.
- [ ] Append-only stats submissions are represented accurately.
- [ ] Card activation retries respect idempotency.
- [ ] Gameweek state and frozen rules version are shown correctly.

### Engineering
- [ ] TypeScript has no unexplained `any`.
- [ ] Components are feature-scoped and reusable.
- [ ] No giant page components or duplicated API logic.
- [ ] Heavy animation/chart libraries are lazy-loaded.
- [ ] No secrets or credentials in client bundles/logs.
- [ ] Lint, typecheck, tests, and production build pass.
- [ ] README documents setup and known assumptions.

---

## 15. Final creative direction

The winning experience is not “more animation.” It is **a convincing football world with precise interactions**:

- Open the app and feel the stadium atmosphere immediately.
- See the league, gameweek, team, and rivalry without hunting for them.
- Build the squad on a tactical pitch that feels tactile and responsive.
- Make a transfer and understand the budget/roster consequence.
- Watch the leaderboard make the competition feel personal.
- Use cards and RSVP to real-world meetups with clear feedback.
- Let admins manage rules and match data through calm, reliable tools.

Make the landing page cinematic, the team builder tactile, the leaderboard dramatic, and every form/table/admin action fast and trustworthy. Use GSAP for a few orchestrated moments, SVG for most bespoke motion, and Rive only where a stateful character/crest genuinely adds personality. **The interface should feel magical; the underlying behavior should feel dependable.**
