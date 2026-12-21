import { useId, type ReactNode } from "react";

interface FieldGroupProps {
  legend: string;
  hint?: string;
  /** Receives the legend id so a RadioGroup can reference it. */
  children: (legendId: string) => ReactNode;
}

/** A fieldset with a visible legend, the accessible name of the controls inside. */
export function FieldGroup({ legend, hint, children }: FieldGroupProps) {
  const legendId = useId();
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend id={legendId} className="mb-1 text-sm font-semibold">
        {legend}
      </legend>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {children(legendId)}
    </fieldset>
  );
}
