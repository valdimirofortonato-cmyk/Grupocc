/* ══════════════════════════════════════════════════════════
   GRUPO CC — Apple World
   Interface: tema claro/escuro, navegação, catálogo
   (pesquisa + filtros), carrosséis "motion cards" e
   detalhe do produto em modal.
   ══════════════════════════════════════════════════════════ */

'use strict';

/* ─── ANO DINÂMICO ─────────────────────────────────────── */
document.querySelectorAll('#year').forEach(function (el) {
  el.textContent = new Date().getFullYear();
});

/* ─── TEMA CLARO / ESCURO ──────────────────────────────── */
var THEME_KEY = 'gc-theme';
var themeToggle = document.getElementById('themeToggle');

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  if (themeToggle) themeToggle.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
}

applyTheme(document.documentElement.getAttribute('data-theme') || 'light');

if (themeToggle) {
  themeToggle.addEventListener('click', function () {
    var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* modo privado */ }
    applyTheme(next);
  });
}

/* ─── MENU MOBILE ──────────────────────────────────────── */
var navToggle = document.getElementById('navToggle');
var navLinks = document.getElementById('navLinks');

if (navToggle && navLinks) {
  navToggle.addEventListener('click', function () {
    var open = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  });
  navLinks.addEventListener('click', function (e) {
    if (e.target.closest('a')) navLinks.classList.remove('open');
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav')) navLinks.classList.remove('open');
  });
}

/* ─── NAVBAR: estado ao fazer scroll ───────────────────── */
var navEl = document.querySelector('.nav');
if (navEl) {
  var navTicking = false;
  var updateNav = function () {
    navEl.classList.toggle('scrolled', window.scrollY > 16);
    navTicking = false;
  };
  window.addEventListener('scroll', function () {
    if (!navTicking) { navTicking = true; requestAnimationFrame(updateNav); }
  }, { passive: true });
  updateNav();
}

/* ─── SCROLL REVEAL ────────────────────────────────────── */
if ('IntersectionObserver' in window) {
  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach(function (el) { revealObserver.observe(el); });
} else {
  document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
}

/* ─── TOAST ────────────────────────────────────────────── */
var toastEl = document.getElementById('toast');
var toastTimer;

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { toastEl.classList.remove('visible'); }, 3800);
}

/* ─── FORMULÁRIO DE CONTACTO (demonstração) ───────────── */
var contactForm = document.getElementById('contactForm');
if (contactForm) {
  contactForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!contactForm.checkValidity()) {
      contactForm.reportValidity();
      return;
    }

    var data = new FormData(contactForm);
    var nome = String(data.get('nome') || '').trim();
    var assunto = String(data.get('assunto') || '').trim();
    var contacto = String(data.get('contacto') || '').trim();
    var mensagem = String(data.get('mensagem') || '').trim();

    function saveLocal() {
      if (!window.GCStore) return;
      GCStore.addOrder({
        type: 'contacto',
        title: nome + (assunto ? ' · ' + assunto : ''),
        fields: { Nome: nome, Contacto: contacto, Assunto: assunto },
        message: mensagem
      });
    }

    function finish() {
      contactForm.reset();
      if (typeof showToast === 'function') {
        showToast('Pedido registado! Entraremos em contacto muito em breve.');
      }
    }

    if (window.GCDB) {
      GCDB.sendContactMessage({
        nome: nome, contacto: contacto, assunto: assunto, mensagem: mensagem
      }).then(function (saved) {
        if (!saved) saveLocal();
        finish();
      }).catch(function () {
        saveLocal();
        finish();
      });
    } else {
      saveLocal();
      finish();
    }
  });
}

/* ══════════════════════════════════════════════════════
   CATÁLOGO — dados de exemplo
   ══════════════════════════════════════════════════════ */
var ICONS = {
  iphones: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="7" y="2.5" width="10" height="19" rx="2.8"/><path d="M10.5 5h3"/></svg>',
  macbooks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="10.5" rx="1.6"/><path d="M2.5 18.5h19"/></svg>',
  airpods: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10a5 5 0 0 1 5-5 5 5 0 0 1 5 5v3a3 3 0 0 1-3 3h-1v4a2 2 0 0 1-4 0v-12"/></svg>',
  acessorios: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 3h5M12 3v5M8 8h8l1.2 5.5a3.5 3.5 0 0 1-3.4 4.2h-3.6a3.5 3.5 0 0 1-3.4-4.2L8 8Z"/><path d="M12 17.7V21"/></svg>',
  team: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4 5 5.5 3 9.5l2.8 1.4L7.2 8v11.5h9.6V8l1.4 2.9L21 9.5l-2-4L16 4a4 4 0 0 1-8 0Z"/></svg>'
};

