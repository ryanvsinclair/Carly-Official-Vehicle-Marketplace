"use client";

import { useState, useEffect } from "react";
import { Navigation } from "@/components/navigation";
import { VehicleCard, type Vehicle } from "@/components/vehicle-card";
import { useTheme } from "next-themes";
import { Search, SlidersHorizontal, TrendingUp, DollarSign, ArrowUpDown, X, MapPin, ChevronDown } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getSearchIntent } from "@/lib/parse-search-intent";
import type { SearchIntent } from "@/lib/search-intent";
import { useSearchParams } from "next/navigation";
import { themes } from "@/lib/themes";
import { autocompleteCities } from "@/lib/postal-codes";
import { rankVehiclesByPreferences, type SmartPreferences } from "@/lib/smart-preferences";
import { Footer } from "@/components/footer";

type SortOption = 'newest' | 'price-low' | 'price-high' | 'popular';

export default function ExploreCinematicPage() {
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
  const [smartPreferences, setSmartPreferences] = useState<SmartPreferences | null>(null);
  
  // Filter states
  const [selectedMake, setSelectedMake] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState<string[]>([]);
  const [selectedCondition, setSelectedCondition] = useState<string[]>([]);
  const [selectedTransmission, setSelectedTransmission] = useState<string[]>([]);
  const [selectedDrivetrain, setSelectedDrivetrain] = useState<string[]>([]);
  const [selectedFuelType, setSelectedFuelType] = useState<string[]>([]);
  const [selectedColor, setSelectedColor] = useState<string[]>([]);
  const [city, setCity] = useState<string>("");
  const [citySuggestions, setCitySuggestions] = useState<Array<{ city: string; province: string }>>([]);
  const [showCitySuggestions, setShowCitySuggestions] = useState(false);
  const [cityCoordinates, setCityCoordinates] = useState<{ lat: number; lon: number; province?: string } | null>(null);
  const [distanceRadius, setDistanceRadius] = useState<number | 'provincial' | 'national'>(100);
  const [priceMin, setPriceMin] = useState<string>("");
  const [priceMax, setPriceMax] = useState<string>("");
  const [yearMin, setYearMin] = useState<string>("");
  const [yearMax, setYearMax] = useState<string>("");
  const [mileageMin, setMileageMin] = useState<string>("");
  const [mileageMax, setMileageMax] = useState<string>("");
  const [availableMakes, setAvailableMakes] = useState<string[]>([]);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [makeExpanded, setMakeExpanded] = useState(false);
  const [modelExpanded, setModelExpanded] = useState(false);
  const [conditionExpanded, setConditionExpanded] = useState(false);
  const [transmissionExpanded, setTransmissionExpanded] = useState(false);
  const [drivetrainExpanded, setDrivetrainExpanded] = useState(false);
  const [fuelTypeExpanded, setFuelTypeExpanded] = useState(false);
  const [colorExpanded, setColorExpanded] = useState(false);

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

    loadAvailableMakes();
    loadSmartPreferences();
    setMounted(true);
  }, [searchParams]);

  useEffect(() => {
    if (mounted) {
      loadVehicles();
    }
  }, [searchIntent, mounted, sortBy, cityCoordinates, distanceRadius, selectedMake, selectedModel, selectedCondition, selectedTransmission, selectedDrivetrain, selectedFuelType, selectedColor, priceMin, priceMax, yearMin, yearMax, mileageMin, mileageMax]);

  const loadAvailableMakes = async () => {
    const { data } = await supabase
      .from('listings')
      .select('make')
      .eq('status', 'published')
      .order('make');
    
    if (data) {
      const uniqueMakes = [...new Set(data.map(d => d.make).filter(Boolean))] as string[];
      setAvailableMakes(uniqueMakes);
    }
  };

  const loadSmartPreferences = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase
      .from('profiles')
      .select('smart_preferences')
      .eq('id', user.id)
      .single();

    if (profile?.smart_preferences) {
      setSmartPreferences(profile.smart_preferences);
    }
  };

  useEffect(() => {
    const loadModels = async () => {
      if (selectedMake.length === 0) {
        setAvailableModels([]);
        return;
      }

      const { data } = await supabase
        .from('listings')
        .select('model')
        .in('make', selectedMake)
        .eq('status', 'published')
        .order('model');
      
      if (data) {
        const uniqueModels = [...new Set(data.map(d => d.model).filter(Boolean))];
        setAvailableModels(uniqueModels);
      }
    };

    loadModels();
  }, [selectedMake]);

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    const timer = setTimeout(() => {
      const intent = getSearchIntent(query);
      setSearchIntent(intent);
      
      // Apply intent to filters
      if (intent.make) {
        setSelectedMake([intent.make]);
      }
      if (intent.model) {
        setSelectedModel([intent.model]);
      }
      if (intent.year) {
        setYearMin(intent.year.toString());
        setYearMax(intent.year.toString());
      }
      if (intent.drivetrain) {
        setSelectedDrivetrain(intent.drivetrain);
      }
      if (intent.transmission) {
        setSelectedTransmission(intent.transmission);
      }
      if (intent.fuelType) {
        setSelectedFuelType(intent.fuelType);
      }
      if (intent.maxPrice) {
        setPriceMax(intent.maxPrice.toString());
      }
      if (intent.maxMileage) {
        setMileageMax(intent.maxMileage.toString());
      }
    }, 500);

    setDebounceTimer(timer);
  };

  const handleCitySearch = async (searchTerm: string) => {
    setCity(searchTerm);
    if (searchTerm.length >= 2) {
      const suggestions = await autocompleteCities(searchTerm);
      setCitySuggestions(suggestions);
      setShowCitySuggestions(suggestions.length > 0);
    } else {
      setCitySuggestions([]);
      setShowCitySuggestions(false);
    }
  };

  const handleCitySelect = async (selectedCity: { city: string; province: string }) => {
    setCity(`${selectedCity.city}, ${selectedCity.province}`);
    setShowCitySuggestions(false);

    const { data: postalData } = await supabase
      .from('postal_codes')
      .select('latitude, longitude, province')
      .eq('city', selectedCity.city)
      .eq('province', selectedCity.province)
      .limit(1)
      .single();

    if (postalData) {
      setCityCoordinates({
        lat: postalData.latitude,
        lon: postalData.longitude,
        province: postalData.province
      });
    }
  };

  const clearAllFilters = () => {
    setSelectedMake([]);
    setSelectedModel([]);
    setSelectedCondition([]);
    setSelectedTransmission([]);
    setSelectedDrivetrain([]);
    setSelectedFuelType([]);
    setSelectedColor([]);
    setCity("");
    setCityCoordinates(null);
    setDistanceRadius(100);
    setPriceMin("");
    setPriceMax("");
    setYearMin("");
    setYearMax("");
    setMileageMin("");
    setMileageMax("");
  };

  const hasActiveFilters = selectedMake.length > 0 || selectedModel.length > 0 || selectedCondition.length > 0 || selectedTransmission.length > 0 || selectedDrivetrain.length > 0 || selectedFuelType.length > 0 || selectedColor.length > 0 || city || priceMin || priceMax || yearMin || yearMax || mileageMin || mileageMax;

  const loadVehicles = async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('listings')
        .select('*, dealers(name)')
        .eq('status', 'published');

      // Location-based filtering
      if (cityCoordinates) {
        if (distanceRadius === 'provincial') {
          // Filter by province
          query = query.eq('province', cityCoordinates.province);
        } else if (distanceRadius === 'national') {
          // No location filter, show all Canada
        } else if (distanceRadius > 0) {
          const { data, error } = await supabase.rpc('get_listings_within_radius', {
            center_lat: cityCoordinates.lat,
            center_lon: cityCoordinates.lon,
            radius_km: distanceRadius
          });

          if (!error && data) {
            const vehiclesWithImages = await Promise.all(
              data.map(async (listing: any) => {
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
            return;
          }
        }
      }

      if (searchIntent.year) {
        query = query.eq('year', String(searchIntent.year));
      }

      if (selectedMake.length > 0) {
        query = query.in('make', selectedMake);
      }

      if (selectedModel.length > 0) {
        query = query.in('model', selectedModel);
      }

      if (selectedCondition.length > 0) {
        query = query.in('condition', selectedCondition);
      }

      if (selectedTransmission.length > 0) {
        query = query.in('transmission', selectedTransmission);
      }

      if (selectedDrivetrain.length > 0) {
        query = query.in('drivetrain', selectedDrivetrain);
      }

      if (selectedFuelType.length > 0) {
        query = query.in('fuel_type', selectedFuelType);
      }

      if (selectedColor.length > 0) {
        query = query.in('color', selectedColor);
      }

      if (priceMin) {
        query = query.gte('price', parseInt(priceMin));
      }

      if (priceMax) {
        query = query.lte('price', parseInt(priceMax));
      }

      if (yearMin) {
        query = query.gte('year', parseInt(yearMin));
      }

      if (yearMax) {
        query = query.lte('year', parseInt(yearMax));
      }

      if (mileageMin) {
        query = query.gte('mileage', parseInt(mileageMin));
      }

      if (mileageMax) {
        query = query.lte('mileage', parseInt(mileageMax));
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
            body_type: listing.body_type || null,
            fuel_type: listing.fuel_type || 'gas',
            created_at: listing.created_at,
            warranty_available: listing.warranty_available || false,
            full_history: listing.full_history || false,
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

  // Apply smart preferences ranking when no manual sort or filters are active
  const displayVehicles = (() => {
    // If user has applied explicit filters or manual sort, don't apply smart preferences
    const hasActiveFilters = selectedMake.length > 0 || selectedModel.length > 0 || 
      selectedCondition.length > 0 || selectedTransmission.length > 0 || 
      selectedDrivetrain.length > 0 || selectedFuelType.length > 0 || 
      selectedColor.length > 0 || city || priceMin || priceMax || 
      yearMin || yearMax || mileageMin || mileageMax;
    
    const hasManualSort = sortBy !== 'newest';

    if (hasActiveFilters || hasManualSort || !smartPreferences) {
      return vehicles;
    }

    // Apply smart preference ranking
    return rankVehiclesByPreferences(vehicles, smartPreferences);
  })();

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
            {displayVehicles.length} vehicles available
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
                placeholder="Try the smart search!"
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

        {/* Active Filters */}
        {hasActiveFilters && (
          <div className="max-w-7xl mx-auto mb-6">
            <div className="flex flex-wrap gap-2">
              {selectedMake.map(make => (
                <span 
                  key={make} 
                  className="px-3 py-1.5 rounded-full text-sm flex items-center gap-2"
                  style={{
                    backgroundColor: currentTheme.badge.inactive,
                    color: currentTheme.badge.inactiveText,
                    borderWidth: '1px',
                    borderColor: currentTheme.border.default,
                  }}
                >
                  {make.charAt(0).toUpperCase() + make.slice(1).toLowerCase()}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedMake(selectedMake.filter(m => m !== make))} />
                </span>
              ))}
              {selectedModel.map(model => (
                <span 
                  key={model} 
                  className="px-3 py-1.5 rounded-full text-sm flex items-center gap-2"
                  style={{
                    backgroundColor: currentTheme.badge.inactive,
                    color: currentTheme.badge.inactiveText,
                    borderWidth: '1px',
                    borderColor: currentTheme.border.default,
                  }}
                >
                  {model}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedModel(selectedModel.filter(m => m !== model))} />
                </span>
              ))}
              {selectedCondition.map(cond => (
                <span 
                  key={cond} 
                  className="px-3 py-1.5 rounded-full text-sm flex items-center gap-2 capitalize"
                  style={{
                    backgroundColor: currentTheme.badge.inactive,
                    color: currentTheme.badge.inactiveText,
                    borderWidth: '1px',
                    borderColor: currentTheme.border.default,
                  }}
                >
                  {cond}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedCondition(selectedCondition.filter(c => c !== cond))} />
                </span>
              ))}
              {city && (
                <span 
                  className="px-3 py-1.5 rounded-full text-sm flex items-center gap-2"
                  style={{
                    backgroundColor: currentTheme.badge.inactive,
                    color: currentTheme.badge.inactiveText,
                    borderWidth: '1px',
                    borderColor: currentTheme.border.default,
                  }}
                >
                  <MapPin className="w-3 h-3" />
                  {city} ({distanceRadius === 'provincial' ? 'Provincial' : distanceRadius === 'national' ? 'National' : `${distanceRadius}km`})
                  <X className="w-3 h-3 cursor-pointer" onClick={() => { setCity(""); setCityCoordinates(null); }} />
                </span>
              )}
              <button
                onClick={clearAllFilters}
                className="px-3 py-1.5 rounded-full text-sm font-medium transition-all hover:opacity-80"
                style={{ color: currentTheme.badge.text }}
              >
                Clear all
              </button>
            </div>
          </div>
        )}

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
              {displayVehicles.map((vehicle) => (
                <VehicleCard key={vehicle.id} vehicle={vehicle} />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Filter Sidebar */}
      {filterOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setFilterOpen(false)}
          />
          <div 
            className="relative w-full max-w-md h-full overflow-y-auto transition-all duration-300 border-l"
            style={{
              backgroundColor: currentTheme.bg.primary,
              borderColor: currentTheme.border.default,
            }}
          >
            <div className="p-6 pb-20">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <h2 
                  className="text-2xl font-bold"
                  style={{ color: currentTheme.text.primary }}
                >
                  Filters
                </h2>
                <button
                  onClick={() => setFilterOpen(false)}
                  className="p-2 rounded-xl transition-all hover:opacity-70"
                  style={{ color: currentTheme.text.secondary }}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Location */}
              <div className="mb-6">
                <label 
                  className="block text-sm font-semibold mb-2"
                  style={{ color: currentTheme.text.primary }}
                >
                  Location
                </label>
                <div className="relative">
                  <MapPin 
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
                    style={{ color: currentTheme.icon.secondary }}
                  />
                  <input
                    type="text"
                    placeholder="City or postal code"
                    value={city}
                    onChange={(e) => handleCitySearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 border"
                    style={{
                      backgroundColor: currentTheme.bg.primary,
                      borderColor: currentTheme.border.default,
                      color: currentTheme.text.primary,
                    }}
                  />
                  {showCitySuggestions && citySuggestions.length > 0 && (
                    <div 
                      className="absolute z-10 w-full mt-2 rounded-xl overflow-hidden shadow-lg border"
                      style={{
                        backgroundColor: currentTheme.bg.primary,
                        borderColor: currentTheme.border.default,
                      }}
                    >
                      {citySuggestions.map((suggestion, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleCitySelect(suggestion)}
                          className="w-full text-left px-4 py-3 text-sm transition-colors hover:opacity-70"
                          style={{ color: currentTheme.text.primary }}
                        >
                          {suggestion.city}, {suggestion.province}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="mt-3">
                  <label 
                    className="block text-xs font-medium mb-2"
                    style={{ color: currentTheme.text.secondary }}
                  >
                    Distance: {distanceRadius === 'provincial' ? 'Provincial' : distanceRadius === 'national' ? 'National' : `${distanceRadius}km`}
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="57"
                    step="1"
                    value={
                      distanceRadius === 'provincial' ? 53 : 
                      distanceRadius === 'national' ? 56 : 
                      Math.min(Math.floor(distanceRadius / 10), 50)
                    }
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      if (val >= 51 && val <= 53) {
                        setDistanceRadius('provincial');
                      } else if (val >= 54 && val <= 57) {
                        setDistanceRadius('national');
                      } else {
                        setDistanceRadius(val * 10);
                      }
                    }}
                    className="w-full accent-red-500"
                  />
                </div>
              </div>

              {/* Price Range */}
              <div className="mb-6">
                <label 
                  className="block text-sm font-semibold mb-2"
                  style={{ color: currentTheme.text.primary }}
                >
                  Price Range
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={priceMin}
                    onChange={(e) => setPriceMin(e.target.value)}
                    className="w-1/2 px-3 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 border"
                    style={{
                      backgroundColor: currentTheme.bg.primary,
                      borderColor: currentTheme.border.default,
                      color: currentTheme.text.primary,
                    }}
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={priceMax}
                    onChange={(e) => setPriceMax(e.target.value)}
                    className="w-1/2 px-3 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 border"
                    style={{
                      backgroundColor: currentTheme.bg.primary,
                      borderColor: currentTheme.border.default,
                      color: currentTheme.text.primary,
                    }}
                  />
                </div>
              </div>

              {/* Year Range */}
              <div className="mb-6">
                <label 
                  className="block text-sm font-semibold mb-2"
                  style={{ color: currentTheme.text.primary }}
                >
                  Year Range
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={yearMin}
                    onChange={(e) => setYearMin(e.target.value)}
                    className="w-1/2 px-3 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 border"
                    style={{
                      backgroundColor: currentTheme.bg.primary,
                      borderColor: currentTheme.border.default,
                      color: currentTheme.text.primary,
                    }}
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={yearMax}
                    onChange={(e) => setYearMax(e.target.value)}
                    className="w-1/2 px-3 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 border"
                    style={{
                      backgroundColor: currentTheme.bg.primary,
                      borderColor: currentTheme.border.default,
                      color: currentTheme.text.primary,
                    }}
                  />
                </div>
              </div>

              {/* Mileage Range */}
              <div className="mb-6">
                <label 
                  className="block text-sm font-semibold mb-2"
                  style={{ color: currentTheme.text.primary }}
                >
                  Mileage Range (km)
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={mileageMin}
                    onChange={(e) => setMileageMin(e.target.value)}
                    className="w-1/2 px-3 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 border"
                    style={{
                      backgroundColor: currentTheme.bg.primary,
                      borderColor: currentTheme.border.default,
                      color: currentTheme.text.primary,
                    }}
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={mileageMax}
                    onChange={(e) => setMileageMax(e.target.value)}
                    className="w-1/2 px-3 py-3 rounded-xl text-sm focus:outline-none focus:ring-2 border"
                    style={{
                      backgroundColor: currentTheme.bg.primary,
                      borderColor: currentTheme.border.default,
                      color: currentTheme.text.primary,
                    }}
                  />
                </div>
              </div>

              {/* Make */}
              <div className="mb-6">
                <button
                  onClick={() => setMakeExpanded(!makeExpanded)}
                  className="w-full flex items-center justify-between text-sm font-semibold mb-2"
                  style={{ color: currentTheme.text.primary }}
                >
                  <span>Make</span>
                  <ChevronDown 
                    className={`w-4 h-4 transition-transform ${makeExpanded ? 'rotate-180' : ''}`}
                    style={{ color: currentTheme.text.secondary }}
                  />
                </button>
                {makeExpanded && (
                  <div className="space-y-2 max-h-64 overflow-y-auto p-2 rounded-xl border" style={{ 
                    backgroundColor: currentTheme.bg.primary,
                    borderColor: currentTheme.border.default 
                  }}>
                    {availableMakes.map(make => {
                      const isSelected = selectedMake.includes(make);
                      const displayName = make.charAt(0).toUpperCase() + make.slice(1).toLowerCase();
                      return (
                        <div
                          key={make}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedMake(selectedMake.filter(m => m !== make));
                            } else {
                              setSelectedMake([...selectedMake, make]);
                            }
                          }}
                          className="px-3 py-2 rounded-lg cursor-pointer transition-all text-sm"
                          style={{
                            backgroundColor: isSelected ? 'rgba(239, 68, 68, 0.1)' : 'transparent',
                            color: currentTheme.text.primary,
                          }}
                        >
                          {displayName}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Model */}
              <div className="mb-6">
                <button
                  onClick={() => setModelExpanded(!modelExpanded)}
                  className="w-full flex items-center justify-between text-sm font-semibold mb-2"
                  style={{ color: currentTheme.text.primary }}
                >
                  <span>Model</span>
                  <ChevronDown 
                    className={`w-4 h-4 transition-transform ${modelExpanded ? 'rotate-180' : ''}`}
                    style={{ color: currentTheme.text.secondary }}
                  />
                </button>
                {modelExpanded && (
                  <div className="space-y-2 max-h-64 overflow-y-auto p-2 rounded-xl border" style={{ 
                    backgroundColor: currentTheme.bg.primary,
                    borderColor: currentTheme.border.default 
                  }}>
                    {selectedMake.length === 0 ? (
                      <div className="px-3 py-2 text-sm" style={{ color: currentTheme.text.secondary }}>
                        Select a make first
                      </div>
                    ) : availableModels.length === 0 ? (
                      <div className="px-3 py-2 text-sm" style={{ color: currentTheme.text.secondary }}>
                        Loading models...
                      </div>
                    ) : (
                      availableModels.map(model => {
                        const isSelected = selectedModel.includes(model);
                        return (
                          <div
                            key={model}
                            onClick={() => {
                              if (isSelected) {
                                setSelectedModel(selectedModel.filter(m => m !== model));
                              } else {
                                setSelectedModel([...selectedModel, model]);
                              }
                            }}
                            className="px-3 py-2 rounded-lg cursor-pointer transition-all text-sm"
                            style={{
                              backgroundColor: isSelected ? 'rgba(239, 68, 68, 0.1)' : 'transparent',
                              color: currentTheme.text.primary,
                            }}
                          >
                            {model}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {/* Condition */}
              <div className="mb-6">
                <button
                  onClick={() => setConditionExpanded(!conditionExpanded)}
                  className="w-full flex items-center justify-between text-sm font-semibold mb-2"
                  style={{ color: currentTheme.text.primary }}
                >
                  <span>Condition</span>
                  <ChevronDown 
                    className={`w-4 h-4 transition-transform ${conditionExpanded ? 'rotate-180' : ''}`}
                    style={{ color: currentTheme.text.secondary }}
                  />
                </button>
                {conditionExpanded && (
                  <div className="space-y-2 p-2 rounded-xl border" style={{
                    backgroundColor: currentTheme.bg.primary,
                    borderColor: currentTheme.border.default
                  }}>
                    {['new', 'used', 'certified'].map(cond => {
                      const isSelected = selectedCondition.includes(cond);
                      return (
                        <div
                          key={cond}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedCondition(selectedCondition.filter(c => c !== cond));
                            } else {
                              setSelectedCondition([...selectedCondition, cond]);
                            }
                          }}
                          className="px-3 py-2 rounded-lg cursor-pointer transition-all text-sm capitalize"
                          style={{
                            backgroundColor: isSelected ? 'rgba(239, 68, 68, 0.1)' : 'transparent',
                            color: currentTheme.text.primary,
                          }}
                        >
                          {cond}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Transmission */}
              <div className="mb-6">
                <button
                  onClick={() => setTransmissionExpanded(!transmissionExpanded)}
                  className="w-full flex items-center justify-between text-sm font-semibold mb-2"
                  style={{ color: currentTheme.text.primary }}
                >
                  <span>Transmission</span>
                  <ChevronDown 
                    className={`w-4 h-4 transition-transform ${transmissionExpanded ? 'rotate-180' : ''}`}
                    style={{ color: currentTheme.text.secondary }}
                  />
                </button>
                {transmissionExpanded && (
                  <div className="space-y-2 p-2 rounded-xl border" style={{
                    backgroundColor: currentTheme.bg.primary,
                    borderColor: currentTheme.border.default
                  }}>
                    {['automatic', 'manual', 'cvt'].map(trans => {
                      const isSelected = selectedTransmission.includes(trans);
                      return (
                        <div
                          key={trans}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedTransmission(selectedTransmission.filter(t => t !== trans));
                            } else {
                              setSelectedTransmission([...selectedTransmission, trans]);
                            }
                          }}
                          className="px-3 py-2 rounded-lg cursor-pointer transition-all text-sm capitalize"
                          style={{
                            backgroundColor: isSelected ? 'rgba(239, 68, 68, 0.1)' : 'transparent',
                            color: currentTheme.text.primary,
                          }}
                        >
                          {trans === 'cvt' ? 'CVT' : trans}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Drivetrain */}
              <div className="mb-6">
                <button
                  onClick={() => setDrivetrainExpanded(!drivetrainExpanded)}
                  className="w-full flex items-center justify-between text-sm font-semibold mb-2"
                  style={{ color: currentTheme.text.primary }}
                >
                  <span>Drivetrain</span>
                  <ChevronDown 
                    className={`w-4 h-4 transition-transform ${drivetrainExpanded ? 'rotate-180' : ''}`}
                    style={{ color: currentTheme.text.secondary }}
                  />
                </button>
                {drivetrainExpanded && (
                  <div className="space-y-2 p-2 rounded-xl border" style={{
                    backgroundColor: currentTheme.bg.primary,
                    borderColor: currentTheme.border.default
                  }}>
                    {['fwd', 'rwd', 'awd', '4wd'].map(drive => {
                      const isSelected = selectedDrivetrain.includes(drive);
                      return (
                        <div
                          key={drive}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedDrivetrain(selectedDrivetrain.filter(d => d !== drive));
                            } else {
                              setSelectedDrivetrain([...selectedDrivetrain, drive]);
                            }
                          }}
                          className="px-3 py-2 rounded-lg cursor-pointer transition-all text-sm uppercase"
                          style={{
                            backgroundColor: isSelected ? 'rgba(239, 68, 68, 0.1)' : 'transparent',
                            color: currentTheme.text.primary,
                          }}
                        >
                          {drive}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Fuel Type */}
              <div className="mb-6">
                <button
                  onClick={() => setFuelTypeExpanded(!fuelTypeExpanded)}
                  className="w-full flex items-center justify-between text-sm font-semibold mb-2"
                  style={{ color: currentTheme.text.primary }}
                >
                  <span>Fuel Type</span>
                  <ChevronDown 
                    className={`w-4 h-4 transition-transform ${fuelTypeExpanded ? 'rotate-180' : ''}`}
                    style={{ color: currentTheme.text.secondary }}
                  />
                </button>
                {fuelTypeExpanded && (
                  <div className="space-y-2 p-2 rounded-xl border" style={{
                    backgroundColor: currentTheme.bg.primary,
                    borderColor: currentTheme.border.default
                  }}>
                    {['gas', 'electric', 'hybrid', 'diesel'].map(fuel => {
                      const isSelected = selectedFuelType.includes(fuel);
                      return (
                        <div
                          key={fuel}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedFuelType(selectedFuelType.filter(f => f !== fuel));
                            } else {
                              setSelectedFuelType([...selectedFuelType, fuel]);
                            }
                          }}
                          className="px-3 py-2 rounded-lg cursor-pointer transition-all text-sm capitalize"
                          style={{
                            backgroundColor: isSelected ? 'rgba(239, 68, 68, 0.1)' : 'transparent',
                            color: currentTheme.text.primary,
                          }}
                        >
                          {fuel}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Color */}
              <div className="mb-6">
                <button
                  onClick={() => setColorExpanded(!colorExpanded)}
                  className="w-full flex items-center justify-between text-sm font-semibold mb-2"
                  style={{ color: currentTheme.text.primary }}
                >
                  <span>Color</span>
                  <ChevronDown 
                    className={`w-4 h-4 transition-transform ${colorExpanded ? 'rotate-180' : ''}`}
                    style={{ color: currentTheme.text.secondary }}
                  />
                </button>
                {colorExpanded && (
                  <div className="space-y-2 max-h-48 overflow-y-auto p-2 rounded-xl border" style={{
                    backgroundColor: currentTheme.bg.primary,
                    borderColor: currentTheme.border.default
                  }}>
                    {['black', 'white', 'silver', 'gray', 'red', 'blue', 'green', 'yellow', 'orange', 'brown', 'beige', 'gold', 'purple'].map(color => {
                      const isSelected = selectedColor.includes(color);
                      return (
                        <div
                          key={color}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedColor(selectedColor.filter(c => c !== color));
                            } else {
                              setSelectedColor([...selectedColor, color]);
                            }
                          }}
                          className="px-3 py-2 rounded-lg cursor-pointer transition-all text-sm capitalize"
                          style={{
                            backgroundColor: isSelected ? 'rgba(239, 68, 68, 0.1)' : 'transparent',
                            color: currentTheme.text.primary,
                          }}
                        >
                          {color}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t" style={{ borderColor: currentTheme.border.default }}>
                <button
                  onClick={clearAllFilters}
                  className="flex-1 px-6 py-3 rounded-xl font-medium transition-all hover:opacity-80"
                  style={{
                    backgroundColor: currentTheme.badge.inactive,
                    color: currentTheme.badge.inactiveText,
                  }}
                >
                  Clear All
                </button>
                <button
                  onClick={() => setFilterOpen(false)}
                  className="flex-1 px-6 py-3 rounded-xl font-medium transition-all hover:opacity-80"
                  style={{
                    backgroundColor: currentTheme.badge.bg,
                    color: currentTheme.badge.text,
                  }}
                >
                  Apply
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
