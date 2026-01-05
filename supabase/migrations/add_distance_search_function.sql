-- Create function to calculate distance between two coordinates using Haversine formula
-- Returns distance in kilometers

create or replace function calculate_distance(
  lat1 numeric,
  lon1 numeric,
  lat2 numeric,
  lon2 numeric
)
returns numeric as $$
declare
  earth_radius constant numeric := 6371; -- Earth's radius in kilometers
  dlat numeric;
  dlon numeric;
  a numeric;
  c numeric;
begin
  -- Handle null inputs
  if lat1 is null or lon1 is null or lat2 is null or lon2 is null then
    return null;
  end if;

  -- Convert degrees to radians
  dlat := radians(lat2 - lat1);
  dlon := radians(lon2 - lon1);
  
  -- Haversine formula
  a := sin(dlat/2) * sin(dlat/2) + 
       cos(radians(lat1)) * cos(radians(lat2)) * 
       sin(dlon/2) * sin(dlon/2);
  c := 2 * atan2(sqrt(a), sqrt(1-a));
  
  return earth_radius * c;
end;
$$ language plpgsql immutable;

-- Create index on listings coordinates for better performance
create index if not exists idx_listings_coordinates on listings (latitude, longitude);
