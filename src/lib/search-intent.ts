// Single source of truth for search intent
export type SearchIntent = {
  freeText?: string
  year?: number
  make?: string
  model?: string
  trim?: string
  bodyType?: "truck" | "suv" | "sedan" | "coupe" | "hatchback"
  drivetrain?: ("awd" | "4wd" | "fwd" | "rwd")[]
  transmission?: ("automatic" | "manual" | "cvt")[]
  fuelType?: ("gas" | "electric" | "hybrid")[]
  minPrice?: number
  maxPrice?: number
  maxMileage?: number
}
