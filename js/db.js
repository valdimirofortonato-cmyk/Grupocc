/* ══════════════════════════════════════════════════════════
   GRUPO CC — camada de acesso ao Supabase
   ══════════════════════════════════════════════════════════

   Requer (nesta ordem, antes deste ficheiro):
     js/config.js
     https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2

   Se a configuração estiver com placeholders ou o CDN falhar,
   todas as funções devolvem valores vazios/null e o site
   continua a usar o catálogo local de js/produtos.js (fallback).

   Nunca usar service_role aqui: toda a segurança vem de RLS.
   ══════════════════════════════════════════════════════════ */

'use strict';

(function (global) {
  var cfg = global.GC_CONFIG || {};
  var url = String(cfg.SUPABASE_URL || '').trim();
  var key = String(cfg.SUPABASE_ANON_KEY || '').trim();
  var configured = /^https:\/\/[^/]+\.supabase\.co\/?$/.test(url)
    && key.length > 20
    && key.indexOf('COLOCA_AQUI') === -1;

  var client = null;
  if (configured && global.supabase && global.supabase.createClient) {
    try {
      client = global.supabase.createClient(url, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false
        }
      });
    } catch (e) {
      client = null;
    }
  }

  var categoriesCache = null;

  function formatKz(value) {
    if (value === null || value === undefined || value === '') return 'Preço a confirmar';
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Kz';
  }

  function normalize(str) {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function mapProduct(row, cats) {
    var specs = row.especificacoes || {};
    var caps = specs.precos_capacidade || {};
    var cat = cats[row.category_id] || {};
    var catSlug = cat.slug || 'acessorios';
    var brand = specs.marca || (catSlug === 'samsung' ? 'Samsung' : (catSlug === 'team' ? 'Representa o Teu Team' : 'Apple'));
    var priceCaps = {};

    if (caps['64 GB']) priceCaps.price_cap64 = formatKz(caps['64 GB']);
    if (caps['128 GB']) priceCaps.price_cap128 = formatKz(caps['128 GB']);
    if (caps['256 GB']) priceCaps.price_cap256 = formatKz(caps['256 GB']);
    if (caps['512 GB']) priceCaps.price_cap512 = formatKz(caps['512 GB']);
    if (caps['1 TB']) priceCaps.price_cap1tb = formatKz(caps['1 TB']);
    if (caps['2 TB']) priceCaps.price_cap2tb = formatKz(caps['2 TB']);

    return {
      id: row.id,
      slug: row.slug,
      cat: catSlug,
      brand: brand,
      name: row.nome,
      spec: specs.spec || '',
      price: row.preco_a_confirmar ? 'Preço a confirmar' : formatKz(row.preco_kz),
      priceValue: row.preco_kz,
      condition: row.estado || 'novo',
      image: row.imagem_principal || '',
      desc: row.descricao || '',
      art: specs.art || undefined,
      priceCaps: priceCaps,
      specs: specs,
      available: Number(row.stock) > 0,
      novidade: !!row.novidade,
      ordemNovidade: row.ordem_novidade || 0,
      destaque: !!row.destaque
    };
  }

  async function loadCategories() {
    if (categoriesCache) return categoriesCache;
    if (!client) return {};

    var res = await client
      .from('categories')
      .select('id,nome,slug,icone,etiqueta,plural,ordem,ativa')
      .eq('ativa', true)
      .order('ordem', { ascending: true });

    if (res.error) return {};

    categoriesCache = {};
    (res.data || []).forEach(function (row) {
      categoriesCache[row.id] = row;
    });
    return categoriesCache;
  }

  async function getCategories() {
    var cats = await loadCategories();
    return Object.keys(cats).map(function (id) {
      var row = cats[id];
      return {
        id: row.id,
        key: row.slug,
        slug: row.slug,
        nome: row.nome,
        icone: row.icone,
        etiqueta: row.etiqueta,
        plural: row.plural,
        ordem: row.ordem
      };
    });
  }

  async function getProducts(filtros) {
    filtros = filtros || {};
    if (!client) return [];

    var query = client
      .from('products')
      .select('id,nome,slug,category_id,estado,preco_kz,preco_a_confirmar,descricao,especificacoes,imagem_principal,stock,destaque,novidade,ordem_novidade')
      .eq('ativo', true);

    if (filtros.novidade) query = query.eq('novidade', true);
    else query = query.eq('novidade', false);
    if (filtros.destaque) query = query.eq('destaque', true);

    var cats = await loadCategories();

    if (filtros.cat) {
      var found = null;
      Object.keys(cats).forEach(function (id) {
        if (cats[id].slug === filtros.cat) found = id;
      });
      if (!found) return [];
      query = query.eq('category_id', found);
    }

    var res = await query.order('nome', { ascending: true });
    if (res.error) return [];

    var list = (res.data || []).map(function (row) {
      return mapProduct(row, cats);
    });

    if (filtros.q) {
      var q = normalize(filtros.q);
      list = list.filter(function (p) {
        return normalize(p.name + ' ' + p.spec + ' ' + p.desc + ' ' + p.price).indexOf(q) !== -1;
      });
    }

    if (filtros.limit) list = list.slice(0, filtros.limit);
    return list;
  }

  async function getNovelties() {
    var list = await getProducts({ novidade: true });
    return list.sort(function (a, b) {
      return (a.ordemNovidade || 0) - (b.ordemNovidade || 0);
    });
  }

  async function getSiteSettings() {
    if (!client) return {};
    var res = await client.from('site_settings').select('chave,valor').eq('ativo', true);
    if (res.error) return {};

    var settings = {};
    (res.data || []).forEach(function (row) {
      settings[row.chave] = row.valor;
    });
    return settings;
  }

  async function createOrder(payload) {
    if (!client) return null;
    payload = payload || {};

    var itens = (payload.itens || []).map(function (item) {
      return {
        product_id: item.product_id || null,
        quantidade: Math.max(parseInt(item.quantidade, 10) || 1, 1),
        preco_unitario_kz: Math.max(parseInt(item.preco_unitario_kz, 10) || 0, 0)
      };
    });

    var total = itens.reduce(function (sum, item) {
      return sum + item.quantidade * item.preco_unitario_kz;
    }, 0);

    var args = {
      p_nome: String(payload.nome || 'Contacto WhatsApp'),
      p_telefone: String(payload.telefone || 'A confirmar'),
      p_notas: String(payload.notas || ''),
      p_total_kz: total,
      p_items: itens
    };

    var res = await client.rpc('create_order', args);
    if (!res.error) return res.data || true;

    /* Fallback: inserção direta (sem RETURNING, porque o anon não lê). */
    var order = await client.from('orders').insert({
      nome_cliente: args.p_nome,
      telefone: args.p_telefone,
      notas: args.p_notas,
      total_kz: total
    });
    return order.error ? null : true;
  }

  async function createGoldQuote(payload) {
    if (!client) return null;
    payload = payload || {};
    var peso = String(payload.peso || '').replace(',', '.');

    var row = {
      tipo_peca: String(payload.tipo || ''),
      quilates: String(payload.quilates || ''),
      peso_g: peso ? parseFloat(peso) : null,
      contacto: String(payload.contacto || '')
    };

    var res = await client.from('gold_quotes').insert(row);
    return res.error ? null : row;
  }

  async function sendContactMessage(payload) {
    if (!client) return null;
    payload = payload || {};

    var row = {
      nome: String(payload.nome || ''),
      contacto: String(payload.contacto || ''),
      assunto: String(payload.assunto || ''),
      mensagem: String(payload.mensagem || '')
    };

    var res = await client.from('contact_messages').insert(row);
    return res.error ? null : row;
  }

  global.GCDB = {
    isConfigured: function () { return !!client; },
    getClient: function () { return client; },
    formatKz: formatKz,
    getCategories: getCategories,
    getProducts: getProducts,
    getNovelties: getNovelties,
    getSiteSettings: getSiteSettings,
    createOrder: createOrder,
    createGoldQuote: createGoldQuote,
    sendContactMessage: sendContactMessage
  };
})(window);
