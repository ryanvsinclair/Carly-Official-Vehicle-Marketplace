// UI-facing vehicle view type
// Represents what the Explore UI consumes, not a DB row

export type VehicleView = {
  id: string;
  
  // Core vehicle info
  make: string;
  model: string;
  year: number;
  trim?: string | null;
  
  // Pricing
  price: number;
  payment_estimate?: {
    monthly_payment: number;
  } | null;
  
  // Specs
  mileage: number;
  body_style?: string | null;
  fuel_type?: string | null;
  transmission?: string | null;
  drivetrain?: string | null;
  drivetrain_description?: string | null;
  
  // Location
  city?: string | null;
  province?: string | null;
  country?: string | null;
  postal_code?: string | null;
  
  // Additional fields
  color?: string | null;
  description?: string | null;
  verification_status?: string | null;
  
  // Metadata
  created_at?: string | null;
  
  // Images
  images?: Array<{ image_url: string }>;
};
