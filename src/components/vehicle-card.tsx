"use client";

import { Heart, Calendar, CheckCircle, Gauge, CalendarDays, MapPin, Trash2 } from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
// import { VehicleDetailModal } from "@/components/vehicle-detail-modal";
import ImageGalleryModal from "@/components/image-gallery-modal";
import { getVehicleTags } from "@/lib/vehicle-tags";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/components/ui/use-toast";

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  price: number;
  image: string;
  images?: string[];
  mileage: number;
  transmission: 'automatic' | 'manual' | 'cvt';
  drivetrain: 'fwd' | 'rwd' | 'awd' | '4wd';
  fuelType: string;
  condition?: string;
  sellerType?: 'consumer' | 'dealer';
  trim?: string;
  saved?: boolean;
  city?: string;
  province?: string;
  latitude?: number;
  longitude?: number;
  created_at?: string;
  owner_count?: number;
  accident_free?: boolean;
}

interface VehicleCardProps {
  vehicle: Vehicle;
  index?: number;
  showTrashIcon?: boolean;
  userCoordinates?: { lat: number; lon: number } | null;
}

// Track prefetched vehicle IDs per session
const prefetchedVehicles = new Set<string>();

export function VehicleCard({ vehicle, index = 0, showTrashIcon = false, userCoordinates }: VehicleCardProps) {
  const [saved, setSaved] = useState(vehicle.saved || false);
  const [imageLoaded, setImageLoaded] = useState(false);
  // const [modalOpen, setModalOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const prefetchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isHoveringImage, setIsHoveringImage] = useState(false);
  const [isHoveringContent, setIsHoveringContent] = useState(false);
  const [imageZoom, setImageZoom] = useState(1);
  const [isHoveringVerified, setIsHoveringVerified] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const { toast } = useToast();
  const [savingState, setSavingState] = useState(false);

  useEffect(() => {
    setMounted(true);
    checkSavedStatus();
  }, []);

  const checkSavedStatus = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      setSaved(false);
      return;
    }

    const { data, error } = await supabase
      .from("saved_vehicles")
      .select("id")
      .eq("user_id", user.id)
      .eq("listing_id", vehicle.id)
      .single();

    if (!error && data) {
      setSaved(true);
    }
  };

  const detectWhiteBorders = useCallback((img: HTMLImageElement) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return 1;

    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    ctx.drawImage(img, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;

    const isWhitePixel = (r: number, g: number, b: number) => {
      return r > 240 && g > 240 && b > 240;
    };

    // Check edges for white pixels
    let topWhite = 0;
    let bottomWhite = 0;
    let leftWhite = 0;
    let rightWhite = 0;

    // Check top edge
    for (let y = 0; y < canvas.height; y++) {
      let whiteCount = 0;
      for (let x = 0; x < canvas.width; x++) {
        const idx = (y * canvas.width + x) * 4;
        if (isWhitePixel(pixels[idx], pixels[idx + 1], pixels[idx + 2])) {
          whiteCount++;
        }
      }
      if (whiteCount / canvas.width > 0.8) {
        topWhite++;
      } else {
        break;
      }
    }

    // Check bottom edge
    for (let y = canvas.height - 1; y >= 0; y--) {
      let whiteCount = 0;
      for (let x = 0; x < canvas.width; x++) {
        const idx = (y * canvas.width + x) * 4;
        if (isWhitePixel(pixels[idx], pixels[idx + 1], pixels[idx + 2])) {
          whiteCount++;
        }
      }
      if (whiteCount / canvas.width > 0.8) {
        bottomWhite++;
      } else {
        break;
      }
    }

    // Check left edge
    for (let x = 0; x < canvas.width; x++) {
      let whiteCount = 0;
      for (let y = 0; y < canvas.height; y++) {
        const idx = (y * canvas.width + x) * 4;
        if (isWhitePixel(pixels[idx], pixels[idx + 1], pixels[idx + 2])) {
          whiteCount++;
        }
      }
      if (whiteCount / canvas.height > 0.8) {
        leftWhite++;
      } else {
        break;
      }
    }

    // Check right edge
    for (let x = canvas.width - 1; x >= 0; x--) {
      let whiteCount = 0;
      for (let y = 0; y < canvas.height; y++) {
        const idx = (y * canvas.width + x) * 4;
        if (isWhitePixel(pixels[idx], pixels[idx + 1], pixels[idx + 2])) {
          whiteCount++;
        }
      }
      if (whiteCount / canvas.height > 0.8) {
        rightWhite++;
      } else {
        break;
      }
    }

    // Calculate zoom needed to hide white borders
    const maxVerticalBorder = Math.max(topWhite, bottomWhite);
    const maxHorizontalBorder = Math.max(leftWhite, rightWhite);

    if (maxVerticalBorder === 0 && maxHorizontalBorder === 0) {
      return 1;
    }

    const verticalZoom = canvas.height / (canvas.height - maxVerticalBorder * 2);
    const horizontalZoom = canvas.width / (canvas.width - maxHorizontalBorder * 2);
    
    const requiredZoom = Math.max(verticalZoom, horizontalZoom);
    
    // Cap zoom at reasonable level to avoid over-zooming
    return Math.min(requiredZoom, 1.5);
  }, []);

  const handleImageLoad = useCallback(() => {
    setImageLoaded(true);
    if (imageRef.current) {
      const zoom = detectWhiteBorders(imageRef.current);
      setImageZoom(zoom);
    }
  }, [detectWhiteBorders]);

  const handlePrefetch = useCallback(() => {
    // Only prefetch once per session per vehicle
    if (prefetchedVehicles.has(vehicle.id)) return;

    // Check for reduced data mode
    if ('connection' in navigator) {
      const conn = (navigator as any).connection;
      if (conn?.saveData || conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') {
        return;
      }
    }

    // Debounce prefetch by 150ms to avoid incidental hovers
    prefetchTimeoutRef.current = setTimeout(() => {
      router.prefetch(`/vehicles/${vehicle.id}`);
      prefetchedVehicles.add(vehicle.id);
    }, 150);
  }, [vehicle.id, router]);

  const handleCancelPrefetch = useCallback(() => {
    if (prefetchTimeoutRef.current) {
      clearTimeout(prefetchTimeoutRef.current);
      prefetchTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (prefetchTimeoutRef.current) {
        clearTimeout(prefetchTimeoutRef.current);
      }
    };
  }, []);

  if (!mounted) {
    return null;
  }

  // Generate smart tags
  const vehicleTags = getVehicleTags({
    id: vehicle.id,
    price: vehicle.price,
    year: vehicle.year,
    mileage: vehicle.mileage,
    drivetrain: vehicle.drivetrain,
    fuel_type: vehicle.fuelType,
    owner_count: vehicle.owner_count,
    accident_free: vehicle.accident_free,
    created_at: vehicle.created_at || new Date().toISOString(),
    make: vehicle.make,
    model: vehicle.model
  });

  // Calculate distance if user location and vehicle coordinates are available
  let distance: number | null = null;
  if (
    userCoordinates && 
    vehicle.latitude && 
    vehicle.longitude
  ) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (vehicle.latitude - userCoordinates.lat) * Math.PI / 180;
    const dLon = (vehicle.longitude - userCoordinates.lon) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(userCoordinates.lat * Math.PI / 180) * Math.cos(vehicle.latitude * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    distance = R * c;
  }

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (savingState) return;

    // Check if user is logged in
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in to save vehicles",
        variant: "destructive",
      });
      return;
    }

    setSavingState(true);

    try {
      if (saved) {
        // Remove from saved vehicles
        const { error } = await supabase
          .from("saved_vehicles")
          .delete()
          .eq("user_id", user.id)
          .eq("listing_id", vehicle.id);

        if (error) throw error;

        setSaved(false);
        toast({
          title: "Removed from saved",
          description: "Vehicle removed from your saved vehicles",
        });
      } else {
        // Add to saved vehicles
        const { error } = await supabase
          .from("saved_vehicles")
          .insert({
            user_id: user.id,
            listing_id: vehicle.id,
          });

        if (error) throw error;

        setSaved(true);
        toast({
          title: "Saved",
          description: "Vehicle added to your garage",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update saved vehicles",
        variant: "destructive",
      });
      console.error("Error saving vehicle:", error);
    } finally {
      setSavingState(false);
    }
  };

  const handleImageClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setGalleryOpen(true);
  };

  return (
    <>
      <div
        className={cn(
          "group relative w-full rounded-xl overflow-hidden card-lift fade-up border border-gray-200 hover:border-blue-500 transition-colors duration-200",
          theme === "dark" ? "bg-card border-gray-800 hover:border-blue-500" : "bg-white border-gray-200 hover:border-blue-500"
        )}
        style={{
          animationDelay: `${index * 50}ms`,
        }}
        onMouseEnter={handlePrefetch}
        onMouseLeave={handleCancelPrefetch}
        onFocus={handlePrefetch}
        onBlur={handleCancelPrefetch}
      >
        {/* Vehicle Image - Click to view gallery */}
        <div 
          className="relative aspect-[4/3] overflow-hidden cursor-pointer"
          onClick={handleImageClick}
          onMouseEnter={() => setIsHoveringImage(true)}
          onMouseLeave={() => setIsHoveringImage(false)}
        >
          <img
            ref={imageRef}
            src={vehicle.image}
            alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
            className={cn(
              "w-full h-full object-cover object-center transition-all duration-500",
              "group-hover:scale-110",
              "min-w-full min-h-full",
              isHoveringImage && "blur-sm",
              imageLoaded ? "opacity-100" : "opacity-0"
            )}
            style={{ 
              objectFit: 'cover',
              transform: `scale(${imageZoom})`,
            }}
            onLoad={handleImageLoad}
            crossOrigin="anonymous"
          />

          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          {/* Hover Text Overlay - Image */}
          {isHoveringImage && !isHoveringVerified && (
            <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
              <span className="text-white text-sm font-medium tracking-wide">
                Expand photos
              </span>
            </div>
          )}

          {/* Seller Type Badge - Top Left - Always Visible */}
          {vehicle.sellerType && (
            <div 
              className="absolute top-4 left-4 z-10 group/verified"
              onMouseEnter={() => setIsHoveringVerified(true)}
              onMouseLeave={() => setIsHoveringVerified(false)}
            >
              <span className={cn(
                "px-3 py-1.5 rounded-full text-xs font-semibold tracking-wide flex items-center gap-1.5 cursor-help",
                vehicle.sellerType === 'dealer' 
                  ? 'bg-emerald-500 text-white'
                  : 'bg-emerald-500 text-white'
              )}>
                <CheckCircle className="w-3.5 h-3.5" />
                Verified
              </span>
              
              {/* Hover Drawer */}
              <div className={cn(
                "absolute top-full left-0 mt-2 w-72 rounded-lg p-4 shadow-2xl z-50",
                "opacity-0 invisible translate-y-2 group-hover/verified:opacity-100 group-hover/verified:visible group-hover/verified:translate-y-0",
                "transition-all duration-300 ease-out pointer-events-none",
                theme === 'dark' 
                  ? 'bg-[#1A1A24]/95 backdrop-blur-xl border border-white/10' 
                  : 'bg-white/95 backdrop-blur-xl border border-gray-200'
              )}>
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-white" />
                  </div>
                  <div className="space-y-2">
                    <h4 className={cn(
                      "font-semibold text-sm",
                      theme === 'dark' ? 'text-white' : 'text-gray-900'
                    )}>
                      Verified
                    </h4>
                    <p className={cn(
                      "text-xs leading-relaxed",
                      theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                    )}>
                      This vehicle includes a valid safety certificate and a Carfax report. Your transaction is protected.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Condition Badge - Bottom Right - Remove */}

          {/* Quick Actions - Remove Price Tag from here */}
          <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0">
            <button
              onClick={handleSave}
              className={cn(
                "p-3 rounded-full backdrop-blur-xl transition-all duration-200 hover:scale-110 active:scale-95",
                saved
                  ? "bg-red-500/90 text-white"
                  : theme === "dark"
                  ? "bg-secondary/80 text-foreground hover:bg-secondary"
                  : "bg-white/80 text-foreground hover:bg-white"
              )}
              aria-label={saved ? "Unsave vehicle" : "Save vehicle"}
            >
              {showTrashIcon ? (
                <Trash2 className="w-5 h-5" />
              ) : (
                <Heart className={cn("w-5 h-5", saved && "fill-current")} />
              )}
            </button>
          </div>
        </div>

        {/* Card Content - Click to view full listing */}
        <Link 
          href={`/vehicles/${vehicle.id}`} 
          className="relative block p-6 font-inter hover:bg-secondary/30 transition-colors"
          prefetch={false}
          onMouseEnter={() => setIsHoveringContent(true)}
          onMouseLeave={() => setIsHoveringContent(false)}
        >
          {/* Blur Overlay for Content */}
          {isHoveringContent && (
            <div className="absolute inset-0 backdrop-blur-sm bg-background/60 flex items-center justify-center z-10 rounded-b-2xl">
              <span className="text-foreground text-sm font-medium tracking-wide">
                Expand listing
              </span>
            </div>
          )}
          
          <h3 className="text-xl mb-1">
            {vehicle.year} {vehicle.make.charAt(0).toUpperCase() + vehicle.make.slice(1).toLowerCase()} {vehicle.model}
          </h3>
          
          {vehicle.trim && (
            <p className="text-sm text-muted-foreground mb-2">
              {vehicle.trim}
            </p>
          )}
          
          <p className="text-2xl mb-4">
            ${vehicle.price.toLocaleString()}
          </p>

          {/* Specs Row */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
            <div className="flex items-center gap-1.5">
              <Gauge className="w-4 h-4" />
              <span>{vehicle.mileage.toLocaleString()} km</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4" />
              <span>{vehicle.year}</span>
            </div>
          </div>

          {/* Smart Tags Row */}
          {vehicleTags.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              {vehicleTags.map((tag) => (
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
                  title={tag.reason}
                >
                  {tag.label}
                </span>
              ))}
            </div>
          )}

          {/* Location */}
          {(vehicle.city || vehicle.province) && (
            <>
              <div className="my-4 border-t border-border" />
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4" />
                <span>{vehicle.city}{vehicle.city && vehicle.province ? ', ' : ''}{vehicle.province}</span>
                {distance !== null && (
                  <span className="text-muted-foreground/60"> · {Math.round(distance)} km away</span>
                )}
              </div>
            </>
          )}
        </Link>

        {/* Gradient Border Effect */}
        <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 gradient-border pointer-events-none" />
      </div>

      {/* <VehicleDetailModal
        vehicle={vehicle}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      /> */}

      <ImageGalleryModal
        isOpen={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        images={vehicle.images || [vehicle.image]}
        vehicleTitle={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
      />
    </>
  );
}
