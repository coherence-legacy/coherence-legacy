/* Language picker for Coherence Legacy.
   Offers english, español, português and français. A custom control styled to
   the site drives Google's website translator and hides its banner.
   The original English text of the pages is never rewritten. */
(function () {
  'use strict';

  var LANGS = [
    { code: 'en', label: 'english' },
    { code: 'es', label: 'español' },
    { code: 'pt', label: 'português' },
    { code: 'fr', label: 'français' }
  ];
  var STORAGE_KEY = 'coherence-lang';

  var STYLE = [
    '.lang-bar{display:flex;justify-content:flex-end;align-items:center;gap:10px;',
    'padding:10px 16px 0;background:#2a2a2a}',
    '.lang-bar label{font-family:Cinzel,serif;font-size:11px;letter-spacing:.14em;',
    'text-transform:lowercase;color:#9a9278;margin:0}',
    '.lang-bar select{font-family:Cinzel,serif;font-size:12px;letter-spacing:.12em;',
    'text-transform:lowercase;color:#d6d1ba;background:#3a3a3a;border:1px solid #555;',
    'padding:6px 10px;margin:0;border-radius:0;cursor:pointer;max-width:100%}',
    '.lang-bar select:hover,.lang-bar select:focus{background:#eb9c34;color:#2a1a00;',
    'border-color:#eb9c34;outline:none}',
    '#google_translate_element,.goog-te-gadget,.goog-te-combo{display:none!important;',
    'height:0!important;width:0!important;overflow:hidden!important}',
    '.goog-te-banner-frame,.goog-te-banner-frame.skiptranslate,iframe.skiptranslate,',
    'body>.skiptranslate,.VIpgJd-ZVi9od-ORHb-OEVmcd,.VIpgJd-ZVi9od-aZ2wEe-wOHMyf,',
    '.VIpgJd-ZVi9od-aZ2wEe-wOHMyf-ti6hGc,#goog-gt-tt,.goog-te-balloon-frame,',
    '.goog-tooltip{display:none!important;visibility:hidden!important;',
    'height:0!important}',
    'body{top:0!important}',
    '.goog-text-highlight{background:none!important;box-shadow:none!important}',
    '.goog-logo-link,.goog-te-gadget span{display:none!important}'
  ].join('');

  function currentFromCookie() {
    var match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]*)/);
    if (!match) return '';
    var value = decodeURIComponent(match[1]);
    var parts = value.split('/');
    var code = parts[parts.length - 1];
    return code && code !== 'en' ? code : '';
  }

  function storedLang() {
    try {
      return localStorage.getItem(STORAGE_KEY) || '';
    } catch (e) {
      return '';
    }
  }

  function remember(lang) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (e) {}
  }

  function clearGoogtrans() {
    var past = 'Thu, 01 Jan 1970 00:00:00 GMT';
    var host = location.hostname;
    var parts = host.split('.');
    var candidates = ['', host];
    if (parts.length > 2) {
      candidates.push(parts.slice(1).join('.'));
      candidates.push('.' + parts.slice(1).join('.'));
    }
    var i, j, domain, path;
    var paths = ['/', '/coherence-legacy', '/coherence-legacy/'];
    for (i = 0; i < candidates.length; i++) {
      domain = candidates[i];
      for (j = 0; j < paths.length; j++) {
        path = paths[j];
        document.cookie = 'googtrans=; expires=' + past + '; path=' + path;
        if (domain) {
          document.cookie = 'googtrans=; expires=' + past + '; path=' + path + '; domain=' + domain;
        }
      }
    }
  }

  function setGoogtrans(lang) {
    clearGoogtrans();
    if (lang && lang !== 'en') {
      document.cookie = 'googtrans=/en/' + lang + '; path=/';
    }
    return currentFromCookie();
  }

  function pinBody() {
    if (document.body && document.body.style.top && document.body.style.top !== '0px') {
      document.body.style.top = '0px';
    }
  }

  function watchBanner() {
    pinBody();
    if (!document.body || !window.MutationObserver) return;
    var observer = new MutationObserver(pinBody);
    observer.observe(document.body, { attributes: true, attributeFilter: ['style'], childList: true });
    document.addEventListener('DOMContentLoaded', pinBody);
    window.addEventListener('load', pinBody);
  }

  function triggerCombo(lang) {
    var combo = document.querySelector('select.goog-te-combo');
    if (!combo) return false;
    var value = lang === 'en' ? 'en' : lang;
    if (combo.value !== value) {
      combo.value = value;
    }
    var ev;
    if (typeof Event === 'function') {
      combo.dispatchEvent(new Event('change'));
    } else if (document.createEvent) {
      ev = document.createEvent('HTMLEvents');
      ev.initEvent('change', true, true);
      combo.dispatchEvent(ev);
    }
    return true;
  }

  var googleFailed = false;
  var googleReady = false;
  var pendingLang = '';
  var googleCallbacks = [];

  function whenGoogleReady(fn) {
    if (googleReady) {
      fn(true);
      return;
    }
    if (googleFailed) {
      fn(false);
      return;
    }
    googleCallbacks.push(fn);
  }

  var loadTimer;

  function finishGoogle(ok) {
    if (googleReady || googleFailed) return;
    if (loadTimer) window.clearTimeout(loadTimer);
    if (ok) googleReady = true;
    else googleFailed = true;
    var queue = googleCallbacks.splice(0, googleCallbacks.length);
    var i;
    for (i = 0; i < queue.length; i++) queue[i](ok);
    if (ok && pendingLang) {
      triggerCombo(pendingLang);
      pendingLang = '';
    }
  }

  function loadGoogle() {
    if (document.getElementById('google_translate_element')) return;
    var holder = document.createElement('div');
    holder.id = 'google_translate_element';
    holder.setAttribute('aria-hidden', 'true');
    document.body.appendChild(holder);

    window.googleTranslateElementInit = function () {
      new google.translate.TranslateElement({
        pageLanguage: 'en',
        includedLanguages: 'en,es,pt,fr',
        autoDisplay: false
      }, 'google_translate_element');
      finishGoogle(true);
    };

    var script = document.createElement('script');
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    script.onerror = function () {
      finishGoogle(false);
    };
    document.head.appendChild(script);
    loadTimer = window.setTimeout(function () {
      if (!googleReady && !googleFailed) finishGoogle(false);
    }, 8000);
  }

  function fallbackTranslate(lang) {
    if (lang === 'en') return;
    location.href = 'https://translate.google.com/translate?sl=en&tl=' +
      encodeURIComponent(lang) + '&u=' + encodeURIComponent(location.href);
  }

  function applyLang(lang, fromUser) {
    remember(lang);
    if (lang === 'en') {
      var had = currentFromCookie();
      clearGoogtrans();
      if (fromUser && had) location.reload();
      return;
    }
    var wrote = setGoogtrans(lang);
    if (wrote === lang) {
      if (fromUser) location.reload();
      else loadGoogle();
      return;
    }
    loadGoogle();
    whenGoogleReady(function (ok) {
      if (ok) {
        if (!triggerCombo(lang)) pendingLang = lang;
      } else if (fromUser) {
        fallbackTranslate(lang);
      }
    });
  }

  function buildPicker(selected) {
    var bar = document.createElement('div');
    bar.className = 'lang-bar notranslate';
    bar.setAttribute('translate', 'no');
    bar.setAttribute('role', 'navigation');
    bar.setAttribute('aria-label', 'language');

    var label = document.createElement('label');
    label.setAttribute('for', 'lang-select');
    label.textContent = 'language';

    var select = document.createElement('select');
    select.id = 'lang-select';
    select.setAttribute('aria-label', 'language');

    var i, opt;
    for (i = 0; i < LANGS.length; i++) {
      opt = document.createElement('option');
      opt.value = LANGS[i].code;
      opt.textContent = LANGS[i].label;
      if (LANGS[i].code === selected) opt.selected = true;
      select.appendChild(opt);
    }

    select.addEventListener('change', function () {
      applyLang(select.value, true);
    });

    bar.appendChild(label);
    bar.appendChild(select);

    var mast = document.querySelector('header.mast');
    var nav = mast ? mast.querySelector('.nav') : null;
    if (nav) {
      nav.parentNode.insertBefore(bar, nav);
    } else if (mast) {
      mast.appendChild(bar);
    } else {
      document.body.insertBefore(bar, document.body.firstChild);
    }
  }

  function start() {
    var style = document.createElement('style');
    style.textContent = STYLE;
    document.head.appendChild(style);

    var cookieLang = currentFromCookie();
    var saved = storedLang();
    var lang = cookieLang || saved || 'en';
    if (lang !== 'en' && cookieLang !== lang) {
      var wrote = setGoogtrans(lang);
      if (wrote === lang && !cookieLang) {
        location.reload();
        return;
      }
    }

    buildPicker(lang);
    watchBanner();
    if (lang !== 'en') loadGoogle();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
