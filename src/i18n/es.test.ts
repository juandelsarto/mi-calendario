import { describe, expect, it } from "vitest";

import { es } from "./es";

describe("es copy module", () => {
  it("exports the app title", () => {
    expect(es.app.title).toBe("Mi calendario");
  });
});
