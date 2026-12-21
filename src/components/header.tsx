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
    <header className="shrink-0 border-b border-border bg-card px-3 py-3 md:px-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="text-xl font-bold text-primary md:text-2xl">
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

      <div className="mt-2 flex flex-wrap items-end gap-2 sm:mt-3 sm:gap-3">
        <div className="flex flex-col gap-1">
          <Label htmlFor={ownerId} className="text-xs">
            {es.header.ownerLabel}
          </Label>
          <Select value={activeOwner} onValueChange={onOwnerChange}>
            <SelectTrigger id={ownerId} className="w-32 sm:w-44">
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
          <Label htmlFor={yearId} className="text-xs">
            {es.header.yearLabel}
          </Label>
          <Select
            value={String(year)}
            onValueChange={(value) => onYearChange(Number(value))}
          >
            <SelectTrigger id={yearId} className="w-24">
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
        <div className="ml-auto flex flex-wrap gap-2">
          {customize}
          {isEmbedded ? (
            <Button asChild variant="outline">
              <a href={printHref} target="_blank" rel="noopener noreferrer">
                <Printer aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">
                  {es.header.printNewTab}
                </span>
                <ExternalLink aria-hidden="true" />
              </a>
            </Button>
          ) : (
            <Button type="button" variant="outline" onClick={onPrint}>
              <Printer aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{es.header.print}</span>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
