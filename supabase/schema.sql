-- ══════════════════════════════════════════════════════════════
-- GRUPO CC — FASE 2: estrutura da base de dados no Supabase
-- ══════════════════════════════════════════════════════════════
--
-- Como executar:
--   1. Supabase → SQL Editor → New query
--   2. Colar todo este ficheiro e clicar em Run
--
-- Notas:
--   - Todas as tabelas usam id uuid e created_at.
--   - Os preços são guardados em Kz como número (bigint);
--     a formatação "2 255 000 Kz" fica no front-end.
--   - O RLS é ativado já aqui, SEM policies: por omissão,
--     ninguém (excepto o dono do projeto) consegue ler/escrever.
--     As policies de anon/admin vêm na FASE 3.
--   - Os dados iniciais (seed) vêm na FASE 4.
--   - Nenhuma chave secreta aparece neste ficheiro.
-- ══════════════════════════════════════════════════════════════

create extension if not exists pgcrypto with schema extensions;


-- ─── CATEGORIAS ──────────────────────────────────────────────
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,
  slug        text not null unique,
  icone       text,                         -- SVG atual de ICONS[cat]
  etiqueta    text,                         -- CAT_LABEL (ex.: "Camisola")
  plural      text,                         -- CAT_PLURAL (ex.: "Representa o Teu Team")
  ordem       integer not null default 0,
  ativa       boolean not null default true,
  created_at  timestamptz not null default now()
);

create index if not exists categories_ordem_idx
  on public.categories (ordem, ativa);


-- ─── PRODUTOS ────────────────────────────────────────────────
create table if not exists public.products (
  id                  uuid primary key default gen_random_uuid(),
  nome                text not null,
  slug                text not null unique,
  category_id         uuid references public.categories (id) on delete set null,
  estado              text not null default 'novo'
                        check (estado in ('novo', 'usado')),
  preco_kz            bigint check (preco_kz is null or preco_kz >= 0),
  preco_a_confirmar   boolean not null default false,
  descricao           text,
  -- Especificacoes guarda: spec, priceCaps (capacidades/precos),
  -- variantes Team (home/away/custom/retro/kids/gk) e art SVG quando existir.
  especificacoes      jsonb not null default '{}'::jsonb,
  imagem_principal    text,                  -- caminho em assets/ ou URL Storage
  stock               integer not null default 0 check (stock >= 0),
  destaque            boolean not null default false,
  novidade            boolean not null default false,
  ordem_novidade      integer not null default 0,
  ativo               boolean not null default true,
  created_at          timestamptz not null default now()
);

create index if not exists products_categoria_idx
  on public.products (category_id, ativo);
create index if not exists products_novidade_idx
  on public.products (novidade, ordem_novidade) where novidade = true;
create index if not exists products_destaque_idx
  on public.products (destaque) where destaque = true;
create index if not exists products_especificacoes_idx
  on public.products using gin (especificacoes);


-- ─── IMAGENS DOS PRODUTOS ────────────────────────────────────
create table if not exists public.product_images (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  url         text not null,
  ordem       integer not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists product_images_product_idx
  on public.product_images (product_id, ordem);


-- ─── ENCOMENDAS ──────────────────────────────────────────────
create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  nome_cliente  text not null,
  telefone      text not null,
  notas         text,
  total_kz      bigint not null default 0 check (total_kz >= 0),
  status        text not null default 'novo'
                  check (status in ('novo', 'confirmado', 'entregue', 'cancelado')),
  created_at    timestamptz not null default now()
);

create index if not exists orders_status_idx
  on public.orders (status, created_at desc);


-- ─── ITENS DAS ENCOMENDAS ────────────────────────────────────
create table if not exists public.order_items (
  id                  uuid primary key default gen_random_uuid(),
  order_id            uuid not null references public.orders (id) on delete cascade,
  product_id          uuid references public.products (id) on delete set null,
  quantidade          integer not null default 1 check (quantidade > 0),
  preco_unitario_kz   bigint not null default 0 check (preco_unitario_kz >= 0),
  created_at          timestamptz not null default now()
);

create index if not exists order_items_order_idx
  on public.order_items (order_id);
create index if not exists order_items_product_idx
  on public.order_items (product_id);


-- ─── COTAÇÕES DE OURO ────────────────────────────────────────
create table if not exists public.gold_quotes (
  id          uuid primary key default gen_random_uuid(),
  tipo_peca   text not null,
  quilates    text not null,
  peso_g      numeric(10, 3) check (peso_g is null or peso_g > 0),
  contacto    text not null,
  estado      text not null default 'novo'
                check (estado in ('novo', 'cotado', 'concluido')),
  created_at  timestamptz not null default now()
);

create index if not exists gold_quotes_estado_idx
  on public.gold_quotes (estado, created_at desc);


-- ─── MENSAGENS DE CONTACTO ───────────────────────────────────
create table if not exists public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,
  contacto    text not null,
  assunto     text,
  mensagem    text not null,
  lida        boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists contact_messages_lida_idx
  on public.contact_messages (lida, created_at desc);


-- ─── BANNERS ─────────────────────────────────────────────────
create table if not exists public.banners (
  id          uuid primary key default gen_random_uuid(),
  titulo      text not null,
  imagem      text not null,
  link        text,
  ordem       integer not null default 0,
  ativo       boolean not null default true,
  created_at  timestamptz not null default now()
);

create index if not exists banners_ordem_idx
  on public.banners (ordem, ativo);


-- ─── DEFINIÇÕES DA LOJA ──────────────────────────────────────
create table if not exists public.site_settings (
  id          uuid primary key default gen_random_uuid(),
  chave       text not null unique,
  valor       text,
  created_at  timestamptz not null default now()
);

create index if not exists site_settings_chave_idx
  on public.site_settings (chave);


-- ─── UTILIZADORES ADMIN ──────────────────────────────────────
-- Ligado a auth.users do Supabase Auth. O papel "admin" é o que
-- as policies da FASE 3 vão verificar.
create table if not exists public.admin_users (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null unique references auth.users (id) on delete cascade,
  papel       text not null default 'admin' check (papel = 'admin'),
  created_at  timestamptz not null default now()
);


-- ─── RLS (sem policies até à FASE 3) ─────────────────────────
alter table public.categories         enable row level security;
alter table public.products           enable row level security;
alter table public.product_images     enable row level security;
alter table public.orders             enable row level security;
alter table public.order_items        enable row level security;
alter table public.gold_quotes        enable row level security;
alter table public.contact_messages   enable row level security;
alter table public.banners            enable row level security;
alter table public.site_settings      enable row level security;
alter table public.admin_users        enable row level security;

-- Fim da FASE 2.
