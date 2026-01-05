alter table listings
  add column if not exists postal_code text,
  add column if not exists city text,
  add column if not exists province text,
  add column if not exists country text,
  add column if not exists latitude numeric(9,6),
  add column if not exists longitude numeric(9,6);

create index if not exists idx_listings_location on listings (postal_code, city);
