/* ───────── Çalışma zamanı: üretilen programlar kum havuzunda (sandbox) çalışır ───────── */

/* Bu fonksiyon programın İÇİNE gömülür; dışarıyla yalnızca postMessage ile konuşur */
function guestBridge(initial) {
  var send = function (m) { m.tb = true; parent.postMessage(m, '*'); };
  var count = 0;
  var err = function (t) { if (count++ < 12) send({ type: 'error', text: String(t).slice(0, 300) }); };
  addEventListener('error', function (e) { if (e.message) err(e.message); }, true);
  addEventListener('unhandledrejection', function (e) { err('Promise: ' + ((e.reason && e.reason.message) || e.reason)); });
  var ce = console.error.bind(console);
  console.error = function () { err([].slice.call(arguments).join(' ')); ce.apply(null, arguments); };

  function memory(data, report) {
    var t, has = function (k) { return Object.prototype.hasOwnProperty.call(data, k); };
    var push = function () { if (!report) return; clearTimeout(t); t = setTimeout(function () { send({ type: 'store', data: data }); }, 120); };
    return {
      getItem: function (k) { return has(k) ? data[k] : null; },
      setItem: function (k, v) { data[k] = String(v); push(); },
      removeItem: function (k) { delete data[k]; push(); },
      clear: function () { Object.keys(data).forEach(function (k) { delete data[k]; }); push(); },
      key: function (i) { return Object.keys(data)[i] || null; },
      get length() { return Object.keys(data).length; }
    };
  }
  try {
    Object.defineProperty(window, 'localStorage', { configurable: true, value: memory(initial || {}, true) });
    Object.defineProperty(window, 'sessionStorage', { configurable: true, value: memory({}, false) });
  } catch (e) {}

  window.alert = function (m) { send({ type: 'toast', text: String(m).slice(0, 200) }); };
  window.tbDownload = function (name, data) { send({ type: 'download', name: name, data: data }); };
  var anchorClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute('download')) return window.tbDownload(this.download || 'dosya.txt', this.href);
    return anchorClick.apply(this, arguments);
  };
  addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    if (a.hasAttribute('download')) { e.preventDefault(); window.tbDownload(a.download || 'dosya.txt', a.href); }
    else if (!/^#/.test(a.getAttribute('href'))) e.preventDefault();
  }, true);

  function measure() {
    var b = document.body || document.documentElement;
    return {
      els: b.querySelectorAll('*:not(script):not(style)').length,
      text: (b.innerText || '').trim().length,
      canvas: b.querySelectorAll('canvas,svg').length,
      buttons: b.querySelectorAll('button,[onclick],input,select,textarea').length,
      overflow: document.documentElement.scrollWidth > innerWidth + 6
    };
  }
  addEventListener('load', function () { setTimeout(function () { send({ type: 'ready', info: measure() }); }, 350); });

  /* Otomatik test: alanları doldur, düğmelere bas, tuşlara bas */
  addEventListener('message', function (e) {
    if (e.source !== parent || !e.data || e.data.tbCmd !== 'poke') return;
    try {
      [].slice.call(document.querySelectorAll('input,textarea'), 0, 6).forEach(function (i) {