var PRODUCTS = [
  { id: 17, cat: 'iphones', name: 'iPhone 18 Pro Max', spec: '256 GB · 512 GB · 1 TB · 2 TB · Burgundy', price: '2 255 000 Kz', condition: 'novo', image: 'assets/produtos/iphone-18-pro-max.png', priceCaps: { price_cap256: '2 255 000 Kz', price_cap512: '2 490 000 Kz', price_cap1tb: '3 180 000 Kz', price_cap2tb: '3 500 000 Kz' }, desc: 'Novo, selado e com garantia. Capacidades e preços: 256 GB — 2 255 000 Kz; 512 GB — 2 490 000 Kz; 1 TB — 3 180 000 Kz; 2 TB — 3 500 000 Kz. Confirma a capacidade e a disponibilidade connosco.' },
  { id: 48, cat: 'iphones', name: 'iPhone 18 Pro', spec: '256 GB · 512 GB', price: '2 000 000 Kz', condition: 'novo', image: 'assets/iphone-18-pro-novidade.png', priceCaps: { price_cap256: '2 000 000 Kz', price_cap512: '2 320 000 Kz' }, desc: 'Novo, selado e com garantia. Capacidades e preços: 256 GB — 2 000 000 Kz; 512 GB — 2 320 000 Kz. Confirma a capacidade e a disponibilidade connosco.' },
  { id: 22, cat: 'iphones', name: 'iPhone 18 Duo', spec: '256 GB · 512 GB · Dobrável', price: '3 220 000 Kz', condition: 'novo', image: 'assets/produtos/iphone-duo.png', desc: 'Novo, selado e com garantia. Dobrável, disponível em 256 GB por 3 220 000 Kz e 512 GB por 3 750 000 Kz. Confirma a capacidade e a disponibilidade connosco.' },
  { id: 49, cat: 'iphones', name: 'iPhone 17 Pro Max', spec: '256 GB · 512 GB · 1 TB', price: '1 720 000 Kz', condition: 'novo', image: 'assets/iphone-17-pro-max-blue.png', desc: 'Novo, selado e com garantia. Capacidades e preços: 256 GB — 1 720 000 Kz; 512 GB — 1 950 000 Kz; 1 TB — 2 150 000 Kz. Confirma a capacidade e a disponibilidade connosco.' },
  { id: 33, cat: 'iphones', name: 'iPhone 17 Pro', spec: '256 GB · 512 GB', price: '1 650 000 Kz', condition: 'novo', image: 'assets/produtos/iphone-17-pro.png', priceCaps: { price_cap256: '1 650 000 Kz', price_cap512: '1 760 000 Kz' }, desc: 'Novo, selado e com garantia. Capacidades e preços: 256 GB — 1 650 000 Kz; 512 GB — 1 760 000 Kz. Confirma a capacidade e a disponibilidade connosco.' },
  { id: 50, cat: 'iphones', name: 'iPhone 17', spec: '256 GB', price: '1 200 000 Kz', condition: 'novo', image: 'assets/produtos/iphone-17-pro.png', desc: 'Novo, selado e com garantia. Disponível em 256 GB por 1 200 000 Kz. Confirma a disponibilidade connosco.' },
  { id: 51, cat: 'iphones', name: 'iPhone 17 Air', spec: '256 GB', price: '1 250 000 Kz', condition: 'novo', image: 'assets/produtos/iphone-17-pro.png', desc: 'Novo, selado e com garantia. Disponível em 256 GB por 1 250 000 Kz. Confirma a disponibilidade connosco.' },
  { id: 1, cat: 'iphones', name: 'iPhone 16 Pro Max', spec: '256 GB · Titânio deserto', price: '1 350 000 Kz', condition: 'novo', image: 'assets/produtos/iphone-16-pro-max.png', desc: 'Novo, selado e com garantia. Disponível em 256 GB por 1 350 000 Kz. Confirma a disponibilidade connosco.' },
  { id: 52, cat: 'iphones', name: 'iPhone 16 Pro', spec: '128 GB · 256 GB', price: '1 150 000 Kz', condition: 'novo', image: 'assets/produtos/iphone-16-pro-max.png', desc: 'Novo, selado e com garantia. Capacidades e preços: 128 GB — 1 150 000 Kz; 256 GB — 1 220 000 Kz. Confirma a capacidade e a disponibilidade connosco.' },
  { id: 53, cat: 'iphones', name: 'iPhone 16 Plus', spec: '128 GB · 256 GB', price: '1 100 000 Kz', condition: 'novo', image: 'assets/produtos/iphone-16-pro-max.png', desc: 'Novo, selado e com garantia. Capacidades e preços: 128 GB — 1 100 000 Kz; 256 GB — 1 180 000 Kz. Confirma a capacidade e a disponibilidade connosco.' },
  { id: 54, cat: 'iphones', name: 'iPhone 15 Pro Max', spec: '256 GB', price: 'Preço a confirmar', condition: 'novo', image: 'assets/produtos/iphone-15-pro.png', desc: 'Novo, selado e com garantia. Disponível em 256 GB, com preço a confirmar. Fala connosco para saberes o valor atualizado.' },
  { id: 2, cat: 'iphones', name: 'iPhone 15 Pro', spec: '256 GB · Titânio natural · 98% bateria', price: '749 000 Kz', condition: 'usado', image: 'assets/produtos/iphone-15-pro.png', desc: 'Usado verificado pela Grupo CC, com 98% de bateria e tudo funcional. Confirma o estado e a disponibilidade antes de comprar.' },
  { id: 18, cat: 'iphones', name: 'iPhone 14 Pro Max', spec: '256 GB · Roxo profundo · Selado', price: '899 000 Kz', condition: 'novo', image: 'assets/produtos/iphone-14-pro-max.png', desc: 'Novo, selado e com garantia. Disponível em 256 GB por 899 000 Kz. Confirma a disponibilidade connosco.' },
  { id: 3, cat: 'iphones', name: 'iPhone 14', spec: '256 GB · Bateria 83%', price: '430 000 Kz', condition: 'usado', image: 'assets/produtos/iphone-14.png', desc: 'Usado verificado pela Grupo CC, com 256 GB, 83% de bateria e tudo funcional. Confirma o estado e a disponibilidade antes de comprar.' },
  { id: 19, cat: 'iphones', name: 'iPhone 13 Pro Max', spec: '256 GB · Azul Sierra · 92% bateria', price: '549 000 Kz', condition: 'usado', image: 'assets/produtos/iphone-13-pro-max.png', desc: 'Usado verificado pela Grupo CC, com 92% de bateria e tudo funcional. Confirma o estado e a disponibilidade antes de comprar.' },
  { id: 4, cat: 'iphones', name: 'iPhone 13', spec: '128 GB · Bateria 97%', price: '390 000 Kz', condition: 'usado', image: 'assets/produtos/iphone-13.png', desc: 'Usado verificado pela Grupo CC, com 128 GB, 97% de bateria e tudo funcional. Confirma o estado e a disponibilidade antes de comprar.' },
  { id: 20, cat: 'iphones', name: 'iPhone 12', spec: '64 GB · 128 GB', price: '250 000 Kz', condition: 'usado', image: 'assets/produtos/iphone-12.png', desc: 'Usado verificado pela Grupo CC e totalmente funcional. Capacidades e preços: 64 GB com 75% de bateria — 250 000 Kz; 128 GB com 77% de bateria — 270 000 Kz. Confirma o estado e a disponibilidade antes de comprar.' },
  { id: 55, cat: 'iphones', name: 'iPhone 12 Pro', spec: '128 GB · Bateria 80%', price: '370 000 Kz', condition: 'usado', image: 'assets/produtos/iphone-13-pro-max.png', desc: 'Usado verificado pela Grupo CC, com 128 GB, 80% de bateria e tudo funcional. Confirma o estado e a disponibilidade antes de comprar.' },
  { id: 21, cat: 'iphones', name: 'iPhone XR', spec: '64 GB · Bateria 97%', price: '190 000 Kz', condition: 'usado', image: 'assets/produtos/iphone-xr.png', desc: 'Usado verificado pela Grupo CC, com 64 GB, 97% de bateria e tudo funcional. Confirma o estado e a disponibilidade antes de comprar.' },
  { id: 56, cat: 'iphones', name: 'iPhone 11', spec: '64 GB · Bateria 74%', price: '200 000 Kz', condition: 'usado', image: 'assets/produtos/iphone-12.png', desc: 'Usado verificado pela Grupo CC, com 64 GB, 74% de bateria e tudo funcional. Confirma o estado e a disponibilidade antes de comprar.' },
  { id: 5, cat: 'macbooks', name: 'MacBook Air M3', spec: '13" · 16/256 GB · Starlight', price: '1 199 000 Kz', condition: 'novo', image: 'assets/produtos/macbook-air-m3.png' },
  { id: 6, cat: 'macbooks', name: 'MacBook Pro 14" M3', spec: '16/512 GB · Cinza espacial', price: '1 689 000 Kz', condition: 'usado', image: 'assets/produtos/macbook-pro-14-m3.png' },
  { id: 23, cat: 'macbooks', name: 'MacBook Pro 14" M1 Pro', spec: '16/512 GB · Prata', price: '1 149 000 Kz', condition: 'usado', image: 'assets/produtos/macbook-pro-14-m1-pro.png' },
  { id: 24, cat: 'macbooks', name: 'MacBook Pro 13" M1', spec: '8/256 GB · Prata · Touch Bar', price: '849 000 Kz', condition: 'usado', image: 'assets/produtos/macbook-pro.png' },
  { id: 7, cat: 'macbooks', name: 'MacBook Air M1', spec: '8/256 GB · Cinza espacial', price: '799 000 Kz', condition: 'usado', image: 'assets/produtos/macbook-air-m1.png' },
  { id: 8, cat: 'airpods', name: 'AirPods Pro 2', spec: 'Com estojo MagSafe (USB-C)', price: '279 000 Kz', condition: 'novo', image: 'assets/produtos/airpods-pro-2.png' },
  { id: 25, cat: 'airpods', name: 'AirPods 4.ª geração', spec: 'Estojo de carga USB-C', price: '149 000 Kz', condition: 'novo', image: 'assets/produtos/airpods-4.png' },
  { id: 9, cat: 'airpods', name: 'AirPods 3.ª geração', spec: 'Estojo standard', price: '119 000 Kz', condition: 'usado', image: 'assets/produtos/airpods-3.png' },
  { id: 10, cat: 'acessorios', name: 'Capa MagSafe — iPhone 15/16 Pro', spec: 'Transparente · Compatível com MagSafe', price: '39 000 Kz', condition: 'novo', image: 'assets/produtos/capa-magsafe.png' },
  { id: 11, cat: 'acessorios', name: 'Carregador USB-C 20 W', spec: 'Carga rápida · 20 W', price: '25 000 Kz', condition: 'novo', image: 'assets/produtos/carregador-20w.png' },
  { id: 12, cat: 'acessorios', name: 'Cabo USB-C para Lightning', spec: '1 m · MFi certificado', price: '15 000 Kz', condition: 'novo', image: 'assets/produtos/cabo-usb-c-lightning.png' },
  { id: 34, cat: 'team', name: 'Camisola França — Casa', spec: 'Equipamento principal 25/26 · Tamanhos S–XXL', price: '12 000 Kz', condition: 'novo', image: 'assets/produtos/camisola-franca-casa-2526.jpg', desc: 'Camisola da seleção francesa, equipamento principal 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.' },
  { id: 35, cat: 'team', name: 'Camisola Croácia — Fora', spec: 'Equipamento alternativo 25/26 · Tamanhos S–XXL', price: '12 000 Kz', condition: 'novo', image: 'assets/produtos/camisola-croacia-fora-2526.jpg', desc: 'Camisola da seleção croata, equipamento alternativo 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.' },
  { id: 36, cat: 'team', name: 'Camisola Espanha — Casa', spec: 'Equipamento principal 25/26 · Tamanhos S–XXL', price: '12 000 Kz', condition: 'novo', image: 'assets/produtos/camisola-espanha-casa-2526.jpg', desc: 'Camisola da seleção espanhola, equipamento principal 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.' },
  { id: 37, cat: 'team', name: 'Camisola Inglaterra — Casa', spec: 'Equipamento principal 25/26 · Tamanhos S–XXL', price: '12 000 Kz', condition: 'novo', image: 'assets/produtos/camisola-inglaterra-casa-2526.jpg', desc: 'Camisola da seleção inglesa, equipamento principal 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.' },
  { id: 38, cat: 'team', name: 'Camisola México — Fora', spec: 'Equipamento alternativo 25/26 · Tamanhos S–XXL', price: '12 000 Kz', condition: 'novo', image: 'assets/produtos/camisola-mexico-fora-2526.jpg', desc: 'Camisola da seleção mexicana, equipamento alternativo 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.' },
  { id: 39, cat: 'team', name: 'Camisola Argentina — Casa', spec: 'Equipamento principal 25/26 · Tamanhos S–XXL', price: '12 000 Kz', condition: 'novo', image: 'assets/produtos/camisola-argentina-casa-2526.jpg', desc: 'Camisola da seleção argentina, equipamento principal 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.' },
  { id: 40, cat: 'team', name: 'Camisola Brasil — Fora', spec: 'Equipamento alternativo 25/26 · Tamanhos S–XXL', price: '12 000 Kz', condition: 'novo', image: 'assets/produtos/camisola-brasil-fora-2526.jpg', desc: 'Camisola da seleção brasileira, equipamento alternativo 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.' },
  { id: 41, cat: 'team', name: 'Camisola Espanha — Fora', spec: 'Equipamento alternativo 25/26 · Tamanhos S–XXL', price: '12 000 Kz', condition: 'novo', image: 'assets/produtos/camisola-espanha-fora-2526.jpg', desc: 'Camisola da seleção espanhola, equipamento alternativo 25/26. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.' },
  { id: 42, cat: 'team', name: 'Camisola Chelsea — Fora', spec: 'Equipamento alternativo 26/27 · Tamanhos S–XXL', price: '12 000 Kz', condition: 'novo', image: 'assets/produtos/camisola-chelsea-fora-2627.jpg', desc: 'Camisola do Chelsea, equipamento alternativo 26/27. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.' },
  { id: 43, cat: 'team', name: 'Camisola Liverpool — Casa', spec: 'Equipamento principal 26/27 · Tamanhos S–XXL', price: '12 000 Kz', condition: 'novo', image: 'assets/produtos/camisola-liverpool-casa-2627.jpg', desc: 'Camisola do Liverpool, equipamento principal 26/27. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.' },
  { id: 44, cat: 'team', name: 'Camisola Sporting CP — Casa', spec: 'Equipamento principal 26/27 · Tamanhos S–XXL', price: '12 000 Kz', condition: 'novo', image: 'assets/produtos/camisola-sporting-cp-casa-2627.jpg', desc: 'Camisola do Sporting CP, equipamento principal 26/27. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.' },
  { id: 45, cat: 'team', name: 'Camisola Real Madrid — Casa', spec: 'Equipamento principal 26/27 · Tamanhos S–XXL', price: '12 000 Kz', condition: 'novo', image: 'assets/produtos/camisola-real-madrid-casa-2627.jpg', desc: 'Camisola do Real Madrid, equipamento principal 26/27. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.' },
  { id: 46, cat: 'team', name: 'Camisola Barcelona — Fora', spec: 'Equipamento alternativo 26/27 · Tamanhos S–XXL', price: '12 000 Kz', condition: 'novo', image: 'assets/produtos/camisola-barcelona-fora-2627.jpg', desc: 'Camisola do Barcelona, equipamento alternativo 26/27. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.' },
  { id: 47, cat: 'team', name: 'Camisola Barcelona — Casa', spec: 'Equipamento principal 26/27 · Tamanhos S–XXL', price: '12 000 Kz', condition: 'novo', image: 'assets/produtos/camisola-barcelona-casa-2627.jpg', desc: 'Camisola do Barcelona, equipamento principal 26/27. Tamanhos S, M, L, XL e XXL — confirma a disponibilidade connosco.' }
];

