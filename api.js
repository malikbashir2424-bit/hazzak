// الاتصال بقاعدة البيانات وأدوات مشتركة
(function () {
  var C = window.HZ_CONFIG || {};
  var HZ = window.HZ = { cfg: C, user: null, profile: null, balance: 0, myTickets: 0, info: null, listeners: [] };

  HZ.configured = /^https:\/\//.test(C.SUPABASE_URL || '') && (C.SUPABASE_ANON_KEY || '').length > 40 && !!window.supabase;
  HZ.sb = HZ.configured ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY) : null;

  HZ.$ = function (id) { return document.getElementById(id); };
  HZ.nf = function (n) { return Number(n || 0).toLocaleString('en-US'); };
  HZ.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  HZ.date = function (s) {
    try { return new Date(s).toLocaleString('en-GB', { timeZone: 'Africa/Khartoum', dateStyle: 'medium', timeStyle: 'short' }); }
    catch (e) { return String(s); }
  };
  HZ.toast = function (m, ms) {
    var t = HZ.$('toast'); if (!t) return;
    t.textContent = m; t.className = 'on';
    clearTimeout(HZ._tt); HZ._tt = setTimeout(function () { t.className = ''; }, ms || 3000);
  };

  var ERR = {
    not_authenticated: 'سجّل دخولك أولاً',
    invalid_numbers: 'اختر 7 أرقام مختلفة من 1 إلى 49',
    sales_closed: 'تم إغلاق المبيعات لهذا السحب',
    insufficient_balance: 'رصيدك لا يكفي، اشحن حسابك',
    ticket_limit: 'أخذت كل تذاكرك المجانية لهذا السحب. ادعُ صديقاً لتذاكر هدية إضافية',
    phone_required: 'أضف رقم هاتفك من «حسابي» ← الإعدادات أولاً',
    duplicate_phone: 'رقم الهاتف مسجّل في حساب آخر',
    invalid_phone: 'رقم الهاتف غير صحيح',
    duplicate_ref: 'رقم العملية مستخدم من قبل',
    too_many_pending: 'لديك طلبات شحن كثيرة قيد المراجعة، انتظر معالجتها',
    invalid_amount: 'المبلغ غير صحيح',
    invalid_method: 'طريقة الدفع غير صحيحة',
    invalid_ref: 'رقم العملية غير صحيح',
    invalid_receipt: 'تعذّر قبول صورة الإيصال',
    below_min_withdraw: 'المبلغ أقل من الحد الأدنى للسحب',
    invalid_account: 'رقم الحساب أو الاسم غير صحيح',
    email_not_verified: 'أكّد بريدك بالرمز أولاً',
    forbidden: 'غير مصرح',
    not_found: 'الطلب غير موجود',
    already_reviewed: 'تمت مراجعة هذا الطلب من قبل',
    sales_paused: 'المبيعات متوقفة مؤقتاً',
    account_blocked: 'حسابك موقوف، تواصل مع الدعم',
    duplicate_receipt: 'هذه الصورة مستخدمة في طلب آخر',
    method_disabled: 'طريقة الدفع هذه غير متاحة حالياً',
    invalid_sender: 'أدخل اسم أو رقم حساب بنكك الذي حوّلت منه',
    note_required: 'اكتب السبب (3 أحرف على الأقل)',
    invalid_setting: 'إعداد غير معروف',
    invalid_value: 'القيمة غير مقبولة',
    invalid_target: 'لا يمكن تنفيذ هذا على حسابك أنت',
    no_open_draw: 'لا يوجد سحب مفتوح'
  };
  HZ.errMsg = function (e) {
    var m = (e && e.message) || String(e || '');
    if (ERR[m]) return ERR[m];
    if (/Invalid login credentials/i.test(m)) return 'البريد أو كلمة المرور غير صحيحة';
    if (/already registered/i.test(m)) return 'هذا البريد مسجّل من قبل، سجّل دخولك';
    if (/Email not confirmed/i.test(m)) return 'أكّد بريدك من الرابط الذي وصلك أولاً';
    if (/Invalid TOTP|invalid.*code/i.test(m)) return 'رمز التطبيق غير صحيح، اكتب الرمز الظاهر الآن';
    if (/expired or is invalid|Token has expired/i.test(m)) return 'الرمز غير صحيح أو منتهي';
    if (/rate limit/i.test(m)) return 'تجاوزنا الحد المسموح لإرسال الإيميلات حالياً. حاول مرة أخرى بعد ساعة';
    if (/Database error saving new user/i.test(m)) return 'تعذّر إنشاء الحساب بسبب خطأ في قاعدة البيانات';
    if (/seconds/i.test(m)) return 'انتظر دقيقة قبل إعادة المحاولة';
    if (/Password should|weak.?password|password.*(contain|characters)/i.test(m)) return 'كلمة المرور ضعيفة: 8 خانات على الأقل، فيها حرف كبير وحرف صغير ورقم';
    if (/captcha/i.test(m)) return 'أكمل التحقق (أنا لست روبوتاً) ثم حاول مرة أخرى';
    if (/valid email|invalid format/i.test(m)) return 'البريد الإلكتروني غير صحيح';
    return 'حدث خطأ، حاول مرة أخرى' + (m ? ' (' + m.slice(0, 120) + ')' : '');
  };

  // كلمة المرور: 8 خانات على الأقل، فيها حرف كبير وحرف صغير ورقم
  HZ.strongPass = function (p) { return /[a-z]/.test(p) && /[A-Z]/.test(p) && /[0-9]/.test(p) && p.length >= 8; };
  HZ.PASS_HINT = '8 خانات على الأقل، فيها حرف كبير (A-Z) وحرف صغير (a-z) ورقم';

  // Captcha (Cloudflare Turnstile): يعمل فقط إذا وُضع المفتاح في config.js
  var CAP = { key: C.TURNSTILE_SITE_KEY || '', tok: {}, wid: {}, loading: false };
  HZ.capOn = !!CAP.key;
  HZ.capMount = function (id) {
    if (!CAP.key) return;
    delete CAP.tok[id];
    function go() {
      var el = document.getElementById(id); if (!el || !window.turnstile) return;
      el.innerHTML = '';
      CAP.wid[id] = window.turnstile.render(el, { sitekey: CAP.key, language: 'ar',
        callback: function (t) { CAP.tok[id] = t; }, 'expired-callback': function () { delete CAP.tok[id]; } });
    }
    if (window.turnstile) return go();
    (HZ._capQ = HZ._capQ || []).push(go);
    if (CAP.loading) return;
    CAP.loading = true;
    window.hzCapReady = function () { (HZ._capQ || []).forEach(function (f) { f(); }); HZ._capQ = []; };
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=hzCapReady'; s.async = true;
    document.head.appendChild(s);
  };
  HZ.capToken = function (id) { return CAP.key ? (CAP.tok[id] || null) : undefined; };
  HZ.capReset = function (id) {
    delete CAP.tok[id];
    if (CAP.key && window.turnstile && CAP.wid[id] != null) try { window.turnstile.reset(CAP.wid[id]); } catch (e) {}
  };

  HZ.rpc = async function (name, args) {
    var r = await HZ.sb.rpc(name, args || {});
    if (r.error) throw r.error;
    return r.data;
  };
  HZ.onAuth = function (fn) { HZ.listeners.push(fn); };
  HZ.syncListeners = [];
  HZ.onSync = function (fn) { HZ.syncListeners.push(fn); };

  HZ.refresh = async function () {
    if (!HZ.configured) return;
    try {
      var s = await HZ.sb.auth.getSession();
      HZ.user = s.data && s.data.session ? s.data.session.user : null;
      if (HZ.user) {
        var p = await HZ.sb.from('profiles').select('*').eq('id', HZ.user.id).maybeSingle();
        HZ.profile = p.data || null;
        try { HZ.balance = Number(await HZ.rpc('my_balance')); } catch (e) { HZ.balance = 0; }
        try { HZ.myTickets = Number(await HZ.rpc('my_ticket_count')) || 0; } catch (e) { HZ.myTickets = 0; }
      } else { HZ.profile = null; HZ.balance = 0; HZ.myTickets = 0; }
    } catch (e) { console.error(e); }
    HZ.listeners.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
  };

  // تحديث خفيف للرصيد وعدد التذاكر بدون إعادة رسم الصفحة (لا يمسح ما يكتبه المستخدم في النماذج)
  HZ.sync = async function () {
    if (!HZ.configured || HZ._syncing) return;
    HZ._syncing = true;
    try {
      var s = await HZ.sb.auth.getSession();
      var u = s.data && s.data.session ? s.data.session.user : null;
      if ((u ? u.id : null) !== (HZ.user ? HZ.user.id : null)) { HZ._syncing = false; await HZ.refresh(); return; }
      if (!u) return;
      var p = await HZ.sb.from('profiles').select('*').eq('id', u.id).maybeSingle();
      if (p.error || !p.data) return;
      var bal = Number(await HZ.rpc('my_balance'));
      var tk = Number(await HZ.rpc('my_ticket_count')) || 0;
      var old = HZ.profile || {}, np = p.data;
      var big = !!old.is_admin !== !!np.is_admin || !!old.blocked !== !!np.blocked;
      var changed = bal !== HZ.balance || tk !== HZ.myTickets || old.name !== np.name || old.free_tickets !== np.free_tickets;
      HZ.user = u; HZ.profile = np; HZ.balance = bal; HZ.myTickets = tk;
      if (big) HZ.listeners.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
      else HZ.syncListeners.forEach(function (f) { try { f(changed); } catch (e) { console.error(e); } });
    } catch (e) { console.error(e); }
    finally { HZ._syncing = false; }
  };

  if (HZ.configured) {
    HZ.sb.auth.onAuthStateChange(function (ev) {
      if (ev === 'PASSWORD_RECOVERY') HZ.recovery = true;
      if (ev !== 'TOKEN_REFRESHED') setTimeout(HZ.refresh, 0);
    });
  }
})();
