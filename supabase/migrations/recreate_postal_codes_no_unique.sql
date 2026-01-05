drop table if exists postal_codes;

create table postal_codes (
  id uuid primary key default gen_random_uuid(),
  postal_code text not null,
  city text not null,
  province text not null,
  country text not null,
  latitude numeric(9,6) not null,
  longitude numeric(9,6) not null
);

create index idx_postal_codes_lookup on postal_codes (postal_code);
create index idx_postal_codes_city_lookup on postal_codes (postal_code, city);

alter table postal_codes enable row level security;

create policy "Postal codes are publicly readable"
  on postal_codes for select
  using (true);
