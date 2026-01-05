import { LayoutGrid, List } from "lucide-react";
import { Button } from "@/components/ui/button";

type ViewMode = "grid" | "list";

interface ViewToggleProps {
  view: ViewMode;
  onViewChange: (view: ViewMode) => void;
}

export function ViewToggle({ view, onViewChange }: ViewToggleProps) {
  return (
    <div 
      className="relative flex gap-1 p-1 rounded-xl bg-white/5 dark:bg-white/5"
    >
      {/* Glass indicator */}
      <div
        className="absolute top-1 bottom-1 w-8 rounded-lg transition-transform duration-200 bg-white/20 dark:bg-white/12 backdrop-blur-[8px] border border-white/30 dark:border-white/18"
        style={{
          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 6px 16px rgba(0, 0, 0, 0.4)',
          transform: view === "grid" ? 'translateX(4px)' : 'translateX(36px)',
          transitionTimingFunction: 'cubic-bezier(.2,.8,.2,1)',
          left: 0
        }}
      />

      <button
        onClick={() => onViewChange("grid")}
        aria-pressed={view === "grid"}
        aria-label="Grid view"
        className="relative z-10 w-8 h-8 grid place-items-center bg-transparent border-0 cursor-pointer transition-colors text-zinc-700 dark:text-white/60 aria-pressed:text-zinc-900 dark:aria-pressed:text-white"
      >
        <LayoutGrid className="h-4 w-4" />
      </button>

      <button
        onClick={() => onViewChange("list")}
        aria-pressed={view === "list"}
        aria-label="List view"
        className="relative z-10 w-8 h-8 grid place-items-center bg-transparent border-0 cursor-pointer transition-colors text-zinc-700 dark:text-white/60 aria-pressed:text-zinc-900 dark:aria-pressed:text-white"
      >
        <List className="h-4 w-4" />
      </button>
    </div>
  );
}
