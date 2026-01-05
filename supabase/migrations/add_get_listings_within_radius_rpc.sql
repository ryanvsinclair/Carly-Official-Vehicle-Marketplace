-- Create RPC function to get listings within radius
-- This function uses the previously created calculate_distance function

create or replace function get_listings_within_radius(
  center_lat numeric,
  center_lon numeric,
  radius_km numeric
)
returns setof listings as $$
begin
  return query
  select l.*
  from listings l
  where 
    l.status = 'published'
    and l.latitude is not null
    and l.longitude is not null
    and calculate_distance(center_lat, center_lon, l.latitude, l.longitude) <= radius_km
  order by 
    calculate_distance(center_lat, center_lon, l.latitude, l.longitude) asc;
end;
$$ language plpgsql stable;
