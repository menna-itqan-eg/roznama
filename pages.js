(function () {
  'use strict';
  var RZ = window.RZ, ar = RZ.ar, save = RZ.save, state = RZ.state;
  var MONTHS = RZ.GMONTHS;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function ce(t, c, txt) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }
  var unAr = RZ.unAr;
  function num(v) { var n = parseFloat(unAr(v).replace(/[^\d.\-]/g, '')); return isFinite(n) ? n : 0; }
  function money(n) { return ar(Math.round(n || 0)); }
  function pctTxt(n) { return ar(Math.round(n)) + '٪'; }
  function dfmt(d) { return ar(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ' ' + ar(d.getFullYear()); }

  /* ================================================================ money */
  var moneyEl = $('#money');
  if (moneyEl) {
    var CATS = ['أكل وشرب', 'مواصلات', 'دراسة وكتب', 'خروجات', 'عناية شخصية', 'صدقة', 'أخرى'];
    var YEAR = 2027;
    state.money = state.money || {};
    state.exp = state.exp || [];
    if (typeof state.money.open !== 'number') state.money.open = 0;
    function amt(n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    function pct(n) { return Math.round(n) + '%'; }
    function esc2(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
    function mm(m) {
      state.money[m] = state.money[m] || { i: 0 };
      return state.money[m];
    }

    /* أول مرة: أي أرقام قديمة تتحول بنود مصروف، وأول السنة رصيد مرحّل ومصروف صدقة */
    if (!state.moneySeed) {
      MONTHS.forEach(function (m, mi) {
        var s = state.money[m]; if (!s) return;
        var cats = 0;
        if (s.c) Object.keys(s.c).forEach(function (cat) {
          var v = num(s.c[cat]); if (!v) return;
          cats += v;
          state.exp.push({ id: uid(), d: RZ.iso(new Date(YEAR, mi, 1)), a: v, c: cat, n: 'مسجل قبل' });
        });
        var tot = num(s.e);
        if (tot > cats) state.exp.push({ id: uid(), d: RZ.iso(new Date(YEAR, mi, 1)), a: tot - cats, c: 'أخرى', n: 'مسجل قبل' });
        else if (!cats && tot) state.exp.push({ id: uid(), d: RZ.iso(new Date(YEAR, mi, 1)), a: tot, c: 'أخرى', n: 'مسجل قبل' });
        s.c = {}; s.e = 0;
      });
      if (!state.exp.length) {
        state.money.open = 1500;
        state.exp.push({ id: uid(), d: '2027-01-01', a: 105, c: 'صدقة', n: '' });
      }
      state.moneySeed = 1;
      save();
    }

    var sel = MONTHS[new Date().getMonth()];
    var selCat = 'أخرى';
    var expDay = RZ.iso(new Date());

    function miOf(m) { return MONTHS.indexOf(m); }
    function expOf(mi) {
      return state.exp.filter(function (e) {
        var p = String(e.d).split('-');
        return (+p[1] - 1) === mi;
      });
    }
    function sumOf(list) { var t = 0; list.forEach(function (e) { t += num(e.a); }); return t; }
    function dayTxt(k) {
      var p = k.split('-');
      var d = new Date(+p[0], +p[1] - 1, +p[2]);
      var h = RZ.hijri(d);
      return RZ.WSHORT[d.getDay()] + ' ' + ar(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ' · ' + ar(h.d) + ' ' + RZ.HMONTHS[h.m - 1];
    }

    /* ---- summary + ledger ---- */
    var led = $('#ledger');
    var chips = $('#mchips'), catsEl = $('#expCats');
    var expListEl = $('#expList'), expTotEl = $('#expTotals');

    MONTHS.forEach(function (m) {
      var b = ce('button', 'chip', m);
      b.type = 'button'; b.setAttribute('data-m', m);
      chips.appendChild(b);
    });

    function paintChips() {
      $$('.chip', chips).forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-m') === sel); });
      var out = '';
      CATS.forEach(function (c) {
        out += '<button type="button" class="chip' + (c === selCat ? ' is-on' : '') + '" data-cat="' + c + '">' + c + '</button>';
      });
      catsEl.innerHTML = out;
    }

    function paintExp() {
      var list = expOf(miOf(sel)).slice().sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; });
      var groups = {}, order = [];
      list.forEach(function (e) { if (!groups[e.d]) { groups[e.d] = []; order.push(e.d); } groups[e.d].push(e); });
      var out = '';
      order.forEach(function (d) {
        var items = groups[d];
        out += '<div class="expday"><div class="exphead"><span class="ed">' + dayTxt(d) + '</span><span class="es">' + amt(sumOf(items)) + '</span></div>';
        items.forEach(function (e) {
          out += '<div class="exprow" data-id="' + esc2(e.id) + '">' +
            '<span class="ec">' + esc2(e.c) + '</span>' +
            '<span class="en">' + esc2(e.n || '') + '</span>' +
            '<span class="ea">' + amt(num(e.a)) + '</span>' +
            '<button class="del" type="button" aria-label="حذف">✕</button></div>';
        });
        out += '</div>';
      });
      if (!order.length) out = '<p class="empty">لسه مفيش مصاريف في ' + sel + '</p>';
      expListEl.innerHTML = out;

      var tot = {};
      list.forEach(function (e) { tot[e.c] = (tot[e.c] || 0) + num(e.a); });
      var t = '';
      CATS.forEach(function (c) {
        if (!tot[c]) return;
        t += '<div class="catrow"><span class="cl">' + c + '</span><span class="cv">' + amt(tot[c]) + '</span></div>';
      });
      t += '<div class="catrow total"><span class="cl">مجموع ' + sel + '</span><span class="cv">' + amt(sumOf(list)) + '</span></div>';
      expTotEl.innerHTML = t;
    }

    function paintLedger() {
      var html = '<table><thead><tr><th>الشهر</th><th>الدخل</th><th>المصروف</th><th>الفاضل</th><th>التوفير</th></tr></thead><tbody>';
      html += '<tr class="opening"><td class="m">رصيد مرحّل</td>' +
        '<td><input type="text" inputmode="numeric" class="numin" id="openIn" value="' + (state.money.open ? Math.round(state.money.open) : '') + '" aria-label="رصيد مرحّل" dir="ltr"></td>' +
        '<td class="out">—</td><td class="fa">—</td><td class="sv">—</td></tr>';
      MONTHS.forEach(function (m) {
        var s = mm(m);
        html += '<tr data-m="' + m + '"><td class="m">' + m + '</td>' +
          '<td><input type="text" inputmode="numeric" class="numin" data-f="i" value="' + (s.i ? Math.round(s.i) : '') + '" aria-label="دخل ' + m + '" dir="ltr"></td>' +
          '<td class="out">٠</td><td class="fa">٠</td><td class="sv">—</td></tr>';
      });
      html += '<tr class="total"><td class="m">المجموع</td><td id="tIn">٠</td><td id="tOut">٠</td><td id="tFa">٠</td><td id="tSv">—</td></tr></tbody></table>';
      led.innerHTML = html;
    }

    function calc() {
      var tIn = state.money.open || 0, tOut = 0;
      MONTHS.forEach(function (m, mi) {
        var s = mm(m), inc = num(s.i), out = sumOf(expOf(mi));
        var incAll = inc + (mi === 0 ? (state.money.open || 0) : 0);
        var fa = incAll - out;
        tIn += inc; tOut += out;
        var tr = led.querySelector('tr[data-m="' + m + '"]');
        if (!tr) return;
        tr.querySelector('.out').textContent = amt(out);
        tr.querySelector('.fa').textContent = amt(fa);
        tr.querySelector('.sv').textContent = incAll ? pct(fa / incAll * 100) : '—';
      });
      var left = tIn - tOut;
      $('#sumIn').textContent = amt(tIn);
      $('#sumOut').textContent = amt(tOut);
      $('#sumLeft').textContent = amt(left);
      $('#sumSave').textContent = tIn ? pct(left / tIn * 100) : '—';
      $('#tIn').textContent = amt(tIn);
      $('#tOut').textContent = amt(tOut);
      $('#tFa').textContent = amt(left);
      $('#tSv').textContent = tIn ? pct(left / tIn * 100) : '—';
    }

    function paintAll() { paintChips(); paintExp(); calc(); }

    /* ---- add an expense ---- */
    var amtEl = $('#expAmt'), dayEl = $('#expDay'), dayTxtEl = $('#expDayTxt');
    dayEl.value = expDay;
    dayTxtEl.textContent = dayTxt(expDay);
    dayEl.addEventListener('change', function () {
      expDay = dayEl.value || RZ.iso(new Date());
      dayTxtEl.textContent = dayTxt(expDay);
    });
    $('#expAdd').addEventListener('click', function () {
      var a = num(amtEl.value);
      if (!a) { amtEl.focus(); return; }
      var d = dayEl.value || RZ.iso(new Date());
      state.exp.push({ id: uid(), d: d, a: a, c: selCat, n: '' });
      save();
      amtEl.value = '';
      sel = MONTHS[+d.split('-')[1] - 1];
      paintAll();
    });
    amtEl.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); $('#expAdd').click(); } });

    chips.addEventListener('click', function (ev) {
      var b = ev.target.closest('.chip');
      if (!b) return;
      sel = b.getAttribute('data-m');
      paintAll();
    });
    catsEl.addEventListener('click', function (ev) {
      var b = ev.target.closest('.chip');
      if (!b) return;
      selCat = b.getAttribute('data-cat');
      paintChips();
    });
    expListEl.addEventListener('click', function (ev) {
      var del = ev.target.closest('.del');
      if (!del) return;
      var row = del.closest('.exprow');
      var id = row.getAttribute('data-id');
      var i = -1;
      state.exp.forEach(function (e, k) { if (String(e.id) === id) i = k; });
      if (i < 0) return;
      if (!window.confirm('تحذفي المصروف ده؟')) return;
      state.exp.splice(i, 1); save(); paintAll();
    });
    led.addEventListener('input', function (ev) {
      var inp = ev.target.closest('input');
      if (!inp) return;
      if (inp.id === 'openIn') { state.money.open = num(inp.value); save(); calc(); return; }
      var tr = inp.closest('tr'), m = tr.getAttribute('data-m');
      if (!m) return;
      mm(m).i = num(inp.value);
      save(); calc();
    });

    paintLedger(); paintAll();
  }

  /* ================================================================ calendar */
  var calEl = $('#cal');
  if (calEl) {
    var data = window.ROZNAMA.aspects;
    function allKeys() {
      var keys = [];
      data.forEach(function (a, ai) {
        a.sections.forEach(function (s) { s.habits.forEach(function (h) { if (!RZ.isHidden(h.k)) keys.push(h.k); }); });
        RZ.customOf(ai).forEach(function (h) { keys.push(h.k); });
      });
      return keys;
    }
    var KEYS = allKeys();
    function dayPct(mk) {
      if (!KEYS.length) return 0;
      var done = 0, exc = 0;
      KEYS.forEach(function (k) { if (mk[k] === 'd') done++; else if (mk[k] === 'e') exc++; });
      var c = Math.max(KEYS.length - exc, 0);
      return c ? Math.round(done / c * 100) : 0;
    }

    var base = new Date();
    base.setDate(1);
    var todayK = RZ.iso(new Date());

    function paintCal() {
      var y = base.getFullYear(), m = base.getMonth();
      var first = new Date(y, m, 1);
      var startDow = (first.getDay() + 1) % 7;
      var dim = new Date(y, m + 1, 0).getDate();
      var out = '', scored = 0, sum = 0;
      for (var i = 0; i < startDow; i++) out += '<span class="cblank"></span>';
      for (var d = 1; d <= dim; d++) {
        var dt = new Date(y, m, d), k = RZ.iso(dt);
        var h = RZ.hijri(dt);
        var mk = RZ.state.days[k] || {};
        var p = dayPct(mk);
        var has = Object.keys(mk).length > 0;
        if (has) { scored++; sum += p; }
        var cls = 'cday' + (k === todayK ? ' is-today' : '') + (k > todayK ? ' is-future' : '');
        out += '<button type="button" class="' + cls + '" data-day="' + k + '"' + (k > todayK ? ' disabled' : '') + '>' +
          '<span class="n">' + ar(d) + '</span>' +
          '<span class="h">' + ar(h.d) + '</span>' +
          '<i class="b"><b style="width:' + (has ? Math.max(p, 4) : 0) + '%"></i></b>' +
          (has ? '<i class="dot"></i>' : '') +
          '</button>';
      }
      $('#cGrid').innerHTML = out;
      $('#cTitle').textContent = MONTHS[m] + ' ' + ar(y);
      $('#cSum').textContent = scored
        ? ar(scored) + ' يوم فيه تسجيل · متوسط ' + ar(Math.round(sum / scored)) + '٪'
        : 'لسه مفيش أيام مسجلة في الشهر ده';
    }

    function paintWeek() {
      var box = $('#cWeek'), out = '', n = 0, sum = 0;
      for (var i = 6; i >= 0; i--) {
        var dt = new Date(); dt.setDate(dt.getDate() - i);
        var k = RZ.iso(dt), mk = RZ.state.days[k] || {};
        var p = dayPct(mk), has = Object.keys(mk).length > 0;
        if (has) { n++; sum += p; }
        out += '<div class="day' + (i === 0 ? ' is-today' : '') + '">' +
          '<div class="col"><i style="height:' + (has ? Math.max(p, 4) : 0) + '%"></i></div>' +
          '<span class="wd">' + RZ.WSHORT[dt.getDay()] + '</span></div>';
      }
      box.innerHTML = out;
      $('#cWeekAvg').textContent = n ? 'متوسط آخر ٧ أيام · ' + ar(Math.round(sum / n)) + '٪' : 'لسه مفيش أيام مسجلة';
    }

    $('#cPrev').addEventListener('click', function () { base = new Date(base.getFullYear(), base.getMonth() - 1, 1); paintCal(); });
    $('#cNext').addEventListener('click', function () { base = new Date(base.getFullYear(), base.getMonth() + 1, 1); paintCal(); });
    $('#cGrid').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-day]');
      if (!b) return;
      location.href = 'index.html#' + b.getAttribute('data-day');
    });
    paintCal(); paintWeek();
  }

  /* ================================================================ khatma */
  var kEl = $('#khatma');
  if (kEl) {
    var K = state.khatma;
    K.j = K.j || {};
    K.start = K.start || '2027-01-01';
    var grid = $('#juz');
    for (var i = 1; i <= 30; i++) {
      (function (n) {
        var b = ce('button', '', ar(n));
        b.type = 'button';
        b.setAttribute('data-j', n);
        b.setAttribute('aria-label', 'الجزء ' + ar(n));
        b.setAttribute('aria-pressed', K.j[n] ? 'true' : 'false');
        grid.appendChild(b);
      })(i);
    }
    var startInput = $('#kstart');
    startInput.value = K.start;

    function kdone() {
      var n = 0;
      for (var j = 1; j <= 30; j++) if (K.j[j]) n++;
      return n;
    }
    function kpaint() {
      var done = kdone(), p = done / 30 * 100;
      $('#kpct').textContent = pctTxt(p);
      $('#kfill').style.width = p + '%';
      var st = new Date(K.start + 'T00:00:00');
      var stTxt = $('#kstartTxt');
      if (stTxt) stTxt.textContent = isNaN(st.getTime()) ? '—' : dfmt(st);
      if (isNaN(st.getTime())) { $('#kexp').textContent = '—'; $('#kdays').textContent = '—'; $('#kdaily').textContent = '—'; return; }
      var exp = new Date(st.getTime() + 29 * 86400000);
      $('#kexp').textContent = dfmt(exp);
      var now = new Date();
      var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      var days = Math.round((exp - today) / 86400000);
      $('#kdays').textContent = days > 0 ? ar(days) + ' يوم' : 'خلص الوقت';
      var rem = 30 - done;
      if (!rem) $('#kdaily').textContent = 'خلصت الختمة';
      else if (days <= 0) $('#kdaily').textContent = '—';
      else $('#kdaily').textContent = ar((Math.round(rem / days * 10) / 10).toFixed(1)) + ' جزء';
    }
    grid.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-j]');
      if (!b) return;
      var n = b.getAttribute('data-j');
      if (K.j[n]) delete K.j[n]; else K.j[n] = 1;
      b.setAttribute('aria-pressed', K.j[n] ? 'true' : 'false');
      save(); kpaint();
    });
    startInput.addEventListener('change', function () {
      K.start = startInput.value || '2027-01-01';
      save(); kpaint();
    });
    kpaint();
  }

  /* ================================================================ lists */
  var listEl = $('#lists');
  if (listEl) {
    var L = state.lists;
    L.books = L.books || []; L.courses = L.courses || []; L.buys = L.buys || [];
    if (!L.buys.length) {
      ['كرسي طبي', 'زجاجة مياه كبيرة (١ لتر أو أكتر) بتفكّرها تشرب', 'كريم يوريا ١٠٪ (للرجل وجلد الوزة)',
       'بونيه ستان', 'غطاء مخدة ستان', 'فرشاة تقويم / خيط مخصوص للتقويم', 'معطر فم — سبراي نَفَس',
       'مخمرية', 'ساعة'].forEach(function (n) { L.buys.push({ n: n, d: 0, note: '' }); });
      save();
    }
    var CFG = {
      books: { el: '#l_books', title: 'كتاب', sub: 'author', fields: [['n', 'اسم الكتاب'], ['a', 'المؤلف']] },
      courses: { el: '#l_courses', title: 'الاسم', sub: 'type', fields: [['n', 'الاسم'], ['t', 'النوع (دورة / برودكاست)']] },
      buys: { el: '#l_buys', title: 'الحاجة', fields: [['n', 'الحاجة']] }
    };

    function paintList(kind) {
      var cfg = CFG[kind], box = $(cfg.el), arr = L[kind], out = '';
      if (!arr.length) out = '<p class="empty">لسه مفيش حاجة هنا</p>';
      arr.forEach(function (it, i) {
        var sub = '';
        if (kind === 'books' && it.a) sub = it.a;
        if (kind === 'courses' && it.t) sub = it.t;
        out += '<div class="lrow' + (it.d ? ' is-done' : '') + '" data-i="' + i + '">' +
          '<button class="cb" type="button" aria-pressed="' + (it.d ? 'true' : 'false') + '" aria-label="تم"><i></i></button>' +
          '<div class="txt"><p class="t">' + esc(it.n) + '</p>' +
          (sub ? '<p class="sub">' + esc(sub) + '</p>' : '') +
          '<input class="note" placeholder="ملاحظة" value="' + esc(it.note || '') + '"></div>' +
          '<button class="del" type="button" aria-label="حذف">✕</button></div>';
      });
      box.innerHTML = out;
    }
    function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

    Object.keys(CFG).forEach(function (kind) { paintList(kind); });

    listEl.addEventListener('click', function (ev) {
      var card = ev.target.closest('.card');
      var kind = null;
      Object.keys(CFG).forEach(function (k) { if (card && card.contains($(CFG[k].el))) kind = k; });
      if (!kind) return;
      var row = ev.target.closest('.lrow');
      if (ev.target.closest('.cb') && row) {
        var it = L[kind][+row.getAttribute('data-i')];
        it.d = it.d ? 0 : 1;
        row.classList.toggle('is-done', !!it.d);
        ev.target.closest('.cb').setAttribute('aria-pressed', it.d ? 'true' : 'false');
        save(); return;
      }
      if (ev.target.closest('.del') && row) {
        var idx = +row.getAttribute('data-i');
        if (!window.confirm('تحذفي «' + L[kind][idx].n + '»؟')) return;
        L[kind].splice(idx, 1); save(); paintList(kind); return;
      }
      var add = ev.target.closest('.addbtn');
      if (add && add.getAttribute('data-add') === kind) { openForm(kind, card, add); return; }
    });

    listEl.addEventListener('input', function (ev) {
      var inp = ev.target.closest('input.note');
      if (!inp) return;
      var row = inp.closest('.lrow'), card = inp.closest('.card'), kind = null;
      Object.keys(CFG).forEach(function (k) { if (card && card.contains($(CFG[k].el))) kind = k; });
      if (!kind) return;
      L[kind][+row.getAttribute('data-i')].note = inp.value;
      save();
    });

    function openForm(kind, card, addBtn) {
      if (card.querySelector('.form')) { card.querySelector('.form').remove(); return; }
      var cfg = CFG[kind];
      var f = ce('div', 'form');
      cfg.fields.forEach(function (fl) {
        var inp = ce('input', '');
        inp.type = 'text'; inp.placeholder = fl[1]; inp.setAttribute('data-k', fl[0]);
        f.appendChild(inp);
      });
      var row = ce('div', 'row2');
      var ok = ce('button', 'save', 'أضيفي'); ok.type = 'button';
      var no = ce('button', 'cancel', 'إلغاء'); no.type = 'button';
      row.appendChild(ok); row.appendChild(no); f.appendChild(row);
      card.insertBefore(f, addBtn.nextSibling);
      f.querySelector('input').focus();
      no.addEventListener('click', function () { f.remove(); });
      ok.addEventListener('click', function () {
        var obj = { d: 0, note: '' };
        $$('input[data-k]', f).forEach(function (inp) { obj[inp.getAttribute('data-k')] = inp.value.trim(); });
        if (!obj.n) { f.querySelector('input').focus(); return; }
        if (kind === 'courses' && !obj.t) obj.t = 'دورة';
        L[kind].push(obj); save(); paintList(kind);
      });
    }
  }

  /* ================================================================ trips */
  var tripEl = $('#trips');
  if (tripEl) {
    var T = state.trips;
    var listBox = $('#triplist');

    function paintTrips() {
      if (!T.length) { listBox.innerHTML = '<p class="empty">لسه مفيش رحلات ولا ندوات مسجلة</p>'; return; }
      var out = '';
      T.forEach(function (t, i) {
        out += '<div class="trip" data-i="' + i + '">' +
          (t.img ? '<img src="' + t.img + '" alt="">' : '') +
          '<p class="t">' + esc(t.n) + '</p>' +
          (t.p ? '<p class="meta">' + esc(t.p) + '</p>' : '') +
          (t.d ? '<p class="meta">' + esc(t.d) + '</p>' : '') +
          (t.note ? '<p class="meta">' + esc(t.note) + '</p>' : '') +
          '<button class="del" type="button" aria-label="حذف">✕</button></div>';
      });
      listBox.innerHTML = out;
    }
    function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

    listBox.addEventListener('click', function (ev) {
      var del = ev.target.closest('.del');
      if (!del) return;
      var i = +del.closest('.trip').getAttribute('data-i');
      if (!window.confirm('تحذفي «' + T[i].n + '»؟')) return;
      T.splice(i, 1); save(); paintTrips();
    });

    $('#addtrip').addEventListener('click', function () {
      if (tripEl.querySelector('.form')) { tripEl.querySelector('.form').remove(); return; }
      var f = ce('div', 'form');
      f.innerHTML = '<input type="text" data-k="n" placeholder="اسم الرحلة أو الندوة">' +
        '<div class="row2"><input type="text" data-k="p" placeholder="المكان"><input type="text" data-k="d" placeholder="التاريخ"></div>' +
        '<input type="text" data-k="note" placeholder="ملاحظة">' +
        '<label class="filelbl">صورة<input type="file" accept="image/*" id="tripimg"></label>';
      var row = ce('div', 'row2');
      var ok = ce('button', 'save', 'أضيفي'); ok.type = 'button';
      var no = ce('button', 'cancel', 'إلغاء'); no.type = 'button';
      row.appendChild(ok); row.appendChild(no); f.appendChild(row);
      var addBtn2 = $('#addtrip');
      addBtn2.parentNode.insertBefore(f, addBtn2.nextSibling);
      var imgData = '';
      $('#tripimg').addEventListener('change', function (ev) {
        var file = ev.target.files && ev.target.files[0];
        if (!file) return;
        readImg(file, function (data) { imgData = data; });
      });
      no.addEventListener('click', function () { f.remove(); });
      ok.addEventListener('click', function () {
        var obj = { n: '', p: '', d: '', note: '', img: imgData };
        $$('input[data-k]', f).forEach(function (inp) { obj[inp.getAttribute('data-k')] = inp.value.trim(); });
        if (!obj.n) { f.querySelector('input').focus(); return; }
        T.push(obj); save(); paintTrips(); f.remove();
      });
    });

    function readImg(file, cb) {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var max = 900, w = img.width, h = img.height;
          if (w > max || h > max) { var k = Math.min(max / w, max / h); w = Math.round(w * k); h = Math.round(h * k); }
          var cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          cb(cv.toDataURL('image/jpeg', 0.72));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    }
    paintTrips();
  }

  /* ================================================================ courses */
  var cEl = $('#courses');
  if (cEl && window.ROZNAMA_COURSES) {
    var DATA = window.ROZNAMA_COURSES.items, NOTE = window.ROZNAMA_COURSES.note;
    state.courses = state.courses || {};
    state.mycourses = state.mycourses || [];
    if (NOTE) { $('#cnote').textContent = NOTE; } else { $('#cnote').style.display = 'none'; }
    var list = $('#clist'), cform = $('#cform');

    function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function marksOf(k) { state.courses[k] = state.courses[k] || {}; return state.courses[k]; }
    function doneOf(k) { var m = marksOf(k), n = 0; Object.keys(m).forEach(function (x) { if (m[x]) n++; }); return n; }
    function allCourses() {
      var arr = DATA.map(function (c, i) { return { k: String(i), n: c.n, c: c.c, u: '', mine: false }; });
      (state.mycourses || []).forEach(function (m) {
        arr.push({ k: 'u' + m.id, n: m.n, c: m.c, u: m.u || '', mine: true, id: String(m.id) });
      });
      return arr;
    }
    function paintCourses() {
      var arr = allCourses(), totDone = 0, totAll = 0, full = 0;
      arr.forEach(function (c) {
        var card = list.querySelector('.ccard[data-k="' + c.k + '"]');
        if (!card) return;
        var d = doneOf(c.k), p = c.c ? Math.round(d / c.c * 100) : 0;
        totDone += d; totAll += c.c; if (c.c && d === c.c) full++;
        card.querySelector('.pct').textContent = pctTxt(p);
        card.querySelector('.fill').style.width = p + '%';
        var m = marksOf(c.k);
        $$('.lec button', card).forEach(function (b) {
          b.setAttribute('aria-pressed', m[b.getAttribute('data-l')] ? 'true' : 'false');
        });
      });
      $('#cCount').textContent = ar(arr.length);
      $('#cDone').textContent = ar(full);
      $('#cPct').textContent = totAll ? pctTxt(totDone / totAll * 100) : '—';
    }
    function renderCourses() {
      var out = '';
      allCourses().forEach(function (c) {
        out += '<section class="card ccard" data-k="' + esc(c.k) + '">' +
          '<div class="card-top plain"><span class="name">' + esc(c.n) + '</span><span class="pct">٠٪</span></div>';
        if (c.mine) {
          out += '<div class="cactions">';
          if (c.u) out += '<a class="clink" href="' + esc(c.u) + '" target="_blank" rel="noopener">فتح الدورة</a>';
          out += '<button class="cedit" type="button">تعديل</button><button class="cdel" type="button">حذف</button></div>';
        }
        out += '<div class="bar"><i class="fill" style="width:0%"></i></div><div class="lec">';
        for (var k = 0; k < c.c; k++) out += '<button type="button" data-l="' + k + '" aria-pressed="false">' + ar(k + 1) + '</button>';
        out += '</div></section>';
      });
      list.innerHTML = out;
      paintCourses();
    }

    /* ---- add / edit form for courses she adds herself ---- */
    var editing = null;
    function openForm(k) {
      if (cform.querySelector('.form') && (editing || null) === (k || null)) { cform.innerHTML = ''; editing = null; return; }
      editing = k || null;
      var cur = k ? allCourses().filter(function (c) { return c.k === k; })[0] : null;
      cform.innerHTML = '<div class="form">' +
        '<input type="text" data-k2="n" placeholder="اسم الدورة" value="' + esc(cur ? cur.n : '') + '">' +
        '<input type="text" inputmode="numeric" class="numin" data-k2="c" placeholder="عدد الحلقات" value="' + (cur ? ar(cur.c) : '') + '">' +
        '<input type="text" dir="ltr" data-k2="u" placeholder="لينك يوتيوب (اختياري)" value="' + esc(cur ? (cur.u || '') : '') + '">' +
        '<div class="row2"><button class="save" type="button">' + (cur ? 'احفظي' : 'أضيفي') + '</button>' +
        '<button class="cancel" type="button">إلغاء</button></div>' +
        '<p class="hint">اكتبي عدد الحلقات رقم، والمربعات هتتولد لوحدها</p></div>';
      var f = cform.querySelector('input');
      if (f) f.focus();
    }
    var addBtn = $('#cAdd');
    if (addBtn) addBtn.addEventListener('click', function () { editing = null; openForm(null); });
    if (cform) cform.addEventListener('click', function (ev) {
      if (ev.target.closest('.cancel')) { cform.innerHTML = ''; editing = null; return; }
      if (!ev.target.closest('.save')) return;
      var nEl = cform.querySelector('[data-k2=n]'), cntEl = cform.querySelector('[data-k2=c]'), uEl = cform.querySelector('[data-k2=u]');
      var name = nEl.value.trim(), cnt = Math.round(num(cntEl.value)), url = unAr(uEl.value.trim());
      if (!name) { nEl.focus(); return; }
      if (!cnt || cnt < 1 || cnt > 300) { cntEl.focus(); return; }
      if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
      if (editing) {
        var id = editing.slice(1);
        state.mycourses.forEach(function (m) {
          if (String(m.id) !== id) return;
          m.n = name; m.u = url;
          if (m.c !== cnt) {
            m.c = cnt;
            var mm = state.courses[editing] || {};
            Object.keys(mm).forEach(function (x) { if (+x >= cnt) delete mm[x]; });
          }
        });
      } else {
        state.mycourses.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), n: name, c: cnt, u: url });
      }
      save(); cform.innerHTML = ''; editing = null; renderCourses();
    });

    list.addEventListener('click', function (ev) {
      var card = ev.target.closest('.ccard');
      if (!card) return;
      var k = card.getAttribute('data-k');
      var b = ev.target.closest('.lec button');
      if (b) {
        var m = marksOf(k), l = b.getAttribute('data-l');
        if (m[l]) delete m[l]; else m[l] = 1;
        save(); paintCourses(); return;
      }
      if (ev.target.closest('.cedit')) { openForm(k); return; }
      if (ev.target.closest('.cdel')) {
        var id = k.slice(1);
        var mine = state.mycourses.filter(function (x) { return String(x.id) === id; })[0];
        if (!mine) return;
        if (!window.confirm('تحذفي «' + mine.n + '»؟')) return;
        state.mycourses = state.mycourses.filter(function (x) { return String(x.id) !== id; });
        delete state.courses[k];
        save(); cform.innerHTML = ''; editing = null; renderCourses();
      }
    });

    renderCourses();
  }


  /* ================================================================ english */
  var eEl = $('#english');
  if (eEl && window.ROZNAMA_ENGLISH) {
    var E = window.ROZNAMA_ENGLISH;
    state.english = state.english || {};
    var WEEKS = E.weeks, PER = E.daysPerWeek || 6, TOTAL = E.daysTotal || 96;
    var ORDER = [];                                     // sheet column order, friday last (rest)
    E.days.forEach(function (name, i) {
      var gi = RZ.GDAYS.indexOf(name);
      ORDER.push({ i: i, name: name, short: gi >= 0 ? RZ.WSHORT[gi] : name, rest: name === 'الجمعة' });
    });
    if (E.note) { $('#eNote').textContent = E.note; } else { $('#eNote').style.display = 'none'; }
    $('#eEnd').textContent = E.sumLabels.end + ' · ' + dfmt(new Date(E.end + 'T00:00:00'));

    function eMarks(w) { state.english['w' + w] = state.english['w' + w] || {}; return state.english['w' + w]; }
    function eDone(w) { var m = eMarks(w), n = 0; ORDER.forEach(function (d) { if (!d.rest && m[d.i]) n++; }); return n; }

    var box = $('#eweeks'), out = '';
    WEEKS.forEach(function (wk, wi) {
      out += '<section class="card ccard eweek" data-w="' + wi + '">' +
        '<div class="card-top plain"><span class="name">' + wk.w + '</span><span class="pct">٠٪</span></div>' +
        '<p class="eunit">' + wk.u + '</p><div class="edays">';
      ORDER.forEach(function (d) {
        out += d.rest
          ? '<span class="rest">راحة</span>'
          : '<button type="button" data-d="' + d.i + '" aria-pressed="false">' + d.short + '</button>';
      });
      out += '</div><div class="bar"><i class="fill" style="width:0%"></i></div></section>';
    });
    box.innerHTML = out;

    function paintEnglish() {
      var tot = 0, left = 0;
      WEEKS.forEach(function (wk, wi) {
        var card = box.querySelector('.eweek[data-w="' + wi + '"]');
        var d = eDone(wi), p = Math.round(d / PER * 100);
        tot += d; if (d < PER) left++;
        if (!card) return;
        card.querySelector('.pct').textContent = pctTxt(p);
        card.querySelector('.fill').style.width = p + '%';
        var m = eMarks(wi);
        $$('.edays button', card).forEach(function (b) {
          b.setAttribute('aria-pressed', m[b.getAttribute('data-d')] ? 'true' : 'false');
        });
      });
      $('#ePct').textContent = pctTxt(tot / TOTAL * 100);
      $('#eDone').textContent = ar(tot);
      $('#eLeft').textContent = ar(left);
    }
    box.addEventListener('click', function (ev) {
      var b = ev.target.closest('.edays button');
      if (!b) return;
      var card = b.closest('.eweek'), wi = card.getAttribute('data-w'), d = b.getAttribute('data-d');
      var m = eMarks(wi);
      if (m[d]) delete m[d]; else m[d] = 1;
      save(); paintEnglish();
    });
    paintEnglish();
  }

  /* ================================================================ more */
  var moreEl = $('#more');
  if (moreEl) {
    var L2 = state.lists || {};
    var b = (L2.books || []).length, c = (L2.courses || []).length, g = (L2.buys || []).length;
    $('#lsLists').textContent = ar(b) + ' كتاب · ' + ar(c) + ' دورة · ' + ar(g) + ' مشترى';
    $('#lsTrips').textContent = (state.trips || []).length
      ? ar(state.trips.length) + ' مسجلة' : 'اسم الرحلة · المكان · التاريخ · صورة';
    var cs = window.ROZNAMA_COURSES;
    if (cs) {
      var td = 0, ta = 0, cnt = cs.items.length;
      cs.items.forEach(function (cc, i) {
        var m = (state.courses || {})[i] || {};
        Object.keys(m).forEach(function (k) { if (m[k]) td++; });
        ta += cc.c;
      });
      (state.mycourses || []).forEach(function (mc) {
        var m = (state.courses || {})['u' + mc.id] || {};
        Object.keys(m).forEach(function (k) { if (m[k]) td++; });
        ta += mc.c; cnt++;
      });
      $('#lsCourses').textContent = ar(cnt) + ' دورة · ' + (ta ? pctTxt(td / ta * 100) : '—');
    }
  }
})();
