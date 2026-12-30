(function () {
  'use strict';
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[+d]; }); }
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
    try { var s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (s && s.days) return s; } catch (e) {}
    return { days: {} };
  }
  var state = load();
  var today = new Date();
  var todayKey = iso(today);
  if (!state.days[todayKey]) state.days[todayKey] = {};
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function marks() { return state.days[todayKey]; }

  var el = document.getElementById('date');
  if (el) el.textContent = dateText(today);

  /* ---------- today page ---------- */
  var main = document.getElementById('main');
  var aspects = [].slice.call(document.querySelectorAll('.aspect'));

  function pctOf(rows) {
    var total = rows.length, done = 0, exc = 0;
    rows.forEach(function (r) {
      if (r.classList.contains('is-done')) done++;
      else if (r.classList.contains('is-excused')) exc++;
    });
    var count = Math.max(total - exc, 0);
    return { done: done, exc: exc, total: total, count: count, pct: count ? Math.round(done / count * 100) : 0 };
  }
  function paint(block) {
    var rows = [].slice.call(block.querySelectorAll('.row'));
    var s = pctOf(rows);
    var pct = block.querySelector('.pct'), fill = block.querySelector('.fill');
    if (pct) pct.textContent = ar(s.pct) + '٪';
    if (fill) fill.style.width = s.pct + '%';
    return s;
  }

  function applyMarks() {
    var m = marks();
    aspects.forEach(function (block) {
      [].slice.call(block.querySelectorAll('.row')).forEach(function (row) {
        var v = m[row.getAttribute('data-h')];
        row.classList.toggle('is-done', v === 'd');
        row.classList.toggle('is-excused', v === 'e');
        var cb = row.querySelector('.cb'), ex = row.querySelector('.exc');
        if (cb) cb.setAttribute('aria-pressed', v === 'd' ? 'true' : 'false');
        if (ex) ex.setAttribute('aria-pressed', v === 'e' ? 'true' : 'false');
      });
      paint(block);
    });
  }

  if (aspects.length && main) {
    main.addEventListener('click', function (ev) {
      var cb = ev.target.closest('.cb'), ex = ev.target.closest('.exc');
      if (!cb && !ex) return;
      var row = (cb || ex).closest('.row');
      var key = row.getAttribute('data-h');
      var m = marks();
      if (cb) {
        if (m[key] === 'd') delete m[key]; else m[key] = 'd';
      } else {
        if (m[key] === 'e') delete m[key]; else m[key] = 'e';
      }
      save();
      var block = row.closest('.aspect');
      var v = m[key];
      row.classList.toggle('is-done', v === 'd');
      row.classList.toggle('is-excused', v === 'e');
      cb && cb.setAttribute('aria-pressed', v === 'd' ? 'true' : 'false');
      ex && ex.setAttribute('aria-pressed', v === 'e' ? 'true' : 'false');
      paint(block);
    });

    /* fold */
    var folds = {};
    try { folds = JSON.parse(localStorage.getItem(FOLD) || '{}'); } catch (e) { folds = {}; }
    aspects.forEach(function (block, i) {
      var btn = block.querySelector('.fold');
      if (folds[i]) { block.classList.add('is-folded'); btn.setAttribute('aria-expanded', 'false'); }
      btn.addEventListener('click', function () {
        var folded = block.classList.toggle('is-folded');
        btn.setAttribute('aria-expanded', folded ? 'false' : 'true');
        folds[i] = folded;
        try { localStorage.setItem(FOLD, JSON.stringify(folds)); } catch (e) {}
      });
    });

    /* reset today */
    var reset = document.getElementById('reset');
    if (reset) reset.addEventListener('click', function () {
      if (!Object.keys(marks()).length) return;
      if (window.confirm('تصفير علامات النهاردة كلها؟')) {
        state.days[todayKey] = {};
        save();
        applyMarks();
      }
    });

    applyMarks();
  }

  /* ---------- progress page ---------- */
  var pcards = [].slice.call(document.querySelectorAll('.pcard'));
  if (pcards.length) {
    var data = window.ROZNAMA.aspects;
    var days = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      days.push(d);
    }
    pcards.forEach(function (card) {
      var ai = +card.getAttribute('data-a');
      var keys = [];
      data[ai].sections.forEach(function (s) { s.habits.forEach(function (h) { keys.push(h.k); }); });
      var m = marks(), done = 0, exc = 0;
      keys.forEach(function (k) { if (m[k] === 'd') done++; else if (m[k] === 'e') exc++; });
      var count = Math.max(keys.length - exc, 0);
      var pct = count ? Math.round(done / count * 100) : 0;
      card.querySelector('.pct').textContent = ar(pct) + '٪';
      card.querySelector('.fill').style.width = pct + '%';

      var week = card.querySelector('[data-week]');
      var vals = [], sum = 0, seen = 0;
      days.forEach(function (d, di) {
        var mk = state.days[iso(d)] || {};
        var dn = 0, ex = 0;
        keys.forEach(function (k) { if (mk[k] === 'd') dn++; else if (mk[k] === 'e') ex++; });
        var c = Math.max(keys.length - ex, 0);
        var p = c ? Math.round(dn / c * 100) : 0;
        var has = Object.keys(mk).some(function (k) { return keys.indexOf(k) > -1; });
        if (has) { sum += p; seen++; }
        vals.push(p);

        var cell = document.createElement('div');
        cell.className = 'day' + (di === days.length - 1 ? ' is-today' : '');
        var col = document.createElement('div');
        col.className = 'col';
        var fill = document.createElement('i');
        fill.style.height = (has ? Math.max(p, 3) : 0) + '%';
        col.appendChild(fill);
        var wd = document.createElement('span');
        wd.className = 'wd';
        wd.textContent = WSHORT[d.getDay()];
        cell.appendChild(col);
        cell.appendChild(wd);
        week.appendChild(cell);
      });
      var avgEl = card.querySelector('.avg');
      avgEl.textContent = '';
      if (seen) {
        avgEl.appendChild(document.createTextNode('متوسط آخر ٧ أيام · '));
        var numEl = document.createElement('bdi');
        numEl.className = 'num';
        numEl.setAttribute('dir', 'ltr');
        numEl.textContent = ar(Math.round(sum / seen)) + '٪';
        avgEl.appendChild(numEl);
      } else {
        avgEl.textContent = 'لسه مفيش أيام مسجلة';
      }
    });
  }

  /* ---------- roll over at midnight, offline cache ---------- */
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && iso(new Date()) !== todayKey) location.reload();
  });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
