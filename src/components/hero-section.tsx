"use client";

import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import { useTheme } from "next-themes";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getSearchIntent } from "@/lib/parse-search-intent";

export function HeroSection() {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSearch = () => {
    if (!searchQuery.trim()) {
      router.push("/explore");
      return;
    }

    // Parse search intent and encode it in URL params
    const intent = getSearchIntent(searchQuery);
    const params = new URLSearchParams();
    
    if (intent.year) params.set("year", intent.year.toString());
    if (intent.drivetrain) params.set("drivetrain", intent.drivetrain.join(","));
    if (intent.transmission) params.set("transmission", intent.transmission.join(","));
    if (intent.fuelType) params.set("fuelType", intent.fuelType.join(","));
    if (intent.bodyType) params.set("bodyType", intent.bodyType);
    if (intent.maxPrice) params.set("maxPrice", intent.maxPrice.toString());
    if (intent.maxMileage) params.set("maxMileage", intent.maxMileage.toString());
    if (intent.freeText) params.set("q", intent.freeText);
    
    router.push(`/explore?${params.toString()}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Gradient Background with Mesh */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 via-orange-600/5 to-yellow-500/5 dark:from-red-500/8 dark:via-orange-600/8 dark:to-yellow-500/8" />
        
        {/* Animated Gradient Orbs */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-red-500/10 dark:bg-red-500/30 rounded-full blur-[120px] animate-pulse" 
             style={{ animationDuration: '8s' }} />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-yellow-500/10 dark:bg-yellow-500/30 rounded-full blur-[120px] animate-pulse" 
             style={{ animationDuration: '10s', animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-orange-600/5 dark:bg-orange-600/15 rounded-full blur-[100px] animate-pulse" 
             style={{ animationDuration: '12s', animationDelay: '4s' }} />
      </div>

      {/* Noise Texture for Dark Mode */}
      {theme === "dark" && <div className="absolute inset-0 -z-10 noise-texture" />}

      {/* Content */}
      <div className={`max-w-7xl mx-auto px-8 text-center ${mounted ? 'fade-in' : ''}`}>
        <h1 className="text-5xl md:text-6xl lg:text-7xl font-light tracking-tight leading-[1.1] bg-gradient-to-r from-pink-500 to-red-600 bg-clip-text text-transparent dark:drop-shadow-[0_0_12px_rgba(239,68,68,0.35)] mb-6">
          Drive Your Dreams
        </h1>
        <p className="text-xl md:text-2xl text-black dark:text-stone-50 mb-12 max-w-3xl mx-auto">
          Discover premium vehicles curated for discerning buyers. A cinematic
          marketplace experience like no other.
        </p>

        {/* Search Bar */}
        <div className={`max-w-2xl mx-auto ${mounted ? 'scale-in' : ''}`}>
          <div 
              className={`flex items-center gap-4 p-3 rounded-2xl transition-all duration-300 ${
            theme === "dark" ? "glass-dark hover:bg-secondary/90 hover:shadow-[0_2px_16px_rgba(255,255,255,0.12)]" : "glass-light hover:bg-white/70 hover:shadow-xl"
          }`}
            >
            <div className="flex-1 flex items-center gap-3 px-4">
              <Search className="w-5 h-5 text-muted-foreground transition-colors duration-200" />
              <input
                type="text"
                placeholder="Try 'awd suv under 50k' or '2023 Silverado'..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                className="flex-1 bg-transparent border-none outline-none text-stone-50 placeholder:text-stone-300 transition-all duration-200 focus:scale-105"
              />
            </div>
            <button
              onClick={handleSearch}
              className="relative px-6 py-3 text-xs font-medium rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:scale-105 active:scale-95 transition-all duration-200"
            >
              <span className="relative z-10">Search</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
