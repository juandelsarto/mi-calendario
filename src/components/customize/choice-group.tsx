import { useId } from "react";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

import { FieldGroup } from "./field-group";

interface ChoiceGroupProps<T extends string> {
  legend: string;
  hint?: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** Radio group of plain text options, laid out in a row. */
export function ChoiceGroup<T extends string>({
  legend,
  hint,
  value,
  options,
  onChange,
}: ChoiceGroupProps<T>) {
  const prefix = useId();
  return (
    <FieldGroup legend={legend} hint={hint}>
      {(legendId) => (
        <RadioGroup
          aria-labelledby={legendId}
          value={value}
          onValueChange={(next) => onChange(next as T)}
          className="flex flex-wrap gap-x-5 gap-y-2"
        >
          {options.map((option) => (
            <div key={option.value} className="flex items-center gap-2">
              <RadioGroupItem
                id={`${prefix}-${option.value}`}
                value={option.value}
              />
              <Label htmlFor={`${prefix}-${option.value}`}>
                {option.label}
              </Label>
            </div>
          ))}
        </RadioGroup>
      )}
    </FieldGroup>
  );
}
