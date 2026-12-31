import { it, expect } from "vitest";
import { createMockProvider } from "../src/harness/provider.ts";
import { createAsterAgent } from "../src/aster/agent.ts";
import { buildSnapshot } from "../src/aster/snapshot.ts";
import { createSearch } from "../src/aster/retrieve.ts";
import { asterTools, compareFeed } from "../src/aster/tools.ts";
import { evaluate } from "../scripts/aster-eval.ts";

const snapshot = buildSnapshot();

it("keeps exact IDs first and prioritizes linked entity codes mentioned in operating records", () => {
  const search = createSearch(snapshot.wiki);
  for (const { id, status } of snapshot.wiki.concepts) {
    const result = search(id, { follow: true });
    if (status === "current") expect(result.current[0]?.id).toBe(id);
    else expect(result.current.some(page => page.id === id)).toBe(false);
  }
  const line = search("lines/aa-02", { follow: true }).current;
  expect(line[1].id).toBe("stations/aa-02-coa");
});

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

it("provides period-bound numerical reports without exposing raw SQL", async () => {
  const tools = asterTools(snapshot);
  const report = (name: string, period: string) => tools.call("aster_report", { report: name, period });
  expect(await report("customers", "2026")).toMatchObject({
    result: { rows: expect.arrayContaining([expect.objectContaining({ name: "Nival Bridge", sales_eur: 31010844.99 })]) },
  });
  expect(await report("group", "2026")).toMatchObject({ result: { rows: [{ margin: expect.closeTo(0.12029445, 7) }] } });
  expect(await report("plants", "2026-12")).toMatchObject({
    result: { rows: [{ plant_id: "JE", sales_variance_eur: 532095.81 }, { plant_id: "DR" }, { plant_id: "AA" }] },
  });
  expect(await report("operations", "2026-09")).toMatchObject({
    result: { rows: expect.arrayContaining([expect.objectContaining({ plant_id: "DR", absence: expect.closeTo(0.12398858, 7) })]) },
  });
  expect(await report("defects", "2026-12")).toMatchObject({
    result: { rows: expect.arrayContaining([expect.objectContaining({ line_id: "AA-02", line_total: 280 })]) },
  });
  for (const name of ["services", "products"]) expect((await report(name, "2026-06")).ok).toBe(true);
  expect((await report("defects", "2026")).ok).toBe(false);
  expect((await report("group", "2027")).ok).toBe(false);
  expect((await tools.call("aster_report", { report: "group", period: "2026", sql: "SELECT 1" })).ok).toBe(false);
});

it("isolates 48 blind agent runs and withholds rubric keys from provider context", async () => {
  const provider = createMockProvider([{ content: "test completion" }]);
  const rows = await evaluate(provider);
  expect(provider.calls).toHaveLength(48);
  for (const [i, call] of provider.calls.entries()) {
    expect(call.messages).toHaveLength(2);
    const input = JSON.parse(call.messages[1].content!);
    expect(Object.keys(input).sort()).toEqual(["asOf", "pages", "question"]);
    const row = rows[Math.floor(i / 2)];
    const arm = i % 2 ? row.linked : row.plain;
    expect(input.question).toBe(row.question);
    expect(input.pages.map((p: { id: string }) => p.id)).toEqual([...arm.current, ...arm.archive]);
  }
});
