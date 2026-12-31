// Copy only the text profile. Use a fresh destination so old and new snapshots never mix.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

const [, , source, target] = process.argv;
if (!source || !target) throw new Error("Usage: node scripts/import-aster.ts SOURCE NEW_DESTINATION");
const root = resolve(source);
const dest = resolve(target);
mkdirSync(dirname(dest), { recursive: true });
mkdirSync(dest);
for (const folder of ["okf", "forma", "lab"]) {
  const pattern = folder === "lab" ? /^(metrics\.sql|concepts\.csv|edges\.csv|questions\.jsonl|answers\.jsonl|seed\.txt)$/
    : folder === "forma" ? /\.(csv|json)$/ : /\.(csv|md)$/;
  for (const name of readdirSync(join(root, folder), { recursive: true, encoding: "utf8" }).sort()) {
    if (!pattern.test(name)) continue;
    const file = join(folder, name);
    mkdirSync(dirname(join(dest, file)), { recursive: true });
    const text = readFileSync(join(root, file), "utf8").replace(/\r\n/g, "\n");
    writeFileSync(join(dest, file), text.trimEnd() + "\n");
  }
}
const mirror = new DatabaseSync(join(root, "lab/aster.sqlite"), { readOnly: true });
try {
  const ddl = mirror.prepare("SELECT sql FROM sqlite_master WHERE type IN ('table','view') ORDER BY rowid").all();
  writeFileSync(join(dest, "lab/schema.sql"), ddl.map(r => r.sql + ";").join("\n") + "\n");
} finally { mirror.close(); }
console.log("Review the extracted schema, metric and evaluation SQL before running the trusted fixture.");
