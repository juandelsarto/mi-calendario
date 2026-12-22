import { Check } from "lucide-react";

/** Tomato check badge pinned to the corner of the selected card. Decorative: the radio state carries the meaning. */
export function SelectedCheck() {
  return (
    <span
      aria-hidden="true"
      className="absolute -top-2 -right-2 grid size-5 place-items-center rounded-full border-2 border-surface bg-primary text-primary-foreground shadow-control"
    >
      <Check className="size-3" strokeWidth={3.5} />
    </span>
  );
}
