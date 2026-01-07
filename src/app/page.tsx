"use client";

import { Navigation } from "@/components/navigation";
import { HeroSection } from "@/components/hero-section";
import { Footer } from "@/components/footer";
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
    <div className="min-h-screen relative overflow-hidden">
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
      
      <div className="relative min-h-screen">
        <HeroSection />
        <Footer className="absolute bottom-0 left-0 right-0" />
      </div>
    </div>
  );
}
