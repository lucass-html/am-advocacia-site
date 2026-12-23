/* AM Advocacia Especializada na Saúde · site.js
   - WhatsApp com mensagem pronta (o formulário não guarda nada no site)
   - Aviso de cookies: Aceitar / Recusar / Preferências
   - Medição (GA4 e Clarity) só carrega DEPOIS do aceite, só se o ID estiver preenchido e só no endereço oficial */

var CONFIG = {
  ga4: 'G-MZG1TLJNZK',    // Google Analytics 4
  clarity: 'zwiy59uu65',  // Microsoft Clarity
  whatsapp: '5583996746778',
  consentKey: 'am-consent-v1',
  consentDays: 365
};

(function () {
  'use strict';

  /* ---------- Consentimento ---------- */
  function readConsent() {
    try {
      var raw = localStorage.getItem(CONFIG.consentKey);
      if (!raw) return null;
      var c = JSON.parse(raw);
      if (!c || !c.ts || (Date.now() - c.ts) > CONFIG.consentDays * 864e5) return null;
      return c;
    } catch (e) { return null; }
  }
  function saveConsent(analytics, clarity) {
    var c = { analytics: !!analytics, clarity: !!clarity, ts: Date.now() };
    try { localStorage.setItem(CONFIG.consentKey, JSON.stringify(c)); } catch (e) {}
    return c;
  }

  /* ---------- Medição ---------- */
  /* enderecoOficial: em qualquer outro endereço (localhost, cópia de teste) nada é medido, nem com aceite. Para testar
     a medição fora do ar, abrir o Chrome com --host-resolver-rules="MAP www.amescritorio.com.br 127.0.0.1" */
  var enderecoOficial = ['www.amescritorio.com.br', 'amescritorio.com.br'].indexOf(window.location.hostname) > -1;
  var loaded = { ga4: false, clarity: false };
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  function loadScript(src) {
    var s = document.createElement('script');
    s.async = true; s.src = src;
    document.head.appendChild(s);
  }
  function startGA4() {
    if (!enderecoOficial || loaded.ga4 || !CONFIG.ga4) return;
    loaded.ga4 = true;
    window.gtag = gtag;
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('js', new Date());
    gtag('config', CONFIG.ga4, { anonymize_ip: true });
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CONFIG.ga4));
  }
  function startClarity() {
    if (!enderecoOficial || loaded.clarity || !CONFIG.clarity) return;
    loaded.clarity = true;
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    loadScript('https://www.clarity.ms/tag/' + encodeURIComponent(CONFIG.clarity));
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
  }
  /* quem retira o aceite: a medição para, os cookies dela são apagados e a página recarrega sem nada rodando */
  function apagaCookies(re) {
    var h = window.location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (x) {
      var n = x.split('=')[0].trim();
      if (!re.test(n)) return;
      ['', '; domain=' + h, '; domain=www.' + h].forEach(function (d) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }
  function apply(c) {
    if (!c) return;
    var paraGA4 = loaded.ga4 && !c.analytics, paraClarity = loaded.clarity && !c.clarity;
    if (paraGA4) window['ga-disable-' + CONFIG.ga4] = true;
    if (paraClarity) window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
    if (!c.analytics) apagaCookies(/^_ga(_|$)/);
    if (!c.clarity) apagaCookies(/^_cl(ck|sk)$/);
    if (paraGA4 || paraClarity) { window.location.reload(); return; }
    if (c.analytics) startGA4();
    if (c.clarity) startClarity();
  }
  function track(name, params) {
    if (loaded.ga4 && window.gtag) window.gtag('event', name, params || {});
    if (loaded.clarity && window.clarity) window.clarity('event', name);
  }

  /* ---------- Aviso de cookies ---------- */
  var banner = document.getElementById('cookie');
  var prefs = document.getElementById('cookie-prefs');
  var ckA = document.getElementById('ck-analytics');
  var ckC = document.getElementById('ck-clarity');
  var prefBtn = banner ? banner.querySelector('[data-c="preferencias"]') : null;
  var botoesTopo = document.querySelectorAll('.hero h1, .hero .lead, .hero .btn, .hero--404 .meta, .abertura h1, .abertura .lead, .urgent .btn');
  var quemAbriu = null;                 // botão do rodapé que abriu o aviso, para devolver o foco a ele
  var aoMudarAviso = function () {};    // o botão flutuante confere a posição dele quando o aviso muda

  /* O aviso nunca cobre um botão da abertura: enquanto cobriria, ele espera fora da tela e volta assim que a
     pessoa rola a página. Não espera quando foi pedido pelo rodapé nem quando o foco está nele. Nada é medido
     antes da resposta, com o aviso à vista ou não. */
  function ajustaAviso() {
    if (!banner) return;
    var aberto = !banner.hidden, espera = false;
    if (aberto && !quemAbriu && !banner.contains(document.activeElement)) {
      var c = banner.getBoundingClientRect();
      botoesTopo.forEach(function (b) {
        var r = b.getBoundingClientRect();
        if (r.width && r.left < c.right + 8 && r.right > c.left - 8 && r.top < c.bottom + 8 && r.bottom > c.top - 8) espera = true;
      });
    }
    banner.classList.toggle('espera', espera);
    document.documentElement.style.scrollPaddingBottom = (aberto && !espera) ? (banner.offsetHeight + 24) + 'px' : '';
    document.body.classList.toggle('ck-open', aberto && !espera);
    document.body.style.setProperty('--ck-h', (aberto ? banner.offsetHeight : 0) + 'px');
    aoMudarAviso();
  }

  function openBanner(showPrefs) {
    if (!banner) return;
    var c = readConsent();
    if (ckA) ckA.checked = !!(c && c.analytics);
    if (ckC) ckC.checked = !!(c && c.clarity);
    banner.hidden = false;
    if (showPrefs) togglePrefs(true);
    ajustaAviso();
    if (quemAbriu) banner.focus({ preventScroll: true });
  }
  function closeBanner() {
    if (!banner) return;
    var volta = quemAbriu || document.getElementById('conteudo');
    quemAbriu = null;
    banner.hidden = true;
    togglePrefs(false);
    ajustaAviso();
    if (volta) volta.focus({ preventScroll: true });
  }
  function togglePrefs(show) {
    if (!prefs || !prefBtn) return;
    prefs.hidden = !show;
    prefBtn.setAttribute('aria-expanded', show ? 'true' : 'false');
    prefBtn.textContent = show ? 'Salvar escolhas' : 'Preferências';
  }

  if (banner) {
    banner.addEventListener('click', function (e) {
      var b = e.target.closest('[data-c]');
      if (!b) return;
      var act = b.getAttribute('data-c');
      if (act === 'aceitar') { apply(saveConsent(true, true)); closeBanner(); }
      else if (act === 'recusar') { apply(saveConsent(false, false)); closeBanner(); }
      else if (act === 'preferencias') {
        if (prefs.hidden) { togglePrefs(true); if (ckA) ckA.focus(); ajustaAviso(); }
        else { apply(saveConsent(ckA && ckA.checked, ckC && ckC.checked)); closeBanner(); }
      }
    });
  }
  document.querySelectorAll('[data-cookies]').forEach(function (b) {
    b.addEventListener('click', function () { quemAbriu = b; openBanner(true); });
  });

  var current = readConsent();
  if (current) apply(current); else openBanner(false);
  if (banner) {
    var avisoPedido = false;
    var pedeAviso = function () {
      if (avisoPedido || banner.hidden) return;
      avisoPedido = true;
      window.requestAnimationFrame(function () { avisoPedido = false; ajustaAviso(); });
    };
    window.addEventListener('scroll', pedeAviso, { passive: true });
    ['resize', 'load'].forEach(function (ev) { window.addEventListener(ev, pedeAviso); });
    document.addEventListener('animationend', pedeAviso);
    banner.addEventListener('focusout', pedeAviso);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(pedeAviso);
  }

  /* ---------- Cliques de contato (medidos só se houver aceite) ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) return;
    if (a.hasAttribute('data-wa')) track('clique_whatsapp', { local: a.getAttribute('data-wa') });
    else if (a.hasAttribute('data-tel')) track('clique_telefone');
    else if (a.hasAttribute('data-mail')) track('clique_email');
  });

  /* ---------- Botão flutuante: nas páginas internas aparece desde o começo; no início, depois da faixa
     de urgência (o topo e a faixa já têm o WhatsApp). Some no formulário e nos blocos com botões
     próprios, para não repetir nem cobrir nada ---------- */
  var flt = document.querySelector('.float');
  if (flt) {
    var faixa = document.querySelector('.urgent');
    var blocos = document.querySelectorAll('#contato, .moldura .botoes');
    var botoes = document.querySelectorAll('main .btn');
    var pedido = false;
    var atualiza = function () {
      pedido = false;
      var alto = window.innerHeight, some = !!(faixa && faixa.getBoundingClientRect().bottom > 0);
      blocos.forEach(function (b) {
        var r = b.getBoundingClientRect();
        if (r.top < alto && r.bottom > 0) some = true;
      });
      if (!some) {
        var x = flt.getBoundingClientRect();
        botoes.forEach(function (b) {
          var r = b.getBoundingClientRect();
          if (r.width && r.left < x.right + 8 && r.right > x.left - 8 && r.top < x.bottom + 8 && r.bottom > x.top - 8) some = true;
        });
      }
      flt.classList.toggle('float-off', some);
    };
    var pede = function () { if (!pedido) { pedido = true; window.requestAnimationFrame(atualiza); } };
    window.addEventListener('scroll', pede, { passive: true });
    window.addEventListener('resize', pede);
    window.addEventListener('load', pede);
    aoMudarAviso = pede;
    atualiza();
  }

  /* ---------- Formulário: monta a mensagem e abre o WhatsApp ---------- */
  var form = document.getElementById('form-caso');
  if (form) {
    var note = document.getElementById('form-note');
    var setErr = function (input, msgId, msg) {
      var el = document.getElementById(msgId);
      if (el) el.textContent = msg || '';
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    };
    var whats = form.elements.whats;
    /* tira o que o preenchimento automático põe antes do DDD: zeros, 00 e +55. O que passar de 11 números não é
       cortado em silêncio: continua à vista e o envio avisa */
    var soNumero = function (v) {
      var d = v.replace(/\D/g, '').replace(/^0+/, '');
      if (d.length > 11 && d.slice(0, 2) === '55') d = d.slice(2).replace(/^0+/, '');
      return d;
    };
    /* número de outro país: começa com + e o código não é 55. Fica como a pessoa digitou */
    var deFora = function (v) { return /^[\s(]*\+(?!\s*55)/.test(v); };
    var whatsCerto = function (el) {
      if (deFora(el.value)) return /^[\s(]*\+(?:[\s().-]*\d){8,15}[\s().-]*$/.test(el.value);
      var n = soNumero(el.value).length;
      return n === 10 || n === 11;
    };
    whats.addEventListener('input', function () {
      if (deFora(whats.value)) return;
      var d = soNumero(whats.value), out = d;
      if (d.length > 2 && d.length < 12) out = '(' + d.slice(0, 2) + ') ' + d.slice(2);
      if (d.length > 7 && d.length < 12) out = '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(d.length - 4);
      whats.value = out;
    });

    var campos = [
      { el: form.elements.nome, id: 'e-nome', msg: 'Escreva o seu nome.', ok: function (el) { return el.value.trim().length > 1; } },
      { el: whats, id: 'e-whats', msg: 'Informe o WhatsApp com DDD.', ok: whatsCerto },
      { el: form.elements.caso, id: 'e-caso', msg: 'Escolha o assunto.', ok: function (el) { return !!el.value; } },
      { el: form.elements.consentimento, id: 'e-consent', msg: 'Para enviar, marque a autorização acima.', ok: function (el) { return el.checked; } }
    ];
    var confere = function (c) {
      var certo = c.ok(c.el);
      setErr(c.el, c.id, certo ? '' : c.msg);
      return certo;
    };
    /* o aviso de erro some assim que a pessoa corrige o campo */
    campos.forEach(function (c) {
      ['input', 'change'].forEach(function (ev) {
        c.el.addEventListener(ev, function () { if (c.el.getAttribute('aria-invalid') === 'true') confere(c); });
      });
    });
    /* sem este script o envio fica desligado e aparece um botão que abre o WhatsApp direto */
    form.querySelector('[type="submit"]').disabled = false;
    var direto = form.querySelector('.direto');
    if (direto) direto.remove();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var erros = campos.filter(function (c) { return !confere(c); });
      if (erros.length) { erros[0].el.focus(); return; }

      var nome = form.elements.nome.value.trim();
      var urg = form.querySelector('input[name="urgente"]:checked');
      var caso = form.elements.caso.value;
      var texto = 'Olá! Meu nome é ' + nome + '. Assunto: ' + caso.charAt(0).toLowerCase() + caso.slice(1) +
        '. É urgente: ' + (urg ? urg.value.toLowerCase() : 'não') + '. Meu WhatsApp: ' + whats.value.trim() + '.';
      var url = 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(texto);
      track('generate_lead', { metodo: 'formulario_whatsapp' });
      var w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch (err) {} } else { window.location.href = url; }
      if (note) note.textContent = 'Pronto: a mensagem abriu no WhatsApp. É só tocar em enviar.';
    });
  }
})();

