// Akıllı Kumanda — dil desteği
// Dil dosyaları (i18n/*.js) şu yapıda: I18N.xx = { name, ui: {anahtar: metin}, guide: 'HTML', native: [[türkçeŞablon, çeviri], ...], frag: [[türkçe, çeviri], ...] }
// Varsayılan dil telefonun dilidir; kullanıcı Uygulama ayarları → Dil'den değiştirebilir.
(function () {
  'use strict';
  const I18N = window.I18N || {};
  const ORDER = ['tr', 'en', 'de', 'fr', 'es', 'ru'];
  const LANGS = ORDER.filter((c) => I18N[c]);
  const FALLBACK = 'en';
  const KEY = 'lang';
  const NATIVE = window.AndroidBridge;

  function readSaved() { try { const v = localStorage.getItem(KEY); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function writeSaved(v) { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch (e) { /* yok */ } }

  /** Telefonun dili (desteklenmiyorsa İngilizce) */
  function systemLang() {
    const cands = [];
    try { if (NATIVE && NATIVE.systemLang) cands.push(NATIVE.systemLang()); } catch (e) { /* yok */ }
    (navigator.languages || []).forEach((l) => cands.push(l));
    if (navigator.language) cands.push(navigator.language);
    for (const c of cands) { const k = String(c || '').toLowerCase().slice(0, 2); if (LANGS.includes(k)) return k; }
    return FALLBACK;
  }

  let LANG = readSaved() || 'auto';
  let effective = LANG === 'auto' ? systemLang() : LANG;
  if (!I18N[effective]) effective = FALLBACK;

  function dict(lang) { return (I18N[lang] && I18N[lang].ui) || {}; }

  /** Çeviri: t('anahtar', {degisken: deger}) */
  function t(key, vars) {
    let s = dict(effective)[key];
    if (s === undefined) s = dict(FALLBACK)[key];
    if (s === undefined) s = dict('tr')[key];
    if (s === undefined) s = key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined && vars[k] !== null ? vars[k] : m));
    return s;
  }

  // ---- Uygulamanın Java tarafından gelen (Türkçe) mesajların çevirisi ----
  const reCache = {};
  function compile(lang) {
    if (reCache[lang]) return reCache[lang];
    const list = ((I18N[lang] && I18N[lang].native) || []).map(([tpl, out]) => {
      const esc = tpl.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%s/g, '([\\s\\S]+?)');
      return [new RegExp('^' + esc + '$'), out];
    });
    return (reCache[lang] = list);
  }
  function frags(msg, lang) {
    for (const [a, b] of (I18N[lang] && I18N[lang].frag) || []) msg = msg.split(a).join(b);
    return msg;
  }
  function tn(msg, depth) {
    if (msg === undefined || msg === null || effective === 'tr') return msg;
    msg = String(msg).trim(); // Java bazen sonda boşluk bırakır
    if ((depth || 0) > 3) return frags(msg, effective);
    for (const [re, out] of compile(effective)) {
      const m = msg.match(re);
      if (m) { let i = 0; return out.replace(/%s/g, () => tn(m[++i], (depth || 0) + 1)); }
    }
    return frags(msg, effective);
  }

  /** Sayfadaki data-i18n* öğelerini seçili dile göre yazar */
  function apply(root) {
    root = root || document;
    root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
    root.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.setAttribute('placeholder', t(el.dataset.i18nPh)); });
    root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    document.documentElement.lang = effective;
    document.title = t('app.name');
    const g = document.getElementById('guideBody');
    if (g) g.innerHTML = (I18N[effective] && I18N[effective].guide) || (I18N.tr && I18N.tr.guide) || '';
  }

  function setLang(code) {
    LANG = code || 'auto';
    writeSaved(LANG === 'auto' ? null : LANG);
    effective = LANG === 'auto' ? systemLang() : LANG;
    if (!I18N[effective]) effective = FALLBACK;
    try { if (NATIVE && NATIVE.setLang) NATIVE.setLang(effective); } catch (e) { /* yok */ }
    apply();
  }

  /** Dil seçim listesi: [['auto', 'Telefonun dili (Türkçe)'], ['tr', 'Türkçe'], ...] */
  function options() {
    const sys = systemLang();
    return [['auto', t('set.langAuto', { lang: I18N[sys] ? I18N[sys].name : sys })]].concat(LANGS.map((c) => [c, I18N[c].name]));
  }

  window.i18n = {
    t, tn, apply, setLang, options,
    get lang() { return effective; },
    get choice() { return LANG; },
    locale() { return (I18N[effective] && I18N[effective].locale) || effective; },
  };
  try { if (NATIVE && NATIVE.setLang) NATIVE.setLang(effective); } catch (e) { /* yok */ }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => apply());
  else apply();
}());
