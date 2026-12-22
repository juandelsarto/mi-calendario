import { useId, type ReactNode } from "react";

interface FieldGroupProps {
  legend: string;
  hint?: string;
  /** Receives the legend id so a radio group can reference it. */
  children: (legendId: string) => ReactNode;
}

/** A fieldset with a visible legend, the accessible name of the controls inside. */
export function FieldGroup({ legend, hint, children }: FieldGroupProps) {
  const legendId = useId();
  return (
    <fieldset className="flex min-w-0 flex-col gap-2.5 py-4 first:pt-1">
      <legend
        id={legendId}
        className="float-left mb-0.5 w-full text-xs font-semibold tracking-wide text-muted-foreground uppercase"
      >
        {legend}
      </legend>
      {hint ? (
        <p className="-mt-1.5 text-xs text-pretty text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {children(legendId)}
    </fieldset>
  );
}
