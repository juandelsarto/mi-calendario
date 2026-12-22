import { SlidersHorizontal } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { OwnerKind } from "@/data/contract";
import { useMediaQuery } from "@/hooks/use-media-query";
import { es } from "@/i18n/es";
import {
  FORMATS,
  LANGUAGES,
  WEEK_STARTS,
  type OwnerPrefs,
} from "@/state/preferences";

import { BackgroundPicker } from "./background-picker";
import { ChoiceGroup } from "./choice-group";
import { FieldGroup } from "./field-group";
import { PalettePicker } from "./palette-picker";
import { ResetDemo } from "./reset-demo";

interface CustomizeSheetProps {
  prefs: OwnerPrefs;
  ownerKind: OwnerKind;
  onChange: (patch: Partial<OwnerPrefs>) => void;
  onReset: () => void;
}

const SHOW_KEYS = ["holidays", "birthdays", "special"] as const;

export function CustomizeSheet({
  prefs,
  ownerKind,
  onChange,
  onReset,
}: CustomizeSheetProps) {
  const [open, setOpen] = useState(false);
  // Side panel from 640 px up, bottom sheet below.
  const isWide = useMediaQuery("(min-width: 640px)");
  const switchPrefix = useId();

  const showKeys = SHOW_KEYS.filter(
    (key) => !(key === "birthdays" && ownerKind === "work"),
  );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <SheetTrigger asChild>
            <Button type="button" className="max-md:size-11 max-md:px-0">
              <SlidersHorizontal aria-hidden="true" />
              <span className="sr-only md:not-sr-only">
                {es.customize.title}
              </span>
            </Button>
          </SheetTrigger>
        </TooltipTrigger>
        <TooltipContent className="md:hidden">
          {es.customize.title}
        </TooltipContent>
      </Tooltip>
      <SheetContent
        side={isWide ? "right" : "bottom"}
        className="gap-0 data-[side=bottom]:max-h-[88dvh] data-[side=right]:w-full data-[side=right]:sm:max-w-md"
      >
        <SheetHeader className="pr-16">
          <SheetTitle>{es.customize.title}</SheetTitle>
          <SheetDescription>{es.customize.description}</SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 divide-y divide-divider overflow-y-auto overscroll-contain px-5 sm:px-6">
          <PalettePicker prefs={prefs} onChange={onChange} />
          <BackgroundPicker
            value={prefs.background}
            onChange={(background) => onChange({ background })}
          />
          <ChoiceGroup
            legend={es.customize.format}
            value={prefs.format}
            options={FORMATS.map((value) => ({
              value,
              label: es.customize.formatOptions[value],
            }))}
            onChange={(format) => onChange({ format })}
          />
          <ChoiceGroup
            legend={es.customize.weekStart}
            value={prefs.weekStart}
            options={WEEK_STARTS.map((value) => ({
              value,
              label: es.customize.weekStartOptions[value],
            }))}
            onChange={(weekStart) => onChange({ weekStart })}
          />
          <ChoiceGroup
            legend={es.customize.language}
            value={prefs.language}
            options={LANGUAGES.map((value) => ({
              value,
              label: es.customize.languageOptions[value],
            }))}
            onChange={(language) => onChange({ language })}
          />
          <FieldGroup legend={es.customize.show}>
            {() => (
              <div className="flex flex-col gap-3.5">
                {showKeys.map((key) => (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3"
                  >
                    <Label htmlFor={`${switchPrefix}-${key}`}>
                      {es.customize.showOptions[key]}
                    </Label>
                    <Switch
                      id={`${switchPrefix}-${key}`}
                      checked={prefs.show[key]}
                      onCheckedChange={(checked) =>
                        onChange({ show: { ...prefs.show, [key]: checked } })
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </FieldGroup>
        </div>

        <SheetFooter className="mt-0 flex-row flex-wrap items-center gap-x-3 gap-y-1 border-t border-border bg-background px-5 py-3.5 sm:px-6">
          <ResetDemo
            onConfirm={() => {
              onReset();
              setOpen(false);
            }}
          />
          <p className="text-xs text-muted-foreground">
            {es.customize.resetHint}
          </p>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
