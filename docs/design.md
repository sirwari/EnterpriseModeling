# Design system — Haishoku Soukan palettes + micro-motion

The studio's colour tokens come from the sibling palette library `haishoku-soukan-palettes` (378 palettes, Sanzo Wada Haishoku Soukan plates + editorial palettes, CC-BY-4.0 source attribution in that repo). Motion patterns follow `micro-motion` (spring easing via CSS `linear()`; reduced-motion fallbacks). Tokens are defined in `src/app/styles.css`; active accent is a workspace state field (`src/workspace/state.ts`) that the agent can change via `propose_appearance`.

## Themes

Final pair, cool and contemporary with dark blue as a core role:

| Theme | Palettes | Roles |
| --- | --- | --- |
| **Paper** (default) | `ao-shiro` + `wada-119` | paper Shiro `#ffffff` · ink Dark Tyrian Blue `#12354e` · accent Ao teal `#3a7d7b` · panel `#f5f8fa` |
| **Midnight** | `wada-139` Salvia Blue & Deep Indigo | paper Deep Indigo `#051230` · panel `#0b1d44` · ink `#e9eef7` · accent Salvia Blue `#97acc8` |

Shared rail tokens: night `#0b1d44`, rail accent Salvia Blue `#97acc8`, rail text `#e9eef7`, focus `#1a3160`.

Status/support colours: positive `#1a7444` / midnight `#62c6bf` (wada-189), goal `#bb7125` / `#e0b740` (wada-325), error `#a62c37` / `#f06a4a` (wada-340).

Accent ids: `teal` (default), `indigo` (`#1e4b8a` / `#9fb6ff`), `clay` (`#b06a2c` / `#f2b07a`).


## Earlier / alternate themes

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

`src/app/Production3D.tsx` uses the same cool palette family: labels `#eef5f7`, muted `#9fb6c6`, good `#62c6bf`, warning `#e0b740`, critical `#f06a4a`, accent/conveyor `#a5c8d1`, floor `#18415d`, grid `#1e4259` / `#12354e`.

## Motion

Spring `cubic-bezier(.2,.82,.22,1)` transitions; reveals, bars and tracks animate in; reduced-motion removes transitions/animations and pauses playback. Buttons use press-scale `.974`.

## Changing the scheme

Edit the token blocks at the top of `src/app/styles.css` (and the 3D colour constants). Keep to a named palette pair from `haishoku-soukan-palettes/data/palettes.json` so contrast ratios stay defensible (Paper ao-shiro: sumi-on-white 17.0, Ao-on-white 4.7; Midnight wada-119: light-on-tyrian 6.8).