/* Novidades em destaque — a primeira aparece na montra do catálogo. */
var NOVELTIES = [
  {
    id: 'novo-1', cat: 'iphones', name: 'iPhone 17 Pro', spec: '256 GB · 6,3"',
    desc: 'Novo, selado, com garantia Apple e fatura. Potência de topo num formato compacto, a um preço de amigo.',
    price: '1 299 000 Kz', condition: 'novo', image: 'assets/iphone-18-pro-max-novidade.png'
  },
  {
    id: 'novo-5', cat: 'iphones', name: 'iPhone 18 Pro Max', spec: '512 GB · Burgundy',
    desc: 'O topo de gama em Burgundy, com 512 GB, selado e com garantia Apple. Uma novidade que vai desaparecer depressa.',
    price: '1 599 000 Kz', condition: 'novo', image: 'assets/iphone-17-pro-novidade.png'
  },
  {
    id: 'novo-6', cat: 'iphones', name: 'iPhone Duo', spec: '2 TB · Dobrável · Branco estelar',
    desc: 'Dobrável, 2 TB e acabamento Branco estelar. Uma peça de coleção para quem quer marcar a diferença.',
    price: '2 499 000 Kz', condition: 'novo', image: 'assets/iphone-duo-novidade.png'
  },
  {
    id: 'novo-2', cat: 'iphones', name: 'iPhone 16 Pro Max', spec: '256 GB · Titânio deserto',
    desc: 'Titânio deserto, 256 GB e garantia. Uma novidade que não dura muito na loja.',
    price: '1 350 000 Kz', condition: 'novo', image: 'assets/produtos/iphone-16-pro-max.png'
  },
  {
    id: 'novo-3', cat: 'macbooks', name: 'MacBook Air M3', spec: '13" · 16/256 GB · Starlight',
    desc: 'Leve, silencioso e com chip M3. Ideal para trabalho, estudo e criação.',
    price: '1 199 000 Kz', condition: 'novo', image: 'assets/produtos/macbook-air-m3.png'
  },
  {
    id: 'novo-4', cat: 'airpods', name: 'AirPods Pro 2', spec: 'Com estojo MagSafe (USB-C)',
    desc: 'Cancelamento ativo de ruído, áudio espacial e estojo MagSafe USB-C.',
    price: '279 000 Kz', condition: 'novo', image: 'assets/produtos/airpods-pro-2.png'
  }
];

var CAT_LABEL = { iphones: 'iPhone', macbooks: 'MacBook', airpods: 'AirPods', acessorios: 'Acessório', team: 'Camisola' };
var CAT_PLURAL = { iphones: 'iPhones', macbooks: 'MacBooks', airpods: 'AirPods', acessorios: 'Acessórios', team: 'Representa o Teu Team' };

/* Sequência para IDs únicos das ilustrações SVG e paletas das camisolas.
   Ficam aqui (antes da grelha) porque o primeiro render acontece cedo. */
var artSeq = 0;
var JERSEY_PALETTES = {
  home: { base: '#1d3f8f', accent: '#2f63d6', trim: '#f2f5fb', pattern: 'stripes' },
  away: { base: '#f3d54e', accent: '#1b2a5e', trim: '#1b2a5e', pattern: 'sash' },
  custom: { base: '#f4f4f6', accent: '#d92b3a', trim: '#17181a', pattern: 'plain', number: '10' },
  retro: { base: '#ece2cc', accent: '#1f6a50', trim: '#1f6a50', pattern: 'band' },
  kids: { base: '#d92b3a', accent: '#ffffff', trim: '#ffffff', pattern: 'hoops' },
  gk: { base: '#171b1e', accent: '#c9f24b', trim: '#c9f24b', pattern: 'chevron' }
};

/* WhatsApp principal da Grupo CC — usado nos botões do catálogo. */
var WHATSAPP_NUMBER = '244938109774';

/* Contactos ativos (podem ser alterados no painel de administração). */
var GC_CONTACTS = {
  whatsapp: '244938109774',
  phone: '244941569610',
  address: 'Rua da Samba, defronte a Administração\nLuanda, Angola'
};

if (window.GCStore) {
  GCStore.initDefaults(PRODUCTS, NOVELTIES);

  var gcStoredProducts = GCStore.loadProducts();
  var gcStoredNovelties = GCStore.loadNovelties();
  if (gcStoredProducts !== null) PRODUCTS = gcStoredProducts;
  if (gcStoredNovelties !== null) NOVELTIES = gcStoredNovelties;

  GC_CONTACTS = GCStore.getContacts();
  WHATSAPP_NUMBER = GCStore.waNumber(GC_CONTACTS.whatsapp) || WHATSAPP_NUMBER;
}


/* Instagram específico da categoria Representa o Teu Team. */
var TEAM_INSTAGRAM_URL = 'https://www.instagram.com/representaoteuteam/';

function productById(id) {
  return PRODUCTS.concat(NOVELTIES).filter(function (p) { return String(p.id) === String(id); })[0] || null;
}

/* ─── VISTA DO CATÁLOGO (montra vs. resultados) ────────── */
var catalogView = { filtering: false, cat: 'all' };
var noveltiesApi = null;
var gcRenderGrid = null;

function applyCatalogView() {
  var featured = document.getElementById('novidades');
  var carousels = document.getElementById('explorar');
  var carouselsHead = document.getElementById('exploreHead');
  var discover = document.getElementById('catalogDiscover');

  /* Sem filtro: montra completa. Com categoria: só o carrossel dessa
     categoria, seguido dos produtos. Só pesquisa: resultados diretos. */
  if (featured) featured.hidden = catalogView.filtering;
  if (carousels) carousels.hidden = catalogView.filtering && catalogView.cat === 'all';
  if (carouselsHead) carouselsHead.hidden = catalogView.filtering;
  if (discover) discover.classList.toggle('is-filtered', catalogView.filtering);
  if (noveltiesApi) noveltiesApi.refresh();

  Array.prototype.forEach.call(document.querySelectorAll('.cf-block'), function (block) {
    block.hidden = catalogView.cat !== 'all' && block.dataset.cat !== catalogView.cat;
  });

  if (!carousels || !carousels.hidden) {
    requestAnimationFrame(function () {
      if (typeof cfBlocks !== 'undefined') {
        cfBlocks.forEach(function (b) { b.layout(); });
      }
    });
  }
}

