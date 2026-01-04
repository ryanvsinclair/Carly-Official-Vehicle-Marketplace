# Fuel Type Canonicalization System

## Overview

Fuel type values are enforced at **INSERT time only** to ensure data correctness. The database constraint prevents any non-canonical values from being stored.

## Canonical Values

Only three fuel type values are allowed:
- `gas`
- `electric`
- `hybrid`

## Architecture

### Database Contract

- **Column:** `fuel_type TEXT NOT NULL DEFAULT 'gas'`
- **Constraint:** `CHECK (fuel_type IN ('gas', 'electric', 'hybrid'))`
- **Migration:** `supabase/migrations/canonicalize_fuel_type.sql`

### Insert-Time Enforcement

**VIN Decoder Modal** (`src/components/vin-decoder-modal.tsx`)
- VIN decoding does not provide fuel information
- All new vehicles default to `fuel_type: "gas"` on insert (line 254)
- No user input or free-form text allowed for fuel

### Display Contract

**Read Operations** - Fuel is displayed verbatim with no transformation:
- Explore page (`src/app/explore/page.tsx`, line 70): `fuelType: listing.fuel_type || 'gas'`
- Vehicle detail page (`src/app/vehicles/[listingId]/page.tsx`, line 126-130)
- Vehicle card and detail modal

**No decoding, no normalization, no capitalization on read.**

### Type Safety

**Database Types** (`src/types/database.types.ts`)
- `Row.fuel_type: string` (non-nullable)
- `Insert.fuel_type?: string` (optional, defaults to 'gas')
- `Update.fuel_type?: string` (optional)

## Data Integrity

### Migration Applied
✅ Existing data normalized to canonical values
✅ `fuel_type` made NOT NULL with 'gas' default
✅ CHECK constraint enforces only: gas, electric, hybrid

### Forbidden Patterns
❌ Free-form text input for fuel
❌ Writing "Unknown" to the database
❌ Transforming fuel values on read
❌ Making fuel_type optional in the interface

## Summary

**Correctness is enforced at write time, not at render time.**

If the database contains "Unknown" or arbitrary fuel strings after this implementation, the system is incorrect.

All fuel values must be set deterministically during vehicle creation:
- Default: `gas`
- No user input
- No post-processing on display
- Database constraint ensures compliance
