create table dealers (
  id uuid primary key default gen_random_uuid(),

  name text not null,
  dealer_type text not null check (dealer_type in ('new', 'used')),
  verified boolean default false,
  rating numeric(2,1),

  phone text check (phone ~ '^[0-9]{10}$'),

  street_number text,
  street text,
  street_type text,
  city text,
  province text,
  postal_code text,
  country text,

  latitude numeric(9,6),
  longitude numeric(9,6),

  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table dealer_hours (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references dealers(id) on delete cascade,

  day_of_week smallint not null check (day_of_week between 0 and 6),
  opens_at time,
  closes_at time,
  is_closed boolean default false,

  created_at timestamptz default now(),
  updated_at timestamptz default now(),

  unique (dealer_id, day_of_week)
);

alter table dealers enable row level security;
alter table dealer_hours enable row level security;

create policy "Dealers can read their own profile"
  on dealers for select
  using (auth.uid() = id);

create policy "Dealers can update their own profile"
  on dealers for update
  using (auth.uid() = id);

create policy "Consumers can read all dealers"
  on dealers for select
  using (true);

create policy "Dealers can read their own hours"
  on dealer_hours for select
  using (auth.uid() = dealer_id);

create policy "Dealers can insert their own hours"
  on dealer_hours for insert
  with check (auth.uid() = dealer_id);

create policy "Dealers can update their own hours"
  on dealer_hours for update
  using (auth.uid() = dealer_id);

create policy "Dealers can delete their own hours"
  on dealer_hours for delete
  using (auth.uid() = dealer_id);

create policy "Consumers can read all dealer hours"
  on dealer_hours for select
  using (true);
