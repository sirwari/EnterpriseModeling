import { readFileSync, readdirSync } from "node:fs";
import { join, posix } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { delimited } from "../core/csv.ts";
import { field, frontmatter, lifecycle, type Concept, type Wiki } from "./knowledge.ts";

export const fixtureRoot = join(process.cwd(), "fixtures", "aster");
export const read = (root: string, file: string) => readFileSync(join(root, file), "utf8").replace(/\r\n/g, "\n");

export function csv(root: string, file: string) {
  const [header, ...rows] = delimited(read(root, file), ",");
  if (!header?.length || new Set(header).size !== header.length || !rows.length || rows.some(row => row.length !== header.length)) {
    throw new Error("Invalid CSV " + file);
  }
  return { header, rows };
}

export function loadWiki(root = fixtureRoot): Wiki {
  const base = join(root, "okf");
  const files = new Set(readdirSync(base, { recursive: true, encoding: "utf8" }).map(name => name.replaceAll("\\", "/")));
  const index = frontmatter(read(base, "index.md"));
  if (index.meta.okf_version !== "0.3") throw new Error("Expected OKF 0.3");
  const asOf = field(index.meta, "x-aster-as-of");
  function resolve(page: string, href: string) {
    const path = posix.normalize(href.startsWith("/") ? href.slice(1) : posix.join(posix.dirname(page), href));
    if (!files.has(path) || path.startsWith("../")) throw new Error("Broken OKF link " + page + " → " + href);
    return path;
  }
  const concepts: Concept[] = [];
  let start: string[] = [];
  for (const page of [...files].sort()) {
    if (!page.endsWith(".md")) continue;
    const text = read(base, page);
    const links = [...text.matchAll(/\]\(([^)]+)\)/g)].map(m => resolve(page, m[1]))
      .filter(path => path.endsWith(".md") && !/^(index|log)\.md$/.test(posix.basename(path)))
      .map(path => path.slice(0, -3));
    if (page === "index.md") start = links;
    if (/^(index|log)\.md$/.test(posix.basename(page))) continue;
    const { meta, body } = frontmatter(text);
    const sources = meta.sources ?? [];
    if (!Array.isArray(sources)) throw new Error("Invalid sources " + page);
    const replacement = meta.superseded_by && resolve(page, field(meta, "superseded_by"));
    concepts.push({
      id: page.slice(0, -3), title: field(meta, "title"), type: field(meta, "type"),
      description: field(meta, "description"), owner: field(meta, "x-aster-owner"),
      body, links, meta, status: lifecycle(meta, asOf),
      staleAfter: meta.stale_after === undefined ? undefined : field(meta, "stale_after"),
      replacement: typeof replacement === "string" ? replacement.slice(0, -3) : undefined,
      sources: sources.map(source => ({
        resource: resolve(page, field(source, "resource")), title: field(source, "title"), author: field(source, "author"),
      })),
    });
  }
  return { asOf, start, concepts };
}

// Trusted checked-in DDL only. Never accept schema or query text via an HTTP or agent input.
export function openMirror(root = fixtureRoot) {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(read(root, "lab/schema.sql"));
    db.exec("BEGIN");
    const counts: Record<string, number> = {};
    for (const { name } of db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all()) {
      if (typeof name !== "string" || !/^[a-z_]+$/.test(name)) throw new Error("Invalid table name");
      const columns = db.prepare("SELECT name,type FROM pragma_table_info(?) ORDER BY cid").all(name);
      const { header, rows } = csv(root, "okf/data/" + name + ".csv");
      if (columns.length !== header.length || columns.some((c, i) => c.name !== header[i])) throw new Error("Schema drift in " + name);
      const insert = db.prepare("INSERT INTO " + name + " VALUES (" + header.map(() => "?").join(",") + ")");
      for (const row of rows) {
        insert.run(...row.map((raw, i) => {
          if (columns[i].type === "TEXT") return raw;
          const n = Number(raw);
          if (!raw.trim() || !Number.isFinite(n) || (columns[i].type === "INTEGER" && !Number.isSafeInteger(n))) {
            throw new Error("Invalid number in " + name + "." + header[i]);
          }
          return n;
        }));
      }
      counts[name] = rows.length;
    }
    db.exec("COMMIT; PRAGMA query_only=ON");
    if (Object.keys(counts).length !== 23 || db.prepare("SELECT count(*) n FROM results").get()?.n !== 216) {
      throw new Error("Incomplete Aster mirror");
    }
    return { db, counts };
  } catch (error) {
    db.close();
    throw error;
  }
}
