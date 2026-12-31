import { expect, it } from "vitest";
import { csv, fixtureRoot, loadWiki, openMirror } from "../src/aster/load.ts";
import { frontmatter, lifecycle } from "../src/aster/knowledge.ts";

const wiki = loadWiki();

it("reconstructs the OKF graph from Markdown and checks it against both independent lists", () => {
  const edges = csv(fixtureRoot, "lab/edges.csv").rows.map(row => row.join(">"));
  const ids = csv(fixtureRoot, "lab/concepts.csv").rows.map(row => row[0]);
  expect(wiki.asOf).toBe("2026-12-31");
  expect(wiki.start).toContain("briefs/2026-12");
  expect(ids).toHaveLength(179);
  expect(edges).toHaveLength(710);
  expect(wiki.concepts.map(page => page.id)).toEqual(ids.sort());
  expect(wiki.concepts.flatMap(page => page.links.map(id => page.id + ">" + id)).sort()).toEqual(edges.sort());
  expect(wiki.concepts.find(c => c.id === "stations/aa-02-coa")?.sources.map(s => s.resource))
    .toContain("data/maintenance.csv");
});

it("resolves status as of the snapshot and preserves the replacement", () => {
  const page = (id: string) => wiki.concepts.find(c => c.id === id)!;
  expect(page("governance/legacy")).toMatchObject({ status: "deprecated", replacement: "governance/grain" });
  expect(page("governance/energy-proposal").status).toBe("draft");
  expect(page("governance/quote").status).toBe("expired");
  expect(lifecycle(page("governance/quote").meta, "2026-07-12")).toBe("current");
  expect(() => frontmatter('---\ntitle: "hi"\ntitle: "bye"\n---\n')).toThrow(/duplicate/);
  expect(() => lifecycle({ status: "unknown" }, wiki.asOf)).toThrow();
});

it("rebuilds the typed mirror, reconciles plant and group controls and blocks writes", () => {
  const { db, counts } = openMirror();
  try {
    expect(Object.values(counts).reduce((a, b) => a + b)).toBe(45777);
    expect(db.prepare("SELECT count(*) n FROM plant_month").get()?.n).toBe(72);
    expect(db.prepare(`SELECT period FROM group_month JOIN
      (SELECT period, sum(sales_ct) / 100.0 sales, sum(fcf_ct) / 100.0 flow, sum(good) units FROM results GROUP BY period)
      USING(period) WHERE abs(sales - revenue_eur) > 0.05 OR abs(flow - fcf_eur) > 0.05 OR units != good`).all()).toEqual([]);
    expect(() => db.exec("DELETE FROM shifts")).toThrow();
  } finally { db.close(); }
});
