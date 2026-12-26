# MedMatch Algeria — DESIGN.md

Visual & UX system guided by **Light-UI-UX (Editorial Clinical Craft)**: calm alabaster paper in light mode, tonal charcoal elevation in dark mode, surgical teal accent kept under 10% of the viewport, and zero AI-slop chrome.

## 1. Visitor Mode
- **Public site:** Orient & Decide (100% French, mobile-first `375px+`, zero jargon).
- **Admin panel:** Operate & Review (100% French, high legibility, keyboard-accessible, sticky controls).

## 2. Color Tokens (Semantic, Light + Dark)
| Token | Light | Dark | Role |
| :--- | :--- | :--- | :--- |
| `--background` | `#f7f5f0` | `#0d0e10` | Canvas (warm alabaster / deep slate-charcoal) |
| `--foreground` | `#141518` | `#f4f3ef` | Primary ink |
| `--muted` | `#57595f` | `#a1a3aa` | Secondary body copy |
| `--muted-foreground` | `#6b6e76` | `#8c8f98` | Captions, metadata, placeholders |
| `--surface` | `#ffffff` | `#14161a` | Standard card / header surface |
| `--surface-elevated` | `#ffffff` | `#1e2127` | Modals, sticky bars, elevated previews |
| `--surface-subtle` | `#efede7` | `#111316` | Sidebar, table headers, subtle pills |
| `--border` | `rgba(20,21,24,0.09)` | `rgba(255,255,255,0.09)` | Hairline borders |
| `--border-strong` | `rgba(20,21,24,0.16)` | `rgba(255,255,255,0.16)` | Hover & emphasized borders |
| `--accent` | `#0f766e` | `#2dd4bf` | Surgical teal (CTAs, active state, bars; ≤ 10% viewport) |
| `--accent-hover` | `#0d5f59` | `#14b8a6` | Primary hover state |
| `--status-success-*` | emerald tint / `#166534` | subtle emerald / `#6ee7b7` | Approved, strong match, high confidence |
| `--status-info-*` | sky tint / `#075985` | subtle sky / `#7dd3fc` | Medium confidence, credited review |
| `--status-warning-*` | amber tint / `#92400e` | subtle amber / `#fcd34d` | Pending review, limited data |
| `--status-danger-*` | red tint / `#991b1b` | subtle red / `#fca5a5` | Rejected, inactive, destructive action |

## 3. Typography (3-Family Max)
- **Display Serif:** `Newsreader` (`--font-newsreader`) — H1/H2 headlines, `letter-spacing: -0.025em`, `line-height: 1.06`.
- **UI & Body Sans:** `Manrope` (`--font-manrope`) — body copy, controls, labels, navigation.
- **Metrics / IDs Mono:** `IBM Plex Mono` (`--font-ibm-plex-mono`) — slugs, IDs, tabular numeric alignments (`font-variant-numeric: tabular-nums`).

## 4. Layout, Spacing & Concentric Radii
- Clean solid canvas with no decorative radial blobs or heavy blur glassmorphism.
- Positive-Y soft physical shadows in light mode; tonal lightness elevation + hairline borders in dark mode.
- Radii scale: `xs: 0.5rem`, `sm: 0.75rem`, `md: 1rem`, `lg: 1.25rem`, `xl: 1.5rem`, `2xl: 1.75rem`, pill `9999px`.
- Touch targets on interactive controls: minimum `44px–48px` height (`min-h-11` / `min-h-12`).
- Alignment: 2–3 shared vertical anchor lines per page; max body measure ~`65ch–72ch`.

## 5. Anti-AI-Slop Rules
- **No uppercase kicker/eyebrow pills above headings.**
- **No nested cards** (use whitespace or `1px` hairlines with `divide-y` inside surfaces).
- **No 3-equal-icon-card filler rows** directly below the hero (use an unboxed hairline process strip).
- **No colored side stripes** (`border-l-4` / `border-t-4`) on rounded cards.
- **No emoji or Unicode symbols as UI icons** — use uniform `1.75px`-stroke SVGs from `src/components/ui/Icons.tsx`.
- **No decorative pulsing dots** or fake sparklines/telemetry.
- **Tactile feedback:** subtle hover lift on interactive cards, `:active { transform: scale(0.98); }` on buttons, visible focus rings on keyboard navigation, and `prefers-reduced-motion` support.

## 6. Privacy & Content Contracts (Preserved)
- Strict-anonymous reviews (`consentChoice` starting with `"non"`) show only `${roleLabel} · Anonyme` (zero hospital, wilaya, year, or name).
- Credited physician names always carry the `Dr. ` prefix (including approved initials).
- Never expose residency year (`R1`–`R5`) publicly.
- Thinned-out original quote (`« ... »`) remains rendered beneath normalized text when different.
