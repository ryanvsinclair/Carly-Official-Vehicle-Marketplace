"use client";

import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { HeroSection } from "@/components/hero-section";

export default function Page() {
  return (
    <div className="min-h-screen">
      <Navigation />
      
      <HeroSection />

      {/* Meet Carly Section */}
      <section className="max-w-7xl mx-auto px-8 py-20">
        <div className="text-left mb-12">
          <h2 className="text-5xl font-bold mb-4 gradient-text">
            Meet Carly
          </h2>
          <p className="text-lg text-muted-foreground">
            Your AI-powered vehicle concierge
          </p>
        </div>
        
        {/* Placeholder for Meet Carly content */}
        <div className="p-12 rounded-2xl border border-border/50 bg-secondary/20">
          <p className="text-muted-foreground">
            Meet Carly content coming soon...
          </p>
        </div>
      </section>

      <Footer />
    </div>
  );
}
