import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DataSourceProvider, useDataSource } from "./data-source-provider";

describe("DataSourceProvider", () => {
  function Probe() {
    const source = useDataSource();
    return <span>{typeof source.listOwners}</span>;
  }

  it("provides the local source by default", () => {
    expect(
      renderToStaticMarkup(
        <DataSourceProvider>
          <Probe />
        </DataSourceProvider>,
      ),
    ).toContain("function");
  });

  it("throws outside the provider", () => {
    expect(() => renderToStaticMarkup(<Probe />)).toThrow();
  });
});
