#!/usr/bin/env node
'use strict';

/**
 * Regenera supabase/seed.sql a partir de js/produtos.js.
 *
 * Uso:
 *   node scripts/generate-seed.js          # escreve o seed
 *   node scripts/generate-seed.js --check  # só verifica se está atualizado
 *
 * O bloco das novidades, as categorias, as imagens e as definições da loja
 * são preservados. Apenas os blocos de produtos regulares e Samsung são
 * reconstruídos. Os slugs existentes são mantidos; para produtos novos,
 * gera um slug determinístico e acrescenta "-novo" em caso de colisão.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const catalogPath = path.join(root, 'js', 'produtos.js');
const seedPath = path.join(root, 'supabase', 'seed.sql');
const checkOnly = process.argv.includes('--check');

function loadCatalog() {
  const context = { console };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(catalogPath, 'utf8'), context, { filename: catalogPath });
  const list = context.GC_PRODUTOS;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('GC_PRODUTOS não encontrado ou vazio em js/produtos.js.');
  }
  return list;
}

function readSlugMap(seed) {
  const map = {};
  seed.split(/\r?\n/).forEach((line) => {
    const match = line.match(/^\s*\('((?:[^']|'')*)',\s*'([^']+)'.*"legacy_id":("?[^",}]+"?)/);
    if (!match) return;
    let legacy = match[3];
    if (legacy.startsWith('"') && legacy.endsWith('"')) legacy = legacy.slice(1, -1);
    if (!map[String(legacy)]) map[String(legacy)] = match[2];
  });
  return map;
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70) || 'produto';
}

function formatKz(value) {
  if (value === null || value === undefined || value === '') return 'Preço a confirmar';
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Kz';
}

function sqlString(value) {
  if (value === null || value === undefined) return 'null';
  return "'" + String(value).replace(/'/g, "''") + "'";
}

function sqlJson(value) {
  return "'" + JSON.stringify(value).replace(/'/g, "''") + "'::jsonb";
}

function brandFor(product) {
  const brand = String(product.marca || '').trim();
  if (brand) return brand;
  if (product.categoria === 'samsung') return 'Samsung';
  if (product.categoria === 'team') return 'Representa o Teu Team';
  return 'Apple';
}

function specsFor(product) {
  const specs = {
    legacy_id: product.id,
    marca: brandFor(product),
    armazenamento: String(product.armazenamento || ''),
    bateria: String(product.bateria || ''),
    detalhes: String(product.detalhes || ''),
    spec: [product.armazenamento, product.bateria ? 'Bateria ' + product.bateria : '', product.detalhes]
      .filter(Boolean)
      .join(' · '),
    preco_texto_original: product.preco === null || product.preco === undefined
      ? 'Preço a confirmar'
      : formatKz(product.preco)
  };
  if (product.precosCapacidade) specs.precos_capacidade = product.precosCapacidade;
  return specs;
}

function slugFor(product, slugByLegacy, usedSlugs) {
  const legacy = String(product.id);
  if (slugByLegacy[legacy]) return slugByLegacy[legacy];

  const base = slugify(product.nome);
  let slug = base;
  let n = 1;
  while (usedSlugs.has(slug)) {
    slug = base + (n === 1 ? '-novo' : '-' + (n + 1));
    n += 1;
  }
  usedSlugs.add(slug);
  return slug;
}

function rowFor(product, slugByLegacy, usedSlugs) {
  const price = product.preco === null || product.preco === undefined ? null : product.preco;
  return '  (' + [
    sqlString(product.nome),
    sqlString(slugFor(product, slugByLegacy, usedSlugs)),
    '(select id from public.categories where slug = ' + sqlString(product.categoria) + ')',
    sqlString(product.novo === false ? 'usado' : 'novo'),
    price === null ? 'null' : String(price),
    price === null ? 'true' : 'false',
    product.descricao ? sqlString(product.descricao) : 'null',
    sqlJson(specsFor(product)),
    product.imagem ? sqlString(product.imagem) : 'null',
    product.disponivel === false ? '0' : '1',
    'false',
    'false',
    '0',
    'true'
  ].join(', ') + ')';
}

function productBlock(comment, rows, eol) {
  const lines = [
    comment,
    'insert into public.products',
    '  (nome, slug, category_id, estado, preco_kz, preco_a_confirmar, descricao,',
    '   especificacoes, imagem_principal, stock, destaque, novidade, ordem_novidade, ativo)',
    'values',
    rows.join(',' + eol),
    'on conflict (slug) do update set',
    '  nome = excluded.nome,',
    '  category_id = excluded.category_id,',
    '  estado = excluded.estado,',
    '  preco_kz = excluded.preco_kz,',
    '  preco_a_confirmar = excluded.preco_a_confirmar,',
    '  descricao = excluded.descricao,',
    '  especificacoes = excluded.especificacoes,',
    '  imagem_principal = excluded.imagem_principal,',
    '  stock = excluded.stock,',
    '  destaque = excluded.destaque,',
    '  novidade = excluded.novidade,',
    '  ordem_novidade = excluded.ordem_novidade,',
    '  ativo = true;'
  ];
  return lines.join(eol) + eol + eol + eol;
}

function validateOutput(output, catalog) {
  const productLines = output.split(/\r?\n/).filter((line) => {
    return line.startsWith("  ('") && line.includes('"legacy_id"');
  });
  const slugs = productLines.map((line) => {
    const match = line.match(/^\s*\('(?:[^']|'')*',\s*'([^']+)'/);
    return match ? match[1] : '';
  });
  const duplicateSlugs = slugs.filter((slug, index) => slugs.indexOf(slug) !== index);
  if (duplicateSlugs.length) {
    throw new Error('Slugs repetidos no seed: ' + Array.from(new Set(duplicateSlugs)).join(', '));
  }
  if (productLines.length !== catalog.length) {
    throw new Error('O seed teria ' + productLines.length + ' produtos, mas o catálogo tem ' + catalog.length + '.');
  }
  const duplicateIds = catalog
    .map((product) => String(product.id))
    .filter((id, index, ids) => ids.indexOf(id) !== index);
  if (duplicateIds.length) {
    throw new Error('Ids repetidos no catálogo: ' + Array.from(new Set(duplicateIds)).join(', '));
  }
}

function main() {
  const catalog = loadCatalog();
  const seed = fs.readFileSync(seedPath, 'utf8');
  const eol = seed.includes('\r\n') ? '\r\n' : '\n';
  const slugByLegacy = readSlugMap(seed);
  const usedSlugs = new Set(Object.values(slugByLegacy));

  const regular = catalog.filter((product) => !String(product.id).startsWith('novo-'));
  const mainProducts = regular.filter((product) => product.categoria !== 'samsung');
  const samsungProducts = regular.filter((product) => product.categoria === 'samsung');

  const mainComment = '-- ─── PRODUTOS (PRODUCTS) ─────────────────────────────────────';
  const samsungComment = '-- ─── PRODUTOS SAMSUNG ────────────────────────────────────────';
  const noveltiesComment = '-- ─── NOVIDADES (NOVELTIES) ───────────────────────────────────';

  const mainStart = seed.indexOf(mainComment);
  const samsungStart = seed.indexOf(samsungComment);
  const noveltiesStart = seed.indexOf(noveltiesComment);
  if (mainStart < 0 || samsungStart < 0 || noveltiesStart < 0) {
    throw new Error('Marcadores de blocos não encontrados em supabase/seed.sql.');
  }

  const newMain = productBlock(mainComment, mainProducts.map((product) => rowFor(product, slugByLegacy, usedSlugs)), eol);
  const newSamsung = productBlock(samsungComment, samsungProducts.map((product) => rowFor(product, slugByLegacy, usedSlugs)), eol);
  let output = seed.slice(0, mainStart) + newMain + newSamsung + seed.slice(noveltiesStart);

  output = output.replace(
    /--\s+\d+ produtos regulares \(inclui \d+ Samsung\)/,
    '--   ' + regular.length + ' produtos regulares (inclui ' + samsungProducts.length + ' Samsung)'
  );

  validateOutput(output, catalog);

  console.log('catálogo: ' + catalog.length + ' produtos');
  console.log('regulares: ' + regular.length + ' | Samsung: ' + samsungProducts.length);
  console.log('novidades preservadas: ' + (catalog.length - regular.length));

  if (checkOnly) {
    if (output !== seed) {
      console.error('supabase/seed.sql está desatualizado. Corre sem --check para o regenerar.');
      process.exitCode = 1;
      return;
    }
    console.log('supabase/seed.sql está atualizado.');
    return;
  }

  fs.writeFileSync(seedPath, output, 'utf8');
  console.log('supabase/seed.sql regenerado.');
}

try {
  main();
} catch (error) {
  console.error('Erro: ' + (error && error.message ? error.message : error));
  process.exitCode = 1;
}
