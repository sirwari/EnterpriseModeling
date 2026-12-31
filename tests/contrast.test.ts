import { expect, it } from "vitest";
import { contrasts } from "../scripts/check-contrast.ts";

for (const theme of ["paper", "midnight"] as const) {
  for (const accent of ["teal", "indigo", "clay"] as const) {
    it(`keeps ${theme} / ${accent} type and plan stroke legible`, () => {
      for (const [name, value] of Object.entries(contrasts(theme, accent))) {
        expect(value, name).toBeGreaterThanOrEqual(name === "planStroke" || name === "fieldEdge" ? 3 : 4.5);
      }
    });
  }
}
