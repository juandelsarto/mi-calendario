import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { es } from "@/i18n/es";

/**
 * Shown when the page opens with `print=1`. Printing is never started
 * automatically and the button is never focused on load.
 */
export function PrintBanner({ onPrint }: { onPrint: () => void }) {
  return (
    <section
      aria-label={es.print.bannerText}
      className="flex shrink-0 flex-wrap items-center justify-center gap-3 border-b border-badge-border bg-badge px-3 py-3 text-badge-foreground md:px-6"
    >
      <p className="text-sm font-semibold">{es.print.bannerText}</p>
      <Button type="button" size="lg" onClick={onPrint}>
        <Printer aria-hidden="true" />
        {es.print.bannerButton}
      </Button>
    </section>
  );
}
