/* ───────── İşletim sistemi arayüzü ───────── */
(() => {
  const $ = id => document.getElementById(id);
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on')) el[k] = v;
      else if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) el.append(c);
    return el;
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const now = () => Date.now();

  /* ── Durum ve kalıcılık ── */
  const KEY = 'tbos-pro-v1';
  const seeds = () => ['race', 'plane', 'piano', 'draw'].map((id, i) => Object.assign(buildTemplate(id), { id: 'seed-' + id, engine: 'Hazır paket', versions: [], data: {}, created: i, updated: 0 }));
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!S || !Array.isArray(S.apps)) S = { apps: seeds(), notes: [], notesAt: 0, chat: [], gone: {}, settings: {} };
  S.settings = Object.assign({ mode: 'pro', theme: 'auto', wall: 'buz', disabled: {} }, S.settings);
  S.gone = S.gone || {}; S.chat = S.chat || []; S.notes = S.notes || [];
  AI.setDisabled(S.settings.disabled);

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); return; } catch (e) {}
    try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, S, { apps: S.apps.map(a => Object.assign({}, a, { versions: [] })) }))); } catch (e) {}
  }

  /* Hesap eşitlemesi (yalnızca Claude içinde; her kullanıcının alanı kendine özel) */
  let col = null, syncText = 'Yalnızca bu tarayıcıda saklanıyor';
  const queue = new Map(); let writing = false, qTimer = null;
  function sync(docId, make, delay) {
    queue.set(docId, make);
    if (!col) return;
    clearTimeout(qTimer); qTimer = setTimeout(flush, delay || 900);
  }
  async function flush() {
    if (!col || writing) return;
    writing = true;
    while (queue.size) {
      const [id, make] = queue.entries().next().value; queue.delete(id);
      try { const data = make(); if (data && JSON.stringify(data).length < 240000) await col.doc(id).set(data); }
      catch (e) { syncText = 'Eşitleme hatası: ' + (e.code || 'bilinmiyor'); if (e.code === 'revoked' || e.code === 'not_granted') { col = null; break; } }
    }
    writing = false;
  }
  const appDoc = a => ({ type: 'app', updated: a.updated, app: Object.assign({}, a, { versions: [] }) });
  const syncApp = (a, delay) => sync('app_' + a.id, () => appDoc(a), delay);
  const syncNotes = () => sync('notes', () => ({ type: 'notes', updated: S.notesAt, notes: S.notes }), 1500);
  async function initSync() {
    if (!AI.inViewer) return;
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const id = db && user && await user.id(); if (!id) return;
      const c = db.collection('data/users/' + id);
      const snap = await c.get();
      const remote = new Set();
      for (const d of snap.docs) {
        const v = d.data(); if (!v) continue;
