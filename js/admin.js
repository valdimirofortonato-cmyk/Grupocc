'use strict';

/* ══════════════════════════════════════════════════════════════
   GRUPO CC — Painel de administração ligado ao Supabase.
   Autenticação e dados em GCAdminDB; GCStore é usado apenas
   como fallback quando o Supabase não está configurado.
   ══════════════════════════════════════════════════════════════ */

(function () {
  var cloud = !!window.GCAdminDB;
  var store = window.GCAdminDB || window.GCStore;
  if (!store) {
    console.error('GCStore não foi carregado.');
    return;
  }

  /* ─── HELPERS ──────────────────────────────────────────── */
  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(message) {
    if (typeof window.showToast === 'function') window.showToast(message);
  }

  function formatDate(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleDateString('pt-PT', {
      day: '2-digit', month: '2-digit', year: 'numeric'
    }) + ' · ' + date.toLocaleTimeString('pt-PT', {
      hour: '2-digit', minute: '2-digit'
    });
  }

  function showError(el, message) {
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
  }

  function clearError(el) {
    if (!el) return;
    el.textContent = '';
    el.hidden = true;
  }

  var CAT_LABELS = {
    iphones: 'iPhone',
    macbooks: 'MacBook',
    airpods: 'AirPods',
    acessorios: 'Acessório',
    team: 'Camisola'
  };

  var ORDER_LABELS = {
    contacto: 'Contacto',
    ouro: 'Ouro',
    produto: 'Produto'
  };

  /* ─── REFERÊNCIAS ──────────────────────────────────────── */
  var authEl = $('#adminAuth');
  var dashboardEl = $('#adminDashboard');
  var authTitle = $('#authTitle');
  var authIntro = $('#authIntro');
  var loginForm = $('#adminLoginForm');
  var setupForm = $('#adminSetupForm');
  var loginError = $('#loginError');
  var setupError = $('#setupError');
  var resetDemoBtn = $('#resetDemo');

  var currentUser = null;
  var activePanel = 'overview';
  var editing = null;
  var uploadedImage = null;

  /* ─── AUTENTICAÇÃO ─────────────────────────────────────── */
  function refreshAuthView() {
    loginForm.hidden = false;
    setupForm.hidden = true;
    authTitle.textContent = 'Painel de administração';
    authIntro.textContent = cloud
      ? 'Entra com o teu email e palavra-passe.'
      : 'Entra com o teu nome e palavra-passe.';
  }

  function enterDashboard(user) {
    currentUser = {
      name: user.name || String(user.email || 'admin').split('@')[0],
      email: user.email || user.name || '',
      role: user.role || 'admin',
      id: user.id || null
    };

    authEl.hidden = true;
    dashboardEl.hidden = false;
    $('#adminLogout').hidden = false;

    $('#adminName').textContent = currentUser.email || currentUser.name;
    $('#adminRole').textContent = currentUser.role === 'admin' ? 'Administrador' : 'Editor';
    $('#adminInitial').textContent = String(currentUser.name || currentUser.email || 'A').charAt(0).toUpperCase();

    var usersTab = $('.admin-tab[data-panel="users"]');
    if (usersTab) usersTab.hidden = user.role !== 'admin';

    renderAll();
    setPanel('overview');
  }

  async function login() {
    if (cloud) {
      var user = await store.restoreSession();
      if (!user) return false;
      enterDashboard(user);
      return true;
    }

    var session = store.getSession();
    if (!session) return false;

    var user = store.findUser(session.name);
    if (!user) {
      store.clearSession();
      return false;
    }
    enterDashboard(user);
    return true;
  }

  async function logout() {
    if (cloud) await store.signOut();
    else store.clearSession();

    currentUser = null;
    dashboardEl.hidden = true;
    authEl.hidden = false;
    $('#adminLogout').hidden = true;
    refreshAuthView();
    toast('Sessão terminada.');
  }

  loginForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    clearError(loginError);

    var data = new FormData(loginForm);
    var email = String(data.get('email') || data.get('name') || '').trim();
    var password = String(data.get('password') || '');

    var user;
    try {
      if (cloud) {
        user = await store.signIn(email, password);
        if (user) await store.load();
      } else {
        user = store.verifyUser(email, password);
      }
    } catch (err) {
      user = null;
    }

    if (!user) {
      showError(loginError, cloud
        ? 'Email ou palavra-passe incorretos, ou acesso sem permissão de administrador.'
        : 'Nome ou palavra-passe incorretos.');
      return;
    }

    store.setSession(user);
    loginForm.reset();
    enterDashboard(user);
  });

  /* O primeiro administrador é criado no Supabase Auth, não neste browser. */

  $('#adminLogout').addEventListener('click', logout);
  $('#adminLogout2').addEventListener('click', logout);

  resetDemoBtn.addEventListener('click', function () {
    var ok = window.confirm('Repor a demonstração apaga utilizadores, produtos, contactos e pedidos guardados neste browser. Continuar?');
    if (!ok) return;
    store.resetDemo();
    window.location.reload();
  });

  /* ─── NAVEGAÇÃO DO PAINEL ──────────────────────────────── */
  $$('.admin-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      setPanel(tab.dataset.panel);
    });
  });

  function setPanel(panel) {
    if (panel === 'users' && (!currentUser || currentUser.role !== 'admin')) {
      panel = 'overview';
    }

    activePanel = panel;

    $$('.admin-tab').forEach(function (tab) {
      tab.classList.toggle('active', tab.dataset.panel === panel);
    });

    $$('.admin-panel').forEach(function (section) {
      section.classList.toggle('active', section.id === 'panel-' + panel);
    });

    renderPanel(panel);
  }

  function renderPanel(panel) {
    if (panel === 'overview') renderOverview();
    else if (panel === 'products') renderProducts();
    else if (panel === 'novelties') renderNovelties();
    else if (panel === 'contacts') renderContacts();
    else if (panel === 'visibility') renderVisibility();
    else if (panel === 'users') renderUsers();
    else if (panel === 'orders') renderOrders();
  }

  function renderAll() {
    renderOverview();
    renderProducts();
    renderNovelties();
    renderContacts();
    renderVisibility();
    renderUsers();
    renderOrders();
  }

  /* ─── VISÃO GERAL ──────────────────────────────────────── */
  function renderOverview() {
    var products = store.getProducts();
    var novelties = store.getNovelties();
    var orders = store.getOrders();
    var unread = orders.filter(function (order) { return !order.read; }).length;

    $('#adminStats').innerHTML = [
      { label: 'Produtos', value: products.length, alert: false },
      { label: 'Novidades', value: novelties.length, alert: false },
      { label: 'Pedidos', value: orders.length, alert: false },
      { label: 'Por ler', value: unread, alert: unread > 0 }
    ].map(function (stat) {
      return '<article class="admin-stat' + (stat.alert ? ' is-alert' : '') + '">' +
        '<span>' + esc(stat.label) + '</span>' +
        '<strong>' + stat.value + '</strong>' +
      '</article>';
    }).join('');

    var latest = orders.slice(0, 3);
    $('#overviewOrders').innerHTML = latest.length
      ? latest.map(function (order) {
          return '<div class="admin-mini-order">' +
            '<div>' +
              '<strong>' + esc(order.title) + '</strong>' +
              '<span>' + esc(ORDER_LABELS[order.type] || order.type) + (order.read ? ' · lido' : ' · novo') + '</span>' +
            '</div>' +
            '<time>' + esc(formatDate(order.date)) + '</time>' +
          '</div>';
        }).join('')
      : '<p class="admin-mini-empty">Ainda não há pedidos neste browser.</p>';

    updateOrdersBadge();
  }

  function updateOrdersBadge() {
    var unread = store.getOrders().filter(function (order) { return !order.read; }).length;
    var badge = $('#ordersBadge');
    if (badge) badge.textContent = unread;
  }

  /* ─── PRODUTOS ─────────────────────────────────────────── */
  function productVisual(item) {
    if (item.image) {
      return '<img class="admin-prod-img" src="' + esc(item.image) + '" alt="" loading="lazy" />';
    }
    return '<span class="admin-prod-fallback">' + esc(String(item.name || '?').charAt(0)) + '</span>';
  }

  function renderProducts() {
    var products = store.getProducts();
    var tbody = $('#productsTable');

    if (!products.length) {
      tbody.innerHTML = '<tr><td colspan="5"><p class="admin-mini-empty">Sem produtos. Adiciona o primeiro.</p></td></tr>';
      return;
    }

    tbody.innerHTML = products.map(function (product) {
      return '<tr>' +
        '<td><div class="admin-prod">' + productVisual(product) +
          '<div class="admin-prod-text"><strong>' + esc(product.name) + '</strong><span>' + esc(product.spec || '—') + '</span></div>' +
        '</div></td>' +
        '<td>' + esc(CAT_LABELS[product.cat] || product.cat) + '</td>' +
        '<td>' + esc(product.price || '—') + '</td>' +
        '<td>' + (product.condition === 'novo' ? 'Novo' : 'Usado') + '</td>' +
        '<td><div class="admin-row-actions">' +
          '<button class="admin-icon-btn" type="button" data-edit-item="product" data-id="' + esc(product.id) + '">Editar</button>' +
          '<button class="admin-icon-btn danger" type="button" data-delete-item="product" data-id="' + esc(product.id) + '">Apagar</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');
  }

  function renderNovelties() {
    var novelties = store.getNovelties();
    var tbody = $('#noveltiesTable');

    if (!novelties.length) {
      tbody.innerHTML = '<tr><td colspan="4"><p class="admin-mini-empty">Sem novidades. Adiciona a primeira.</p></td></tr>';
      return;
    }

    tbody.innerHTML = novelties.map(function (item, index) {
      return '<tr>' +
        '<td>' + (index + 1) + '</td>' +
        '<td><div class="admin-prod">' + productVisual(item) +
          '<div class="admin-prod-text"><strong>' + esc(item.name) + '</strong><span>' + esc(item.spec || '—') + '</span></div>' +
        '</div></td>' +
        '<td>' + esc(item.price || '—') + '</td>' +
        '<td><div class="admin-row-actions">' +
          '<button class="admin-icon-btn" type="button" data-move-novelty="up" data-id="' + esc(item.id) + '"' + (index === 0 ? ' disabled' : '') + '>↑</button>' +
          '<button class="admin-icon-btn" type="button" data-move-novelty="down" data-id="' + esc(item.id) + '"' + (index === novelties.length - 1 ? ' disabled' : '') + '>↓</button>' +
          '<button class="admin-icon-btn" type="button" data-edit-item="novelty" data-id="' + esc(item.id) + '">Editar</button>' +
          '<button class="admin-icon-btn danger" type="button" data-delete-item="novelty" data-id="' + esc(item.id) + '">Apagar</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');
  }

  function findItem(kind, id) {
    var list = kind === 'product' ? store.getProducts() : store.getNovelties();
    return list.filter(function (item) {
      return String(item.id) === String(id);
    })[0] || null;
  }

  async function deleteItem(kind, id) {
    var item = findItem(kind, id);
    if (!item) return;

    var ok = window.confirm('Apagar «' + item.name + '»? Esta ação não pode ser anulada.');
    if (!ok) return;

    try {
      if (kind === 'product') {
        await store.saveProducts(store.getProducts().filter(function (p) {
          return String(p.id) !== String(id);
        }));
        renderProducts();
      } else {
        await store.saveNovelties(store.getNovelties().filter(function (p) {
          return String(p.id) !== String(id);
        }));
        renderNovelties();
      }
      renderOverview();
      toast('Item apagado.');
    } catch (err) {
      toast('Não foi possível apagar o item.');
    }
  }

  async function moveNovelty(id, direction) {
    var list = store.getNovelties();
    var index = list.map(function (item) { return String(item.id); }).indexOf(String(id));
    if (index === -1) return;

    var target = index + (direction === 'up' ? -1 : 1);
    if (target < 0 || target >= list.length) return;

    var temp = list[index];
    list[index] = list[target];
    list[target] = temp;

    try {
      await store.saveNovelties(list);
      renderNovelties();
      renderOverview();
    } catch (err) {
      toast('Não foi possível alterar a ordem.');
    }
  }

  $('#productsTable').addEventListener('click', handleTableAction);
  $('#noveltiesTable').addEventListener('click', handleTableAction);

  function handleTableAction(e) {
    var editBtn = e.target.closest('[data-edit-item]');
    if (editBtn) {
      var kind = editBtn.dataset.editItem;
      var item = findItem(kind, editBtn.dataset.id);
      if (item) openItemModal(kind, item);
      return;
    }

    var deleteBtn = e.target.closest('[data-delete-item]');
    if (deleteBtn) {
      deleteItem(deleteBtn.dataset.deleteItem, deleteBtn.dataset.id);
      return;
    }

    var moveBtn = e.target.closest('[data-move-novelty]');
    if (moveBtn) moveNovelty(moveBtn.dataset.id, moveBtn.dataset.moveNovelty);
  }

  var resetCatalogBtn = $('#resetCatalog');
  if (resetCatalogBtn) {
    resetCatalogBtn.addEventListener('click', function () {
      toast('A reposição do catálogo é feita na base de dados, não neste painel.');
    });
  }

  /* ─── CONTACTOS ────────────────────────────────────────── */
  function renderContacts() {
    var contacts = store.getContacts();
    var form = $('#contactsForm');
    form.elements.whatsapp.value = contacts.whatsapp || '';
    form.elements.phone.value = contacts.phone || '';
    form.elements.address.value = contacts.address || '';
  }

  $('#contactsForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    var form = $('#contactsForm');
    var whatsapp = String(form.elements.whatsapp.value || '').trim();
    var phone = String(form.elements.phone.value || '').trim();
    var address = String(form.elements.address.value || '').trim();

    if (store.normalizePhone(whatsapp).length < 9) {
      toast('Indica um número de WhatsApp válido.');
      form.elements.whatsapp.focus();
      return;
    }
    if (store.normalizePhone(phone).length < 9) {
      toast('Indica um número de telefone válido.');
      form.elements.phone.focus();
      return;
    }
    if (!address) {
      toast('Indica a morada da loja.');
      form.elements.address.focus();
      return;
    }

    try {
      await store.saveContacts({ whatsapp: whatsapp, phone: phone, address: address });
    } catch (err) {
      toast('Não foi possível guardar os contactos.');
      return;
    }

    renderContacts();
    toast(cloud ? 'Contactos guardados na base de dados.' : 'Contactos guardados. Recarrega o site para veres as alterações.');
  });

  /* ─── VISIBILIDADE ─────────────────────────────────────── */
  function renderVisibility() {
    var visibility = store.getVisibility();
    var form = $('#visibilityForm');

    Object.keys(visibility).forEach(function (key) {
      if (form.elements[key]) form.elements[key].checked = visibility[key];
    });
  }

  $('#visibilityForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    var form = $('#visibilityForm');
    var visibility = {};
    ['catalogo', 'ouro', 'team', 'contactos'].forEach(function (key) {
      visibility[key] = !!(form.elements[key] && form.elements[key].checked);
    });

    try {
      await store.saveVisibility(visibility);
    } catch (err) {
      toast('Não foi possível guardar a visibilidade.');
      return;
    }

    renderVisibility();
    toast(cloud ? 'Visibilidade guardada na base de dados.' : 'Visibilidade guardada. Recarrega o site para veres as alterações.');
  });

  /* ─── UTILIZADORES ─────────────────────────────────────── */
  function renderUsers() {
    var users = store.getUsers();
    var tbody = $('#usersTable');
    var admins = store.countAdmins();

    tbody.innerHTML = users.map(function (user) {
      var label = user.email || user.name;
      var isSelf = currentUser && (
        (user.email && currentUser.email && user.email === currentUser.email) ||
        String(user.name).toLowerCase() === String(currentUser.name).toLowerCase()
      );
      var canDelete = !isSelf && admins > 1;

      return '<tr>' +
        '<td><div class="admin-prod-text"><strong>' + esc(label) + (isSelf ? ' (tu)' : '') + '</strong><span>' + esc(user.user_id ? user.user_id.slice(0, 13) + '…' : '') + '</span></div></td>' +
        '<td>' + (user.role === 'admin' ? 'Administrador' : 'Editor') + '</td>' +
        '<td>' + esc(formatDate(user.created)) + '</td>' +
        '<td><div class="admin-row-actions">' +
          '<button class="admin-icon-btn danger" type="button" data-delete-user="' + esc(label) + '"' + (canDelete ? '' : ' disabled') + '>' + (cloud ? 'Revogar' : 'Apagar') + '</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');
  }

  $('#usersTable').addEventListener('click', async function (e) {
    var btn = e.target.closest('[data-delete-user]');
    if (!btn) return;

    var label = btn.dataset.deleteUser;
    var ok = window.confirm((cloud ? 'Revogar o acesso de administrador de ' : 'Apagar o acesso de ') + '«' + label + '»?');
    if (!ok) return;

    try {
      var changed = store.removeUser(label);
      if (cloud) changed = await changed;
      if (!changed) {
        toast('Não foi possível alterar. Tem de existir pelo menos um administrador.');
        return;
      }
      renderUsers();
      renderOverview();
      toast(cloud ? 'Acesso revogado.' : 'Utilizador apagado.');
    } catch (err) {
      toast('Não foi possível alterar o utilizador.');
    }
  });

  $('#userForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    clearError($('#userError'));

    var form = $('#userForm');
    var emailField = form.elements.email || form.elements.name;
    var email = String(emailField.value || '').trim();
    var password = String(form.elements.password.value || '');

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError($('#userError'), 'Indica um email válido.');
      return;
    }
    if (password.length < 6) {
      showError($('#userError'), 'A palavra-passe precisa de pelo menos 6 caracteres.');
      return;
    }
    if (store.findUser(email)) {
      showError($('#userError'), 'Já existe um administrador com esse email.');
      return;
    }

    try {
      var user = store.createUser(email, password, 'admin');
      if (cloud) user = await user;
      if (!user) {
        showError($('#userError'), 'Não foi possível criar o administrador.');
        return;
      }
      form.reset();
      renderUsers();
      renderOverview();
      toast(cloud
        ? 'Administrador criado. Confirma o email enviado pelo Supabase antes de entrar.'
        : 'Utilizador «' + user.name + '» criado.');
    } catch (err) {
      showError($('#userError'), 'Não foi possível criar o administrador.');
    }
  });

  $('#passwordForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    clearError($('#passwordError'));

    var form = $('#passwordForm');
    var password = String(form.elements.password.value || '');
    var confirm = String(form.elements.confirm.value || '');

    if (password.length < 6) {
      showError($('#passwordError'), 'A nova palavra-passe precisa de pelo menos 6 caracteres.');
      return;
    }
    if (password !== confirm) {
      showError($('#passwordError'), 'As palavras-passe novas não coincidem.');
      return;
    }

    try {
      var changed = store.updateUserPassword(currentUser && (currentUser.email || currentUser.name), password);
      if (cloud) changed = await changed;
      if (!changed) {
        showError($('#passwordError'), 'Não foi possível alterar a palavra-passe.');
        return;
      }
      form.reset();
      toast('Palavra-passe alterada.');
    } catch (err) {
      showError($('#passwordError'), 'Não foi possível alterar a palavra-passe.');
    }
  });

  /* ─── PEDIDOS ──────────────────────────────────────────── */
  function renderOrders() {
    var orders = store.getOrders();
    var list = $('#ordersList');
    updateOrdersBadge();

    if (!orders.length) {
      list.innerHTML = '<div class="admin-order-empty">Ainda não há pedidos guardados neste browser.<br />Os pedidos do formulário de contacto, da cotação de ouro e do WhatsApp do catálogo aparecem aqui.</div>';
      return;
    }

    list.innerHTML = orders.map(function (order) {
      var fields = Object.keys(order.fields || {}).map(function (label) {
        return '<div><dt>' + esc(label) + '</dt><dd>' + esc(order.fields[label]) + '</dd></div>';
      }).join('');

      return '<article class="admin-order' + (order.read ? ' is-read' : '') + '">' +
        '<div class="admin-order-head">' +
          '<span class="admin-order-type">' + esc(ORDER_LABELS[order.type] || order.type) + '</span>' +
          '<time datetime="' + esc(order.date) + '">' + esc(formatDate(order.date)) + '</time>' +
        '</div>' +
        '<h3>' + esc(order.title) + '</h3>' +
        (fields ? '<dl class="admin-order-fields">' + fields + '</dl>' : '') +
        (order.message ? '<p class="admin-order-message">' + esc(order.message) + '</p>' : '') +
        '<div class="admin-order-actions">' +
          '<button class="admin-link-btn" type="button" data-order-read="' + (order.read ? '0' : '1') + '" data-id="' + esc(order.id) + '">' +
            (order.read ? 'Marcar como não lido' : 'Marcar como lido') +
          '</button>' +
          '<button class="admin-link-btn" type="button" data-order-delete="' + esc(order.id) + '">Apagar</button>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  $('#ordersList').addEventListener('click', async function (e) {
    var readBtn = e.target.closest('[data-order-read]');
    if (readBtn) {
      try {
        await store.updateOrder(readBtn.dataset.id, { read: readBtn.dataset.orderRead === '1' });
        renderOrders();
        renderOverview();
      } catch (err) {
        toast('Não foi possível atualizar o pedido.');
      }
      return;
    }

    var deleteBtn = e.target.closest('[data-order-delete]');
    if (deleteBtn) {
      var ok = window.confirm('Apagar este pedido?');
      if (!ok) return;
      try {
        await store.deleteOrder(deleteBtn.dataset.orderDelete);
        renderOrders();
        renderOverview();
      } catch (err) {
        toast('Não foi possível apagar o pedido.');
      }
    }
  });

  $$('[data-action="orders-read-all"]').forEach(function (button) {
    button.addEventListener('click', async function () {
      try {
        await store.markAllOrdersRead();
        renderOrders();
        renderOverview();
        toast('Todos os pedidos marcados como lidos.');
      } catch (err) {
        toast('Não foi possível atualizar os pedidos.');
      }
    });
  });

  $$('[data-action="orders-clear-read"]').forEach(function (button) {
    button.addEventListener('click', async function () {
      if (!window.confirm('Apagar todos os pedidos já lidos?')) return;
      try {
        await store.clearReadOrders();
        renderOrders();
        renderOverview();
        toast('Pedidos lidos apagados.');
      } catch (err) {
        toast('Não foi possível apagar os pedidos.');
      }
    });
  });

  /* ─── AÇÕES RÁPIDAS ────────────────────────────────────── */
  $$('[data-action="add-product"]').forEach(function (button) {
    button.addEventListener('click', function () { openItemModal('product', null); });
  });

  $$('[data-action="add-novelty"]').forEach(function (button) {
    button.addEventListener('click', function () { openItemModal('novelty', null); });
  });

  $$('[data-goto]').forEach(function (button) {
    button.addEventListener('click', function () { setPanel(button.dataset.goto); });
  });

  /* ─── MODAL DE PRODUTO / NOVIDADE ──────────────────────── */
  var modal = $('#adminModal');
  var itemForm = $('#adminItemForm');
  var itemError = $('#itemError');
  var preview = $('#imagePreview');
  var previewImg = preview.querySelector('img');

  function openItemModal(kind, item) {
    editing = { kind: kind, id: item ? item.id : null };
    uploadedImage = null;
    clearError(itemError);
    itemForm.reset();
    preview.hidden = true;
    previewImg.removeAttribute('src');

    $('#adminModalKicker').textContent = kind === 'product' ? 'Produto' : 'Novidade';
    $('#adminModalTitle').textContent = item
      ? 'Editar ' + (kind === 'product' ? 'produto' : 'novidade')
      : 'Adicionar ' + (kind === 'product' ? 'produto' : 'novidade');

    itemForm.elements.kind.value = kind;
    itemForm.elements.id.value = item ? item.id : '';
    itemForm.elements.name.value = item ? item.name || '' : '';
    itemForm.elements.cat.value = item && item.cat ? item.cat : 'iphones';
    itemForm.elements.condition.value = item && item.condition ? item.condition : 'novo';
    itemForm.elements.spec.value = item ? item.spec || '' : '';
    itemForm.elements.price.value = item ? item.price || '' : '';
    itemForm.elements.image.value = item ? item.image || '' : '';
    itemForm.elements.desc.value = item ? item.desc || '' : '';

    // Campos de preço por capacidade (apenas para iPhones)
    var capFields = ['cap256', 'cap512', 'cap1tb', 'cap2tb'];
    var priceCapsDiv = $('#price-caps');
    capFields.forEach(function (f) {
      var attr = 'price_' + f;
      var val = item && item[attr] ? item[attr] : '';
      itemForm.elements[attr].value = val;
    });
    // Mostrar/esconder campos se for iPhone
    var isIphone = kind === 'product' && item && item.cat === 'iphones';
    if (priceCapsDiv.length) {
      if (isIphone) priceCapsDiv.show();
      else priceCapsDiv.hide();
    }

    if (item && item.image) {
      previewImg.src = item.image;
      preview.hidden = false;
    }

    modal.hidden = false;
    document.body.classList.add('admin-modal-open');
    window.setTimeout(function () { itemForm.elements.name.focus(); }, 50);
  }

  function closeItemModal() {
    modal.hidden = true;
    document.body.classList.remove('admin-modal-open');
    editing = null;
    uploadedImage = null;
    itemForm.reset();
    preview.hidden = true;
  }

  $('#adminModalClose').addEventListener('click', closeItemModal);
  $('#adminModalCancel').addEventListener('click', closeItemModal);

  modal.addEventListener('click', function (e) {
    if (e.target === modal) closeItemModal();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !modal.hidden) closeItemModal();
  });

  itemForm.elements.image.addEventListener('input', function () {
    var value = String(itemForm.elements.image.value || '').trim();
    if (!value) {
      preview.hidden = true;
      previewImg.removeAttribute('src');
      return;
    }
    previewImg.src = value;
    preview.hidden = false;
  });

  itemForm.elements.imageFile.addEventListener('change', function () {
    var file = itemForm.elements.imageFile.files && itemForm.elements.imageFile.files[0];
    if (!file) return;

    processImage(file, function (error, dataUrl) {
      if (error) {
        showError(itemError, error);
        return;
      }
      clearError(itemError);
      uploadedImage = dataUrl;
      itemForm.elements.image.value = dataUrl;
      previewImg.src = dataUrl;
      preview.hidden = false;
    });
  });

  function processImage(file, callback) {
    if (!/^image\//.test(file.type)) {
      callback('Escolhe um ficheiro de imagem.');
      return;
    }

    var reader = new FileReader();
    reader.onload = function () {
      var image = new window.Image();
      image.onload = function () {
        function draw(maxSize, mime, quality) {
          var scale = Math.min(1, maxSize / Math.max(image.width, image.height));
          var canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          var context = canvas.getContext('2d');
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL(mime, quality);
        }

        var mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        var data = draw(900, mime, 0.85);

        if (data.length > 2200000 && mime === 'image/png') {
          data = draw(760, 'image/jpeg', 0.82);
        } else if (data.length > 2200000) {
          data = draw(700, 'image/jpeg', 0.78);
        }

        if (data.length > 2600000) {
          callback('A imagem continua demasiado grande. Usa uma fotografia mais pequena.');
          return;
        }

        callback(null, data);
      };
      image.onerror = function () { callback('Não foi possível ler a imagem.'); };
      image.src = reader.result;
    };
    reader.onerror = function () { callback('Não foi possível ler o ficheiro.'); };
    reader.readAsDataURL(file);
  }

  itemForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    clearError(itemError);

    if (!editing) return;

    var data = new FormData(itemForm);
    var kind = editing.kind;
    var name = String(data.get('name') || '').trim();
    var price = String(data.get('price') || '').trim();
    var image = uploadedImage || String(data.get('image') || '').trim();

    if (!name) {
      showError(itemError, 'Indica o nome do item.');
      return;
    }
    if (!price) {
      showError(itemError, 'Indica o preço.');
      return;
    }

    // Preços por capacidade (apenas iPhone)
    var priceCaps = {};
    var capFields = ['cap256', 'cap512', 'cap1tb', 'cap2tb'];
    capFields.forEach(function (f) {
      var v = String(data.get('price_' + f) || '').trim();
      if (v) priceCaps['price_' + f] = v;
    });

    var item = {
      id: editing.id,
      cat: String(data.get('cat') || 'iphones'),
      name: name,
      spec: String(data.get('spec') || '').trim(),
      price: price,
      priceCaps: Object.keys(priceCaps).length > 0 ? priceCaps : null,
      condition: String(data.get('condition') || 'novo'),
      image: image,
      desc: String(data.get('desc') || '').trim()
    };

    if (kind === 'product') {
      var products = store.getProducts();

      if (editing.id) {
        item.id = editing.id;
        products = products.map(function (product) {
          return String(product.id) === String(editing.id) ? item : product;
        });
      } else {
        var maxId = 0;
        products.forEach(function (product) {
          var value = parseInt(product.id, 10);
          if (!isNaN(value) && value > maxId) maxId = value;
        });
        item.id = maxId + 1;
        products.push(item);
      }

      // Adicionar priceCaps ao produto se existir
      if (item.priceCaps) {
        item.priceCaps = priceCaps;
      }
      try {
        await store.saveProducts(products);
      } catch (err) {
        showError(itemError, 'Não foi possível guardar o produto na base de dados.');
        return;
      }
      renderProducts();
    } else {
      var novelties = store.getNovelties();

      if (editing.id) {
        item.id = editing.id;
        novelties = novelties.map(function (novelty) {
          return String(novelty.id) === String(editing.id) ? item : novelty;
        });
      } else {
        item.id = 'novo-' + Date.now();
        novelties.unshift(item);
      }

      try {
        await store.saveNovelties(novelties);
      } catch (err) {
        showError(itemError, 'Não foi possível guardar a novidade na base de dados.');
        return;
      }
      renderNovelties();
    }

    renderOverview();
    closeItemModal();
    toast(kind === 'product' ? 'Produto guardado.' : 'Novidade guardada.');
  });

  /* ─── ARRANQUE ─────────────────────────────────────────── */
  refreshAuthView();

  if (!login()) {
    authEl.hidden = false;
    dashboardEl.hidden = true;
    $('#adminLogout').hidden = true;
  }
})();
