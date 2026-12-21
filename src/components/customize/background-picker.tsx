import { useId } from "react";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { es } from "@/i18n/es";
import { BACKGROUND_IDS, type BackgroundId } from "@/state/backgrounds";

import { FieldGroup } from "./field-group";

interface BackgroundPickerProps {
  value: BackgroundId;
  onChange: (value: BackgroundId) => void;
}

export function BackgroundPicker({ value, onChange }: BackgroundPickerProps) {
  const prefix = useId();
  return (
    <FieldGroup
      legend={es.customize.background}
      hint={es.customize.backgroundHint}
    >
      {(legendId) => (
        <RadioGroup
          aria-labelledby={legendId}
          value={value}
          onValueChange={(next) => onChange(next as BackgroundId)}
          className="grid grid-cols-2 gap-2"
        >
          {BACKGROUND_IDS.map((id) => (
            <div key={id} className="flex items-center gap-2">
              <RadioGroupItem id={`${prefix}-${id}`} value={id} />
              <Label htmlFor={`${prefix}-${id}`} className="gap-2">
                <span
                  aria-hidden="true"
                  className="size-8 shrink-0 rounded-sm border border-border bg-card bg-cover"
                  style={
                    id === "plain"
                      ? undefined
                      : { backgroundImage: `url(/backgrounds/${id}.svg)` }
                  }
                />
                {es.customize.backgroundOptions[id]}
              </Label>
            </div>
          ))}
        </RadioGroup>
      )}
    </FieldGroup>
  );
}
