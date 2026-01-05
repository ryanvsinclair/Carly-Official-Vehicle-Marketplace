"use client";

import { VehicleCard, type Vehicle } from "@/components/vehicle-card";
import { VehicleView } from "@/types/vehicle-view";

interface VehicleGridProps {
  vehicles: VehicleView[];
  userCoordinates?: { lat: number; lon: number } | null;
}

export function VehicleGrid({ vehicles, userCoordinates }: VehicleGridProps) {
  // Convert VehicleView to Vehicle for VehicleCard
  const vehiclesForCard: Vehicle[] = vehicles.map(v => ({
    id: v.id,
    make: v.make,
    model: v.model,
    year: v.year,
    price: v.price,
    image: v.images?.[0]?.image_url || "",
    images: v.images?.map(img => img.image_url),
    mileage: v.mileage,
    transmission: (v.transmission || 'automatic') as 'automatic' | 'manual' | 'cvt',
    drivetrain: (v.drivetrain || 'fwd') as 'fwd' | 'rwd' | 'awd' | '4wd',
    fuelType: v.fuel_type || "",
    trim: v.trim || undefined,
    city: v.city || undefined,
    province: v.province || undefined,
    created_at: v.created_at || undefined,
  }));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
      {vehiclesForCard.map((vehicle, index) => (
        <VehicleCard key={vehicle.id} vehicle={vehicle} index={index} userCoordinates={userCoordinates} />
      ))}
    </div>
  );
}
