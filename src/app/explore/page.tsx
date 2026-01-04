"use client";

import { useState, useEffect } from "react";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { VehicleGrid } from "@/components/vehicle-grid";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { Search, SlidersHorizontal, X, ChevronDown } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Vehicle } from "@/components/vehicle-card";

export default function ExplorePage() {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [filterOpen, setFilterOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMake, setSelectedMake] = useState<string[]>([]);
  const [selectedCondition, setSelectedCondition] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 200000]);
  const [yearRange, setYearRange] = useState<[number, number]>([2015, 2024]);
  const [sortBy, setSortBy] = useState("newest");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setMounted(true);
    loadVehicles();
  }, []);

  const loadVehicles = async () => {
    try {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('status', 'published')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Get all images for each vehicle
      const vehiclesWithImages = await Promise.all(
        (data || []).map(async (listing) => {
          const { data: files } = await supabase.storage
            .from('vehicle-images')
            .list(`listings/${listing.id}/`, {
              limit: 100,
              offset: 0,
            });

          let images: string[] = [];
          if (files && files.length > 0) {
            images = files.map(file => {
              const { data: urlData } = supabase.storage
                .from('vehicle-images')
                .getPublicUrl(`listings/${listing.id}/${file.name}`);
              return urlData.publicUrl;
            });
          }

          return {
            id: listing.id,
            make: listing.make || 'Unknown',
            model: listing.model || '',
            year: listing.year || new Date().getFullYear(),
            price: listing.price || 0,
            mileage: listing.mileage || 0,
            transmission: listing.transmission || 'Unknown',
            drivetrain: listing.drivetrain || 'Unknown',
            fuelType: listing.fuel_type || 'gas',
            condition: listing.condition || 'used',
            sellerType: listing.seller_type || 'consumer',
            trim: listing.trim || '',
            image: images[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&q=80',
            images: images.length > 0 ? images : ['https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&q=80'],
            saved: false
          };
        })
      );

      setVehicles(vehiclesWithImages);
    } catch (error) {
      console.error('Error loading vehicles:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) {
    return null;
  }

  const makes = ["Tesla", "BMW", "Mercedes-Benz", "Audi", "Porsche", "Lexus", "Range Rover"];

  const toggleMake = (make: string) => {
    setSelectedMake(prev => 
      prev.includes(make) ? prev.filter(m => m !== make) : [...prev, make]
    );
  };

  const toggleCondition = (condition: string) => {
    setSelectedCondition(prev => 
      prev.includes(condition) ? prev.filter(c => c !== condition) : [...prev, condition]
    );
  };

  const clearFilters = () => {
    setSelectedMake([]);
    setSelectedCondition([]);
    setPriceRange([0, 200000]);
    setYearRange([2015, 2024]);
    setSearchQuery("");
  };

  // Filter vehicles
  const filteredVehicles = vehicles.filter(vehicle => {
    // Search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch = 
        vehicle.make.toLowerCase().includes(query) ||
        vehicle.model.toLowerCase().includes(query) ||
        `${vehicle.year}`.includes(query);
      if (!matchesSearch) return false;
    }

    // Make filter
    if (selectedMake.length > 0 && !selectedMake.includes(vehicle.make)) {
      return false;
    }

    // Condition filter
    if (selectedCondition.length > 0 && !selectedCondition.includes(vehicle.condition || 'used')) {
      return false;
    }

    // Price range
    if (vehicle.price < priceRange[0] || vehicle.price > priceRange[1]) {
      return false;
    }

    // Year range
    if (vehicle.year < yearRange[0] || vehicle.year > yearRange[1]) {
      return false;
    }

    return true;
  });

  return (
    <div className="min-h-screen">
      <Navigation />
      
      {/* Main Content */}
      <main className="max-w-[1600px] mx-auto px-12 py-8 mt-20">
        {/* Header with Search */}
        <div className="mb-12 fade-in overflow-visible">
          <div className="flex items-start justify-between mb-8">
            <div>
              <h1 className="text-6xl md:text-7xl font-bold mb-4 gradient-text tracking-tight leading-[1.15] pb-2" style={{ textShadow: '0 0 40px rgba(99, 102, 241, 0.5), 0 0 80px rgba(139, 92, 246, 0.3)' }}>
                Explore Vehicles
              </h1>
              <p className="text-lg text-muted-foreground">
                Discover your perfect ride from our premium collection
              </p>
            </div>
            
            {/* Filter Toggle */}
            <button
              onClick={() => setFilterOpen(!filterOpen)}
              className={cn(
                "px-6 py-3 rounded-xl border transition-all duration-200 flex items-center gap-2",
                theme === "dark" 
                  ? "border-border/50 hover:bg-secondary/50" 
                  : "border-border hover:bg-secondary/30"
              )}
            >
              <SlidersHorizontal className="w-5 h-5" />
              {filterOpen ? "Hide Filters" : "Show Filters"}
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative max-w-2xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by make, model, or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={cn(
                "w-full pl-12 pr-4 py-4 rounded-xl border outline-none transition-all duration-200",
                theme === "dark"
                  ? "bg-secondary/50 border-border/50 focus:ring-2 focus:ring-primary/50"
                  : "bg-white/60 backdrop-blur-lg border-border/30 focus:ring-2 focus:ring-primary/30"
              )}
            />
          </div>
        </div>

        <div className="flex gap-8">
          {/* Filter Sidebar */}
          {filterOpen && (
            <aside 
              className={cn(
                "w-80 rounded-2xl p-6 h-fit sticky top-24 fade-in",
                theme === "dark" 
                  ? "bg-card border border-border/50" 
                  : "bg-white/60 backdrop-blur-2xl border border-white/20 shadow-xl"
              )}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold">Filters</h3>
                {(selectedMake.length > 0 || selectedCondition.length > 0 || searchQuery) && (
                  <button
                    onClick={clearFilters}
                    className="text-sm text-primary hover:underline"
                  >
                    Clear All
                  </button>
                )}
              </div>

              <div className="space-y-8">
                {/* Make Filter */}
                <div>
                  <h4 className="text-sm font-semibold uppercase tracking-wide mb-3">Make</h4>
                  <div className="space-y-2">
                    {makes.map((make) => (
                      <label
                        key={make}
                        className="flex items-center gap-3 cursor-pointer group"
                      >
                        <input
                          type="checkbox"
                          checked={selectedMake.includes(make)}
                          onChange={() => toggleMake(make)}
                          className="w-4 h-4 rounded border-border/50 text-primary focus:ring-primary/50"
                        />
                        <span className="text-sm group-hover:text-primary transition-colors">
                          {make}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Price Range */}
                <div>
                  <h4 className="text-sm font-semibold uppercase tracking-wide mb-3">Price Range</h4>
                  <div className="space-y-3">
                    <input
                      type="range"
                      min="0"
                      max="200000"
                      step="5000"
                      value={priceRange[1]}
                      onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                      className="w-full accent-primary"
                    />
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>${priceRange[0].toLocaleString()}</span>
                      <span>${priceRange[1].toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* Year Range */}
                <div>
                  <h4 className="text-sm font-semibold uppercase tracking-wide mb-3">Year</h4>
                  <div className="space-y-3">
                    <input
                      type="range"
                      min="2015"
                      max="2024"
                      value={yearRange[1]}
                      onChange={(e) => setYearRange([yearRange[0], parseInt(e.target.value)])}
                      className="w-full accent-primary"
                    />
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>{yearRange[0]}</span>
                      <span>{yearRange[1]}</span>
                    </div>
                  </div>
                </div>

                {/* Kilometers */}
                <div>
                  <h4 className="text-sm font-semibold uppercase tracking-wide mb-3">Kilometers</h4>
                  <div className="space-y-2">
                    {["Under 40k", "40k - 80k", "80k - 120k", "120k+"].map((range) => (
                      <label key={range} className="flex items-center gap-3 cursor-pointer group">
                        <input
                          type="radio"
                          name="mileage"
                          className="w-4 h-4 text-primary focus:ring-primary/50"
                        />
                        <span className="text-sm group-hover:text-primary transition-colors">
                          {range} km
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Condition */}
                <div>
                  <h4 className="text-sm font-semibold uppercase tracking-wide mb-3">Condition</h4>
                  <div className="space-y-2">
                    {["new", "cpo", "used"].map((condition) => (
                      <label key={condition} className="flex items-center gap-3 cursor-pointer group">
                        <input
                          type="checkbox"
                          checked={selectedCondition.includes(condition)}
                          onChange={() => toggleCondition(condition)}
                          className="w-4 h-4 rounded border-border/50 text-primary focus:ring-primary/50"
                        />
                        <span className="text-sm group-hover:text-primary transition-colors">
                          {condition === 'new' ? 'New' : condition === 'cpo' ? 'Certified Pre-Owned' : 'Used'}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </aside>
          )}

          {/* Vehicle Grid */}
          <div className="flex-1">
            {/* Sort & Results Count */}
            <div className="flex items-center justify-between mb-8">
              <p className="text-sm text-muted-foreground">
                Showing <span className="font-semibold text-foreground">{filteredVehicles.length}</span> vehicles
              </p>
              
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className={cn(
                    "pl-4 pr-10 py-2 rounded-lg border outline-none appearance-none cursor-pointer transition-all duration-200",
                    theme === "dark"
                      ? "bg-secondary/50 border-border/50"
                      : "bg-white/60 backdrop-blur-lg border-border/30"
                  )}
                >
                  <option value="newest">Newest First</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="mileage">Lowest Kilometers</option>
                  <option value="year">Year: Newest</option>
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" />
              </div>
            </div>

            {/* Grid */}
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
              </div>
            ) : (
              <div className="scale-in">
                <VehicleGrid vehicles={filteredVehicles} />
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
