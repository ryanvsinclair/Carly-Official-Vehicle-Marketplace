"use client";

import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import { useTheme } from "next-themes";

export function HeroSection() {
  const { theme } = useTheme();

  return (
    <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
      {/* Gradient Background with Mesh */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/20 via-violet-600/20 to-purple-500/20 dark:from-indigo-600/30 dark:via-violet-600/30 dark:to-purple-500/30" />
        
        {/* Animated Gradient Orbs */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-indigo-600/30 rounded-full blur-[120px] animate-pulse" 
             style={{ animationDuration: '8s' }} />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-purple-500/30 rounded-full blur-[120px] animate-pulse" 
             style={{ animationDuration: '10s', animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-violet-600/20 rounded-full blur-[100px] animate-pulse" 
             style={{ animationDuration: '12s', animationDelay: '4s' }} />
      </div>

      {/* Noise Texture for Dark Mode */}
      {theme === "dark" && <div className="absolute inset-0 -z-10 noise-texture" />}

      {/* Content */}
      <div className="max-w-7xl mx-auto px-8 text-center">
        <h1 className="text-7xl md:text-8xl font-bold mb-6 gradient-text tracking-tight">
          Drive Your Dreams
        </h1>
        <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-3xl mx-auto">
          Discover premium vehicles curated for discerning buyers. A cinematic
          marketplace experience like no other.
        </p>

        {/* Search Bar */}
        <div className="max-w-2xl mx-auto">
          <div className={`flex items-center gap-4 p-3 rounded-2xl ${
            theme === "dark" ? "glass-dark" : "glass-light"
          }`}>
            <div className="flex-1 flex items-center gap-3 px-4">
              <Search className="w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search make, model, or year..."
                className="flex-1 bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground"
              />
            </div>
            <Button size="lg" className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 hover:opacity-90 transition-opacity">
              Search
            </Button>
          </div>
        </div>

        {/* Quick Filters */}
        <div className="mt-8 flex items-center justify-center gap-4 flex-wrap">
          {["Luxury", "Sports", "SUV", "Electric", "Classic"].map((filter) => (
            <button
              key={filter}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${
                theme === "dark"
                  ? "bg-secondary/50 hover:bg-secondary border border-border/50"
                  : "bg-white/50 hover:bg-white/80 border border-border/30"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
