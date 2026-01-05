import { SearchIntent } from "./search-intent"

// Normalization maps
const DRIVETRAIN_MAP: Record<string, "awd" | "4wd" | "fwd" | "rwd"> = {
  "awd": "awd",
  "all wheel drive": "awd",
  "all wheel": "awd",
  "all-wheel": "awd",
  "4wd": "4wd",
  "4x4": "4wd",
  "four wheel drive": "4wd",
  "fwd": "fwd",
  "front wheel drive": "fwd",
  "front-wheel": "fwd",
  "rwd": "rwd",
  "rear wheel drive": "rwd",
  "rear-wheel": "rwd"
}

const TRANSMISSION_MAP: Record<string, "automatic" | "manual" | "cvt"> = {
  "automatic": "automatic",
  "auto": "automatic",
  "manual": "manual",
  "stick": "manual",
  "stick shift": "manual",
  "cvt": "cvt"
}

const FUEL_TYPE_MAP: Record<string, "gas" | "electric" | "hybrid"> = {
  "gas": "gas",
  "gasoline": "gas",
  "petrol": "gas",
  "electric": "electric",
  "ev": "electric",
  "hybrid": "hybrid"
}

const BODY_TYPE_MAP: Record<string, "truck" | "suv" | "sedan" | "coupe" | "hatchback"> = {
  "truck": "truck",
  "pickup": "truck",
  "suv": "suv",
  "crossover": "suv",
  "sedan": "sedan",
  "coupe": "coupe",
  "hatchback": "hatchback"
}

const MILEAGE_KEYWORDS: Record<string, number> = {
  "low km": 50000,
  "low kilometers": 50000
}

/**
 * Deterministic rule-based parser that extracts structured data from free text
 * Do not guess - only extract what's clearly identifiable
 */
export function parseSearchIntent(query: string): SearchIntent {
  if (!query || query.trim() === "") {
    return {}
  }

  const lowerQuery = query.toLowerCase().trim()
  const intent: SearchIntent = {}
  let remainingText = lowerQuery

  // Extract year (e.g., "2023", "2020")
  const yearMatch = lowerQuery.match(/\b(19|20)\d{2}\b/)
  if (yearMatch) {
    intent.year = parseInt(yearMatch[0])
    remainingText = remainingText.replace(yearMatch[0], "")
  }

  // Extract price
  // Pattern: "under 40k", "below 50000", "under $40k"
  const priceMatch = lowerQuery.match(/(?:under|below|max)\s*\$?(\d+)k?\b/i)
  if (priceMatch) {
    let price = parseInt(priceMatch[1])
    // If ends with 'k', multiply by 1000
    if (priceMatch[0].includes("k")) {
      price = price * 1000
    }
    intent.maxPrice = price
    remainingText = remainingText.replace(priceMatch[0], "")
  }

  // Extract mileage keywords
  for (const [keyword, maxMileage] of Object.entries(MILEAGE_KEYWORDS)) {
    if (lowerQuery.includes(keyword)) {
      intent.maxMileage = maxMileage
      remainingText = remainingText.replace(keyword, "")
      break
    }
  }

  // Extract mileage patterns: "under 60000 km"
  const mileageMatch = lowerQuery.match(/(?:under|below|max)\s*(\d+)\s*(?:km|kilometers)/i)
  if (mileageMatch) {
    intent.maxMileage = parseInt(mileageMatch[1])
    remainingText = remainingText.replace(mileageMatch[0], "")
  }

  // Extract drivetrain
  const drivetrains = new Set<"awd" | "4wd" | "fwd" | "rwd">()
  for (const [keyword, canonical] of Object.entries(DRIVETRAIN_MAP)) {
    if (lowerQuery.includes(keyword)) {
      drivetrains.add(canonical)
      remainingText = remainingText.replace(keyword, "")
    }
  }
  if (drivetrains.size > 0) {
    intent.drivetrain = Array.from(drivetrains)
  }

  // Extract transmission
  const transmissions = new Set<"automatic" | "manual" | "cvt">()
  for (const [keyword, canonical] of Object.entries(TRANSMISSION_MAP)) {
    if (lowerQuery.includes(keyword)) {
      transmissions.add(canonical)
      remainingText = remainingText.replace(keyword, "")
    }
  }
  if (transmissions.size > 0) {
    intent.transmission = Array.from(transmissions)
  }

  // Extract fuel type
  const fuelTypes = new Set<"gas" | "electric" | "hybrid">()
  for (const [keyword, canonical] of Object.entries(FUEL_TYPE_MAP)) {
    if (lowerQuery.includes(keyword)) {
      fuelTypes.add(canonical)
      remainingText = remainingText.replace(keyword, "")
    }
  }
  if (fuelTypes.size > 0) {
    intent.fuelType = Array.from(fuelTypes)
  }

  // Extract body type
  for (const [keyword, canonical] of Object.entries(BODY_TYPE_MAP)) {
    if (lowerQuery.includes(keyword)) {
      intent.bodyType = canonical
      remainingText = remainingText.replace(keyword, "")
      break // Only take first match
    }
  }

  // Whatever remains is free text
  const cleanedText = remainingText.replace(/\s+/g, " ").trim()
  if (cleanedText && cleanedText.length > 0) {
    intent.freeText = cleanedText
  }

  return intent
}

/**
 * Future-proof wrapper - AI can augment or replace this later
 */
export function getSearchIntent(query: string): SearchIntent {
  return parseSearchIntent(query)
}
