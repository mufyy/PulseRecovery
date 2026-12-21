# PulseRecovery Design System

Visual direction updated from user-testing feedback: shorter copy for faster scanning, bold semantic accent colors, interactive SVG charts, and an Apple Health / Apple Fitness (iOS HIG) visual system.

## Design Read & Dials

Reading this as: mobile-first workout tracking and post-recovery prototype for Malaysian recreational runners and gym-goers (aged 18 to 40), in an **Apple Health & Apple Fitness (iOS HIG)** visual language requested from user testing, dial **ENERGY 3 / RHYTHM 2 / MOTION 1**.

- **ENERGY 3 (Bold)**: True OLED dark / crisp iOS light surfaces paired with vivid Apple system colors (`Blue`, `Green`, `Orange`, `Pink-Red`, `Indigo`, `Cyan`) focused on status rings, charts, and primary actions.
- **RHYTHM 2 (Balanced variation)**: Tri-ring hero summary card, 2-up visual highlight tiles, daily column chart, smooth area/line trend chart, sport-mix donut chart, and iOS inset grouped lists.
- **MOTION 1 (Calm)**: Instant color/border/opacity feedback (`<= 140ms`); no infinite animations; honors `prefers-reduced-motion: reduce`.

## Signature Identity & Visualizations

1. **Concentric 3-Ring Readiness Gauge**: Outer ring = Readiness (Green/Orange/Pink-Red), middle = Sleep vs. Target (Indigo), inner = Weekly Goal (Cyan).
2. **Smooth Area & Line Readiness Chart**: Interactive `7D` / `30D` SVG curve with dashed `75` threshold line and selectable daily vertices.
3. **Training Mix Donut Chart**: Sorted part-to-whole sport minutes breakdown starting at 12 o'clock.
4. **Mon-Sun Daily Load Column Chart**: Vertical active-minute bars with `R` rest-day markers.
5. **10-Segment Fatigue Heat Meter**: Instant glanceable effort bar on the Summary tile.

## Color Tokens (WCAG AA Verified)

### Apple Light Mode (`#app`)

| Token | Value | Role & Contrast |
| --- | --- | --- |
| `--bg` | `#f2f2f7` | iOS grouped background |
| `--surface` | `#ffffff` | Card & rail surface |
| `--surface-2` | `#e5e5ea` | Secondary fills & chart tracks |
| `--border` | `#d1d1d6` | Hairline separators |
| `--control-border` | `#6e6e73` | Interactive boundaries (`4.04:1` on `#e5e5ea`) |
| `--ink` | `#1c1c1e` | Primary text (`17.01:1` on surface, `15.25:1` on bg) |
| `--ink-2` | `#3a3a3c` | Secondary text (`11.35:1` on surface, `9.04:1` on surface-2) |
| `--ink-3` | `#545458` | Labels & metadata (`7.54:1` on surface, `6.00:1` on surface-2) |
| `--blue` / `--blue-ink` | `#0066cc` / `#005bb5` | Primary CTA (`5.57:1` w/ white) & active tab (`6.64:1` on surface) |
| `--ok` / `--ok-ink` / `--ok-soft` | `#14843d` / `#0b6b2b` / `#dcfce7` | Ready / Fitness Green (`6.07:1` text, `>= 3.0:1` UI) |
| `--warn` / `--warn-ink` / `--warn-soft` | `#c25e00` / `#8a4300` / `#ffedd5` | Light / Flame Orange (`6.36:1` text, `3.42:1` UI) |
| `--rest` / `--rest-ink` / `--rest-soft` | `#d71947` / `#9f1239` / `#ffe4e6` | Rest / Move Pink-Red (`6.68:1` text, `4.06:1` UI) |
| `--indigo` / `--indigo-ink` | `#4f46e5` / `#4338ca` | Sleep accent (`7.90:1` on surface) |
| `--cyan` / `--cyan-ink` | `#0284c7` / `#0369a1` | Weekly goal ring & metric accent |

### Apple OLED Dark Mode (`#app.dark`, Default)

| Token | Value | Role & Contrast |
| --- | --- | --- |
| `--bg` | `#000000` | OLED black canvas |
| `--surface` | `#1c1c1e` | Elevated iOS dark card |
| `--surface-2` | `#2c2c2e` | Secondary fills & tracks |
| `--border` | `#38383a` | Hairline separators |
| `--control-border` | `#8e8e93` | Interactive boundaries (`4.27:1` on `#2c2c2e`) |
| `--ink` | `#ffffff` | Primary text (`21.00:1` on bg, `17.01:1` on surface) |
| `--ink-2` | `#d1d1d6` | Secondary text (`11.18:1` on surface, `9.16:1` on surface-2) |
| `--ink-3` | `#aeaeb2` | Labels & metadata (`7.69:1` on surface, `6.30:1` on surface-2) |
| `--blue` / `--blue-ink` | `#0a84ff` / `#409cff` | Primary CTA (`#0071e3` `4.70:1` w/ white) & active tab (`6.01:1`) |
| `--ok` / `--ok-ink` / `--ok-soft` | `#30d158` / `#32d74b` / `#0c2e17` | Ready / Fitness Green (`7.72:1` text, `6.89:1` UI) |
| `--warn` / `--warn-ink` / `--warn-soft` | `#ff9f0a` / `#ffb340` / `#332108` | Light / Flame Orange (`8.65:1` text, `6.78:1` UI) |
| `--rest` / `--rest-ink` / `--rest-soft` | `#ff375f` / `#ff6482` / `#38111b` | Rest / Move Pink-Red (`5.85:1` text, `3.96:1` UI) |
| `--indigo` / `--indigo-ink` | `#5e5ce6` / `#9d9bff` | Sleep accent (`6.94:1` on surface) |
| `--cyan` / `--cyan-ink` | `#32ade6` / `#64d2ff` | Weekly goal ring & metric accent |

## Design Justifications (R-31)

- **Apple HIG theme**: Explicitly requested after user testing (R-30 permits requested product references) to give immediate familiarity on mobile fitness screens.
- **Bold semantic color**: Replaces muted slate accents with vivid Apple Fitness ring colors so readiness, sleep, fatigue, and primary actions jump out immediately.
- **Concise copy**: Trims prose roughly 65% so users read status, countdown, and next workout in under two seconds.
- **SVG charts**: Concentric rings, smooth area curve, sport-mix donut, daily load columns, and fatigue meter turn numeric logs into visual patterns with zero external chart libraries.
- **Typography**: System SF Pro / Apple stack with bundled `Pulse` fallback (`16px` base, `tabular-nums`) for crisp legibility offline and on iOS/Android.
- **Glassmorphism & shadow**: Frosted tab bar (`backdrop-filter: saturate(180%) blur(20px)`) capped to one surface on mobile/tablet; subtle card elevation on light mode and floating toast shadow only.
