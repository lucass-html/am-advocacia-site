/* AM Advocacia Especializada na Saúde · site.js
   - WhatsApp com mensagem pronta (o formulário não guarda nada no site)
   - Aviso de cookies: Aceitar / Recusar / Preferências
   - Medição (GA4 e Clarity) só carrega DEPOIS do aceite e só se o ID estiver preenchido */

var CONFIG = {
  ga4: 'G-MZG1TLJNZK',   // GA4 (propriedade AM Advocacia, conta PureL), ligado em 21/12
  clarity: 'zwiy59uu65', // Clarity (projeto AM Advocacia), ligado em 21/12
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
  var loaded = { ga4: false, clarity: false };
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  function loadScript(src) {
    var s = document.createElement('script');
    s.async = true; s.src = src;
    document.head.appendChild(s);
  }
  function startGA4() {
    if (loaded.ga4 || !CONFIG.ga4) return;
    loaded.ga4 = true;
    window.gtag = gtag;
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('js', new Date());
    gtag('config', CONFIG.ga4, { anonymize_ip: true });
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CONFIG.ga4));
  }
  function startClarity() {
    if (loaded.clarity || !CONFIG.clarity) return;
    loaded.clarity = true;
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    loadScript('https://www.clarity.ms/tag/' + encodeURIComponent(CONFIG.clarity));
    window.clarity('consent');
  }
  function apply(c) {
    if (!c) return;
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

  function openBanner(showPrefs) {
    if (!banner) return;
    var c = readConsent();
    if (ckA) ckA.checked = !!(c && c.analytics);
    if (ckC) ckC.checked = !!(c && c.clarity);
    banner.hidden = false;
    document.body.classList.add('ck-open');
    if (showPrefs) togglePrefs(true);
  }
  function closeBanner() {
    if (!banner) return;
    banner.hidden = true;
    document.body.classList.remove('ck-open');
    togglePrefs(false);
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
      else if (act === 'recusar') { saveConsent(false, false); closeBanner(); }
      else if (act === 'preferencias') {
        if (prefs.hidden) { togglePrefs(true); if (ckA) ckA.focus(); }
        else { apply(saveConsent(ckA && ckA.checked, ckC && ckC.checked)); closeBanner(); }
      }
    });
  }
  document.querySelectorAll('[data-cookies]').forEach(function (b) {
    b.addEventListener('click', function () { openBanner(true); });
  });

  var current = readConsent();
  if (current) apply(current); else openBanner(false);

  /* ---------- Cliques de contato (medidos só se houver aceite) ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) return;
    if (a.hasAttribute('data-wa')) track('clique_whatsapp', { local: a.getAttribute('data-wa') });
    else if (a.hasAttribute('data-tel')) track('clique_telefone');
    else if (a.hasAttribute('data-mail')) track('clique_email');
  });

  /* ---------- Botão flutuante: no computador, some enquanto o formulário de contato está na tela ---------- */
  var flt = document.querySelector('.float');
  var contato = document.getElementById('contato');
  if (flt && contato && 'IntersectionObserver' in window && window.matchMedia) {
    var largo = window.matchMedia('(min-width: 981px)');
    var visivel = false;
    var atualiza = function () { flt.classList.toggle('float-off', largo.matches && visivel); };
    new IntersectionObserver(function (ents) { visivel = ents[0].isIntersecting; atualiza(); }, { threshold: 0.15 }).observe(contato);
    if (largo.addEventListener) largo.addEventListener('change', atualiza);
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
    whats.addEventListener('input', function () {
      var d = whats.value.replace(/\D/g, '').slice(0, 11);
      var out = d;
      if (d.length > 2) out = '(' + d.slice(0, 2) + ') ' + d.slice(2);
      if (d.length > 7) out = '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(d.length - 4);
      whats.value = out;
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nome = form.elements.nome.value.trim();
      var fone = whats.value.replace(/\D/g, '');
      var ok = true, first = null;
      if (nome.length < 2) { setErr(form.elements.nome, 'e-nome', 'Escreva o seu nome.'); ok = false; first = first || form.elements.nome; }
      else setErr(form.elements.nome, 'e-nome', '');
      if (fone.length < 10 || fone.length > 11) { setErr(whats, 'e-whats', 'Informe o WhatsApp com DDD.'); ok = false; first = first || whats; }
      else setErr(whats, 'e-whats', '');
      var caso = form.elements.caso;
      if (!caso.value) { setErr(caso, 'e-caso', 'Escolha o assunto.'); ok = false; first = first || caso; }
      else setErr(caso, 'e-caso', '');
      var consent = form.elements.consentimento;
      if (!consent.checked) { setErr(consent, 'e-consent', 'Para enviar, marque a autorização acima.'); ok = false; first = first || consent; }
      else setErr(consent, 'e-consent', '');
      if (!ok) { first.focus(); return; }

      var urg = form.querySelector('input[name="urgente"]:checked');
      var texto = 'Olá! Meu nome é ' + nome + '. Assunto: ' + form.elements.caso.value.toLowerCase() +
        '. É urgente: ' + (urg ? urg.value.toLowerCase() : 'não') + '. Meu WhatsApp: ' + whats.value + '.';
      var url = 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(texto);
      track('generate_lead', { metodo: 'formulario_whatsapp' });
      var w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch (err) {} } else { window.location.href = url; }
      if (note) note.textContent = 'Pronto: a mensagem abriu no WhatsApp. É só tocar em enviar.';
    });
  }
})();

/* ---------- Menu no celular (07/12): abre e fecha a lista do topo ---------- */
(function () {
  'use strict';
  var b = document.querySelector('.menu-btn'), n = document.getElementById('menu-principal');
  if (!b || !n) return;
  function fechar() { n.classList.remove('aberto'); b.setAttribute('aria-expanded', 'false'); }
  b.addEventListener('click', function () {
    var abre = !n.classList.contains('aberto');
    n.classList.toggle('aberto', abre); b.setAttribute('aria-expanded', String(abre));
  });
  n.addEventListener('click', function (e) { if (e.target.closest('a')) fechar(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });
})();
