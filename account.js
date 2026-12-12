// الحساب: تسجيل الدخول، الشحن، السحب، التذاكر
(function () {
  var HZ = window.HZ, $ = HZ.$, esc = HZ.esc, nf = HZ.nf;
  var A = HZ.acct = { mode: 'in', busy: false, wd: null, open: {} };

  // رابط الدعوة: ?ref=CODE يُحفظ ويُعبّأ تلقائياً في نموذج التسجيل
  (function () {
    var r = '';
    try { r = (new URLSearchParams(location.search).get('ref') || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 12); } catch (e) {}
    if (r) { try { localStorage.setItem('hz_ref', r); } catch (e) {} A.mode = 'up'; }
  })();
  // يمسح كود الدعوة من الجهاز والرابط (بعد التسجيل أو الدخول أو الخروج) حتى لا يُنسب حساب آخر لنفس الداعي
  function clearRef() {
    try { localStorage.removeItem('hz_ref'); } catch (e) {}
    if (location.search) try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  }
  function savedRef() { try { return localStorage.getItem('hz_ref') || ''; } catch (e) { return ''; } }
  function refLink() { return location.origin + location.pathname + '?ref=' + encodeURIComponent((HZ.profile && HZ.profile.ref_code) || '') + '#acct'; }
  function freeText() { var f = (HZ.profile && HZ.profile.free_tickets) || 0; return f > 0 ? '+ ' + f + ' تذكرة هدية إضافية' : ''; }

  var KIND = { topup: 'شحن', ticket: 'شراء تذكرة', prize: 'جائزة', withdraw: 'تحويل الجائزة', withdraw_refund: 'استرجاع تحويل', adjust: 'تسوية', ticket_refund: 'إرجاع ثمن تذكرة' };
  var ST = { pending: 'خلال 24 ساعة', approved: 'تمت الموافقة', rejected: 'مرفوض', paid: 'تم التحويل' };
  function inf(k, d) { return HZ.info && HZ.info[k] != null ? HZ.info[k] : d; }

  // ---------- العرض الرئيسي ----------
  A.render = function () {
    var box = $('acct');
    if (!HZ.configured) { box.innerHTML = '<div class="card"><h2>حسابي</h2><p class="mut">الموقع قيد الإعداد.</p></div>'; return; }
    if (HZ.recovery) { box.innerHTML = recoveryHtml(); return; }
    if (!HZ.user) { box.innerHTML = authHtml(); HZ.capMount('au-cap'); return; }
    box.innerHTML = mainHtml();
    HZ.capMount('wd-cap');
    A.load();
  };
  HZ.onAuth(function () {
    if (HZ.user) { clearRef(); if (A.mode === 'up') A.mode = 'in'; }
    if (!A.busy && location.hash === '#acct') A.render();
    if (location.hash === '#tickets') A.renderTickets();
  });
  // التحديث التلقائي: نغيّر الرصيد وعدد التذاكر في مكانهما فقط، بدون مسح النماذج
  HZ.onSync(function (changed) {
    if (location.hash === '#acct' && HZ.user && !HZ.recovery && $('ac-bal')) {
      $('ac-bal').textContent = nf(HZ.balance) + ' ج.س';
      var t = $('ac-tk'); if (t) t.textContent = 'تذاكري' + (HZ.myTickets ? ' (' + HZ.myTickets + ' في السحب القادم)' : '');
      var fr = $('ac-free'); if (fr) fr.textContent = freeText();
      if (!A.busy) A.load();
    }
    if (location.hash === '#tickets' && changed) A.renderTickets();
  });

  // ---------- تسجيل الدخول والتسجيل ----------
  function authHtml() {
    var m = A.mode, h = '<div class="card"><h2>' + (m === 'in' ? 'تسجيل الدخول' : m === 'up' ? 'إنشاء حساب مجاني' : 'استعادة كلمة المرور') + '</h2>';
    h += '<p class="mut">' + (m === 'up' ? 'التسجيل والمشاركة مجانيان بالكامل، ولا نطلب منك أي رسوم في أي وقت.' : 'حسابك يحفظ تذاكرك المجانية ويطابقها تلقائياً بعد كل سحب.') + '</p>';
    if (m === 'up') h += '<label>الاسم</label><input type="text" id="au-name" maxlength="40" autocomplete="name">';
    h += '<label>البريد الإلكتروني</label><input type="email" id="au-email" autocomplete="email" dir="ltr">';
    if (m === 'up') h += '<label>رقم الهاتف</label><input type="tel" id="au-phone" autocomplete="tel" dir="ltr" placeholder="0912345678">' +
      '<div class="mut">رقم واحد لكل حساب. من خارج السودان اكتب الرقم مع رمز الدولة.</div>';
    if (m !== 'reset') h += '<label>كلمة المرور</label><input type="password" id="au-pass" autocomplete="' + (m === 'in' ? 'current-password' : 'new-password') + '">';
    if (m === 'up') h += '<div class="mut">' + HZ.PASS_HINT + '</div>';
    if (m === 'up' && inf('ref_enabled', true) !== false) h += '<label>كود الدعوة (اختياري)</label><input type="text" id="au-ref" maxlength="12" dir="ltr" value="' + esc(savedRef()) + '">';
    if (m === 'up') h += '<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" id="au-age" style="width:auto"> أؤكد أن عمري 18 سنة فأكثر</label>';
    if (HZ.capOn) h += '<div id="au-cap" style="margin-top:10px"></div>';
    h += '<div class="msg" id="au-msg"></div><button class="btn" id="au-btn" onclick="HZ.acct.submitAuth()">' + (m === 'in' ? 'دخول' : m === 'up' ? 'إنشاء الحساب' : 'إرسال رابط الاستعادة') + '</button>';
    h += '<p style="text-align:center">';
    if (m !== 'in') h += '<button class="lnk" onclick="HZ.acct.setMode(\'in\')">عندي حساب، تسجيل دخول</button>';
    if (m !== 'up') h += '<button class="lnk" onclick="HZ.acct.setMode(\'up\')">إنشاء حساب جديد</button>';
    if (m === 'in') h += '<br><button class="lnk" onclick="HZ.acct.setMode(\'reset\')">نسيت كلمة المرور؟</button>';
    return h + '</p></div>';
  }
  A.setMode = function (m) { A.mode = m; A.render(); };
  function msg(id, t, good) { var e = $(id); if (e) { e.textContent = t; e.className = 'msg' + (good ? ' good' : ''); } }

  A.submitAuth = async function () {
    var m = A.mode, email = $('au-email').value.trim(), pass = $('au-pass') ? $('au-pass').value : '', btn = $('au-btn'), cap = HZ.capToken('au-cap');
    if (!email) return msg('au-msg', 'أدخل بريدك الإلكتروني');
    if (m === 'in' && !pass) return msg('au-msg', 'أدخل كلمة المرور');
    if (m === 'up' && !HZ.strongPass(pass)) return msg('au-msg', 'كلمة المرور: ' + HZ.PASS_HINT);
    if (cap === null) return msg('au-msg', 'أكمل التحقق (أنا لست روبوتاً) أولاً');
    btn.disabled = true;
    try {
      if (m === 'in') {
        var r = await HZ.sb.auth.signInWithPassword({ email: email, password: pass, options: { captchaToken: cap } });
        if (r.error) throw r.error;
        location.hash = '#home';
      } else if (m === 'up') {
        var name = $('au-name').value.trim(), phone = $('au-phone').value.trim();
        if (name.length < 2) return msg('au-msg', 'أدخل اسمك');
        if (!phone) return msg('au-msg', 'أدخل رقم هاتفك');
        if (!$('au-age').checked) return msg('au-msg', 'يجب تأكيد أن عمرك 18 سنة فأكثر');
        var av = await HZ.rpc('phone_available', { p_phone: phone });
        if (av === 'invalid') return msg('au-msg', 'رقم الهاتف غير صحيح');
        if (av === 'taken') return msg('au-msg', 'رقم الهاتف مسجّل في حساب آخر');
        var ref = $('au-ref') ? $('au-ref').value.replace(/[^A-Za-z0-9]/g, '').toUpperCase() : '', meta = { name: name, phone: phone };
        if (ref) meta.ref = ref;
        var s = await HZ.sb.auth.signUp({ email: email, password: pass, options: { data: meta, captchaToken: cap, emailRedirectTo: location.origin + location.pathname + '?confirmed=1' } });
        if (s.error) throw s.error;
        clearRef();
        if (s.data.user && s.data.user.identities && s.data.user.identities.length === 0) return msg('au-msg', 'هذا البريد مسجّل من قبل، سجّل دخولك');
        if (!s.data.session) { msg('au-msg', 'تم إرسال رابط التأكيد إلى بريدك. افتحه ثم سجّل دخولك.', true); return; }
        location.hash = '#home';
      } else {
        var p = await HZ.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname, captchaToken: cap });
        if (p.error) throw p.error;
        msg('au-msg', 'إذا كان البريد مسجّلاً سيصلك رابط الاستعادة.', true); return;
      }
    } catch (e) { msg('au-msg', HZ.errMsg(e)); }
    finally { btn.disabled = false; HZ.capReset('au-cap'); }
  };
  A.logout = async function () { A.open = {}; A.mode = 'in'; clearRef(); await HZ.sb.auth.signOut(); HZ.toast('تم تسجيل الخروج'); };

  function recoveryHtml() {
    return '<div class="card"><h2>كلمة مرور جديدة</h2><label>كلمة المرور الجديدة</label><input type="password" id="rc-pass" autocomplete="new-password"><div class="mut">' + HZ.PASS_HINT + '</div><div class="msg" id="rc-msg"></div><button class="btn" onclick="HZ.acct.saveNewPass()">حفظ</button></div>';
  }
  A.saveNewPass = async function () {
    var p = $('rc-pass').value;
    if (!HZ.strongPass(p)) return msg('rc-msg', 'كلمة المرور: ' + HZ.PASS_HINT);
    var r = await HZ.sb.auth.updateUser({ password: p });
    if (r.error) return msg('rc-msg', HZ.errMsg(r.error));
    HZ.recovery = false; HZ.toast('تم تغيير كلمة المرور'); A.render();
  };

  // ---------- صفحة الحساب ----------
  var BANKS = ['بنكك (بنك الخرطوم)', 'فوري (بنك فيصل)', 'أوكاش (بنك أم درمان)', 'بنك آخر'];
  function mainHtml() {
    var p = HZ.profile || {}, minW = inf('min_withdraw', 1000);
    var h = '';
    if (p.blocked) h += '<div class="pausebar">حسابك موقوف مؤقتاً. تواصل مع الدعم لمعرفة السبب.</div>';
    if (!p.phone) h += '<div class="note">أضف رقم هاتفك من «الإعدادات» بالأسفل حتى تقدر تأخذ تذاكرك المجانية. <button class="lnk" onclick="HZ.acct.openSt()">أضف الرقم</button></div>';
    h += '<div class="card hero"><div>أهلاً ' + esc(p.name || '') + '</div><div style="opacity:.85">أرباحك</div><div class="big" id="ac-bal">' + nf(HZ.balance) + ' ج.س</div><div id="ac-free" style="font-weight:700">' + freeText() + '</div></div>';
    h += '<a class="card mytk" href="#tickets"><span id="ac-tk">تذاكري' + (HZ.myTickets ? ' (' + HZ.myTickets + ' في السحب القادم)' : '') + '</span><span class="tag">عرض</span></a>';

    h += '<div class="card"><h2>تحويل الجائزة</h2>' +
      '<p class="note ok2">تُحوَّل جائزتك خلال 24 ساعة إلى أي حساب تطلبه. لا توجد أي رسوم.</p>' +
      '<p class="mut">الحد الأدنى ' + nf(minW) + ' ج.س. نرسل رمز تأكيد إلى بريدك لحماية أرباحك.</p>' +
      '<label>المبلغ (ج.س)</label><input type="tel" id="wd-amt" inputmode="numeric" value="' + (HZ.balance >= minW ? HZ.balance : '') + '">' +
      '<label>الحساب</label><select id="wd-bank" onchange="HZ.acct.bankChange()">' + BANKS.map(function (b) { return '<option>' + b + '</option>'; }).join('') + '</select>' +
      '<input type="text" id="wd-bank2" maxlength="40" placeholder="اسم البنك" style="display:none;margin-top:8px">' +
      '<label>رقم الحساب</label><input type="tel" id="wd-acc" inputmode="numeric" dir="ltr">' +
      '<label>اسم صاحب الحساب</label><input type="text" id="wd-name" maxlength="60">' +
      (HZ.capOn ? '<div id="wd-cap" style="margin-top:10px"></div>' : '') +
      '<div class="msg" id="wd-msg"></div><button class="btn" id="wd-send" onclick="HZ.acct.wdCode()">إرسال رمز التأكيد إلى بريدي</button>' +
      '<div id="wd-s2" style="display:none"><label>الرمز الذي وصل إلى ' + esc(HZ.user.email) + '</label><input type="tel" id="wd-code" inputmode="numeric" maxlength="10" dir="ltr"><button class="btn" id="wd-go" style="margin-top:10px" onclick="HZ.acct.wdConfirm()">تأكيد وإرسال طلب التحويل</button></div></div>';
    if (inf('ref_enabled', true) !== false && p.ref_code) {
      var rt = inf('ref_tickets', 1);
      h += fold('ref', 'ادعُ صديقاً',
        '<p class="mut">شارك رابطك. عندما يسجّل صديقك ويشارك في أول سحب، يأخذ كل منكما ' + rt + ' تذكرة هدية إضافية.</p>' +
        '<label>كود الدعوة</label><div class="item"><b dir="ltr" style="font-size:18px">' + esc(p.ref_code) + '</b></div>' +
        '<label>رابط الدعوة</label><input type="text" id="ref-link" readonly dir="ltr" value="' + esc(refLink()) + '" onclick="this.select()">' +
        '<div class="row2"><button class="btn sec" onclick="HZ.acct.copyRef()">نسخ الرابط</button><a class="btn" target="_blank" rel="noopener" href="' + esc(A.waLink()) + '">واتساب</a></div>' +
        '<div class="mut" id="ref-stats" style="margin-top:10px"></div>');
    }
    h += fold('wdl', 'طلبات التحويل', '<div class="list" id="wd-list"><span class="mut">...</span></div>');
    h += fold('lg', 'كشف الحساب', '<div class="list" id="lg-list"><span class="mut">...</span></div>');
    h += fold('st', 'الإعدادات',
      '<label>الاسم</label><input type="text" id="st-name" maxlength="40" value="' + esc(p.name || '') + '">' +
      '<label>رقم الهاتف (مطلوب للمشاركة)</label><input type="tel" id="st-phone" dir="ltr" placeholder="0912345678" value="' + esc(p.phone || '') + '">' +
      '<div class="mut">رقم واحد لكل حساب. من خارج السودان اكتب الرقم مع رمز الدولة.</div>' +
      '<div class="msg" id="st-msg"></div><button class="btn sec" onclick="HZ.acct.saveProfile()">حفظ</button>');
    h += '<div class="card"><button class="btn sec" onclick="HZ.acct.logout()">تسجيل الخروج</button></div>';
    return h;
  }
  function fold(k, title, body) {
    return '<details class="card fold" id="fd-' + k + '"' + (A.open[k] ? ' open' : '') + ' ontoggle="HZ.acct.tog(\'' + k + '\', this.open)"><summary><h2>' + title + '</h2></summary><div class="fold-b">' + body + '</div></details>';
  }
  A.tog = function (k, on) { A.open[k] = !!on; };
  A.openSt = function () { A.open.st = true; var d = $('fd-st'); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth' }); var i = $('st-phone'); if (i) i.focus(); } };
  A.bankChange = function () { var o = $('wd-bank2'); if (o) o.style.display = $('wd-bank').value === 'بنك آخر' ? 'block' : 'none'; };

  A.waLink = function () {
    return 'https://wa.me/?text=' + encodeURIComponent('شارك مجاناً في سحب الجمعة على حظّك. ما في أي رسوم، والجوائز من الرعاة. سجّل من رابطي، ولما تشارك أول مرة ناخد الاتنين تذكرة هدية: ' + refLink());
  };
  A.copyRef = function () {
    var t = refLink(), el = $('ref-link');
    function old() { if (el) { el.select(); try { document.execCommand('copy'); HZ.toast('تم نسخ الرابط'); } catch (e) { HZ.toast('انسخ الرابط يدوياً'); } } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { HZ.toast('تم نسخ الرابط'); }, old);
    else old();
  };
  function shut(k) { A.open[k] = false; var d = $('fd-' + k); if (d) d.open = false; }

  A.wdCode = async function () {
    var amt = parseInt(($('wd-amt').value || '').replace(/[^\d]/g, ''), 10), acc = $('wd-acc').value.trim(), nm = $('wd-name').value.trim(),
        bank = $('wd-bank').value === 'بنك آخر' ? $('wd-bank2').value.trim() : $('wd-bank').value, minW = inf('min_withdraw', 1000), cap = HZ.capToken('wd-cap');
    if (!amt || amt < minW) return msg('wd-msg', 'الحد الأدنى للتحويل ' + nf(minW) + ' ج.س');
    if (amt > HZ.balance) return msg('wd-msg', 'المبلغ أكبر من أرباحك');
    if (bank.length < 2) return msg('wd-msg', 'اكتب اسم البنك');
    if (!/^\d{4,30}$/.test(acc)) return msg('wd-msg', 'رقم الحساب غير صحيح (أرقام فقط)');
    if (nm.length < 3) return msg('wd-msg', 'أدخل اسم صاحب الحساب');
    if (cap === null) return msg('wd-msg', 'أكمل التحقق (أنا لست روبوتاً) أولاً');
    A.wd = { amount: amt, account: acc, name: nm, bank: bank };
    $('wd-send').disabled = true;
    try {
      var r = await HZ.sb.auth.signInWithOtp({ email: HZ.user.email, options: { shouldCreateUser: false, captchaToken: cap } });
      if (r.error) throw r.error;
      msg('wd-msg', 'أرسلنا رمز التأكيد إلى بريدك، أدخله بالأسفل.', true);
      $('wd-s2').style.display = 'block';
    } catch (e) { msg('wd-msg', HZ.errMsg(e)); }
    finally { $('wd-send').disabled = false; HZ.capReset('wd-cap'); }
  };
  A.wdConfirm = async function () {
    var code = $('wd-code').value.trim();
    if (!A.wd) return msg('wd-msg', 'أعد إرسال الرمز');
    if (code.length < 4) return msg('wd-msg', 'أدخل الرمز');
    $('wd-go').disabled = true; A.busy = true;
    try {
      var v = await HZ.sb.auth.verifyOtp({ email: HZ.user.email, token: code, type: 'email' });
      if (v.error) throw v.error;
      await HZ.rpc('request_withdrawal', { p_amount: A.wd.amount, p_account: A.wd.account, p_name: A.wd.name, p_bank: A.wd.bank });
      A.wd = null; HZ.toast('تم إرسال طلب التحويل. يصلك المبلغ خلال 24 ساعة');
      A.busy = false; await HZ.refresh(); A.render();
    } catch (e) { msg('wd-msg', HZ.errMsg(e)); }
    finally { A.busy = false; var b = $('wd-go'); if (b) b.disabled = false; }
  };

  A.saveProfile = async function () {
    var name = $('st-name').value.trim(), phone = $('st-phone').value.trim();
    if (name.length < 2) return msg('st-msg', 'أدخل اسمك');
    if (!phone) return msg('st-msg', 'رقم الهاتف مطلوب للمشاركة');
    if ((phone.replace(/[^\d]/g, '') !== ((HZ.profile && HZ.profile.phone) || '').replace(/[^\d]/g, ''))) {
      var av = await HZ.rpc('phone_available', { p_phone: phone });
      if (av === 'invalid') return msg('st-msg', 'رقم الهاتف غير صحيح');
      if (av === 'taken') return msg('st-msg', 'رقم الهاتف مسجّل في حساب آخر');
    }
    var r = await HZ.sb.from('profiles').update({ name: name, phone: phone }).eq('id', HZ.user.id);
    if (r.error) return msg('st-msg', HZ.errMsg(r.error));
    msg('st-msg', ''); shut('st'); HZ.toast('تم الحفظ'); await HZ.refresh();
  };

  // خيار إظهار الاسم في قائمة الفائزين (في صفحة تذاكري، يُحفظ فور الضغط)
  A.saveShow = async function (el) {
    el.disabled = true;
    var r = await HZ.sb.from('profiles').update({ show_name: el.checked }).eq('id', HZ.user.id);
    el.disabled = false;
    if (r.error) { el.checked = !el.checked; return HZ.toast(HZ.errMsg(r.error)); }
    if (HZ.profile) HZ.profile.show_name = el.checked;
    HZ.toast(el.checked ? 'سيظهر اسمك في قائمة الفائزين إذا فزت' : 'لن يظهر اسمك في قائمة الفائزين');
  };

  // ---------- القوائم ----------
  A.load = async function () {
    var uid = HZ.user.id, S = HZ.sb;
    var q = await Promise.all([
      null,
      S.from('withdrawals').select('*').eq('user_id', uid).order('id', { ascending: false }).limit(10),
      S.from('ledger').select('*').eq('user_id', uid).order('id', { ascending: false }).limit(20)
    ]);
    function put(id, html) { var e = $(id); if (e) e.innerHTML = html; }
    var none = '<span class="mut">لا يوجد.</span>';
    put('wd-list', (q[1].data || []).map(function (w) {
      return '<div class="item"><span>' + nf(w.amount) + ' ج.س → ' + esc(w.bank_name ? w.bank_name + ' ' : '') + esc(w.bank_account) + '<br><span class="mut">' + HZ.date(w.created_at) + (w.pay_ref ? ' — عملية ' + esc(w.pay_ref) : '') + '</span>' +
        (w.status === 'rejected' && w.admin_note ? '<br><span class="neg">السبب: ' + esc(w.admin_note) + '</span>' : '') + '</span><span class="tag ' + w.status + '">' + ST[w.status] + '</span></div>';
    }).join('') || none);
    if ($('ref-stats')) {
      try {
        var rs = await HZ.rpc('my_referrals');
        put('ref-stats', 'سجّل برابطك: ' + nf(rs.invited) + ' — شاركوا وأخذتم التذكرة: ' + nf(rs.rewarded));
      } catch (e) {}
    }
    put('lg-list', (q[2].data || []).map(function (l) {
      return '<div class="item"><span>' + (KIND[l.kind] || l.kind) + (l.note ? ' — ' + esc(l.note) : '') + '<br><span class="mut">' + HZ.date(l.created_at) + '</span></span><b dir="ltr" class="' + (l.amount < 0 ? 'neg' : 'pos') + '">' + (l.amount > 0 ? '+' : '') + nf(l.amount) + '</b></div>';
    }).join('') || none);
  };

  // ---------- صفحة تذاكري ----------
  A.renderTickets = async function () {
    var box = $('tickets'); if (!box) return;
    if (!HZ.configured) { box.innerHTML = '<div class="card"><h2>تذاكري</h2><p class="mut">الموقع قيد الإعداد.</p></div>'; return; }
    if (!HZ.user) { box.innerHTML = '<div class="card"><h2>تذاكري</h2><p class="mut">سجّل دخولك لترى تذاكرك.</p><a class="btn" href="#acct">تسجيل / دخول</a></div>'; return; }
    var r = await HZ.sb.from('tickets').select('id,numbers,matches,prize,free,lucky,draw_id,draws(draw_time,status,numbers)').eq('user_id', HZ.user.id).order('id', { ascending: false }).limit(200);
    var T = r.data || [], groups = [], idx = {};
    T.forEach(function (t) {
      if (idx[t.draw_id] == null) { idx[t.draw_id] = groups.length; groups.push({ draw: t.draws || {}, id: t.draw_id, list: [] }); }
      groups[idx[t.draw_id]].list.push(t);
    });
    var h = '<div class="card"><h2>تذاكري</h2><div class="mut">كل تذاكرك محفوظة هنا وتُطابَق تلقائياً بعد كل سحب.</div>' +
      '<label class="chk"><input type="checkbox" id="tk-show"' + (HZ.profile && HZ.profile.show_name ? ' checked' : '') + ' onchange="HZ.acct.saveShow(this)"> أظهر اسمي في قائمة الفائزين إذا فزت</label></div>';
    if (!groups.length) h += '<div class="card"><p class="mut">لا توجد تذاكر بعد.</p><a class="btn" href="#buy">خذ تذكرتك المجانية</a></div>';
    groups.forEach(function (g) {
      var st = g.draw.status, dn = st === 'done' ? g.draw.numbers : null;
      var title = st === 'open' ? 'السحب القادم' : st === 'cancelled' ? 'سحب ملغي' : 'سحب';
      var won = g.list.reduce(function (s, t) { return s + (Number(t.prize) || 0); }, 0);
      h += '<div class="card"><h2>' + title + ' <span class="tag">' + g.list.length + ' تذكرة</span></h2><div class="mut" style="margin-bottom:8px">' + (g.draw.draw_time ? HZ.date(g.draw.draw_time) : '') +
        (st === 'cancelled' ? ' — السحب أُلغي، وأُعيدت تذاكرك الهدية إلى حسابك' : '') + (won > 0 ? ' — ربحت ' + nf(won) + ' ج.س' : '') + '</div>';
      if (dn) h += '<div class="bl" style="margin-bottom:8px">' + dn.map(function (n) { return '<i class="mb">' + n + '</i>'; }).join('') + '</div><div class="mut" style="margin-bottom:8px">↑ أرقام السحب</div>';
      h += '<div class="list">' + g.list.map(function (t) {
        var balls = t.numbers.map(function (n) { return '<i class="' + (dn && dn.indexOf(n) > -1 ? 'mh' : 'mb') + '">' + n + '</i>'; }).join('');
        var s = st === 'open' ? '<span class="mut">بانتظار السحب</span>' : st === 'cancelled' ? '<span class="mut">ملغاة</span>' :
          (t.prize > 0 ? '<span class="tag">ربحت ' + nf(t.prize) + ' ج.س' + (t.lucky ? ' (جائزة حظ)' : '') + '</span>' : '<span class="mut">طابقت ' + (t.matches || 0) + '</span>');
        return '<div class="item col"><span class="bl">' + balls + '</span><span class="between"><span class="mut">تذكرة #' + t.id + (t.free ? ' — هدية' : '') + '</span>' + s + '</span></div>';
      }).join('') + '</div></div>';
    });
    box.innerHTML = h;
  };
})();