/* ---------- Topo: fica escuro depois que a página rola ---------- */
(function () {
  'use strict';
  var topo = document.querySelector('.topo--foto');
  if (!topo) return;
  function rola() { topo.classList.toggle('rolou', window.scrollY > 24); }
  window.addEventListener('scroll', rola, { passive: true });
  rola();
})();

/* ---------- Menu no celular: abre e fecha a lista do topo ---------- */
(function () {
  'use strict';
  var topo = document.querySelector('.topo');
  var b = document.querySelector('.menu-btn'), n = document.getElementById('menu-principal');
  if (!topo || !b || !n) return;
  function muda(abre) {
    n.classList.toggle('aberto', abre);
    topo.classList.toggle('menu-aberto', abre);
    b.setAttribute('aria-expanded', String(abre));
  }
  function aberto() { return n.classList.contains('aberto'); }
  b.addEventListener('click', function () { muda(!aberto()); });
  n.addEventListener('click', function (e) { if (e.target.closest('a')) muda(false); });
  document.addEventListener('click', function (e) { if (aberto() && !topo.contains(e.target)) muda(false); });
  topo.addEventListener('focusout', function (e) { if (aberto() && e.relatedTarget && !topo.contains(e.relatedTarget)) muda(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aberto()) { muda(false); b.focus(); } });
})();

