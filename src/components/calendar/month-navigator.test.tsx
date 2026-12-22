// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { buildYearView } from "@/domain/merge";

import { MonthNavigator } from "./month-navigator";

afterEach(cleanup);

const yearView = buildYearView({
  year: 2026,
  weekStart: "monday",
  dates: [],
  holidays: [],
  show: { holidays: true, birthdays: true, special: true },
});

function renderNavigator(onSelect = vi.fn()) {
  render(
    <MonthNavigator
      yearView={yearView}
      language="es"
      currentMonth={3}
      onSelect={onSelect}
    />,
  );
  return onSelect;
}

describe("MonthNavigator", () => {
  it("has a single tab stop on the current month", () => {
    renderNavigator();
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(12);
    const tabbable = buttons.filter((button) => button.tabIndex === 0);
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]?.getAttribute("aria-current")).toBe("true");
    expect(tabbable[0]?.textContent).toMatch(/marzo/i);
  });

  it("moves the focus with the arrow keys, Home and End, and selects with Enter", async () => {
    const user = userEvent.setup();
    const onSelect = renderNavigator();
    await user.tab();
    expect(document.activeElement?.textContent).toMatch(/marzo/i);

    await user.keyboard("{ArrowDown}");
    expect(document.activeElement?.textContent).toMatch(/abril/i);
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement?.textContent).toMatch(/marzo/i);
    await user.keyboard("{End}");
    expect(document.activeElement?.textContent).toMatch(/diciembre/i);
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement?.textContent).toMatch(/diciembre/i);
    await user.keyboard("{Home}");
    expect(document.activeElement?.textContent).toMatch(/enero/i);

    expect(onSelect).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledWith(1);
  });
});
