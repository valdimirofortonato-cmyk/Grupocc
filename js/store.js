'use strict';

/* ══════════════════════════════════════════════════════════
   GRUPO CC — camada de dados local
   Guarda produtos, novidades, contactos, visibilidade,
   utilizadores e pedidos no localStorage do browser.
   É uma demonstração: não substitui um backend real.
   ══════════════════════════════════════════════════════════ */

(function (global) {
  var KEYS = {
    products: 'gc-site-products',
    novelties: 'gc-site-novelties',
    contacts: 'gc-site-contacts',
    visibility: 'gc-site-visibility',
    orders: 'gc-site-orders',
    users: 'gc-admin-users',
    session: 'gc-admin-session'
  };

  var DEFAULT_CONTACTS = {
    whatsapp: '244938109774',
    phone: '244941569610',
    address: 'Rua da Samba, defronte a Administração\nLuanda, Angola'
  };

  var DEFAULT_VISIBILITY = {
    catalogo: true,
    ouro: true,
    team: true,
    contactos: true
  };

  var defaults = {
    products: [],
    novelties: []
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function remove(key) {
    try { localStorage.removeItem(key); } catch (e) { /* ignorar */ }
  }

  function normalizePhone(value) {
    return String(value || '').replace(/\D/g, '');
  }

  function waNumber(value) {
    var digits = normalizePhone(value);
    if (digits.length === 9) return '244' + digits;
    return digits;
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

  /* Hash simples só para a demonstração local. Não é segurança real. */
  function hashPassword(password) {
    var str = 'gc::' + String(password || '') + '::v1';
    var h1 = 0x811c9dc5;
    var h2 = 0x9e3779b9;
    for (var i = 0; i < str.length; i += 1) {
      var code = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ code, 0x01000193);
      h2 = Math.imul(h2 ^ code, 0x85ebca6b);
    }
    return ('0000000' + (h1 >>> 0).toString(16)).slice(-8) +
      ('0000000' + (h2 >>> 0).toString(16)).slice(-8);
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' +
      Math.random().toString(36).slice(2, 7);
  }

  function initDefaults(products, novelties) {
    if (!defaults.products.length && products && products.length) {
      defaults.products = clone(products);
    }
    if (!defaults.novelties.length && novelties && novelties.length) {
      defaults.novelties = clone(novelties);
    }
  }

  function getDefaults() {
    return {
      products: clone(defaults.products),
      novelties: clone(defaults.novelties)
    };
  }

  /* ─── PRODUTOS ─────────────────────────────────────────── */
  function loadProducts() {
    var list = read(KEYS.products, null);
    return Array.isArray(list) ? list : null;
  }

  function getProducts() {
    var stored = loadProducts();
    return stored === null ? clone(defaults.products) : stored;
  }

  function saveProducts(list) {
    return write(KEYS.products, Array.isArray(list) ? list : []);
  }

  function resetProducts() {
    remove(KEYS.products);
  }

  /* ─── NOVIDADES ────────────────────────────────────────── */
  function loadNovelties() {
    var list = read(KEYS.novelties, null);
    return Array.isArray(list) ? list : null;
  }

  function getNovelties() {
    var stored = loadNovelties();
    return stored === null ? clone(defaults.novelties) : stored;
  }

  function saveNovelties(list) {
    return write(KEYS.novelties, Array.isArray(list) ? list : []);
  }

  function resetNovelties() {
    remove(KEYS.novelties);
  }

  /* ─── CONTACTOS ────────────────────────────────────────── */
  function getContacts() {
    var stored = read(KEYS.contacts, null);
    var result = {};
    Object.keys(DEFAULT_CONTACTS).forEach(function (key) {
      result[key] = stored && stored[key] ? stored[key] : DEFAULT_CONTACTS[key];
    });
    return result;
  }

  function saveContacts(contacts) {
    var clean = {
      whatsapp: normalizePhone(contacts && contacts.whatsapp),
      phone: normalizePhone(contacts && contacts.phone),
      address: String((contacts && contacts.address) || '').trim()
    };
    return write(KEYS.contacts, clean);
  }

  /* ─── VISIBILIDADE ─────────────────────────────────────── */
  function getVisibility() {
    var stored = read(KEYS.visibility, null);
    var result = {};
    Object.keys(DEFAULT_VISIBILITY).forEach(function (key) {
      result[key] = stored && typeof stored[key] === 'boolean' ? stored[key] : DEFAULT_VISIBILITY[key];
    });
    return result;
  }

  function saveVisibility(visibility) {
    var clean = {};
    Object.keys(DEFAULT_VISIBILITY).forEach(function (key) {
      clean[key] = !!(visibility && visibility[key]);
    });
    return write(KEYS.visibility, clean);
  }

  /* ─── PEDIDOS ──────────────────────────────────────────── */
  function getOrders() {
    var list = read(KEYS.orders, []);
    return Array.isArray(list) ? list : [];
  }

  function saveOrders(list) {
    return write(KEYS.orders, Array.isArray(list) ? list.slice(0, 200) : []);
  }

  function addOrder(order) {
    if (!order) return null;
    var list = getOrders();
    var item = {
      id: uid('pedido'),
      date: new Date().toISOString(),
      read: false,
      type: order.type || 'contacto',
      title: order.title || 'Pedido',
      fields: order.fields || {},
      message: order.message || ''
    };
    list.unshift(item);
    write(KEYS.orders, list.slice(0, 200));
    return item;
  }

  function updateOrder(id, changes) {
    var list = getOrders();
    var found = false;
    list = list.map(function (order) {
      if (String(order.id) !== String(id)) return order;
      found = true;
      var next = clone(order);
      Object.keys(changes || {}).forEach(function (key) { next[key] = changes[key]; });
      return next;
    });
    if (found) write(KEYS.orders, list);
    return found;
  }

  function deleteOrder(id) {
    var list = getOrders().filter(function (order) {
      return String(order.id) !== String(id);
    });
    write(KEYS.orders, list);
  }

  function markAllOrdersRead() {
    var list = getOrders().map(function (order) {
      if (order.read) return order;
      var next = clone(order);
      next.read = true;
      return next;
    });
    write(KEYS.orders, list);
  }

  function clearReadOrders() {
    write(KEYS.orders, getOrders().filter(function (order) { return !order.read; }));
  }

  function clearAllOrders() {
    remove(KEYS.orders);
  }

  /* ─── UTILIZADORES ─────────────────────────────────────── */
  function getUsers() {
    var list = read(KEYS.users, []);
    return Array.isArray(list) ? list : [];
  }

  function saveUsers(list) {
    return write(KEYS.users, Array.isArray(list) ? list : []);
  }

  function publicUser(user) {
    return { name: user.name, role: user.role, created: user.created };
  }

  function findUser(name) {
    var target = String(name || '').trim().toLowerCase();
    return getUsers().filter(function (user) {
      return String(user.name || '').trim().toLowerCase() === target;
    })[0] || null;
  }

  function createUser(name, password, role) {
    var cleanName = String(name || '').trim();
    if (cleanName.length < 2) return null;
    if (String(password || '').length < 6) return null;
    if (findUser(cleanName)) return null;

    var user = {
      name: cleanName,
      role: role === 'admin' ? 'admin' : 'editor',
      pass: hashPassword(password),
      created: new Date().toISOString()
    };
    var list = getUsers();
    list.push(user);
    if (!saveUsers(list)) return null;
    return publicUser(user);
  }

  function verifyUser(name, password) {
    var user = findUser(name);
    if (!user) return null;
    if (user.pass !== hashPassword(password)) return null;
    return publicUser(user);
  }

  function removeUser(name) {
    var target = String(name || '').trim().toLowerCase();
    var users = getUsers();
    var usersAfter = users.filter(function (user) {
      return String(user.name || '').trim().toLowerCase() !== target;
    });
    if (usersAfter.length === users.length) return false;
    var admins = usersAfter.filter(function (user) { return user.role === 'admin'; });
    if (!admins.length) return false;
    return saveUsers(usersAfter);
  }

  function updateUserPassword(name, password) {
    if (String(password || '').length < 6) return false;
    var target = String(name || '').trim().toLowerCase();
    var changed = false;
    var users = getUsers().map(function (user) {
      if (String(user.name || '').trim().toLowerCase() !== target) return user;
      changed = true;
      var next = clone(user);
      next.pass = hashPassword(password);
      return next;
    });
    if (!changed) return false;
    return saveUsers(users);
  }

  function countAdmins() {
    return getUsers().filter(function (user) { return user.role === 'admin'; }).length;
  }

  /* ─── SESSÃO ───────────────────────────────────────────── */
  function getSession() {
    try {
      var raw = sessionStorage.getItem(KEYS.session);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setSession(user) {
    var data = { name: user.name, role: user.role, since: Date.now() };
    try {
      sessionStorage.setItem(KEYS.session, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function clearSession() {
    try { sessionStorage.removeItem(KEYS.session); } catch (e) { /* ignorar */ }
  }

  /* ─── REPOR DEMONSTRAÇÃO ───────────────────────────────── */
  function resetDemo() {
    Object.keys(KEYS).forEach(function (key) {
      remove(KEYS[key]);
    });
  }

  global.GCStore = {
    initDefaults: initDefaults,
    getDefaults: getDefaults,

    loadProducts: loadProducts,
    getProducts: getProducts,
    saveProducts: saveProducts,
    resetProducts: resetProducts,

    loadNovelties: loadNovelties,
    getNovelties: getNovelties,
    saveNovelties: saveNovelties,
    resetNovelties: resetNovelties,

    getContacts: getContacts,
    saveContacts: saveContacts,

    getVisibility: getVisibility,
    saveVisibility: saveVisibility,

    getOrders: getOrders,
    saveOrders: saveOrders,
    addOrder: addOrder,
    updateOrder: updateOrder,
    deleteOrder: deleteOrder,
    markAllOrdersRead: markAllOrdersRead,
    clearReadOrders: clearReadOrders,
    clearAllOrders: clearAllOrders,

    getUsers: getUsers,
    saveUsers: saveUsers,
    findUser: findUser,
    createUser: createUser,
    verifyUser: verifyUser,
    removeUser: removeUser,
    updateUserPassword: updateUserPassword,
    countAdmins: countAdmins,

    getSession: getSession,
    setSession: setSession,
    clearSession: clearSession,

    resetDemo: resetDemo,

    normalizePhone: normalizePhone,
    waNumber: waNumber,
    formatPhone: formatPhone,
    hashPassword: hashPassword
  };
})(window);
