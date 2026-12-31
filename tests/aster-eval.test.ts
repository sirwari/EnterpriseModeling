import { it, expect } from "vitest";
import { createMockProvider } from "../src/harness/provider.ts";
import { createAsterAgent } from "../src/aster/agent.ts";
import { buildSnapshot } from "../src/aster/snapshot.ts";
import { asterTools, compareFeed } from "../src/aster/tools.ts";
import { evaluate } from "../scripts/aster-eval.ts";

const snapshot = buildSnapshot();

it("binds every SQL contract to its OKF metric and 24 group observations", () => {
  expect(snapshot.metrics).toHaveLength(23);
  for (const metric of snapshot.metrics) {
    expect(Object.keys(metric.values).sort()).toEqual(snapshot.months);
    expect(metric.source.length).toBeGreaterThan(0);
    expect(metric.owner).toBeTruthy();
    expect(metric.evidence).toBe("metrics/" + metric.id);
  }
  const dec = (key: string) => snapshot.metrics.find(m => m.id === key)!.values["2026-12"];
  expect(dec("revenue")).toBe(49509978.77);
  expect(dec("output")).toBe(150465);
  expect(dec("oee")).toBeCloseTo(0.8326825277289672, 12);
  expect(dec("margin")).toBeCloseTo(dec("ebit") / dec("revenue"), 12);
  expect(dec("scrap") + dec("yield")).toBeCloseTo(1, 12);
});

it("joins the 17 station feeds to the right month and reconciles December alternatives without stacking them", () => {
  expect(snapshot.feeds).toHaveLength(17);
  for (const feed of snapshot.feeds) {
    expect(feed.stations).toHaveLength(36);
    if (feed.id === "baseline") expect(feed.good).toBe(snapshot.metrics.find(m => m.id === "output")!.values[feed.period]);
    else expect(feed.period).toBe("2026-12");
  }
  expect(snapshot.tools.find(t => t.metric === "oee")?.target).toBe(0.8);
  const recovery = compareFeed(snapshot, "recovery");
  expect(recovery).toMatchObject({ good: 155582, deltaGood: 5117 });
  expect(recovery.deltaEbitEUR).toBeCloseTo(514243.20, 2);
  expect(snapshot.feeds.find(f => f.id === "recovery")?.stations.find(s => s.station === "AA-02-COA")?.availability).toBe(0.9);
  expect(recovery.outcomes.find(r => r.line === "AA-02")).toMatchObject({ good: 23741, constraint: "AA-02-POL" });
  expect(compareFeed(snapshot, "extended").good).toBe(recovery.good);
  expect(compareFeed(snapshot, "dual").good).toBe(156029);
  expect(compareFeed(snapshot, "inspection").good).toBe(146767);
});

it("evaluates both retrieval modes against separate answer keys and executes every SQL check", async () => {
  const rows = await evaluate();
  expect(rows).toHaveLength(24);
  expect(rows.filter(row => row.sql)).toHaveLength(16);
  const ids = new Set(snapshot.wiki.concepts.map(c => c.id));
  const historical = snapshot.wiki.concepts.filter(c => c.status !== "current").map(c => c.id);
  for (const row of rows) {
    for (const id of row.evidence) expect(ids.has(id)).toBe(true);
    for (const pass of [row.plain, row.linked]) {
      expect(pass.current.every(id => !historical.includes(id))).toBe(true);
      expect(pass.archive.every(id => historical.includes(id))).toBe(true);
    }
  }
  expect(rows.reduce((n, r) => n + r.plain.hits, 0)).toBeGreaterThanOrEqual(36);
  expect(rows.reduce((n, r) => n + r.linked.hits, 0)).toBeGreaterThanOrEqual(47);
  for (const id of ["Q05", "Q07", "Q08", "Q20"]) expect(rows.find(r => r.id === id)?.linked.missing).toEqual([]);
});

it("excludes historical evidence by default and scopes agent tools to the snapshot", async () => {
  const registry = asterTools(snapshot);
  expect(await registry.call("search_aster", { query: "expired supplier estimate", follow: true })).toMatchObject({ result: { archive: [] } });
  expect((await registry.call("read_aster", { id: "governance/legacy" })).ok).toBe(false);
  expect(await registry.call("read_aster", { id: "governance/quote", audit: true })).toMatchObject({ result: { currentEvidence: false } });
  expect((await registry.call("read_aster", { id: "../lab/answers.jsonl" })).ok).toBe(false);
  expect((await registry.call("aster_metric", { id: "oee", month: "2027-01" })).ok).toBe(false);
  expect((await registry.call("run_scenario", {})).ok).toBe(false);
  const provider = createMockProvider([
    { toolCalls: [{ name: "aster_case", args: { id: "recovery" } }] },
    ({ messages }) => {
      expect(messages.at(-1)?.content).toContain('"deltaGood":5117');
      expect(messages[0].content).toContain("No approvals");
      return { content: "Modeled only" };
    },
  ]);
  expect((await createAsterAgent(provider).run("Compare recovery")).final).toBe("Modeled only");
});
