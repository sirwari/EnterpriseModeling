# Meridian design guide

## Critique of 07952de

The 1440 px Paper and Midnight captures made the hierarchy problem clear.
The figures are correct, but reading the board requires piecing together
the result from repeated labels and similarly weighted surfaces.

| Area | Problem | Design response |
| --- | --- | --- |
| Hierarchy | The overview title appears in the rail, breadcrumb and page heading. December's €1.04M revenue beat gets 12 px text under a chart. | Give the result the largest type, put the controls on one shared header and lead with period and entity. |
| Type and rhythm | Many subtly different weights, tight tracking and 12 px notes make comparisons harder to scan. | Use tabular numerals, a short heading scale, sentence case and aligned columns. |
| Surfaces | Four separate tinted, shadowed tiles, repeat arrows and badges, a callout, two more tiles and a dark forecast all compete. | Use a connected scorecard, one analytical spread, quiet dividers and a compact simulation section. |
| Charts | The €14K Aalen miss is smaller than the plan marker. The trend repeats points and offers no lasting touch inspection. Station vectors look like time series. | Show deviations around zero with signed labels. Link month inspection to the plants. Distinguish time from categories. |
| Navigation | The solid dark rail and repeated branding outweigh the page. Horizontal mobile navigation hides destinations. | Use a light rail in Paper, a compact active marker and an explicit mobile menu. |
| Color | Ao on the old panel measures 4.48:1. Clay on white is 4.25:1. The plan line competes with warnings. | Separate interactive ink from decorative pigment, and distinguish plan with stroke pattern. |
| Other views | Production mixes selection and execution. Finance buries the comparison. Models lead with technical IDs. Knowledge, intake, monitor setup and agent review read as unrelated forms. | Give each view a consistent toolbar, evidence hierarchy, units and clear next action. |
| States and motion | A single loading block allows content to jump. Replaying entry motion on each updated number distracts from comparisons. | Reserve space, offer recovery in place and use restrained motion tied to interaction. |
| Access | Many tiny controls, a long sequence of chart tab stops and table overflow require precise pointing or excessive tabbing. | Offer keyboard inspection, large touch controls, explicit focus and locally scrollable data regions. |

## Composing the board

Use the headline for the decision a reader can make from a monthly close.
Show the actual and planned amounts, direction and magnitude together.
Use the annual trace for context and the right column for attribution.
One glance should identify the month, Aster's group result and the sites
that explain it. For December 2026 that means €49.51M against €48.47M,
with positive contributions from Jena and Dresden and a €13.95K miss in Aalen.
Calculations use the unrounded amounts. See [workspace](workspace.md).

- The title bar owns navigation within the page, reporting month,
  customization, theme and Ask Meridian. The sidebar groups work by purpose.
- The lens motif is a decorative SVG confined to the dark monthly brief.
  The underlying grid has a 20 px gutter, 24 px panel inset and 12 px corners.
  Compact mode reduces these to 12, 16 and 9 px respectively. Reserve elevation
  for a floating panel or raised selection.
- Use the platform sans stack with tabular figures. Body text is 14/21 px,
  supporting text 12–13 px, section headings 17 px, page titles 23 px,
  principal numbers 24–36 px and headline 29–48 px on wide screens.
  The mobile headline is 27 px. Long articles have a 74-character measure.
- The first visible Aster panel carries the brief when Performance is on.
  Indicators use the previous month for comparison. Their small traces
  are trends with individual ranges, never a shared scale.
- Revenue and plan use the same labelled euro scale with solid and dashed
  strokes. The plant bars are centered at zero and scaled to the largest
  absolute variance in that month. Signed figures and precise accessible
  names keep small misses legible. The recovery band refers to the reporting
  month. It describes a modeled case before costs, without approval.
- Keep the two Nordlicht lines together, followed by the independent cash
  forecast in the default order. Use labelled categorical bars for the two
  optics station vectors. Only time series get a connected trace.

## Color and contrast

The sibling `haishoku-soukan-palettes` library credits Sanzo Wada and
[colorcombinations.org](https://colorcombinations.org/data/) for the
digitizations ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
Shiro and Ao come from `ao-shiro`. Dark Tyrian Blue and Light Glaucous Blue
come from `wada-119`. Deep Indigo and Salvia Blue come from `wada-139`.
The brief pairs Deep Indigo and Dark Tyrian Blue with white and Glaucous
Blue (#a5c8d1). Salvia is the Midnight plan stroke. The other surfaces,
semantic colors and accessible variants are adaptations. In particular,
Ao (#3a7d7b) is deepened on light surfaces and lifted on dark ones.

| Role | Paper | Midnight |
| --- | --- | --- |
| Canvas / panel | #f3f6f9 / #ffffff | #051230 / #0d2042 |
| Ink / secondary | #12354e / #50637a | #edf3fa / #afc0d8 |
| Default teal | #0f706d | #97e1da |
| Indigo | #1e4b8a | #b1c6ff |
| Clay | #954a21 | #f2b07a |
| On accent / plan | #ffffff / #586d89 | #051230 / #97acc8 |
| Positive / caution / error | #106743 / #904717 / #a62c37 | #72d9ba / #f2b77a / #ff9986 |
| Text field edge | #75859a | #8199b9 |

The CSS in `src/app/styles.css` is the token source. Board components are
styled in `src/app/board.css`. Keep the three accent IDs in sync with
`propose_appearance` and forward resolved roles to frames via `forma/theme`.

Run `node scripts/check-contrast.ts` for WCAG relative luminance ratios.
The tests compare unrounded values to 4.5 for normal text and 3 for the
plan stroke and text field boundaries. Minima across accents are below.
Text checks include paper, panel, the 8% selection tint and warm surfaces.
Action checks use the foreground on the filled control.

| Theme | Ink | Secondary | Link | Action | Status | Plan | Field edge |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Paper | 11.25 | 5.43 | 5.28 | 5.90 | 5.97 | 5.30 | 3.47 |
| Midnight | 12.09 | 7.30 | 7.32 | 9.92 | 6.53 | 6.95 | 5.52 |

White and caption text against the light end of the brief gradient measure
12.77 and 8.43 respectively. These are token calculations. Inspect composited
artwork, controls, focus rings, zoom and 3D labels in the browser as well.

## Interaction, motion and verification

- At 950 px viewport width and below, Menu discloses the grouped destinations.
  Escape closes open controls and restores focus. The dock overlays at 1120 px
  and below. A container query responds to the actual workspace remaining
  beside the dock. The chart stacks above the plants at 885 px, the
  scorecard becomes two columns at 700 px and small charts thin month labels.
  Wide tables scroll inside named keyboard-focusable regions.
- Keep the chart a single tab stop. Left, Right, Home and End inspect points.
  Enter opens the close. A native month picker supports touch inspection.
  Use the explicit sign, label, pattern or status in addition to color.
- The press, panel entry and drawer patterns adapt the sibling micro-motion
  examples. Use 150–300 ms for direct feedback and avoid animating the KPI
  numerals. Reduced motion removes transitions and animations and pauses
  playback initially. Keep playback controls usable.
- See [browser verification](../README.md#verify). The Playwright workflow
  captures Paper and Midnight boards and Finance at 1440 × 900 and 390 × 844,
  checks document overflow and exercises drill-downs. Review the images at
  native size, especially the first screen, negative variances and dock width.
  DOM and contrast tests alone cannot establish pixel layout or GPU rendering.
