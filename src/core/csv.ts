export function delimited(text: string, separator: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let closed = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (char === separator || char === "\n") {
      row.push(cell);
      cell = "";
      closed = false;
      if (char === "\n") { rows.push(row); row = []; }
    } else if (closed) throw new Error("Unexpected text after a closing quote");
    else if (char !== '"') cell += char;
    else if (!cell) quoted = true;
    else throw new Error("Unexpected quote");
  }
  if (quoted) throw new Error("Unclosed quote");
  if (row.length || cell || closed) rows.push([...row, cell]);
  return rows;
}
