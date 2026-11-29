-- ══════════════════════════════════════════════════════════════
-- GRUPO CC — FASE 3: segurança (RLS + Storage)
-- ══════════════════════════════════════════════════════════════
--
-- Executar DEPOIS de supabase/schema.sql:
--   Supabase → SQL Editor → New query → colar → Run
--
-- Resultado pretendido:
--   - anon: lê só categorias/produtos/imagens/banners/definições ativos
--           e só INSERE em encomendas, itens, cotações de ouro e mensagens.
--   - authenticated com papel "admin" em admin_users: lê/escreve tudo.
--   - Storage "produtos": leitura pública, escrita só admin.
--
-- Não contém chaves secretas. A service_role não é usada pelo site.
-- ══════════════════════════════════════════════════════════════


-- ─── 0. GARANTIR RLS (por precaução, já ativado no schema.sql) ─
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

-- site_settings também tem estado "ativo" (para a policy de leitura pública).
alter table public.site_settings
  add column if not exists ativo boolean not null default true;


-- ─── 1. FUNÇÕES AUXILIARES ───────────────────────────────────
-- search_path explícito e security definer: evita o advisor
-- "function_search_path_mutable" e evita recursão com RLS.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
      and papel = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

-- Cria encomenda + itens num único passo e devolve o id ao visitante.
-- Sem esta função, o anon não conseguiria fazer INSERT ... RETURNING
-- (isso exigiria permissão de leitura, que lhe está negada de propósito).
create or replace function public.create_order(
  p_nome text,
  p_telefone text,
  p_notas text,
  p_total_kz bigint,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order_id uuid;
  v_item jsonb;
begin
  if nullif(btrim(coalesce(p_nome, '')), '') is null then
    raise exception 'Nome do cliente obrigatório';
  end if;
  if nullif(btrim(coalesce(p_telefone, '')), '') is null then
    raise exception 'Telefone obrigatório';
  end if;
  if coalesce(p_total_kz, -1) < 0 then
    raise exception 'Total inválido';
  end if;

  insert into public.orders (nome_cliente, telefone, notas, total_kz)
  values (btrim(p_nome), btrim(p_telefone), nullif(btrim(coalesce(p_notas, '')), ''), p_total_kz)
  returning id into v_order_id;

  for v_item in
    select value
    from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    insert into public.order_items (order_id, product_id, quantidade, preco_unitario_kz)
    values (
      v_order_id,
      nullif(v_item ->> 'product_id', '')::uuid,
      greatest(coalesce((v_item ->> 'quantidade')::integer, 1), 1),
      greatest(coalesce((v_item ->> 'preco_unitario_kz')::bigint, 0), 0)
    );
  end loop;

  return v_order_id;
end;
$$;

revoke all on function public.create_order(text, text, text, bigint, jsonb) from public;
grant execute on function public.create_order(text, text, text, bigint, jsonb)
  to anon, authenticated, service_role;


-- ─── 2. PERMISSÕES DE BASE (RLS continua a decidir) ──────────
grant usage on schema public to anon, authenticated;

grant select on
  public.categories,
  public.products,
  public.product_images,
  public.banners,
  public.site_settings
to anon;

grant insert on
  public.orders,
  public.order_items,
  public.gold_quotes,
  public.contact_messages
to anon;

grant all on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;


-- ─── 3. POLICIES — LEITURA PÚBLICA ───────────────────────────
drop policy if exists "anon_le_categorias_ativas" on public.categories;
create policy "anon_le_categorias_ativas"
  on public.categories for select to anon
  using (ativa = true);

drop policy if exists "anon_le_produtos_ativos" on public.products;
create policy "anon_le_produtos_ativos"
  on public.products for select to anon
  using (ativo = true);

drop policy if exists "anon_le_imagens_de_produtos_ativos" on public.product_images;
create policy "anon_le_imagens_de_produtos_ativos"
  on public.product_images for select to anon
  using (
    exists (
      select 1 from public.products p
      where p.id = product_images.product_id
        and p.ativo = true
    )
  );

drop policy if exists "anon_le_banners_ativos" on public.banners;
create policy "anon_le_banners_ativos"
  on public.banners for select to anon
  using (ativo = true);

drop policy if exists "anon_le_definicoes_ativas" on public.site_settings;
create policy "anon_le_definicoes_ativas"
  on public.site_settings for select to anon
  using (ativo = true);


-- ─── 4. POLICIES — INSERÇÃO PÚBLICA (sem leir/editar) ────────
drop policy if exists "anon_insere_encomendas" on public.orders;
create policy "anon_insere_encomendas"
  on public.orders for insert to anon
  with check (true);

drop policy if exists "anon_insere_itens_encomenda" on public.order_items;
create policy "anon_insere_itens_encomenda"
  on public.order_items for insert to anon
  with check (true);

drop policy if exists "anon_insere_cotacoes_ouro" on public.gold_quotes;
create policy "anon_insere_cotacoes_ouro"
  on public.gold_quotes for insert to anon
  with check (true);

drop policy if exists "anon_insere_mensagens" on public.contact_messages;
create policy "anon_insere_mensagens"
  on public.contact_messages for insert to anon
  with check (true);


-- ─── 5. POLICIES — ADMIN (tudo, em todas as tabelas) ─────────
drop policy if exists "admin_total_categories" on public.categories;
create policy "admin_total_categories"
  on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_total_products" on public.products;
create policy "admin_total_products"
  on public.products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_total_product_images" on public.product_images;
create policy "admin_total_product_images"
  on public.product_images for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_total_orders" on public.orders;
create policy "admin_total_orders"
  on public.orders for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_total_order_items" on public.order_items;
create policy "admin_total_order_items"
  on public.order_items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_total_gold_quotes" on public.gold_quotes;
create policy "admin_total_gold_quotes"
  on public.gold_quotes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_total_contact_messages" on public.contact_messages;
create policy "admin_total_contact_messages"
  on public.contact_messages for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_total_banners" on public.banners;
create policy "admin_total_banners"
  on public.banners for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_total_site_settings" on public.site_settings;
create policy "admin_total_site_settings"
  on public.site_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin_total_admin_users" on public.admin_users;
create policy "admin_total_admin_users"
  on public.admin_users for all to authenticated
  using (public.is_admin()) with check (public.is_admin());


-- ─── 6. STORAGE — BUCKET "produtos" ──────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'produtos',
  'produtos',
  true,
  5242880,  -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/gif']
)
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Leitura pública das fotografias/banners.
drop policy if exists "produtos_leitura_publica" on storage.objects;
create policy "produtos_leitura_publica"
  on storage.objects for select to public
  using (bucket_id = 'produtos');

-- Escrita/apagamento só para admin autenticado.
drop policy if exists "produtos_escrita_admin" on storage.objects;
create policy "produtos_escrita_admin"
  on storage.objects for all to authenticated
  using (bucket_id = 'produtos' and public.is_admin())
  with check (bucket_id = 'produtos' and public.is_admin());

-- Fim da FASE 3.
--
-- Verificação no painel: Database → Advisors (security).
-- Não tenho acesso ao painel para os correr por ti; este ficheiro já
-- corrige os avisos habituais: RLS desativado, search_path mutável em
-- funções e bucket público sem policies de escrita restrita.
-- Se aparecer algum aviso diferente, cola-o aqui que eu ajusto o SQL.
