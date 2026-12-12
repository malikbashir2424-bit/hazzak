// لوحة الإدارة (تظهر للحسابات التي is_admin = true فقط، والحماية الحقيقية في قاعدة البيانات)
(function () {
  var HZ = window.HZ, $ = HZ.$, esc = HZ.esc, nf = HZ.nf;
  var AD = HZ.admin = { tab: 'topups', stats: null };
  var CLS = ['7 أرقام (الجاكبوت)', '6 أرقام', '5 أرقام', '4 أرقام', '3 أرقام'];
  var DOW = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var LOGS = { topup_approved: 'قبول شحن', topup_rejected: 'رفض شحن', withdraw_paid: 'دفع سحب', withdraw_rejected: 'رفض سحب', balance_adjust: 'تسوية رصيد',
    user_blocked: 'إيقاف حساب', user_unblocked: 'إعادة تفعيل حساب', admin_granted: 'منح صلاحية إدارة', admin_revoked: 'سحب صلاحية إدارة', pool_add: 'إضافة لصندوق الجوائز',
    setting: 'تعديل إعداد', shares: 'تعديل نسب الجوائز', paused: 'إيقاف مؤقت للسحب', resumed: 'استئناف السحب', draw_now: 'إطلاق السحب مبكراً', reschedule: 'تعديل موعد السحب', draw_cancelled: 'إلغاء السحب', jackpot_guarantee: 'تمويل الجاكبوت المضمون', referral_reward: 'مكافأة دعوة صديق', ad_saved: 'حفظ إعلان', ad_deleted: 'حذف إعلان' };
  var ROWS = [
    ['ticket_price', 'سعر التذكرة (ج.س)'], ['max_tickets', 'أقصى تذاكر للحساب في السحب الواحد'], ['min_topup', 'أقل مبلغ شحن (ج.س)'],
    ['max_topup', 'أقصى مبلغ شحن للطلب الواحد (ج.س)'], ['min_withdraw', 'أقل مبلغ سحب (ج.س)'], ['max_pending_topups', 'أقصى طلبات شحن معلّقة للحساب'],
    ['payout_pct', 'نسبة صندوق الجوائز من المبيعات %'], ['jackpot_cap', 'سقف الجاكبوت (ج.س)'], ['close_minutes', 'إغلاق المبيعات قبل السحب (دقيقة)'],
    ['draw_hour_utc', 'ساعة السحب الأسبوعي بتوقيت UTC (19 = 9 مساءً بتوقيت السودان)']];

  function num(id) { return parseInt((($(id) || {}).value || '').replace(/[^\d-]/g, ''), 10); }
  function flag(cls, t) { return '<span class="flag ' + cls + '">' + t + '</span>'; }
  async function act(fn, okMsg, keepBody) {
    try { await fn(); HZ.toast(okMsg); await AD.load(keepBody); if (HZ.app) HZ.app.loadInfo(); if (HZ.sync) HZ.sync(); }
    catch (e) { HZ.toast(HZ.errMsg(e)); }
  }
  // نموذج قابل للطي: مغلق افتراضياً، ويُغلق تلقائياً بعد الحفظ لأن الصفحة تُعاد رسمها
  function fold(title, body, card) {
    return card ? '<details class="card fold"><summary><h2>' + title + '</h2></summary><div class="fold-b">' + body + '</div></details>'
                : '<details class="fold"><summary><h3>' + title + '</h3></summary><div class="fold-b">' + body + '</div></details>';
  }
  function isAdmin() { return HZ.configured && HZ.profile && HZ.profile.is_admin; }

  // ---------- التحقق بخطوتين (رمز من تطبيق المصادقة) قبل فتح اللوحة ----------
  // مقفول حالياً. يوم الأمان: غيّر false إلى true، ثم نفّذ 05-admin-mfa.sql بعد تسجيل التطبيق
  var MFA_REQUIRED = false;
  function mfaCard(inner) { return '<div class="card"><h2>تأمين لوحة الإدارة</h2>' + inner + '</div>'; }
  function codeBox(btn) {
    return '<label>الرمز المكوّن من 6 أرقام</label><input type="tel" id="mfa-code" inputmode="numeric" maxlength="6" dir="ltr" autocomplete="one-time-code">' +
      '<div class="msg" id="mfa-msg"></div><button class="btn" id="mfa-btn" onclick="HZ.admin.mfaVerify()">' + btn + '</button>';
  }
  async function mfaGate(box) {
    var a = await HZ.sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (a.error) throw a.error;
    if (a.data.currentLevel === 'aal2') return true;
    if (a.data.nextLevel === 'aal2') {
      var F = await HZ.sb.auth.mfa.listFactors();
      if (F.error) throw F.error;
      AD.factor = F.data.totp[0].id;
      box.innerHTML = mfaCard('<p class="mut">افتح تطبيق المصادقة واكتب الرمز الظاهر لحظّك.</p>' + codeBox('دخول اللوحة'));
      return false;
    }
    box.innerHTML = mfaCard('<p class="mut">جارٍ التجهيز...</p>');
    var L = await HZ.sb.auth.mfa.listFactors();
    var old = ((L.data && L.data.all) || []).filter(function (f) { return f.status !== 'verified'; });
    for (var i = 0; i < old.length; i++) { try { await HZ.sb.auth.mfa.unenroll({ factorId: old[i].id }); } catch (e) {} }
    var e = await HZ.sb.auth.mfa.enroll({ factorType: 'totp', issuer: 'Hazaak', friendlyName: 'admin-' + Date.now() });
    if (e.error) throw e.error;
    AD.factor = e.data.id;
    box.innerHTML = mfaCard('<p class="mut">مرة واحدة فقط: حمّل تطبيق Google Authenticator أو Microsoft Authenticator على جوالك، ثم امسح الرمز أو أدخل المفتاح يدوياً. بعدها ستحتاج رمز التطبيق عند كل دخول للوحة.</p>' +
      '<img class="thumb" style="background:#fff;max-width:220px;padding:8px" src="' + esc(e.data.totp.qr_code) + '" alt="رمز QR">' +
      '<label>المفتاح (للإدخال اليدوي)</label><code dir="ltr" style="display:block;word-break:break-all;text-align:left">' + esc(e.data.totp.secret) + '</code>' +
      '<p><a class="lnk" href="' + esc(e.data.totp.uri) + '">فتح في تطبيق المصادقة (من نفس الجوال)</a></p>' + codeBox('تأكيد وتفعيل'));
    return false;
  }
  AD.mfaVerify = async function () {
    var c = (($('mfa-code') || {}).value || '').replace(/\D/g, ''), m = $('mfa-msg'), b = $('mfa-btn');
    if (c.length !== 6) { m.textContent = 'أدخل الرمز المكوّن من 6 أرقام'; return; }
    b.disabled = true;
    var r = await HZ.sb.auth.mfa.challengeAndVerify({ factorId: AD.factor, code: c });
    b.disabled = false;
    if (r.error) { m.textContent = HZ.errMsg(r.error); return; }
    HZ.toast('تم التحقق'); AD.render();
  };

  AD.render = async function () {
    var box = $('admin');
    if (!isAdmin()) { box.innerHTML = '<div class="card"><h2>الإدارة</h2><p class="mut">غير مصرح. سجّل دخولك بحساب الإدارة.</p></div>'; return; }
    if (MFA_REQUIRED) {
      if (AD.gating) return;
      AD.gating = true;
      try { if (!(await mfaGate(box))) return; }
      catch (e) { box.innerHTML = mfaCard('<p class="mut">' + esc(HZ.errMsg(e)) + '</p>'); return; }
      finally { AD.gating = false; }
    }
    box.innerHTML = '<div class="card"><h2>لوحة الإدارة</h2><div class="stats" id="ad-stats"><span class="mut">...</span></div><div class="mut" id="ad-carry" style="margin-top:8px"></div></div>' +
      '<div class="card" id="ad-draw"></div><div class="chips tabs" id="ad-tabs"></div><div id="ad-body"></div>';
    AD.load();
  };

  AD.load = async function (keepBody) {
    if (!isAdmin() || !$('ad-stats')) return;
    try {
      var st = AD.stats = await HZ.rpc('admin_stats');
      $('ad-stats').innerHTML = [['مستخدمون', st.users], ['تذاكر', st.tickets], ['مبيعات ج.س', st.sales], ['أرصدة المستخدمين ج.س', st.balances_total], ['إجمالي الشحن ج.س', st.topups_total], ['إجمالي المسحوب ج.س', st.withdrawn_total]].map(function (x) {
        return '<div><b>' + nf(x[1]) + '</b><span class="mut">' + x[0] + '</span></div>';
      }).join('');
      $('ad-carry').textContent = 'المرحَّل: ' + (st.carry || []).map(function (v, i) { return CLS[i] + ' ' + nf(v); }).join(' | ');
      drawCard(st);
      tabs(st);
    } catch (e) { $('ad-stats').innerHTML = '<span class="mut">' + esc(HZ.errMsg(e)) + '</span>'; return; }
    if (!keepBody) AD.show();
  };

  // ---------- التحكم بالسحب ----------
  function drawCard(st) {
    var d = st.draw, h = '<h2>التحكم بالسحب ' + (st.paused ? '<span class="tag rejected">متوقف ⏸</span>' : '<span class="tag approved">يعمل</span>') + '</h2>';
    if (!d) h += '<p class="mut">لا يوجد سحب مفتوح حالياً' + (st.paused ? ' (السحب متوقف، لن يُفتح سحب جديد حتى الاستئناف)' : ' (سيُفتح تلقائياً خلال دقيقة)') + '.</p>';
    else h += '<div class="item"><span>سحب #' + d.id + ' — يبدأ <b>' + HZ.date(d.draw_time) + '</b><br><span class="mut">تُغلق المبيعات: ' + HZ.date(d.close_time) + '</span><br>' +
      nf(d.tickets_count) + ' تذكرة — ' + nf(d.participants) + ' مشارك — مبيعات ' + nf(d.sales) + ' ج.س</span></div>';
    h += '<button class="btn ' + (st.paused ? '' : 'sec') + '" style="margin-top:10px" onclick="HZ.admin.pause()">' + (st.paused ? '▶ استئناف المبيعات والسحب' : '⏸ إيقاف مؤقت (يوقف المبيعات والسحب الآلي)') + '</button>';
    if (d) {
      h += fold('إطلاق السحب مبكراً', '<p class="mut">تُغلق المبيعات فوراً، ويبدأ السحب بعد المدة التي تحددها.</p><div class="row2"><input type="tel" id="ad-dn" value="2" inputmode="numeric" style="width:70px"><span class="mut">دقيقة من الآن</span><button class="btn" onclick="HZ.admin.drawNow()">🚀 إطلاق</button></div>');
      h += fold('تعديل موعد السحب', '<p class="mut">بتوقيت السودان.</p><div class="row2"><input type="datetime-local" id="ad-rs"><button class="btn sec" onclick="HZ.admin.reschedule()">تعديل</button></div>');
      h += fold('إلغاء هذا السحب', '<p class="mut">يُلغى السحب ويُعاد ثمن كل التذاكر لأصحابها.</p><div class="row2"><input type="text" id="ad-cr" placeholder="السبب (يُسجَّل)"><button class="btn danger" onclick="HZ.admin.cancelDraw()">إلغاء</button></div>');
    }
    h += '<div class="msg" id="ad-dmsg"></div>';
    h += '<h3 style="margin-top:16px">💰 رقم الجاكبوت</h3>' +
      '<div class="item col"><span>المعروض للزوار الآن: <b>' + nf(st.jackpot_shown) + ' ج.س</b><br><span class="mut">الفعلي من المبيعات والمرحَّل: ' + nf(st.jackpot_real) +
      ' — المضمون منك: ' + nf(st.jackpot_min) + '</span>' + (st.owner_funded > 0 ? '<br><span class="mut">موّلت حتى الآن: ' + nf(st.owner_funded) + ' ج.س</span>' : '') + '</span></div>' +
      fold('تعديل الجاكبوت المضمون', '<label>الجاكبوت المضمون (ج.س) — اكتب 0 للإلغاء</label><div class="row2"><input type="tel" id="ad-jmin" value="' + (st.jackpot_min || 0) + '" inputmode="numeric" dir="ltr"><button class="btn" style="flex:0 0 90px" onclick="HZ.admin.jackpot()">حفظ</button></div>' +
      '<p class="note">هذا الرقم يظهر للزوار ويُدفع كاملاً لو فاز أحد بالـ 7 أرقام. إذا كان الصندوق الفعلي أقل منه، الفرق يُموَّل منك لحظة السحب ويُسجَّل في السجل.</p>');
    $('ad-draw').innerHTML = h;
  }
  AD.jackpot = function () {
    var v = num('ad-jmin');
    if (isNaN(v) || v < 0) return HZ.toast('أدخل رقماً');
    var real = (AD.stats && AD.stats.jackpot_real) || 0;
    if (!confirm(v > real ? 'الجاكبوت المضمون ' + nf(v) + ' ج.س. لو فاز أحد ستدفع الفرق (' + nf(v - real) + ' ج.س حالياً) من جيبك. متأكد؟' : 'حفظ الجاكبوت المضمون ' + nf(v) + ' ج.س؟')) return;
    act(function () { return HZ.rpc('admin_set_setting', { p_key: 'jackpot_min', p_value: v }); }, 'تم تحديث رقم الجاكبوت');
  };
  AD.pause = function () {
    var p = !(AD.stats && AD.stats.paused);
    if (!confirm(p ? 'إيقاف المبيعات والسحب الآلي؟' : 'استئناف المبيعات والسحب؟')) return;
    act(function () { return HZ.rpc('admin_set_paused', { p_paused: p }); }, p ? 'تم الإيقاف المؤقت' : 'تم الاستئناف');
  };
  AD.drawNow = function () {
    var m = num('ad-dn');
    if (!m || m < 1) return HZ.toast('أدخل عدد الدقائق');
    if (!confirm('إغلاق المبيعات فوراً وبدء السحب بعد ' + m + ' دقيقة؟')) return;
    act(function () { return HZ.rpc('admin_draw_now', { p_minutes: m }); }, 'تم إطلاق السحب، سيبدأ بعد ' + m + ' دقيقة');
  };
  AD.reschedule = function () {
    var v = ($('ad-rs') || {}).value;
    if (!v) return HZ.toast('اختر التاريخ والوقت');
    var t = new Date(v + ':00+02:00');   // توقيت السودان UTC+2
    if (isNaN(t)) return HZ.toast('تاريخ غير صحيح');
    if (!confirm('تعديل موعد السحب إلى ' + HZ.date(t) + ' (توقيت السودان)؟')) return;
    act(function () { return HZ.rpc('admin_reschedule_draw', { p_time: t.toISOString() }); }, 'تم تعديل الموعد');
  };
  AD.cancelDraw = function () {
    var r = ($('ad-cr') || {}).value || '';
    if (r.trim().length < 3) return HZ.toast('اكتب سبب الإلغاء');
    if (!confirm('إلغاء السحب بالكامل وإرجاع ثمن كل التذاكر لأصحابها؟ لا يمكن التراجع.')) return;
    act(function () { return HZ.rpc('admin_cancel_draw', { p_reason: r.trim() }); }, 'تم إلغاء السحب وإرجاع المبالغ');
  };

  // ---------- التبويبات ----------
  function tabs(st) {
    var T = [['topups', 'الشحن', st.pending_topups], ['wd', 'السحب', st.pending_withdrawals], ['users', 'المستخدمون'], ['ads', 'الإعلانات'], ['settings', 'الإعدادات'], ['log', 'السجل']];
    $('ad-tabs').innerHTML = T.map(function (t) {
      return '<button class="chip' + (AD.tab === t[0] ? ' on' : '') + '" onclick="HZ.admin.go(\'' + t[0] + '\')">' + t[1] + (t[2] ? ' <b>(' + t[2] + ')</b>' : '') + '</button>';
    }).join('');
  }
  AD.go = function (t) { AD.tab = t; if (AD.stats) tabs(AD.stats); AD.show(); };
  AD.show = function () {
    ({ topups: tabTopups, wd: tabWd, users: tabUsers, ads: function () { HZ.ads.adminTab(); }, settings: tabSettings, log: tabLog })[AD.tab]();
  };
  AD.filter = function (listId, qId) {
    var q = (($(qId) || {}).value || '').trim().toLowerCase();
    [].forEach.call($(listId).children, function (el) { el.style.display = !q || (el.getAttribute('data-q') || '').indexOf(q) > -1 ? '' : 'none'; });
  };

  // ---------- الشحن ----------
  async function tabTopups() {
    $('ad-body').innerHTML = '<div class="card"><h2>طلبات الشحن المعلّقة</h2>' +
      '<p class="note">قبل القبول: افتح تطبيق بنكك وتأكد أن المبلغ <b>وصل فعلاً</b> إلى حسابك بنفس رقم العملية والمبلغ. صورة الإيصال وحدها ليست دليلاً.</p><div class="list" id="ad-tp"><span class="mut">...</span></div></div>' +
      '<div class="card"><h2>آخر الطلبات المراجعة</h2><input type="text" id="ad-thq" placeholder="ابحث بالاسم أو رقم العملية" oninput="HZ.admin.filter(\'ad-th\',\'ad-thq\')"><div class="list" id="ad-th" style="margin-top:8px"></div></div>';
    try {
      var T = await HZ.rpc('admin_pending_topups') || [];
      $('ad-tp').innerHTML = T.map(function (t) {
        var f = [];
        f.push(t.approved_count > 0 ? flag('ok', '✔ شحنات مقبولة سابقاً: ' + t.approved_count + ' (' + nf(t.approved_sum) + ' ج.س)') : flag('', '🆕 أول شحنة لهذا الحساب'));
        if (t.rejected_count > 0) f.push(flag('warn', '⚠ رُفضت له ' + t.rejected_count + ' طلبات سابقاً'));
        if (t.same_phone > 0) f.push(flag('warn', '⚠ نفس رقم الهاتف في ' + t.same_phone + ' حساب آخر'));
        if (t.same_sender_users > 0) f.push(flag('warn', '⚠ نفس اسم المحوِّل ظهر في ' + t.same_sender_users + ' حساب آخر'));
        return '<div class="item col"><span><b>' + esc(t.name) + '</b> — ' + esc(t.email) + (t.phone ? ' — ' + esc(t.phone) : '') + '<br>' + nf(t.amount) + ' ج.س — ' + (t.method === 'fawry' ? 'فوري' : 'بنكك') +
          '<br>رقم العملية: <b dir="ltr">' + esc(t.ref_number) + '</b><br>المحوِّل: <b>' + esc(t.sender || '-') + '</b><br><span class="mut">' + HZ.date(t.created_at) + '</span></span>' +
          '<span class="flags">' + f.join('') + '</span>' +
          '<a id="rc-' + t.id + '" target="_blank" rel="noopener"><span class="mut">جارٍ تحميل الإيصال...</span></a>' +
          '<input type="text" id="tn-' + t.id + '" placeholder="سبب الرفض (يظهر للمستخدم)">' +
          '<span class="between"><button class="btn" style="width:48%" onclick="HZ.admin.topup(' + t.id + ',true)">قبول</button><button class="btn sec" style="width:48%" onclick="HZ.admin.topup(' + t.id + ',false)">رفض</button></span></div>';
      }).join('') || '<span class="mut">لا توجد طلبات.</span>';
      T.forEach(async function (t) {
        var r = await HZ.sb.storage.from('receipts').createSignedUrl(t.receipt_path, 600), a = $('rc-' + t.id);
        if (a && r.data) { a.href = r.data.signedUrl; a.innerHTML = '<img class="thumb" style="display:block" src="' + esc(r.data.signedUrl) + '" alt="الإيصال">'; }
        else if (a) a.innerHTML = '<span class="mut">تعذّر تحميل الإيصال</span>';
      });
      var h = await HZ.sb.from('topups').select('*,profiles(name,phone)').order('id', { ascending: false }).limit(60);
      $('ad-th').innerHTML = (h.data || []).filter(function (t) { return t.status !== 'pending'; }).map(function (t) {
        var p = t.profiles || {};
        return '<div class="item" data-q="' + esc((p.name + ' ' + t.ref_number + ' ' + (t.sender || '')).toLowerCase()) + '"><span><b>' + esc(p.name) + '</b> — ' + nf(t.amount) + ' ج.س<br><span class="mut" dir="ltr">' + esc(t.ref_number) + '</span> <span class="mut">' + HZ.date(t.created_at) + '</span>' +
          (t.admin_note ? '<br><span class="mut">السبب: ' + esc(t.admin_note) + '</span>' : '') + '</span><span class="tag ' + t.status + '">' + (t.status === 'approved' ? 'مقبول' : 'مرفوض') + '</span></div>';
      }).join('') || '<span class="mut">لا يوجد.</span>';
    } catch (e) { $('ad-tp').innerHTML = '<span class="mut">' + esc(HZ.errMsg(e)) + '</span>'; }
  }
  AD.topup = function (id, ok) {
    var note = (($('tn-' + id) || {}).value || '').trim();
    if (!ok && note.length < 3) return HZ.toast('اكتب سبب الرفض');
    if (!confirm(ok ? 'قبول الطلب وإضافة الرصيد؟ (تأكد أن المبلغ وصل في بنكك)' : 'رفض الطلب؟')) return;
    act(function () { return HZ.rpc('admin_review_topup', { p_id: id, p_approve: ok, p_note: note || null }); }, ok ? 'تمت إضافة الرصيد' : 'تم الرفض');
  };

  // ---------- السحب ----------
  async function tabWd() {
    $('ad-body').innerHTML = '<div class="card"><h2>طلبات السحب المعلّقة</h2><p class="note">حوّل المبلغ من بنكك إلى الحساب المذكور ثم سجّل رقم عملية التحويل. عند الرفض يُرجَع المبلغ لرصيد المستخدم تلقائياً.</p><div class="list" id="ad-wd"><span class="mut">...</span></div></div>' +
      '<div class="card"><h2>آخر الطلبات المراجعة</h2><input type="text" id="ad-whq" placeholder="ابحث بالاسم أو رقم الحساب" oninput="HZ.admin.filter(\'ad-wh\',\'ad-whq\')"><div class="list" id="ad-wh" style="margin-top:8px"></div></div>';
    try {
      var W = await HZ.rpc('admin_pending_withdrawals') || [];
      $('ad-wd').innerHTML = W.map(function (w) {
        var f = [flag('', 'شحن مقبول: ' + nf(w.topups_sum) + ' | جوائز: ' + nf(w.prizes_sum) + ' | تذاكر: ' + w.tickets_count)];
        if (w.same_account_users > 0) f.push(flag('warn', '⚠ نفس رقم بنكك مستخدم في ' + w.same_account_users + ' حساب آخر'));
        if (w.tickets_count === 0) f.push(flag('warn', '⚠ لم يشترِ أي تذكرة، سحب لمبلغ مشحون فقط'));
        return '<div class="item col"><span><b>' + esc(w.name) + '</b> — ' + esc(w.email) + (w.phone ? ' — ' + esc(w.phone) : '') + '<br>' + nf(w.amount) + ' ج.س → حساب بنكك <b dir="ltr">' + esc(w.bank_account) + '</b><br>باسم: ' + esc(w.account_name) +
          '<br><span class="mut">' + HZ.date(w.created_at) + '</span></span><span class="flags">' + f.join('') + '</span>' +
          '<input type="text" id="wr-' + w.id + '" placeholder="رقم عملية التحويل" dir="ltr">' +
          '<input type="text" id="wn-' + w.id + '" placeholder="سبب الرفض (يظهر للمستخدم)">' +
          '<span class="between"><button class="btn" style="width:48%" onclick="HZ.admin.wd(' + w.id + ',true)">تم الدفع</button><button class="btn sec" style="width:48%" onclick="HZ.admin.wd(' + w.id + ',false)">رفض</button></span></div>';
      }).join('') || '<span class="mut">لا توجد طلبات.</span>';
      var h = await HZ.sb.from('withdrawals').select('*,profiles(name,phone)').order('id', { ascending: false }).limit(60);
      $('ad-wh').innerHTML = (h.data || []).filter(function (w) { return w.status !== 'pending'; }).map(function (w) {
        var p = w.profiles || {};
        return '<div class="item" data-q="' + esc((p.name + ' ' + w.bank_account).toLowerCase()) + '"><span><b>' + esc(p.name) + '</b> — ' + nf(w.amount) + ' ج.س → <span dir="ltr">' + esc(w.bank_account) + '</span><br><span class="mut">' + HZ.date(w.created_at) +
          (w.pay_ref ? ' — عملية ' + esc(w.pay_ref) : '') + (w.admin_note ? ' — ' + esc(w.admin_note) : '') + '</span></span><span class="tag ' + w.status + '">' + (w.status === 'paid' ? 'مدفوع' : 'مرفوض') + '</span></div>';
      }).join('') || '<span class="mut">لا يوجد.</span>';
    } catch (e) { $('ad-wd').innerHTML = '<span class="mut">' + esc(HZ.errMsg(e)) + '</span>'; }
  }
  AD.wd = function (id, paid) {
    var ref = (($('wr-' + id) || {}).value || '').trim(), note = (($('wn-' + id) || {}).value || '').trim();
    if (paid && ref.length < 3) return HZ.toast('أدخل رقم عملية التحويل أولاً');
    if (!paid && note.length < 3) return HZ.toast('اكتب سبب الرفض');
    if (!confirm(paid ? 'تأكيد أنك حوّلت المبلغ؟' : 'رفض الطلب وإرجاع المبلغ للرصيد؟')) return;
    act(function () { return HZ.rpc('admin_review_withdrawal', { p_id: id, p_paid: paid, p_pay_ref: paid ? ref : null, p_note: note || null }); }, paid ? 'تم تسجيل الدفع' : 'تم الرفض وإرجاع المبلغ');
  };

  // ---------- المستخدمون ----------
  function tabUsers() {
    $('ad-body').innerHTML = '<div class="card"><h2>المستخدمون</h2><div class="row2"><input type="text" id="ad-uq" placeholder="ابحث بالاسم أو الإيميل أو الهاتف"><button class="btn sec" style="flex:0 0 90px" onclick="HZ.admin.users()">بحث</button></div><div class="list" id="ad-ul" style="margin-top:10px"></div></div><div id="ad-ud"></div>';
    AD.users();
  }
  AD.users = async function () {
    try {
      var U = await HZ.rpc('admin_users', { p_search: (($('ad-uq') || {}).value || '').trim(), p_limit: 30 }) || [];
      $('ad-ul').innerHTML = U.map(function (u) {
        return '<div class="item"><span><b>' + esc(u.name) + '</b>' + (u.is_admin ? ' <span class="tag">مدير</span>' : '') + (u.blocked ? ' <span class="tag rejected">موقوف</span>' : '') +
          '<br><span class="mut" dir="ltr">' + esc(u.email) + '</span><br><span class="mut">رصيد ' + nf(u.balance) + ' — ' + u.tickets + ' تذكرة</span></span><button class="btn sec" style="width:auto;padding:6px 14px" onclick="HZ.admin.user(\'' + u.id + '\')">فتح</button></div>';
      }).join('') || '<span class="mut">لا نتائج.</span>';
    } catch (e) { $('ad-ul').innerHTML = '<span class="mut">' + esc(HZ.errMsg(e)) + '</span>'; }
  };
  AD.user = async function (id) {
    try {
      var u = await HZ.rpc('admin_user_detail', { p_id: id }), mine = id === HZ.user.id, f = [];
      if (u.same_phone.length) f.push(flag('warn', '⚠ نفس الهاتف في حسابات أخرى: ' + u.same_phone.map(esc).join('، ')));
      if (u.accounts_used.length) f.push(flag('', 'حسابات بنكك المستخدمة في السحب: ' + u.accounts_used.map(esc).join('، ')));
      var h = '<div class="card"><h2>' + esc(u.name) + (u.is_admin ? ' <span class="tag">مدير</span>' : '') + (u.blocked ? ' <span class="tag rejected">موقوف</span>' : '') + '</h2>' +
        '<div class="mut" dir="ltr" style="text-align:right">' + esc(u.email) + '</div><div class="mut">' + esc(u.phone || 'بدون هاتف') + ' — انضم ' + HZ.date(u.created_at) + '</div>' +
        (u.blocked && u.blocked_note ? '<div class="neg">سبب الإيقاف: ' + esc(u.blocked_note) + '</div>' : '') +
        '<div class="stats" style="margin:10px 0"><div><b>' + nf(u.balance) + '</b><span class="mut">الرصيد</span></div><div><b>' + nf(u.topups_sum) + '</b><span class="mut">شحن مقبول</span></div><div><b>' + nf(u.withdrawn_sum) + '</b><span class="mut">مسحوب</span></div>' +
        '<div><b>' + nf(u.prizes_sum) + '</b><span class="mut">جوائز</span></div><div><b>' + u.tickets + '</b><span class="mut">تذاكر</span></div></div>' +
        '<span class="flags">' + f.join('') + '</span>' +
        fold('تسوية رصيد', '<div class="mut">اكتب مبلغاً موجباً للإضافة أو سالباً للخصم، مع السبب (يظهر في كشف حساب المستخدم).</div>' +
        '<input type="tel" id="au-adj" placeholder="مثال: 10000 أو -5000" dir="ltr"><input type="text" id="au-adjn" placeholder="السبب"><button class="btn sec" onclick="HZ.admin.adjust(\'' + u.id + '\')">تنفيذ التسوية</button>');
      if (!mine) {
        h += (u.blocked ? '<h3 style="margin-top:12px">إعادة تفعيل الحساب</h3><button class="btn" onclick="HZ.admin.block(\'' + u.id + '\',false)">إعادة التفعيل</button>'
                        : fold('إيقاف الحساب', '<input type="text" id="au-bn" placeholder="سبب الإيقاف (للسجل)"><button class="btn danger" onclick="HZ.admin.block(\'' + u.id + '\',true)">إيقاف الحساب</button>')) +
          '<button class="btn sec" style="margin-top:8px" onclick="HZ.admin.role(\'' + u.id + '\',' + (!u.is_admin) + ')">' + (u.is_admin ? 'سحب صلاحية الإدارة' : 'منح صلاحية الإدارة') + '</button>';
      }
      h += '<h3 style="margin-top:12px">آخر الحركات</h3><div class="list">' + (u.ledger || []).map(function (l) {
        return '<div class="item"><span>' + esc(l.kind) + (l.note ? ' — ' + esc(l.note) : '') + '<br><span class="mut">' + HZ.date(l.created_at) + '</span></span><b dir="ltr" class="' + (l.amount < 0 ? 'neg' : 'pos') + '">' + (l.amount > 0 ? '+' : '') + nf(l.amount) + '</b></div>';
      }).join('') + '</div></div>';
      $('ad-ud').innerHTML = h; $('ad-ud').scrollIntoView({ behavior: 'smooth' });
    } catch (e) { HZ.toast(HZ.errMsg(e)); }
  };
  AD.adjust = function (id) {
    var a = num('au-adj'), n = (($('au-adjn') || {}).value || '').trim();
    if (!a) return HZ.toast('أدخل المبلغ');
    if (n.length < 3) return HZ.toast('اكتب السبب');
    if (!confirm('تنفيذ تسوية ' + (a > 0 ? '+' : '') + nf(a) + ' ج.س؟')) return;
    act(async function () { await HZ.rpc('admin_adjust_balance', { p_user: id, p_amount: a, p_note: n }); await AD.user(id); }, 'تمت التسوية', true);
  };
  AD.block = function (id, b) {
    var n = (($('au-bn') || {}).value || '').trim();
    if (b && n.length < 3) return HZ.toast('اكتب سبب الإيقاف');
    if (!confirm(b ? 'إيقاف هذا الحساب؟' : 'إعادة تفعيل الحساب؟')) return;
    act(async function () { await HZ.rpc('admin_set_blocked', { p_user: id, p_blocked: b, p_note: n || null }); await AD.user(id); }, b ? 'تم إيقاف الحساب' : 'تمت إعادة التفعيل', true);
  };
  AD.role = function (id, a) {
    if (!confirm(a ? 'منح هذا الحساب صلاحية الإدارة الكاملة؟' : 'سحب صلاحية الإدارة؟')) return;
    act(async function () { await HZ.rpc('admin_set_role', { p_user: id, p_admin: a }); await AD.user(id); }, 'تم التحديث', true);
  };

  // ---------- الإعدادات ----------
  async function tabSettings() {
    $('ad-body').innerHTML = '<div class="card"><span class="mut">...</span></div>';
    try {
      var S = await HZ.rpc('admin_get_settings'), st = AD.stats || {};
      var h = '<details class="card fold"><summary><h2>الأسعار والحدود والجدولة</h2></summary><div class="fold-b"><p class="mut">التغيير يسري فوراً على العمليات الجديدة. تغيير ساعة أو يوم السحب يسري على السحوبات القادمة، ولتعديل السحب الحالي استخدم «تعديل موعد السحب».</p>';
      ROWS.forEach(function (r) {
        h += '<label>' + r[1] + '</label><div class="row2"><input type="tel" id="s-' + r[0] + '" value="' + S[r[0]] + '" inputmode="numeric" dir="ltr"><button class="btn sec" style="flex:0 0 80px" onclick="HZ.admin.set(\'' + r[0] + '\')">حفظ</button></div>';
      });
      h += '<label>يوم السحب الأسبوعي</label><div class="row2"><select id="s-draw_dow">' + DOW.map(function (d, i) { return '<option value="' + i + '"' + (Number(S.draw_dow) === i ? ' selected' : '') + '>' + d + '</option>'; }).join('') +
        '</select><button class="btn sec" style="flex:0 0 80px" onclick="HZ.admin.set(\'draw_dow\')">حفظ</button></div></div></details>';
      h += '<details class="card fold"><summary><h2>وسائل الدفع</h2></summary><div class="fold-b"><label class="chk"><input type="checkbox" id="s-bankak_enabled"' + (Number(S.bankak_enabled) ? ' checked' : '') + ' onchange="HZ.admin.toggle(\'bankak_enabled\')"> 🏦 بنكك</label>' +
        '<label class="chk"><input type="checkbox" id="s-fawry_enabled"' + (Number(S.fawry_enabled) ? ' checked' : '') + ' onchange="HZ.admin.toggle(\'fawry_enabled\')"> 📱 فوري (عند التعطيل يظهر «قريباً»)</label></div></details>';
      h += '<details class="card fold"><summary><h2>دعوة صديق والإيميلات</h2></summary><div class="fold-b">' +
        '<label class="chk"><input type="checkbox" id="s-ref_enabled"' + (Number(S.ref_enabled) ? ' checked' : '') + ' onchange="HZ.admin.toggle(\'ref_enabled\')"> دعوة صديق مفعّلة</label>' +
        '<label>عدد التذاكر المجانية لكل طرف (عند أول شحنة مقبولة للصديق)</label><div class="row2"><input type="tel" id="s-ref_tickets" value="' + (S.ref_tickets != null ? S.ref_tickets : 1) + '" inputmode="numeric" dir="ltr"><button class="btn sec" style="flex:0 0 80px" onclick="HZ.admin.set(\'ref_tickets\')">حفظ</button></div>' +
        '<label class="chk"><input type="checkbox" id="s-email_enabled"' + (Number(S.email_enabled) ? ' checked' : '') + ' onchange="HZ.admin.toggle(\'email_enabled\')"> إيميلات الإشعارات (الشحن، السحب، الفوز، الدعوة)</label>' +
        '<p class="note">الخطة المجانية في Brevo تسمح بـ 300 إيميل في اليوم، تشمل إيميلات التأكيد ورموز السحب.</p></div></details>';
      h += '<details class="card fold"><summary><h2>نسب الجوائز من الصندوق (%)</h2></summary><div class="fold-b"><div class="shares">' + [1, 2, 3, 4, 5].map(function (i) {
        return '<div><span class="mut">' + CLS[i - 1] + '</span><input type="tel" id="sh-' + i + '" value="' + S['share' + i] + '" inputmode="numeric" dir="ltr" oninput="HZ.admin.sum()"></div>';
      }).join('') + '</div><div class="mut" id="sh-sum" style="margin:8px 0"></div><button class="btn sec" onclick="HZ.admin.shares()">حفظ النسب</button></div></details>';
      h += '<details class="card fold"><summary><h2>صندوق الجوائز</h2></summary><div class="fold-b"><div class="mut">المرحَّل: ' + (st.carry || []).map(function (v, i) { return CLS[i] + ' ' + nf(v); }).join(' | ') + '</div>' +
        '<label>إضافة من مالك الموقع إلى فئة</label><select id="ad-k">' + CLS.map(function (c, i) { return '<option value="' + (i + 1) + '">' + c + '</option>'; }).join('') +
        '</select><label>المبلغ (ج.س)</label><input type="tel" id="ad-amt" inputmode="numeric"><div class="msg" id="ad-msg"></div><button class="btn sec" onclick="HZ.admin.addPool()">إضافة</button></div></details>';
      $('ad-body').innerHTML = h; AD.sum();
    } catch (e) { $('ad-body').innerHTML = '<div class="card"><span class="mut">' + esc(HZ.errMsg(e)) + '</span></div>'; }
  }
  AD.set = function (k) {
    var v = num('s-' + k);
    if (isNaN(v)) return HZ.toast('أدخل رقماً');
    act(function () { return HZ.rpc('admin_set_setting', { p_key: k, p_value: v }); }, 'تم الحفظ');
  };
  AD.toggle = function (k) {
    var on = $('s-' + k).checked ? 1 : 0;
    act(function () { return HZ.rpc('admin_set_setting', { p_key: k, p_value: on }); }, on ? 'تم التفعيل' : 'تم التعطيل');
  };
  AD.sum = function () {
    var s = [1, 2, 3, 4, 5].reduce(function (a, i) { return a + (num('sh-' + i) || 0); }, 0), e = $('sh-sum');
    if (e) { e.textContent = 'المجموع: ' + s + '%' + (s === 100 ? ' ✔' : ' (يجب أن يساوي 100)'); e.className = s === 100 ? 'mut pos' : 'mut neg'; }
  };
  AD.shares = function () {
    var v = [1, 2, 3, 4, 5].map(function (i) { return num('sh-' + i) || 0; });
    if (v.reduce(function (a, b) { return a + b; }, 0) !== 100) return HZ.toast('المجموع يجب أن يساوي 100');
    if (!confirm('حفظ النسب الجديدة؟ تُطبَّق على السحب الحالي والقادم.')) return;
    act(function () { return HZ.rpc('admin_set_shares', { a: v[0], b: v[1], c: v[2], d: v[3], e: v[4] }); }, 'تم حفظ النسب');
  };
  AD.addPool = function () {
    var k = parseInt($('ad-k').value, 10), a = num('ad-amt');
    if (!a || a <= 0) { $('ad-msg').textContent = 'أدخل المبلغ'; return; }
    if (!confirm('إضافة ' + nf(a) + ' ج.س إلى ' + CLS[k - 1] + '؟')) return;
    act(function () { return HZ.rpc('admin_add_pool', { p_klass: k, p_amount: a }); }, 'تمت الإضافة');
  };

  // ---------- السجل ----------
  async function tabLog() {
    $('ad-body').innerHTML = '<div class="card"><h2>سجل عمليات الإدارة</h2><div class="list" id="ad-lg"><span class="mut">...</span></div></div>';
    try {
      var L = await HZ.rpc('admin_log_list', { p_limit: 100 }) || [];
      $('ad-lg').innerHTML = L.map(function (g) {
        var d = g.details || {}, bits = [];
        if (Array.isArray(d)) bits.push(d.join(' / '));
        else Object.keys(d).forEach(function (k) { if (d[k] != null && d[k] !== '') bits.push(k + ': ' + (k === 'amount' || k === 'value' ? nf(d[k]) : String(d[k]).slice(0, 40))); });
        return '<div class="item"><span><b>' + esc(LOGS[g.action] || g.action) + '</b><br><span class="mut">' + esc(bits.join(' — ')) + '</span><br><span class="mut">' + esc(g.admin_name || '') + ' — ' + HZ.date(g.created_at) + '</span></span></div>';
      }).join('') || '<span class="mut">لا توجد عمليات بعد.</span>';
    } catch (e) { $('ad-lg').innerHTML = '<span class="mut">' + esc(HZ.errMsg(e)) + '</span>'; }
  }
})();
