import { useId } from "react";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  CELL_BACKGROUND,
  PALETTES,
  meetsNonTextContrast,
  type PaletteId,
} from "@/domain/contrast";
import { es } from "@/i18n/es";
import {
  COLOR_KEYS,
  isCustomPalette,
  resolveColors,
  type ColorKey,
} from "@/state/calendar-colors";
import type { OwnerPrefs } from "@/state/preferences";

import { FieldGroup } from "./field-group";

interface PalettePickerProps {
  prefs: Pick<OwnerPrefs, "palette" | "colors">;
  onChange: (patch: Pick<OwnerPrefs, "palette" | "colors">) => void;
}

const CUSTOM = "custom";
/** Colors drawn over the white cell background that must stay visible (3:1). */
const CONTRAST_CHECKED: readonly ColorKey[] = ["primary", "accent"];

function Swatches({ colors }: { colors: readonly string[] }) {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 overflow-hidden rounded-sm border border-border"
    >
      {colors.map((color) => (
        <span
          key={color}
          className="size-5"
          style={{ backgroundColor: color }}
        />
      ))}
    </span>
  );
}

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
          <RadioGroup
            aria-labelledby={legendId}
            value={selectValue}
            onValueChange={handleSelect}
            className="grid grid-cols-2 gap-2"
          >
            {PALETTES.map((palette) => (
              <div key={palette.id} className="flex items-center gap-2">
                <RadioGroupItem
                  id={`${prefix}-${palette.id}`}
                  value={palette.id}
                />
                <Label htmlFor={`${prefix}-${palette.id}`} className="gap-2">
                  <Swatches
                    colors={[
                      palette.primary,
                      palette.secondary,
                      palette.accent,
                    ]}
                  />
                  {es.customize.paletteOptions[palette.id]}
                </Label>
              </div>
            ))}
            <div className="col-span-2 flex items-center gap-2">
              <RadioGroupItem id={`${prefix}-${CUSTOM}`} value={CUSTOM} />
              <Label htmlFor={`${prefix}-${CUSTOM}`} className="gap-2">
                <Swatches
                  colors={[current.primary, current.secondary, current.accent]}
                />
                {es.customize.paletteOptions.custom}
              </Label>
            </div>
          </RadioGroup>

          {custom ? (
            <div className="mt-1 flex flex-col gap-3 rounded-md border border-border p-3">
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
                        className="h-9 w-14 cursor-pointer rounded-md border border-input bg-card p-0.5 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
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
