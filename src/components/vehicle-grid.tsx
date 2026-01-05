"use client";

import { VehicleCard, type Vehicle } from "@/components/vehicle-card";

interface VehicleGridProps {
  vehicles: Vehicle[];
  userCoordinates?: { lat: number; lon: number } | null;
}

export function VehicleGrid({ vehicles, userCoordinates }: VehicleGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
      {vehicles.map((vehicle, index) => (
        <VehicleCard key={vehicle.id} vehicle={vehicle} index={index} userCoordinates={userCoordinates} />
      ))}
    </div>
  );
}
