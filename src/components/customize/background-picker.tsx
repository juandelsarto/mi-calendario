import { RadioGroup as RadioGroupPrimitive } from "radix-ui";

import { es } from "@/i18n/es";
import { BACKGROUND_IDS, type BackgroundId } from "@/state/backgrounds";

import { FieldGroup } from "./field-group";
import { SelectedCheck } from "./selected-check";

interface BackgroundPickerProps {
  value: BackgroundId;
  onChange: (value: BackgroundId) => void;
}

/** Background options as preview cards showing the real pattern. */
export function BackgroundPicker({ value, onChange }: BackgroundPickerProps) {
  return (
    <FieldGroup
      legend={es.customize.background}
      hint={es.customize.backgroundHint}
    >
      {(legendId) => (
        <RadioGroupPrimitive.Root
          aria-labelledby={legendId}
          value={value}
          onValueChange={(next) => onChange(next as BackgroundId)}
          className="grid grid-cols-4 gap-2.5"
        >
          {BACKGROUND_IDS.map((id) => (
            <RadioGroupPrimitive.Item
              key={id}
              value={id}
              className="group/option flex min-w-0 cursor-pointer flex-col items-stretch gap-1.5 rounded-lg text-center text-xs font-semibold text-label outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=checked]:text-foreground"
            >
              <span
                aria-hidden="true"
                className="relative h-16 rounded-lg border-[1.5px] border-border bg-card bg-size-[72px] transition-[border-color,box-shadow] duration-150 ease-out group-hover/option:border-input group-data-[state=checked]/option:border-foreground group-data-[state=checked]/option:ring-1 group-data-[state=checked]/option:ring-foreground"
                style={
                  id === "plain"
                    ? undefined
                    : { backgroundImage: `url(/backgrounds/${id}.svg)` }
                }
              >
                {id === value ? <SelectedCheck /> : null}
              </span>
              <span className="truncate">
                {es.customize.backgroundOptions[id]}
              </span>
            </RadioGroupPrimitive.Item>
          ))}
        </RadioGroupPrimitive.Root>
      )}
    </FieldGroup>
  );
}
