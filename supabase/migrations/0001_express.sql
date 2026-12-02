-- CVEngine Express: orders, usage limits and the Libro de Reclamaciones.
create extension if not exists pgcrypto;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  resume jsonb not null,
  lang text not null check (lang in ('es', 'en')),
  status text not null default 'pending' check (status in ('pending', 'paid')),
  amount_cents integer not null check (amount_cents > 0),
  mp_payment_id text unique,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table if not exists public.usage (
  ip_hash text not null,
  day date not null,
  analyses integer not null default 0,
  improvements integer not null default 0,
  primary key (ip_hash, day)
);

create table if not exists public.claims (
  seq bigserial primary key,
  id uuid not null default gen_random_uuid() unique,
  kind text not null check (kind in ('reclamo', 'queja')),
  name text not null,
  doc_id text not null,
  address text not null,
  phone text not null,
  email text not null,
  detail text not null,
  request text not null,
  order_id uuid,
  created_at timestamptz not null default now()
);

-- Only the server (service role) touches these tables.
alter table public.orders enable row level security;
alter table public.usage enable row level security;
alter table public.claims enable row level security;

create or replace function public.increment_usage(p_ip_hash text, p_day date, p_kind text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  result integer;
begin
  if p_kind = 'analyses' then
    insert into usage (ip_hash, day, analyses) values (p_ip_hash, p_day, 1)
    on conflict (ip_hash, day) do update set analyses = usage.analyses + 1
    returning analyses into result;
  elsif p_kind = 'improvements' then
    insert into usage (ip_hash, day, improvements) values (p_ip_hash, p_day, 1)
    on conflict (ip_hash, day) do update set improvements = usage.improvements + 1
    returning improvements into result;
  else
    raise exception 'invalid kind %', p_kind;
  end if;
  return result;
end;
$$;

revoke all on function public.increment_usage(text, date, text) from public, anon, authenticated;
grant execute on function public.increment_usage(text, date, text) to service_role;
