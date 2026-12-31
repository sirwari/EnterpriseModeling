import { useMemo, useState } from "react";
import type { Concept } from "../aster/knowledge.ts";
import { createSearch } from "../aster/retrieve.ts";
import type { Snapshot } from "../aster/snapshot.ts";
import { DataTable, integer } from "./shared.tsx";

// The lab uses headings, paragraphs, tables, lists and indented SQLite examples.
// Links are resolved by the loader and shown as navigation below the body.
function Article({ page }: { page: Concept }) {
  const blocks = page.body.split("## Related knowledge")[0].split("## Data files")[0]
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replaceAll("**", "").trim().split(/\n\n+/);
  return <article>
    {blocks.map((block, i) => {
      if (block.startsWith("# ")) return <h2 key={i}>{block.slice(2)}</h2>;
      if (block.startsWith("## ")) return <h3 key={i}>{block.slice(3)}</h3>;
      if (block.startsWith("    ")) return <pre key={i}>{block.trim()}</pre>;
      if (block.startsWith("|")) {
        const [header, , ...rows] = block.split("\n").map(row => row.split("|").slice(1, -1).map(cell => cell.trim()));
        return <DataTable key={i} label={header.join(", ")}>
          <thead><tr>{header.map((cell, j) => <th key={j}>{cell}</th>)}</tr></thead>
          <tbody>{rows.map((row, j) => <tr key={j}>{row.map((cell, k) => <td key={k}>{cell}</td>)}</tr>)}</tbody>
        </DataTable>;
      }
      return <p key={i}>{block}</p>;
    })}
  </article>;
}

export function AsterWiki({ data, id, select }: { data: Snapshot; id: string; select: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [follow, setFollow] = useState(true);
  const [audit, setAudit] = useState(() => data.wiki.concepts.find(c => c.id === id)?.status !== "current");
  const { wiki } = data;
  const search = useMemo(() => createSearch(wiki), [wiki]);
  const pages = useMemo(() => new Map(wiki.concepts.map(c => [c.id, c])), [wiki]);
  const page = pages.get(id)!;
  const { current, archive } = query.trim() ? search(query, { follow, audit }) : {
    current: wiki.start.map(key => pages.get(key)!), archive: audit ? wiki.concepts.filter(p => p.status !== "current") : [],
  };
  function link(c: Concept) {
    return <button key={c.id} aria-pressed={c.id === id} onClick={() => select(c.id)}>
      {c.title}{c.status !== "current" && " · " + c.status}
    </button>;
  }
  return <div className="row wiki">
    <section className="panel">
      <h2>Knowledge index</h2>
      <p>{wiki.concepts.length} concepts · {Object.keys(data.counts).length} tables</p>
      <input type="search" aria-label="Search OKF" placeholder="Search pages or IDs" value={query} onChange={e => setQuery(e.target.value)} />
      <label><input type="checkbox" checked={follow} onChange={e => setFollow(e.target.checked)} /> Follow links</label>
      <label><input type="checkbox" checked={audit} onChange={e => {
        setAudit(e.target.checked);
        if (!e.target.checked && page.status !== "current") select(page.replacement ?? wiki.start[0]);
      }} /> Include lifecycle examples</label>
      <div className="page-list">{current.map(link)}</div>
      {!current.length && <div role="status">No current matches. <button className="link" onClick={() => setQuery("")}>Clear search</button></div>}
      {archive.length > 0 && <><h3>Historical and draft</h3><div className="page-list">{archive.map(link)}</div></>}
      <details><summary>All current pages</summary><div className="page-list">{wiki.concepts.filter(p => p.status === "current").map(link)}</div></details>
    </section>
    <section className="panel">
      <div className="between"><small>okf/{page.id}.md · {page.owner}</small><span className="badge">{page.status}</span></div>
      {page.status !== "current" && <div className="notice">For review only. No current authority or approval.
        {page.staleAfter && " Stale after " + page.staleAfter + "."}
        {page.replacement && <button onClick={() => select(page.replacement!)}>Read replacement policy</button>}
      </div>}
      <Article page={page} />
      <h3>Linked concepts</h3>
      <div className="tools">{[...new Set(page.links)].map(key => pages.get(key)!).filter(c => audit || c.status === "current").map(link)}</div>
      {page.sources.length > 0 && <>
        <h3>Source tables</h3>
        <div className="tools">{page.sources.map(source => {
          const table = source.resource.slice(5, -4);
          return <button key={table} onClick={() => select("catalog/" + table)}>{source.resource} · {integer(data.counts[table])} rows</button>;
        })}</div>
      </>}
    </section>
  </div>;
}
