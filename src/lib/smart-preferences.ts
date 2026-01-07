export interface SmartPreferences {
  bodyTypes?: string[];
  fuelTypes?: string[];
  drivetrain?: string[];
  transmission?: string[];
  priceRange?: { min: number; max: number };
  mileageRange?: { min: number; max: number };
  preferNewer?: boolean;
  preferLowerMileage?: boolean;
  sellerType?: string;
  preferWarranty?: boolean;
  preferFullHistory?: boolean;
  preferRecentListings?: boolean;
  travelRadius?: string;
}

export interface ScoredVehicle {
  score: number;
  vehicle: any;
}

const WEIGHTS = {
  bodyType: 10,
  fuelType: 8,
  drivetrain: 6,
  transmission: 4,
  priceInRange: 6,
  mileageInRange: 6,
  preferNewer: 4,
  preferLowerMileage: 4,
  sellerType: 3,
  warranty: 3,
  fullHistory: 3,
  recentListing: 3,
  travelClose: 5,
  travelMedium: 3,
};

export function scoreVehicle(vehicle: any, preferences: SmartPreferences): number {
  let score = 0;

  // Body Type match
  if (preferences.bodyTypes && preferences.bodyTypes.length > 0) {
    if (preferences.bodyTypes.some(type => 
      vehicle.body_type?.toLowerCase().includes(type.toLowerCase())
    )) {
      score += WEIGHTS.bodyType;
    }
  }

  // Fuel Type match
  if (preferences.fuelTypes && preferences.fuelTypes.length > 0) {
    if (preferences.fuelTypes.some(type => 
      vehicle.fuel_type?.toLowerCase().includes(type.toLowerCase())
    )) {
      score += WEIGHTS.fuelType;
    }
  }

  // Drivetrain match
  if (preferences.drivetrain && preferences.drivetrain.length > 0) {
    if (preferences.drivetrain.some(type => 
      vehicle.drivetrain?.toLowerCase() === type.toLowerCase()
    )) {
      score += WEIGHTS.drivetrain;
    }
  }

  // Transmission match
  if (preferences.transmission && preferences.transmission.length > 0) {
    if (preferences.transmission.some(type => 
      vehicle.transmission?.toLowerCase().includes(type.toLowerCase())
    )) {
      score += WEIGHTS.transmission;
    }
  }

  // Price in preferred range
  if (preferences.priceRange) {
    const price = vehicle.price || 0;
    if (price >= preferences.priceRange.min && price <= preferences.priceRange.max) {
      score += WEIGHTS.priceInRange;
    }
  }

  // Mileage in preferred range
  if (preferences.mileageRange) {
    const mileage = vehicle.mileage || 0;
    if (mileage >= preferences.mileageRange.min && mileage <= preferences.mileageRange.max) {
      score += WEIGHTS.mileageInRange;
    }
  }

  // Prefer newer years
  if (preferences.preferNewer && vehicle.year) {
    const currentYear = new Date().getFullYear();
    const yearDiff = currentYear - vehicle.year;
    if (yearDiff <= 3) {
      score += WEIGHTS.preferNewer;
    }
  }

  // Prefer lower mileage
  if (preferences.preferLowerMileage && vehicle.mileage) {
    if (vehicle.mileage < 50000) {
      score += WEIGHTS.preferLowerMileage;
    }
  }

  // Seller type preference
  if (preferences.sellerType && preferences.sellerType !== "No Preference") {
    const isDealer = vehicle.is_dealer || false;
    if (
      (preferences.sellerType === "Dealers" && isDealer) ||
      (preferences.sellerType === "Private Sellers" && !isDealer)
    ) {
      score += WEIGHTS.sellerType;
    }
  }

  // Warranty preference
  if (preferences.preferWarranty && vehicle.warranty_available) {
    score += WEIGHTS.warranty;
  }

  // Full history preference
  if (preferences.preferFullHistory && vehicle.full_history) {
    score += WEIGHTS.fullHistory;
  }

  // Recent listings preference
  if (preferences.preferRecentListings && vehicle.created_at) {
    const createdDate = new Date(vehicle.created_at);
    const daysSinceListed = Math.floor(
      (Date.now() - createdDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (daysSinceListed <= 7) {
      score += WEIGHTS.recentListing;
    }
  }

  // Travel distance (simplified - real implementation would use actual distance calculation)
  if (preferences.travelRadius) {
    if (preferences.travelRadius === "short") {
      score += WEIGHTS.travelClose;
    } else if (preferences.travelRadius === "medium") {
      score += WEIGHTS.travelMedium;
    }
    // "anywhere" adds no bonus
  }

  return score;
}

export function rankVehiclesByPreferences(
  vehicles: any[],
  preferences: SmartPreferences | null
): any[] {
  if (!preferences || Object.keys(preferences).length === 0) {
    return vehicles;
  }

  const scoredVehicles = vehicles.map((vehicle) => ({
    vehicle,
    score: scoreVehicle(vehicle, preferences),
  }));

  scoredVehicles.sort((a, b) => b.score - a.score);

  return scoredVehicles.map((sv) => sv.vehicle);
}
