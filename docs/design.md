# Design system — Haishoku Soukan palettes + micro-motion

The studio's colour tokens come from the sibling palette library `haishoku-soukan-palettes` (378 palettes, Sanzo Wada Haishoku Soukan plates + editorial palettes, CC-BY-4.0 source attribution in that repo). Motion patterns follow `micro-motion` (spring easing via CSS `linear()`; reduced-motion fallbacks). Tokens are defined in `src/app/styles.css`; active accent is a workspace state field (`src/workspace/state.ts`) that the agent can change via `propose_appearance`.

## Themes

| Theme | Palette | Roles |
| --- | --- | --- |
| **Paper** (default) | `kurenai-kon` · Crimson & Navy | paper Gofun `#f4eee0` · ink Kon `#1b2a4e` · accent Kurenai `#9a2a2a` · panel `#fbf6ea` |
| **Midnight** | `daidai-kon` · Bitter Orange & Navy | paper Kon `#1b2a4e` · ink Gofun `#f4eee0` · accent Daidai `#f28c28` · panel `#22345c` |

Shared rail tokens (both themes): night = Kon navy `#142747` (from `kon-kinari`), sea/rail-accent = Daidai `#f28c28`, rail text Gofun `#f4eee0`, focus `#243a63`.

Status/support colours (Haishoku colours): positive `#1a7444` (wada-313) / midnight `#62c6bf` (wada-189 Glaucous Green); goal `#bb7125` Raw Sienna / midnight `#e0b740` (wada-325); amber `#9c5a1e` / `#f0b25e`; error `#a62c37` / `#f06a4a` (wada-340 Peach Red).

## Accents

| Accent id | Paper | Midnight | Source |
| --- | --- | --- | --- |
| `crimson` (default) | `#9a2a2a` Kurenai | `#f28c28` Daidai | kurenai-kon / daidai-kon |
| `indigo` | `#2f4a8a` | `#9fb6ff` | Kon navy family |
| `clay` | `#b06a2c` | `#f2b07a` | Raw Sienna family |

## 3D scene

`src/app/Production3D.tsx` uses the same palette family: labels Gofun `#f4eee0`, muted `#b6bfd0`, good `#62c6bf`, warning `#e0b740`, critical `#f06a4a`, accent/conveyor Daidai `#f28c28`, floor navy `#24365a`, grid `#2a3a5c` / `#1c2a44`.

## Motion

Spring `cubic-bezier(.2,.82,.22,1)` transitions; reveals, bars and tracks animate in; reduced-motion removes transitions/animations and pauses playback. Buttons use press-scale `.974`.

## Changing the scheme

Edit the token blocks at the top of `src/app/styles.css` (and the 3D colour constants). Keep to a named palette pair from `haishoku-soukan-palettes/data/palettes.json` so contrast ratios stay defensible (Paper: ink-on-surface 13.9, accent-on-surface 7.2; Midnight: cream-on-navy 12.2, orange-on-navy 5.8).
