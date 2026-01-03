"use client";

import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import { useTheme } from "next-themes";
import { useState, useEffect, useRef } from "react";

export function HeroSection() {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [glowPosition, setGlowPosition] = useState({ x: 50, y: 50 });
  const [isHovering, setIsHovering] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!buttonRef.current) return;
    
    const rect = buttonRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    
    setGlowPosition({ x, y: 50 });
  };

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
      <div className={`max-w-7xl mx-auto px-8 text-center ${mounted ? 'fade-in' : ''}`}>
        <h1 className="text-7xl md:text-8xl font-bold mb-6 gradient-text tracking-tight">
          Drive Your Dreams
        </h1>
        <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-3xl mx-auto">
          Discover premium vehicles curated for discerning buyers. A cinematic
          marketplace experience like no other.
        </p>

        {/* Search Bar */}
        <div className={`max-w-2xl mx-auto ${mounted ? 'scale-in' : ''}`}>
          <div 
              className={`flex items-center gap-4 p-3 rounded-2xl transition-all duration-300 hover:shadow-xl ${
            theme === "dark" ? "glass-dark hover:bg-secondary/90" : "glass-light hover:bg-white/70"
          }`}
            >
            <div className="flex-1 flex items-center gap-3 px-4">
              <Search className="w-5 h-5 text-muted-foreground transition-colors duration-200" />
              <input
                type="text"
                placeholder="Search make, model, or year..."
                className="flex-1 bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground transition-all duration-200 focus:scale-105"
              />
            </div>
            <button
              ref={buttonRef}
              onMouseMove={handleMouseMove}
              onMouseEnter={() => setIsHovering(true)}
              onMouseLeave={() => setIsHovering(false)}
              className="relative px-6 py-3 text-xs font-medium rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 hover:scale-105 active:scale-95 transition-all duration-200"
            >
              <span className="relative z-10">Search</span>
              {/* Glowing circle that tracks cursor on x-axis only */}
              <div
                className="absolute pointer-events-none transition-all duration-200 ease-out"
                style={{
                  left: `${glowPosition.x}%`,
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '120px',
                  height: '120px',
                  background: 'radial-gradient(circle, rgba(79, 70, 229, 1) 0%, rgba(124, 58, 237, 0.9) 20%, rgba(168, 85, 247, 0.7) 40%, rgba(168, 85, 247, 0.5) 60%, transparent 80%)',
                  filter: 'blur(20px)',
                  opacity: isHovering ? 1 : 0.8,
                }}
              />
            </button>
          </div>
        </div>

        {/* Quick Filters */}
        <div className={`mt-8 flex items-center justify-center gap-4 flex-wrap ${mounted ? 'slide-down' : ''}`}>
          {["Luxury", "Sports", "SUV", "Electric", "Classic"].map((filter, index) => (
            <button
              key={filter}
              style={mounted ? { animationDelay: `${index * 50}ms` } : undefined}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-all duration-200 hover:scale-110 hover:-translate-y-1 active:scale-95 ${
                theme === "dark"
                  ? "bg-secondary/50 hover:bg-secondary border border-border/50 hover:border-primary/50"
                  : "bg-white/50 hover:bg-white/80 border border-border/30 hover:border-primary/30"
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
