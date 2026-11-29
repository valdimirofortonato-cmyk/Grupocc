-- ══════════════════════════════════════════════════════════════
-- GRUPO CC — FASE 4: dados iniciais (seed)
-- ══════════════════════════════════════════════════════════════
--
-- Executar DEPOIS de schema.sql e policies.sql:
--   Supabase → SQL Editor → New query → colar → Run
--
-- Gerado a partir de js/main.js:
--   45 produtos de PRODUCTS
--    6 novidades de NOVELTIES
--    5 categorias + definições da loja
--
-- Notas:
--   - Preços guardados como números em Kz; o texto original fica em
--     especificacoes->>'preco_texto_original'.
--   - As novidades são produtos com novidade = true e
--     especificacoes->>'origem' = 'novidade'. Assim mantêm as imagens
--     e preços próprios dos slides sem alterar os produtos do catálogo.
--   - stock = 1 é um valor inicial neutro (não existia no código).
--   - O horário não existia no código: ficou como placeholder.
--   - Nenhuma chave secreta aparece neste ficheiro.
-- ══════════════════════════════════════════════════════════════


-- ─── CATEGORIAS ──────────────────────────────────────────────
insert into public.categories (nome, slug, icone, etiqueta, plural, ordem, ativa)
values
  ('iPhones', 'iphones', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="7" y="2.5" width="10" height="19" rx="2.8"/><path d="M10.5 5h3"/></svg>', 'iPhone', 'iPhones', 1, true),
  ('MacBooks', 'macbooks', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="10.5" rx="1.6"/><path d="M2.5 18.5h19"/></svg>', 'MacBook', 'MacBooks', 2, true),
  ('AirPods', 'airpods', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10a5 5 0 0 1 5-5 5 5 0 0 1 5 5v3a3 3 0 0 1-3 3h-1v4a2 2 0 0 1-4 0v-12"/></svg>', 'AirPods', 'AirPods', 3, true),
  ('Acessórios', 'acessorios', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 3h5M12 3v5M8 8h8l1.2 5.5a3.5 3.5 0 0 1-3.4 4.2h-3.6a3.5 3.5 0 0 1-3.4-4.2L8 8Z"/><path d="M12 17.7V21"/></svg>', 'Acessório', 'Acessórios', 4, true),
  ('Representa o Teu Team', 'team', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4 5 5.5 3 9.5l2.8 1.4L7.2 8v11.5h9.6V8l1.4 2.9L21 9.5l-2-4L16 4a4 4 0 0 1-8 0Z"/></svg>', 'Camisola', 'Representa o Teu Team', 5, true)
on conflict (slug) do update set
  nome = excluded.nome,
  icone = excluded.icone,
  etiqueta = excluded.etiqueta,
  plural = excluded.plural,
  ordem = excluded.ordem,
  ativa = true;


-- ─── PRODUTOS (PRODUCTS) ─────────────────────────────────────
insert into public.products
  (nome, slug, category_id, estado, preco_kz, preco_a_confirmar, descricao,
   especificacoes, imagem_principal, stock, destaque, novidade, ordem_novidade, ativo)
values
  ('iPhone 18 Pro Max', 'iphone-18-pro-max', (select id from public.categories where slug = 'iphones'), 'novo', 2255000, false, 'Novo, selado e com garantia. Capacidades e preços: 256 GB — 2 255 000 Kz; 512 GB — 2 490 000 Kz; 1 TB — 3 180 000 Kz; 2 TB — 3 500 000 Kz. Confirma a capacidade e a disponibilidade connosco.', '{"legacy_id":17,"spec":"256 GB · 512 GB · 1 TB · 2 TB · Burgundy","preco_texto_original":"2 255 000 Kz","precos_capacidade":{"256 GB":2255000,"512 GB":2490000,"1 TB":3180000,"2 TB":3500000}}'::jsonb, 'assets/produtos/iphone-18-pro-max.png', 1, false, false, 0, true),
  ('iPhone 18 Pro', 'iphone-18-pro', (select id from public.categories where slug = 'iphones'), 'novo', 2000000, false, 'Novo, selado e com garantia. Capacidades e preços: 256 GB — 2 000 000 Kz; 512 GB — 2 320 000 Kz. Confirma a capacidade e a disponibilidade connosco.', '{"legacy_id":48,"spec":"256 GB · 512 GB","preco_texto_original":"2 000 000 Kz","precos_capacidade":{"256 GB":2000000,"512 GB":2320000}}'::jsonb, 'assets/iphone-18-pro-novidade.png', 1, false, false, 0, true),
  ('iPhone 18 Duo', 'iphone-18-duo', (select id from public.categories where slug = 'iphones'), 'novo', 3220000, false, 'Novo, selado e com garantia. Dobrável, disponível em 256 GB por 3 220 000 Kz e 512 GB por 3 750 000 Kz. Confirma a capacidade e a disponibilidade connosco.', '{"legacy_id":22,"spec":"256 GB · 512 GB · Dobrável","preco_texto_original":"3 220 000 Kz"}'::jsonb, 'assets/produtos/iphone-duo.png', 1, false, false, 0, true),
  ('iPhone 17 Pro Max', 'iphone-17-pro-max', (select id from public.categories where slug = 'iphones'), 'novo', 1720000, false, 'Novo, selado e com garantia. Capacidades e preços: 256 GB — 1 720 000 Kz; 512 GB — 1 950 000 Kz; 1 TB — 2 150 000 Kz. Confirma a capacidade e a disponibilidade connosco.', '{"legacy_id":49,"spec":"256 GB · 512 GB · 1 TB","preco_texto_original":"1 720 000 Kz"}'::jsonb, 'assets/iphone-17-pro-max-blue.png', 1, false, false, 0, true),
  ('iPhone 17 Pro', 'iphone-17-pro', (select id from public.categories where slug = 'iphones'), 'novo', 1650000, false, 'Novo, selado e com garantia. Capacidades e preços: 256 GB — 1 650 000 Kz; 512 GB — 1 760 000 Kz. Confirma a capacidade e a disponibilidade connosco.', '{"legacy_id":33,"spec":"256 GB · 512 GB","preco_texto_original":"1 650 000 Kz","precos_capacidade":{"256 GB":1650000,"512 GB":1760000}}'::jsonb, 'assets/produtos/iphone-17-pro.png', 1, false, false, 0, true),
  ('iPhone 17', 'iphone-17', (select id from public.categories where slug = 'iphones'), 'novo', 1200000, false, 'Novo, selado e com garantia. Disponível em 256 GB por 1 200 000 Kz. Confirma a disponibilidade connosco.', '{"legacy_id":50,"spec":"256 GB","preco_texto_original":"1 200 000 Kz"}'::jsonb, 'assets/produtos/iphone-17-pro.png', 1, false, false, 0, true),
  ('iPhone 17 Air', 'iphone-17-air', (select id from public.categories where slug = 'iphones'), 'novo', 1250000, false, 'Novo, selado e com garantia. Disponível em 256 GB por 1 250 000 Kz. Confirma a disponibilidade connosco.', '{"legacy_id":51,"spec":"256 GB","preco_texto_original":"1 250 000 Kz"}'::jsonb, 'assets/produtos/iphone-17-pro.png', 1, false, false, 0, true),
  ('iPhone 16 Pro Max', 'iphone-16-pro-max', (select id from public.categories where slug = 'iphones'), 'novo', 1350000, false, 'Novo, selado e com garantia. Disponível em 256 GB por 1 350 000 Kz. Confirma a disponibilidade connosco.', '{"legacy_id":1,"spec":"256 GB · Titânio deserto","preco_texto_original":"1 350 000 Kz"}'::jsonb, 'assets/produtos/iphone-16-pro-max.png', 1, false, false, 0, true),
  ('iPhone 16 Pro', 'iphone-16-pro', (select id from public.categories where slug = 'iphones'), 'novo', 1150000, false, 'Novo, selado e com garantia. Capacidades e preços: 128 GB — 1 150 000 Kz; 256 GB — 1 220 000 Kz. Confirma a capacidade e a disponibilidade connosco.', '{"legacy_id":52,"spec":"128 GB · 256 GB","preco_texto_original":"1 150 000 Kz"}'::jsonb, 'assets/produtos/iphone-16-pro-max.png', 1, false, false, 0, true),
  ('iPhone 16 Plus', 'iphone-16-plus', (select id from public.categories where slug = 'iphones'), 'novo', 1100000, false, 'Novo, selado e com garantia. Capacidades e preços: 128 GB — 1 100 000 Kz; 256 GB — 1 180 000 Kz. Confirma a capacidade e a disponibilidade connosco.', '{"legacy_id":53,"spec":"128 GB · 256 GB","preco_texto_original":"1 100 000 Kz"}'::jsonb, 'assets/produtos/iphone-16-pro-max.png', 1, false, false, 0, true),
  ('iPhone 15 Pro Max', 'iphone-15-pro-max', (select id from public.categories where slug = 'iphones'), 'novo', null, true, 'Novo, selado e com garantia. Disponível em 256 GB, com preço a confirmar. Fala connosco para saberes o valor atualizado.', '{"legacy_id":54,"spec":"256 GB","preco_texto_original":"Preço a confirmar"}'::jsonb, 'assets/produtos/iphone-15-pro.png', 1, false, false, 0, true),
  ('iPhone 15 Pro', 'iphone-15-pro', (select id from public.categories where slug = 'iphones'), 'usado', 749000, false, 'Usado verificado pela Grupo CC, com 98% de bateria e tudo funcional. Confirma o estado e a disponibilidade antes de comprar.', '{"legacy_id":2,"spec":"256 GB · Titânio natural · 98% bateria","preco_texto_original":"749 000 Kz"}'::jsonb, 'assets/produtos/iphone-15-pro.png', 1, false, false, 0, true),
  ('iPhone 14 Pro Max', 'iphone-14-pro-max', (select id from public.categories where slug = 'iphones'), 'novo', 899000, false, 'Novo, selado e com garantia. Disponível em 256 GB por 899 000 Kz. Confirma a disponibilidade connosco.', '{"legacy_id":18,"spec":"256 GB · Roxo profundo · Selado","preco_texto_original":"899 000 Kz"}'::jsonb, 'assets/produtos/iphone-14-pro-max.png', 1, false, false, 0, true),
  ('iPhone 14', 'iphone-14', (select id from public.categories where slug = 'iphones'), 'usado', 430000, false, 'Usado verificado pela Grupo CC, com 256 GB, 83% de bateria e tudo funcional. Confirma o estado e a disponibilidade antes de comprar.', '{"legacy_id":3,"spec":"256 GB · Bateria 83%","preco_texto_original":"430 000 Kz"}'::jsonb, 'assets/produtos/iphone-14.png', 1, false, false, 0, true),
  ('iPhone 13 Pro Max', 'iphone-13-pro-max', (select id from public.categories where slug = 'iphones'), 'usado', 549000, false, 'Usado verificado pela Grupo CC, com 92% de bateria e tudo funcional. Confirma o estado e a disponibilidade antes de comprar.', '{"legacy_id":19,"spec":"256 GB · Azul Sierra · 92% bateria","preco_texto_original":"549 000 Kz"}'::jsonb, 'assets/produtos/iphone-13-pro-max.png', 1, false, false, 0, true),
  ('iPhone 13', 'iphone-13', (select id from public.categories where slug = 'iphones'), 'usado', 390000, false, 'Usado verificado pela Grupo CC, com 128 GB, 97% de bateria e tudo funcional. Confirma o estado e a disponibilidade antes de comprar.', '{"legacy_id":4,"spec":"128 GB · Bateria 97%","preco_texto_original":"390 000 Kz"}'::jsonb, 'assets/produtos/iphone-13.png', 1, false, false, 0, true),
  ('iPhone 12', 'iphone-12', (select id from public.categories where slug = 'iphones'), 'usado', 250000, false, 'Usado verificado pela Grupo CC e totalmente funcional. Capacidades e preços: 64 GB com 75% de bateria — 250 000 Kz; 128 GB com 77% de bateria — 270 000 Kz. Confirma o estado e a disponibilidade antes de comprar.', '{"legacy_id":20,"spec":"64 GB · 128 GB","preco_texto_original":"250 000 Kz"}'::jsonb, 'assets/produtos/iphone-12.png', 1, false, false, 0, true),
  ('iPhone 12 Pro', 'iphone-12-pro', (select id from public.categories where slug = 'iphones'), 'usado', 370000, false, 'Usado verificado pela Grupo CC, com 128 GB, 80% de bateria e tudo funcional. Confirma o estado e a disponibilidade antes de comprar.', '{"legacy_id":55,"spec":"128 GB · Bateria 80%","preco_texto_original":"370 000 Kz"}'::jsonb, 'assets/produtos/iphone-13-pro-max.png', 1, false, false, 0, true),
  ('iPhone XR', 'iphone-xr', (select id from public.categories where slug = 'iphones'), 'usado', 190000, false, 'Usado verificado pela Grupo CC, com 64 GB, 97% de bateria e tudo funcional. Confirma o estado e a disponibilidade antes de comprar.', '{"legacy_id":21,"spec":"64 GB · Bateria 97%","preco_texto_original":"190 000 Kz"}'::jsonb, 'assets/produtos/iphone-xr.png', 1, false, false, 0, true),
  ('iPhone 11', 'iphone-11', (select id from public.categories where slug = 'iphones'), 'usado', 200000, false, 'Usado verificado pela Grupo CC, com 64 GB, 74% de bateria e tudo funcional. Confirma o estado e a disponibilidade antes de comprar.', '{"legacy_id":56,"spec":"64 GB · Bateria 74%","preco_texto_original":"200 000 Kz"}'::jsonb, 'assets/produtos/iphone-12.png', 1, false, false, 0, true),
  ('MacBook Air M3', 'macbook-air-m3', (select id from public.categories where slug = 'macbooks'), 'novo', 1199000, false, null, '{"legacy_id":5,"spec":"13\" · 16/256 GB · Starlight","preco_texto_original":"1 199 000 Kz"}'::jsonb, 'assets/produtos/macbook-air-m3.png', 1, false, false, 0, true),
  ('MacBook Pro 14" M3', 'macbook-pro-14-m3', (select id from public.categories where slug = 'macbooks'), 'usado', 1689000, false, null, '{"legacy_id":6,"spec":"16/512 GB · Cinza espacial","preco_texto_original":"1 689 000 Kz"}'::jsonb, 'assets/produtos/macbook-pro-14-m3.png', 1, false, false, 0, true),
  ('MacBook Pro 14" M1 Pro', 'macbook-pro-14-m1-pro', (select id from public.categories where slug = 'macbooks'), 'usado', 1149000, false, null, '{"legacy_id":23,"spec":"16/512 GB · Prata","preco_texto_original":"1 149 000 Kz"}'::jsonb, 'assets/produtos/macbook-pro-14-m1-pro.png', 1, false, false, 0, true),
  ('MacBook Pro 13" M1', 'macbook-pro-13-m1', (select id from public.categories where slug = 'macbooks'), 'usado', 849000, false, null, '{"legacy_id":24,"spec":"8/256 GB · Prata · Touch Bar","preco_texto_original":"849 000 Kz"}'::jsonb, 'assets/produtos/macbook-pro.png', 1, false, false, 0, true),
  ('MacBook Air M1', 'macbook-air-m1', (select id from public.categories where slug = 'macbooks'), 'usado', 799000, false, null, '{"legacy_id":7,"spec":"8/256 GB · Cinza espacial","preco_texto_original":"799 000 Kz"}'::jsonb, 'assets/produtos/macbook-air-m1.png', 1, false, false, 0, true),
  ('AirPods Pro 2', 'airpods-pro-2', (select id from public.categories where slug = 'airpods'), 'novo', 279000, false, null, '{"legacy_id":8,"spec":"Com estojo MagSafe (USB-C)","preco_texto_original":"279 000 Kz"}'::jsonb, 'assets/produtos/airpods-pro-2.png', 1, false, false, 0, true),
  ('AirPods 4.ª geração', 'airpods-4-geracao', (select id from public.categories where slug = 'airpods'), 'novo', 149000, false, null, '{"legacy_id":25,"spec":"Estojo de carga USB-C","preco_texto_original":"149 000 Kz"}'::jsonb, 'assets/produtos/airpods-4.png', 1, false, false, 0, true),
  ('AirPods 3.ª geração', 'airpods-3-geracao', (select id from public.categories where slug = 'airpods'), 'usado', 119000, false, null, '{"legacy_id":9,"spec":"Estojo standard","preco_texto_original":"119 000 Kz"}'::jsonb, 'assets/produtos/airpods-3.png', 1, false, false, 0, true),
  ('Capa MagSafe — iPhone 15/16 Pro', 'capa-magsafe-iphone-15-16-pro', (select id from public.categories where slug = 'acessorios'), 'novo', 39000, false, null, '{"legacy_id":10,"spec":"Transparente · Compatível com MagSafe","preco_texto_original":"39 000 Kz"}'::jsonb, 'assets/produtos/capa-magsafe.png', 1, false, false, 0, true),
  ('Carregador USB-C 20 W', 'carregador-usb-c-20-w', (select id from public.categories where slug = 'acessorios'), 'novo', 25000, false, null, '{"legacy_id":11,"spec":"Carga rápida · 20 W","preco_texto_original":"25 000 Kz"}'::jsonb, 'assets/produtos/carregador-20w.png', 1, false, false, 0, true),
  ('Cabo USB-C para Lightning', 'cabo-usb-c-para-lightning', (select id from public.categories where slug = 'acessorios'), 'novo', 15000, false, null, '{"legacy_id":12,"spec":"1 m · MFi certificado","preco_texto_original":"15 000 Kz"}'::jsonb, 'assets/produtos/cabo-usb-c-lightning.png', 1, false, false, 0, true),
  ('Camisola França — Casa', 'camisola-franca-casa', (select id from public.categories where slug = 'team'), 'novo', 12000, false, 'Camisola da seleção francesa, equipamento principal 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.', '{"legacy_id":34,"spec":"Equipamento principal 25/26 · Tamanhos S–XXL","preco_texto_original":"12 000 Kz"}'::jsonb, 'assets/produtos/camisola-franca-casa-2526.jpg', 1, false, false, 0, true),
  ('Camisola Croácia — Fora', 'camisola-croacia-fora', (select id from public.categories where slug = 'team'), 'novo', 12000, false, 'Camisola da seleção croata, equipamento alternativo 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.', '{"legacy_id":35,"spec":"Equipamento alternativo 25/26 · Tamanhos S–XXL","preco_texto_original":"12 000 Kz"}'::jsonb, 'assets/produtos/camisola-croacia-fora-2526.jpg', 1, false, false, 0, true),
  ('Camisola Espanha — Casa', 'camisola-espanha-casa', (select id from public.categories where slug = 'team'), 'novo', 12000, false, 'Camisola da seleção espanhola, equipamento principal 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.', '{"legacy_id":36,"spec":"Equipamento principal 25/26 · Tamanhos S–XXL","preco_texto_original":"12 000 Kz"}'::jsonb, 'assets/produtos/camisola-espanha-casa-2526.jpg', 1, false, false, 0, true),
  ('Camisola Inglaterra — Casa', 'camisola-inglaterra-casa', (select id from public.categories where slug = 'team'), 'novo', 12000, false, 'Camisola da seleção inglesa, equipamento principal 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.', '{"legacy_id":37,"spec":"Equipamento principal 25/26 · Tamanhos S–XXL","preco_texto_original":"12 000 Kz"}'::jsonb, 'assets/produtos/camisola-inglaterra-casa-2526.jpg', 1, false, false, 0, true),
  ('Camisola México — Fora', 'camisola-mexico-fora', (select id from public.categories where slug = 'team'), 'novo', 12000, false, 'Camisola da seleção mexicana, equipamento alternativo 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.', '{"legacy_id":38,"spec":"Equipamento alternativo 25/26 · Tamanhos S–XXL","preco_texto_original":"12 000 Kz"}'::jsonb, 'assets/produtos/camisola-mexico-fora-2526.jpg', 1, false, false, 0, true),
  ('Camisola Argentina — Casa', 'camisola-argentina-casa', (select id from public.categories where slug = 'team'), 'novo', 12000, false, 'Camisola da seleção argentina, equipamento principal 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.', '{"legacy_id":39,"spec":"Equipamento principal 25/26 · Tamanhos S–XXL","preco_texto_original":"12 000 Kz"}'::jsonb, 'assets/produtos/camisola-argentina-casa-2526.jpg', 1, false, false, 0, true),
  ('Camisola Brasil — Fora', 'camisola-brasil-fora', (select id from public.categories where slug = 'team'), 'novo', 12000, false, 'Camisola da seleção brasileira, equipamento alternativo 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.', '{"legacy_id":40,"spec":"Equipamento alternativo 25/26 · Tamanhos S–XXL","preco_texto_original":"12 000 Kz"}'::jsonb, 'assets/produtos/camisola-brasil-fora-2526.jpg', 1, false, false, 0, true),
  ('Camisola Espanha — Fora', 'camisola-espanha-fora', (select id from public.categories where slug = 'team'), 'novo', 12000, false, 'Camisola da seleção espanhola, equipamento alternativo 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.', '{"legacy_id":41,"spec":"Equipamento alternativo 25/26 · Tamanhos S–XXL","preco_texto_original":"12 000 Kz"}'::jsonb, 'assets/produtos/camisola-espanha-fora-2526.jpg', 1, false, false, 0, true),
  ('Camisola Chelsea — Fora', 'camisola-chelsea-fora', (select id from public.categories where slug = 'team'), 'novo', 12000, false, 'Camisola do Chelsea, equipamento alternativo 26/27. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.', '{"legacy_id":42,"spec":"Equipamento alternativo 26/27 · Tamanhos S–XXL","preco_texto_original":"12 000 Kz"}'::jsonb, 'assets/produtos/camisola-chelsea-fora-2627.jpg', 1, false, false, 0, true),
  ('Camisola Liverpool — Casa', 'camisola-liverpool-casa', (select id from public.categories where slug = 'team'), 'novo', 12000, false, 'Camisola do Liverpool, equipamento principal 26/27. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.', '{"legacy_id":43,"spec":"Equipamento principal 26/27 · Tamanhos S–XXL","preco_texto_original":"12 000 Kz"}'::jsonb, 'assets/produtos/camisola-liverpool-casa-2627.jpg', 1, false, false, 0, true),
  ('Camisola Sporting CP — Casa', 'camisola-sporting-cp-casa', (select id from public.categories where slug = 'team'), 'novo', 12000, false, 'Camisola do Sporting CP, equipamento principal 26/27. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.', '{"legacy_id":44,"spec":"Equipamento principal 26/27 · Tamanhos S–XXL","preco_texto_original":"12 000 Kz"}'::jsonb, 'assets/produtos/camisola-sporting-cp-casa-2627.jpg', 1, false, false, 0, true),
  ('Camisola Real Madrid — Casa', 'camisola-real-madrid-casa', (select id from public.categories where slug = 'team'), 'novo', 12000, false, 'Camisola do Real Madrid, equipamento principal 26/27. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.', '{"legacy_id":45,"spec":"Equipamento principal 26/27 · Tamanhos S–XXL","preco_texto_original":"12 000 Kz"}'::jsonb, 'assets/produtos/camisola-real-madrid-casa-2627.jpg', 1, false, false, 0, true),
  ('Camisola Barcelona — Fora', 'camisola-barcelona-fora', (select id from public.categories where slug = 'team'), 'novo', 12000, false, 'Camisola do Barcelona, equipamento alternativo 26/27. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.', '{"legacy_id":46,"spec":"Equipamento alternativo 26/27 · Tamanhos S–XXL","preco_texto_original":"12 000 Kz"}'::jsonb, 'assets/produtos/camisola-barcelona-fora-2627.jpg', 1, false, false, 0, true),
  ('Camisola Barcelona — Casa', 'camisola-barcelona-casa', (select id from public.categories where slug = 'team'), 'novo', 12000, false, 'Camisola do Barcelona, equipamento principal 26/27. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.', '{"legacy_id":47,"spec":"Equipamento principal 26/27 · Tamanhos S–XXL","preco_texto_original":"12 000 Kz"}'::jsonb, 'assets/produtos/camisola-barcelona-casa-2627.jpg', 1, false, false, 0, true)
on conflict (slug) do update set
  nome = excluded.nome,
  category_id = excluded.category_id,
  estado = excluded.estado,
  preco_kz = excluded.preco_kz,
  preco_a_confirmar = excluded.preco_a_confirmar,
  descricao = excluded.descricao,
  especificacoes = excluded.especificacoes,
  imagem_principal = excluded.imagem_principal,
  destaque = excluded.destaque,
  novidade = excluded.novidade,
  ativo = true;


-- ─── NOVIDADES (NOVELTIES) ───────────────────────────────────
insert into public.products
  (nome, slug, category_id, estado, preco_kz, preco_a_confirmar, descricao,
   especificacoes, imagem_principal, stock, destaque, novidade, ordem_novidade, ativo)
values
  ('iPhone 17 Pro', 'novidade-iphone-17-pro', (select id from public.categories where slug = 'iphones'), 'novo', 1299000, false, 'Novo, selado, com garantia Apple e fatura. Potência de topo num formato compacto, a um preço de amigo.', '{"legacy_id":"novo-1","origem":"novidade","spec":"256 GB · 6,3\"","preco_texto_original":"1 299 000 Kz"}'::jsonb, 'assets/iphone-18-pro-max-novidade.png', 1, true, true, 1, true),
  ('iPhone 18 Pro Max', 'novidade-iphone-18-pro-max', (select id from public.categories where slug = 'iphones'), 'novo', 1599000, false, 'O topo de gama em Burgundy, com 512 GB, selado e com garantia Apple. Uma novidade que vai desaparecer depressa.', '{"legacy_id":"novo-5","origem":"novidade","spec":"512 GB · Burgundy","preco_texto_original":"1 599 000 Kz"}'::jsonb, 'assets/iphone-17-pro-novidade.png', 1, false, true, 2, true),
  ('iPhone Duo', 'novidade-iphone-duo', (select id from public.categories where slug = 'iphones'), 'novo', 2499000, false, 'Dobrável, 2 TB e acabamento Branco estelar. Uma peça de coleção para quem quer marcar a diferença.', '{"legacy_id":"novo-6","origem":"novidade","spec":"2 TB · Dobrável · Branco estelar","preco_texto_original":"2 499 000 Kz"}'::jsonb, 'assets/iphone-duo-novidade.png', 1, false, true, 3, true),
  ('iPhone 16 Pro Max', 'novidade-iphone-16-pro-max', (select id from public.categories where slug = 'iphones'), 'novo', 1350000, false, 'Titânio deserto, 256 GB e garantia. Uma novidade que não dura muito na loja.', '{"legacy_id":"novo-2","origem":"novidade","spec":"256 GB · Titânio deserto","preco_texto_original":"1 350 000 Kz"}'::jsonb, 'assets/produtos/iphone-16-pro-max.png', 1, false, true, 4, true),
  ('MacBook Air M3', 'novidade-macbook-air-m3', (select id from public.categories where slug = 'macbooks'), 'novo', 1199000, false, 'Leve, silencioso e com chip M3. Ideal para trabalho, estudo e criação.', '{"legacy_id":"novo-3","origem":"novidade","spec":"13\" · 16/256 GB · Starlight","preco_texto_original":"1 199 000 Kz"}'::jsonb, 'assets/produtos/macbook-air-m3.png', 1, false, true, 5, true),
  ('AirPods Pro 2', 'novidade-airpods-pro-2', (select id from public.categories where slug = 'airpods'), 'novo', 279000, false, 'Cancelamento ativo de ruído, áudio espacial e estojo MagSafe USB-C.', '{"legacy_id":"novo-4","origem":"novidade","spec":"Com estojo MagSafe (USB-C)","preco_texto_original":"279 000 Kz"}'::jsonb, 'assets/produtos/airpods-pro-2.png', 1, false, true, 6, true)
on conflict (slug) do update set
  nome = excluded.nome,
  category_id = excluded.category_id,
  estado = excluded.estado,
  preco_kz = excluded.preco_kz,
  preco_a_confirmar = excluded.preco_a_confirmar,
  descricao = excluded.descricao,
  especificacoes = excluded.especificacoes,
  imagem_principal = excluded.imagem_principal,
  destaque = excluded.destaque,
  novidade = excluded.novidade,
  ordem_novidade = excluded.ordem_novidade,
  ativo = true;


-- ─── IMAGENS DOS PRODUTOS ────────────────────────────────────
insert into public.product_images (product_id, url, ordem)
select p.id, p.imagem_principal, 1
from public.products p
where p.imagem_principal is not null
  and not exists (
    select 1 from public.product_images i
    where i.product_id = p.id and i.url = p.imagem_principal
  );


-- ─── DEFINIÇÕES DA LOJA ──────────────────────────────────────
insert into public.site_settings (chave, valor)
values
  ('whatsapp', '244938109774'),
  ('telefone', '244941569610'),
  ('morada', 'Rua da Samba, defronte a Administração
Luanda, Angola'),
  ('instagram', 'https://www.instagram.com/grupo_cc_oficial/'),
  ('instagram_team', 'https://www.instagram.com/representaoteuteam/'),
  ('horario', 'Horário a confirmar')
on conflict (chave) do update set valor = excluded.valor;

-- Fim da FASE 4.
