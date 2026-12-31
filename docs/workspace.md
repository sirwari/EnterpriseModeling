# Workspace controls

The shell owns the route, selections, simulator inputs, appearance, executive
panels and monitor registry. A single Meridian session follows the user between
views. Domain tools can read and compare. Workspace tools draft a change for
browser review. Only the operator can apply a revision or undo it.

The workspace endpoint uses the same JSON and streaming routes as module
agents, with module set to workspace. Context is an explicit selection and
summary of visible values. It excludes uploaded file contents and filenames,
manifest drafts and wiki bodies. Never scrape the DOM into a provider prompt.

## Board walkthrough

Choose **Reporting month** in Executive overview. The brief compares Aster
revenue to the sum of plant plans. Group and plant differences are computed
in cents before display rounding. The scorecard compares each indicator with
the previous month, in percentage points for rates and relative change for
other quantities. The first close has no comparator.

Use **6M** or **12M** to set the history window. Hover to preview a point
and its ranked plant contributions. Leaving the chart restores the selection.
Use **Inspect month** or focus the chart and press Left, Right, Home or End
to pin a comparison. Ask Meridian receives the pinned period separately.
The headline, indicators and recovery case stay on the reporting month.
Changing the reporting month or window clears the comparison. Activate a
point or choose **Open close** to take the inspected month into Aster.
Plant rows open their profiles. The indicators select a metric and **Board
review** opens the monthly brief.

On small screens, **Menu** exposes the full navigation. See the
[design guide](design.md) for sizing, focus behavior and contrast checks.

December 2026 includes the supplied AA-02 recovery sensitivity. Review it
in Station feeds. The modeled gains exclude project costs and carry no
investment approval. The Nordlicht cards open the selected line, including
the detailed station tables. The forecast remains an independent cash cycle.

Use Customize to toggle board panels or reset the default order and KPIs.
The header toggles the paper and midnight themes. The dock uses the same
tokens as the host and the host passes the selected theme to sandboxed frames.
The design adapts Haishoku colors and the sibling micro-motion drawer,
reveal and press patterns. Reduced motion removes CSS transitions and
animations and starts production playback paused.

## Ask Meridian

Press Command K or Control K anywhere, or choose **Ask Meridian**. Use
Command Enter or Control Enter to run a request. Escape closes the dock.
Closing keeps the session and current run. Cancel interrupts a run.
The dock shares space on wide screens and overlays the workspace on small
screens. Local actions exercise the same review path without a provider.

Try the following requests with the agent server running.

| Request | Expected review |
| --- | --- |
| Use a compact midnight theme with indigo accents. | Appearance tokens for all views |
| Put production above performance. Hide the cash forecast. | Complete ordered panel list |
| Show revenue, margin, good output and free cash flow in that order. | Four Aster indicator IDs |
| Open the December Aster recovery case on AA-02. | Feed, case, line and modeled output |
| Set Nordlicht alignment to three servers. | Workshop scenario and 203 completed orders |
| Change collection days to 30. | Forecast inputs and recalculated closing cash |
| Open the Aster coating case in Knowledge. | Current concept path cases/coating |
| Show just the cash-cycle model. | Model selection from the local catalog |
| Build a monitor for mean OEE and closing cash. | Monitor identity, read scope and metric IDs |

## Review contract

1. The API composes the active domain tools and nine proposal tools from
   [state.ts](../src/workspace/state.ts). Every proposal tool computes a
   draft with no external effect. Calculation tools such as run_scenario
   supply evidence independently. Text responses cannot act on the browser.
2. The harness streams steps and tool receipts, retaining the usual budgets,
   error guidance and cancellation behavior. Only successful proposal results
   can reach the final envelope. An incomplete batch, unresolved proposal
   failure, interrupted run or more than eight actions yields no usable batch.
3. The host checks schemas and resolves selections against its own snapshot,
   model catalog and frozen module contracts. It simulates scenarios and
   stages the entire change against a fork of the current workspace.
   Generated monitors derive exact models and scopes from the six suite
   metric bindings. They use the bundled sandbox renderer. No generated HTML,
   arbitrary CSS, remote code or permission grants are accepted.
4. Review the diff, then approve or discard. A change to workspace state
   since the request invalidates approval. An approved batch commits in one
   state update. Later commands in that batch determine the final route.
   A new monitor is active in Tool studio and pinned to the board.
5. The dock shows a receipt and keeps the last 20 approved revisions for
   reverse-order undo. Undo restores still-matching fields, preserves later
   manual edits and removes only monitors from that installation. Manual
   interactions are separate from this history. A reload clears layout,
   scenario state, monitors, local review history and unapproved drafts.

The browser remembers a single workspace session ID. The server persists
whole turns under data/sessions/workspace. Starting a new session forgets
the browser's ID and leaves existing local files intact. The dock shows
the view context for the next turn. Shared history, prompts and tool results
also go to the configured provider. Use synthetic data only. The client
context is descriptive and untrusted. Route scoping selects relevant tools
and provides no user authentication or tenant boundary.

## Offline verification

The workspace tests exercise typed proposals, simulated impacts, stale
approval, monitor permissions, undo, per-route registry selection and
server-rendered views. An in-process mock provider checks fragmented SSE
and session continuity across views. With Chromium available, run the
[visual smoke check](../README.md#verify) to exercise keyboard navigation,
mock approvals, undo, the iframe, both production lines and mobile layout.
The separate live checks use DeepSeek.