/* ---------- Negativas: os botões viram abas e só uma resposta fica à vista. Setas, Home e End andam entre
   elas. Sem JavaScript, as seis respostas aparecem abertas e os botões são links até elas ---------- */
(function () {
  'use strict';
  var bloco = document.querySelector('[data-chips]');
  if (!bloco) return;
  var lista = bloco.querySelector('.chips');
  var abas = Array.prototype.slice.call(bloco.querySelectorAll('.chip'));
  var folhas = abas.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  lista.setAttribute('role', 'tablist');
  abas.forEach(function (a, i) {
    a.id = 'aba-' + folhas[i].id;
    a.setAttribute('role', 'tab');
    a.setAttribute('aria-controls', folhas[i].id);
    folhas[i].setAttribute('role', 'tabpanel');
    folhas[i].setAttribute('aria-labelledby', a.id);
  });
  function mostra(n, foco) {
    abas.forEach(function (a, i) {
      var sim = i === n;
      a.classList.toggle('ativo', sim);
      a.setAttribute('aria-selected', String(sim));
      a.tabIndex = sim ? 0 : -1;
      folhas[i].classList.toggle('ativa', sim);
    });
    if (foco) abas[n].focus();
  }
  function daAncora() {
    var n = folhas.findIndex(function (f) { return '#' + f.id === location.hash; });
    if (n > -1) mostra(n);
    return n;
  }
  bloco.addEventListener('click', function (e) {
    var a = e.target.closest('.chip');
    if (!a) return;
    e.preventDefault();
    bloco.classList.add('mexeu');
    mostra(abas.indexOf(a), true);
  });
  lista.addEventListener('keydown', function (e) {
    var n = abas.indexOf(document.activeElement), u = abas.length - 1, v = -1;
    if (n < 0) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') v = n === u ? 0 : n + 1;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') v = n === 0 ? u : n - 1;
    else if (e.key === 'Home') v = 0;
    else if (e.key === 'End') v = u;
    else if (e.key === ' ') v = n;
    if (v < 0) return;
    e.preventDefault();
    bloco.classList.add('mexeu');
    mostra(v, true);
  });
  window.addEventListener('hashchange', daAncora);
  if (daAncora() < 0) mostra(0);
})();

