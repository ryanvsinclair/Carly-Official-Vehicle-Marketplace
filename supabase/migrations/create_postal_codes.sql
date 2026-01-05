create table postal_codes (
  postal_code text primary key,
  city text not null,
  province text not null,
  country text not null,
  latitude numeric(9,6) not null,
  longitude numeric(9,6) not null
);

create index idx_postal_codes_prefix on postal_codes (postal_code text_pattern_ops);

alter table postal_codes enable row level security;

create policy "Postal codes are publicly readable"
  on postal_codes for select
  using (true);