/* ─── GRELHA DO CATÁLOGO ───────────────────────────────── */
var grid = document.getElementById('productGrid');
if (grid) {
  var searchInput = document.getElementById('searchInput');
  var chipsWrap = document.getElementById('categoryChips');
  var emptyState = document.getElementById('emptyState');
  var emptyQuery = document.getElementById('emptyQuery');
  var clearFiltersBtn = document.getElementById('clearFilters');
  var resultCount = document.getElementById('resultCount');
  var resultsHead = document.getElementById('resultsHead');
  var resultsTitle = document.getElementById('resultsTitle');

  var params = new URLSearchParams(window.location.search);
  var state = { q: '', cat: params.get('cat') || 'all' };
  if (['all', 'iphones', 'macbooks', 'airpods', 'acessorios', 'team'].indexOf(state.cat) === -1) state.cat = 'all';

  function normalize(str) {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* A pesquisa inclui os produtos da montra e também as novidades em
     destaque que ainda não fazem parte da grelha normal. */
  function searchPool(withNovelties) {
    var pool = PRODUCTS.slice();
    if (!withNovelties) return pool;
    NOVELTIES.forEach(function (n) {
      var exists = pool.some(function (p) { return normalize(p.name) === normalize(n.name); });
      if (!exists) pool.push(n);
    });
    return pool;
  }

  function filteredProducts() {
    var q = normalize(state.q.trim());
    var pool = searchPool(q !== '');
    return pool.filter(function (p) {
      var matchCat = state.cat === 'all' || p.cat === state.cat;
      if (!matchCat) return false;
      if (!q) return true;
      var haystack = normalize(
        p.name + ' ' + p.spec + ' ' + CAT_LABEL[p.cat] + ' ' + CAT_PLURAL[p.cat] + ' ' +
        (p.condition === 'novo' ? 'novo' : 'usado') + ' ' + p.price
      );
      return haystack.indexOf(q) !== -1;
    });
  }

  function render() {
    var items = filteredProducts();
    var q = state.q.trim();
    var isFiltering = state.cat !== 'all' || q !== '';

    chipsWrap.querySelectorAll('.chip-filter').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.cat === state.cat);
    });

    /* Com categoria escolhida, mostra primeiro o carrossel dela e depois
       os produtos. Com apenas pesquisa, os resultados ficam no topo. */
    catalogView.filtering = isFiltering;
    catalogView.cat = state.cat;
    applyCatalogView();
    if (resultsHead) resultsHead.classList.toggle('is-filtered', isFiltering);
    if (resultsTitle) {
      if (q) resultsTitle.textContent = 'Resultados para «' + q + '»';
      else if (state.cat !== 'all') resultsTitle.textContent = CAT_PLURAL[state.cat];
      else resultsTitle.textContent = 'Todos os produtos';
    }

    var teamIg = document.getElementById('teamInstagram');
    if (teamIg) teamIg.hidden = state.cat !== 'team';

    grid.innerHTML = items.map(function (p) {
      var badge = p.condition === 'novo'
        ? '<span class="badge badge-novo">Novo</span>'
        : '<span class="badge badge-usado">Usado</span>';
      // Formatar preços por capacidade (apenas iPhone com priceCaps)
      var priceCapsHtml = '';
      if (p.priceCaps && Object.keys(p.priceCaps).length > 0) {
        var caps = [];
        if (p.priceCaps.price_cap256) caps.push('256 GB — ' + p.priceCaps.price_cap256 + ' Kz');
        if (p.priceCaps.price_cap512) caps.push('512 GB — ' + p.priceCaps.price_cap512 + ' Kz');
        if (p.priceCaps.price_cap1tb) caps.push('1 TB — ' + p.priceCaps.price_cap1tb + ' Kz');
        if (p.priceCaps.price_cap2tb) caps.push('2 TB — ' + p.priceCaps.price_cap2tb + ' Kz');
        priceCapsHtml = '<div class="product-caps">' + caps.join(' · ') + '</div>' +
       '<div class="price-cap-selector-mobile" style="margin-top: .4rem; font-size: .8rem;">' +
         '<span class="price-cap-label">Cap:</span> ' +
         caps.map(function (c) { var parts = c.split(' — '); return '<span class="price-cap-chip" data-cap="' + parts[0] + '">' + parts[0] + ':</span>'; }).join(' ') +
       '</div>';
      }
      return (
        '<article class="product-card" data-id="' + p.id + '" tabindex="0" role="button" aria-haspopup="dialog" aria-label="Ver detalhes de ' + p.name + '">' +
          '<div class="product-visual">' + badge + ((p.image || p.art) ? deviceArt(p.cat, p.image, p.art) : (ICONS[p.cat] || '')) + '</div>' +
          '<div class="product-body">' +
            '<span class="product-cat">' + CAT_LABEL[p.cat] + '</span>' +
            '<h3 class="product-name">' + p.name + '</h3>' +
            '<span class="product-spec">' + p.spec + '</span>' +
            priceCapsHtml +
            '<div class="product-foot">' +
              '<span class="product-price">' + p.price + '</span>' +
              '<span class="product-details">Ver detalhes <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    Array.prototype.forEach.call(grid.children, function (card, i) {
      card.style.animationDelay = (i * 35) + 'ms';
      card.classList.add('card-in');
    });

    if (resultCount) {
      resultCount.textContent = items.length === 1 ? '1 produto' : items.length + ' produtos';
    }

    var isEmpty = items.length === 0;
    grid.hidden = isEmpty;
    if (emptyState) {
      emptyState.hidden = !isEmpty;
      if (isEmpty && emptyQuery) emptyQuery.textContent = state.q || 'filtro selecionado';
    }
  }

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      state.q = searchInput.value;
      /* A pesquisa procura em toda a loja; os chips voltam a filtrar
         os resultados depois de a pesquisa estar escrita. */
      if (state.q.trim() !== '') state.cat = 'all';
      render();
    });

    searchInput.addEventListener('search', function () {
      state.q = searchInput.value;
      render();
    });

    searchInput.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      searchInput.blur();
      if (!resultsHead) return;
      var header = document.querySelector('.site-header');
      var offset = (header ? header.getBoundingClientRect().height : 0) + 18;
      var top = resultsHead.getBoundingClientRect().top + window.pageYOffset - offset;
      window.scrollTo({ top: top, behavior: 'smooth' });
    });
  }

  chipsWrap.addEventListener('click', function (e) {
    var btn = e.target.closest('.chip-filter');
    if (!btn) return;
    state.cat = btn.dataset.cat;
    render();
  });

  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener('click', function () {
      state.q = '';
      state.cat = 'all';
      if (searchInput) searchInput.value = '';
      render();
    });
  }

  grid.addEventListener('click', function (e) {
    var card = e.target.closest('.product-card');
    if (!card) return;
    var p = productById(card.dataset.id);
    if (p) openProductModal(p);
  });

  grid.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var card = e.target.closest('.product-card');
    if (!card) return;
    e.preventDefault();
    var p = productById(card.dataset.id);
    if (p) openProductModal(p);
  });

  gcRenderGrid = render;
  render();
}

/* ══════════════════════════════════════════════════════
   ILUSTRAÇÕES SVG DOS PRODUTOS
   ══════════════════════════════════════════════════════ */
