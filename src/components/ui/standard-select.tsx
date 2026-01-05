"use client";

import * as React from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";

interface StandardSelectProps {
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  options: Array<{ value: string; label: string }>;
  className?: string;
  triggerClassName?: string;
  contentClassName?: string;
}

export function StandardSelect({
  value,
  onValueChange,
  placeholder = "Select",
  options,
  className,
  triggerClassName,
  contentClassName,
}: StandardSelectProps) {
  const { theme } = useTheme();

  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger
        className={cn(
          "h-11",
          theme === "dark" 
            ? "bg-[#1A1A24] border-border/30" 
            : "bg-white border-gray-200",
          triggerClassName,
          className
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className={cn("max-h-[300px] overflow-y-auto", contentClassName)}>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
