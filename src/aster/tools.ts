import { reportTool } from "./reports.ts";
import { defineTool, ToolRegistry } from "../harness/tools.ts";
import type { Concept, Wiki } from "./knowledge.ts";
import { createSearch } from "./retrieve.ts";
import type { Snapshot } from "./snapshot.ts";

function citation({ id, title, description, status, replacement, staleAfter }: Concept) {
  return { id, title, description, status, replacement, staleAfter };
}

export function searchTool(wiki: Wiki) {
  const search = createSearch(wiki);
  return defineTool({
    name: "search_aster", risk: "read",
    description: "Search the OKF snapshot. Follow expands one hop. Audit returns non-current references separately for lifecycle questions.",
    parameters: { type: "object", properties: {
      query: { type: "string", minLength: 1, maxLength: 500 }, follow: { type: "boolean" }, audit: { type: "boolean" },
    }, required: ["query"], additionalProperties: false },
    handler: ({ query, follow = true, audit = false }: { query: string; follow?: boolean; audit?: boolean }) => {
      const { current, archive } = search(query, { follow, audit });
      return { asOf: wiki.asOf, current: current.map(citation), archive: archive.map(citation) };
    },
  });
}

export function asterTools(snapshot: Snapshot) {
  const { wiki, metrics, months, feeds } = snapshot;
  return new ToolRegistry({ tools: [
    searchTool(wiki),
    reportTool(months),
    defineTool({
      name: "read_aster", description: "Read a concept by ID with evidence paths. Only use audit for non-current lifecycle context.",
      parameters: { type: "object", properties: { id: { type: "string" }, audit: { type: "boolean" } }, required: ["id"], additionalProperties: false },
      handler: ({ id, audit }: { id: string; audit?: boolean }) => {
        const page = wiki.concepts.find(c => c.id === id);
        if (!page) throw new Error("Unknown concept");
        if (page.status !== "current" && !audit) throw new Error("Non-current. Request audit context explicitly.");
        return { ...citation(page), path: "okf/" + page.id + ".md", body: page.body, links: page.links,
          sources: page.sources, currentEvidence: page.status === "current" };
      },
    }),
    defineTool({
      name: "aster_metric", description: "Read one group metric computed by the reference monthly SQL. Percentages are fractions.",
      parameters: { type: "object", properties: { id: { enum: metrics.map(m => m.id) }, month: { enum: months } },
        required: ["id", "month"], additionalProperties: false },
      handler: ({ id, month }: { id: string; month: string }) => {
        const { values, ...contract } = metrics.find(m => m.id === id)!;
        return { ...contract, month, value: values[month] };
      },
    }),
    defineTool({
      name: "aster_case", description: "Compare a December 2026 station alternative with baseline. EBIT in EUR before project costs.",
      parameters: { type: "object", properties: { id: { enum: feeds.filter(f => f.id !== "baseline").map(f => f.id) } },
        required: ["id"], additionalProperties: false },
      handler: ({ id }: { id: string }) => compareFeed(snapshot, id),
    }),
  ] });
}

export function compareFeed(snapshot: Snapshot, id: string) {
  const feed = snapshot.feeds.find(f => f.id === id && f.id !== "baseline");
  if (!feed) throw new Error("Unknown alternative");
  const base = snapshot.feeds.find(f => f.id === "baseline" && f.period === feed.period)!;
  return { period: feed.period, file: feed.file, good: feed.good, deltaGood: feed.good - base.good,
    ebitEUR: feed.ebit, deltaEbitEUR: feed.ebit - base.ebit, outcomes: feed.outcomes,
    evidence: ["scenarios/" + id, "catalog/scenario_lines"], caveat: "Modeled sensitivity before project costs. No funding approval." };
}
