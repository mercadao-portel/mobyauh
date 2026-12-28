-- MOB'YAUH - MIGRACAO 001: Estrutura Inicial, Autenticacao e Seguranca (RLS)

-- Extensao para gerar IDs unicos (UUID)
create extension if not exists "pgcrypto";

-- 1. Perfis de usuario (vinculado ao Supabase Auth por e-mail)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('passageiro', 'motorista', 'administrador')),
  nome_completo text not null,
  cpf text unique,
  data_nascimento date,
  email text not null unique,
  endereco text,
  foto_url text,
  documento_url text,
  created_at timestamptz not null default now()
);

-- 2. Dados do Motorista
create table if not exists public.drivers (
  id uuid primary key references public.profiles(id) on delete cascade,
  cnh_numero text,
  cnh_categoria text,
  cnh_validade date,
  cnh_url text,
  aprovado boolean not null default false,
  ativo boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Veiculos do Motorista
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers(id) on delete cascade,
  tipo text not null check (tipo in ('MOTO', 'CARRO')),
  marca text not null,
  modelo text not null,
  ano integer not null,
  cor text not null,
  placa text not null unique,
  renavam text,
  documento_url text,
  aprovado boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. Assinaturas dos Motoristas (Moto R$ 79,90 | Carro R$ 124,90)
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers(id) on delete cascade,
  tipo_veiculo text not null check (tipo_veiculo in ('MOTO', 'CARRO')),
  valor_mensal numeric(10,2) not null check (
    (tipo_veiculo = 'MOTO' and valor_mensal = 79.90) or
    (tipo_veiculo = 'CARRO' and valor_mensal = 124.90)
  ),
  status text not null check (status in ('pendente', 'ativa', 'vencida', 'cancelada')) default 'pendente',
  vencimento date,
  created_at timestamptz not null default now()
);

-- 5. Corridas
create table if not exists public.rides (
  id uuid primary key default gen_random_uuid(),
  passageiro_id uuid not null references public.profiles(id) on delete cascade,
  motorista_id uuid references public.drivers(id) on delete set null,
  tipo_veiculo text not null check (tipo_veiculo in ('MOTO', 'CARRO')),
  embarque text not null,
  destino text not null,
  distancia_km numeric(8,2),
  preco_acordado numeric(10,2),
  codigo_inicio text,
  status text not null check (status in (
    'solicitada',
    'proposta_enviada',
    'aceita',
    'motorista_a_caminho',
    'motorista_no_local',
    'em_andamento',
    'pagamento_confirmado',
    'finalizada',
    'cancelada'
  )) default 'solicitada',
  created_at timestamptz not null default now()
);

-- 6. Propostas de Preco (negociacao livre pelo motorista)
create table if not exists public.ride_proposals (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid not null references public.rides(id) on delete cascade,
  driver_id uuid not null references public.drivers(id) on delete cascade,
  valor numeric(10,2) not null check (valor > 0),
  status text not null check (status in ('pendente', 'aceita', 'recusada')) default 'pendente',
  created_at timestamptz not null default now()
);

-- 7. Entregas
create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.profiles(id) on delete cascade,
  motorista_id uuid references public.drivers(id) on delete set null,
  coleta text not null,
  destino text not null,
  descricao_objeto text not null,
  preco_acordado numeric(10,2),
  status text not null check (status in (
    'solicitada',
    'aceita',
    'coletada',
    'em_transporte',
    'entregue',
    'cancelada'
  )) default 'solicitada',
  comprovante_url text,
  created_at timestamptz not null default now()
);

-- 8. Mensageiro Interno (vinculado a corrida ou entrega)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  ride_id uuid references public.rides(id) on delete cascade,
  delivery_id uuid references public.deliveries(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  conteudo text not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- SEGURANCA: Ativar RLS (Row Level Security) em todas as tabelas
-- ============================================================
alter table public.profiles enable row level security;
alter table public.drivers enable row level security;
alter table public.vehicles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.rides enable row level security;
alter table public.ride_proposals enable row level security;
alter table public.deliveries enable row level security;
alter table public.messages enable row level security;

-- Politicas basicas de acesso do proprio usuario
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

create policy "drivers_select_own" on public.drivers
  for select using (auth.uid() = id);

create policy "drivers_insert_own" on public.drivers
  for insert with check (auth.uid() = id);

create policy "drivers_update_own" on public.drivers
  for update using (auth.uid() = id);

create policy "vehicles_own" on public.vehicles
  for all using (auth.uid() = driver_id);

create policy "subscriptions_select_own" on public.subscriptions
  for select using (auth.uid() = driver_id);

create policy "rides_participant_access" on public.rides
  for select using (auth.uid() = passageiro_id or auth.uid() = motorista_id or status = 'solicitada');

create policy "rides_insert_passenger" on public.rides
  for insert with check (auth.uid() = passageiro_id);

create policy "proposals_driver_insert" on public.ride_proposals
  for insert with check (auth.uid() = driver_id);

create policy "proposals_select" on public.ride_proposals
  for select using (auth.uid() = driver_id or exists (
    select 1 from public.rides r where r.id = ride_id and r.passageiro_id = auth.uid()
  ));

create policy "deliveries_participant_access" on public.deliveries
  for select using (auth.uid() = cliente_id or auth.uid() = motorista_id or status = 'solicitada');

create policy "deliveries_insert_client" on public.deliveries
  for insert with check (auth.uid() = cliente_id);

create policy "messages_select_own" on public.messages
  for select using (auth.uid() = sender_id);

create policy "messages_insert_own" on public.messages
  for insert with check (auth.uid() = sender_id);