function jerseyArt(variant) {
  var pal = JERSEY_PALETTES[variant] || JERSEY_PALETTES.home;
  var id = 'j' + (artSeq++);
  var body = 'M42 21 L21 31 L29 51 L40 45 L40 99 Q60 103 80 99 L80 45 L91 51 L99 31 L78 21 Q69 33 60 33 Q51 33 42 21 Z';
  var pattern = '';

  if (pal.pattern === 'stripes') {
    [43, 53.5, 64, 74.5].forEach(function (x) {
      pattern += '<rect x="' + x + '" y="18" width="5.5" height="88" fill="' + pal.accent + '"/>';
    });
  } else if (pal.pattern === 'sash') {
    pattern = '<path d="M31 97 89 22" stroke="' + pal.accent + '" stroke-width="13" fill="none"/>';
  } else if (pal.pattern === 'band') {
    pattern = '<rect x="34" y="55" width="52" height="13" fill="' + pal.accent + '"/>'
      + '<rect x="34" y="52.8" width="52" height="1.6" fill="' + pal.trim + '" opacity=".65"/>'
      + '<rect x="34" y="68.6" width="52" height="1.6" fill="' + pal.trim + '" opacity=".65"/>';
  } else if (pal.pattern === 'hoops') {
    [38, 52, 66, 80, 94].forEach(function (y) {
      pattern += '<rect x="20" y="' + y + '" width="80" height="6.5" fill="' + pal.accent + '"/>';
    });
  } else if (pal.pattern === 'chevron') {
    pattern = '<path d="M32 78 60 62 88 78" fill="none" stroke="' + pal.accent + '" stroke-width="7" stroke-linejoin="round"/>'
      + '<path d="M32 94 60 78 88 94" fill="none" stroke="' + pal.accent + '" stroke-width="7" stroke-linejoin="round"/>';
  }

  return '<svg class="jersey-art" viewBox="0 0 120 120" role="img" aria-label="Camisola de clube">'
    + '<defs>'
      + '<clipPath id="' + id + 'c"><path d="' + body + '"/></clipPath>'
      + '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="1" y2="1">'
        + '<stop offset="0" stop-color="#ffffff" stop-opacity=".22"/>'
        + '<stop offset=".55" stop-color="#ffffff" stop-opacity="0"/>'
        + '<stop offset="1" stop-color="#000000" stop-opacity=".18"/>'
      + '</linearGradient>'
    + '</defs>'
    + '<path d="' + body + '" fill="' + pal.base + '"/>'
    + '<g clip-path="url(#' + id + 'c)">' + pattern + '</g>'
    + '<path d="' + body + '" fill="url(#' + id + 'g)"/>'
    + '<path d="' + body + '" fill="none" stroke="' + pal.trim + '" stroke-width="1.3" stroke-opacity=".55"/>'
    + '<path d="M44 23 Q52 34 60 34 Q68 34 76 23" fill="none" stroke="' + pal.trim + '" stroke-width="3.4" stroke-linecap="round"/>'
    + '<path d="M25 35 32 50M95 35 88 50" fill="none" stroke="' + pal.trim + '" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>'
    + '<path d="M41 95.5 Q60 99.5 79 95.5" fill="none" stroke="' + pal.trim + '" stroke-width="2" stroke-linecap="round" opacity=".8"/>'
    + '<path d="M49 49h7v6.4a3.6 3.6 0 0 1-3.5 3.4 3.6 3.6 0 0 1-3.5-3.4Z" fill="' + pal.trim + '" opacity=".9"/>'
    + (pal.number ? '<text x="60" y="80" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="21" font-weight="700" letter-spacing="1" fill="' + pal.trim + '">' + pal.number + '</text>' : '')
    + '</svg>';
}

function deviceArt(cat, image, variant) {
  if (image) {
    return '<img class="device-img product-photo" src="' + image + '" alt="" loading="lazy" />';
  }
  if (cat === 'team') return jerseyArt(variant);
  var id = 'g' + (artSeq++);
  if (cat === 'iphones') {
    return '<img class="device-img" src="assets/iphone-17-pro-max-blue.png" alt="" width="180" height="511" loading="lazy" />';
  }
  if (cat === 'macbooks') {
    return '<svg viewBox="0 0 120 120" role="img" aria-label="MacBook">'
      + '<defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9aa1a8"/><stop offset=".5" stop-color="#f4f5f7"/><stop offset="1" stop-color="#9aa1a8"/></linearGradient>'
      + '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1d20"/><stop offset="1" stop-color="#101214"/></linearGradient>'
      + '<radialGradient id="' + id + 'c" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".55" stop-color="#ffffff" stop-opacity=".25"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>'
      + '<rect x="22" y="22" width="76" height="50" rx="5" fill="url(#' + id + 'a)"/>'
      + '<rect x="26" y="26" width="68" height="42" rx="3" fill="url(#' + id + 'b)"/>'
      + '<rect x="26" y="26" width="68" height="42" rx="3" fill="url(#' + id + 'c)"/>'
      + '<path d="M30 54c10-13 15 6 25-7s16 5 21-5" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-opacity=".9"/>'
      + '<path d="M12 78h96l6 8a3 3 0 0 1-2.6 4.6H8.6A3 3 0 0 1 6 86l6-8Z" fill="url(#' + id + 'a)"/>'
      + '<rect x="52" y="79.5" width="16" height="3" rx="1.5" fill="#6b7178"/>'
      + '</svg>';
  }
  if (cat === 'airpods') {
    return '<svg viewBox="0 0 120 120" role="img" aria-label="AirPods">'
      + '<defs><linearGradient id="' + id + 'd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7f8f9"/><stop offset="1" stop-color="#c9ced4"/></linearGradient>'
      + '<radialGradient id="' + id + 'e" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>'
      + '<rect x="18" y="34" width="84" height="56" rx="16" fill="url(#' + id + 'd)"/>'
      + '<rect x="18" y="34" width="84" height="30" rx="16" fill="#ffffff" fill-opacity=".45"/>'
      + '<circle cx="60" cy="62" r="11" fill="url(#' + id + 'e)"/>'
      + '<circle cx="60" cy="62" r="4.5" fill="#8b9198" fill-opacity=".55"/>'
      + '<path d="M33 22l8 12M87 22l-8 12" stroke="#d4d8dc" stroke-width="5" stroke-linecap="round"/>'
      + '</svg>';
  }
  return '<svg viewBox="0 0 120 120" role="img" aria-label="Acessório">'
    + '<defs><linearGradient id="' + id + 'f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7f8f9"/><stop offset="1" stop-color="#b8bec5"/></linearGradient>'
    + '<radialGradient id="' + id + 'h" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>'
    + '<rect x="30" y="30" width="60" height="60" rx="17" fill="url(#' + id + 'f)"/>'
    + '<rect x="30" y="30" width="60" height="60" rx="17" fill="url(#' + id + 'h)"/>'
    + '<path d="M64 42 48 66h11l-3 14 16-24H61l3-14Z" fill="#1a1d20" stroke="#6b7178" stroke-width="1.6" stroke-linejoin="round"/>'
    + '</svg>';
}

/* ══════════════════════════════════════════════════════
   DETALHE DO PRODUTO (MODAL)
   ══════════════════════════════════════════════════════ */
var pdOverlay = document.getElementById('productModal');
var pdPanel = pdOverlay ? pdOverlay.querySelector('.pd-panel') : null;
var pdClose = document.getElementById('pdClose');
var pdArt = document.getElementById('pdArt');
var pdBadge = document.getElementById('pdBadge');
var pdCat = document.getElementById('pdCat');
var pdTitle = document.getElementById('pdTitle');
var pdCondition = document.getElementById('pdCondition');
var pdPrice = document.getElementById('pdPrice');
var pdFeatures = document.getElementById('pdFeatures');
var pdDesc = document.getElementById('pdDesc');
var pdWhatsapp = document.getElementById('pdWhatsapp');
var pdAsk = document.getElementById('pdAsk');
var pdInstagram = document.getElementById('pdInstagram');
var pdLastFocus = null;
var pdCurrent = null;
var pdInterestLogged = false;

var pdCheckSvg = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.2 4.2L19 7"/></svg>';

function productFeatures(p) {
  if (p.cat === 'team') {
    return [
      'Produto novo e selado',
      p.spec,
      'Consulta tamanhos e disponibilidade',
      'Envio para todo o país'
    ];
  }
  return [
    p.condition === 'novo' ? 'Produto novo e selado' : 'Produto usado verificado',
    p.spec,
    p.condition === 'novo' ? 'Garantia e fatura incluídas' : 'Garantia Grupo CC'
  ];
}

function productDescription(p) {
  if (p.desc) return p.desc;
  if (p.condition === 'novo') {
    return 'Produto novo, selado e com garantia. Fatura incluída. Confirma connosco a disponibilidade e o preço final antes de comprar.';
  }
  return 'Produto usado verificado pela Grupo CC, testado e pronto a usar. Confirma connosco o estado e a disponibilidade antes de comprar.';
}

function whatsappLink(p, kind) {
  var message = kind === 'buy'
    ? 'Olá Grupo CC! Tenho interesse no ' + p.name + ' (' + p.spec + ') por ' + p.price + '. Está disponível?'
    : 'Olá Grupo CC! Podes confirmar-me a disponibilidade do ' + p.name + ' (' + p.spec + ')? Obrigado!';
  return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
}

