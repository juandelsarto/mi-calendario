import { RadioGroup as RadioGroupPrimitive } from "radix-ui";

import { FieldGroup } from "./field-group";

interface ChoiceGroupProps<T extends string> {
  legend: string;
  hint?: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

/**
 * Segmented control for a short set of text options. Semantically a radio
 * group (role=radiogroup/radio, arrow keys move and select), drawn as a
 * button group: oat track, the selected option solid primary.
 */
export function ChoiceGroup<T extends string>({
  legend,
  hint,
  value,
  options,
  onChange,
}: ChoiceGroupProps<T>) {
  return (
    <FieldGroup legend={legend} hint={hint}>
      {(legendId) => (
        <RadioGroupPrimitive.Root
          aria-labelledby={legendId}
          value={value}
          onValueChange={(next) => onChange(next as T)}
          orientation="horizontal"
          className="flex gap-1 rounded-xl border border-border bg-track p-1"
        >
          {options.map((option) => (
            <RadioGroupPrimitive.Item
              key={option.value}
              value={option.value}
              className="h-9 min-w-0 flex-1 cursor-pointer truncate rounded-[9px] px-3 text-sm font-semibold text-label transition-[background-color,color,box-shadow] duration-150 ease-out outline-none hover:bg-card/70 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=checked]:shadow-primary"
            >
              {option.label}
            </RadioGroupPrimitive.Item>
          ))}
        </RadioGroupPrimitive.Root>
      )}
    </FieldGroup>
  );
}
