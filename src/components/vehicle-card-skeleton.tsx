"use client";

import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

export function VehicleCardSkeleton() {
  const { theme } = useTheme();

  return (
    <div
      className={cn(
        "rounded-2xl overflow-hidden animate-pulse",
        theme === "dark" ? "bg-card" : "bg-white"
      )}
    >
      {/* Image Skeleton */}
      <div className="aspect-[16/10] bg-secondary/50" />

      {/* Content Skeleton */}
      <div className="p-6 space-y-4">
        <div className="h-8 bg-secondary/50 rounded w-3/4" />
        <div className="h-6 bg-secondary/50 rounded w-1/2" />

        {/* Specs Grid Skeleton */}
        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/50">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 bg-secondary/50 rounded w-3/4" />
              <div className="h-4 bg-secondary/50 rounded w-1/2" />
            </div>
          ))}
        </div>

        {/* Button Skeleton */}
        <div className="h-12 bg-secondary/50 rounded-xl mt-6" />
      </div>
    </div>
  );
}
