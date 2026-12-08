# WasteWise Design Direction

## Design Read
Reading this as: mobile waste management and community gamification app for Indonesian neighborhood citizens and waste-bank members, in an energetic green-and-ochre civic-community style, dial ENERGY 2 / RHYTHM 2 / MOTION 2.

## Dials
Dial: ENERGY 2 / RHYTHM 2 / MOTION 2

- **ENERGY 2 (Balanced):** Warm off-white ground with deep forest-green focal headers and clear numeric hierarchy for weights, Green Points, and neighborhood standings.
- **RHYTHM 2 (Balanced variation):** Each screen opens with its primary focal block, then alternates between compact strips, ledger lists, and spatial/chart panels rather than repeating identical card grids.
- **MOTION 2 (Purposeful transitions):** Progress bars, chart bars, and the active scanner beam animate on entry/state change and disable automatically when reduced motion is enabled.

## Identity & Color System
- **Core Neutrals:**
  - Ground: `#F6F8F5`
  - Surface: `#FFFFFF`
  - Surface Alt: `#ECF1EC`
  - Ink Primary: `#142217` (15.47:1 on ground)
  - Ink Secondary: `#36493A` (9.06:1 on ground)
  - Ink Muted: `#4B5E4E` (6.53:1 on ground, 6.98:1 on white)
  - Interactive Control Border: `#768979` (3.73:1 on white, 3.50:1 on ground)
- **Core Brand (2):**
  - Primary Dark (Hero Anchor): `#144519` (11.08:1 with white text)
  - Primary Action (Leaf Green): `#1E6B34` (6.55:1 with white text, 5.74:1 on `#E7F3EA`)
- **Deliberate Accent (1):**
  - Ochre Amber: `#9A5B00` (5.43:1 on white, 4.87:1 on `#FEF3C7`), reserved for points, levels, rewards, and hotspot emphasis.
- **Semantic Status (always paired with text/icon):**
  - Success: `#166534` on `#DCFCE7`
  - Danger / Critical: `#B91C1C` on `#FEE2E2`
  - Info / Fleet: `#1D4ED8` on `#DBEAFE`

## Typography & Motif
- **Type:** Platform system sans-serif with `tabular-nums` on every weight, point total, rank, and percentage so numeric columns align like a waste-bank ledger.
- **Radius Scale:** `6` (tags/bars), `10` (buttons/inputs), `14` (cards/modals), `999` (avatars and active state indicator dot only).
- **Elevation:** Flat 1px bordered surfaces for supporting lists and rows; shadow reserved for primary hero blocks, scanner capture action, and modal dialogs.
- **Icons:** Minimal geometric stroke marks (`AppIcon`) paired with explicit Indonesian text labels; zero decorative emojis in UI copy or headings.

## Design Decisions (R-31)
- **Color:** Deep forest green anchors WasteWise as a civic neighborhood waste-bank platform while ochre amber highlights earned rewards and active hotspots without splitting focus across 6 unrelated hues.
- **Layout:** Responsive grid widths driven by `useWindowDimensions()` prevent mobile overflow and allow clean column reflow from narrow phones (`<360px`) through tablets/desktop web (`>=768px`).
- **Typography:** Sentence-case Indonesian copy with tabular numeric figures prioritizes scannability in bright outdoor light and during quick waste drop-offs.
- **Spacing:** Minimum `44px` interactive tap targets with at least `8px` spacing between adjacent controls ensure comfortable thumb operation across all screens.
- **Cards vs Lists:** Dense activity feeds, scan histories, and leaderboard rankings use compact ledger rows instead of uniform floating card boxes so primary actions stand out.
- **Illustration & Icons:** Existing onboarding illustrations are retained; UI icons use custom geometric marks tied directly to waste-bank actions instead of scattered emojis.
