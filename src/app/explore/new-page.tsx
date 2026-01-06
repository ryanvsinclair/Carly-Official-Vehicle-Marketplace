"use client";

import { useState, useEffect } from "react";
import { Navigation } from "@/components/navigation";
import { VehicleCard, type Vehicle } from "@/components/vehicle-card";
import { useTheme } from "next-themes";
import { Search, SlidersHorizontal, TrendingUp, DollarSign, ArrowUpDown } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getSearchIntent } from "@/lib/parse-search-intent";
import type { SearchIntent } from "@/lib/search-intent";
import { useSearchParams } from "next/navigation";
import { themes } from "@/lib/themes";

type SortOption = 'newest' | 'price-low' | 'price-high' | 'popular';

export default function ExploreNewPage() {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchIntent, setSearchIntent] = useState<SearchIntent>({});
  const [debounceTimer, setDebounceTimer] = useState<NodeJS.Timeout | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const searchParams = useSearchParams();

  const currentTheme = theme === 'dark' ? themes.dark : themes.light;

  useEffect(() => {
    const intent: SearchIntent = {};
    const queryText = searchParams.get("q");
    
    if (searchParams.get("year")) {
      intent.year = parseInt(searchParams.get("year")!);
    }
    if (queryText) {
      intent.freeText = queryText;
      setSearchQuery(queryText);
    }

    if (Object.keys(intent).length > 0) {
      setSearchIntent(intent);
    }

    setMounted(true);
  }, [searchParams]);

  useEffect(() => {
    if (mounted) {
      loadVehicles();
    }
  }, [searchIntent, mounted, sortBy]);

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    const timer = setTimeout(() => {
      const intent = getSearchIntent(query);
      setSearchIntent(intent);
    }, 500);

    setDebounceTimer(timer);
  };

  const loadVehicles = async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('listings')
        .select('*, dealers(name)')
        .eq('status', 'published');

      if (searchIntent.year) {
        query = query.eq('year', String(searchIntent.year));
      }

      if (searchIntent.make) {
        query = query.ilike('make', `%${searchIntent.make}%`);
      }

      if (searchIntent.model) {
        query = query.ilike('model', `%${searchIntent.model}%`);
      }

      if (searchIntent.freeText && !searchIntent.make && !searchIntent.model) {
        query = query.or(`make.ilike.%${searchIntent.freeText}%,model.ilike.%${searchIntent.freeText}%`);
      }

      switch (sortBy) {
        case 'newest':
          query = query.order('created_at', { ascending: false });
          break;
        case 'price-low':
          query = query.order('price', { ascending: true });
          break;
        case 'price-high':
          query = query.order('price', { ascending: false });
          break;
        case 'popular':
          query = query.order('created_at', { ascending: false });
          break;
      }

      const { data: listings, error } = await query;

      if (error) {
        console.error('Error loading vehicles:', error);
        setVehicles([]);
        setLoading(false);
        return;
      }

      const vehiclesWithImages = await Promise.all(
        (listings || []).map(async (listing: any) => {
          const { data: vehicleImages } = await supabase
            .from('vehicle_images')
            .select('path')
            .eq('listing_id', listing.id)
            .order('sort_order', { ascending: true });

          let images: string[] = [];
          if (vehicleImages && vehicleImages.length > 0) {
            images = vehicleImages.map(img => 
              supabase.storage.from('vehicle-images').getPublicUrl(img.path).data.publicUrl
            );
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
            dealerName: listing.dealers?.name || null,
            trim: listing.trim || '',
            city: listing.city || '',
            province: listing.province || '',
            latitude: listing.latitude || null,
            longitude: listing.longitude || null,
            image: images[0] || 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&q=80',
            images: images,
          };
        })
      );

      setVehicles(vehiclesWithImages);
      setLoading(false);
    } catch (error) {
      console.error('Error in loadVehicles:', error);
      setVehicles([]);
      setLoading(false);
    }
  };

  if (!mounted) {
    return null;
  }

  const sortButtons = [
    { id: 'newest' as SortOption, label: 'Newest', icon: TrendingUp },
    { id: 'price-low' as SortOption, label: 'Price: Low to High', icon: DollarSign },
    { id: 'price-high' as SortOption, label: 'Price: High to Low', icon: ArrowUpDown },
    { id: 'popular' as SortOption, label: 'Most Popular', icon: TrendingUp },
  ];

  return (
    <div 
      className="min-h-screen"
      style={{ backgroundColor: currentTheme.bg.primary }}
    >
      <Navigation />
      
      <main className="pt-20 px-4 md:px-8 lg:px-12">
        {/* Header */}
        <div className="max-w-7xl mx-auto py-8">
          <h1 
            className="text-4xl font-light tracking-tight mb-2"
            style={{ color: currentTheme.text.primary }}
          >
            Browse Vehicles
          </h1>
          <p 
            className="text-base"
            style={{ color: currentTheme.text.secondary }}
          >
            {vehicles.length} vehicles available
          </p>
        </div>

        {/* Search and Filters */}
        <div className="max-w-7xl mx-auto mb-8">
          <div className="flex gap-4 items-center">
            {/* Search Bar */}
            <div className="flex-1 relative">
              <Search 
                className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5" 
                style={{ color: currentTheme.icon.secondary }}
              />
              <input
                type="text"
                placeholder="Search by make, model, or keyword..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-lg border focus:outline-none focus:ring-2 transition-all"
                style={{
                  backgroundColor: currentTheme.bg.primary,
                  borderColor: currentTheme.border.default,
                  color: currentTheme.text.primary,
                }}
              />
            </div>

            {/* Filters Button */}
            <button
              onClick={() => setFilterOpen(!filterOpen)}
              className="flex items-center gap-2 px-6 py-3 rounded-lg border transition-all hover:opacity-80"
              style={{
                backgroundColor: currentTheme.bg.primary,
                borderColor: currentTheme.border.default,
                color: currentTheme.text.primary,
              }}
            >
              <SlidersHorizontal className="w-5 h-5" />
              <span className="font-medium">Filters</span>
            </button>
          </div>
        </div>

        {/* Sort Options */}
        <div className="max-w-7xl mx-auto mb-6">
          <div className="flex gap-3 flex-wrap items-center">
            {sortButtons.map((button) => {
              const Icon = button.icon;
              const isActive = sortBy === button.id;
              return (
                <button
                  key={button.id}
                  onClick={() => setSortBy(button.id)}
                  className="flex items-center gap-2 px-4 py-2 rounded-full transition-all text-sm font-medium"
                  style={{
                    backgroundColor: isActive ? currentTheme.badge.bg : currentTheme.badge.inactive,
                    color: isActive ? currentTheme.badge.text : currentTheme.badge.inactiveText,
                  }}
                >
                  <Icon className="w-4 h-4" />
                  {button.label}
                </button>
              );
            })}

            {/* View Toggle */}
            <div className="ml-auto flex gap-2">
              <button
                onClick={() => setViewMode('grid')}
                className="p-2 rounded-lg transition-all"
                style={{
                  backgroundColor: viewMode === 'grid' ? currentTheme.badge.bg : currentTheme.badge.inactive,
                  color: viewMode === 'grid' ? currentTheme.badge.text : currentTheme.badge.inactiveText,
                }}
              >
                <div className="w-5 h-5 grid grid-cols-2 gap-0.5">
                  <div className="bg-current rounded-sm" />
                  <div className="bg-current rounded-sm" />
                  <div className="bg-current rounded-sm" />
                  <div className="bg-current rounded-sm" />
                </div>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className="p-2 rounded-lg transition-all"
                style={{
                  backgroundColor: viewMode === 'list' ? currentTheme.badge.bg : currentTheme.badge.inactive,
                  color: viewMode === 'list' ? currentTheme.badge.text : currentTheme.badge.inactiveText,
                }}
              >
                <div className="w-5 h-5 flex flex-col gap-1">
                  <div className="bg-current h-1 rounded-sm" />
                  <div className="bg-current h-1 rounded-sm" />
                  <div className="bg-current h-1 rounded-sm" />
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Vehicle Grid */}
        <div className="max-w-7xl mx-auto pb-20">
          {loading ? (
            <div 
              className="text-center py-20"
              style={{ color: currentTheme.text.secondary }}
            >
              Loading vehicles...
            </div>
          ) : vehicles.length === 0 ? (
            <div 
              className="text-center py-20"
              style={{ color: currentTheme.text.secondary }}
            >
              No vehicles found. Try adjusting your filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {vehicles.map((vehicle) => (
                <VehicleCard key={vehicle.id} vehicle={vehicle} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
