import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { useId } from "react";

import { Label } from "@/components/ui/label";
import {
  CELL_BACKGROUND,
  PALETTES,
  meetsNonTextContrast,
  type PaletteId,
} from "@/domain/contrast";
import { es } from "@/i18n/es";
import { cn } from "@/lib/utils";
import {
  COLOR_KEYS,
  isCustomPalette,
  resolveColors,
  type CalendarColors,
  type ColorKey,
} from "@/state/calendar-colors";
import type { OwnerPrefs } from "@/state/preferences";

import { FieldGroup } from "./field-group";
import { SelectedCheck } from "./selected-check";

interface PalettePickerProps {
  prefs: Pick<OwnerPrefs, "palette" | "colors">;
  onChange: (patch: Pick<OwnerPrefs, "palette" | "colors">) => void;
}

const CUSTOM = "custom";
/** Colors drawn over the white cell background that must stay visible (3:1). */
const CONTRAST_CHECKED: readonly ColorKey[] = ["primary", "accent"];

/**
 * Share of the printed month each color covers, roughly: the primary carries
 * the title and the range bars, the fill (secondary) the header row and the
 * weekends, the accent only the holidays.
 */
export const PALETTE_BAR_SEGMENTS: readonly { key: ColorKey; share: number }[] =
  [
    { key: "primary", share: 30 },
    { key: "secondary", share: 55 },
    { key: "accent", share: 15 },
  ];

/** One proportional bar per palette instead of equal squares. */
export function PaletteBar({ colors }: { colors: CalendarColors }) {
  return (
    <span
      aria-hidden="true"
      data-testid="palette-bar"
      className="flex h-6 overflow-hidden rounded-md ring-1 ring-foreground/10 ring-inset"
    >
      {PALETTE_BAR_SEGMENTS.map(({ key, share }) => (
        <span
          key={key}
          data-color={key}
          className="h-full"
          style={{
            flexGrow: share,
            flexBasis: 0,
            backgroundColor: colors[key],
          }}
        />
      ))}
    </span>
  );
}

const OPTION_CLASSES =
  "group/option relative flex min-w-0 cursor-pointer flex-col gap-2 rounded-xl border-[1.5px] border-border bg-card p-2 text-left text-xs font-semibold text-label shadow-control transition-[border-color,box-shadow] duration-150 ease-out outline-none hover:border-input focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=checked]:border-foreground data-[state=checked]:text-foreground data-[state=checked]:ring-1 data-[state=checked]:ring-foreground";

export function PalettePicker({ prefs, onChange }: PalettePickerProps) {
  const prefix = useId();
  const custom = isCustomPalette(prefs);
  const current = resolveColors(prefs);

  const selectValue = custom ? CUSTOM : prefs.palette;

  const handleSelect = (value: string) => {
    if (value === CUSTOM) {
      onChange({ palette: prefs.palette, colors: { ...current } });
      return;
    }
    onChange({ palette: value as PaletteId, colors: {} });
  };

  const setColor = (key: ColorKey, value: string) => {
    onChange({ palette: prefs.palette, colors: { ...current, [key]: value } });
  };

  return (
    <FieldGroup legend={es.customize.palette}>
      {(legendId) => (
        <>
          <RadioGroupPrimitive.Root
            aria-labelledby={legendId}
            value={selectValue}
            onValueChange={handleSelect}
            className="grid grid-cols-2 gap-2.5"
          >
            {PALETTES.map((palette) => (
              <RadioGroupPrimitive.Item
                key={palette.id}
                value={palette.id}
                className={OPTION_CLASSES}
              >
                <PaletteBar colors={palette} />
                <span className="truncate">
                  {es.customize.paletteOptions[palette.id]}
                </span>
                {selectValue === palette.id ? <SelectedCheck /> : null}
              </RadioGroupPrimitive.Item>
            ))}
            <RadioGroupPrimitive.Item
              value={CUSTOM}
              className={cn(OPTION_CLASSES, "col-span-2")}
            >
              <PaletteBar colors={current} />
              <span className="truncate">
                {es.customize.paletteOptions.custom}
              </span>
              {custom ? <SelectedCheck /> : null}
            </RadioGroupPrimitive.Item>
          </RadioGroupPrimitive.Root>

          {custom ? (
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3">
              {COLOR_KEYS.map((key) => {
                const low =
                  CONTRAST_CHECKED.includes(key) &&
                  !meetsNonTextContrast(current[key], CELL_BACKGROUND);
                return (
                  <div key={key} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-3">
                      <Label htmlFor={`${prefix}-color-${key}`}>
                        {es.customize.customColors[key]}
                      </Label>
                      <input
                        id={`${prefix}-color-${key}`}
                        type="color"
                        value={current[key]}
                        onChange={(event) => setColor(key, event.target.value)}
                        aria-describedby={
                          low ? `${prefix}-warning-${key}` : undefined
                        }
                        className="h-9 w-14 cursor-pointer rounded-lg border-[1.5px] border-input bg-card p-0.5 shadow-control outline-none hover:border-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                      />
                    </div>
                    {low ? (
                      <p
                        id={`${prefix}-warning-${key}`}
                        className="text-xs text-destructive"
                      >
                        {es.customize.lowContrast}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : null}
        </>
      )}
    </FieldGroup>
  );
}
