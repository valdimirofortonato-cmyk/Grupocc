'use strict';

/* ══════════════════════════════════════════════════════════
   GRUPO CC — Compra de Ouro
   Formulário de cotação: envia os dados da peça por WhatsApp.
   ══════════════════════════════════════════════════════════ */

(function () {
  var form = document.getElementById('goldForm');
  if (!form) return;

  var WHATSAPP_NUMBER = '244938109774';
  if (window.GCStore) {
    WHATSAPP_NUMBER = GCStore.waNumber(GCStore.getContacts().whatsapp) || WHATSAPP_NUMBER;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    var data = new FormData(form);
    var peso = String(data.get('peso') || '').replace('.', ',');
    var tipo = String(data.get('tipo') || '');
    var quilates = String(data.get('quilates') || '');
    var contacto = String(data.get('contacto') || '');

    function saveLocal() {
      if (!window.GCStore) return;
      GCStore.addOrder({
        type: 'ouro',
        title: 'Cotação de ouro · ' + tipo,
        fields: {
          'Tipo de peça': tipo,
          Quilates: quilates,
          Peso: peso + ' g',
          Contacto: contacto
        },
        message: 'Pedido de cotação enviado pelo formulário de ouro.'
      });
    }

    function openWhatsApp(win) {
      var message = [
        'Olá Grupo CC! Quero pedir uma cotação de ouro.',
        '',
        'Tipo de peça: ' + tipo,
        'Quilates: ' + quilates,
        'Peso: ' + peso + ' g',
        'Contacto: ' + contacto
      ].join('\n');

      var url = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);

      if (win && !win.closed) {
        win.location.href = url;
      } else {
        var link = document.createElement('a');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        link.remove();
      }

      if (typeof showToast === 'function') {
        showToast('A abrir o WhatsApp com os dados da tua peça…');
      }
    }

    if (window.GCDB && GCDB.isConfigured()) {
      /* A janela é aberta no gesto do clique para não ser bloqueada;
         o destino WhatsApp só é definido depois de gravar na BD. */
      var win = window.open('', '_blank');
      GCDB.createGoldQuote({
        tipo: tipo,
        quilates: quilates,
        peso: String(data.get('peso') || '').replace(',', '.'),
        contacto: contacto
      }).then(function (saved) {
        if (!saved) saveLocal();
        openWhatsApp(win);
      }).catch(function () {
        saveLocal();
        openWhatsApp(win);
      });
    } else {
      saveLocal();
      openWhatsApp(null);
    }
  });
})();
