// التنقل والصفحة الرئيسية وشراء التذاكر
(function () {
  var HZ = window.HZ, $ = HZ.$, esc = HZ.esc, nf = HZ.nf;
  var P = HZ.app = {}, sel = [], skew = 0, buying = false, ROUTES = ['home', 'buy', 'tickets', 'draw', 'acct', 'admin', 'win', 'rules'];
  HZ.liveFor = {};

  function pad(n) { return String(n).padStart(2, '0'); }
  function rand7() { var a = []; while (a.length < 7) { var r = 1 + Math.floor(Math.random() * 49); if (a.indexOf(r) < 0) a.push(r); } return a; }
  function sorted(a) { return a.slice().sort(function (x, y) { return x - y; }); }
  function ballsHtml(a, cls) { return a.map(function (n) { return '<div class="ball ' + (cls || '') + '">' + n + '</div>'; }).join(''); }

  // ---------- التنقل ----------
  function route() {
    var h = (location.hash || '#home').slice(1);
    if (ROUTES.indexOf(h) < 0) h = 'home';
    [].forEach.call(document.querySelectorAll('section'), function (s) { s.className = s.id === h ? 'on' : ''; });
    [].forEach.call(document.querySelectorAll('#nav a'), function (a) { a.className = a.getAttribute('href') === '#' + h ? 'on' : ''; });
    window.scrollTo(0, 0);
    if (h === 'acct') HZ.acct.render();
    if (h === 'tickets') HZ.acct.renderTickets();
    if (h === 'admin') HZ.admin.render();
    if (h === 'draw') HZ.draw.onShow();
    if (h === 'buy') renderBuy();
    if (h === 'win') P.loadPublic();
  }

  // ---------- أرقام القواعد من إعدادات الخادم ----------
  function fillRules(i) {
    [].forEach.call(document.querySelectorAll('[data-k]'), function (el) {
      var v = i[el.getAttribute('data-k')]; if (v != null) el.textContent = nf(v);
    });
  }
  function paintMine() {
    var n = HZ.myTickets || 0, b = $('tkbadge');
    if (b) { b.textContent = n; b.style.display = n > 0 ? 'inline-block' : 'none'; }
    var m = $('myhome'); if (m) { m.style.display = n > 0 ? 'flex' : 'none'; $('myhome-n').textContent = n; }
  }

  // رقم الجاكبوت يعدّ لفوق (أول مرة من الصفر، وبعدها من الرقم السابق)
  var jShown = null;
  function countTo(v) {
    var el = $('jbig'), from = jShown == null ? 0 : jShown, d = from === 0 ? 1600 : 900, t0 = null;
    jShown = v;
    function put(n) { el.innerHTML = nf(n) + ' <small>ج.س</small>'; }
    if (from === v || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { put(v); return; }
    requestAnimationFrame(function f(t) {
      if (t0 == null) t0 = t;
      var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3);
      put(Math.round(from + (v - from) * e));
      if (k < 1 && jShown === v) requestAnimationFrame(f);
    });
  }

  // ---------- معلومات السحب الحالي والعدّاد ----------
  P.loadInfo = async function () {
    if (!HZ.configured) return;
    try {
      var i = await HZ.rpc('current_info');
      HZ.info = i; skew = new Date(i.now).getTime() - Date.now();
      var j = HZ.nf(i.jackpot);
      countTo(Number(i.jackpot) || 0); $('jtop').textContent = 'الجائزة: ' + j;
      if (i.ticket_price) $('pr').textContent = nf(i.ticket_price);
      $('cdwhen').textContent = i.open ? HZ.date(i.draw_time) : '';
      $('pausebar').style.display = i.paused ? 'block' : 'none';
      fillRules(i);
      if (location.hash === '#draw') HZ.draw.onShow();
      renderBuy();
    } catch (e) { console.error(e); }
  };

  function tick() {
    var i = HZ.info, set = function (a, b, c, d) { $('d').textContent = a; $('h').textContent = pad(b); $('m').textContent = pad(c); $('s').textContent = pad(d); };
    if (!i || !i.open) { set(0, 0, 0, 0); $('cdlabel').textContent = i && i.paused ? 'السحب متوقف مؤقتاً' : HZ.configured ? 'لا يوجد سحب مفتوح حالياً' : 'السحب القادم يبدأ بعد'; return; }
    var now = Date.now() + skew, rem = new Date(i.draw_time) - now, closeRem = new Date(i.close_time) - now, t = Math.max(0, Math.floor(rem / 1000));
    set(Math.floor(t / 86400), Math.floor(t % 86400 / 3600), Math.floor(t % 3600 / 60), t % 60);
    if (i.paused) { $('cdlabel').textContent = 'السحب متوقف مؤقتاً'; return; }
    $('cdlabel').textContent = rem <= 0 ? 'السحب يبدأ الآن...' : closeRem <= 0 ? 'أُغلقت المبيعات، السحب يبدأ بعد' : 'السحب القادم يبدأ بعد';
    if (rem <= 0 && !HZ.liveFor[i.draw_id]) {   // حان وقت السحب: نعرضه مباشرة للجميع
      HZ.liveFor[i.draw_id] = true;
      location.hash = '#draw';
      HZ.draw.live(i.draw_id);
    }
  }

  // ---------- البيانات العامة ----------
  P.loadPublic = async function () {
    if (!HZ.configured) return;
    try {
      var r = await Promise.all([
        HZ.rpc('public_winners'),
        HZ.sb.from('draws').select('*').eq('status', 'done').order('draw_time', { ascending: false }).limit(10)
      ]);
      var W = r[0] || [], H = r[1].data || [];
      if (H[0]) HZ.draw.lastDraw = H[0];

      $('tk').className = W.length ? '' : 'still';
      $('tk').innerHTML = W.length ? W.concat(W).map(function (w) {
        return esc(w.name || 'فائز') + ' — ' + w.matches + ' أرقام — ' + nf(w.prize) + ' ج.س';
      }).join('<span class="sep"></span>') : 'لا فائزين بعد. أول فائز يظهر هنا.';

      $('wl').innerHTML = W.map(function (w) {
        return '<div class="item"><span>' + esc(w.name || 'فائز مجهول') + ' <span class="mut">(' + w.matches + ' أرقام)</span><br><span class="mut">' + HZ.date(w.draw_time) + '</span></span><b>' + nf(w.prize) + ' ج.س</b></div>';
      }).join('') || '<span class="mut">لا فائزين بعد.</span>';

      if (H[0]) {
        $('lastres').innerHTML = ballsHtml(sorted(H[0].numbers));
        var j = H[0].results && H[0].results[0];
        $('lastinfo').textContent = HZ.date(H[0].draw_time) + ' — ' + (j && j.winners > 0 ? 'فاز بالجاكبوت ' + j.winners + ' (' + nf(j.prize) + ' ج.س)' : 'لا فائز بالجاكبوت، الجائزة ترحّلت');
      }
      $('hist').innerHTML = H.map(function (d) {
        var rs = (d.results || []).map(function (x) { return x.matches + ': ' + x.winners + ' فائز'; }).join(' | ');
        return '<div class="hist"><b>' + HZ.date(d.draw_time) + '</b><span class="bl">' + d.numbers.map(function (n) { return '<i class="mb">' + n + '</i>'; }).join('') + '</span><span class="mut">' + rs + '</span></div>';
      }).join('') || '<span class="mut">لا سحوبات سابقة.</span>';
    } catch (e) { console.error(e); }
  };

  // ---------- اختيار الأرقام وشراء التذاكر ----------
  var grid = document.createElement('div'); grid.className = 'grid';
  for (var k = 1; k <= 49; k++) (function (k) {
    var b = document.createElement('button'); b.textContent = k;
    b.onclick = function () { var i = sel.indexOf(k); if (i > -1) sel.splice(i, 1); else if (sel.length < 7) sel.push(k); paint(); };
    grid.appendChild(b);
  })(k);
  $('pick').appendChild(grid);
  function paint() {
    [].forEach.call(grid.children, function (b, i) { b.className = sel.indexOf(i + 1) > -1 ? 's' : ''; });
    $('cnt').textContent = '(' + sel.length + '/7)';
    var s = sorted(sel);
    $('mine').innerHTML = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return '<div class="ball ' + (s[i] === undefined ? 'e' : '') + '">' + (s[i] === undefined ? '?' : s[i]) + '</div>'; }).join('');
  }
  $('rnd').onclick = function () { sel = rand7(); paint(); };
  paint();

  function salesClosed() { var i = HZ.info; return !i || !i.open || i.paused || (new Date(i.close_time) - (Date.now() + skew)) <= 0; }

  var lastMsg = { t: '', good: false, link: false };
  var LINK = ' <a href="#tickets" class="lnk">عرض تذاكري</a>';
  function renderBuy() {
    var b = $('bcard'); if (!b) return;
    if (!HZ.configured) { b.innerHTML = '<h2>الشراء</h2><p class="mut">الموقع قيد الإعداد.</p>'; return; }
    if (!HZ.user) { b.innerHTML = '<h2>سجّل دخولك لتشتري</h2><p class="mut">حسابك يحفظ تذاكرك ويطابقها تلقائياً بعد السحب.</p><a class="btn" href="#acct">تسجيل / دخول</a>'; return; }
    var price = (HZ.info && HZ.info.ticket_price) || 10000, closed = salesClosed(), paused = HZ.info && HZ.info.paused,
        free = (HZ.profile && HZ.profile.free_tickets) || 0;
    b.innerHTML = '<h2>الدفع من رصيدك</h2><div class="item"><span>رصيدك</span><b>' + nf(HZ.balance) + ' ج.س</b></div>' +
      (free > 0 ? '<p class="note win">عندك ' + free + ' تذكرة مجانية، تُستخدم تلقائياً في شرائك القادم.</p>' : '') +
      '<div class="item" style="margin-top:8px"><span>سعر التذكرة</span><b>' + nf(price) + ' ج.س</b></div>' +
      (HZ.myTickets ? '<a class="item mytk" style="margin-top:8px" href="#tickets"><span>تذاكري في السحب القادم</span><b>' + HZ.myTickets + '</b></a>' : '') +
      (closed ? '<p class="note">' + (paused ? 'المبيعات متوقفة مؤقتاً.' : 'المبيعات مغلقة لهذا السحب. ستُفتح بعد السحب مباشرة.') + '</p>' : '') +
      '<div class="msg' + (lastMsg.good ? ' good' : '') + '" id="bm">' + esc(lastMsg.t) + (lastMsg.link ? LINK : '') + '</div>' +
      '<button class="btn" style="margin-top:10px" ' + (closed ? 'disabled' : '') + ' onclick="HZ.app.buy()">اشترِ التذكرة المختارة</button>' +
      '<div class="row2"><input type="tel" id="rq" value="3" inputmode="numeric" style="width:70px"><button class="btn sec" ' + (closed ? 'disabled' : '') + ' onclick="HZ.app.buyRandom()">اشترِ تذاكر عشوائية</button></div>' +
      (HZ.balance < price && !free ? '<p class="mut">رصيدك لا يكفي. <a href="#acct">اشحن حسابك</a></p>' : '');
  }
  function bm(t, good, link) { lastMsg = { t: t, good: !!good, link: !!link }; var e = $('bm'); if (e) { e.innerHTML = esc(t) + (link ? LINK : ''); e.className = 'msg' + (good ? ' good' : ''); } }

  async function buyOne(nums) { return HZ.rpc('buy_ticket', { p_numbers: nums }); }
  P.buy = async function () {
    if (buying) return; if (sel.length !== 7) return bm('اختر 7 أرقام أولاً');
    buying = true;
    try { var r = await buyOne(sel); bm((r.free ? 'تم استخدام تذكرة مجانية: ' : 'تم شراء التذكرة: ') + sorted(sel).join(' - ') + '. رصيدك ' + nf(r.balance) + ' ج.س', true, true); sel = []; paint(); await HZ.refresh(); P.loadInfo(); }
    catch (e) { bm(HZ.errMsg(e)); } finally { buying = false; }
  };
  P.buyRandom = async function () {
    if (buying) return;
    var n = Math.max(1, Math.min(20, parseInt($('rq').value, 10) || 1)), done = 0, err = null; buying = true;
    try { for (var i = 0; i < n; i++) { await buyOne(rand7()); done++; } } catch (e) { err = e; }
    buying = false; await HZ.refresh(); P.loadInfo();
    bm((done ? 'تم شراء ' + done + ' تذكرة عشوائية. ' : '') + (err ? HZ.errMsg(err) : ''), !err, done > 0);
  };

  // ---------- التطبيق على الشاشة الرئيسية ----------
  var installEvt = null;
  function standalone() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function hidden() { try { return localStorage.getItem('hz_inst_off') === '1'; } catch (e) { return false; } }
  function showInstall() {
    var box = $('inst'); if (!box || standalone() || hidden()) return;
    if (isIOS()) $('inst-t').textContent = 'من Safari: اضغط زر المشاركة أسفل الشاشة، ثم «إضافة إلى الشاشة الرئيسية».';
    else if (installEvt) { $('inst-t').textContent = 'افتح حظّك بضغطة واحدة من شاشة جوالك، بدون متصفح.'; $('inst-b').style.display = 'block'; }
    else return;
    box.style.display = 'block';
  }
  P.install = async function () {
    if (!installEvt) return;
    installEvt.prompt();
    try { await installEvt.userChoice; } catch (e) {}
    installEvt = null; $('inst').style.display = 'none';
  };
  P.hideInstall = function () { try { localStorage.setItem('hz_inst_off', '1'); } catch (e) {} $('inst').style.display = 'none'; };
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; showInstall(); });
  window.addEventListener('appinstalled', function () { var b = $('inst'); if (b) b.style.display = 'none'; });
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
  showInstall();

  // ---------- التشغيل ----------
  HZ.onAuth(function () {
    $('adminlink').style.display = HZ.profile && HZ.profile.is_admin ? 'inline' : 'none';
    if (HZ.recovery && location.hash !== '#acct') location.hash = '#acct';
    paintMine();
    renderBuy();
  });
  HZ.onSync(function (changed) { paintMine(); if (changed) renderBuy(); });
  $('contact').textContent = 'واتساب: ' + HZ.cfg.WHATSAPP + ' — بريد: ' + HZ.cfg.CONTACT_EMAIL;
  // رابط من الإيميل (تأكيد/استعادة) منتهي أو مستخدم: Supabase يرجّع خطأ في الرابط، فنوضحه بدل السكوت
  (function () {
    var h = location.hash || '';
    if (!/error_code=|[#&]error=/.test(h)) return;
    var m = /otp_expired|expired/i.test(h) ? 'هذا الرابط مستخدم من قبل أو انتهت صلاحيته. سجّل دخولك بالحساب الصحيح.' : 'تعذّر فتح الرابط. سجّل دخولك.';
    try { history.replaceState(null, '', location.pathname + location.search + '#acct'); } catch (e) { location.hash = '#acct'; }
    setTimeout(function () { HZ.toast(m); }, 400);
  })();
  // رجوع من رابط تأكيد الحساب: الرابط يؤكد الإيميل فقط ولا يُدخل في الحساب، فنوضح ذلك
  if (/[?&]confirmed=1/.test(location.search)) {
    HZ._confirmed = true;
    try { history.replaceState(null, '', location.pathname + '#acct'); } catch (e) { location.hash = '#acct'; }
  }
  window.addEventListener('hashchange', function () { route(); HZ.sync(); });   // عند فتح أي صفحة: نحدّث الرصيد
  route(); setInterval(tick, 1000);
  if (!HZ.configured) { $('cfgwarn').style.display = 'block'; renderBuy(); return; }
  (async function () {
    await HZ.refresh();
    if (HZ._confirmed) {
      HZ._confirmed = false;
      HZ.toast(HZ.user ? 'تم تأكيد الحساب الجديد. أنت الآن داخل بحساب ' + HZ.user.email + '، وللدخول بالحساب الجديد سجّل خروج ثم ادخل ببياناته.'
                       : 'تم تأكيد حسابك. سجّل دخولك الآن.', 9000);
    }
    await P.loadInfo(); await P.loadPublic();
    setInterval(P.loadInfo, 30000); setInterval(P.loadPublic, 60000);
    setInterval(HZ.sync, 30000);   // وكل 30 ثانية
    document.addEventListener('visibilitychange', function () { if (!document.hidden) HZ.sync(); });   // عند الرجوع للموقع (مهم في الآيفون)
  })();
})();
