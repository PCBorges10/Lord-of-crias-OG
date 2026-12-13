-- ============================================================================
-- LORD OF CRIAS RPG — SCHEMA COMPLETO PARA SUPABASE
-- Tabelas, Triggers, Políticas RLS, Funções RPC, Realtime e Storage
-- Execute diretamente no SQL Editor do seu projeto Supabase.
-- ============================================================================

-- Extensões necessárias
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. FUNÇÃO AUXILIAR DE UPDATED_AT
-- ============================================================================
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 2. TABELAS PRINCIPAIS
-- ============================================================================

-- 2.1 Perfis (vinculados ao auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  role text not null default 'player' check (role in ('player', 'gm')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Trigger automático ao criar conta no Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_display_name text;
  v_role text;
begin
  v_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    split_part(coalesce(new.email, 'Aventureiro'), '@', 1)
  );
  v_role := case
    when lower(coalesce(new.raw_user_meta_data ->> 'role', 'player')) = 'gm' then 'gm'
    else 'player'
  end;

  insert into public.profiles (id, display_name, role)
  values (new.id, v_display_name, v_role)
  on conflict (id) do update
    set display_name = excluded.display_name,
        role = excluded.role;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2.2 Campanhas (Mesas do Mestre)
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  gm_user_id uuid not null references public.profiles (id) on delete cascade,
  invite_code text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_campaigns_gm_user_id on public.campaigns (gm_user_id);
create index if not exists idx_campaigns_invite_code on public.campaigns (invite_code);

drop trigger if exists set_campaigns_updated_at on public.campaigns;
create trigger set_campaigns_updated_at
  before update on public.campaigns
  for each row execute function public.handle_updated_at();

-- 2.3 Personagens (Fichas)
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  campaign_id uuid references public.campaigns (id) on delete set null,

  -- Informações básicas
  name text not null,
  race text not null default '',
  klass text not null default '',
  origin text not null default '',
  avatar_url text,
  level integer not null default 1 check (level >= 1 and level <= 20),
  xp integer not null default 0 check (xp >= 0),

  -- Status vitais
  hp_current integer not null default 10 check (hp_current >= 0),
  hp_max integer not null default 10 check (hp_max >= 0),
  pd_current integer not null default 5 check (pd_current >= 0),
  pd_max integer not null default 5 check (pd_max >= 0),

  -- Salvaguarda contra a Morte
  death_save_successes integer not null default 0 check (death_save_successes >= 0 and death_save_successes <= 3),
  death_save_failures integer not null default 0 check (death_save_failures >= 0 and death_save_failures <= 3),

  -- Os 6 atributos
  str integer not null default 10 check (str >= 1 and str <= 30),
  dex integer not null default 10 check (dex >= 1 and dex <= 30),
  con integer not null default 10 check (con >= 1 and con <= 30),
  int integer not null default 10 check (int >= 1 and int <= 30),
  wis integer not null default 10 check (wis >= 1 and wis <= 30),
  cha integer not null default 10 check (cha >= 1 and cha <= 30),

  -- Combate (Defesa e Deslocamento)
  speed numeric(5, 1) not null default 9.0 check (speed >= 0),
  defense_armor integer not null default 0,
  defense_shield integer not null default 0,
  defense_other integer not null default 0,

  -- Textos de Identidade
  history text not null default '',
  personality text not null default '',
  goals text not null default '',
  motivations text not null default '',

  -- Moedas
  gold_po integer not null default 0 check (gold_po >= 0),
  silver_pp integer not null default 0 check (silver_pp >= 0),
  copper_pc integer not null default 0 check (copper_pc >= 0),

  -- Mapa de proficiências das 20 perícias (incluindo Luta e Esquiva)
  skills jsonb not null default '{
    "atletismo": false,
    "luta": false,
    "acrobacia": false,
    "esquiva": false,
    "furtividade": false,
    "prestidigitacao": false,
    "arcanismo": false,
    "historia": false,
    "investigacao": false,
    "natureza": false,
    "religiao": false,
    "adestrar": false,
    "intuicao": false,
    "medicina": false,
    "percepcao": false,
    "sobrevivencia": false,
    "atuacao": false,
    "enganacao": false,
    "intimidacao": false,
    "persuasao": false
  }'::jsonb,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_characters_user_id on public.characters (user_id);
create index if not exists idx_characters_campaign_id on public.characters (campaign_id);

drop trigger if exists set_characters_updated_at on public.characters;
create trigger set_characters_updated_at
  before update on public.characters
  for each row execute function public.handle_updated_at();

