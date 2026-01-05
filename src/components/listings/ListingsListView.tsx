import { Database } from "@/types/supabase";
import { MapPin, Heart, Share2, Gauge, Fuel, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getVehicleTags } from "@/lib/vehicle-tags";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Listing = Database["public"]["Tables"]["listings"]["Row"];

interface ListingsListViewProps {
  vehicles: Listing[];
  userCoordinates?: { lat: number; lon: number } | null;
}

export function ListingsListView({ vehicles, userCoordinates }: ListingsListViewProps) {
  const [savedVehicles, setSavedVehicles] = useState<Set<string>>(new Set());
  const [hoveringImage, setHoveringImage] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const router = useRouter();
  
  useEffect(() => {
    // Get current user
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
    });
  }, []);
  
  useEffect(() => {
    // Load saved vehicles for user
    if (user) {
      loadSavedVehicles();
    }
  }, [user, vehicles]);
  
  const loadSavedVehicles = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from("saved_vehicles")
      .select("listing_id")
      .eq("user_id", user.id);
    
    if (!error && data) {
      setSavedVehicles(new Set(data.map(sv => sv.listing_id)));
    }
  };
  
  const toggleSave = async (vehicleId: string) => {
    if (!user) {
      // TODO: Show login modal
      return;
    }
    
    const isSaved = savedVehicles.has(vehicleId);
    
    if (isSaved) {
      // Remove from saved
      const { error } = await supabase
        .from("saved_vehicles")
        .delete()
        .eq("user_id", user.id)
        .eq("listing_id", vehicleId);
      
      if (!error) {
        setSavedVehicles(prev => {
          const newSet = new Set(prev);
          newSet.delete(vehicleId);
          return newSet;
        });
      }
    } else {
      // Add to saved
      const { error } = await supabase
        .from("saved_vehicles")
        .insert({
          user_id: user.id,
          listing_id: vehicleId
        });
      
      if (!error) {
        setSavedVehicles(prev => new Set(prev).add(vehicleId));
      }
    }
  };

  const handleShare = async (vehicle: Listing) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
          text: `Check out this ${vehicle.year} ${vehicle.make} ${vehicle.model}`,
          url: window.location.href,
        });
      } catch (err) {
        console.log('Error sharing:', err);
      }
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  return (
    <div className="space-y-4">
      {vehicles.map((vehicle) => {
        const tags = getVehicleTags(vehicle);
        const isSaved = savedVehicles.has(vehicle.id);
        const isHoveringImage = hoveringImage === vehicle.id;
        
        // Calculate distance if user location and vehicle coordinates are available
        let distance: number | null = null;
        if (
          userCoordinates && 
          vehicle.latitude && 
          vehicle.longitude
        ) {
          distance = calculateDistance(
            userCoordinates.lat,
            userCoordinates.lon,
            vehicle.latitude,
            vehicle.longitude
          );
        }
        
        return (
        <div
          key={vehicle.id}
          className={cn(
            "group relative overflow-hidden rounded-2xl border transition-all duration-300 p-6",
            "bg-white/40 dark:bg-white/5 backdrop-blur-sm",
            "border-zinc-300/50 dark:border-white/10 hover:border-blue-500 hover:shadow-[0_0_20px_rgba(59,130,246,0.3)]"
          )}
        >
          <div className="flex gap-6">
            {/* Image */}
            <div 
              className="relative w-72 h-48 rounded-xl overflow-hidden flex-shrink-0 cursor-pointer"
              onMouseEnter={() => setHoveringImage(vehicle.id)}
              onMouseLeave={() => setHoveringImage(null)}
              onClick={() => router.push(`/vehicles/${vehicle.id}`)}
            >
              <img
                src={vehicle.images?.[0] || "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&q=80"}
                alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
                className={cn(
                  "w-full h-full object-cover transition-all duration-300",
                  isHoveringImage && "blur-sm scale-110"
                )}
              />
              {isHoveringImage && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <span className="text-white font-medium text-lg">Expand Photos</span>
                </div>
              )}
            </div>

            {/* Content */}
            <div 
              className="flex-1 min-w-0 flex flex-col relative cursor-pointer"
              onClick={() => router.push(`/vehicles/${vehicle.id}`)}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-2xl font-light text-zinc-900 dark:text-zinc-100">
                      {vehicle.year} <span className="capitalize">{vehicle.make?.toLowerCase()}</span> {vehicle.model}
                    </h3>
                    {vehicle.verification_status === 'verified' && (
                      <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 text-xs px-2 py-0.5">
                        Verified
                      </Badge>
                    )}
                  </div>
                  {vehicle.trim && (
                    <p className="text-base text-muted-foreground mb-3">{vehicle.trim}</p>
                  )}
                  
                  {/* Smart Tags */}
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {tags.map((tag) => (
                        <span
                          key={tag.id}
                          className={cn(
                            "px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-help",
                            tag.category === 'price' && tag.id === 'great-price' && "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400",
                            tag.category === 'price' && tag.id === 'fair-price' && "bg-blue-500/20 text-blue-600 dark:text-blue-400",
                            tag.category === 'price' && tag.id === 'above-market' && "bg-orange-500/20 text-orange-600 dark:text-orange-400",
                            tag.category === 'mileage' && tag.id === 'low-km' && "bg-green-500/20 text-green-600 dark:text-green-400",
                            tag.category === 'mileage' && tag.id === 'high-km' && "bg-amber-500/20 text-amber-600 dark:text-amber-400",
                            tag.category === 'freshness' && tag.id === 'new-arrival' && "bg-violet-500/20 text-violet-600 dark:text-violet-400",
                            tag.category === 'freshness' && tag.id === 'long-listed' && "bg-slate-500/20 text-slate-600 dark:text-slate-400",
                            tag.category === 'powertrain' && "bg-indigo-500/20 text-indigo-600 dark:text-indigo-400",
                            tag.category === 'ownership' && "bg-cyan-500/20 text-cyan-600 dark:text-cyan-400"
                          )}
                          title={tag.description}
                        >
                          {tag.label}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Vehicle Specs */}
                  <div className="flex flex-wrap gap-4 text-sm text-zinc-800 dark:text-zinc-200">
                    {vehicle.city && vehicle.province && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-4 h-4" />
                        <span>{vehicle.city}, {vehicle.province}</span>
                        {distance !== null && (
                          <span className="text-muted-foreground">· {Math.round(distance)} km away</span>
                        )}
                      </div>
                    )}
                    <div className="flex items-center gap-1.5">
                      <Gauge className="w-4 h-4" />
                      <span className="font-medium">{vehicle.mileage ? Math.round(vehicle.mileage * 1.60934).toLocaleString() : 0}</span>
                      <span>km</span>
                    </div>
                    {vehicle.body_style && (
                      <div className="flex items-center gap-1.5">
                        <span>{vehicle.body_style}</span>
                      </div>
                    )}
                    {vehicle.fuel_type && (
                      <div className="flex items-center gap-1.5">
                        <Fuel className="w-4 h-4" />
                        <span>{vehicle.fuel_type}</span>
                      </div>
                    )}
                    {vehicle.transmission && (
                      <div className="flex items-center gap-1.5">
                        <Settings className="w-4 h-4" />
                        <span>{vehicle.transmission.charAt(0).toUpperCase() + vehicle.transmission.slice(1).toLowerCase()}</span>
                      </div>
                    )}
                    {vehicle.drivetrain && (
                      <div className="flex items-center gap-1.5">
                        <span>{vehicle.drivetrain.toUpperCase()}</span>
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Price */}
                <div className="text-right ml-6">
                  <p className="text-3xl font-light text-zinc-900 dark:text-zinc-200">
                    ${vehicle.price.toLocaleString()}
                  </p>
                  {vehicle.payment_estimate && (
                    <p className="text-xs text-blue-400 mt-1">
                      ${vehicle.payment_estimate.monthly_payment}/mo
                    </p>
                  )}
                </div>
              </div>
              
              {/* Action Buttons - Bottom Right */}
              <div className="absolute bottom-0 right-0 flex gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSave(vehicle.id);
                  }}
                  className={cn(
                    "p-3 rounded-full backdrop-blur-xl transition-all duration-200 hover:scale-110",
                    isSaved
                      ? "bg-red-500/90 text-white"
                      : "bg-zinc-200/50 dark:bg-white/10 text-zinc-700 dark:text-zinc-400 hover:bg-zinc-300/50 dark:hover:bg-white/20"
                  )}
                >
                  <Heart className={cn("w-5 h-5", isSaved && "fill-current")} />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleShare(vehicle);
                  }}
                  className="p-3 rounded-full backdrop-blur-xl bg-zinc-200/50 dark:bg-white/10 text-zinc-700 dark:text-zinc-400 hover:bg-zinc-300/50 dark:hover:bg-white/20 transition-all duration-200 hover:scale-110"
                >
                  <Share2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
        );
      })}
    </div>
  );
}
