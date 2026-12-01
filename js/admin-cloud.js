/* ══════════════════════════════════════════════════════════
   GRUPO CC — camada Supabase do painel de administração
   ══════════════════════════════════════════════════════════

   Requer, antes deste ficheiro:
     js/config.js
     https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2

   Expõe window.GCAdminDB com a mesma API síncrona de leitura
   usada por js/admin.js, alimentada por um cache carregado
   depois do login. As escritas são assíncronas e usam RLS.

   Nunca usar service_role aqui.
   ══════════════════════════════════════════════════════════ */

'use strict';

(function (global) {
  var cfg = global.GC_CONFIG || {};
  var url = String(cfg.SUPABASE_URL || '').trim();
  var key = String(cfg.SUPABASE_ANON_KEY || '').trim();
  var configured = /^https:\/\/[^/]+\.supabase\.co\/?$/.test(url)
    && key.length > 20
    && key.indexOf('COLOCA_AQUI') === -1;

  if (!configured || !global.supabase || !global.supabase.createClient) return;

  var client = global.supabase.createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false
    }
  });

  var cache = {
    categories: [],
    products: [],
    settings: {},
    orders: [],
    users: []
  };
  var currentUser = null;

  /* ─── HELPERS ──────────────────────────────────────────── */
  function nowIso() { return new Date().toISOString(); }

  function uuid() {
    if (global.crypto && global.crypto.randomUUID) return global.crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      var v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  function formatKz(value) {
    if (value === null || value === undefined || value === '') return 'Preço a confirmar';
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Kz';
  }

  function normalizePhone(value) {
    return String(value || '').replace(/\D/g, '');
  }

  function waNumber(value) {
    var digits = normalizePhone(value);
    return digits.length === 9 ? '244' + digits : digits;
  }

  function formatPhone(value) {
    var digits = normalizePhone(value);
    if (digits.length === 12 && digits.slice(0, 3) === '244') {
      return '+244 ' + digits.slice(3, 6) + ' ' + digits.slice(6, 9) + ' ' + digits.slice(9);
    }
    if (digits.length === 9) {
      return '+244 ' + digits.slice(0, 3) + ' ' + digits.slice(3, 6) + ' ' + digits.slice(6);
    }
    return String(value || '');
  }

  function slugify(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 70) || 'produto';
  }

  function parseMoney(value) {
    var text = String(value || '').trim();
    if (!text) return null;
    if (/confirmar/i.test(text)) return { preco_kz: null, preco_a_confirmar: true };
    var digits = text.replace(/\D/g, '');
    if (!digits) return null;
    return { preco_kz: parseInt(digits, 10), preco_a_confirmar: false };
  }

  var CAP_KEYS = {
    price_cap64: '64 GB',
    price_cap128: '128 GB',
    price_cap256: '256 GB',
    price_cap512: '512 GB',
    price_cap1tb: '1 TB',
    price_cap2tb: '2 TB'
  };

  function parseCaps(priceCaps) {
    var out = {};
    Object.keys(CAP_KEYS).forEach(function (field) {
      var parsed = parseMoney(priceCaps && priceCaps[field]);
      if (parsed && parsed.preco_kz !== null) out[CAP_KEYS[field]] = parsed.preco_kz;
    });
    return out;
  }

  function categoryId(slug) {
    var found = cache.categories.filter(function (c) { return c.slug === slug; })[0];
    return found ? found.id : null;
  }

  function categorySlug(id) {
    var found = cache.categories.filter(function (c) { return c.id === id; })[0];
    return found ? found.slug : 'acessorios';
  }

  /* ─── SINCRONIZAÇÃO COM js/produtos.js ─────────────────── */
  function catalogProducts() {
    var list = global.GC_PRODUTOS;
    return Array.isArray(list) ? list : [];
  }

  function legacyId(row) {
    var specs = row && row.especificacoes;
    if (!specs || specs.legacy_id === undefined || specs.legacy_id === null) return '';
    return String(specs.legacy_id);
  }

  function syncSpec(item) {
    var parts = [];
    if (item.armazenamento) parts.push(String(item.armazenamento).trim());
    if (item.bateria) parts.push('Bateria ' + String(item.bateria).trim());
    if (item.detalhes) parts.push(String(item.detalhes).trim());
    return parts.join(' · ');
  }

  function syncPrice(item) {
    var parsed = parseMoney(item.preco);
    return parsed || { preco_kz: null, preco_a_confirmar: true };
  }

  function syncCaps(item) {
    var caps = {};
    var source = item.precosCapacidade;
    if (!source || typeof source !== 'object') return caps;
    Object.keys(source).forEach(function (cap) {
      var parsed = parseMoney(source[cap]);
      if (parsed && parsed.preco_kz !== null) caps[cap] = parsed.preco_kz;
    });
    return caps;
  }

  function syncBrand(item) {
    var brand = String(item.marca || '').trim();
    if (brand) return brand;
    if (item.categoria === 'samsung') return 'Samsung';
    if (item.categoria === 'team') return 'Representa o Teu Team';
    return 'Apple';
  }

  function buildSyncRow(item, existing, noveltyOrder) {
    var old = existing || {};
    var specs = old.especificacoes && typeof old.especificacoes === 'object'
      ? Object.assign({}, old.especificacoes) : {};
    var price = syncPrice(item);
    var caps = syncCaps(item);
    var isNew = !existing;

    specs.legacy_id = item.id;
    specs.marca = syncBrand(item);
    specs.armazenamento = String(item.armazenamento || '');
    specs.bateria = String(item.bateria || '');
    specs.detalhes = String(item.detalhes || '');
    specs.spec = syncSpec(item);
    specs.preco_texto_original = price.preco_a_confirmar ? 'Preço a confirmar' : formatKz(price.preco_kz);
    if (Object.keys(caps).length) specs.precos_capacidade = caps;
    else delete specs.precos_capacidade;

    return {
      id: old.id || uuid(),
      nome: String(item.nome || '').trim(),
      slug: old.slug || (slugify(item.nome) + '-' + uuid().slice(0, 8)),
      category_id: categoryId(item.categoria) || old.category_id || null,
      estado: item.novo === false ? 'usado' : 'novo',
      preco_kz: price.preco_kz,
      preco_a_confirmar: !!price.preco_a_confirmar,
      descricao: item.descricao ? String(item.descricao).trim() : null,
      especificacoes: specs,
      imagem_principal: item.imagem ? String(item.imagem).trim() : (old.imagem_principal || null),
      stock: item.disponivel === false ? 0 : 1,
      /* No ficheiro, destaque marca as novidades da montra. Em registos
         existentes preservamos a organização atual; novos produtos com
         destaque: true entram diretamente como novidade. */
      destaque: isNew ? !!item.destaque : !!old.destaque,
      novidade: isNew ? !!item.destaque : !!old.novidade,
      ordem_novidade: isNew && item.destaque ? noveltyOrder : (old.ordem_novidade || 0),
      ativo: old.ativo === undefined ? true : !!old.ativo
    };
  }

  function buildCatalogPlan() {
    var list = catalogProducts();
    var byLegacy = {};
    var plan = { source: list.length, create: [], update: [], remove: [], invalid: [] };
    var seen = {};
    var noveltyOrder = cache.products.reduce(function (max, row) {
      return Math.max(max, Number(row.ordem_novidade) || 0);
    }, 0);

    cache.products.forEach(function (row) {
      var key = legacyId(row);
      if (key && !byLegacy[key]) byLegacy[key] = row;
    });

    list.forEach(function (item) {
      var key = item && item.id !== undefined && item.id !== null ? String(item.id) : '';
      var name = item && item.nome ? String(item.nome).trim() : '';
      if (!key) {
        plan.invalid.push({ id: '', nome: name || '(sem nome)', error: 'O produto não tem id.' });
        return;
      }
      if (seen[key]) {
        plan.invalid.push({ id: item.id, nome: name || '(sem nome)', error: 'O id «' + key + '» está repetido no ficheiro.' });
        return;
      }
      seen[key] = true;

      if (!categoryId(item.categoria)) {
        plan.invalid.push({ id: item.id, nome: name || '(sem nome)', error: 'A categoria «' + (item.categoria || '—') + '» não existe no Supabase.' });
        return;
      }
      if (!name) {
        plan.invalid.push({ id: item.id, nome: '(sem nome)', error: 'O produto não tem nome.' });
        return;
      }

      var existing = byLegacy[key] || null;
      if (!existing && item.destaque) noveltyOrder += 1;
      var row = buildSyncRow(item, existing, noveltyOrder);
      if (existing) plan.update.push({ item: item, existing: existing, row: row });
      else plan.create.push({ item: item, row: row });
    });

    cache.products.forEach(function (row) {
      var key = legacyId(row);
      if (!key || !seen[key]) {
        plan.remove.push({
          id: row.id,
          legacyId: key || null,
          nome: row.nome || '(sem nome)'
        });
      }
    });

    plan.remove.sort(function (a, b) { return String(a.nome).localeCompare(String(b.nome)); });
    return plan;
  }

  function publicCatalogPlan(plan) {
    function item(entry) {
      return {
        id: entry.item.id,
        nome: String(entry.item.nome || '').trim(),
        categoria: entry.item.categoria || ''
      };
    }
    return {
      source: plan.source,
      create: plan.create.map(item),
      update: plan.update.map(item),
      remove: plan.remove.slice(),
      invalid: plan.invalid.slice(),
      counts: {
        create: plan.create.length,
        update: plan.update.length,
        remove: plan.remove.length,
        invalid: plan.invalid.length
      }
    };
  }

  async function previewCatalogSync() {
    if (!currentUser) throw new Error('Sessão de administrador necessária.');
    await load();
    return publicCatalogPlan(buildCatalogPlan());
  }

  function errorText(error) {
    if (!error) return 'Erro desconhecido.';
    return String(error.message || error.error_description || error.details || error.hint || error);
  }

  async function syncCatalog(options) {
    if (!currentUser) throw new Error('Sessão de administrador necessária.');
    var removeMissing = !!(options && options.removeMissing);
    await load();

    var plan = buildCatalogPlan();
    var results = [];
    var okCount = 0;
    var errorCount = 0;

    function record(action, id, nome, error) {
      var ok = !error;
      results.push({ action: action, id: id, nome: nome, ok: ok, error: ok ? '' : errorText(error) });
      if (ok) okCount += 1;
      else errorCount += 1;
    }

    plan.invalid.forEach(function (entry) {
      record('invalid', entry.id, entry.nome, entry.error);
    });

    var writes = plan.create.map(function (entry) { return { action: 'create', entry: entry }; })
      .concat(plan.update.map(function (entry) { return { action: 'update', entry: entry }; }));

    for (var i = 0; i < writes.length; i += 1) {
      var write = writes[i];
      var row = write.entry.row;
      try {
        if (write.entry.item.imagem) {
          row.imagem_principal = await uploadImageIfNeeded(write.entry.item.imagem) || null;
        }
        var res = await client.from('products').upsert(row);
        if (res.error) throw res.error;
        record(write.action, write.entry.item.id, row.nome, null);
      } catch (error) {
        record(write.action, write.entry.item.id, row.nome, error);
      }
    }

    if (removeMissing) {
      for (var d = 0; d < plan.remove.length; d += 1) {
        var target = plan.remove[d];
        try {
          var del = await client.from('products').delete().eq('id', target.id);
          if (del.error) throw del.error;
          record('remove', target.legacyId || target.id, target.nome, null);
        } catch (error) {
          record('remove', target.legacyId || target.id, target.nome, error);
        }
      }
    }

    var reloadError = '';
    try {
      await load();
    } catch (error) {
      reloadError = errorText(error);
    }

    return {
      ok: errorCount === 0 && !reloadError,
      removeMissing: removeMissing,
      counts: {
        create: plan.create.length,
        update: plan.update.length,
        remove: removeMissing ? plan.remove.length : 0,
        removeCandidates: plan.remove.length,
        invalid: plan.invalid.length
      },
      total: results.length,
      okCount: okCount,
      errorCount: errorCount,
      reloadError: reloadError,
      results: results
    };
  }

  function mapProduct(row) {
    var specs = row.especificacoes || {};
    var caps = specs.precos_capacidade || {};
    var priceCaps = {};

    if (caps['64 GB']) priceCaps.price_cap64 = formatKz(caps['64 GB']);
    if (caps['128 GB']) priceCaps.price_cap128 = formatKz(caps['128 GB']);
    if (caps['256 GB']) priceCaps.price_cap256 = formatKz(caps['256 GB']);
    if (caps['512 GB']) priceCaps.price_cap512 = formatKz(caps['512 GB']);
    if (caps['1 TB']) priceCaps.price_cap1tb = formatKz(caps['1 TB']);
    if (caps['2 TB']) priceCaps.price_cap2tb = formatKz(caps['2 TB']);

    return {
      id: row.id,
      cat: categorySlug(row.category_id),
      brand: specs.marca || (categorySlug(row.category_id) === 'samsung' ? 'Samsung' : (categorySlug(row.category_id) === 'team' ? 'Representa o Teu Team' : 'Apple')),
      name: row.nome,
      spec: specs.spec || '',
      price: row.preco_a_confirmar ? 'Preço a confirmar' : formatKz(row.preco_kz),
      priceValue: row.preco_kz,
      priceCaps: priceCaps,
      condition: row.estado || 'novo',
      available: Number(row.stock) > 0,
      image: row.imagem_principal || '',
      desc: row.descricao || '',
      novidade: !!row.novidade,
      ordemNovidade: row.ordem_novidade || 0
    };
  }

  function shortId(id) { return String(id || '').slice(0, 8); }

  function mapRowsToOrders(orders, quotes, messages) {
    var list = (orders || []).map(function (row) {
      return {
        id: 'o:' + row.id,
        type: 'produto',
        title: 'Encomenda #' + shortId(row.id),
        date: row.created_at,
        read: row.status !== 'novo',
        fields: {
          Cliente: row.nome_cliente,
          Telefone: row.telefone,
          Total: formatKz(row.total_kz),
          Estado: row.status
        },
        message: row.notas || ''
      };
    });

    (quotes || []).map(function (row) {
      list.push({
        id: 'g:' + row.id,
        type: 'ouro',
        title: (row.tipo_peca || 'Peça') + ' · ' + (row.quilates || '—'),
        date: row.created_at,
        read: row.estado !== 'novo',
        fields: {
          Peça: row.tipo_peca,
          Quilates: row.quilates,
          Peso: row.peso_g ? row.peso_g + ' g' : '—',
          Contacto: row.contacto,
          Estado: row.estado
        },
        message: ''
      });
    });

    (messages || []).forEach(function (row) {
      list.push({
        id: 'c:' + row.id,
        type: 'contacto',
        title: row.assunto || row.nome || 'Contacto',
        date: row.created_at,
        read: !!row.lida,
        fields: {
          Nome: row.nome,
          Contacto: row.contacto,
          Assunto: row.assunto || '—'
        },
        message: row.mensagem || ''
      });
    });

    return list.sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    });
  }

  function mapUsers(rows) {
    return (rows || []).map(function (row) {
      return {
        name: shortId(row.user_id),
        email: '',
        role: row.papel,
        created: row.created_at,
        user_id: row.user_id
      };
    });
  }

  /* ─── CARREGAMENTO ─────────────────────────────────────── */
  async function load() {
    var results = await Promise.all([
      client.from('categories').select('id,slug,nome,ordem,ativa').order('ordem'),
      client.from('products').select('id,nome,slug,category_id,estado,preco_kz,preco_a_confirmar,descricao,especificacoes,imagem_principal,stock,destaque,novidade,ordem_novidade,ativo,created_at'),
      client.from('site_settings').select('chave,valor,ativo'),
      client.from('orders').select('id,nome_cliente,telefone,notas,total_kz,status,created_at').order('created_at', { ascending: false }),
      client.from('gold_quotes').select('id,tipo_peca,quilates,peso_g,contacto,estado,created_at').order('created_at', { ascending: false }),
      client.from('contact_messages').select('id,nome,contacto,assunto,mensagem,lida,created_at').order('created_at', { ascending: false }),
      client.from('admin_users').select('user_id,papel,created_at')
    ]);

    var failed = results.filter(function (r) { return r.error; })[0];
    if (failed) throw failed.error;

    cache.categories = results[0].data || [];
    cache.products = results[1].data || [];
    cache.settings = {};
    (results[2].data || []).forEach(function (row) {
      if (row.ativo !== false) cache.settings[row.chave] = row.valor;
    });
    cache.orders = mapRowsToOrders(results[3].data, results[4].data, results[5].data);
    cache.users = mapUsers(results[6].data);
    return true;
  }

  /* ─── AUTENTICAÇÃO ─────────────────────────────────────── */
  function userFromAuth(authUser, email) {
    return {
      id: authUser.id,
      name: String(email || authUser.email || 'admin').split('@')[0],
      email: String(email || authUser.email || ''),
      role: 'admin',
      created: authUser.created_at || nowIso()
    };
  }

  async function isAdmin(userId) {
    var res = await client.from('admin_users').select('papel').eq('user_id', userId).maybeSingle();
    return !res.error && !!res.data && res.data.papel === 'admin';
  }

  async function signIn(email, password) {
    var res = await client.auth.signInWithPassword({ email: email, password: password });
    if (res.error || !res.data || !res.data.user) return null;
    if (!(await isAdmin(res.data.user.id))) {
      await client.auth.signOut();
      return null;
    }
    currentUser = userFromAuth(res.data.user, email);
    return currentUser;
  }

  async function restoreSession() {
    var res = await client.auth.getSession();
    if (res.error || !res.data || !res.data.session) return null;
    var authUser = res.data.session.user;
    if (!(await isAdmin(authUser.id))) return null;
    currentUser = userFromAuth(authUser);
    await load();
    return currentUser;
  }

  async function signOut() {
    await client.auth.signOut();
    currentUser = null;
    cache.products = [];
    cache.orders = [];
    cache.users = [];
  }

  function getSession() { return currentUser; }
  function setSession(user) { currentUser = user; return true; }

  async function verifyUser(email, password) { return signIn(email, password); }

  /* ─── LEITURAS SÍNCRONAS (CACHE) ───────────────────────── */
  function getProducts() {
    return cache.products.filter(function (p) { return !p.novidade; }).map(mapProduct);
  }

  function getNovelties() {
    return cache.products.filter(function (p) { return !!p.novidade; })
      .sort(function (a, b) { return (a.ordem_novidade || 0) - (b.ordem_novidade || 0); })
      .map(mapProduct);
  }

  function loadProducts() { return getProducts(); }
  function loadNovelties() { return getNovelties(); }

  function getContacts() {
    return {
      whatsapp: cache.settings.whatsapp || '244938109774',
      phone: cache.settings.telefone || '244941569610',
      address: cache.settings.morada || 'Rua da Samba, defronte a Administração\nLuanda, Angola'
    };
  }

  function getVisibility() {
    var keys = { catalogo: 'vis_catalogo', ouro: 'vis_ouro', team: 'vis_team', contactos: 'vis_contactos' };
    var out = {};
    Object.keys(keys).forEach(function (key) {
      var value = cache.settings[keys[key]];
      out[key] = value === undefined ? true : String(value) === 'true';
    });
    return out;
  }

  function getOrders() { return cache.orders.slice(); }
  function getUsers() { return cache.users.slice(0); }
  function countAdmins() { return cache.users.length; }

  function findUser(nameOrEmail) {
    var target = String(nameOrEmail || '').trim().toLowerCase();
    return cache.users.filter(function (u) {
      return (u.email && u.email.toLowerCase() === target) ||
        String(u.name || '').toLowerCase() === target ||
        String(u.user_id || '').toLowerCase() === target;
    })[0] || null;
  }

  /* ─── ESCRITA DE PRODUTOS / NOVIDADES ──────────────────── */
  async function uploadImageIfNeeded(value) {
    var image = String(value || '').trim();
    if (!/^data:image\//.test(image)) return image;

    var mime = image.slice(5, image.indexOf(';'));
    var ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    var blob = await fetch(image).then(function (r) { return r.blob(); });
    var path = 'produtos/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
    var res = await client.storage.from('produtos').upload(path, blob, { contentType: mime });
    if (res.error) throw res.error;
    return client.storage.from('produtos').getPublicUrl(path).data.publicUrl;
  }

  function buildProductRow(item, isNovelty, existing, index) {
    var old = existing.filter(function (row) { return String(row.id) === String(item.id); })[0] || {};
    var price = parseMoney(item.price) ||
      { preco_kz: old.preco_kz === undefined ? null : old.preco_kz, preco_a_confirmar: !!old.preco_a_confirmar };
    var specs = old.especificacoes && typeof old.especificacoes === 'object'
      ? Object.assign({}, old.especificacoes) : {};

    specs.spec = String(item.spec || '');
    var brand = item.brand || (item.cat === 'samsung' ? 'Samsung' : (item.cat === 'team' ? 'Representa o Teu Team' : 'Apple'));
    if (brand) specs.marca = brand;
    var caps = parseCaps(item.priceCaps);
    if (Object.keys(caps).length) specs.precos_capacidade = caps;
    else delete specs.precos_capacidade;

    return {
      id: old.id || uuid(),
      nome: item.name,
      slug: old.slug || (slugify(item.name) + '-' + uuid().slice(0, 8)),
      category_id: categoryId(item.cat) || old.category_id || null,
      estado: item.condition || 'novo',
      preco_kz: price.preco_kz,
      preco_a_confirmar: !!price.preco_a_confirmar,
      descricao: item.desc || null,
      especificacoes: specs,
      imagem_principal: null,
      stock: item.available === undefined
        ? (old.stock === undefined ? 1 : old.stock)
        : (item.available ? 1 : 0),
      destaque: !!old.destaque,
      novidade: !!isNovelty,
      ordem_novidade: isNovelty ? index + 1 : 0,
      ativo: old.ativo === undefined ? true : !!old.ativo
    };
  }

  async function persistList(list, isNovelty) {
    var existing = cache.products.filter(function (p) { return !!p.novidade === !!isNovelty; });
    var incoming = (list || []).map(function (item) { return String(item.id); });

    for (var d = 0; d < existing.length; d += 1) {
      if (incoming.indexOf(String(existing[d].id)) === -1) {
        var del = await client.from('products').delete().eq('id', existing[d].id);
        if (del.error) throw del.error;
      }
    }

    for (var i = 0; i < (list || []).length; i += 1) {
      var row = buildProductRow(list[i], isNovelty, existing, i);
      row.imagem_principal = await uploadImageIfNeeded(list[i].image) || null;
      var res = await client.from('products').upsert(row);
      if (res.error) throw res.error;
    }

    await load();
    return true;
  }

  function saveProducts(list) { return persistList(list, false); }
  function saveNovelties(list) { return persistList(list, true); }

  async function resetProducts() { return true; }
  async function resetNovelties() { return true; }

  /* ─── DEFINIÇÕES DO SITE ───────────────────────────────── */
  async function upsertSettings(pairs) {
    var rows = Object.keys(pairs).map(function (chave) {
      return { chave: chave, valor: String(pairs[chave] === null ? '' : pairs[chave]), ativo: true };
    });
    var res = await client.from('site_settings').upsert(rows);
    if (res.error) throw res.error;
    Object.keys(pairs).forEach(function (chave) { cache.settings[chave] = String(pairs[chave]); });
    return true;
  }

  function saveContacts(contacts) {
    return upsertSettings({
      whatsapp: normalizePhone(contacts && contacts.whatsapp),
      telefone: normalizePhone(contacts && contacts.phone),
      morada: String((contacts && contacts.address) || '').trim()
    });
  }

  function saveVisibility(visibility) {
    var clean = {
      vis_catalogo: !!(visibility && visibility.catalogo),
      vis_ouro: !!(visibility && visibility.ouro),
      vis_team: !!(visibility && visibility.team),
      vis_contactos: !!(visibility && visibility.contactos)
    };
    /* Mantém o site deste browser em sincronia enquanto a leitura
       de visibilidade de js/main.js continua a ser localStorage. */
    try {
      localStorage.setItem('gc-site-visibility', JSON.stringify({
        catalogo: clean.vis_catalogo,
        ouro: clean.vis_ouro,
        team: clean.vis_team,
        contactos: clean.vis_contactos
      }));
    } catch (e) { /* ignorar */ }
    return upsertSettings(clean);
  }

  /* ─── PEDIDOS ──────────────────────────────────────────── */
  function splitOrderId(id) {
    var text = String(id || '');
    var prefix = text.slice(0, 2);
    if (prefix !== 'o:' && prefix !== 'g:' && prefix !== 'c:') return null;
    return { prefix: prefix, id: text.slice(2) };
  }

  async function updateOrder(id, changes) {
    var ref = splitOrderId(id);
    if (!ref) return false;
    var read = changes && changes.read;
    var table = ref.prefix === 'c:' ? 'contact_messages' : ref.prefix === 'g:' ? 'gold_quotes' : 'orders';
    var payload = {};

    if (read !== undefined) {
      if (table === 'contact_messages') payload.lida = !!read;
      else if (table === 'gold_quotes') payload.estado = read ? 'cotado' : 'novo';
      else payload.status = read ? 'confirmado' : 'novo';
    }

    var res = await client.from(table).update(payload).eq('id', ref.id);
    if (res.error) throw res.error;

    cache.orders.forEach(function (order) {
      if (String(order.id) !== String(id)) return;
      Object.keys(changes || {}).forEach(function (key) { order[key] = changes[key]; });
    });
    return true;
  }

  async function deleteOrder(id) {
    var ref = splitOrderId(id);
    if (!ref) return false;
    var table = ref.prefix === 'c:' ? 'contact_messages' : ref.prefix === 'g:' ? 'gold_quotes' : 'orders';
    var res = await client.from(table).delete().eq('id', ref.id);
    if (res.error) throw res.error;
    cache.orders = cache.orders.filter(function (order) { return String(order.id) !== String(id); });
    return true;
  }

  async function markAllOrdersRead() {
    var targets = cache.orders.filter(function (order) { return !order.read; });
    for (var i = 0; i < targets.length; i += 1) await updateOrder(targets[i].id, { read: true });
    return true;
  }

  async function clearReadOrders() {
    var targets = cache.orders.filter(function (order) { return !!order.read; });
    for (var i = 0; i < targets.length; i += 1) await deleteOrder(targets[i].id);
    return true;
  }

  /* ─── UTILIZADORES ─────────────────────────────────────── */
  async function createUser(email, password, role) {
    var cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || String(password || '').length < 6) return null;

    var res = await client.auth.signUp({ email: cleanEmail, password: password });
    if (res.error || !res.data || !res.data.user) return null;

    var ins = await client.from('admin_users').upsert({
      user_id: res.data.user.id,
      papel: 'admin'
    });
    if (ins.error) return null;

    await load();
    return {
      id: res.data.user.id,
      name: cleanEmail.split('@')[0],
      email: cleanEmail,
      role: 'admin',
      created: nowIso()
    };
  }

  async function removeUser(email) {
    var target = findUser(email);
    if (!target) return false;
    var res = await client.from('admin_users').delete().eq('user_id', target.user_id);
    if (res.error) throw res.error;
    await load();
    return true;
  }

  async function updateUserPassword(email, password) {
    if (String(password || '').length < 6) return false;
    var res = await client.auth.updateUser({ password: password });
    return !res.error;
  }

  /* ─── API PÚBLICA ──────────────────────────────────────── */
  global.GCAdminDB = {
    isConfigured: function () { return true; },
    getClient: function () { return client; },

    load: load,
    signIn: signIn,
    signOut: signOut,
    restoreSession: restoreSession,

    initDefaults: function () {},
    getDefaults: function () { return { products: [], novelties: [] }; },

    loadProducts: loadProducts,
    getProducts: getProducts,
    saveProducts: saveProducts,
    resetProducts: resetProducts,

    previewCatalogSync: previewCatalogSync,
    syncCatalog: syncCatalog,

    loadNovelties: loadNovelties,
    getNovelties: getNovelties,
    saveNovelties: saveNovelties,
    resetNovelties: resetNovelties,

    getContacts: getContacts,
    saveContacts: saveContacts,

    getVisibility: getVisibility,
    saveVisibility: saveVisibility,

    getOrders: getOrders,
    saveOrders: function () { return Promise.resolve(true); },
    addOrder: function () { return null; },
    updateOrder: updateOrder,
    deleteOrder: deleteOrder,
    markAllOrdersRead: markAllOrdersRead,
    clearReadOrders: clearReadOrders,
    clearAllOrders: function () { return Promise.resolve(true); },

    getUsers: getUsers,
    saveUsers: function () { return Promise.resolve(true); },
    findUser: findUser,
    createUser: createUser,
    verifyUser: verifyUser,
    removeUser: removeUser,
    updateUserPassword: updateUserPassword,
    countAdmins: countAdmins,

    getSession: getSession,
    setSession: setSession,
    clearSession: signOut,

    resetDemo: function () {},

    normalizePhone: normalizePhone,
    waNumber: waNumber,
    formatPhone: formatPhone,
    hashPassword: function () { return ''; }
  };
})(window);
