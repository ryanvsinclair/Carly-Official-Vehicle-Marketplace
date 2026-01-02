"use client";

import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { VehicleGrid } from "@/components/vehicle-grid";

export default function ExplorePage() {
  return (
    <div className="min-h-screen">
      <Navigation />
      
      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-8 py-20 mt-24 fade-in">
        {/* Section Header */}
        <div className="mb-12">
          <h2 className="text-5xl font-bold mb-4 gradient-text">
            Featured Collection
          </h2>
          <p className="text-lg text-muted-foreground">
            Premium vehicles available
          </p>
        </div>

        {/* Grid Layout */}
        <div className="w-full scale-in">
          <VehicleGrid vehicles={[]} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
