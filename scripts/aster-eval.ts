import { pathToFileURL } from "node:url";
import { fixtureRoot, loadWiki, openMirror, read } from "../src/aster/load.ts";
import { searchTool } from "../src/aster/tools.ts";
import { ToolRegistry } from "../src/harness/tools.ts";

interface Question { id: string; question: string }
interface Answer { id: string; expected: string; evidence: string[]; sql?: string; rows?: (number | string)[][] }

function records<T>(file: string): T[] {
  return read(fixtureRoot, "lab/" + file + ".jsonl").trim().split("\n").map(line => JSON.parse(line));
}

async function retrieve() {
  const registry = new ToolRegistry({ tools: [searchTool(loadWiki())] });
  const results = [];
  for (const { id, question } of records<Question>("questions")) {
    const run = async (follow: boolean) => {
      const result = await registry.call("search_aster", { query: question, audit: true, follow });
      if (!result.ok) throw new Error(result.error);
      const { current, archive } = result.result as { current: { id: string }[]; archive: { id: string }[] };
      return { current: current.map(c => c.id), archive: archive.map(c => c.id) };
    };
    results.push({ id, question, plain: await run(false), linked: await run(true) });
  }
  return results;
}

export async function evaluate() {
  // Finish both retrieval passes before opening any answer keys.
  const results = await retrieve();
  const answers = records<Answer>("answers");
  const keys = new Map(answers.map(a => [a.id, a]));
  if (keys.size !== 24 || answers.length !== 24 || results.length !== 24 || new Set(results.map(r => r.id)).size !== 24) {
    throw new Error("Expected 24 unique questions and keys");
  }
  const { db } = openMirror();
  try {
    return results.map(({ id, question, plain, linked }) => {
      const key = keys.get(id);
      if (!key?.expected || !key.evidence.length) throw new Error("Missing answer for " + id);
      if (key.sql) {
        const rows = db.prepare(key.sql).all().map(row => Object.values(row));
        if (JSON.stringify(rows) !== JSON.stringify(key.rows)) throw new Error("SQL answer drift for " + id);
      }
      const score = (result: typeof plain) => {
        const found = [...result.current, ...result.archive];
        const missing = key.evidence.filter(e => !found.includes(e));
        return { ...result, missing, hits: key.evidence.length - missing.length };
      };
      return { id, question, expected: key.expected, evidence: key.evidence, sql: !!key.sql, plain: score(plain), linked: score(linked) };
    });
  } finally { db.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await evaluate();
  if (process.argv.includes("--json")) console.log(JSON.stringify(rows, null, 2));
  else {
    for (const mode of ["plain", "linked"] as const) {
      const total = rows.reduce((sum, r) => sum + r.evidence.length, 0);
      const hits = rows.reduce((sum, r) => sum + r[mode].hits, 0);
      console.log(mode, hits + "/" + total, "evidence IDs,", rows.filter(r => !r[mode].missing.length).length + "/24 complete");
      for (const row of rows) if (row[mode].missing.length) console.log("  missing", row.id, row[mode].missing.join(", "));
    }
    console.log(rows.filter(r => r.sql).length, "SQL answer keys verified. No generated answers graded.");
  }
}
