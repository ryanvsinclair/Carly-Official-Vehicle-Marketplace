"use client";

import { Heart, Eye, Calendar } from "lucide-react";
import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { VehicleDetailModal } from "@/components/vehicle-detail-modal";

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  price: number;
  image: string;
  mileage: number;
  transmission: string;
  fuelType: string;
  saved?: boolean;
}

interface VehicleCardProps {
  vehicle: Vehicle;
  index?: number;
}

export function VehicleCard({ vehicle, index = 0 }: VehicleCardProps) {
  const [saved, setSaved] = useState(vehicle.saved || false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  const handleSave = () => {
    setSaved(!saved);
  };

  return (
    <>
      <div
        className={cn(
          "group relative rounded-2xl overflow-hidden card-lift fade-up cursor-pointer",
          theme === "dark" ? "bg-card" : "bg-white"
        )}
        style={{
          animationDelay: `${index * 50}ms`,
        }}
        onClick={() => setModalOpen(true)}
      >
        {/* Vehicle Image */}
        <div className="relative aspect-[16/10] overflow-hidden">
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

          {/* Quick Actions - Appear on Hover */}
          <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleSave();
              }}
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
            <button
              onClick={(e) => {
                e.stopPropagation();
                setModalOpen(true);
              }}
              className={cn(
                "p-3 rounded-full backdrop-blur-xl transition-all duration-200 hover:scale-110 active:scale-95",
                theme === "dark"
                  ? "bg-secondary/80 text-foreground hover:bg-secondary"
                  : "bg-white/80 text-foreground hover:bg-white"
              )}
              aria-label="View details"
            >
              <Eye className="w-5 h-5" />
            </button>
          </div>

          {/* Price Tag */}
          <div className="absolute bottom-4 left-4 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0">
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

        {/* Card Content */}
        <div className="p-6 font-inter">
          <h3 className="text-2xl font-bold mb-2">
            {vehicle.year} {vehicle.make}
          </h3>
          <p className="text-xl text-muted-foreground mb-4">{vehicle.model}</p>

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
              <p className="font-medium">{vehicle.transmission}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                Fuel
              </p>
              <p className="font-medium">{vehicle.fuelType}</p>
            </div>
          </div>

          {/* CTA Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              // Handle test drive booking
            }}
            className="mt-6 w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-500 text-white font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
          >
            <Calendar className="w-4 h-4" />
            Schedule Test Drive
          </button>
        </div>

        {/* Gradient Border Effect */}
        <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 gradient-border pointer-events-none" />
      </div>

      <VehicleDetailModal
        vehicle={vehicle}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
