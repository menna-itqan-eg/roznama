(function () {
  'use strict';
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[+d]; }); }
  function unAr(s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (c) { return String(AR.indexOf(c)); }); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  /* ---------- Hijri (month starts anchored to the planner sheet: 1 Rajab 1448 = 2026-12-10) ---------- */
  var HMONTHS = ['محرم', 'صفر', 'ربيع أول', 'ربيع آخر', 'جمادى أولى', 'جمادى آخرة',
                 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  var LEN = {
    1446: [30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29],
    1447: [30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29],
    1448: [30, 29, 30, 29, 30, 29, 30, 30, 29, 30, 29, 30],
    1449: [29, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29],
    1450: [30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29],
    1451: [30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29]
  };
  function lenOf(y, m) { var a = LEN[y]; return (a && a[m - 1]) || 29; }
  var DAY = 86400000;
  var starts = [];
  (function build() {
    var y = 1448, m = 7, t = Date.UTC(2026, 11, 10);       // 1 Rajab 1448
    starts.push({ t: t, y: y, m: m });
    var cy = y, cm = m, ct = t, i, len;
    for (i = 0; i < 36; i++) {                              // forward
      len = lenOf(cy, cm);
      ct += len * DAY; cm += 1; if (cm > 12) { cm = 1; cy += 1; }
      starts.push({ t: ct, y: cy, m: cm });
    }
    cy = y; cm = m; ct = t;
    for (i = 0; i < 24; i++) {                              // backward
      cm -= 1; if (cm < 1) { cm = 12; cy -= 1; }
      len = lenOf(cy, cm);
      ct -= len * DAY;
      starts.push({ t: ct, y: cy, m: cm });
    }
    starts.sort(function (a, b) { return a.t - b.t; });
  })();
  function hijri(d) {
    var t = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    var lo = 0, hi = starts.length - 1, best = 0;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (starts[mid].t <= t) { best = mid; lo = mid + 1; } else { hi = mid - 1; }
    }
    var s = starts[best];
    return { d: Math.round((t - s.t) / DAY) + 1, m: s.m, y: s.y };
  }

  var GDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var GMONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var WSHORT = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

  function dateText(d) {
    var h = hijri(d);
    return GDAYS[d.getDay()] + ' ' + ar(d.getDate()) + ' ' + GMONTHS[d.getMonth()] + ' ' + ar(d.getFullYear()) +
      ' · ' + ar(h.d) + ' ' + HMONTHS[h.m - 1] + ' ' + ar(h.y) + 'هـ';
  }

  /* ---------- storage ---------- */
  var KEY = 'roznama.v1', FOLD = 'roznama.fold';
  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') s = {};
    s.days = s.days || {}; s.money = s.money || {}; s.khatma = s.khatma || {};
    s.lists = s.lists || {}; s.trips = s.trips || []; s.courses = s.courses || {};
    s.custom = s.custom || {}; s.hidden = s.hidden || {};
    return s;
  }
  var state = load();
  var today = new Date();
  var todayKey = iso(today);
  if (!state.days[todayKey]) state.days[todayKey] = {};
  var viewKey = todayKey;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function marks() { if (!state.days[viewKey]) state.days[viewKey] = {}; return state.days[viewKey]; }
  function setView(k) { viewKey = k; if (!state.days[k]) state.days[k] = {}; }
  function getView() { return viewKey; }

  /* ---------- typing: accept latin digits from the keyboard, always show arabic ---------- */
  var TSEL = 'input[type=text],input[type=tel],input[type=search],input:not([type]),textarea';
  document.addEventListener('input', function (ev) {
    var el = ev.target;
    if (!el || !el.matches || !el.matches(TSEL)) return;
    if (el.getAttribute('dir') === 'ltr') return;
    var v = el.value, s = v.replace(/\d/g, function (d) { return AR[+d]; });
    if (s === v) return;
    var p = null;
    try { p = el.selectionStart; } catch (e) { p = null; }
    el.value = s;
    if (p != null) { try { el.setSelectionRange(p, p); } catch (e) {} }
  }, true);

  /* ---------- بنودها: بنود تضيفها أو تشيلها بنفسها ---------- */
  function customOf(a) {
    var k = String(a);
    if (!state.custom[k]) state.custom[k] = [];
    return state.custom[k];
  }
  function isHidden(k) { return !!state.hidden[k]; }
  function newKey() { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

  /* ---------- تاب التقويم في التاب بار في كل الصفحات ---------- */
  (function () {
    var nav = document.querySelector('.tabs');
    if (!nav || nav.querySelector('a[href="calendar.html"]')) return;
    var a = document.createElement('a');
    a.className = 'tab';
    a.href = 'calendar.html';
    a.textContent = 'التقويم';
    var first = nav.querySelector('a[href="index.html"]');
    if (first && first.parentNode) first.parentNode.insertBefore(a, first.nextSibling);
    else nav.appendChild(a);
  })();

  window.RZ = {
    ar: ar, unAr: unAr, pad: pad, iso: iso, dateText: dateText, hijri: hijri,
    state: state, save: save, marks: marks, today: today, todayKey: todayKey, setView: setView, getView: getView,
    customOf: customOf, isHidden: isHidden, newKey: newKey,
    GDAYS: GDAYS, GMONTHS: GMONTHS, WSHORT: WSHORT, HMONTHS: HMONTHS
  };
})();