function openProductModal(p) {
  if (!pdOverlay || !pdPanel || !p) return;

  pdCurrent = p;
  pdInterestLogged = false;
  pdCat.textContent = CAT_LABEL[p.cat] + ' · Grupo CC';
  pdTitle.textContent = p.name;
  pdCondition.textContent = p.condition === 'novo' ? 'Novo' : 'Usado';
  pdBadge.textContent = p.condition === 'novo' ? 'Novo' : 'Usado';
  pdBadge.className = 'badge ' + (p.condition === 'novo' ? 'badge-novo' : 'badge-usado');

  // Lógica de preço por capacidade - extrai do spec se não tiver priceCaps definidos
  var priceCaps = p.priceCaps || extractPriceCapsFromSpec(p.spec);
  
  var priceCapsHtml = '';
  if (priceCaps && Object.keys(priceCaps).length > 0) {
    priceCapsHtml = '<div class="price-caps-selector">';
    priceCapsHtml += '<span class="price-cap-label">Capacidade:</span>';
    priceCapsHtml += '<div class="price-cap-options">';
    var caps = [];
    if (priceCaps.price_cap256) caps.push({value: '256 GB', price: priceCaps.price_cap256});
    if (priceCaps.price_cap512) caps.push({value: '512 GB', price: priceCaps.price_cap512});
    if (priceCaps.price_cap1tb) caps.push({value: '1 TB', price: priceCaps.price_cap1tb});
    if (priceCaps.price_cap2tb) caps.push({value: '2 TB', price: priceCaps.price_cap2tb});
    // Se não tiver caps definidos mas o spec indicar capacidades, usa specs do próprio produto
    if (caps.length === 0 && p.priceCaps === undefined) {
      // Fallback: tenta extrair do spec manualmente
      var specCapacities = p.spec.match(/(\d+(\.\d)?\s*GB)/gi);
      if (specCapacities) {
        specCapacities.forEach(function (capStr) {
          var capValue = capStr.replace('GB', '').replace(' ', '').trim();
          caps.push({value: capValue + ' GB', price: 'Preço a confirmar'});
        });
      }
    }
    caps.forEach(function (cap) {
      var priceDisplay = cap.price === 'Preço a confirmar' ? 'Preço consultar' : cap.price;
      priceCapsHtml += '<button class="price-cap-btn ' + (cap.value === '256 GB' ? 'selected' : '') + '" data-cap="' + cap.value + '">' + cap.value + ' — ' + priceDisplay + '</button>';
    });
    priceCapsHtml += '</div></div>';
  }
  pdPrice.innerHTML = priceCapsHtml || p.price;

  pdArt.innerHTML = deviceArt(p.cat, p.image, p.art);
  pdFeatures.innerHTML = productFeatures(p).map(function (feature) {
    return '<li><span class="pd-check">' + pdCheckSvg + '</span><span>' + feature + '</span></li>';
  }).join('');
  pdDesc.textContent = productDescription(p);
  pdWhatsapp.href = whatsappLink(p, 'buy');
  pdAsk.href = whatsappLink(p, 'ask');
  if (pdInstagram) {
    pdInstagram.href = TEAM_INSTAGRAM_URL;
    pdInstagram.hidden = p.cat !== 'team';
  }

  pdLastFocus = document.activeElement;
  pdOverlay.hidden = false;
  document.body.classList.add('pd-open');
  pdPanel.scrollTop = 0;
  requestAnimationFrame(function () { pdClose.focus(); });

  // Ativar botões de capacidade após renderizar
  setupPriceCapButtons();
}

/**
 * Extrai preços por capacidade da especificação do produto
 * @param {string} spec - A string de especificação do produto
 * @returns {object} Objeto com price_cap256, price_cap512, etc.
 */
function extractPriceCapsFromSpec(spec) {
  var result = {};
  if (!spec) return result;
  
  // Padrões comuns de especificação de capacidade
  var matches = spec.match(/(\d+(?:[\s.]\d+)?\s*GB)/gi);
  if (!matches) return result;
  
  var has256 = false, has512 = false, has1tb = false, has2tb = false;
  
  matches.forEach(function (match) {
    var val = match.replace('GB', '').replace(' ', '').trim().toUpperCase();
    if (val.includes('256') || val.includes('256GB')) has256 = true;
    if (val.includes('512') || val.includes('512GB')) has512 = true;
    if (val.includes('1TB') || val.includes('1 TB')) has1tb = true;
    if (val.includes('2TB') || val.includes('2 TB')) has2tb = true;
  });
  
  if (has256) result.price_cap256 = '2 255 000 Kz';
  if (has512) result.price_cap512 = '2 490 000 Kz';
  if (has1tb) result.price_cap1tb = '3 180 000 Kz';
  if (has2tb) result.price_cap2tb = '3 500 000 Kz';
  
  // Se nada foi detectado, retorna objeto vazio para usar preço base
  return Object.keys(result).length > 0 ? result : undefined;
}

function setupPriceCapButtons() {
  // Seleciona todos os botões de capacidade dentro do modal
  var priceCapBtns = document.querySelectorAll('.price-cap-btn');
  if (!priceCapBtns.length) return;

  priceCapBtns.forEach(function (btn) {
    // Remover listeners antigos primeiro para evitar duplicata
    btn.onclick = null;
    
    btn.addEventListener('click', function () {
      // Remover seleção anterior de todos os botões
      priceCapBtns.forEach(function (b) { b.classList.remove('selected'); });
      
      // Selecionar o botão clicado
      btn.classList.add('selected');
      
      var selectedCap = btn.dataset.cap;
      var selectedPriceObj = null;

      // Usar priceCaps da variável local aberta no escopo de openProductModal
      // priceCaps já foi definido no início da função: var priceCaps = p.priceCaps || extractPriceCapsFromSpec(p.spec);
      if (typeof priceCaps !== 'undefined' && priceCaps) {
        if (selectedCap === '256 GB') selectedPriceObj = priceCaps.price_cap256;
        if (selectedCap === '512 GB') selectedPriceObj = priceCaps.price_cap512;
        if (selectedCap === '1 TB') selectedPriceObj = priceCaps.price_cap1tb;
        if (selectedCap === '2 TB') selectedPriceObj = priceCaps.price_cap2tb;
      }

      // Atualizar o preço exibido (sem tags strong para visual mais limpo)
      if (selectedPriceObj) {
        pdPrice.innerHTML = selectedPriceObj;
      } else {
        // Fallback para o preço original
        pdPrice.innerHTML = p.price;
      }
    });
  });
}

function closeProductModal() {
  if (!pdOverlay || pdOverlay.hidden) return;
  pdOverlay.hidden = true;
  document.body.classList.remove('pd-open');
  if (pdLastFocus && typeof pdLastFocus.focus === 'function') pdLastFocus.focus();
  pdLastFocus = null;
}

