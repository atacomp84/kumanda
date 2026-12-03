// Akıllı Kumanda — istemci
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);
  // Çeviri: T('anahtar', {degisken}) · TN(javaMesajı) · TL(tvTürü)
  const T = (k, v) => window.i18n.t(k, v);
  const TN = (m) => window.i18n.tn(m);
  const TL = (type) => T('type.' + type);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* yok */ } },
  };

  let ws, rid = 0;
  const waiting = new Map();
  let devices = [];
  let currentId = store.get('currentId', null);
  let pairShownFor = null;

  // ---------- Bağlantı ----------
  const NATIVE = window.AndroidBridge; // APK içinde: TV'lerle telefon doğrudan konuşur
  function connectWs() {
    if (NATIVE) {
      ws = { readyState: 1, send: (s) => NATIVE.send(s) };
      window.__native = (s) => onMessage(JSON.parse(s));
      setPill();
      ws.send(JSON.stringify({ t: 'list' }));
      return;
    }
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.onmessage = (e) => onMessage(JSON.parse(e.data));
    ws.onclose = () => { setPill(); setTimeout(connectWs, 1500); };
    ws.onopen = () => { setPill(); };
  }

  function send(t, data = {}, timeoutMs = 20000) {
    if (!ws || ws.readyState !== 1) { toast(T('err.noServer'), true); return Promise.reject(new Error('offline')); }
    const id = ++rid;
    ws.send(JSON.stringify({ t, rid: id, ...data }));
    return new Promise((resolve, reject) => {
      waiting.set(id, { resolve, reject });
      setTimeout(() => { if (waiting.delete(id)) reject(new Error(T('err.timeout'))); }, timeoutMs);
    });
  }
  // Yanıt beklemeyen, hızlı komutlar
  function fire(t, data = {}) {
    if (ws?.readyState === 1) ws.send(JSON.stringify({ t, rid: ++rid, ...data }));
  }

  function onMessage(m) {
    if (m.rid && waiting.has(m.rid)) {
      const w = waiting.get(m.rid); waiting.delete(m.rid);
      if (m.t === 'error') w.reject(new Error(TN(m.message))); else w.resolve(m);
      return;
    }
    switch (m.t) {
      case 'devices':
        devices = m.devices.map((d) => (d.status && d.status.message ? { ...d, status: { ...d.status, message: TN(d.status.message), pair: d.status.pair && { ...d.status.pair, message: TN(d.status.pair.message) } } } : d));
        if (!devices.find((d) => d.id === currentId)) currentId = devices[0]?.id || null;
        renderSaved(); setPill(); updatePointerAvail(); onCurrentChanged();
        if (!devices.length && !sheetOpen('dev')) { openSheet('dev'); scan(); } // ilk açılış: TV'leri kendiliğinden ara
        break;
      case 'status': {
        m.message = TN(m.message);
        if (m.pair) m.pair = { ...m.pair, message: TN(m.pair.message) };
        const d = devices.find((x) => x.id === m.id);
        if (d) d.status = { state: m.state, pair: m.pair, message: m.message };
        if (m.id === currentId || m.id === pairShownFor) handlePairing(m);
        renderSaved(); setPill();
        if (m.id === currentId && m.state === 'connected' && caps().volume) fire('volumeGet', { id: m.id });
        break;
      }
      case 'ime':
        if (m.id !== currentId) break;
        showKbdState({ t: 'kbdState', registered: true, focus: Boolean(m.open) });
        if (m.open) { // TV'de bir yazı alanı açıldı: doğrudan yazma moduna geç
          if (m.text !== undefined) { kbd.value = m.text; lastSent = m.text; }
          if (!sheetOpen('kbd')) { autoOpened = true; openKeyboard(); }
        } else if (sheetOpen('kbd') && autoOpened) { // TV'de yazı alanı kapandı
          kbd.value = ''; lastSent = '';
          closeSheets();
        }
        break;
      case 'volume':
        if (m.id === currentId) { vol = { volume: m.volume, muted: Boolean(m.muted), readOnly: Boolean(m.readOnly) }; renderVol(); }
        break;
      case 'found': // tarama sürerken gelen ilk sonuçlar
        if (scanning) renderFound(m.items || [], false);
        break;
      case 'timerFired':
        renderTimer(); flash(T('timer.fired'));
        break;
      case 'error':
        toast(TN(m.message), true);
        break;
    }
  }

  const current = () => devices.find((d) => d.id === currentId);

  // ---------- Üst bar ----------
  const STATE_TEXT = new Proxy({}, { get: (o, k) => T('st.' + String(k)) });
  // Kısa onay mesajları üst çubuğun içinde gösterilir (ekranın üstüne binmez)
  let flashT = null;
  function flash(msg) {
    const el = $('#deviceState');
    el.textContent = msg; el.classList.add('flash');
    clearTimeout(flashT);
    flashT = setTimeout(() => { flashT = null; el.classList.remove('flash'); setPill(); }, 1600);
  }
  function setPill() {
    if (flashT) return;
    const d = current();
    const dot = $('#statusDot');
    if (!ws || ws.readyState !== 1) {
      $('#deviceName').textContent = T('st.noServer');
      $('#deviceState').textContent = T('st.retrying');
      dot.className = 'dot error'; return;
    }
    if (!d) { $('#deviceName').textContent = T('dev.none'); $('#deviceState').textContent = T('dev.tapToPair'); dot.className = 'dot'; return; }
    $('#deviceName').textContent = d.name;
    const st = d.status?.state || 'disconnected';
    $('#deviceState').textContent = st === 'error' ? (d.status.message || T('st.error')) : `${TL(d.type)} · ${STATE_TEXT[st]}`;
    dot.className = 'dot ' + st;
  }

  // ---------- Tuşlar ----------
  const vibrate = (ms = 12) => {
    if (!store.get('haptics', true)) return;
    if (NATIVE) NATIVE.vibrate(ms); else navigator.vibrate?.(ms);
  };

  function ensureReady() {
    const d = current();
    if (!d) { openSheet('dev'); return null; }
    if (!['connected', 'connecting', 'waking', 'off'].includes(d.status?.state)) {
      send('connect', { id: d.id }).catch((e) => toast(e.message, true));
    }
    return d;
  }

  function pressKey(key, action) {
    const d = ensureReady(); if (!d) return;
    vibrate();
    if (key === 'BACKSPACE' && sheetOpen('kbd')) { // Klavye açıkken yerel metinden de sil
      kbd.value = [...kbd.value].slice(0, -1).join(''); syncText(true); return;
    }
    if (d.status?.state === 'off' && key !== 'POWER') { flash(T('tv.offPressPower')); return; }
    send('key', { id: d.id, key, action })
      .catch((e) => { if (e.message !== 'offline') toast(e.message, true); });
  }

  // Basılı tutunca tekrar et
  function bindKeyButton(btn) {
    const key = btn.dataset.key;
    const repeat = 'repeat' in btn.dataset;
    let t1, t2;
    const stop = () => { clearTimeout(t1); clearInterval(t2); btn.classList.remove('pressed'); };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      btn.classList.add('pressed');
      pressKey(key);
      if (repeat) t1 = setTimeout(() => { t2 = setInterval(() => pressKey(key), 110); }, 380);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stop));
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  $$('[data-key]').forEach(bindKeyButton);

  $$('[data-app]').forEach((b) => b.addEventListener('click', () => {
    const d = ensureReady(); if (!d) return;
    vibrate();
    send('launch', { id: d.id, app: b.dataset.app }).then(() => flash(T('app.opening', { name: b.textContent }))).catch((e) => toast(e.message, true));
  }));

  // ---------- Dokunmatik yüzey ----------
  const tp = $('#touchpad');
  let mode = store.get('mode', 'dpad'); // dpad | swipe | mouse
  function applyMode() {
    const d = current();
    if (mode === 'mouse' && !d?.pointer) mode = 'swipe';
    $('#dpad').classList.toggle('hidden', mode !== 'dpad');
    tp.classList.toggle('hidden', mode === 'dpad');
    $$('#modeSeg button').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === mode);
      if (b.dataset.mode === 'mouse') b.classList.toggle('hidden', !d?.pointer);
    });
    $('#tpHint').innerHTML = mode === 'mouse' ? T('tp.mouse') : T('tp.swipe');
    store.set('mode', mode);
  }
  function updatePointerAvail() { applyMode(); }
  $('#modeSeg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]'); if (!b) return;
    mode = b.dataset.mode;
    vibrate();
    applyMode();
  });

  (() => {
    const STEP = 42;
    let sx, sy, ox, oy, t0, moved, holdTimer, holdInt, lastDir, pointers = new Map(), lastMove = 0, accX = 0, accY = 0;
    const ripple = (x, y) => {
      const r = $('#tpRipple'); const rect = tp.getBoundingClientRect();
      r.style.left = (x - rect.left) + 'px'; r.style.top = (y - rect.top) + 'px';
      r.classList.remove('go'); void r.offsetWidth; r.classList.add('go');
    };
    const clearHold = () => { clearTimeout(holdTimer); clearInterval(holdInt); };
    tp.addEventListener('pointerdown', (e) => {
      tp.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, e);
      sx = ox = e.clientX; sy = oy = e.clientY; t0 = Date.now(); moved = false; lastDir = null;
    });
    tp.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      const d = current(); if (!d) return;
      if (mode === 'mouse') {
        const prev = pointers.get(e.pointerId);
        accX += e.clientX - prev.clientX; accY += e.clientY - prev.clientY;
        pointers.set(e.pointerId, e);
        if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 6) moved = true;
        const now = performance.now();
        if (now - lastMove > 16 && (accX || accY)) {
          lastMove = now;
          if (pointers.size > 1) fire('pointer', { id: d.id, action: 'scroll', dy: accY });
          else fire('pointer', { id: d.id, action: 'move', dx: accX * 1.6, dy: accY * 1.6 });
          accX = accY = 0;
        }
        return;
      }
      const dx = e.clientX - ox, dy = e.clientY - oy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < STEP) return;
      moved = true;
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP');
      pressKey(dir); ripple(e.clientX, e.clientY);
      ox = e.clientX; oy = e.clientY; lastDir = dir;
      clearHold();
      holdTimer = setTimeout(() => { holdInt = setInterval(() => pressKey(lastDir), 140); }, 450);
    });
    const end = (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      clearHold();
      const d = current();
      if (!moved && Date.now() - t0 < 350 && d && pointers.size === 0) {
        ripple(e.clientX, e.clientY);
        if (mode === 'mouse') { vibrate(); fire('pointer', { id: d.id, action: 'click' }); } else pressKey('OK');
      }
    };
    tp.addEventListener('pointerup', end);
    tp.addEventListener('pointercancel', end);
  })();

  // ---------- Klavye (canlı yazma) ----------
  const kbd = $('#kbdInput');
  let lastSent = '';
  let syncTimer = null;
  const syncEl = $('#syncState');

  function syncText(now) {
    clearTimeout(syncTimer);
    const run = () => {
      const d = current(); if (!d) return;
      const text = kbd.value.replace(/\n/g, '');
      if (text === lastSent) return;
      lastSent = text;
      syncEl.textContent = T('sync.sending'); syncEl.className = 'sync busy';
      send('text', { id: d.id, text })
        .then(() => { syncEl.textContent = T('sync.live'); syncEl.className = 'sync'; })
        .catch((e) => { syncEl.textContent = T('sync.error'); syncEl.className = 'sync off'; toast(e.message, true); });
    };
    if (now) run(); else syncTimer = setTimeout(run, 60);
  }

  kbd.addEventListener('input', () => syncText(false));
  kbd.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitText(); }
    else if (e.key === 'Escape') closeSheets();
    else if (e.key === 'Backspace' && kbd.value === '') { e.preventDefault(); const d = current(); if (d) send('key', { id: d.id, key: 'BACKSPACE' }).catch(() => {}); }
    else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !kbd.value.includes('\n')) { e.preventDefault(); pressKey(e.key === 'ArrowUp' ? 'UP' : 'DOWN'); }
  });

  async function submitText() {
    const d = current(); if (!d) return;
    syncText(true);
    vibrate(20);
    try { await send('enter', { id: d.id }); } catch (e) { toast(e.message, true); }
    kbd.value = ''; lastSent = '';
    send('textReset', { id: d.id, text: '' }).catch(() => {});
    flash(T('kbd.sent'));
  }

  let autoOpened = false;
  function showKbdState(r) {
    const el = $('#kbdState');
    if (!r || r.t !== 'kbdState') { el.classList.add('hidden'); return; }
    el.classList.remove('hidden', 'good', 'warn');
    if (r.focus) { el.classList.add('good'); el.textContent = T('kbd.focusOk'); }
    else {
      el.classList.add('warn');
      el.textContent = r.registered ? T('kbd.focusNone') : T('kbd.noReg');
    }
  }
  function openKeyboard(initial) {
    if (!ensureReady()) return;
    const wasOpen = sheetOpen('kbd');
    openSheet('kbd');
    if (!wasOpen) { // TV'deki metin tabanını bu kutunun içeriğiyle eşitle
      lastSent = kbd.value;
      $('#kbdState').classList.add('hidden');
      send('textReset', { id: current().id, text: kbd.value }).then(showKbdState).catch(() => {});
    }
    // Mobilde sanal klavyenin açılması için odak aynı dokunuş içinde, hemen verilmeli
    kbd.focus({ preventScroll: true });
    if (NATIVE && NATIVE.showKeyboard) NATIVE.showKeyboard(); // dokunuş olmadan da klavyeyi göster
    if (initial) { kbd.value += initial; syncText(false); }
    kbd.setSelectionRange(kbd.value.length, kbd.value.length);
  }

  $('#kbdOpen').addEventListener('click', () => { autoOpened = false; openKeyboard(); });
  $('#kbdClose').addEventListener('click', closeSheets);
  $('#kbdSend').addEventListener('click', submitText);
  $('#kbdClear').addEventListener('click', () => { kbd.value = ''; syncText(true); kbd.focus(); });
  $('#kbdPaste').addEventListener('click', async () => {
    try { const t = NATIVE ? NATIVE.clipboard() : await navigator.clipboard.readText(); kbd.value += t; syncText(true); } catch { toast(T('kbd.pasteFail'), true); }
    kbd.focus();
  });

  // ---------- Paneller ----------
  const sheetOpen = (n) => $(`#${n}Sheet`).classList.contains('open');
  function openSheet(n) { closeSheets(); $(`#${n}Sheet`).classList.add('open'); $(`#${n}Sheet`).setAttribute('aria-hidden', 'false'); }
  function closeSheets() { $$('.sheet').forEach((s) => { s.classList.remove('open'); s.setAttribute('aria-hidden', 'true'); }); kbd.blur(); }
  $$('.sheet').forEach((s) => s.addEventListener('click', (e) => { if (e.target === s) closeSheets(); }));
  $('#devicePill').addEventListener('click', () => { openSheet('dev'); scan(); }); // liste her açıldığında ağ kendiliğinden taranır
  $('#devClose').addEventListener('click', closeSheets);
  $$('[data-close]').forEach((b) => b.addEventListener('click', closeSheets));
  $('#moreBtn').addEventListener('click', () => openSheet('more'));

  // ---------- Seçili TV'nin yetenekleri ----------
  const caps = () => current()?.caps || {};
  let lastCurrent = null;
  let vol = { volume: null, muted: false, readOnly: false };
  let lists = { inputs: [], apps: [] };
  function onCurrentChanged() {
    const c = caps();
    $('#volLabel').classList.toggle('tap', Boolean(c.volume));
    $('#chLabel').classList.toggle('tap', Boolean(c.channels));
    $('#allApps').classList.toggle('hidden', !c.apps);
    // TV'nin desteklemediği uygulama düğmelerini gösterme (ör. Android'siz Philips)
    $$('#apps [data-app]').forEach((b) => b.classList.toggle('hidden', c.launch === false
      || (Array.isArray(c.launchApps) && !c.launchApps.includes(b.dataset.app))));
    $('#kbdOpen').classList.toggle('hidden', c.text === false);
    $('#scAdd').classList.toggle('hidden', !(NATIVE && NATIVE.getScenarios) || !currentId);
    $('#kbdMic').classList.toggle('hidden', !(NATIVE && NATIVE.speak));
    if (currentId !== lastCurrent) {
      lastCurrent = currentId;
      vol = { volume: null, muted: false, readOnly: false }; lists = { inputs: [], apps: [] }; channels = null;
      if (NATIVE && NATIVE.setCurrent && currentId) NATIVE.setCurrent(currentId);
      if (c.volume && current()?.status?.state === 'connected') fire('volumeGet', { id: currentId });
    }
    renderVol(); renderScenarios();
  }

  // ---------- Ses seviyesi çubuğu ----------
  function renderVol() {
    const has = vol.volume !== null && vol.volume >= 0;
    $('#volLabel').textContent = !has ? T('vol.label') : vol.muted ? T('vol.labelMuted') : T('vol.labelN', { n: vol.volume });
    if (!volDragging) $('#volRange').value = has ? vol.volume : 0;
    $('#volOut').textContent = has ? vol.volume : '–';
    $('#volMute').textContent = vol.muted ? T('vol.unmute') : T('vol.mute');
    $('#volMute').classList.toggle('primary', vol.muted);
  }
  let volDragging = false, volT = 0, volQueued = null;
  $('#volLabel').addEventListener('click', () => {
    if (!caps().volume) return;
    const d = ensureReady(); if (!d) return;
    openSheet('vol'); fire('volumeGet', { id: d.id });
  });
  function pushVol(v) {
    const now = Date.now();
    if (now - volT < 120) { clearTimeout(volQueued); volQueued = setTimeout(() => pushVol(v), 130); return; }
    volT = now;
    fire('volumeSet', { id: currentId, volume: v });
  }
  $('#volRange').addEventListener('input', (e) => {
    volDragging = true;
    const v = Number(e.target.value);
    vol.volume = v; vol.muted = false; $('#volOut').textContent = v; $('#volLabel').textContent = 'SES ' + v;
    pushVol(v);
  });
  $('#volRange').addEventListener('change', () => { volDragging = false; });
  $('#volMute').addEventListener('click', () => {
    vol.muted = !vol.muted; renderVol(); vibrate();
    send('muteSet', { id: currentId, mute: vol.muted }).catch((e) => toast(e.message, true));
  });

  // ---------- Kaynaklar ve uygulamalar ----------
  function renderLists() {
    const q = $('#appFilter').value.trim().toLocaleLowerCase(window.i18n.locale());
    $('#inLabel').classList.toggle('hidden', !lists.inputs.length);
    $('#inList').innerHTML = lists.inputs.map((i) => `<button class="btn ${i.connected === false ? 'off' : ''}" data-input="${esc(i.id)}">${esc(i.label || i.id)}</button>`).join('');
    const apps = lists.apps.filter((a) => !q || a.title.toLocaleLowerCase(window.i18n.locale()).includes(q));
    $('#appList').innerHTML = apps.length
      ? apps.map((a) => `<div class="item tapable" data-appid="${esc(a.id)}"><div class="meta"><strong>${esc(a.title)}</strong></div></div>`).join('')
      : `<p class="muted small">${lists.apps.length ? T('src.noMatch') : T('src.noList')}</p>`;
  }
  function loadLists() {
    const d = ensureReady(); if (!d) return Promise.resolve();
    return send('lists', { id: d.id }).then((r) => { lists = { inputs: r.inputs || [], apps: (r.apps || []).sort((a, b) => a.title.localeCompare(b.title, 'tr')) }; renderLists(); })
      .catch((e) => { $('#appList').innerHTML = `<p class="muted small">${esc(e.message)}</p>`; });
  }
  function openSources() {
    $('#appFilter').value = '';
    openSheet('src'); renderLists(); loadLists();
  }
  $('#srcBtn').addEventListener('click', () => {
    vibrate();
    if (caps().inputs || caps().apps) openSources(); else pressKey('INPUT');
  });
  $('#allApps').addEventListener('click', openSources);
  $('#appFilter').addEventListener('input', renderLists);
  $('#inList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-input]'); if (!b) return;
    vibrate();
    send('switchInput', { id: currentId, input: b.dataset.input }).then(() => { closeSheets(); flash(T('src.selected', { name: b.textContent })); }).catch((er) => toast(er.message, true));
  });
  $('#appList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-appid]'); if (!b) return;
    vibrate();
    send('launch', { id: currentId, app: b.dataset.appid }).then(() => { closeSheets(); flash(T('app.opening', { name: b.textContent.trim() })); }).catch((er) => toast(er.message, true));
  });

  // ---------- Kanal listesi + favoriler ----------
  let channels = null;
  const favKey = () => 'fav_' + currentId;
  function renderChannels() {
    if (!channels) return;
    const q = $('#chFilter').value.trim().toLocaleLowerCase(window.i18n.locale());
    const favs = store.get(favKey(), []);
    const rows = channels.filter((c) => !q || (c.name || '').toLocaleLowerCase(window.i18n.locale()).includes(q) || String(c.number).startsWith(q))
      .sort((a, b) => (favs.includes(b.id) - favs.includes(a.id)) || (parseFloat(a.number) - parseFloat(b.number)));
    $('#chList').innerHTML = rows.length
      ? rows.slice(0, 400).map((c) => `<div class="item tapable" data-ch="${esc(c.id)}"><span class="num">${esc(c.number)}</span><div class="meta"><strong>${esc(c.name || T('ch.name', { n: c.number }))}</strong></div><button class="star ${favs.includes(c.id) ? 'on' : ''}" data-fav="${esc(c.id)}" aria-label="${esc(T('ch.fav'))}">★</button></div>`).join('')
      : `<p class="muted small">${esc(T('ch.none'))}</p>`;
  }
  $('#chLabel').addEventListener('click', () => {
    if (!caps().channels) return;
    const d = ensureReady(); if (!d) return;
    $('#chFilter').value = '';
    openSheet('ch');
    if (channels) { renderChannels(); return; }
    send('channels', { id: d.id }).then((r) => { channels = r.items || []; renderChannels(); })
      .catch((e) => { $('#chList').innerHTML = `<p class="muted small">${esc(e.message)}</p>`; });
  });
  $('#chFilter').addEventListener('input', renderChannels);
  $('#chList').addEventListener('click', (e) => {
    const f = e.target.closest('[data-fav]');
    if (f) {
      const favs = store.get(favKey(), []);
      const i = favs.indexOf(f.dataset.fav);
      if (i >= 0) favs.splice(i, 1); else favs.push(f.dataset.fav);
      store.set(favKey(), favs); renderChannels(); return;
    }
    const b = e.target.closest('[data-ch]'); if (!b) return;
    vibrate();
    send('openChannel', { id: currentId, channel: b.dataset.ch }).then(() => { closeSheets(); flash(b.querySelector('strong').textContent); }).catch((er) => toast(er.message, true));
  });

  // ---------- Sesle yazma + paylaşılan bağlantı ----------
  $('#kbdMic').addEventListener('click', () => { if (!NATIVE.speak()) toast(T('mic.none'), true); });
  window.__speech = (text) => {
    if (!sheetOpen('kbd')) openKeyboard();
    kbd.value += (kbd.value && !kbd.value.endsWith(' ') ? ' ' : '') + text;
    syncText(true);
  };
  window.__share = (text, tries = 0) => {
    if (!devices.length && tries < 15) { setTimeout(() => window.__share(text, tries + 1), 200); return; }
    const d = ensureReady(); if (!d) return;
    const url = (String(text).match(/https?:\/\/\S+/) || [])[0];
    if (!url) { openKeyboard(); kbd.value = text; syncText(true); return; }
    flash(T('cast.sending'));
    send('openUrl', { id: d.id, url }).then(() => flash(T('share.opening'))).catch((e) => toast(e.message, true));
  };

  // ---------- Günlük zamanlama (yalnızca uygulamada) ----------
  const getSched = () => { try { return JSON.parse(NATIVE.getSchedules() || '[]'); } catch { return []; } };
  const pad2 = (n) => String(n).padStart(2, '0');
  function renderSched() {
    if (!(NATIVE && NATIVE.getSchedules)) { $('#schedForm').classList.add('hidden'); return; }
    const a = getSched().sort((x, y) => x.h * 60 + x.m - (y.h * 60 + y.m));
    $('#schedList').innerHTML = a.map((s) => `<div class="item"><input type="checkbox" class="switch" data-son="${s.sid}" ${s.on ? 'checked' : ''} aria-label="${esc(T('sched.enabled'))}">
      <div class="meta"><strong>${pad2(s.h)}:${pad2(s.m)} · ${s.action === 'on' ? T('sched.on') : T('sched.off')}</strong><small>${T('sched.daily')} · ${esc(devices.find((d) => d.id === s.dev)?.name || 'TV')}</small></div>
      <button class="btn sm danger" data-sdel="${s.sid}">${T('del')}</button></div>`).join('');
  }
  $('#schedForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const d = current(); if (!d) { openSheet('dev'); return; }
    const [h, m] = $('#schedTime').value.split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return;
    const a = getSched();
    a.push({ sid: a.reduce((mx, s) => Math.max(mx, s.sid), 0) + 1, dev: d.id, action: $('#schedAction').value, h, m, on: true });
    NATIVE.setSchedules(JSON.stringify(a)); renderSched(); vibrate(20);
  });
  $('#schedList').addEventListener('click', (e) => {
    const del = e.target.closest('[data-sdel]'), sw = e.target.closest('[data-son]');
    if (!del && !sw) return;
    let a = getSched();
    if (del) a = a.filter((s) => String(s.sid) !== del.dataset.sdel);
    else a.forEach((s) => { if (String(s.sid) === sw.dataset.son) s.on = sw.checked; });
    NATIVE.setSchedules(JSON.stringify(a)); renderSched();
  });

  // ---------- Senaryolar (yalnızca uygulamada) ----------
  const getSc = () => { try { return JSON.parse(NATIVE.getScenarios() || '[]'); } catch { return []; } };
  const BUILTIN_APPS = [['youtube', 'YouTube'], ['netflix', 'Netflix'], ['prime', 'Prime Video'], ['disney', 'Disney+'], ['spotify', 'Spotify']];
  const SC_KEYS = () => [['OK', 'OK'], ['HOME', T('key.home')], ['BACK', T('key.back')], ['PLAY_PAUSE', T('key.playPause')], ['MUTE', T('key.mute')]];
  const KEY_NAME = (k) => (SC_KEYS().find(([v]) => v === k) || [k, k])[1];
  /** Adım yazısı her zaman seçili dilde üretilir (kayıttaki eski Türkçe etiket yalnızca yedek) */
  function stepLabel(s) {
    const v = s.type === 'key' ? KEY_NAME(s.value) : (s.text ?? s.value);
    if (['on', 'off', 'app', 'input', 'key', 'volume', 'wait'].includes(s.type)) return T('sc.l.' + s.type, { v });
    return s.label || s.type;
  }
  let scEdit = null; // düzenlenen senaryo
  function renderScenarios() {
    if (!(NATIVE && NATIVE.getScenarios)) return;
    $('#scChips').innerHTML = getSc().filter((s) => s.dev === currentId).map((s) => `<button class="app sc" data-sc="${s.sid}">▶ ${esc(s.name)}</button>`).join('');
  }
  function runScenario(s) {
    vibrate(20); flash(T('sc.running', { name: s.name }));
    send('scenario', { id: s.dev, steps: s.steps }, 90000).then(() => flash(T('sc.done', { name: s.name }))).catch((e) => toast(`${s.name}: ${e.message}`, true));
  }
  // Dokun = çalıştır, basılı tut = düzenle
  (() => {
    let holdT = null, held = false;
    const chips = $('#scChips');
    chips.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-sc]'); if (!b) return;
      held = false;
      holdT = setTimeout(() => { held = true; vibrate(30); openScenario(getSc().find((s) => String(s.sid) === b.dataset.sc)); }, 550);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => chips.addEventListener(ev, () => clearTimeout(holdT)));
    chips.addEventListener('contextmenu', (e) => e.preventDefault());
    chips.addEventListener('click', (e) => {
      const b = e.target.closest('[data-sc]'); if (!b || held) return;
      const s = getSc().find((x) => String(x.sid) === b.dataset.sc);
      if (s) runScenario(s);
    });
  })();
  function scValueControl() {
    const type = $('#scType').value, w = $('#scValueWrap');
    const sel = (opts) => `<select id="scValue">${opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select>`;
    if (type === 'app') w.innerHTML = sel(lists.apps.length ? lists.apps.map((a) => [a.id, a.title]) : BUILTIN_APPS);
    else if (type === 'input') w.innerHTML = lists.inputs.length ? sel(lists.inputs.map((i) => [i.id, i.label || i.id])) : `<input id="scValue" placeholder="${esc(T('sc.noInput'))}" disabled>`;
    else if (type === 'key') w.innerHTML = sel(SC_KEYS());
    else if (type === 'volume') w.innerHTML = '<input id="scValue" type="number" min="0" max="100" value="15" inputmode="numeric">';
    else if (type === 'wait') w.innerHTML = '<input id="scValue" type="number" min="1" max="60" value="3" inputmode="numeric">';
    else w.innerHTML = '<input id="scValue" disabled placeholder="—">';
  }
  function renderSteps() {
    $('#scSteps').innerHTML = scEdit.steps.length
      ? scEdit.steps.map((s, i) => `<div class="item"><span class="num">${i + 1}.</span><div class="meta"><strong>${esc(stepLabel(s))}</strong></div><button type="button" class="btn sm danger" data-step="${i}">${T('del')}</button></div>`).join('')
      : `<p class="muted small">${esc(T('sc.noSteps'))}</p>`;
  }
  function openScenario(s) {
    const d = current(); if (!d) { openSheet('dev'); return; }
    scEdit = s ? JSON.parse(JSON.stringify(s)) : { sid: 0, name: '', dev: d.id, steps: [] };
    $('#scName').value = scEdit.name;
    $('#scDelete').classList.toggle('hidden', !scEdit.sid);
    const c = caps();
    $$('#scType option').forEach((o) => { o.hidden = (o.value === 'volume' && !c.volume) || (o.value === 'input' && !c.inputs); });
    $('#scType').value = 'on';
    renderSteps(); scValueControl();
    $('#scModal').classList.add('open');
    if ((c.apps || c.inputs) && !lists.apps.length && !lists.inputs.length) loadLists().then(scValueControl);
  }
  const closeScenario = () => $('#scModal').classList.remove('open');
  function saveScenario() {
    const name = $('#scName').value.trim();
    if (!name) { toast(T('sc.needName'), true); return null; }
    if (!scEdit.steps.length) { toast(T('sc.needStep'), true); return null; }
    scEdit.name = name;
    const a = getSc();
    if (!scEdit.sid) { scEdit.sid = a.reduce((mx, s) => Math.max(mx, s.sid), 0) + 1; a.push(scEdit); }
    else a[a.findIndex((s) => s.sid === scEdit.sid)] = scEdit;
    NATIVE.setScenarios(JSON.stringify(a)); renderScenarios();
    return scEdit;
  }
  $('#scAdd').addEventListener('click', () => openScenario(null));
  $('#scType').addEventListener('change', scValueControl);
  $('#scStepAdd').addEventListener('click', () => {
    const type = $('#scType').value, el = $('#scValue');
    let value = el && !el.disabled ? el.value : null;
    const text = el && el.tagName === 'SELECT' ? el.options[el.selectedIndex]?.text : value;
    if (['app', 'input', 'key', 'volume', 'wait'].includes(type) && (value === null || value === '')) { toast(T('sc.needValue'), true); return; }
    if (type === 'volume' || type === 'wait') value = Number(value);
    const step = { type, value };
    if (type === 'app' || type === 'input') step.text = text;
    step.label = stepLabel(step); // eski sürümlerle uyum için
    scEdit.steps.push(step); renderSteps();
  });
  $('#scSteps').addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (b) { scEdit.steps.splice(Number(b.dataset.step), 1); renderSteps(); } });
  $('#scForm').addEventListener('submit', (e) => { e.preventDefault(); if (saveScenario()) { closeScenario(); flash(T('sc.saved')); } });
  $('#scRun').addEventListener('click', () => { const s = saveScenario(); if (s) { closeScenario(); runScenario(s); } });
  $('#scPin').addEventListener('click', () => {
    const s = saveScenario(); if (!s) return;
    if (NATIVE.pinShortcut('scenario', String(s.sid), s.name)) { closeScenario(); flash(T('pin.sent')); } else toast(T('pin.unsupported'), true);
  });
  $('#scDelete').addEventListener('click', () => {
    if (!confirm(T('sc.confirmDel'))) return;
    NATIVE.setScenarios(JSON.stringify(getSc().filter((s) => s.sid !== scEdit.sid))); renderScenarios(); closeScenario();
  });
  $('#scCancel').addEventListener('click', closeScenario);

  // ---------- Telefondan fotoğraf / video ----------
  $$('[data-cast]').forEach((b) => b.classList.toggle('hidden', !(NATIVE && NATIVE.pickMedia)));
  $$('[data-cast]').forEach((b) => b.addEventListener('click', () => {
    const d = ensureReady(); if (!d) return;
    closeSheets();
    NATIVE.pickMedia();
  }));
  window.__castStart = () => flash(T('cast.sending'));
  function showCastBar(name) {
    $('#castName').textContent = name || '';
    $('#castBar').classList.toggle('hidden', !name);
  }
  window.__castResult = (ok, msg) => {
    if (ok) { flash(T('cast.opened', { name: msg })); showCastBar(msg); vibrate(20); }
    else toast(TN(msg), true);
  };
  $('#castStop').addEventListener('click', () => {
    vibrate();
    send('castStop', { id: currentId }).then(() => flash(T('cast.stopped'))).catch((e) => toast(e.message, true));
    showCastBar(null);
  });

  // ---------- Cihaz ayarlarındaki uygulama seçenekleri ----------
  $('#eNotif').addEventListener('change', (e) => NATIVE.setNotification(e.target.checked));
  $('#ePin').addEventListener('click', () => {
    const d = devices.find((x) => x.id === editId); if (!d) return;
    if (NATIVE.pinShortcut('toggle', d.id, T('shortcut.toggle'))) { closeEdit(); flash(T('pin.sent')); } else toast(T('pin.unsupported'), true);
  });

  // ---------- Kapanma zamanlayıcısı (yalnızca uygulamada) ----------
  function timerState() {
    if (!NATIVE || !NATIVE.timerInfo) return null;
    try { const s = NATIVE.timerInfo(); return s ? JSON.parse(s) : null; } catch { return null; }
  }
  function fmtLeft(ms) {
    const m = Math.max(1, Math.round(ms / 60000));
    if (m < 60) return T('time.m', { m });
    return m % 60 ? T('time.hm', { h: Math.floor(m / 60), m: m % 60 }) : T('time.h', { h: m / 60 });
  }
  function renderTimer() {
    if (!NATIVE || !NATIVE.timerInfo) return;
    $('#timerBtn').classList.remove('hidden');
    const t = timerState();
    const active = t && t.at > Date.now();
    $('#timerBtn').classList.toggle('on', Boolean(active));
    $('#timerLeft').textContent = active ? fmtLeft(t.at - Date.now()) : '';
    $('#timerCancel').classList.toggle('hidden', !active);
    const name = active ? (devices.find((d) => d.id === t.id)?.name || 'TV') : '';
    $('#timerInfo').textContent = active
      ? T('timer.infoActive', { name, time: new Date(t.at).toLocaleTimeString(window.i18n.locale(), { hour: '2-digit', minute: '2-digit' }), left: fmtLeft(t.at - Date.now()) }) + (t.fadeMs > 0 ? T('timer.infoFade') : '') + '.'
      : T('timer.info');
    $('#fadeRow').classList.toggle('hidden', !NATIVE.fade);
    if (NATIVE.fade) $('#timerFade').checked = NATIVE.fade();
  }
  function setTimer(min) {
    const d = current(); if (!d) { openSheet('dev'); return; }
    NATIVE.setTimer(d.id, min);
    vibrate(20); renderTimer(); closeSheets();
    flash(T('timer.setFlash', { left: fmtLeft(min * 60000) }));
  }
  $('#timerFade').addEventListener('change', (e) => NATIVE.setFade(e.target.checked));
  $('#timerBtn').addEventListener('click', () => { renderTimer(); renderSched(); openSheet('timer'); });
  $('#timerGrid').addEventListener('click', (e) => { const b = e.target.closest('[data-min]'); if (b) setTimer(Number(b.dataset.min)); });
  $('#timerCustom').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = Math.round(Number($('#timerMin').value));
    if (v >= 1 && v <= 720) { setTimer(v); $('#timerMin').value = ''; } else toast(T('timer.badMin'), true);
  });
  $('#timerCancel').addEventListener('click', () => { NATIVE.cancelTimer(); renderTimer(); closeSheets(); flash(T('timer.cancelled')); });
  setInterval(renderTimer, 20000);

  // ---------- Cihaz listesi ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function renderSaved() {
    const el = $('#savedList');
    if (!devices.length) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="section-label">${T('dev.saved')}</div>` + devices.map((d) => {
      const st = d.status?.state || 'disconnected';
      return `<div class="item ${d.id === currentId ? 'current' : ''}" data-id="${d.id}">
        <span class="dot ${st}"></span>
        <div class="meta"><strong>${esc(d.name)}</strong><small>${esc(TL(d.type))} · ${esc(d.host)} · ${STATE_TEXT[st] || st}</small></div>
        <button class="btn sm" data-act="edit" aria-label="${esc(T('edit.title'))}">⋯</button>
        <button class="btn sm ${d.id === currentId ? '' : 'primary'}" data-act="use">${d.id === currentId ? (st === 'connected' ? T('dev.selected') : T('dev.connect')) : T('dev.select')}</button>
      </div>`;
    }).join('');
  }
  $('#savedList').addEventListener('click', (e) => {
    const item = e.target.closest('.item'); if (!item) return;
    const id = item.dataset.id;
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'edit') return openEdit(id);
    currentId = id; store.set('currentId', id);
    renderSaved(); setPill(); applyMode(); onCurrentChanged();
    const d = current();
    if (d.status?.state !== 'connected') { pairShownFor = id; send('connect', { id }).catch((er) => toast(er.message, true)); }
    else closeSheets();
  });

  // Bulunan TV'ler. final=false: tarama sürüyor (ilk sonuçlar), "bulunamadı" yazısı gösterilmez
  let scanning = false;
  function renderFound(items, final) {
    const fresh = items.filter((i) => !i.known);
    if (!fresh.length && !final) return;
    $('#foundList').innerHTML = fresh.length
      ? `<div class="section-label">${T('dev.found')}</div>` + fresh.map((i) => `<div class="item">
          <span class="dot"></span>
          <div class="meta"><strong>${esc(i.name)}</strong><small>${esc(TL(i.type))} · ${esc(i.host)}</small></div>
          <button class="btn sm primary" data-host="${esc(i.host)}" data-type="${esc(i.type)}" data-name="${esc(i.name)}" data-uuid="${esc(i.uuid || '')}">${esc(T('dev.pair'))}</button>
        </div>`).join('')
      : `<p class="muted small" style="text-align:center">${esc(items.length ? T('dev.noneNew') : T('dev.noneFound'))}</p>`;
  }
  async function scan() {
    const btn = $('#scanBtn');
    if (btn.disabled) return;
    btn.disabled = true;
    btn.innerHTML = `<span class="spin"></span> ${esc(T('dev.searching'))}`;
    $('#foundList').innerHTML = '';
    scanning = true;
    try {
      const { items } = await send('discover', {}, 20000);
      renderFound(items, true);
    } catch (e) { toast(e.message, true); }
    scanning = false;
    btn.disabled = false;
    btn.innerHTML = `<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg> <span>${esc(T('dev.scanAgain'))}</span>`;
  }
  $('#scanBtn').addEventListener('click', scan);

  async function addDevice(host, type, name, uuid) {
    try {
      showPair({ state: 'connecting' });
      const { id } = await send('add', { host, type, name, uuid: uuid || undefined });
      currentId = id; pairShownFor = id; store.set('currentId', id);
      $('#foundList').innerHTML = '';
    } catch (e) { hidePair(); toast(e.message, true); }
  }
  $('#foundList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-host]'); if (!b) return;
    addDevice(b.dataset.host, b.dataset.type, b.dataset.name, b.dataset.uuid);
  });
  $('#manualForm').addEventListener('submit', (e) => {
    e.preventDefault();
    addDevice($('#mHost').value.trim(), $('#mType').value);
  });

  // ---------- Eşleştirme ----------
  function showPair(st) {
    const modal = $('#pairModal');
    modal.classList.add('open');
    const kind = st.pair?.kind;
    $('#pairTitle').textContent = st.state === 'pairing' ? (kind === 'confirm' ? T('pair.confirmTitle') : kind === 'psk' ? T('pair.pskTitle') : T('pair.pinTitle')) : T('pair.connecting');
    $('#pairMsg').textContent = st.pair?.message || T('pair.defaultMsg');
    const needInput = st.state === 'pairing' && (kind === 'pin' || kind === 'psk');
    $('#pinForm').classList.toggle('hidden', !needInput);
    if (needInput) {
      const pin = $('#pinInput');
      pin.value = '';
      pin.maxLength = kind === 'pin' ? 6 : 64; // Android TV: 6 hane, Philips: 4 hane
            pin.placeholder = kind === 'pin' ? '••••••' : 'PSK';
      pin.style.letterSpacing = kind === 'pin' ? '10px' : '1px';
      setTimeout(() => pin.focus(), 80);
    }
  }
  function hidePair() { $('#pairModal').classList.remove('open'); pairShownFor = null; }
  function handlePairing(m) {
    if (m.id !== pairShownFor && !(m.state === 'pairing' && m.id === currentId)) return;
    if (m.state === 'pairing' || m.state === 'connecting') { pairShownFor = m.id; showPair(m); }
    else if (m.state === 'connected') {
      if ($('#pairModal').classList.contains('open')) { hidePair(); closeSheets(); flash(T('pair.connected')); vibrate(30); }
    } else if (m.state === 'error') {
      hidePair(); toast(m.message || T('pair.error'), true);
    }
  }
  $('#pinForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pin = $('#pinInput').value.trim();
    if (!pin) return;
    try { await send('pin', { id: pairShownFor || currentId, pin }); $('#pairMsg').textContent = T('pair.verifying'); }
    catch (er) { toast(er.message, true); $('#pinInput').select(); }
  });
  $('#pairCancel').addEventListener('click', hidePair);

  // ---------- Cihaz düzenleme ----------
  let editId = null;
  function openEdit(id) {
    const d = devices.find((x) => x.id === id); if (!d) return;
    editId = id;
    $('#eName').value = d.name; $('#eMac').value = d.mac || '';
    if (NATIVE && NATIVE.pinShortcut) { $('#eNative').classList.remove('hidden'); $('#eNotif').checked = NATIVE.notificationEnabled(); }
    $('#editModal').classList.add('open');
  }
  const closeEdit = () => $('#editModal').classList.remove('open');
  $('#editForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('#eName').value.trim(); const mac = $('#eMac').value.trim();
    if (name) await send('rename', { id: editId, name }).catch(() => {});
    await send('setMac', { id: editId, mac: mac || null }).catch(() => {});
    closeEdit(); flash(T('edit.saved'));
  });
  $('#eCancel').addEventListener('click', closeEdit);
  function loadDiag() {
    $('#diagText').value = T('loading');
    send('diag').then((r) => { $('#diagText').value = r.text || T('diag.empty'); const t = $('#diagText'); t.scrollTop = t.scrollHeight; })
      .catch((e) => { $('#diagText').value = e.message; });
  }
  $('#eDiag').addEventListener('click', () => { closeEdit(); $('#diagModal').classList.add('open'); loadDiag(); });
  $('#diagRefresh').addEventListener('click', loadDiag);
  $('#diagClose').addEventListener('click', () => $('#diagModal').classList.remove('open'));
  $('#diagCopy').addEventListener('click', () => {
    const t = $('#diagText'); t.focus(); t.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* yok */ }
    if (!ok && navigator.clipboard) navigator.clipboard.writeText(t.value).then(() => flash(T('diag.copied')), () => toast(T('diag.copyFail'), true));
    else if (ok) flash(T('diag.copied'));
    t.blur();
  });
  $('#eUnpair').addEventListener('click', async () => {
    await send('unpair', { id: editId }).catch((er) => toast(er.message, true));
    closeEdit(); toast(T('edit.unpaired'));
  });
  $('#eDelete').addEventListener('click', async () => {
    if (!confirm(T('edit.confirmDel'))) return;
    await send('remove', { id: editId }).catch(() => {});
    closeEdit();
  });

  // ---------- Fiziksel klavye kısayolları (PC) ----------
  const SHORTCUTS = {
    ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', Enter: 'OK',
    Escape: 'BACK', Backspace: 'BACK', Home: 'HOME', h: 'HOME', '+': 'VOL_UP', '=': 'VOL_UP', '-': 'VOL_DOWN',
    m: 'MUTE', ' ': 'PLAY_PAUSE', PageUp: 'CH_UP', PageDown: 'CH_DOWN', AudioVolumeUp: 'VOL_UP',
    AudioVolumeDown: 'VOL_DOWN', AudioVolumeMute: 'MUTE', MediaPlayPause: 'PLAY_PAUSE',
  };
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return;
    if ($('.modal.open')) return;
    if (sheetOpen('dev')) { if (e.key === 'Escape') closeSheets(); return; }
    if (sheetOpen('kbd')) { // panel açık ama odak kaçmışsa yazıyı kutuya yönlendir
      if (e.key === 'Escape') { closeSheets(); return; }
      if (e.key.length === 1) { e.preventDefault(); openKeyboard(e.key); }
      else kbd.focus();
      return;
    }
    const k = SHORTCUTS[e.key] || SHORTCUTS[e.key.toLowerCase?.()];
    if (e.key === 't' || e.key === 'T') { e.preventDefault(); openKeyboard(); return; }
    if (k && !(e.key.length === 1 && /[a-zçğıöşü]/i.test(e.key) && !['h', 'm'].includes(e.key.toLowerCase()))) {
      e.preventDefault(); pressKey(k); return;
    }
    // Herhangi bir harf/rakam: yazma modunu aç ve harfi aktar
    if (e.key.length === 1 && /\S/.test(e.key)) { e.preventDefault(); openKeyboard(e.key); }
  });

  // ---------- Toast ----------
  let toastT;
  function toast(msg, err) {
    const t = $('#toast');
    t.textContent = msg; t.className = 'toast show' + (err ? ' err' : '');
    clearTimeout(toastT); toastT = setTimeout(() => { t.className = 'toast' + (err ? ' err' : ''); }, err ? Math.max(4000, String(msg).length * 70) : 1800);
  }

  // Ekranı açık tut (destekleyen tarayıcılarda)
  // Ekranı açık tutma: uygulamada yerel ayar (son dokunuştan sonra süre), tarayıcıda Wake Lock
  if (NATIVE && NATIVE.touch) {
    let lastTouch = 0;
    document.addEventListener('pointerdown', () => { const n = Date.now(); if (n - lastTouch > 5000) { lastTouch = n; NATIVE.touch(); } }, true);
  } else {
    const wake = async () => { try { await navigator.wakeLock?.request('screen'); } catch { /* yok */ } };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });
    wake();
  }

  // ---------- Uygulama ayarları ----------
  // ---------- Kurulum rehberi ----------
  function openGuide(type) {
    openSheet('guide');
    $$('.guide-sec').forEach((s) => { s.classList.remove('hl'); });
    const sec = type && document.querySelector(`.guide-sec[data-g="${type}"]`);
    if (sec) {
      sec.open = true; sec.classList.add('hl');
      setTimeout(() => sec.scrollIntoView({ behavior: 'smooth', block: 'start' }), 260);
    }
  }
  $('#guideBtn').addEventListener('click', () => openGuide(current()?.type));
  $('#pairHelp').addEventListener('click', () => {
    const d = devices.find((x) => x.id === (pairShownFor || currentId));
    hidePair(); openGuide(d?.type);
  });
  // İlk açılış: henüz TV yoksa rehberi bir kez göster
  if (!store.get('guideSeen', false)) {
    store.set('guideSeen', true);
    setTimeout(() => { if (!devices.length) openGuide(); }, 900);
  }

  function openAppSettings() {
    const native = Boolean(NATIVE && NATIVE.setAwake);
    $$('.native-setting').forEach((el) => el.classList.toggle('hidden', !native));
    if (native) { $('#setAwake').value = String(NATIVE.awake()); $('#setVolKeys').checked = NATIVE.volumeKeys(); }
    $('#setHaptics').checked = store.get('haptics', true);
    renderLangSelect();
    $('#setModal').classList.add('open');
  }
  $('#appSettingsBtn').addEventListener('click', openAppSettings);
  $('#topSettingsBtn').addEventListener('click', () => { closeSheets(); vibrate(); openAppSettings(); });
  $('#setAwake').addEventListener('change', (e) => NATIVE.setAwake(Number(e.target.value)));
  $('#setVolKeys').addEventListener('change', (e) => NATIVE.setVolumeKeys(e.target.checked));
  $('#setHaptics').addEventListener('change', (e) => store.set('haptics', e.target.checked));
  $('#setClose').addEventListener('click', () => $('#setModal').classList.remove('open'));
  function renderLangSelect() {
    $('#setLang').innerHTML = window.i18n.options().map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('');
    $('#setLang').value = window.i18n.choice;
  }
  $('#setLang').addEventListener('change', (e) => {
    window.i18n.setLang(e.target.value);
    // Dinamik metinleri yeni dilde yeniden çiz
    renderLangSelect(); setPill(); renderSaved(); applyMode(); renderVol(); renderTimer(); renderScenarios(); renderSched();
    $('#syncState').textContent = T('sync.live');
    vibrate(15);
  });

  if (!NATIVE && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

  // Android: geri tuşu açık paneli kapatır; telefonun ses tuşları TV'nin sesini değiştirir
  window.__back = () => {
    const modal = document.querySelector('.modal.open');
    if (modal) { modal.classList.remove('open'); pairShownFor = null; return true; }
    if (document.querySelector('.sheet.open')) { closeSheets(); return true; }
    return false;
  };
  window.__hwkey = (k) => pressKey(k);
  window.__resume = () => { setPill(); renderTimer(); };
  renderTimer();
  applyMode();
  connectWs();
})();
