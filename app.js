(function () {
  'use strict';
  var RZ = window.RZ, ar = RZ.ar, iso = RZ.iso, dateText = RZ.dateText;
  var state = RZ.state, save = RZ.save, marks = RZ.marks, today = RZ.today, todayKey = RZ.todayKey;
  var WSHORT = RZ.WSHORT, GMONTHS = RZ.GMONTHS, GDAYS = RZ.GDAYS;

  var el = document.getElementById('date');
  var dprev = document.getElementById('dprev');
  var dnext = document.getElementById('dnext');
  var dchip = document.getElementById('dchip');
  var dlabel = document.getElementById('dlabel');
  var calpop = document.getElementById('calpop');
  var calMonth = null;
  var viewKey = todayKey;
  function keyToDate(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function shiftKey(k, n) { var d = keyToDate(k); d.setDate(d.getDate() + n); return iso(d); }
  function setView(k) {
    if (!k) k = todayKey;
    if (k > todayKey) k = todayKey;
    viewKey = k;
    if (RZ.setView) RZ.setView(k);
    if (el) el.textContent = dateText(keyToDate(k));
    if (dlabel) {
      var dd = keyToDate(k), short = WSHORT[dd.getDay()] + ' ' + ar(dd.getDate()) + ' ' + GMONTHS[dd.getMonth()];
      dlabel.textContent = k === todayKey ? 'اليوم' : (k === shiftKey(todayKey, -1) ? 'أمس' : short);
    }
    if (!calpop || calpop.hidden) { /* closed: nothing to redraw */ }
    else { calMonth = keyToDate(k); calMonth.setDate(1); renderCal(); }
    if (dnext) dnext.disabled = (k >= todayKey);
    applyMarks();
  }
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

    /* ---------- بنودها: تشيل أي بند أو تضيف بند جديد ---------- */
    function mkRow(k, t) {
      var li = document.createElement('li');
      li.className = 'row';
      li.setAttribute('data-h', k);
      var lbl = document.createElement('span');
      lbl.className = 'lbl'; lbl.textContent = t;
      var exc = document.createElement('button');
      exc.type = 'button'; exc.className = 'exc'; exc.setAttribute('aria-pressed', 'false');
      exc.setAttribute('aria-label', 'عذر شرعي'); exc.textContent = 'ع';
      var cb = document.createElement('button');
      cb.type = 'button'; cb.className = 'cb'; cb.setAttribute('aria-pressed', 'false'); cb.setAttribute('aria-label', 'تم');
      cb.appendChild(document.createElement('i'));
      li.appendChild(lbl); li.appendChild(exc); li.appendChild(cb);
      return li;
    }
    function addDel(row) {
      if (row.querySelector('.rowdel')) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'rowdel';
      b.setAttribute('aria-label', 'حذف البند'); b.textContent = '✕';
      row.insertBefore(b, row.firstChild);
    }
    function paintRow(row, v) {
      row.classList.toggle('is-done', v === 'd');
      row.classList.toggle('is-excused', v === 'e');
      var cb = row.querySelector('.cb'), ex = row.querySelector('.exc');
      if (cb) cb.setAttribute('aria-pressed', v === 'd' ? 'true' : 'false');
      if (ex) ex.setAttribute('aria-pressed', v === 'e' ? 'true' : 'false');
    }
    function builtinList(a) {
      var out = [], d = window.ROZNAMA && window.ROZNAMA.aspects[+a];
      if (d) d.sections.forEach(function (s) { s.habits.forEach(function (h) { out.push({ k: h.k, t: h.t }); }); });
      return out;
    }

    aspects.forEach(function (block) {
      var a = block.getAttribute('data-a');
      var body = block.querySelector('.body');
      var m = marks();

      [].slice.call(block.querySelectorAll('.row')).forEach(function (row) {
        if (RZ.isHidden(row.getAttribute('data-h'))) { row.remove(); return; }
        addDel(row);
      });

      var sec = document.createElement('div');
      sec.className = 'sec sec-own';
      var ul = document.createElement('ul');
      ul.className = 'rows';
      sec.appendChild(ul);
      body.appendChild(sec);
      RZ.customOf(a).forEach(function (it) {
        var r = mkRow(it.k, it.t);
        addDel(r);
        paintRow(r, m[it.k]);
        ul.appendChild(r);
      });

      var foot = document.createElement('div');
      foot.className = 'own-foot';
      var addBtn = document.createElement('button');
      addBtn.type = 'button'; addBtn.className = 'additem'; addBtn.textContent = '+ بند';
      foot.appendChild(addBtn);
      var res = document.createElement('button');
      res.type = 'button'; res.className = 'restore'; res.hidden = true;
      foot.appendChild(res);
      body.appendChild(foot);

      function refreshRestore() {
        var n = builtinList(a).filter(function (h) { return RZ.isHidden(h.k); }).length;
        res.hidden = !n;
        res.textContent = 'رجّع المحذوف (' + ar(n) + ')';
      }
      refreshRestore();

      addBtn.addEventListener('click', function () {
        var open = body.querySelector('.own-form');
        if (open) { open.remove(); return; }
        var f = document.createElement('div');
        f.className = 'form own-form';
        var inp = document.createElement('input');
        inp.type = 'text'; inp.placeholder = 'اسم البند الجديد';
        var row2 = document.createElement('div');
        row2.className = 'row2';
        var ok = document.createElement('button'); ok.type = 'button'; ok.className = 'save'; ok.textContent = 'أضيفي';
        var no = document.createElement('button'); no.type = 'button'; no.className = 'cancel'; no.textContent = 'إلغاء';
        row2.appendChild(ok); row2.appendChild(no);
        f.appendChild(inp); f.appendChild(row2);
        body.insertBefore(f, foot);
        inp.focus();
        no.addEventListener('click', function () { f.remove(); });
        function commit() {
          var name = inp.value.trim();
          if (!name) { inp.focus(); return; }
          var it = { k: RZ.newKey(), t: name };
          RZ.customOf(a).push(it);
          save();
          var r = mkRow(it.k, it.t);
          addDel(r);
          ul.appendChild(r);
          f.remove();
          paint(block);
        }
        ok.addEventListener('click', commit);
        inp.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter') { ev.preventDefault(); commit(); }
        });
      });

      res.addEventListener('click', function () {
        var list = builtinList(a);
        list.forEach(function (h, idx) {
          if (!RZ.isHidden(h.k)) return;
          delete state.hidden[h.k];
          var row = mkRow(h.k, h.t);
          addDel(row);
          paintRow(row, marks()[h.k]);
          var after = null;
          for (var j = idx + 1; j < list.length; j++) {
            var el2 = block.querySelector('.row[data-h="' + list[j].k + '"]');
            if (el2) { after = el2; break; }
          }
          if (after) { after.parentNode.insertBefore(row, after); }
          else {
            var uls = block.querySelectorAll('.sec:not(.sec-own) > .rows');
            var lastUl = uls[uls.length - 1];
            if (lastUl) lastUl.appendChild(row); else ul.appendChild(row);
          }
        });
        save();
        refreshRestore();
        paint(block);
      });

      block.addEventListener('click', function (ev) {
        var del = ev.target.closest('.rowdel');
        if (!del) return;
        var row = del.closest('.row');
        if (!row) return;
        var k = row.getAttribute('data-h');
        var lbl = row.querySelector('.lbl');
        var name = lbl ? lbl.textContent : '';
        if (!window.confirm('تحذفي «' + name + '»؟')) return;
        var arr = RZ.customOf(a), idx = -1;
        arr.forEach(function (it, i) { if (it.k === k) idx = i; });
        if (idx > -1) arr.splice(idx, 1); else state.hidden[k] = 1;
        save();
        row.remove();
        refreshRestore();
        paint(block);
      });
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
      var q = viewKey === todayKey ? 'تصفير علامات النهاردة كلها؟' : 'تصفير علامات اليوم ده كله؟';
      if (window.confirm(q)) {
        state.days[viewKey] = {};
        save();
        applyMarks();
      }
    });

    if (dprev) dprev.addEventListener('click', function () { setView(shiftKey(viewKey, -1)); });
    if (dnext) dnext.addEventListener('click', function () { setView(shiftKey(viewKey, 1)); });

    /* ---------- small calendar ---------- */
    function renderCal() {
      var base = calMonth || keyToDate(viewKey);
      var y = base.getFullYear(), m = base.getMonth();
      var startDow = (new Date(y, m, 1).getDay() + 1) % 7;      /* week starts Saturday */
      var dim = new Date(y, m + 1, 0).getDate();
      var h = '<div class="cal-head"><button type="button" class="cal-nav" data-cal="prev" aria-label="الشهر السابق">›</button>' +
              '<span class="cal-title">' + GMONTHS[m] + ' ' + ar(y) + '</span>' +
              '<button type="button" class="cal-nav" data-cal="next" aria-label="الشهر التالي">‹</button></div>' +
              '<div class="cal-grid cal-dow">' + ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>' +
              '<div class="cal-grid">';
      for (var i = 0; i < startDow; i++) h += '<span></span>';
      for (var d = 1; d <= dim; d++) {
        var k = iso(new Date(y, m, d));
        var cls = 'cal-day' + (k === viewKey ? ' is-sel' : '') + (k === todayKey ? ' is-today' : '');
        var has = state.days[k] && Object.keys(state.days[k]).length;
        h += '<button type="button" class="' + cls + '" data-day="' + k + '"' + (k > todayKey ? ' disabled' : '') + '>' + ar(d) + (has ? '<i class="cal-dot"></i>' : '') + '</button>';
      }
      h += '</div>';
      calpop.innerHTML = h;
    }
    function openCal() {
      calMonth = keyToDate(viewKey); calMonth.setDate(1);
      renderCal(); calpop.hidden = false;
      if (dchip) dchip.setAttribute('aria-expanded', 'true');
    }
    function closeCal() {
      calpop.hidden = true;
      if (dchip) dchip.setAttribute('aria-expanded', 'false');
    }
    if (dchip) dchip.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (calpop.hidden) openCal(); else closeCal();
    });
    if (calpop) {
      calpop.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var nav = ev.target.closest('[data-cal]'), day = ev.target.closest('[data-day]');
        if (nav) {
          calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + (nav.getAttribute('data-cal') === 'next' ? 1 : -1), 1);
          renderCal();
        } else if (day) {
          setView(day.getAttribute('data-day'));
          closeCal();
        }
      });
      document.addEventListener('click', function () { if (!calpop.hidden) closeCal(); });
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !calpop.hidden) closeCal(); });
    }

    var fromHash = (location.hash || '').replace('#', '');
    if (/^\d{4}-\d{2}-\d{2}$/.test(fromHash) && fromHash <= todayKey) setView(fromHash);
    else setView(todayKey);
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
      data[ai].sections.forEach(function (s) {
        s.habits.forEach(function (h) { if (!RZ.isHidden(h.k)) keys.push(h.k); });
      });
      RZ.customOf(ai).forEach(function (h) { keys.push(h.k); });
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
