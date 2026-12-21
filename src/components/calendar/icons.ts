import {
  ArrowRightLeft,
  Cake,
  CalendarDays,
  Flag,
  Heart,
  Milestone,
  Star,
  type LucideIcon,
} from "lucide-react";

import type { DateType } from "@/data/contract";
import type { HolidayType } from "@/domain/holidays";

export const HOLIDAY_ICONS: Record<HolidayType, LucideIcon> = {
  fixed: Flag,
  movable: ArrowRightLeft,
  bridge: Milestone,
  other: CalendarDays,
};

export const DATE_ICONS: Record<DateType, LucideIcon> = {
  birthday: Cake,
  anniversary: Heart,
  special: Star,
};
