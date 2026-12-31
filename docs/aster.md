# Aster Optics · Enterprise knowledge lab

This fictional company covers January 2025 through December 2026. All
freshness decisions use the snapshot date, 2026-12-31. The studio, offline
eval and build work directly from the [text fixture](../fixtures/aster/).
No external download, Python installation or API key is needed for them.

## Board walkthrough

1. Open **Explore Aster** on Executive overview. December closes at 150,465
   good units, €49,509,978.77 revenue and 83.27% fleet OEE. Pick another
   month, inspect the plant variances and follow the board review.
2. In **Monthly close**, select a metric, expand its SQL and follow the
   definition to its owner and source tables. Change the Forma watch to
   inspect example exceptions by line or plant, or a trend through that month.
3. In **Station feeds**, select December 2026 and AA-02. Baseline coating
   constrains the line at 56.771 units/hour. Recovery at 90% availability
   moves the constraint to polishing. Group good units rise to 155,582 and
   modeled monthly EBIT rises by €514,243.20 before project costs. Raising
   coating to 100% yields no further output. Read the linked coating case.
4. In **Knowledge**, search by phrase or ID, toggle link following, and
   inspect sources. Enable lifecycle examples to investigate a retired rule,
   expired estimate or draft objective. Only current pages support present
   facts. The owner field is descriptive. No human sign-offs are asserted.
5. With the optional agent server, use **Ask Aster** to open the [global dock](workspace.md). Try “Why does the AA-02
   recovery plateau in December 2026? Cite the stations and evidence paths.”

The [model boundary](../fixtures/aster/okf/governance/scope.md) applies to
every view. Below-monthly allocations are illustrative and cannot establish
causation. Cases are separate sensitivities. They confer no investment
approval. The Nordlicht simulators and cash forecast run independently.

## Source and runtime

- The importer retains the OKF Markdown and CSVs, Forma CSVs and tool JSON,
  the two graph lists, SQL, seed and separate exercise files. It extracts
  table and view DDL from the supplied SQLite mirror. Text uses LF endings.
  The external 4.8 MB database and generator stay outside Git.
- `src/aster/load.ts` reads this specific OKF 0.3 profile with one JSON-valued
  field per frontmatter line. The root index supplies entry points.
  Index and log files are excluded as concepts. Markdown provides 179
  concepts and 710 directed concept links, checked against the lab lists.
  The original validator also counts index and resource links.
- Node rebuilds 23 typed tables with 45,777 rows in memory and enables
  SQLite query-only mode. The results view joins 216 line-months.
  plant_month aggregates them to 72 plant-months. The [metric contracts](kpi-domains.md)
  bind all 23 reference queries to OKF definitions and 24 group observations each.
  Only reviewed local DDL and SQL belong here. The loader assumes trusted
  repository inputs. Never run arbitrary uploads through this path.
- Each of the 12 baseline and five alternative feeds covers 36 stations.
  The loader checks identity and period, reconciles baseline percentages
  with station_month, and checks the slowest effective rate on each line
  against its recorded constraint. Effective rate is rated units/hour ×
  availability × performance. December outcomes use the supplied full-precision
  scenario_lines snapshots, including baseline. Other months use results.
  No arbitrary station edits or interpolation are supported.
- Vite serves or emits `/aster.json` containing wiki, derived results, feeds
  and watch definitions. The generated asset excludes exercise files and raw
  fact tables. Each sandboxed watch receives only its baseline display data
  and theme via forma messages. Changing the fixture requires restarting
  dev and agent servers or rebuilding the preview.

## Reproduce the import

From the repository root, use Python 3.10+ for Geo's external lab scripts
and Node 26 for the suite. Read START-HERE.md in the original extraction.
Use a fresh output directory for each run.

```sh
lab=/Users/claworg/.openclaw/workspace/aster-optics-okf/Aster-Optics
tmp=$(mktemp -d)
python3 "$lab/lab/validate.py"
python3 "$lab/lab/generator/build.py" "$tmp/generated" --seed 271828
python3 "$tmp/generated/lab/validate.py"
node scripts/import-aster.ts "$tmp/generated" "$tmp/fixture"
diff -qr fixtures/aster "$tmp/fixture"
npm run verify
npm run eval:aster
```

To import the original directly, give the importer "$lab" and a new destination.
Seed 271828 reproduces the checked-in text. Other seeds change allocations
and supporting records while preserving the fixed Forma inputs. Review the
entire diff including schema, metrics and answer SQL before replacing the
fixture. Keep question and answer files paired. Reconcile all changed
controls and evidence with the new source. The upstream validator is
specific to this lab.

## Retrieval and agent evaluation

`npm run eval:aster` runs all 24 questions through the same harness search
tool in two modes. Both return up to eight current concepts and up to three
separately labeled historical matches for lifecycle evaluation. Plain search
weights IDs, titles, descriptions and body terms by inverse document frequency.
Link following adds one hop from the leading matches through links, backlinks,
source catalogs and replacements. It gives more weight to explicitly named
entity codes. Archive entries never enter the current list.

The evaluator opens answer keys after both passes, checks evidence presence
and compares all 16 SQL results with the supplied rows. The default fixture
returns 36/49 evidence IDs and 13/24 complete sets for plain search, 48/49
and 23/24 for linked search. Q17 misses catalog/defects in the linked results.
This measures retrieval on a development set. It does not grade generated text.

- `npm run eval:aster -- --json` shows both ranked lists, gaps and keys.
- `npm run --silent eval:aster -- --live` makes 48 independent DeepSeek
  runs, potentially with multiple billable requests per run. It sends
  synthetic questions, selected evidence and numerical tool results to the
  configured provider. Both modes have the same case, metric and report tools.
  Each run starts without history. Provider input excludes the rubric.
  Keep the resulting JSON local. Review each reply against the returned key,
  awarding one point each for correctness, evidence and caveat or unit,
  up to 72 per mode. Offline tests exercise this path with a mock provider.
