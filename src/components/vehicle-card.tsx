"use client";

import { Heart, Calendar, CheckCircle, Gauge, CalendarDays, MapPin, Trash2, User, Store } from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import ImageGalleryModal from "@/components/image-gallery-modal";
import { getVehicleTags } from "@/lib/vehicle-tags";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/components/ui/use-toast";
import { themes } from "@/lib/themes";
import { AutoTrimmedImage } from "@/components/auto-trimmed-image";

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
  dealerName?: string;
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

  const currentTheme = theme === 'dark' ? themes.dark : themes.light;

  return (
    <>
      <div
        className="group relative w-full rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 card-lift fade-up"
        style={{
          animationDelay: `${index * 50}ms`,
          backgroundColor: currentTheme.bg.card,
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
          <AutoTrimmedImage
            src={vehicle.image}
            alt={`${vehicle.year} ${vehicle.make.charAt(0).toUpperCase() + vehicle.make.slice(1).toLowerCase()} ${vehicle.model}`}
            className={cn(
              "w-full h-full object-cover object-center transition-all duration-500",
              "group-hover:scale-105",
              "min-w-full min-h-full",
              imageLoaded ? "opacity-100" : "opacity-0"
            )}
            style={{ 
              objectFit: 'cover',
              transform: `scale(${imageZoom})`,
            }}
          />

          {/* Hover Text Overlay - Image */}
          {isHoveringImage && !isHoveringVerified && (
            <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none bg-black/30">
              <span className="text-white text-sm font-medium tracking-wide">
                View Photos
              </span>
            </div>
          )}

          {/* Smart Tags - Top Left */}
          {vehicleTags.length > 0 && (
            <div className="absolute top-3 left-3 z-10 flex gap-2 flex-wrap">
              {vehicleTags.slice(0, 2).map((tag) => (
                <span
                  key={tag.id}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-help",
                    tag.category === 'price' && tag.id === 'great-price' && "bg-emerald-500/95 text-white",
                    tag.category === 'price' && tag.id === 'fair-price' && "bg-blue-500/95 text-white",
                    tag.category === 'price' && tag.id === 'above-market' && "bg-orange-500/95 text-white",
                    tag.category === 'mileage' && tag.id === 'low-km' && "bg-green-500/95 text-white",
                    tag.category === 'mileage' && tag.id === 'high-km' && "bg-amber-500/95 text-white",
                    tag.category === 'freshness' && tag.id === 'new-arrival' && "bg-yellow-500/95 text-white",
                    tag.category === 'freshness' && tag.id === 'long-listed' && "bg-slate-500/95 text-white",
                    tag.category === 'powertrain' && "bg-red-500/95 text-white",
                    tag.category === 'ownership' && "bg-cyan-500/95 text-white"
                  )}
                  title={tag.reason}
                >
                  {tag.label}
                </span>
              ))}
            </div>
          )}

          {/* Verified Badge - Top Right */}
          {vehicle.sellerType && (
            <div 
              className="absolute top-3 right-3 z-10 group/verified"
              onMouseEnter={() => setIsHoveringVerified(true)}
              onMouseLeave={() => setIsHoveringVerified(false)}
            >
              <div className="w-8 h-8 rounded-full bg-emerald-500 text-white shadow-md flex items-center justify-center cursor-help">
                <CheckCircle className="w-5 h-5" />
              </div>
              
              {/* Hover Drawer */}
              <div className={cn(
                "absolute top-full right-0 mt-2 w-64 rounded-lg p-3 shadow-2xl z-50",
                "opacity-0 invisible translate-y-2 group-hover/verified:opacity-100 group-hover/verified:visible group-hover/verified:translate-y-0",
                "transition-all duration-300 ease-out pointer-events-none"
              )}
              style={{
                backgroundColor: currentTheme.bg.card,
                borderWidth: '1px',
                borderColor: currentTheme.border.default,
              }}>
                <div className="flex items-start gap-2">
                  <div className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center">
                    <CheckCircle className="w-4 h-4 text-white" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-semibold text-xs" style={{ color: currentTheme.text.primary }}>
                      Verified
                    </h4>
                    <p className="text-xs leading-relaxed" style={{ color: currentTheme.text.secondary }}>
                      This vehicle includes a valid safety certificate and a Carfax report.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Quick Actions - Save Button */}
          <div className="absolute bottom-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300">
            <button
              onClick={handleSave}
              className={cn(
                "p-2 rounded-full backdrop-blur-xl transition-all duration-200 hover:scale-110 active:scale-95 shadow-lg",
                saved
                  ? "bg-red-500/90 text-white"
                  : "bg-white/90 text-gray-700"
              )}
              aria-label={saved ? "Unsave vehicle" : "Save vehicle"}
            >
              {showTrashIcon ? (
                <Trash2 className="w-4 h-4" />
              ) : (
                <Heart className={cn("w-4 h-4", saved && "fill-current")} />
              )}
            </button>
          </div>
        </div>

        {/* Card Content - Click to view full listing */}
        <Link 
          href={`/vehicles/${vehicle.id}`} 
          className="relative block p-4"
          prefetch={false}
          onMouseEnter={() => setIsHoveringContent(true)}
          onMouseLeave={() => setIsHoveringContent(false)}
        >
          {/* Blur Overlay for Content */}
          {isHoveringContent && (
            <div className="absolute inset-0 backdrop-blur-sm flex items-center justify-center z-10 rounded-b-lg"
            style={{ backgroundColor: `${currentTheme.bg.card}99` }}>
              <span className="text-sm font-medium tracking-wide" style={{ color: currentTheme.text.primary }}>
                View details
              </span>
            </div>
          )}
          
          <div className="flex items-start justify-between mb-2">
            <div>
              <h3 className="text-lg font-light" style={{ color: currentTheme.text.primary }}>
                {vehicle.year} {vehicle.make.charAt(0).toUpperCase() + vehicle.make.slice(1).toLowerCase()} {vehicle.model}
              </h3>
              {vehicle.trim && (
                <p className="text-sm mt-1" style={{ color: currentTheme.text.secondary }}>
                  {vehicle.trim}
                </p>
              )}
            </div>
            
            <p className="text-lg font-bold" style={{ color: currentTheme.text.primary }}>
              ${vehicle.price.toLocaleString()}
            </p>
          </div>

          {/* Specs Row */}
          <div className="flex items-center gap-4 text-sm mb-3" style={{ color: currentTheme.text.secondary }}>
            <div className="flex items-center gap-1">
              <span className="uppercase">{vehicle.drivetrain}</span>
            </div>
            <span>·</span>
            <div className="flex items-center gap-1">
              <span>{vehicle.mileage.toLocaleString()} km</span>
            </div>
            <span>·</span>
            <div className="flex items-center gap-1">
              <span className="capitalize">{vehicle.transmission}</span>
            </div>
          </div>

          {/* Location */}
          {(vehicle.city || vehicle.province) && (
            <div className="flex items-center gap-1 text-sm mb-3" style={{ color: currentTheme.text.secondary }}>
              <MapPin className="w-3.5 h-3.5" />
              <span>{vehicle.city}{vehicle.city && vehicle.province ? ', ' : ''}{vehicle.province}</span>
            </div>
          )}

          <div className="w-full h-px mb-3" style={{ backgroundColor: currentTheme.text.secondary, opacity: 0.2 }}></div>

          {/* Seller Info */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-base" style={{ color: currentTheme.text.secondary }}>
              {vehicle.sellerType === 'dealer' ? (
                <>
                  <Store className="w-5 h-5" />
                  <span>{vehicle.dealerName || 'Dealer'}</span>
                </>
              ) : (
                <>
                  <User className="w-5 h-5" />
                  <span>Private</span>
                </>
              )}
            </div>
            <button 
              className="text-base font-semibold flex items-center gap-1"
              style={{ color: currentTheme.text.primary }}
            >
              View details
              <span>›</span>
            </button>
          </div>
        </Link>
      </div>

      <ImageGalleryModal
        isOpen={galleryOpen}
        onClose={() => setGalleryOpen(false)}
        images={vehicle.images || [vehicle.image]}
        vehicleTitle={`${vehicle.year} ${vehicle.make.charAt(0).toUpperCase() + vehicle.make.slice(1).toLowerCase()} ${vehicle.model}`}
      />
    </>
  );
}
