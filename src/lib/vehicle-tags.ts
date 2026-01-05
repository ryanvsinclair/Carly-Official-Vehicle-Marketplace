/**
 * Smart Tags for Vehicle Cards
 * 
 * Data-driven, deterministic tags that communicate real value to shoppers.
 * Each tag is based on objective criteria and helps buyers make informed decisions.
 */

export interface VehicleTag {
  id: string;
  label: string;
  reason: string;
  priority: number;
  category: 'price' | 'mileage' | 'freshness' | 'powertrain' | 'ownership';
}

export interface Vehicle {
  id: string;
  price?: number;
  year: number;
  mileage?: number;
  drivetrain?: string;
  fuel_type?: string;
  owner_count?: number;
  accident_free?: boolean;
  created_at: string;
  make: string;
  model: string;
}

interface SegmentData {
  medianPrice?: number;
  avgFuelEconomy?: number;
}

/**
 * Get the vehicle's age in years
 */
function getVehicleAge(year: number): number {
  const currentYear = new Date().getFullYear();
  return currentYear - year;
}

/**
 * Get days since listing
 */
function getDaysSinceListing(createdAt: string): number {
  const created = new Date(createdAt);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - created.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

/**
 * Price Value Tags
 * Compares vehicle price to segment median
 */
function getPriceTag(vehicle: Vehicle, segmentData?: SegmentData): VehicleTag | null {
  if (!vehicle.price || !segmentData?.medianPrice) {
    return null;
  }

  const { price } = vehicle;
  const median = segmentData.medianPrice;
  const percentDiff = ((price - median) / median) * 100;

  if (percentDiff <= -10) {
    return {
      id: 'great-price',
      label: 'Great Price',
      reason: `${Math.abs(Math.round(percentDiff))}% below market average`,
      priority: 1,
      category: 'price'
    };
  } else if (percentDiff >= 10) {
    return {
      id: 'above-market',
      label: 'Above Market',
      reason: `${Math.round(percentDiff)}% above market average`,
      priority: 2,
      category: 'price'
    };
  } else {
    return {
      id: 'fair-price',
      label: 'Fair Price',
      reason: 'Within 10% of market average',
      priority: 3,
      category: 'price'
    };
  }
}

/**
 * Mileage Tags
 * Based on typical annual mileage (15k-25k km/year)
 */
function getMileageTag(vehicle: Vehicle): VehicleTag | null {
  if (!vehicle.mileage) {
    return null;
  }

  const age = getVehicleAge(vehicle.year);
  const { mileage } = vehicle;

  const lowThreshold = age * 15000;
  const highThreshold = age * 25000;

  if (mileage <= lowThreshold) {
    return {
      id: 'low-km',
      label: 'Low KM',
      reason: `${mileage.toLocaleString()} km (${Math.round(mileage / age).toLocaleString()} km/year)`,
      priority: 5,
      category: 'mileage'
    };
  } else if (mileage >= highThreshold) {
    return {
      id: 'high-km',
      label: 'High KM',
      reason: `${mileage.toLocaleString()} km (${Math.round(mileage / age).toLocaleString()} km/year)`,
      priority: 6,
      category: 'mileage'
    };
  }

  return null;
}

/**
 * Freshness Tags
 * Indicates recent listings or long-listed vehicles
 */
function getFreshnessTag(vehicle: Vehicle): VehicleTag | null {
  const daysSince = getDaysSinceListing(vehicle.created_at);

  if (daysSince <= 7) {
    return {
      id: 'new-arrival',
      label: 'New Arrival',
      reason: `Listed ${daysSince} ${daysSince === 1 ? 'day' : 'days'} ago`,
      priority: 7,
      category: 'freshness'
    };
  } else if (daysSince >= 45) {
    return {
      id: 'long-listed',
      label: 'Long Listed',
      reason: `Listed ${daysSince} days ago`,
      priority: 8,
      category: 'freshness'
    };
  }

  return null;
}

/**
 * Powertrain Tags
 * Highlights relevant drivetrain and fuel efficiency features
 */
function getPowertrainTags(vehicle: Vehicle, segmentData?: SegmentData): VehicleTag[] {
  const tags: VehicleTag[] = [];

  // AWD/4WD Tag
  if (vehicle.drivetrain?.toLowerCase().includes('awd') || 
      vehicle.drivetrain?.toLowerCase().includes('4wd')) {
    tags.push({
      id: 'awd-4wd',
      label: vehicle.drivetrain.toUpperCase(),
      reason: 'All-wheel or four-wheel drive capability',
      priority: 9,
      category: 'powertrain'
    });
  }

  // Electric/Hybrid Tag
  const fuelType = vehicle.fuel_type?.toLowerCase() || '';
  if (fuelType.includes('electric') && !fuelType.includes('hybrid')) {
    tags.push({
      id: 'electric',
      label: 'Electric',
      reason: 'Zero emissions, electric powertrain',
      priority: 10,
      category: 'powertrain'
    });
  } else if (fuelType.includes('hybrid')) {
    tags.push({
      id: 'hybrid',
      label: 'Hybrid',
      reason: 'Hybrid electric powertrain',
      priority: 11,
      category: 'powertrain'
    });
  }

  return tags;
}

/**
 * Ownership & Risk Tags
 * Indicates verified ownership history and accident status
 */
function getOwnershipTags(vehicle: Vehicle): VehicleTag[] {
  const tags: VehicleTag[] = [];

  if (vehicle.owner_count === 1) {
    tags.push({
      id: 'one-owner',
      label: 'One Owner',
      reason: 'Single previous owner',
      priority: 4,
      category: 'ownership'
    });
  }

  if (vehicle.accident_free === true) {
    tags.push({
      id: 'no-accidents',
      label: 'No Accidents Reported',
      reason: 'Clean accident history',
      priority: 4,
      category: 'ownership'
    });
  }

  return tags;
}

/**
 * Main function: Generate smart tags for a vehicle
 * 
 * @param vehicle - The vehicle data
 * @param segmentData - Optional segment comparison data
 * @returns Array of up to 3 tags, prioritized
 */
export function getVehicleTags(
  vehicle: Vehicle,
  segmentData?: SegmentData
): VehicleTag[] {
  const allTags: VehicleTag[] = [];

  // Collect all qualifying tags
  const priceTag = getPriceTag(vehicle, segmentData);
  if (priceTag) allTags.push(priceTag);

  const ownershipTags = getOwnershipTags(vehicle);
  allTags.push(...ownershipTags);

  const mileageTag = getMileageTag(vehicle);
  if (mileageTag) allTags.push(mileageTag);

  const freshnessTag = getFreshnessTag(vehicle);
  if (freshnessTag) allTags.push(freshnessTag);

  const powertrainTags = getPowertrainTags(vehicle, segmentData);
  allTags.push(...powertrainTags);

  // Sort by priority (lower number = higher priority)
  allTags.sort((a, b) => a.priority - b.priority);

  // Return top 3 tags
  return allTags.slice(0, 3);
}
