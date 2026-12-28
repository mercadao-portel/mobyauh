create policy "subscriptions_insert_own" on public.subscriptions
  for insert with check (auth.uid() = driver_id);

create table if not exists public.subscription_plans (
  tipo_veiculo text primary key check (tipo_veiculo in ('MOTO', 'CARRO')),
  valor_padrao numeric(10,2) not null,
  valor_promocional numeric(10,2),
  promo_ativa boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.subscription_plans (tipo_veiculo, valor_padrao, valor_promocional, promo_ativa)
values
  ('MOTO', 79.90, 49.90, true),
  ('CARRO', 124.90, 79.90, true)
on conflict (tipo_veiculo) do nothing;

alter table public.subscription_plans enable row level security;
create policy "plans_select_public" on public.subscription_plans for select using (true);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'administrador');
$$;

create policy "admin_profiles_select" on public.profiles for select using (public.is_admin());
create policy "admin_drivers_all" on public.drivers for all using (public.is_admin()) with check (public.is_admin());
create policy "admin_subscriptions_all" on public.subscriptions for all using (public.is_admin()) with check (public.is_admin());
create policy "admin_plans_update" on public.subscription_plans for update using (public.is_admin()) with check (public.is_admin());

alter table public.subscriptions drop constraint if exists subscriptions_valor_mensal_check;
alter table public.subscriptions add constraint subscriptions_valor_mensal_check check (valor_mensal > 0);