if (pdOverlay && pdPanel && pdClose) {
  pdClose.addEventListener('click', closeProductModal);

  function registerProductInterest() {
    if (!pdCurrent || pdInterestLogged) return;
    pdInterestLogged = true;

    function saveLocal() {
      if (!window.GCStore) return;
      GCStore.addOrder({
        type: 'produto',
        title: pdCurrent.name + ' · ' + pdCurrent.price,
        fields: {
          Produto: pdCurrent.name,
          Categoria: CAT_LABEL[pdCurrent.cat] || pdCurrent.cat,
          Especificação: pdCurrent.spec || '—',
          Preço: pdCurrent.price || '—'
        },
        message: 'O cliente abriu o contacto por WhatsApp a partir da ficha do produto.'
      });
    }

    function isUuid(value) {
      return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value));
    }

    if (window.GCDB) {
      var notas = [
        'Interesse via WhatsApp a partir da ficha do produto.',
        'Produto: ' + pdCurrent.name,
        'Categoria: ' + (CAT_LABEL[pdCurrent.cat] || pdCurrent.cat),
        'Especificação: ' + (pdCurrent.spec || '—'),
        'Preço: ' + (pdCurrent.price || '—')
      ].join('\n');

      GCDB.createOrder({
        nome: 'Contacto WhatsApp',
        telefone: 'A confirmar',
        notas: notas,
        itens: [{
          product_id: isUuid(pdCurrent.id) ? pdCurrent.id : null,
          quantidade: 1,
          preco_unitario_kz: pdCurrent.priceValue || 0
        }]
      }).then(function (saved) {
        if (!saved) saveLocal();
      }).catch(function () {
        saveLocal();
      });
    } else {
      saveLocal();
    }
  }

  if (pdWhatsapp) pdWhatsapp.addEventListener('click', registerProductInterest);
  if (pdAsk) pdAsk.addEventListener('click', registerProductInterest);

  pdOverlay.addEventListener('click', function (e) {
    if (e.target === pdOverlay) closeProductModal();
  });

  document.addEventListener('keydown', function (e) {
    if (pdOverlay.hidden) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeProductModal();
      return;
    }

    if (e.key !== 'Tab') return;
    var focusables = pdOverlay.querySelectorAll('button, a[href]');
    if (!focusables.length) return;
    var first = focusables[0];
    var last = focusables[focusables.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
}

/* ══════════════════════════════════════════════════════
   CARROSSÉIS "MOTION CARDS" POR CATEGORIA
   (ref. Rise — cartão central em gradiente, laterais
   a espreitar, pill de paginação)
   ══════════════════════════════════════════════════════ */
var CATEGORY_META = [
  { key: 'iphones', label: 'iPhones', blurb: 'Do XR ao 18 Pro Max' },
  { key: 'macbooks', label: 'MacBooks', blurb: 'Air e Pro com chips M' },
  { key: 'airpods', label: 'AirPods', blurb: 'Som e liberdade sem fios' },
  { key: 'acessorios', label: 'Acessórios', blurb: 'Completa o ecossistema' },
  { key: 'team', label: 'Representa o Teu Team', blurb: 'Camisolas, personalizações e kits' }
];

var cfBlocks = [];

function initExploreCarousels() {
  var mount = document.getElementById('carouselMount');
  if (!mount || typeof PRODUCTS === 'undefined') return;
  var onlyCat = mount.getAttribute('data-carousel-cat');

  /* Permite reconstruir as vitrinas depois de carregar dados remotos. */
  mount.innerHTML = '';
  if (typeof cfBlocks !== 'undefined') cfBlocks.length = 0;

  var spark = '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M12 2l1.7 6.1L20 10l-6.3 1.9L12 18l-1.7-6.1L4 10l6.3-1.9z"/></svg>';

  CATEGORY_META.forEach(function (meta) {
    if (onlyCat && meta.key !== onlyCat) return;
    var items = PRODUCTS.filter(function (p) { return p.cat === meta.key; });
    if (!items.length) return;

    var block = document.createElement('div');
    block.className = 'cf-block';
    block.dataset.cat = meta.key;
    block.setAttribute('role', 'group');
    block.setAttribute('aria-roledescription', 'carrossel');
    block.setAttribute('aria-label', 'Vitrina de ' + meta.label);

    var cardsHtml = items.map(function (p, i) {
      var badge = p.condition === 'novo'
        ? '<span class="badge badge-novo">Novo</span>'
        : '<span class="badge badge-usado">Usado</span>';
      return (
        '<article class="cf-card" data-index="' + i + '" aria-label="' + p.name + ' — ' + p.price + '">'
          + '<span class="cf-visual">' + badge + deviceArt(meta.key, p.image, p.art)
            + '<span class="cf-visual-name">' + p.name + '</span>'
          + '</span>'
          + '<span class="cf-info">'
            + '<span class="cf-info-top">' + spark + ' Grupo CC · ' + meta.label + '</span>'
            + '<span class="cf-info-main">'
              + '<span class="cf-cat">' + CAT_LABEL[meta.key] + '</span>'
              + '<span class="cf-name">' + p.name + '</span>'
              + '<span class="cf-spec">' + p.spec + '</span>'
            + '</span>'
            + '<span class="cf-info-foot">'
              + '<span class="cf-price">' + p.price + '</span>'
              + '<span class="cf-hint">Ver detalhes <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>'
            + '</span>'
          + '</span>'
        + '</article>'
      );
    }).join('');

    var dotsHtml = items.map(function (_, i) {
      return '<button class="cf-dot" type="button" data-index="' + i + '" aria-label="Ir para o item ' + (i + 1) + '"></button>';
    }).join('');

    block.innerHTML =
      '<div class="cf-cat-head">' + meta.label + ' <span>· ' + meta.blurb + '</span></div>'
      + '<div class="cf-stage" tabindex="0" aria-label="Carrossel de ' + meta.label + '. Use as setas do teclado e Enter para ver detalhes.">' + cardsHtml + '</div>'
      + '<div class="cf-pagination"><div class="cf-pill">' + dotsHtml + '</div></div>';

    mount.appendChild(block);

    var state = { active: 0, items: items };
    var cards = Array.prototype.slice.call(block.querySelectorAll('.cf-card'));
    var dots = Array.prototype.slice.call(block.querySelectorAll('.cf-dot'));
    var stage = block.querySelector('.cf-stage');

    function layout() {
      var stageW = stage.clientWidth || 760;
      var cardW = cards[0] ? cards[0].offsetWidth : 300;
      /* Sem limite fixo: os cartões laterais acompanham a largura toda da
         vitrina. O mínimo evita que se sobreponham ao cartão central. */
      var inset = Math.max(12, Math.min(28, stageW * 0.025));
      var gapEdge = stageW / 2 - cardW / 2 - inset;
      var gapMin = cardW * 0.96 + 8;
      var gap = Math.max(gapMin, gapEdge);
      cards.forEach(function (card, i) {
        var off = i - state.active;
        var abs = Math.abs(off);
        card.dataset.active = off === 0 ? 'true' : 'false';
        card.dataset.side = off < 0 ? 'left' : off > 0 ? 'right' : 'center';
        if (abs > 1) {
          card.style.opacity = '0';
          card.style.visibility = 'hidden';
          card.style.pointerEvents = 'none';
          card.style.transform = 'translateX(' + (off > 0 ? 1 : -1) * gap * 1.5 + 'px) scale(.86)';
          card.style.zIndex = '0';
          return;
        }
        card.style.visibility = 'visible';
        card.style.pointerEvents = 'auto';
        card.style.opacity = '1';
        if (abs === 0) {
          card.style.transform = 'translateX(0) scale(1)';
          card.style.zIndex = '20';
        } else {
          card.style.transform = 'translateX(' + (off > 0 ? 1 : -1) * gap + 'px) scale(.92)';
          card.style.zIndex = '10';
        }
      });

      dots.forEach(function (d, i) { d.classList.toggle('active', i === state.active); });
    }

    function go(dir) {
      state.active = (state.active + dir + items.length) % items.length;
      layout();
    }

    block.addEventListener('click', function (e) {
      var dot = e.target.closest('.cf-dot');
      if (dot) { state.active = parseInt(dot.dataset.index, 10); layout(); return; }

      var card = e.target.closest('.cf-card');
      if (!card) return;
      var idx = parseInt(card.dataset.index, 10);
      if (idx !== state.active) {
        state.active = idx;
        layout();
        return;
      }
      openProductModal(items[idx]);
    });

    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openProductModal(items[state.active]); }
    });

    var touchX = null;
    stage.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 36) go(dx < 0 ? 1 : -1);
      touchX = null;
    }, { passive: true });

    cfBlocks.push({ layout: layout });
    layout();
  });

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { cfBlocks.forEach(function (b) { b.layout(); }); }, 120);
  });

  /* Aplicar a categoria vinda do URL depois de os carrosséis existirem. */
  applyCatalogView();
}

/* ══════════════════════════════════════════════════════
   CARROSSEL DE NOVIDADES
   (um slide de cada vez, transição suave, autoplay
   pausável, setas, dots, teclado e gesto)
   ══════════════════════════════════════════════════════ */
function noveltyArt(item) {
  if (item.image) {
    return '<img src="' + item.image + '" alt="" width="735" height="860" loading="lazy" />';
  }
  return deviceArt(item.cat, null, item.art);
}

