# Smart Tags System

## Tag Definitions & Rules

### 1. Price Value Tags
**Purpose:** Help buyers understand pricing relative to market

- **Great Price**
  - Rule: Vehicle price ≤ 10% below segment median
  - Reason: Helps buyers identify deals
  - Source: Segment median comparison
  
- **Fair Price**
  - Rule: Within ±10% of segment median
  - Reason: Confirms market-rate pricing
  - Source: Segment median comparison
  
- **Above Market**
  - Rule: ≥ 10% above segment median
  - Reason: Transparency about premium pricing
  - Source: Segment median comparison

*Note: If segment median unavailable, price tags are omitted*

### 2. Mileage Tags
**Purpose:** Indicate if mileage is unusually low or high for vehicle age

- **Low KM**
  - Rule: Mileage ≤ (age × 15,000 km)
  - Reason: Below-average usage suggests less wear
  - Source: Vehicle year and mileage fields
  
- **High KM**
  - Rule: Mileage ≥ (age × 25,000 km)
  - Reason: Above-average usage may affect value
  - Source: Vehicle year and mileage fields

*Note: Tags are mutually exclusive*

### 3. Freshness Tags
**Purpose:** Indicate listing recency or staleness

- **New Arrival**
  - Rule: Listed ≤ 7 days ago
  - Reason: Fresh inventory may have more flexibility
  - Source: created_at timestamp
  
- **Long Listed**
  - Rule: Listed ≥ 45 days ago
  - Reason: May indicate negotiation opportunity
  - Source: created_at timestamp

### 4. Powertrain Tags
**Purpose:** Highlight relevant drivetrain and fuel features

- **AWD / 4WD**
  - Rule: Drivetrain field contains "awd" or "4wd"
  - Reason: Important for winter/off-road capability
  - Source: drivetrain field
  
- **Electric**
  - Rule: fuel_type contains "electric" but not "hybrid"
  - Reason: Zero emissions, charging infrastructure needed
  - Source: fuel_type field
  
- **Hybrid**
  - Rule: fuel_type contains "hybrid"
  - Reason: Fuel efficiency with gas backup
  - Source: fuel_type field

### 5. Ownership & Risk Tags
**Purpose:** Communicate vehicle history confidence

- **One Owner**
  - Rule: owner_count === 1
  - Reason: Simpler ownership history
  - Source: owner_count field (verified only)
  
- **No Accidents Reported**
  - Rule: accident_free === true
  - Reason: Clean history builds confidence
  - Source: accident_free field (verified only)

*Note: If data missing, tags are omitted (no inference)*

## Priority & Display Rules

**Maximum:** 3 tags per vehicle

**Priority Order:**
1. Price value (priority 1-3)
2. Ownership/risk (priority 4)
3. Mileage or freshness (priority 5-8)
4. Powertrain (priority 9-11)

**Visual Consistency:**
- Price tags: Green (great), Blue (fair), Orange (above)
- Mileage: Green (low), Amber (high)
- Freshness: Violet (new), Slate (long)
- Powertrain: Indigo
- Ownership: Cyan

**UI Behavior:**
- Hover shows reason tooltip via title attribute
- Tags wrap if needed but don't shift card height
- Consistent padding and spacing

## Non-Goals
✗ No AI-generated or subjective tags  
✗ No "Hot Deal", "Must See", "Popular"  
✗ No guessing when data missing  
✗ Never more than 3 tags  
✗ No contradictory tags

## Implementation
- Pure function: `getVehicleTags(vehicle, segmentData?)`
- No side effects
- Fully unit-testable
- Type-safe TypeScript

## Example Outputs

### Vehicle 1: 2021 Toyota RAV4
- Price: $22,500 (10% below $25k median)
- Mileage: 30,000 km (3 years × 15k = 45k threshold)
- Listed: 3 days ago
- Features: AWD, One Owner, No Accidents

**Tags:** Great Price, One Owner, Low KM

### Vehicle 2: 2018 Honda Civic
- Price: $33,000 (32% above $25k median)
- Mileage: 180,000 km (6 years × 25k = 150k threshold)
- Listed: 50 days ago

**Tags:** Above Market, High KM, Long Listed

### Vehicle 3: 2022 Tesla Model 3
- Price: $42,000 (68% above median)
- Mileage: 25,000 km (2 years, within normal range)
- Listed: 15 days ago
- Features: Electric, One Owner, No Accidents

**Tags:** Fair Price, One Owner, Electric

### Vehicle 4: 2020 Toyota Highlander (Missing Data)
- No price, mileage, or ownership info
- Features: AWD Hybrid
- Listed: 60 days ago

**Tags:** AWD, Hybrid, Long Listed
*(Only 3 tags despite limited data - no fake information)*
