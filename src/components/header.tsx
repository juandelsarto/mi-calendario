import { ExternalLink, Printer } from "lucide-react";
import { useId, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Owner } from "@/data/contract";
import { useEmbed } from "@/embed/embed-context";
import { es } from "@/i18n/es";

interface HeaderProps {
  owners: readonly Owner[];
  activeOwner: string;
  onOwnerChange: (ownerId: string) => void;
  years: readonly number[];
  year: number;
  onYearChange: (year: number) => void;
  onPrint: () => void;
  /** Where "Imprimir en pestaña nueva" leads when the demo is embedded. */
  printHref: string;
  /** The "Personalizar" trigger plus its panel (see CustomizeSheet). */
  customize: ReactNode;
}

/** Below md the actions collapse to icon buttons (the text stays as the accessible name). */
const ACTION_CLASSES = "max-md:w-9 max-md:px-0";

export function Header({
  owners,
  activeOwner,
  onOwnerChange,
  years,
  year,
  onYearChange,
  onPrint,
  printHref,
  customize,
}: HeaderProps) {
  const { isEmbedded } = useEmbed();
  const ownerId = useId();
  const yearId = useId();

  return (
    <header className="shrink-0 border-b border-border bg-card px-3 py-2 md:px-5 md:py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="text-lg font-bold text-primary md:text-2xl">
          {es.app.title}
        </h1>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="inline-flex min-h-6 items-center rounded-full border border-border bg-muted px-2.5 text-xs font-medium text-muted-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {es.header.sampleBadge}
            </button>
          </TooltipTrigger>
          <TooltipContent>{es.header.sampleTooltip}</TooltipContent>
        </Tooltip>
      </div>
      {isEmbedded ? null : (
        <p className="mt-1 hidden max-w-3xl text-sm text-muted-foreground sm:block">
          {es.app.tagline}
        </p>
      )}

      <div className="mt-1.5 flex items-end gap-2 md:mt-3 md:flex-wrap md:gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1 md:flex-none">
          <Label htmlFor={ownerId} className="sr-only text-xs md:not-sr-only">
            {es.header.ownerLabel}
          </Label>
          <Select value={activeOwner} onValueChange={onOwnerChange}>
            <SelectTrigger id={ownerId} className="w-full md:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {owners.map((owner) => (
                <SelectItem key={owner.id} value={owner.id}>
                  {owner.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor={yearId} className="sr-only text-xs md:not-sr-only">
            {es.header.yearLabel}
          </Label>
          <Select
            value={String(year)}
            onValueChange={(value) => onYearChange(Number(value))}
          >
            <SelectTrigger id={yearId} className="w-24 max-md:w-[5.5rem]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((value) => (
                <SelectItem key={value} value={String(value)}>
                  {value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex shrink-0 gap-2 md:ml-auto md:flex-wrap">
          {customize}
          {isEmbedded ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button asChild variant="outline" className={ACTION_CLASSES}>
                  <a href={printHref} target="_blank" rel="noopener noreferrer">
                    <Printer aria-hidden="true" />
                    <span className="sr-only md:not-sr-only">
                      {es.header.printNewTab}
                    </span>
                    <ExternalLink aria-hidden="true" />
                  </a>
                </Button>
              </TooltipTrigger>
              <TooltipContent className="md:hidden">
                {es.header.printNewTab}
              </TooltipContent>
            </Tooltip>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className={ACTION_CLASSES}
                  onClick={onPrint}
                >
                  <Printer aria-hidden="true" />
                  <span className="sr-only md:not-sr-only">
                    {es.header.print}
                  </span>
                </Button>
              </TooltipTrigger>
              <TooltipContent className="md:hidden">
                {es.header.print}
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </header>
  );
}
