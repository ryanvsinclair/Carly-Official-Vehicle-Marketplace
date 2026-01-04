"use client";

import { Heart, Calendar } from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
// import { VehicleDetailModal } from "@/components/vehicle-detail-modal";
import ImageGalleryModal from "@/components/image-gallery-modal";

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
}

interface VehicleCardProps {
  vehicle: Vehicle;
  index?: number;
}

// Track prefetched vehicle IDs per session
const prefetchedVehicles = new Set<string>();

export function VehicleCard({ vehicle, index = 0 }: VehicleCardProps) {
  const [saved, setSaved] = useState(vehicle.saved || false);
  const [imageLoaded, setImageLoaded] = useState(false);
  // const [modalOpen, setModalOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const prefetchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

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

  const handleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSaved(!saved);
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
          "group relative rounded-2xl overflow-hidden card-lift fade-up",
          theme === "dark" ? "bg-card" : "bg-white"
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
          className="relative aspect-[16/10] overflow-hidden cursor-pointer"
          onClick={handleImageClick}
        >
          <img
            src={vehicle.image}
            alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
            className={cn(
              "w-full h-full object-cover transition-all duration-500",
              "group-hover:scale-110",
              imageLoaded ? "opacity-100" : "opacity-0"
            )}
            onLoad={() => setImageLoaded(true)}
          />

          {/* Gradient Overlay on Hover */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          {/* Seller Type Badge - Top Left - Show on Hover */}
          {vehicle.sellerType && (
            <div className="absolute top-4 left-4 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <span className={cn(
                "px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide backdrop-blur-sm",
                vehicle.sellerType === 'dealer' 
                  ? 'bg-indigo-500/90 text-white'
                  : 'bg-emerald-500/90 text-white'
              )}>
                {vehicle.sellerType === 'dealer' ? 'Dealer' : 'Private'}
              </span>
            </div>
          )}

          {/* Condition Badge - Bottom Right - Show on Hover */}
          {vehicle.condition && (
            <div className="absolute bottom-4 right-4 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <span className={cn(
                "px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide backdrop-blur-sm",
                vehicle.condition === 'new' 
                  ? 'bg-blue-500/90 text-white'
                  : vehicle.condition === 'cpo'
                  ? 'bg-purple-500/90 text-white'
                  : 'bg-zinc-500/90 text-white'
              )}>
                {vehicle.condition === 'new' ? 'New' : vehicle.condition === 'cpo' ? 'CPO' : 'Used'}
              </span>
            </div>
          )}

          {/* Quick Actions - Appear on Hover */}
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
              <Heart className={cn("w-5 h-5", saved && "fill-current")} />
            </button>
          </div>

          {/* Price Tag - Always Visible */}
          <div className="absolute bottom-4 left-4 z-10">
            <div className={cn(
              "px-4 py-2 rounded-full backdrop-blur-xl font-bold font-inter",
              theme === "dark" ? "bg-secondary/80" : "bg-white/80"
            )}>
              <span className="gradient-text text-lg">
                ${vehicle.price.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Card Content - Click to view full listing */}
        <Link 
          href={`/vehicles/${vehicle.id}`} 
          className="block p-6 font-inter hover:bg-secondary/30 transition-colors"
          prefetch={false}
        >
          <h3 className="text-2xl font-bold mb-2">
            {vehicle.year} {vehicle.make}
          </h3>
          <p className="text-xl text-muted-foreground mb-1">{vehicle.model}</p>
          {vehicle.trim && (
            <p className="text-sm text-muted-foreground/70 mb-3">{vehicle.trim}</p>
          )}

          {/* Specs Grid */}
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/50">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                Kilometers
              </p>
              <p className="font-medium">{vehicle.mileage.toLocaleString()} km</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                Trans
              </p>
              <p className="font-medium">{vehicle.transmission.charAt(0).toUpperCase() + vehicle.transmission.slice(1)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                Fuel
              </p>
              <p className="font-medium">{vehicle.fuelType.charAt(0).toUpperCase() + vehicle.fuelType.slice(1)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                Drivetrain
              </p>
              <p className="font-medium">{vehicle.drivetrain.toUpperCase()}</p>
            </div>
          </div>

          {/* CTA Button */}
          <div className="mt-6 w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 text-white font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2">
            <Calendar className="w-4 h-4" />
            View Full Details
          </div>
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
