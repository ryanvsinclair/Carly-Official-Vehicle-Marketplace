"use client";

import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { HeroSection } from "@/components/hero-section";
import { useState, useEffect } from "react";

export default function Page() {
  const [glowPosition, setGlowPosition] = useState({ x: 0, y: 0 });
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      
      // Find clickable elements (buttons, links, interactive elements)
      const clickable = target.closest('button, a, [role="button"], input, select, textarea');
      
      if (clickable) {
        const rect = clickable.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        setGlowPosition({ x: centerX, y: centerY });
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="min-h-screen relative">
      {/* Magnetic glowing circle */}
      <div
        className="fixed pointer-events-none transition-all duration-300 ease-out z-50"
        style={{
          left: `${glowPosition.x}px`,
          top: `${glowPosition.y}px`,
          transform: 'translate(-50%, -50%)',
          width: '150px',
          height: '150px',
          background: 'radial-gradient(circle, rgba(255, 255, 255, 0.3) 0%, rgba(255, 255, 255, 0.15) 30%, transparent 70%)',
          filter: 'blur(30px)',
          opacity: isVisible ? 0.6 : 0,
        }}
      />
      
      <Navigation />
      
      <HeroSection />

      {/* Meet Carly Section */}
      <section className="max-w-7xl mx-auto px-8 py-20 fade-up">
        <div className="text-left mb-12">
          <h2 className="text-5xl font-bold mb-4 gradient-text">
            Meet Carly
          </h2>
          <p className="text-lg text-muted-foreground">
            Your AI-powered vehicle concierge
          </p>
        </div>
        
        {/* Placeholder for Meet Carly content */}
        <div className="p-12 rounded-2xl border border-border/50 bg-secondary/20 transition-all duration-300 hover:bg-secondary/30 hover:border-border hover:shadow-lg scale-in">
          <p className="text-muted-foreground">
            Meet Carly content coming soon...
          </p>
        </div>
      </section>

      <Footer />
    </div>
  );
}