/* ---------- Dúvidas: "Ver todas" mostra as três que faltam e leva o foco para a primeira delas ---------- */
(function () {
  'use strict';
  var b = document.querySelector('.ver-todas');
  var lista = document.querySelector('.duvidas-lista');
  if (!b || !lista) return;
  b.addEventListener('click', function () {
    b.setAttribute('aria-expanded', 'true');
    lista.classList.add('todas');
    var primeira = lista.querySelector('.extra summary');
    if (primeira) primeira.focus({ preventScroll: true });
  });
})();

/* ---------- Serviços: o link que aponta para um serviço já chega com o cartão aberto. Sem JavaScript, o cartão
   chega marcado e abre com um toque. data-abre: o endereço vale para dois serviços (medicamentos do plano e do SUS) ---------- */
(function () {
  'use strict';
  if (!document.querySelector('.servico')) return;
  function abre() {
    var id = location.hash.slice(1);
    try { id = decodeURIComponent(id); } catch (e) {}
    var li = id && document.getElementById(id);
    if (!li) return;
    [li, document.getElementById(li.getAttribute('data-abre'))].forEach(function (x) {
      var d = x && x.querySelector(':scope > .servico');
      if (d) d.open = true;
    });
  }
  window.addEventListener('hashchange', abre);
  abre();
})();

/* ---------- Rolagem suave só depois de tudo carregado: antes disso a troca da fonte desviava os links com âncora ---------- */
(function () {
  'use strict';
  function liga() { window.requestAnimationFrame(function () { document.documentElement.classList.add('pronto'); }); }
  function espera() { if (document.fonts && document.fonts.ready) document.fonts.ready.then(liga); else liga(); }
  if (document.readyState === 'complete') espera(); else window.addEventListener('load', espera);
})();
