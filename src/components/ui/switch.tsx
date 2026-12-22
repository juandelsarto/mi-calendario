import * as React from "react";
import { cn } from "@/lib/utils";
import { Switch as SwitchPrimitive } from "radix-ui";

/**
 * Both states read as enabled: unchecked is a white track with the control
 * border and a solid knob (3:1 against the surface), checked is solid primary.
 */
function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer group/switch relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full border-[1.5px] p-0.5 shadow-control transition-[background-color,border-color] duration-150 ease-out outline-none after:absolute after:-inset-x-2 after:-inset-y-2.5 focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive data-disabled:cursor-not-allowed data-disabled:opacity-50 data-[state=checked]:border-primary-hover data-[state=checked]:bg-primary data-[state=unchecked]:border-input data-[state=unchecked]:bg-card data-[state=unchecked]:hover:border-foreground",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-4 rounded-full shadow-control transition-transform duration-150 ease-out data-[state=checked]:translate-x-4 data-[state=checked]:bg-primary-foreground data-[state=unchecked]:translate-x-0 data-[state=unchecked]:bg-input"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
