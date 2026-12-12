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
  function freeText() { var f = (HZ.profile && HZ.profile.free_tickets) || 0; return f > 0 ? '+ ' + f + ' تذكرة مجانية' : ''; }

  var KIND = { topup: 'شحن', ticket: 'شراء تذكرة', prize: 'جائزة', withdraw: 'سحب', withdraw_refund: 'استرجاع سحب', adjust: 'تسوية', ticket_refund: 'إرجاع ثمن تذكرة' };
  var ST = { pending: 'بانتظار المراجعة', approved: 'تمت الموافقة', rejected: 'مرفوض', paid: 'تم الدفع' };
  function inf(k, d) { return HZ.info && HZ.info[k] != null ? HZ.info[k] : d; }

  // ---------- العرض الرئيسي ----------
  A.render = function () {
    var box = $('acct');
    if (!HZ.configured) { box.innerHTML = '<div class="card"><h2>حسابي</h2><p class="mut">الموقع قيد الإعداد.</p></div>'; return; }
    if (HZ.recovery) { box.innerHTML = recoveryHtml(); return; }
    if (!HZ.user) { box.innerHTML = authHtml(); return; }
    box.innerHTML = mainHtml();
    A.destChange();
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
    var m = A.mode, h = '<div class="card"><h2>' + (m === 'in' ? 'تسجيل الدخول' : m === 'up' ? 'إنشاء حساب' : 'استعادة كلمة المرور') + '</h2>';
    h += '<p class="mut">الحساب يحفظ تذاكرك ويطابقها تلقائياً بعد السحب، ويتيح لك شحن رصيدك مسبقاً.</p>';
    if (m === 'up') h += '<label>الاسم</label><input type="text" id="au-name" maxlength="40" autocomplete="name">';
    h += '<label>البريد الإلكتروني</label><input type="email" id="au-email" autocomplete="email" dir="ltr">';
    if (m !== 'reset') h += '<label>كلمة المرور</label><input type="password" id="au-pass" autocomplete="' + (m === 'in' ? 'current-password' : 'new-password') + '">';
    if (m === 'up' && inf('ref_enabled', true) !== false) h += '<label>كود الدعوة (اختياري)</label><input type="text" id="au-ref" maxlength="12" dir="ltr" value="' + esc(savedRef()) + '">';
    if (m === 'up') h += '<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" id="au-age" style="width:auto"> أؤكد أن عمري 18 سنة فأكثر</label>';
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
    var m = A.mode, email = $('au-email').value.trim(), pass = $('au-pass') ? $('au-pass').value : '', btn = $('au-btn');
    if (!email) return msg('au-msg', 'أدخل بريدك الإلكتروني');
    if (m !== 'reset' && pass.length < 6) return msg('au-msg', 'كلمة المرور 6 أحرف على الأقل');
    btn.disabled = true;
    try {
      if (m === 'in') {
        var r = await HZ.sb.auth.signInWithPassword({ email: email, password: pass });
        if (r.error) throw r.error;
        location.hash = '#home';
      } else if (m === 'up') {
        var name = $('au-name').value.trim();
        if (name.length < 2) return msg('au-msg', 'أدخل اسمك');
        if (!$('au-age').checked) return msg('au-msg', 'يجب تأكيد أن عمرك 18 سنة فأكثر');
        var ref = $('au-ref') ? $('au-ref').value.replace(/[^A-Za-z0-9]/g, '').toUpperCase() : '', meta = { name: name };
        if (ref) meta.ref = ref;
        var s = await HZ.sb.auth.signUp({ email: email, password: pass, options: { data: meta, emailRedirectTo: location.origin + location.pathname + '?confirmed=1' } });
        if (s.error) throw s.error;
        clearRef();
        if (s.data.user && s.data.user.identities && s.data.user.identities.length === 0) return msg('au-msg', 'هذا البريد مسجّل من قبل، سجّل دخولك');
        if (!s.data.session) { msg('au-msg', 'تم إرسال رابط التأكيد إلى بريدك. افتحه ثم سجّل دخولك.', true); return; }
        location.hash = '#home';
      } else {
        var p = await HZ.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
        if (p.error) throw p.error;
        msg('au-msg', 'إذا كان البريد مسجّلاً سيصلك رابط الاستعادة.', true); return;
      }
    } catch (e) { msg('au-msg', HZ.errMsg(e)); }
    finally { btn.disabled = false; }
  };
  A.logout = async function () { A.open = {}; A.mode = 'in'; clearRef(); await HZ.sb.auth.signOut(); HZ.toast('تم تسجيل الخروج'); };

  function recoveryHtml() {
    return '<div class="card"><h2>كلمة مرور جديدة</h2><label>كلمة المرور الجديدة</label><input type="password" id="rc-pass" autocomplete="new-password"><div class="msg" id="rc-msg"></div><button class="btn" onclick="HZ.acct.saveNewPass()">حفظ</button></div>';
  }
  A.saveNewPass = async function () {
    var p = $('rc-pass').value;
    if (p.length < 6) return msg('rc-msg', 'كلمة المرور 6 أحرف على الأقل');
    var r = await HZ.sb.auth.updateUser({ password: p });
    if (r.error) return msg('rc-msg', HZ.errMsg(r.error));
    HZ.recovery = false; HZ.toast('تم تغيير كلمة المرور'); A.render();
  };

  // ---------- صفحة الحساب ----------
  function mainHtml() {
    var p = HZ.profile || {}, minW = inf('min_withdraw', 50000), minT = inf('min_topup', 10000), maxT = inf('max_topup', 100000), C = HZ.cfg;
    var bankOn = inf('bankak_enabled', true) !== false, fawryOn = inf('fawry_enabled', false) === true;
    var h = '';
    if (p.blocked) h += '<div class="pausebar">حسابك موقوف مؤقتاً. تواصل مع الدعم لمعرفة السبب.</div>';
    h += '<div class="card hero"><div>أهلاً ' + esc(p.name || '') + '</div><div style="opacity:.85">رصيدك</div><div class="big" id="ac-bal">' + nf(HZ.balance) + ' ج.س</div><div id="ac-free" style="font-weight:700">' + freeText() + '</div></div>';
    h += '<a class="card mytk" href="#tickets"><span id="ac-tk">تذاكري' + (HZ.myTickets ? ' (' + HZ.myTickets + ' في السحب القادم)' : '') + '</span><span class="tag">عرض</span></a>';

    h += '<div class="card"><h2>شحن الرصيد</h2>';
    h += '<label>المبلغ (ج.س)</label><input type="tel" id="tp-amt" value="' + minT + '" inputmode="numeric">';
    h += '<div class="mut">من ' + nf(minT) + ' إلى ' + nf(maxT) + ' ج.س للطلب الواحد</div>';
    h += '<div class="chips">' + [10000, 20000, 50000, 100000].filter(function (v) { return v >= minT && v <= maxT; }).map(function (v) { return '<button class="chip" onclick="document.getElementById(\'tp-amt\').value=' + v + '">' + nf(v) + '</button>'; }).join('') + '</div>';
    h += '<label>طريقة الدفع</label><div class="pay">' +
      '<label' + (bankOn ? '' : ' class="off"') + '><input type="radio" name="tpm" value="bankak"' + (bankOn ? ' checked' : ' disabled') + ' onchange="HZ.acct.destChange()"><span>بنكك' + (bankOn ? '' : '<br><small>قريباً</small>') + '</span></label>' +
      '<label' + (fawryOn ? '' : ' class="off"') + '><input type="radio" name="tpm" value="fawry"' + (fawryOn ? '' : ' disabled') + ' onchange="HZ.acct.destChange()"><span>فوري' + (fawryOn ? '' : '<br><small>قريباً</small>') + '</span></label>' +
      '<label class="off"><input type="radio" name="tpm" disabled><span>فيزا<br><small>قريباً</small></span></label></div>';
    h += '<div class="item" id="tp-dest" style="margin-top:10px"></div>';
    h += '<label>رقم العملية</label><input type="text" id="tp-ref" maxlength="40" dir="ltr" placeholder="الرقم الظاهر في إيصال التحويل">';
    h += '<label>اسم أو رقم حساب بنكك الذي حوّلت منه</label><input type="text" id="tp-sender" maxlength="80" placeholder="مثال: محمد أحمد / 1234567">';
    h += '<label>صورة الإيصال (سكرين شوت)</label><input type="file" id="tp-file" accept="image/*" onchange="HZ.acct.preview()"><img id="tp-prev" class="thumb" alt="" style="display:none">';
    h += '<p class="note">تتم معالجة طلبات الشحن خلال 24 ساعة كحد أقصى. اشحن قبل السحب بوقت كافٍ.<br>ملاحظة: رقم العملية والصورة لا يُقبلان أكثر من مرة، وكل طلب يُطابَق مع الحساب البنكي قبل إضافة الرصيد.</p>';
    h += '<div class="msg" id="tp-msg"></div><button class="btn" id="tp-btn" onclick="HZ.acct.topup()">إرسال طلب الشحن</button></div>';
    // باقي الأقسام: قائمة، كل قسم ينفتح عند الضغط عليه
    h += fold('wd', 'سحب الرصيد',
      '<p class="mut">السحب إلى حساب بنكك فقط. الحد الأدنى ' + nf(minW) + ' ج.س، ويحتاج تأكيد بريدك بالرمز.</p>' +
      '<label>المبلغ (ج.س)</label><input type="tel" id="wd-amt" inputmode="numeric">' +
      '<label>رقم حساب بنكك</label><input type="tel" id="wd-acc" inputmode="numeric" dir="ltr">' +
      '<label>اسم صاحب الحساب</label><input type="text" id="wd-name" maxlength="60">' +
      '<div class="msg" id="wd-msg"></div><button class="btn sec" id="wd-send" onclick="HZ.acct.wdCode()">إرسال رمز التأكيد إلى بريدي</button>' +
      '<div id="wd-s2" style="display:none"><label>الرمز الذي وصل إلى ' + esc(HZ.user.email) + '</label><input type="tel" id="wd-code" inputmode="numeric" maxlength="10" dir="ltr"><button class="btn" id="wd-go" style="margin-top:10px" onclick="HZ.acct.wdConfirm()">تأكيد وإرسال طلب السحب</button></div>');
    if (inf('ref_enabled', true) !== false && p.ref_code) {
      var rt = inf('ref_tickets', 1);
      h += fold('ref', 'ادعُ صديقاً',
        '<p class="mut">شارك رابطك. لما صاحبك يسجّل ويشحن رصيده أول مرة، كل واحد فيكم ياخد ' + rt + ' تذكرة مجانية.</p>' +
        '<label>كود الدعوة</label><div class="item"><b dir="ltr" style="font-size:18px">' + esc(p.ref_code) + '</b></div>' +
        '<label>رابط الدعوة</label><input type="text" id="ref-link" readonly dir="ltr" value="' + esc(refLink()) + '" onclick="this.select()">' +
        '<div class="row2"><button class="btn sec" onclick="HZ.acct.copyRef()">نسخ الرابط</button><a class="btn" target="_blank" rel="noopener" href="' + esc(A.waLink()) + '">واتساب</a></div>' +
        '<div class="mut" id="ref-stats" style="margin-top:10px"></div>');
    }
    h += fold('tpl', 'طلبات الشحن', '<div class="list" id="tp-list"><span class="mut">...</span></div>');
    h += fold('wdl', 'طلبات السحب', '<div class="list" id="wd-list"><span class="mut">...</span></div>');
    h += fold('lg', 'كشف الحساب', '<div class="list" id="lg-list"><span class="mut">...</span></div>');
    h += fold('st', 'الإعدادات',
      '<label>الاسم</label><input type="text" id="st-name" maxlength="40" value="' + esc(p.name || '') + '">' +
      '<label>رقم الهاتف (اختياري)</label><input type="tel" id="st-phone" value="' + esc(p.phone || '') + '">' +
      '<div class="msg" id="st-msg"></div><button class="btn sec" onclick="HZ.acct.saveProfile()">حفظ</button>');
    h += '<div class="card"><button class="btn sec" onclick="HZ.acct.logout()">تسجيل الخروج</button></div>';
    return h;
  }
  function fold(k, title, body) {
    return '<details class="card fold" id="fd-' + k + '"' + (A.open[k] ? ' open' : '') + ' ontoggle="HZ.acct.tog(\'' + k + '\', this.open)"><summary><h2>' + title + '</h2></summary><div class="fold-b">' + body + '</div></details>';
  }
  A.tog = function (k, on) { A.open[k] = !!on; };

  A.waLink = function () {
    return 'https://wa.me/?text=' + encodeURIComponent('جرّب حظّك في سحب الجمعة. سجّل من رابطي، ولما تشحن أول مرة ناخد الاتنين تذكرة مجانية: ' + refLink());
  };
  A.copyRef = function () {
    var t = refLink(), el = $('ref-link');
    function old() { if (el) { el.select(); try { document.execCommand('copy'); HZ.toast('تم نسخ الرابط'); } catch (e) { HZ.toast('انسخ الرابط يدوياً'); } } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { HZ.toast('تم نسخ الرابط'); }, old);
    else old();
  };
  function shut(k) { A.open[k] = false; var d = $('fd-' + k); if (d) d.open = false; }

  A.destChange = function () {
    var r = document.querySelector('input[name=tpm]:checked'), d = $('tp-dest'); if (!d) return;
    if (!r) { d.innerHTML = '<span class="mut">لا توجد طريقة دفع متاحة حالياً.</span>'; return; }
    var o = r.value === 'fawry' ? HZ.cfg.FAWRY : HZ.cfg.BANKAK;
    d.innerHTML = '<span>حوّل المبلغ إلى:<br><b dir="ltr">' + esc(o.account) + '</b><br><span class="mut">' + esc(o.name) + '</span></span>';
  };
  A.preview = function () {
    var f = $('tp-file').files[0], im = $('tp-prev');
    if (!f) { im.style.display = 'none'; return; }
    im.src = URL.createObjectURL(f); im.style.display = 'block';
  };

  function compress(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        function enc(max, q, cb) {
          var sc = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * sc)); c.height = Math.max(1, Math.round(img.height * sc));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          c.toBlob(function (b) { cb(b); }, 'image/jpeg', q);
        }
        enc(1100, .72, function (b) {
          if (b && b.size > 950000) enc(800, .5, function (b2) { URL.revokeObjectURL(u); b2 ? res(b2) : rej(new Error('img')); });
          else { URL.revokeObjectURL(u); b ? res(b) : rej(new Error('img')); }
        });
      };
      img.onerror = function () { rej(new Error('img')); };
      img.src = u;
    });
  }
  // بصمة الملف الأصلي، لكشف استخدام نفس الصورة في حسابات متعددة
  async function fileHash(file) {
    try {
      var d = new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()));
      return Array.prototype.map.call(d, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    } catch (e) { return null; }
  }

  A.topup = async function () {
    var amt = parseInt(($('tp-amt').value || '').replace(/[^\d]/g, ''), 10),
        mEl = document.querySelector('input[name=tpm]:checked'),
        ref = $('tp-ref').value.trim(), sender = $('tp-sender').value.trim(), f = $('tp-file').files[0], btn = $('tp-btn'),
        minT = inf('min_topup', 10000), maxT = inf('max_topup', 100000);
    if (!mEl) return msg('tp-msg', 'اختر طريقة الدفع');
    if (!amt || amt < minT || amt > maxT) return msg('tp-msg', 'المبلغ من ' + nf(minT) + ' إلى ' + nf(maxT) + ' ج.س');
    if (ref.replace(/[^A-Za-z0-9]/g, '').length < 4) return msg('tp-msg', 'أدخل رقم العملية');
    if (sender.length < 3) return msg('tp-msg', 'أدخل اسم أو رقم حساب بنكك الذي حوّلت منه');
    if (!f) return msg('tp-msg', 'أرفق صورة الإيصال');
    btn.disabled = true; A.busy = true; msg('tp-msg', 'جارٍ الإرسال...');
    try {
      var hash = await fileHash(f), blob = await compress(f), path = HZ.user.id + '/' + Date.now() + '.jpg';
      var up = await HZ.sb.storage.from('receipts').upload(path, blob, { contentType: 'image/jpeg' });
      if (up.error) throw up.error;
      await HZ.rpc('request_topup', { p_amount: amt, p_method: mEl.value, p_ref: ref, p_path: path, p_hash: hash, p_sender: sender });
      HZ.toast('تم إرسال الطلب، تتم المعالجة خلال 24 ساعة');
      $('tp-ref').value = ''; $('tp-sender').value = ''; $('tp-file').value = ''; $('tp-prev').style.display = 'none'; msg('tp-msg', '');
      A.load();
    } catch (e) { msg('tp-msg', HZ.errMsg(e)); }
    finally { btn.disabled = false; A.busy = false; }
  };

  A.wdCode = async function () {
    var amt = parseInt(($('wd-amt').value || '').replace(/[^\d]/g, ''), 10), acc = $('wd-acc').value.trim(), nm = $('wd-name').value.trim(),
        minW = inf('min_withdraw', 50000);
    if (!amt || amt < minW) return msg('wd-msg', 'الحد الأدنى للسحب ' + nf(minW) + ' ج.س');
    if (amt > HZ.balance) return msg('wd-msg', 'رصيدك لا يكفي');
    if (!/^\d{4,20}$/.test(acc)) return msg('wd-msg', 'رقم حساب بنكك غير صحيح');
    if (nm.length < 3) return msg('wd-msg', 'أدخل اسم صاحب الحساب');
    A.wd = { amount: amt, account: acc, name: nm };
    $('wd-send').disabled = true;
    try {
      var r = await HZ.sb.auth.signInWithOtp({ email: HZ.user.email, options: { shouldCreateUser: false } });
      if (r.error) throw r.error;
      msg('wd-msg', 'أرسلنا رمز التأكيد إلى بريدك، أدخله بالأسفل.', true);
      $('wd-s2').style.display = 'block';
    } catch (e) { msg('wd-msg', HZ.errMsg(e)); }
    finally { $('wd-send').disabled = false; }
  };
  A.wdConfirm = async function () {
    var code = $('wd-code').value.trim();
    if (!A.wd) return msg('wd-msg', 'أعد إرسال الرمز');
    if (code.length < 4) return msg('wd-msg', 'أدخل الرمز');
    $('wd-go').disabled = true; A.busy = true;
    try {
      var v = await HZ.sb.auth.verifyOtp({ email: HZ.user.email, token: code, type: 'email' });
      if (v.error) throw v.error;
      await HZ.rpc('request_withdrawal', { p_amount: A.wd.amount, p_account: A.wd.account, p_name: A.wd.name });
      A.wd = null; A.open.wd = false; HZ.toast('تم إرسال طلب السحب للمراجعة');
      A.busy = false; await HZ.refresh(); A.render();
    } catch (e) { msg('wd-msg', HZ.errMsg(e)); }
    finally { A.busy = false; var b = $('wd-go'); if (b) b.disabled = false; }
  };

  A.saveProfile = async function () {
    var name = $('st-name').value.trim(), phone = $('st-phone').value.trim().replace(/[\s-]/g, '');
    if (name.length < 2) return msg('st-msg', 'أدخل اسمك');
    if (phone && !/^\+?\d{8,15}$/.test(phone)) return msg('st-msg', 'رقم الهاتف غير صحيح (أو اتركه فارغاً)');
    var r = await HZ.sb.from('profiles').update({ name: name, phone: phone || null }).eq('id', HZ.user.id);
    if (r.error) return msg('st-msg', HZ.errMsg(r.error));
    msg('st-msg', ''); shut('st'); HZ.toast('تم الحفظ'); HZ.refresh();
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
      S.from('topups').select('*').eq('user_id', uid).order('id', { ascending: false }).limit(10),
      S.from('withdrawals').select('*').eq('user_id', uid).order('id', { ascending: false }).limit(10),
      S.from('ledger').select('*').eq('user_id', uid).order('id', { ascending: false }).limit(20)
    ]);
    function put(id, html) { var e = $(id); if (e) e.innerHTML = html; }
    var none = '<span class="mut">لا يوجد.</span>';
    put('tp-list', (q[0].data || []).map(function (t) {
      return '<div class="item"><span>' + nf(t.amount) + ' ج.س — ' + (t.method === 'fawry' ? 'فوري' : 'بنكك') + '<br><span class="mut">' + HZ.date(t.created_at) + '</span>' +
        (t.status === 'rejected' && t.admin_note ? '<br><span class="neg">السبب: ' + esc(t.admin_note) + '</span>' : '') + '</span><span class="tag ' + t.status + '">' + ST[t.status] + '</span></div>';
    }).join('') || none);
    put('wd-list', (q[1].data || []).map(function (w) {
      return '<div class="item"><span>' + nf(w.amount) + ' ج.س → ' + esc(w.bank_account) + '<br><span class="mut">' + HZ.date(w.created_at) + (w.pay_ref ? ' — عملية ' + esc(w.pay_ref) : '') + '</span>' +
        (w.status === 'rejected' && w.admin_note ? '<br><span class="neg">السبب: ' + esc(w.admin_note) + '</span>' : '') + '</span><span class="tag ' + w.status + '">' + ST[w.status] + '</span></div>';
    }).join('') || none);
    if ($('ref-stats')) {
      try {
        var rs = await HZ.rpc('my_referrals');
        put('ref-stats', 'سجّل برابطك: ' + nf(rs.invited) + ' — شحنوا وأخذتم التذكرة: ' + nf(rs.rewarded));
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
    var r = await HZ.sb.from('tickets').select('id,numbers,matches,prize,free,draw_id,draws(draw_time,status,numbers)').eq('user_id', HZ.user.id).order('id', { ascending: false }).limit(200);
    var T = r.data || [], groups = [], idx = {};
    T.forEach(function (t) {
      if (idx[t.draw_id] == null) { idx[t.draw_id] = groups.length; groups.push({ draw: t.draws || {}, id: t.draw_id, list: [] }); }
      groups[idx[t.draw_id]].list.push(t);
    });
    var h = '<div class="card"><h2>تذاكري</h2><div class="mut">كل تذاكرك محفوظة هنا وتُطابَق تلقائياً بعد كل سحب.</div>' +
      '<label class="chk"><input type="checkbox" id="tk-show"' + (HZ.profile && HZ.profile.show_name ? ' checked' : '') + ' onchange="HZ.acct.saveShow(this)"> أظهر اسمي في قائمة الفائزين إذا فزت</label></div>';
    if (!groups.length) h += '<div class="card"><p class="mut">لا توجد تذاكر بعد.</p><a class="btn" href="#buy">اشترِ تذكرتك الأولى</a></div>';
    groups.forEach(function (g) {
      var st = g.draw.status, dn = st === 'done' ? g.draw.numbers : null;
      var title = st === 'open' ? 'السحب القادم' : st === 'cancelled' ? 'سحب ملغي' : 'سحب';
      var won = g.list.reduce(function (s, t) { return s + (Number(t.prize) || 0); }, 0);
      h += '<div class="card"><h2>' + title + ' <span class="tag">' + g.list.length + ' تذكرة</span></h2><div class="mut" style="margin-bottom:8px">' + (g.draw.draw_time ? HZ.date(g.draw.draw_time) : '') +
        (st === 'cancelled' ? ' — أُعيد ثمن التذاكر إلى رصيدك' : '') + (won > 0 ? ' — ربحت ' + nf(won) + ' ج.س' : '') + '</div>';
      if (dn) h += '<div class="bl" style="margin-bottom:8px">' + dn.map(function (n) { return '<i class="mb">' + n + '</i>'; }).join('') + '</div><div class="mut" style="margin-bottom:8px">↑ أرقام السحب</div>';
      h += '<div class="list">' + g.list.map(function (t) {
        var balls = t.numbers.map(function (n) { return '<i class="' + (dn && dn.indexOf(n) > -1 ? 'mh' : 'mb') + '">' + n + '</i>'; }).join('');
        var s = st === 'open' ? '<span class="mut">بانتظار السحب</span>' : st === 'cancelled' ? '<span class="mut">ملغاة</span>' :
          (t.prize > 0 ? '<span class="tag">ربحت ' + nf(t.prize) + ' ج.س</span>' : '<span class="mut">طابقت ' + (t.matches || 0) + '</span>');
        return '<div class="item col"><span class="bl">' + balls + '</span><span class="between"><span class="mut">تذكرة #' + t.id + (t.free ? ' — مجانية' : '') + '</span>' + s + '</span></div>';
      }).join('') + '</div></div>';
    });
    box.innerHTML = h;
  };
})();
