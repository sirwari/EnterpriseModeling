import { delimited } from "../../core/csv.ts";

export interface Profile {
  rows: number;
  columns: { name: string; missing: number; numeric: boolean; sensitive: boolean }[];
  duplicates: number;
}

// Browser-only review. Do not retain or transmit row values.
export function profile(text: string, fileName: string): Profile {
  if (text.length > 1_000_000) throw new Error("Use a file up to 1 MB");
  const source = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  let headers: string[];
  let rows: string[][];
  if (/\.json$/i.test(fileName)) {
    const records: unknown = JSON.parse(source);
    if (!Array.isArray(records) || !records.length || !records.every(r => r && typeof r === "object" && !Array.isArray(r))) {
      throw new Error("Expected an array of flat records");
    }
    headers = Object.keys(records[0]);
    rows = records.map(record => {
      if (Object.keys(record).length !== headers.length) throw new Error("Inconsistent fields");
      return headers.map(key => {
        if (!Object.hasOwn(record, key) || (record[key] !== null && typeof record[key] === "object")) throw new Error("Expected consistent scalar fields");
        return String(record[key] ?? "");
      });
    });
  } else {
    if (!/\.(csv|tsv)$/i.test(fileName)) throw new Error("Choose CSV, TSV or JSON");
    [headers, ...rows] = delimited(source, /\.tsv$/i.test(fileName) ? "\t" : ",");
  }
  headers = headers?.map(name => name.trim());
  if (!headers?.length || headers.length > 100 || headers.includes("") || new Set(headers).size !== headers.length) {
    throw new Error("Expected 1–100 unique, named columns");
  }
  if (!rows.length || rows.some(row => row.length !== headers.length)) throw new Error("Missing rows or inconsistent column counts");
  const columns = headers.map((name, i) => {
    const values = rows.map(row => row[i].trim()).filter(Boolean);
    return {
      name, missing: rows.length - values.length,
      numeric: values.length > 0 && values.every(v => Number.isFinite(Number(v))),
      sensitive: /e.?mail|phone|address|salary|name|ssn|iban/i.test(name) || values.some(v => /\S+@\S+\.\S+/.test(v)),
    };
  });
  return { rows: rows.length, columns, duplicates: rows.length - new Set(rows.map(row => JSON.stringify(row))).size };
}