-- 2.4 Ataques e Armas
create table if not exists public.character_attacks (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  name text not null,
  image_url text,
  damage text not null default '',
  damage_type text not null default '',
  attack_bonus text not null default '+0',
  range text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_character_attacks_character_id on public.character_attacks (character_id);

drop trigger if exists set_character_attacks_updated_at on public.character_attacks;
create trigger set_character_attacks_updated_at
  before update on public.character_attacks
  for each row execute function public.handle_updated_at();

-- 2.5 Vínculos / Relações
create table if not exists public.character_relationships (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  name text not null,
  image_url text,
  description text not null default '',
  points integer not null default 1 check (points >= 0 and points <= 3),
  used_in_scene boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_character_relationships_character_id on public.character_relationships (character_id);

drop trigger if exists set_character_relationships_updated_at on public.character_relationships;
create trigger set_character_relationships_updated_at
  before update on public.character_relationships
  for each row execute function public.handle_updated_at();

-- 2.6 Habilidades Ativas e Passivas
create table if not exists public.character_abilities (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  name text not null,
  kind text not null default 'ativa' check (kind in ('ativa', 'passiva')),
  ability_type text not null default '',
  description text not null default '',
  image_url text,
  damage text,
  damage_type text,
  pd_cost integer check (pd_cost is null or pd_cost >= 0),
  effects text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_character_abilities_character_id on public.character_abilities (character_id);

drop trigger if exists set_character_abilities_updated_at on public.character_abilities;
create trigger set_character_abilities_updated_at
  before update on public.character_abilities
  for each row execute function public.handle_updated_at();

-- 2.7 Magias do Grimório
create table if not exists public.character_spells (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  name text not null,
  level integer not null default 0 check (level >= 0 and level <= 9),
  description text not null default '',
  image_url text,
  pd_cost integer not null default 0 check (pd_cost >= 0),
  damage text,
  effects text not null default '',
  range text not null default '',
  duration text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_character_spells_character_id on public.character_spells (character_id);

drop trigger if exists set_character_spells_updated_at on public.character_spells;
create trigger set_character_spells_updated_at
  before update on public.character_spells
  for each row execute function public.handle_updated_at();

-- 2.8 Inventário (11 raridades)
create table if not exists public.character_inventory (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  name text not null,
  image_url text,
  description text not null default '',
  weight numeric(10, 2) not null default 0 check (weight >= 0),
  quantity integer not null default 1 check (quantity >= 1),
  rarity text not null default 'comum' check (
    rarity in (
      'comum',
      'incomum',
      'rara',
      'epica',
      'lendaria',
      'heroica',
      'ancestral',
      'mitica',
      'primordial',
      'arcanus',
      'eterna'
    )
  ),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_character_inventory_character_id on public.character_inventory (character_id);

drop trigger if exists set_character_inventory_updated_at on public.character_inventory;
create trigger set_character_inventory_updated_at
  before update on public.character_inventory
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 3. FUNÇÕES AUXILIARES DE AUTORIZAÇÃO (SEM RECURSÃO DE RLS) E RPC
-- ============================================================================

create or replace function public.is_campaign_gm(p_campaign_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.campaigns
    where id = p_campaign_id
      and gm_user_id = auth.uid()
  );
$$;

create or replace function public.is_campaign_member(p_campaign_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.characters
    where campaign_id = p_campaign_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.can_access_character(p_character_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.characters c
    left join public.campaigns camp on camp.id = c.campaign_id
    where c.id = p_character_id
      and (c.user_id = auth.uid() or camp.gm_user_id = auth.uid())
  );
$$;

create or replace function public.can_view_profile(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_profile_id = auth.uid()
    or exists (
      select 1
      from public.characters c
      join public.campaigns camp on camp.id = c.campaign_id
      where c.user_id = p_profile_id
        and camp.gm_user_id = auth.uid()
    );
$$;

-- RPC seguro para o jogador vincular uma ficha a uma campanha via código de convite
create or replace function public.join_campaign_by_code(
  p_character_id uuid,
  p_invite_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_campaign public.campaigns%rowtype;
  v_owner uuid;
begin
  select user_id into v_owner
  from public.characters
  where id = p_character_id;

  if v_owner is null or v_owner <> auth.uid() then
    raise exception 'Você não tem permissão para vincular esta ficha.';
  end if;

  select * into v_campaign
  from public.campaigns
  where upper(invite_code) = upper(trim(p_invite_code));

  if v_campaign.id is null then
    raise exception 'Código de campanha não encontrado.';
  end if;

  update public.characters
  set campaign_id = v_campaign.id
  where id = p_character_id;

  return jsonb_build_object(
    'campaign_id', v_campaign.id,
    'campaign_name', v_campaign.name,
    'invite_code', v_campaign.invite_code
  );
end;
$$;

-- ============================================================================
-- 4. POLÍTICAS ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.campaigns enable row level security;
alter table public.characters enable row level security;
alter table public.character_attacks enable row level security;
alter table public.character_relationships enable row level security;
alter table public.character_abilities enable row level security;
alter table public.character_spells enable row level security;
alter table public.character_inventory enable row level security;

-- PROFILES
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select using (public.can_view_profile(id));

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- CAMPAIGNS
drop policy if exists "campaigns_select" on public.campaigns;
create policy "campaigns_select" on public.campaigns
  for select using (gm_user_id = auth.uid() or public.is_campaign_member(id));

drop policy if exists "campaigns_insert_gm" on public.campaigns;
create policy "campaigns_insert_gm" on public.campaigns
  for insert with check (
    gm_user_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'gm')
  );

drop policy if exists "campaigns_update_gm" on public.campaigns;
create policy "campaigns_update_gm" on public.campaigns
  for update using (gm_user_id = auth.uid()) with check (gm_user_id = auth.uid());

drop policy if exists "campaigns_delete_gm" on public.campaigns;
create policy "campaigns_delete_gm" on public.campaigns
  for delete using (gm_user_id = auth.uid());

-- CHARACTERS
drop policy if exists "characters_select" on public.characters;
create policy "characters_select" on public.characters
  for select using (
    user_id = auth.uid()
    or (campaign_id is not null and public.is_campaign_gm(campaign_id))
  );

drop policy if exists "characters_insert_own" on public.characters;
create policy "characters_insert_own" on public.characters
  for insert with check (user_id = auth.uid());

drop policy if exists "characters_update" on public.characters;
create policy "characters_update" on public.characters
  for update using (
    user_id = auth.uid()
    or (campaign_id is not null and public.is_campaign_gm(campaign_id))
  ) with check (
    user_id = auth.uid()
    or (campaign_id is not null and public.is_campaign_gm(campaign_id))
  );

drop policy if exists "characters_delete_own" on public.characters;
create policy "characters_delete_own" on public.characters
  for delete using (user_id = auth.uid());

-- CHARACTER_ATTACKS
drop policy if exists "character_attacks_all" on public.character_attacks;
create policy "character_attacks_all" on public.character_attacks
  for all
  using (public.can_access_character(character_id))
  with check (public.can_access_character(character_id));

-- CHARACTER_RELATIONSHIPS
drop policy if exists "character_relationships_all" on public.character_relationships;
create policy "character_relationships_all" on public.character_relationships
  for all
  using (public.can_access_character(character_id))
  with check (public.can_access_character(character_id));

-- CHARACTER_ABILITIES
drop policy if exists "character_abilities_all" on public.character_abilities;
create policy "character_abilities_all" on public.character_abilities
  for all
  using (public.can_access_character(character_id))
  with check (public.can_access_character(character_id));

-- CHARACTER_SPELLS
drop policy if exists "character_spells_all" on public.character_spells;
create policy "character_spells_all" on public.character_spells
  for all
  using (public.can_access_character(character_id))
  with check (public.can_access_character(character_id));

-- CHARACTER_INVENTORY
drop policy if exists "character_inventory_all" on public.character_inventory;
create policy "character_inventory_all" on public.character_inventory
  for all
  using (public.can_access_character(character_id))
  with check (public.can_access_character(character_id));

-- ============================================================================
-- 5. SUPABASE REALTIME
-- ============================================================================

alter table public.characters replica identity full;
alter table public.character_attacks replica identity full;
alter table public.character_relationships replica identity full;
alter table public.character_abilities replica identity full;
alter table public.character_spells replica identity full;
alter table public.character_inventory replica identity full;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'characters',
    'character_attacks',
    'character_relationships',
    'character_abilities',
    'character_spells',
    'character_inventory',
    'campaigns'
  ] loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end;
$$;

-- ============================================================================
-- 6. SUPABASE STORAGE (BUCKETS PÚBLICOS: avatars e assets)
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  ('assets', 'assets', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Leitura pública das imagens
drop policy if exists "public_read_avatars_assets" on storage.objects;
create policy "public_read_avatars_assets"
  on storage.objects for select
  using (bucket_id in ('avatars', 'assets'));

-- Upload permitido apenas para usuários autenticados (em sua pasta uid/...)
drop policy if exists "authenticated_upload_avatars_assets" on storage.objects;
create policy "authenticated_upload_avatars_assets"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('avatars', 'assets')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Atualização permitida apenas ao dono autenticado
drop policy if exists "authenticated_update_avatars_assets" on storage.objects;
create policy "authenticated_update_avatars_assets"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('avatars', 'assets')
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id in ('avatars', 'assets')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Exclusão permitida apenas ao dono autenticado
drop policy if exists "authenticated_delete_avatars_assets" on storage.objects;
create policy "authenticated_delete_avatars_assets"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('avatars', 'assets')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