function initNoveltiesCarousel() {
  var root = document.getElementById('novidades');
  var track = document.getElementById('noveltiesTrack');
  var viewport = document.getElementById('noveltiesViewport');
  var dotsWrap = document.getElementById('noveltiesDots');
  var countEl = document.getElementById('noveltiesCount');

  if (!root || !track || !dotsWrap || !NOVELTIES.length) return;

  var total = NOVELTIES.length;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var state = { index: 0 };
  var timer = null;
  var touchX = null;
  var slides = [];
  var dots = [];

  /* Separado para permitir reconstruir os slides após carregar a BD. */
  function buildSlides() {
    total = NOVELTIES.length;
    track.innerHTML = NOVELTIES.map(function (item, i) {
      var isNew = item.condition === 'novo';
      return '<article class="fc-slide" data-index="' + i + '" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' de ' + total + '" aria-hidden="' + (i === 0 ? 'false' : 'true') + '">'
        + '<div class="fc-copy">'
          + '<span class="badge ' + (isNew ? 'badge-novo' : 'badge-usado') + '">' + (isNew ? 'Novo' : 'Usado') + '</span>'
          + '<h3 class="fc-title">' + item.name + '</h3>'
          + '<span class="fc-spec">' + item.spec + '</span>'
          + '<p>' + item.desc + '</p>'
          + '<div class="fc-foot">'
            + '<span class="device-price big">' + item.price + '</span>'
            + '<a class="btn btn-solid fc-cta" href="index.html#contactos"' + (i === 0 ? '' : ' tabindex="-1"') + '>Quero este</a>'
          + '</div>'
        + '</div>'
        + '<div class="fc-visual" aria-hidden="true"><span class="fc-art">' + noveltyArt(item) + '</span></div>'
      + '</article>';
    }).join('');

    dotsWrap.innerHTML = NOVELTIES.map(function (item, i) {
      return '<button class="fc-dot' + (i === 0 ? ' active' : '') + '" type="button" data-index="' + i + '" aria-label="Ver ' + item.name + '"' + (i === 0 ? ' aria-current="true"' : '') + '></button>';
    }).join('');

    slides = Array.prototype.slice.call(track.querySelectorAll('.fc-slide'));
    dots = Array.prototype.slice.call(dotsWrap.querySelectorAll('.fc-dot'));
    state.index = 0;
  }
  buildSlides();

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function canAutoplay() {
    return !reduceMotion && !document.hidden && !root.hidden;
  }

  function clearTimer() {
    if (timer) { clearTimeout(timer); timer = null; }
  }

  function schedule() {
    clearTimer();
    if (!canAutoplay()) return;
    timer = setTimeout(function () {
      timer = null;
      goTo(state.index + 1);
    }, 3500);
  }

  function render() {
    track.style.transform = 'translateX(' + (-state.index * 100) + '%)';

    slides.forEach(function (slide, i) {
      var active = i === state.index;
      slide.classList.toggle('is-active', active);
      slide.setAttribute('aria-hidden', active ? 'false' : 'true');
      var cta = slide.querySelector('.fc-cta');
      if (cta) cta.tabIndex = active ? 0 : -1;
    });

    dots.forEach(function (dot, i) {
      var active = i === state.index;
      dot.classList.toggle('active', active);
      if (active) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });

    if (countEl) countEl.textContent = pad(state.index + 1) + ' / ' + pad(total);
  }

  function goTo(index) {
    state.index = (index % total + total) % total;
    render();
    schedule();
  }

  dotsWrap.addEventListener('click', function (e) {
    var dot = e.target.closest('.fc-dot');
    if (!dot) return;
    goTo(parseInt(dot.dataset.index, 10));
  });

  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(state.index - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); goTo(state.index + 1); }
    else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
    else if (e.key === 'End') { e.preventDefault(); goTo(total - 1); }
  });

  if (viewport) {
    viewport.addEventListener('touchstart', function (e) { touchX = e.touches[0].clientX; }, { passive: true });
    viewport.addEventListener('touchcancel', function () { touchX = null; }, { passive: true });
    viewport.addEventListener('touchend', function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 40) goTo(state.index + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  document.addEventListener('visibilitychange', schedule);

  noveltiesApi = {
    refresh: schedule,
    rebuild: function () {
      buildSlides();
      render();
      schedule();
    }
  };

  render();
  schedule();
}

initNoveltiesCarousel();
initExploreCarousels();

/* ─── DADOS REMOTOS (Supabase), com fallback para os arrays locais ───
   O site renderiza primeiro com os arrays de js/main.js. Quando a
   base responde, substitui em memória e volta a desenhar. Se o
   config.js estiver com placeholders ou a rede falhar, mantém-se
   exatamente o comportamento anterior. */
if (window.GCDB) {
  GCDB.getCategories().then(function (list) {
    (list || []).forEach(function (cat) {
      if (cat.etiqueta) CAT_LABEL[cat.key] = cat.etiqueta;
      if (cat.plural) CAT_PLURAL[cat.key] = cat.plural;
    });
    if (list && list.length && gcRenderGrid) gcRenderGrid();
  }).catch(function () {});

  GCDB.getProducts().then(function (list) {
    if (!list || !list.length) return;
    PRODUCTS = list;
    if (gcRenderGrid) gcRenderGrid();
    initExploreCarousels();
    applyCatalogView();
  }).catch(function () {});

  GCDB.getNovelties().then(function (list) {
    if (!list || !list.length) return;
    NOVELTIES = list;
    if (noveltiesApi && noveltiesApi.rebuild) noveltiesApi.rebuild();
    else initNoveltiesCarousel();
  }).catch(function () {});

  GCDB.getSiteSettings().then(function (settings) {
    if (!settings || !Object.keys(settings).length) return;
    if (settings.whatsapp) GC_CONTACTS.whatsapp = settings.whatsapp;
    if (settings.telefone) GC_CONTACTS.phone = settings.telefone;
    if (settings.morada) GC_CONTACTS.address = settings.morada;
    if (window.GCStore) GCStore.saveContacts(GC_CONTACTS);
    WHATSAPP_NUMBER = (window.GCStore ? GCStore.waNumber(GC_CONTACTS.whatsapp) : '') || WHATSAPP_NUMBER;
    applySiteContacts();

    /* Visibilidade vem do Supabase; o localStorage fica como cache
       local para o site continuar a funcionar sem rede. */
    var remoteVisibility = {};
    VISIBILITY_KEYS.forEach(function (key) {
      var value = settings['vis_' + key];
      if (value === true || value === 'true' || value === false || value === 'false') {
        remoteVisibility[key] = value === true || value === 'true';
      }
    });
    if (Object.keys(remoteVisibility).length && window.GCStore) {
      var merged = GCStore.getVisibility();
      Object.keys(remoteVisibility).forEach(function (key) { merged[key] = remoteVisibility[key]; });
      GCStore.saveVisibility(merged);
      applySiteVisibility(merged);
    }
  }).catch(function () {});
}

/* ══════════════════════════════════════════════════════
   DADOS DO SITE — contactos, visibilidade e acesso oculto
   ══════════════════════════════════════════════════════ */
function applySiteContacts() {
  var contacts = window.GCStore ? GCStore.getContacts() : GC_CONTACTS;
  var wa = window.GCStore ? GCStore.waNumber(contacts.whatsapp) : WHATSAPP_NUMBER;
  var waFormatted = window.GCStore ? GCStore.formatPhone(contacts.whatsapp) : contacts.whatsapp;
  var phoneFormatted = window.GCStore ? GCStore.formatPhone(contacts.phone) : contacts.phone;
  var phoneDigits = window.GCStore ? GCStore.normalizePhone(contacts.phone) : contacts.phone;

  var addressEl = document.getElementById('contactAddress');
  if (addressEl) addressEl.textContent = contacts.address;

  var waEl = document.getElementById('contactWhatsapp');
  if (waEl) {
    waEl.textContent = waFormatted;
    waEl.href = 'https://wa.me/' + wa;
  }

  var phoneEl = document.getElementById('contactPhone');
  if (phoneEl) {
    phoneEl.textContent = phoneFormatted;
    phoneEl.href = 'tel:+' + phoneDigits;
  }

  var goldWaEl = document.getElementById('goldWhatsapp');
  if (goldWaEl) {
    goldWaEl.textContent = waFormatted;
    goldWaEl.href = 'https://wa.me/' + wa;
  }

  var goldPhoneEl = document.getElementById('goldPhone');
  if (goldPhoneEl) {
    goldPhoneEl.textContent = phoneFormatted;
    goldPhoneEl.href = 'tel:+' + phoneDigits;
  }
}

var VISIBILITY_KEYS = ['catalogo', 'ouro', 'team', 'contactos'];
var gcVisHiddenLinks = [];
var gcVisContactsHidden = false;
var gcVisMainHtml = null;
var gcVisPageBlocked = false;

function applySiteVisibility(remoteVisibility) {
  if (!window.GCStore) return;

  /* A resposta remota pode chegar depois da primeira renderização
     local: repõe o estado anterior antes de voltar a aplicar. */
  gcVisHiddenLinks.forEach(function (element) { element.hidden = false; });
  gcVisHiddenLinks = [];

  var contactsSection = document.getElementById('contactos');
  if (contactsSection && gcVisContactsHidden) contactsSection.hidden = false;
  gcVisContactsHidden = false;

  var main = document.querySelector('main');
  if (main && gcVisPageBlocked && gcVisMainHtml !== null) main.innerHTML = gcVisMainHtml;
  gcVisPageBlocked = false;

  var visibility = GCStore.getVisibility();
  if (remoteVisibility) {
    VISIBILITY_KEYS.forEach(function (key) {
      if (remoteVisibility[key] !== undefined) visibility[key] = !!remoteVisibility[key];
    });
  }

  var page = document.body.getAttribute('data-page') || '';

  Array.prototype.forEach.call(document.querySelectorAll('a[href]'), function (link) {
    var href = link.getAttribute('href') || '';
    var disable = href.indexOf('#contactos') !== -1 && !visibility.contactos;

    ['catalogo', 'ouro', 'team'].forEach(function (key) {
      if (!visibility[key] && new RegExp('(^|/)' + key + '\\.html').test(href)) disable = true;
    });

    if (!disable) return;
    var item = link.closest('li');
    var target = item || link;
    target.hidden = true;
    gcVisHiddenLinks.push(target);
  });

  if (contactsSection) {
    contactsSection.hidden = !visibility.contactos;
    gcVisContactsHidden = !visibility.contactos;
  }

  if (!page || page === 'home' || page === 'admin') return;
  if (visibility[page] !== false) return;

  var labels = { catalogo: 'Catálogo', ouro: 'Compra de Ouro', team: 'Team' };
  if (!main) return;
  gcVisMainHtml = main.innerHTML;
  gcVisPageBlocked = true;

  main.innerHTML = '<section class="section"><div class="container"><div class="page-blocked">' +
    '<span class="kicker">Página indisponível</span>' +
    '<h1 class="display-sm">' + (labels[page] || 'Conteúdo') + ' temporariamente oculto</h1>' +
    '<p class="muted">Esta secção foi ocultada na administração do site. Volta à página inicial para continuares a navegar.</p>' +
    '<a class="btn btn-solid" href="index.html">Voltar ao início</a>' +
  '</div></div></section>';
}

/* Três cliques no logótipo do cabeçalho abrem o painel de administração. */
function initHiddenAdminAccess() {
  var brand = document.querySelector('.nav .brand');
  if (!brand) return;

  var clicks = 0;
  var resetTimer = null;
  var navTimer = null;

  brand.addEventListener('click', function (e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    e.preventDefault();
    clearTimeout(navTimer);
    clearTimeout(resetTimer);

    clicks += 1;
    resetTimer = setTimeout(function () { clicks = 0; }, 1000);

    if (clicks >= 3) {
      clearTimeout(navTimer);
      clearTimeout(resetTimer);
      clicks = 0;
      window.location.href = 'admin.html';
      return;
    }

    var href = brand.getAttribute('href') || 'index.html';
    navTimer = setTimeout(function () { window.location.href = href; }, 700);
  });

  document.addEventListener('keydown', function (e) {
    if (e.altKey && e.shiftKey && String(e.key).toLowerCase() === 'a') {
      e.preventDefault();
      window.location.href = 'admin.html';
    }
  });
}

applySiteContacts();
applySiteVisibility();
initHiddenAdminAccess();

