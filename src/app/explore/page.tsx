"use client";

import { useState, useEffect, useCallback } from "react";
import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { VehicleGrid } from "@/components/vehicle-grid";
import { ListingsListView } from "@/components/listings/ListingsListView";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { Search, SlidersHorizontal, X, ChevronDown, ChevronUp } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Vehicle } from "@/components/vehicle-card";
import { VehicleView } from "@/types/vehicle-view";
import { getSearchIntent } from "@/lib/parse-search-intent";
import type { SearchIntent } from "@/lib/search-intent";
import { useSearchParams } from "next/navigation";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StandardSelect } from "@/components/ui/standard-select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { autocompleteCities } from "@/lib/postal-codes";
import { ViewToggle } from "@/components/ui/view-toggle";

export default function ExplorePage() {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMake, setSelectedMake] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState<string[]>([]);
  const [selectedTrim, setSelectedTrim] = useState<string[]>([]);
  const [selectedCondition, setSelectedCondition] = useState<string[]>([]);
  const [selectedBodyType, setSelectedBodyType] = useState<string[]>([]);
  const [selectedFuelType, setSelectedFuelType] = useState<string[]>([]);
  const [selectedEngine, setSelectedEngine] = useState<string[]>([]);
  const [selectedTransmission, setSelectedTransmission] = useState<string[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string[]>([]);
  const [city, setCity] = useState<string>("");
  const [citySuggestions, setCitySuggestions] = useState<Array<{ city: string; province: string }>>([]);
  const [showCitySuggestions, setShowCitySuggestions] = useState(false);
  const [cityCoordinates, setCityCoordinates] = useState<{ lat: number; lon: number; province?: string } | null>(null);
  const [distanceRadius, setDistanceRadius] = useState<number | 'provincial' | 'national'>(100); // Default 100km
  const [userProfileLocation, setUserProfileLocation] = useState<{ lat: number; lon: number; city?: string; province?: string } | null>(null);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 200000]);
  const [priceMin, setPriceMin] = useState<string>("0");
  const [priceMax, setPriceMax] = useState<string>("");
  const [mileageMin, setMileageMin] = useState<string>("0");
  const [mileageMax, setMileageMax] = useState<string>("");
  const [yearMin, setYearMin] = useState<string>("Any");
  const [yearMax, setYearMax] = useState<string>("Any");
  const [yearRange, setYearRange] = useState<[number, number]>([2015, 2024]);
  const [sortBy, setSortBy] = useState("newest");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchIntent, setSearchIntent] = useState<SearchIntent>({});
  const [debounceTimer, setDebounceTimer] = useState<NodeJS.Timeout | null>(null);
  const searchParams = useSearchParams();
  
  // Collapsible filter sections state
  const [expandedFilters, setExpandedFilters] = useState({
    make: false,
    model: false,
    trim: false,
    price: false,
    bodyType: false,
    fuelType: false,
    engine: false,
    transmission: false,
    year: false,
    mileage: false,
    condition: false,
    location: false
  });

  const toggleFilter = (filterName: keyof typeof expandedFilters) => {
    setExpandedFilters(prev => ({
      ...prev,
      [filterName]: !prev[filterName]
    }));
  };

  // Initialize from URL params
  useEffect(() => {
    const intent: SearchIntent = {};
    const queryText = searchParams.get("q");
    
    if (searchParams.get("year")) {
      intent.year = parseInt(searchParams.get("year")!);
    }
    if (searchParams.get("drivetrain")) {
      intent.drivetrain = searchParams.get("drivetrain")!.split(",") as any;
    }
    if (searchParams.get("transmission")) {
      intent.transmission = searchParams.get("transmission")!.split(",") as any;
    }
    if (searchParams.get("fuelType")) {
      intent.fuelType = searchParams.get("fuelType")!.split(",") as any;
    }
    if (searchParams.get("bodyType")) {
      intent.bodyType = searchParams.get("bodyType") as any;
    }
    if (searchParams.get("maxPrice")) {
      intent.maxPrice = parseInt(searchParams.get("maxPrice")!);
    }
    if (searchParams.get("maxMileage")) {
      intent.maxMileage = parseInt(searchParams.get("maxMileage")!);
    }
    if (queryText) {
      intent.freeText = queryText;
      setSearchQuery(queryText);
    }

    if (Object.keys(intent).length > 0) {
      setSearchIntent(intent);
    }

    // Load user's profile location
    loadUserProfileLocation();

    setMounted(true);
  }, [searchParams]);

  // Load vehicles when search intent or city coordinates/radius changes
  useEffect(() => {
    if (mounted) {
      loadVehicles();
    }
  }, [searchIntent, mounted, cityCoordinates, distanceRadius]);

  const loadUserProfileLocation = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('latitude, longitude, city, province')
          .eq('id', user.id)
          .single();

        if (!error && profile && profile.latitude && profile.longitude) {
          setUserProfileLocation({
            lat: profile.latitude,
            lon: profile.longitude,
            city: profile.city || undefined,
            province: profile.province || undefined
          });
        }
      }
    } catch (error) {
      console.error('Error loading user profile location:', error);
    }
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    
    // Clear existing timer
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    // Set new timer (500ms debounce)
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
        .select('*')
        .eq('status', 'published');

      // Apply distance-based, provincial, or national filtering
      if (cityCoordinates && typeof distanceRadius === 'number' && distanceRadius > 0) {
        // Distance-based filtering with radius
        const { data, error } = await supabase.rpc('get_listings_within_radius', {
          center_lat: cityCoordinates.lat,
          center_lon: cityCoordinates.lon,
          radius_km: distanceRadius
        });

        if (error) {
          console.error('Distance filtering error:', error);
          // Fall back to non-distance filtering
        } else {
          // Get images for filtered results
          const vehiclesWithImages = await Promise.all(
            (data || []).map(async (listing: any) => {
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
      } else if (cityCoordinates && distanceRadius === 'provincial') {
        // Provincial filtering - filter by province
        if (cityCoordinates.province) {
          query = query.eq('province', cityCoordinates.province);
        }
      } else if (distanceRadius === 'national') {
        // National filtering - no location filter applied
        // Just continue with other filters
      }

      // Apply search intent filters
      if (searchIntent.year) {
        query = query.eq('year', String(searchIntent.year));
      }

      if (searchIntent.drivetrain && searchIntent.drivetrain.length > 0) {
        query = query.in('drivetrain', searchIntent.drivetrain);
      }

      if (searchIntent.transmission && searchIntent.transmission.length > 0) {
        query = query.in('transmission', searchIntent.transmission);
      }

      if (searchIntent.fuelType && searchIntent.fuelType.length > 0) {
        query = query.in('fuel_type', searchIntent.fuelType);
      }

      if (searchIntent.maxPrice) {
        query = query.lte('price', searchIntent.maxPrice);
      }

      if (searchIntent.maxMileage) {
        query = query.lte('mileage', searchIntent.maxMileage);
      }

      if (searchIntent.freeText) {
        query = query.or(`title.ilike.%${searchIntent.freeText}%,make.ilike.%${searchIntent.freeText}%,model.ilike.%${searchIntent.freeText}%`);
      }

      query = query.order('created_at', { ascending: false });

      const { data, error } = await query;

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
            city: listing.city || '',
            province: listing.province || '',
            latitude: listing.latitude || null,
            longitude: listing.longitude || null,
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

  const makes = [
    "Acura", "Alfa Romeo", "Aston Martin", "Audi", "Bentley", "BMW", "Buick", 
    "Cadillac", "Chevrolet", "Chrysler", "Dodge", "Ferrari", "Fiat", "Ford", 
    "Genesis", "GMC", "Honda", "Hyundai", "Infiniti", "Jaguar", "Jeep", 
    "Kia", "Lamborghini", "Land Rover", "Lexus", "Lincoln", "Lotus", "Maserati", 
    "Mazda", "McLaren", "Mercedes-Benz", "Mini", "Mitsubishi", "Nissan", "Polestar", 
    "Porsche", "Ram", "Rivian", "Rolls-Royce", "Subaru", "Tesla", "Toyota", 
    "Volkswagen", "Volvo"
  ].sort();
  const models = ["Model S", "Model 3", "Model X", "3 Series", "5 Series", "C-Class", "E-Class", "A4", "Q5"];
  const trims = ["Base", "Sport", "Luxury", "Premium", "Limited", "SE", "SEL"];
  const bodyTypes = ["sedan", "suv", "truck", "coupe", "convertible", "wagon", "hatchback"];
  const fuelTypes = ["gas", "diesel", "electric", "hybrid", "plug-in-hybrid"];
  const engines = ["4-cylinder", "6-cylinder", "8-cylinder", "electric", "turbocharged"];
  const transmissions = ["automatic", "manual", "cvt", "dual-clutch"];
  const locations = ["California", "Texas", "Florida", "New York", "Illinois", "Pennsylvania"];

  const toggleMake = (make: string) => {
    setSelectedMake(prev => 
      prev.includes(make) ? prev.filter(m => m !== make) : [...prev, make]
    );
  };

  const toggleModel = (model: string) => {
    setSelectedModel(prev => 
      prev.includes(model) ? prev.filter(m => m !== model) : [...prev, model]
    );
  };

  const toggleTrim = (trim: string) => {
    setSelectedTrim(prev => 
      prev.includes(trim) ? prev.filter(t => t !== trim) : [...prev, trim]
    );
  };

  const toggleBodyType = (bodyType: string) => {
    setSelectedBodyType(prev => 
      prev.includes(bodyType) ? prev.filter(b => b !== bodyType) : [...prev, bodyType]
    );
  };

  const toggleFuelType = (fuelType: string) => {
    setSelectedFuelType(prev => 
      prev.includes(fuelType) ? prev.filter(f => f !== fuelType) : [...prev, fuelType]
    );
  };

  const toggleEngine = (engine: string) => {
    setSelectedEngine(prev => 
      prev.includes(engine) ? prev.filter(e => e !== engine) : [...prev, engine]
    );
  };

  const toggleTransmission = (transmission: string) => {
    setSelectedTransmission(prev => 
      prev.includes(transmission) ? prev.filter(t => t !== transmission) : [...prev, transmission]
    );
  };

  const toggleLocation = (location: string) => {
    setSelectedLocation(prev => 
      prev.includes(location) ? prev.filter(l => l !== location) : [...prev, location]
    );
  };

  const toggleCondition = (condition: string) => {
    setSelectedCondition(prev => 
      prev.includes(condition) ? prev.filter(c => c !== condition) : [...prev, condition]
    );
  };

  const clearFilters = () => {
    setSelectedMake([]);
    setSelectedModel([]);
    setSelectedTrim([]);
    setSelectedCondition([]);
    setSelectedBodyType([]);
    setSelectedFuelType([]);
    setSelectedEngine([]);
    setSelectedTransmission([]);
    setSelectedLocation([]);
    setCity("");
    setCitySuggestions([]);
    setShowCitySuggestions(false);
    setCityCoordinates(null);
    setDistanceRadius(100);
    setPriceMin("0");
    setPriceMax("");
    setMileageMin("0");
    setMileageMax("");
    setYearMin("Any");
    setYearMax("Any");
    setPriceRange([0, 200000]);
    setYearRange([2015, 2024]);
    setSearchQuery("");
    setSearchIntent({});
  };

  // City autocomplete handler
  const handleCityChange = async (value: string) => {
    setCity(value);
    
    if (value.trim().length >= 2) {
      const suggestions = await autocompleteCities(value, 8);
      setCitySuggestions(suggestions);
      setShowCitySuggestions(true);
    } else {
      setCitySuggestions([]);
      setShowCitySuggestions(false);
    }
  };

  const handleCitySelect = async (selectedCity: string, province: string) => {
    setCity(selectedCity);
    setCitySuggestions([]);
    setShowCitySuggestions(false);
    
    // Fetch coordinates for the selected city
    const { data, error } = await supabase
      .from('postal_codes')
      .select('latitude, longitude, province')
      .eq('city', selectedCity)
      .eq('province', province)
      .limit(1)
      .single();
    
    if (data && !error) {
      setCityCoordinates({
        lat: parseFloat(data.latitude),
        lon: parseFloat(data.longitude),
        province: data.province
      });
    } else {
      console.error('Failed to fetch city coordinates:', error);
      setCityCoordinates(null);
    }
  };

  // Remove individual intent filter
  const removeIntentFilter = (key: keyof SearchIntent) => {
    const newIntent = { ...searchIntent };
    delete newIntent[key];
    setSearchIntent(newIntent);
    
    // Clear search query if removing all filters
    if (Object.keys(newIntent).length === 0) {
      setSearchQuery("");
    }
  };

  // Filter and sort vehicles
  let filteredVehicles = vehicles.filter(vehicle => {
    // Search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch = 
        vehicle.make.toLowerCase().includes(query) ||
        vehicle.model.toLowerCase().includes(query) ||
        `${vehicle.year}`.includes(query);
      if (!matchesSearch) return false;
    }

    // City filter
    if (city && city.trim() !== "") {
      const cityLower = city.toLowerCase();
      if (!vehicle.city?.toLowerCase().includes(cityLower)) {
        return false;
      }
    }

    // Make filter
    if (selectedMake.length > 0 && !selectedMake.some(make => make.toLowerCase() === vehicle.make.toLowerCase())) {
      return false;
    }

    // Condition filter
    if (selectedCondition.length > 0 && !selectedCondition.includes(vehicle.condition || 'used')) {
      return false;
    }

    // Price filters
    const priceMinNum = priceMin !== "0" && priceMin !== "" ? parseInt(priceMin) : 0;
    const priceMaxNum = priceMax !== "" ? parseInt(priceMax) : Infinity;
    if (vehicle.price < priceMinNum || vehicle.price > priceMaxNum) {
      return false;
    }

    // Mileage filter
    const mileageMinNum = mileageMin !== "0" && mileageMin !== "" ? parseInt(mileageMin) : 0;
    const mileageMaxNum = mileageMax !== "" ? parseInt(mileageMax) : Infinity;
    if (vehicle.mileage && (vehicle.mileage < mileageMinNum || vehicle.mileage > mileageMaxNum)) {
      return false;
    }

    // Year filters
    const yearMinNum = yearMin !== "Any" ? parseInt(yearMin) : 0;
    const yearMaxNum = yearMax !== "Any" ? parseInt(yearMax) : Infinity;
    if (vehicle.year < yearMinNum || vehicle.year > yearMaxNum) {
      return false;
    }

    return true;
  });

  // Sort vehicles based on sortBy
  filteredVehicles = [...filteredVehicles].sort((a, b) => {
    switch (sortBy) {
      case 'price-low':
        return a.price - b.price;
      case 'price-high':
        return b.price - b.price;
      case 'mileage-low':
        return (a.mileage || 0) - (b.mileage || 0);
      case 'mileage-high':
        return (b.mileage || 0) - (a.mileage || 0);
      case 'year-new':
        return b.year - a.year;
      case 'year-old':
        return a.year - b.year;
      case 'make-az':
        return a.make.localeCompare(b.make);
      case 'make-za':
        return b.make.localeCompare(a.make);
      case 'newest':
      default:
        return 0;
    }
  });

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      
      <main className="flex-1 relative">
        {/* Main Content */}
        <div className="max-w-[1600px] mx-auto px-12 py-8 mt-20">
        {/* Page Header */}
        <div className="mb-8 fade-in">
          <h1 className="text-5xl font-light bg-gradient-to-r from-blue-500 via-purple-500 to-purple-600 bg-clip-text text-transparent">
            Explore Vehicles
          </h1>
        </div>

        {/* Header with Search */}
        <div className="mb-12 fade-in overflow-visible">
          <div className="flex flex-col md:flex-row items-start justify-between mb-6 md:mb-8 gap-4">
            
            {/* View Toggle */}
            <ViewToggle view={viewMode} onViewChange={setViewMode} />
          </div>

          {/* Search Bar */}
          <div className="relative w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Try 'awd suv under 50k' or '2023 Silverado'..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className={cn(
                "w-full pl-12 pr-4 py-4 rounded-xl border outline-none transition-all duration-200",
                theme === "dark"
                  ? "bg-secondary/50 border-border/50 focus:ring-2 focus:ring-primary/50"
                  : "bg-white/60 backdrop-blur-lg border-border/30 focus:ring-2 focus:ring-primary/30"
              )}
            />
          </div>

          {/* Active Intent Filters Pills */}
          {Object.keys(searchIntent).length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {searchIntent.year && (
                <button
                  onClick={() => removeIntentFilter('year')}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm flex items-center gap-2 transition-all",
                    theme === "dark"
                      ? "bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30"
                      : "bg-indigo-100 text-indigo-700 hover:bg-indigo-200"
                  )}
                >
                  Year: {searchIntent.year}
                  <X className="w-3 h-3" />
                </button>
              )}
              {searchIntent.drivetrain && searchIntent.drivetrain.map((dt) => (
                <button
                  key={dt}
                  onClick={() => removeIntentFilter('drivetrain')}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm flex items-center gap-2 transition-all",
                    theme === "dark"
                      ? "bg-violet-500/20 text-violet-300 hover:bg-violet-500/30"
                      : "bg-violet-100 text-violet-700 hover:bg-violet-200"
                  )}
                >
                  {dt.toUpperCase()}
                  <X className="w-3 h-3" />
                </button>
              ))}
              {searchIntent.transmission && searchIntent.transmission.map((trans) => (
                <button
                  key={trans}
                  onClick={() => removeIntentFilter('transmission')}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm flex items-center gap-2 transition-all",
                    theme === "dark"
                      ? "bg-purple-500/20 text-purple-300 hover:bg-purple-500/30"
                      : "bg-purple-100 text-purple-700 hover:bg-purple-200"
                  )}
                >
                  {trans.charAt(0).toUpperCase() + trans.slice(1)}
                  <X className="w-3 h-3" />
                </button>
              ))}
              {searchIntent.fuelType && searchIntent.fuelType.map((fuel) => (
                <button
                  key={fuel}
                  onClick={() => removeIntentFilter('fuelType')}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm flex items-center gap-2 transition-all",
                    theme === "dark"
                      ? "bg-green-500/20 text-green-300 hover:bg-green-500/30"
                      : "bg-green-100 text-green-700 hover:bg-green-200"
                  )}
                >
                  {fuel.charAt(0).toUpperCase() + fuel.slice(1)}
                  <X className="w-3 h-3" />
                </button>
              ))}
              {searchIntent.bodyType && (
                <button
                  onClick={() => removeIntentFilter('bodyType')}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm flex items-center gap-2 transition-all",
                    theme === "dark"
                      ? "bg-blue-500/20 text-blue-300 hover:bg-blue-500/30"
                      : "bg-blue-100 text-blue-700 hover:bg-blue-200"
                  )}
                >
                  {searchIntent.bodyType.toUpperCase()}
                  <X className="w-3 h-3" />
                </button>
              )}
              {searchIntent.maxPrice && (
                <button
                  onClick={() => removeIntentFilter('maxPrice')}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm flex items-center gap-2 transition-all",
                    theme === "dark"
                      ? "bg-yellow-500/20 text-yellow-300 hover:bg-yellow-500/30"
                      : "bg-yellow-100 text-yellow-700 hover:bg-yellow-200"
                  )}
                >
                  Under ${searchIntent.maxPrice.toLocaleString()}
                  <X className="w-3 h-3" />
                </button>
              )}
              {searchIntent.maxMileage && (
                <button
                  onClick={() => removeIntentFilter('maxMileage')}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm flex items-center gap-2 transition-all",
                    theme === "dark"
                      ? "bg-orange-500/20 text-orange-300 hover:bg-orange-500/30"
                      : "bg-orange-100 text-orange-700 hover:bg-orange-200"
                  )}
                >
                  Under {searchIntent.maxMileage.toLocaleString()} km
                  <X className="w-3 h-3" />
                </button>
              )}
              {searchIntent.freeText && (
                <button
                  onClick={() => removeIntentFilter('freeText')}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm flex items-center gap-2 transition-all",
                    theme === "dark"
                      ? "bg-zinc-500/20 text-zinc-300 hover:bg-zinc-500/30"
                      : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                  )}
                >
                  "{searchIntent.freeText}"
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters Button with Return Message */}
          <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
            <SheetTrigger asChild>
              <button 
                className={cn(
                  "fixed top-24 right-6 z-40 p-3 rounded-full shadow-lg transition-all duration-200",
                  theme === "dark"
                    ? "bg-card border border-border/50 hover:border-primary/50"
                    : "bg-white/80 backdrop-blur-xl border border-white/20 hover:border-primary/30 shadow-xl"
                )}
              >
                <SlidersHorizontal className="w-5 h-5" />
              </button>
            </SheetTrigger>
            
            <SheetContent side="right" className={cn(
              "w-full sm:max-w-md p-0",
              theme === "dark" 
                ? "bg-[#0A0A0F] border-border/50" 
                : "bg-white border-white/20"
            )}>
              {/* Header */}
              <div className="px-6 py-4 border-b border-border/30 flex items-center justify-between">
                <h2 className="text-xl font-semibold">Filters</h2>
              </div>

              {/* Filters Content */}
              <div className="px-6 py-6 space-y-6 overflow-y-auto max-h-[calc(100vh-180px)]">
                {/* City */}
                <div className="relative">
                  <label className="text-sm font-medium mb-3 block">City</label>
                  <Input 
                    type="text"
                    placeholder="Enter city name"
                    value={city}
                    onChange={(e) => handleCityChange(e.target.value)}
                    onFocus={() => city.length >= 2 && citySuggestions.length > 0 && setShowCitySuggestions(true)}
                    onBlur={() => setTimeout(() => setShowCitySuggestions(false), 200)}
                    className={cn(
                      "h-11",
                      theme === "dark" 
                        ? "bg-[#1A1A24] border-border/30" 
                        : "bg-white border-gray-200"
                    )}
                  />
                  
                  {/* Suggestions dropdown */}
                  {showCitySuggestions && citySuggestions.length > 0 && (
                    <div className={cn(
                      "absolute z-50 w-full mt-1 rounded-md shadow-lg border max-h-[200px] overflow-y-auto",
                      theme === "dark"
                        ? "bg-[#1A1A24] border-border/30"
                        : "bg-white border-gray-200"
                    )}>
                      {citySuggestions.map((suggestion, index) => (
                        <div
                          key={`${suggestion.city}-${suggestion.province}-${index}`}
                          onClick={() => handleCitySelect(suggestion.city, suggestion.province)}
                          className={cn(
                            "px-4 py-2 cursor-pointer transition-colors",
                            theme === "dark"
                              ? "hover:bg-[#2D2D3A] text-gray-200"
                              : "hover:bg-gray-100 text-gray-900"
                          )}
                        >
                          <div className="text-sm">
                            {suggestion.city}, {suggestion.province}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Distance Radius */}
                {cityCoordinates && (
                  <div>
                    <label className="text-sm font-medium mb-3 block">
                      Search Radius: {typeof distanceRadius === 'number' ? `${distanceRadius} km` : distanceRadius === 'provincial' ? `Province-wide (${cityCoordinates.province})` : 'National'}
                    </label>
                    <StandardSelect
                      value={distanceRadius.toString()} 
                      onValueChange={(value) => {
                        if (value === 'provincial' || value === 'national') {
                          setDistanceRadius(value);
                        } else {
                          setDistanceRadius(parseInt(value));
                        }
                      }}
                      options={[
                        { value: "25", label: "25 km" },
                        { value: "50", label: "50 km" },
                        { value: "75", label: "75 km" },
                        { value: "100", label: "100 km" },
                        { value: "150", label: "150 km" },
                        { value: "200", label: "200 km" },
                        { value: "500", label: "500 km" },
                        { value: "provincial", label: "Province-wide" },
                        { value: "national", label: "National" }
                      ]}
                    />
                  </div>
                )}

                {/* Price (CAD) */}
                <div>
                  <label className="text-sm font-medium mb-3 block">Price (CAD)</label>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Min</label>
                      <Input 
                        type="number"
                        placeholder="0"
                        value={priceMin}
                        onChange={(e) => setPriceMin(e.target.value)}
                        className={cn(
                          "h-11 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                          theme === "dark" 
                            ? "bg-[#1A1A24] border-border/30" 
                            : "bg-white border-gray-200"
                        )}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Max</label>
                      <Input 
                        type="number"
                        placeholder="Any"
                        value={priceMax}
                        onChange={(e) => setPriceMax(e.target.value)}
                        className={cn(
                          "h-11 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                          theme === "dark" 
                            ? "bg-[#1A1A24] border-border/30" 
                            : "bg-white border-gray-200"
                        )}
                      />
                    </div>
                  </div>
                </div>

                {/* Mileage (km) */}
                <div>
                  <label className="text-sm font-medium mb-3 block">Mileage (km)</label>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Min</label>
                      <Input 
                        type="number"
                        placeholder="0"
                        value={mileageMin}
                        onChange={(e) => setMileageMin(e.target.value)}
                        className={cn(
                          "h-11 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                          theme === "dark" 
                            ? "bg-[#1A1A24] border-border/30" 
                            : "bg-white border-gray-200"
                        )}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Max</label>
                      <Input 
                        type="number"
                        placeholder="Any"
                        value={mileageMax}
                        onChange={(e) => setMileageMax(e.target.value)}
                        className={cn(
                          "h-11 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                          theme === "dark" 
                            ? "bg-[#1A1A24] border-border/30" 
                            : "bg-white border-gray-200"
                        )}
                      />
                    </div>
                  </div>
                </div>

                {/* Year */}
                <div>
                  <label className="text-sm font-medium mb-3 block">Year</label>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Min</label>
                      <StandardSelect
                        value={yearMin}
                        onValueChange={setYearMin}
                        placeholder="Any"
                        contentClassName="max-h-[200px]"
                        options={[
                          { value: "Any", label: "Any" },
                          ...Array.from({ length: 27 }, (_, i) => 2026 - i).map(year => ({
                            value: year.toString(),
                            label: year.toString()
                          }))
                        ]}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Max</label>
                      <StandardSelect
                        value={yearMax}
                        onValueChange={setYearMax}
                        placeholder="Any"
                        contentClassName="max-h-[200px]"
                        options={[
                          { value: "Any", label: "Any" },
                          ...Array.from({ length: 27 }, (_, i) => 2026 - i).map(year => ({
                            value: year.toString(),
                            label: year.toString()
                          }))
                        ]}
                      />
                    </div>
                  </div>
                </div>

                {/* Make */}
                <div>
                  <label className="text-sm font-medium mb-3 block">Make</label>
                  <div className={cn(
                    "border rounded-lg p-3 space-y-2 max-h-[200px] overflow-y-auto",
                    theme === "dark" 
                      ? "bg-[#1A1A24] border-border/30" 
                      : "bg-white border-gray-200"
                  )}>
                    {makes.map((make) => (
                      <label key={make} className="flex items-center gap-3 cursor-pointer group">
                        <Checkbox
                          checked={selectedMake.includes(make)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedMake([...selectedMake, make]);
                            } else {
                              setSelectedMake(selectedMake.filter(m => m !== make));
                            }
                          }}
                        />
                        <span className="text-sm group-hover:text-primary transition-colors">
                          {make}
                        </span>
                      </label>
                    ))}
                  </div>
                  {selectedMake.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {selectedMake.map((make) => (
                        <Badge 
                          key={make}
                          variant="secondary" 
                          className="cursor-pointer"
                          onClick={() => setSelectedMake(selectedMake.filter(m => m !== make))}
                        >
                          {make}
                          <X className="w-3 h-3 ml-1" />
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                {/* Body Type */}
                <div>
                  <label className="text-sm font-medium mb-3 block">Body Type</label>
                  <StandardSelect
                    placeholder="Any"
                    options={[
                      { value: "Any", label: "Any" },
                      { value: "sedan", label: "Sedan" },
                      { value: "suv", label: "SUV" },
                      { value: "truck", label: "Truck" },
                      { value: "coupe", label: "Coupe" },
                      { value: "hatchback", label: "Hatchback" },
                      { value: "wagon", label: "Wagon" },
                      { value: "van", label: "Van" }
                    ]}
                  />
                </div>

                {/* Drivetrain */}
                <div>
                  <label className="text-sm font-medium mb-3 block">Drivetrain</label>
                  <StandardSelect
                    placeholder="Any"
                    options={[
                      { value: "Any", label: "Any" },
                      { value: "fwd", label: "Front-Wheel Drive" },
                      { value: "rwd", label: "Rear-Wheel Drive" },
                      { value: "awd", label: "All-Wheel Drive" },
                      { value: "4wd", label: "4-Wheel Drive" }
                    ]}
                  />
                </div>
              </div>

              {/* Footer Actions */}
              <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-border/30 bg-background space-y-3">
                <Button 
                  variant="outline" 
                  className="w-full h-11"
                  onClick={clearFilters}
                >
                  Reset
                </Button>
                <p className="text-xs text-center text-muted-foreground">
                  Click anywhere on the explore page to return to listings
                </p>
              </div>
            </SheetContent>
          </Sheet>

          {/* Filter Sidebar - Mobile/Tablet Modal - REMOVED */}

          {/* Vehicle Grid */}
          <div className="flex-1">
            {/* Sort & Results Count */}
            <div className="flex items-center justify-between mb-8">
              <p className="text-sm text-muted-foreground">
                Showing <span className="font-semibold text-foreground">{filteredVehicles.length}</span> vehicles
              </p>
              
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className={cn(
                  "h-11 w-[220px]",
                  theme === "dark" 
                    ? "bg-[#1A1A24] border-border/30" 
                    : "bg-white border-gray-200"
                )}>
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px] overflow-y-auto">
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="price-low">Price: Low to High</SelectItem>
                  <SelectItem value="price-high">Price: High to Low</SelectItem>
                  <SelectItem value="mileage-low">Lowest Kilometers</SelectItem>
                  <SelectItem value="mileage-high">Highest Kilometers</SelectItem>
                  <SelectItem value="year-new">Year: Newest</SelectItem>
                  <SelectItem value="year-old">Year: Oldest</SelectItem>
                  <SelectItem value="make-az">Make: A-Z</SelectItem>
                  <SelectItem value="make-za">Make: Z-A</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Grid */}
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
              </div>
            ) : (
              <div className="scale-in">
                {(() => {
                  // Convert filtered vehicles to VehicleView once at render boundary
                  const vehicleViews: VehicleView[] = filteredVehicles.map(v => ({
                    id: v.id,
                    make: v.make,
                    model: v.model,
                    year: v.year,
                    trim: v.trim,
                    price: v.price,
                    mileage: v.mileage,
                    body_style: v.fuelType, // Note: This mapping may need adjustment based on actual Vehicle type
                    fuel_type: v.fuelType,
                    transmission: v.transmission,
                    drivetrain: v.drivetrain,
                    city: v.city,
                    province: v.province,
                    postal_code: v.city, // Placeholder mapping
                    created_at: v.created_at,
                    images: v.images?.map(url => ({ image_url: url })),
                  }));

                  return viewMode === "grid" ? (
                    <VehicleGrid vehicles={vehicleViews} userCoordinates={cityCoordinates || userProfileLocation} />
                  ) : (
                    <ListingsListView vehicles={vehicleViews} userCoordinates={cityCoordinates || userProfileLocation} />
                  );
                })()}
              </div>
            )}
          </div>
        </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
