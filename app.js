(function () {
  'use strict';
  var RZ = window.RZ, ar = RZ.ar, iso = RZ.iso, dateText = RZ.dateText;
  var state = RZ.state, save = RZ.save, marks = RZ.marks, today = RZ.today, todayKey = RZ.todayKey;
  var WSHORT = RZ.WSHORT, GMONTHS = RZ.GMONTHS, GDAYS = RZ.GDAYS;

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

  /* ---------- vision board ---------- */
  var boardBtn = document.getElementById('boardBtn'), lb = document.getElementById('lb');
  if (boardBtn && lb) {
    function closeLb() { lb.hidden = true; document.body.classList.remove('lb-open'); }
    boardBtn.addEventListener('click', function () {
      lb.hidden = false; document.body.classList.add('lb-open'); lb.scrollTop = 0;
    });
    lb.addEventListener('click', closeLb);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLb(); });
  }

  /* ---------- roll over at midnight, offline cache ---------- */
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && iso(new Date()) !== todayKey) location.reload();
  });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
