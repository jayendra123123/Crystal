"use client";

import { Calendar } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatMonthLabel, getRecentMonths } from "@/lib/utils/dates";

interface MonthSelectorProps {
  value: string;
  onChange: (month: string) => void;
  months?: string[];
  label?: string;
}

export function MonthSelector({
  value,
  onChange,
  months,
  label = "Review month",
}: MonthSelectorProps) {
  const options = months ?? getRecentMonths(12);

  return (
    <div className="flex items-center gap-2">
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          aria-label={label}
          className="w-[190px] bg-white font-medium text-slate-800"
        >
          <span className="flex items-center gap-2 truncate">
            <Calendar className="h-4 w-4 text-[#0f2744] shrink-0" />
            <SelectValue placeholder="Select month" />
          </span>
        </SelectTrigger>
        <SelectContent>
          {options.map((month) => (
            <SelectItem key={month} value={month}>
              {formatMonthLabel(month)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
