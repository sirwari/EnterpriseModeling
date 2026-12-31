import type { Concept, Wiki } from "./knowledge.ts";

const stop = new Set("a an and are as at by can does do for from how if in is it many more much of on only or should the this to use was what when which why with would".split(" "));

function tokens(text: string) {
  const parts = text.toLowerCase().replace(/\bclients?\b/g, "customer").replace(/(january|february|march|april|may|june|july|august|september|october|november|december) (20\d\d)/g,
    (_, month: string, year: string) => year + "-" + String(1 + "jan feb mar apr may jun jul aug sep oct nov dec".split(" ").indexOf(month.slice(0, 3))).padStart(2, "0"))
    .match(/[a-z0-9]+(?:-[a-z0-9]+)*%?/g) ?? [];
  return parts.filter(t => !stop.has(t)).map(t => t.replace(/([a-z]{3})s$/, "$1").replace(/^constrained$/, "constraint"));
}

export function createSearch(wiki: Wiki) {
  const pages = new Map(wiki.concepts.map(page => [page.id, page]));
  const frequency = new Map<string, number>();
  const backlinks = new Map<string, Set<string>>();
  const mentions = new Map<string, Set<string>>();
  const index = wiki.concepts.map(page => {
    const terms = new Map<string, number>();
    const add = (text: string, weight: number) => {
      for (const token of tokens(text)) terms.set(token, (terms.get(token) ?? 0) + weight);
    };
    add(page.id.replaceAll("_", " "), 8);
    add(page.type, 4);
    add(page.title, 5);
    add(page.description, 3);
    const body = page.body.split("## Related knowledge")[0].replace(/\]\([^)]+\)/g, "]");
    mentions.set(page.id, new Set(tokens(body)));
    add(body, 1);
    for (const term of terms.keys()) frequency.set(term, (frequency.get(term) ?? 0) + 1);
    for (const id of page.links) {
      if (!backlinks.has(id)) backlinks.set(id, new Set());
      backlinks.get(id)!.add(page.id);
    }
    return { page, terms };
  });

  // Evidence and historical context travel in separate lists. Never promote a
  // stale neighbor to current evidence, even when a current page links to it.
  return (query: string, options: { follow?: boolean; audit?: boolean; limit?: number } = {}) => {
    const limit = options.limit ?? 8;
    const words = [...new Set(tokens(query))];
    const scores = new Map<string, number>();
    for (const { page, terms } of index) {
      const score = words.reduce((sum, word) => {
        const tf = terms.get(word) ?? 0;
        const idf = Math.log(1 + index.length / (frequency.get(word) ?? 1));
        return sum + idf * tf / (tf + 3);
      }, 0);
      if (score) scores.set(page.id, score);
    }
    const exact = query.trim().toLowerCase();
    const rank = (a: Concept, b: Concept) => Number(b.id === exact) - Number(a.id === exact)
      || (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0) || a.id.localeCompare(b.id);
    const matches = wiki.concepts.filter(p => scores.has(p.id)).sort(rank);
    const current = matches.filter(p => p.status === "current");
    const archive = options.audit ? matches.filter(p => p.status !== "current").slice(0, 3) : [];
    if (!options.follow) return { current: current.slice(0, limit), archive };
    const expanded = new Map(current.map(page => [page.id, page]));
    const bonus = new Map<string, number>();
    for (const [i, seed] of [...current.slice(0, 4), ...archive].entries()) {
      const neighbors = new Set([...seed.links, ...(backlinks.get(seed.id) ?? [])]);
      const catalogs = seed.sources.map(s => s.resource.replace(/^data\//, "catalog/").replace(/\.csv$/, ""));
      for (const id of catalogs) neighbors.add(id);
      if (seed.replacement) neighbors.add(seed.replacement);
      for (const id of neighbors) {
        const page = pages.get(id);
        if (!page || page.status !== "current") continue;
        expanded.set(id, page);
        // Explicit entity codes in the text carry more evidence than a generic related link.
        const code = id.split("/").at(-1)!;
        const named = /\d/.test(code) && mentions.get(seed.id)?.has(code);
        const weight = seed.replacement === id ? 2 : named ? 1.5 : catalogs.includes(id) ? 1.25 / Math.sqrt(catalogs.length)
          : seed.links.includes(id) ? 1 : 0.45;
        bonus.set(id, (bonus.get(id) ?? 0) + weight * scores.get(seed.id)! / (2 + i));
      }
    }
    for (const [id, value] of bonus) scores.set(id, (scores.get(id) ?? 0) + value);
    return { current: [...expanded.values()].sort(rank).slice(0, limit), archive };
  };
}
