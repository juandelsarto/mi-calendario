import { CalendarHeart, ExternalLink, Printer } from "lucide-react";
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

/** Below md the actions collapse to 44 px icon buttons (the text stays as the accessible name). */
const ACTION_CLASSES = "max-md:size-11 max-md:px-0";
/** Selects match the 44 px touch targets below md. */
const SELECT_CLASSES = "max-md:data-[size=default]:h-11";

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
    <header className="flex shrink-0 flex-col gap-2 border-b border-surround-border bg-surround-raised px-3 py-2.5 md:flex-row md:items-center md:gap-5 md:px-6 md:py-3.5">
      <div className="flex min-w-0 items-center gap-2.5 md:gap-3">
        <span
          aria-hidden="true"
          className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-primary text-primary-foreground shadow-primary md:size-10 md:rounded-xl"
        >
          <CalendarHeart className="size-[18px] md:size-[22px]" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h1 className="font-display text-xl leading-none text-surround-foreground md:text-[1.75rem]">
              {es.app.title}
            </h1>
            {/* Plain text, not a control: the tooltip only repeats what screen readers already hear. */}
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex min-h-6 cursor-default items-center rounded-full border border-badge-border bg-badge px-2.5 text-xs font-semibold text-badge-foreground">
                  {es.header.sampleBadge}
                  <span className="sr-only">: {es.header.sampleTooltip}</span>
                </span>
              </TooltipTrigger>
              <TooltipContent>{es.header.sampleTooltip}</TooltipContent>
            </Tooltip>
          </div>
          {isEmbedded ? null : (
            <p className="mt-1.5 hidden max-w-2xl text-[0.8125rem] text-pretty text-surround-muted sm:block">
              {es.app.tagline}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-end gap-2 md:ml-auto md:shrink-0 md:gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1 md:flex-none">
          <Label
            htmlFor={ownerId}
            className="sr-only text-xs font-semibold text-surround-muted md:not-sr-only"
          >
            {es.header.ownerLabel}
          </Label>
          <Select value={activeOwner} onValueChange={onOwnerChange}>
            <SelectTrigger
              id={ownerId}
              className={`w-full md:w-44 ${SELECT_CLASSES}`}
            >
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
          <Label
            htmlFor={yearId}
            className="sr-only text-xs font-semibold text-surround-muted md:not-sr-only"
          >
            {es.header.yearLabel}
          </Label>
          <Select
            value={String(year)}
            onValueChange={(value) => onYearChange(Number(value))}
          >
            <SelectTrigger
              id={yearId}
              className={`w-24 max-md:w-[5.5rem] ${SELECT_CLASSES}`}
            >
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
        <span
          aria-hidden="true"
          className="mb-1 hidden h-7 w-px self-end bg-surround-border md:block"
        />
        <div className="flex shrink-0 gap-2 md:gap-3">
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
