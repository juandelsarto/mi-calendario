// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { es } from "@/i18n/es";

import { Header } from "./header";

afterEach(cleanup);

function renderHeader() {
  render(
    <TooltipProvider>
      <Header
        owners={[{ id: "family", name: "Familia", kind: "family" }]}
        activeOwner="family"
        onOwnerChange={() => {}}
        years={[2026, 2027]}
        year={2026}
        onYearChange={() => {}}
        onPrint={() => {}}
        printHref="/"
        customize={null}
      />
    </TooltipProvider>,
  );
}

describe("Header", () => {
  it("shows the sample data badge as text, not as a control, keeping its explanation", () => {
    renderHeader();
    expect(
      screen.queryByRole("button", { name: new RegExp(es.header.sampleBadge) }),
    ).toBeNull();
    const badge = screen.getByText(es.header.sampleBadge, { exact: false });
    expect(badge.textContent).toContain(es.header.sampleTooltip);
  });

  it("has the app title as the only level-1 heading", () => {
    renderHeader();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      es.app.title,
    );
  });
});
