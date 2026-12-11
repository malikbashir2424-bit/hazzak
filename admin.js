// لوحة الإدارة (تظهر للحسابات التي is_admin = true فقط، والحماية الحقيقية في قاعدة البيانات)
(function () {
  var HZ = window.HZ, $ = HZ.$, esc = HZ.esc, nf = HZ.nf;
  var AD = HZ.admin = {};
  var CLS = ['7 أرقام (الجاكبوت)', '6 أرقام', '5 أرقام', '4 أرقام', '3 أرقام'];

  AD.render = function () {
    var box = $('admin');
    if (!HZ.configured || !HZ.profile || !HZ.profile.is_admin) {
      box.innerHTML = '<div class="card"><h2>الإدارة</h2><p class="mut">غير مصرح. سجّل دخولك بحساب الإدارة.</p></div>'; return;
    }
    box.innerHTML =
      '<div class="card"><h2>لوحة الإدارة</h2><div class="stats" id="ad-stats"><span class="mut">...</span></div><div class="mut" id="ad-carry" style="margin-top:8px"></div></div>' +
      '<div class="card"><h2>طلبات الشحن <span class="tag" id="ad-tn">0</span></h2><div class="list" id="ad-tp"></div></div>' +
      '<div class="card"><h2>طلبات السحب <span class="tag" id="ad-wn">0</span></h2><div class="list" id="ad-wd"></div></div>' +
      '<div class="card"><h2>إضافة إلى صندوق الجوائز</h2><label>الفئة</label><select id="ad-k">' +
      CLS.map(function (c, i) { return '<option value="' + (i + 1) + '">' + c + '</option>'; }).join('') +
      '</select><label>المبلغ (ج.س)</label><input type="tel" id="ad-amt" inputmode="numeric"><div class="msg" id="ad-msg"></div><button class="btn sec" onclick="HZ.admin.addPool()">إضافة</button></div>';
    AD.load();
  };

  AD.load = async function () {
    try {
      var st = await HZ.rpc('admin_stats');
      $('ad-stats').innerHTML = [['مستخدمون', st.users], ['تذاكر', st.tickets], ['مبيعات ج.س', st.sales]].map(function (x) {
        return '<div><b>' + nf(x[1]) + '</b><span class="mut">' + x[0] + '</span></div>';
      }).join('');
      $('ad-carry').textContent = 'المرحَّل: ' + (st.carry || []).map(function (v, i) { return CLS[i] + ' ' + nf(v); }).join(' | ');
    } catch (e) { $('ad-stats').innerHTML = '<span class="mut">' + esc(HZ.errMsg(e)) + '</span>'; }

    var tp = await HZ.sb.from('topups').select('*,profiles(name,phone)').eq('status', 'pending').order('id');
    var wd = await HZ.sb.from('withdrawals').select('*,profiles(name,phone)').eq('status', 'pending').order('id');
    var T = tp.data || [], W = wd.data || [];
    $('ad-tn').textContent = T.length; $('ad-wn').textContent = W.length;

    $('ad-tp').innerHTML = T.map(function (t) {
      var p = t.profiles || {};
      return '<div class="item col"><span><b>' + esc(p.name) + '</b> — ' + esc(p.phone) + '<br>' + nf(t.amount) + ' ج.س — ' + (t.method === 'fawry' ? 'فوري' : 'بنكك') +
        ' — عملية: <b dir="ltr">' + esc(t.ref_number) + '</b><br><span class="mut">' + HZ.date(t.created_at) + '</span></span>' +
        '<a id="rc-' + t.id + '" target="_blank" rel="noopener"><span class="mut">جارٍ تحميل الإيصال...</span></a>' +
        '<span class="between"><button class="btn" style="width:48%" onclick="HZ.admin.topup(' + t.id + ',true)">قبول</button><button class="btn sec" style="width:48%" onclick="HZ.admin.topup(' + t.id + ',false)">رفض</button></span></div>';
    }).join('') || '<span class="mut">لا توجد طلبات.</span>';
    T.forEach(async function (t) {
      var r = await HZ.sb.storage.from('receipts').createSignedUrl(t.receipt_path, 600), a = $('rc-' + t.id);
      if (a && r.data) { a.href = r.data.signedUrl; a.innerHTML = '<img class="thumb" style="display:block" src="' + esc(r.data.signedUrl) + '" alt="الإيصال">'; }
      else if (a) a.innerHTML = '<span class="mut">تعذّر تحميل الإيصال</span>';
    });

    $('ad-wd').innerHTML = W.map(function (w) {
      var p = w.profiles || {};
      return '<div class="item col"><span><b>' + esc(p.name) + '</b> — ' + esc(p.phone) + '<br>' + nf(w.amount) + ' ج.س → حساب بنكك <b dir="ltr">' + esc(w.bank_account) + '</b><br>باسم: ' + esc(w.account_name) +
        '<br><span class="mut">' + HZ.date(w.created_at) + '</span></span>' +
        '<input type="text" id="wr-' + w.id + '" placeholder="رقم عملية التحويل" dir="ltr">' +
        '<span class="between"><button class="btn" style="width:48%" onclick="HZ.admin.wd(' + w.id + ',true)">تم الدفع</button><button class="btn sec" style="width:48%" onclick="HZ.admin.wd(' + w.id + ',false)">رفض</button></span></div>';
    }).join('') || '<span class="mut">لا توجد طلبات.</span>';
  };

  AD.topup = async function (id, ok) {
    if (!confirm(ok ? 'قبول الطلب وإضافة الرصيد؟' : 'رفض الطلب؟')) return;
    try { await HZ.rpc('admin_review_topup', { p_id: id, p_approve: ok }); HZ.toast(ok ? 'تمت إضافة الرصيد' : 'تم الرفض'); AD.load(); }
    catch (e) { HZ.toast(HZ.errMsg(e)); }
  };
  AD.wd = async function (id, paid) {
    var ref = paid ? ($('wr-' + id).value || '').trim() : null;
    if (paid && ref.length < 3) return HZ.toast('أدخل رقم عملية التحويل أولاً');
    if (!confirm(paid ? 'تأكيد أنك حوّلت المبلغ؟' : 'رفض الطلب وإرجاع المبلغ للرصيد؟')) return;
    try { await HZ.rpc('admin_review_withdrawal', { p_id: id, p_paid: paid, p_pay_ref: ref }); HZ.toast(paid ? 'تم تسجيل الدفع' : 'تم الرفض وإرجاع المبلغ'); AD.load(); }
    catch (e) { HZ.toast(HZ.errMsg(e)); }
  };
  AD.addPool = async function () {
    var k = parseInt($('ad-k').value, 10), a = parseInt(($('ad-amt').value || '').replace(/[^\d]/g, ''), 10);
    if (!a || a <= 0) { $('ad-msg').textContent = 'أدخل المبلغ'; return; }
    try { await HZ.rpc('admin_add_pool', { p_klass: k, p_amount: a }); HZ.toast('تمت الإضافة'); $('ad-amt').value = ''; $('ad-msg').textContent = ''; AD.load(); }
    catch (e) { $('ad-msg').textContent = HZ.errMsg(e); }
  };
})();
