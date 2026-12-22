// @vitest-environment jsdom
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { es } from "@/i18n/es";
import type { OwnerPrefs } from "@/state/preferences";

import { ChoiceGroup } from "./choice-group";
import { CustomizeSheet } from "./customize-sheet";
import {
  PALETTE_BAR_SEGMENTS,
  PaletteBar,
  PalettePicker,
} from "./palette-picker";

beforeAll(() => {
  // jsdom lacks the browser APIs Radix and useMediaQuery reach for.
  window.matchMedia ??= ((query: string) => ({
    matches: true,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(cleanup);

const PREFS: OwnerPrefs = {
  year: 2026,
  weekStart: "monday",
  language: "es",
  format: "a4",
  background: "confetti",
  palette: "ocean",
  colors: {},
  show: { holidays: true, birthdays: true, special: true },
};

describe("ChoiceGroup (segmented control)", () => {
  const options = [
    { value: "monday", label: "Lunes" },
    { value: "sunday", label: "Domingo" },
  ] as const;

  it("exposes a named radio group with the selected option checked", () => {
    render(
      <ChoiceGroup
        legend="Inicio de semana"
        value="monday"
        options={options}
        onChange={() => {}}
      />,
    );
    const group = screen.getByRole("radiogroup", { name: "Inicio de semana" });
    const monday = within(group).getByRole("radio", { name: "Lunes" });
    const sunday = within(group).getByRole("radio", { name: "Domingo" });
    expect(monday).toHaveProperty("ariaChecked", "true");
    expect(sunday).toHaveProperty("ariaChecked", "false");
  });

  it("selects with a click and with the arrow keys", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <ChoiceGroup
        legend="Inicio de semana"
        value="monday"
        options={options}
        onChange={onChange}
      />,
    );
    await user.click(screen.getByRole("radio", { name: "Domingo" }));
    expect(onChange).toHaveBeenLastCalledWith("sunday");

    onChange.mockClear();
    screen.getByRole("radio", { name: "Lunes" }).focus();
    // Radix moves the focus on the next tick and selects while the key is held.
    await user.keyboard("{ArrowRight>}");
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith("sunday"));
    expect(screen.getByRole("radio", { name: "Domingo" })).toBe(
      document.activeElement,
    );
    await user.keyboard("{/ArrowRight}");
  });
});

describe("PaletteBar", () => {
  it("draws one proportional segment per color, fill widest and accent narrowest", () => {
    const { container } = render(
      <PaletteBar
        colors={{ primary: "#111111", secondary: "#eeeeee", accent: "#cc3300" }}
      />,
    );
    const segments = container.querySelectorAll<HTMLElement>("[data-color]");
    expect(Array.from(segments, (segment) => segment.dataset.color)).toEqual([
      "primary",
      "secondary",
      "accent",
    ]);
    const share = (key: string) =>
      PALETTE_BAR_SEGMENTS.find((segment) => segment.key === key)?.share ?? 0;
    expect(share("secondary")).toBeGreaterThan(share("primary"));
    expect(share("primary")).toBeGreaterThan(share("accent"));
    expect(segments[1]?.style.flexGrow).toBe(String(share("secondary")));
  });

  it("renders even when two colors are equal (keys by role, not by value)", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <PaletteBar
        colors={{ primary: "#123456", secondary: "#123456", accent: "#123456" }}
      />,
    );
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});

describe("PalettePicker", () => {
  it("offers every palette plus a custom one as radios", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<PalettePicker prefs={PREFS} onChange={onChange} />);
    const group = screen.getByRole("radiogroup", {
      name: es.customize.palette,
    });
    expect(within(group).getAllByRole("radio")).toHaveLength(7);
    expect(
      within(group).getByRole("radio", {
        name: es.customize.paletteOptions.ocean,
      }),
    ).toHaveProperty("ariaChecked", "true");

    await user.click(
      within(group).getByRole("radio", {
        name: es.customize.paletteOptions.forest,
      }),
    );
    expect(onChange).toHaveBeenLastCalledWith({
      palette: "forest",
      colors: {},
    });
  });
});

describe("CustomizeSheet", () => {
  async function openSheet(onReset = vi.fn()) {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <CustomizeSheet
          prefs={PREFS}
          ownerKind="family"
          onChange={() => {}}
          onReset={onReset}
        />
      </TooltipProvider>,
    );
    await user.click(screen.getByRole("button", { name: es.customize.title }));
    const sheet = await screen.findByRole("dialog", {
      name: es.customize.title,
    });
    return { user, sheet, onReset };
  }

  it("lists the blocks in order: colors, background, format, week start, language, show", async () => {
    const { sheet } = await openSheet();
    const legends = Array.from(
      sheet.querySelectorAll("legend"),
      (legend) => legend.textContent,
    );
    expect(legends).toEqual([
      es.customize.palette,
      es.customize.background,
      es.customize.format,
      es.customize.weekStart,
      es.customize.language,
      es.customize.show,
    ]);
  });

  it("uses segmented radio groups for the binary choices", async () => {
    const { sheet } = await openSheet();
    for (const name of [
      es.customize.format,
      es.customize.weekStart,
      es.customize.language,
    ]) {
      const group = within(sheet).getByRole("radiogroup", { name });
      expect(within(group).getAllByRole("radio")).toHaveLength(2);
    }
  });

  it("keeps the reset action in the footer and asks before resetting", async () => {
    const { user, sheet, onReset } = await openSheet();
    const footer = sheet.querySelector('[data-slot="sheet-footer"]');
    expect(footer).not.toBeNull();
    const reset = within(footer as HTMLElement).getByRole("button", {
      name: es.customize.resetButton,
    });

    await user.click(reset);
    const confirm = await screen.findByRole("alertdialog", {
      name: es.customize.resetTitle,
    });
    expect(onReset).not.toHaveBeenCalled();
    await user.click(
      within(confirm).getByRole("button", { name: es.customize.resetConfirm }),
    );
    expect(onReset).toHaveBeenCalledOnce();
  });
});
