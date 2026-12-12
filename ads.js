// شريط الإعلانات (الرئيسية) + الرسومات المتحركة + احتفال الفوز + قسم الإعلانات في لوحة الإدارة
(function () {
  var HZ = window.HZ, $ = HZ.$, esc = HZ.esc;
  var A = HZ.ads = { list: [], i: 0, hold: false, adminList: [], editing: null };
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- الرسومات الجاهزة (SVG متحرك، ألوانها من لون الإعلان) ----------
  var ART = {
    winner:
      '<svg viewBox="0 0 150 130" aria-hidden="true">' +
      '<circle class="ax-fl" cx="140" cy="20" r="6" fill="var(--a1)"/><circle class="ax-fl" cx="128" cy="110" r="4" fill="var(--a1)" style="animation-delay:.7s"/><circle class="ax-fl" cx="8" cy="100" r="5" fill="var(--a1)" style="animation-delay:1.2s"/>' +
      '<g fill="var(--note)"><rect class="ax-fall" x="18" y="0" width="14" height="8" rx="1.5"/><rect class="ax-fall" x="98" y="0" width="14" height="8" rx="1.5" style="animation-delay:.9s"/><rect class="ax-fall" x="58" y="0" width="14" height="8" rx="1.5" style="animation-delay:1.6s"/><rect class="ax-fall" x="126" y="0" width="14" height="8" rx="1.5" style="animation-delay:.4s"/><rect class="ax-fall" x="4" y="0" width="14" height="8" rx="1.5" style="animation-delay:2.1s"/></g>' +
      '<g class="ax-bob"><rect x="44" y="84" width="52" height="60" rx="18" fill="#FFFFFF"/><rect x="63" y="70" width="14" height="16" fill="#7A4A26"/>' +
      '<g class="ax-armL"><line x1="52" y1="92" x2="38" y2="68" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round"/><line x1="38" y1="68" x2="30" y2="47" stroke="#7A4A26" stroke-width="9" stroke-linecap="round"/>' +
      '<g transform="rotate(-14 26 34)"><rect x="12" y="25" width="30" height="19" rx="2" fill="var(--a1)"/><line x1="22" y1="26" x2="22" y2="43" stroke="var(--bg)" stroke-width="1" stroke-dasharray="2 2"/><circle cx="32" cy="34.5" r="3.5" fill="var(--bg)"/></g><circle cx="30" cy="45" r="6" fill="#7A4A26"/></g>' +
      '<g class="ax-armR"><line x1="88" y1="92" x2="102" y2="68" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round"/><line x1="102" y1="68" x2="110" y2="47" stroke="#7A4A26" stroke-width="9" stroke-linecap="round"/>' +
      '<rect x="102" y="22" width="24" height="13" rx="1.5" fill="#22744A" transform="rotate(-25 110 40)"/><rect x="102" y="22" width="24" height="13" rx="1.5" fill="#2E9B5F" transform="rotate(-5 110 40)"/><rect x="102" y="22" width="24" height="13" rx="1.5" fill="#3B9B5F" transform="rotate(15 110 40)"/><circle cx="114" cy="28.5" r="3" fill="#C0DD97" transform="rotate(15 110 40)"/><circle cx="110" cy="45" r="6" fill="#7A4A26"/></g>' +
      '<circle cx="70" cy="57" r="17" fill="#7A4A26"/><path d="M53 55 Q54 38 70 38 Q86 38 87 55 Q81 45 70 45 Q59 45 53 55Z" fill="#1a1a1a"/>' +
      '<path d="M61 56 q3.5 -4 7 0 M72 56 q3.5 -4 7 0" stroke="#1a1a1a" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M62 62 Q70 72 78 62 Z" fill="#4A1B0C"/></g></svg>',
    machine:
      '<svg viewBox="0 0 150 130" aria-hidden="true">' +
      '<rect x="58" y="96" width="34" height="10" rx="2" fill="#FFFFFF" opacity=".35"/><rect x="66" y="88" width="18" height="12" fill="#FFFFFF" opacity=".35"/>' +
      '<circle cx="75" cy="50" r="40" fill="#FFFFFF" fill-opacity=".1" stroke="#FFFFFF" stroke-opacity=".6" stroke-width="3"/>' +
      '<g class="ax-spin"><circle cx="75" cy="22" r="7" fill="var(--a1)"/><circle cx="101" cy="56" r="7" fill="#E0453A"/><circle cx="52" cy="66" r="7" fill="#2E9B5F"/></g>' +
      '<g class="ax-spin2"><circle cx="58" cy="36" r="6" fill="#3D63DD"/><circle cx="92" cy="34" r="6" fill="var(--a1)"/><circle cx="80" cy="74" r="6" fill="#FF8A1F"/></g>' +
      '<rect x="69" y="88" width="12" height="30" rx="3" fill="#FFFFFF" fill-opacity=".18"/><rect x="40" y="116" width="72" height="10" rx="5" fill="#FFFFFF" fill-opacity=".18"/>' +
      '<circle class="ax-drop" cx="75" cy="92" r="7" fill="var(--a1)"/></svg>',
    friends:
      '<svg viewBox="0 0 150 130" aria-hidden="true">' +
      '<g class="ax-bob"><rect x="14" y="88" width="40" height="50" rx="14" fill="#FFFFFF"/><circle cx="34" cy="72" r="14" fill="#7A4A26"/><path d="M20 70 Q21 56 34 56 Q47 56 48 70 Q42 62 34 62 Q26 62 20 70Z" fill="#1a1a1a"/>' +
      '<path d="M28 76 Q34 82 40 76" stroke="#1a1a1a" stroke-width="1.8" fill="none" stroke-linecap="round"/><rect x="46" y="86" width="12" height="20" rx="2" fill="var(--bg)" stroke="#FFFFFF" stroke-width="1.5"/></g>' +
      '<g class="ax-bob" style="animation-delay:.5s"><rect x="96" y="88" width="40" height="50" rx="14" fill="var(--a1)"/><circle cx="116" cy="72" r="14" fill="#5A3418"/><path d="M102 70 Q103 56 116 56 Q129 56 130 70 Q124 62 116 62 Q108 62 102 70Z" fill="#1a1a1a"/>' +
      '<path d="M110 76 Q116 82 122 76" stroke="#1a1a1a" stroke-width="1.8" fill="none" stroke-linecap="round"/><rect x="92" y="86" width="12" height="20" rx="2" fill="var(--bg)" stroke="#FFFFFF" stroke-width="1.5"/></g>' +
      '<path d="M56 84 Q75 30 94 84" stroke="#FFFFFF" stroke-opacity=".45" stroke-width="2" fill="none" stroke-dasharray="3 4"/>' +
      '<g class="ax-fly"><rect x="-11" y="-7" width="22" height="14" rx="2" fill="var(--a1)" stroke="var(--bg)" stroke-width="1"/><circle cx="4" cy="0" r="2.5" fill="var(--bg)"/></g>' +
      '<circle class="ax-fl" cx="20" cy="22" r="5" fill="var(--a1)"/><circle class="ax-fl" cx="132" cy="26" r="4" fill="var(--a1)" style="animation-delay:.8s"/></svg>',
    tonight:
      '<svg viewBox="0 0 150 130" aria-hidden="true">' +
      '<path d="M128 14 a12 12 0 1 0 10 18 a9 9 0 1 1 -10 -18z" fill="var(--a1)"/>' +
      '<circle class="ax-tw" cx="18" cy="18" r="2" fill="#FFFFFF"/><circle class="ax-tw" cx="36" cy="40" r="1.5" fill="#FFFFFF" style="animation-delay:.6s"/><circle class="ax-tw" cx="112" cy="44" r="1.8" fill="#FFFFFF" style="animation-delay:1.1s"/><circle class="ax-tw" cx="140" cy="62" r="1.5" fill="#FFFFFF" style="animation-delay:.3s"/>' +
      '<g class="ax-ring"><circle cx="52" cy="34" r="11" fill="var(--a1)"/><circle cx="98" cy="34" r="11" fill="var(--a1)"/>' +
      '<line x1="58" y1="106" x2="52" y2="118" stroke="var(--a1)" stroke-width="5" stroke-linecap="round"/><line x1="92" y1="106" x2="98" y2="118" stroke="var(--a1)" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="75" cy="72" r="38" fill="var(--a1)"/><circle cx="75" cy="72" r="30" fill="#FFFFFF"/>' +
      '<g stroke="var(--bg)" stroke-width="2"><line x1="75" y1="46" x2="75" y2="50"/><line x1="75" y1="94" x2="75" y2="98"/><line x1="49" y1="72" x2="53" y2="72"/><line x1="97" y1="72" x2="101" y2="72"/></g>' +
      '<line class="ax-hand" x1="75" y1="72" x2="75" y2="52" stroke="var(--bg)" stroke-width="3" stroke-linecap="round"/><line x1="75" y1="72" x2="88" y2="72" stroke="#C8102E" stroke-width="3" stroke-linecap="round"/><circle cx="75" cy="72" r="3.5" fill="var(--bg)"/></g>' +
      '<g stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" class="ax-tw"><line x1="30" y1="40" x2="22" y2="34"/><line x1="28" y1="54" x2="19" y2="54"/><line x1="120" y1="40" x2="128" y2="34"/></g></svg>'
  };
  A.ARTS = [['winner', 'زول فرحان بالجائزة'], ['machine', 'مكينة السحب'], ['friends', 'ادعُ صديقاً'], ['tonight', 'السحب الليلة']];
  A.THEMES = [['ink', 'أزرق'], ['ball', 'أصفر'], ['green', 'أخضر'], ['red', 'أحمر']];
  A.LINKS = [['#buy', 'اشترِ (اختيار الأرقام)'], ['#acct', 'حسابي (الشحن والدعوة)'], ['#win', 'الفائزون'], ['#draw', 'السحب'], ['#rules', 'القواعد'], ['https', 'رابط خارجي'], ['', 'بدون زر']];

  function mediaUrl(p) { return HZ.sb.storage.from('ads').getPublicUrl(p).data.publicUrl; }
  function safeLink(l) { return /^#[a-z]+$/.test(l || '') || /^https:\/\/[^\s"<>]+$/.test(l || '') ? l : ''; }

  // ---------- رسم إعلان واحد ----------
  A.card = function (ad) {
    var th = A.THEMES.some(function (t) { return t[0] === ad.theme; }) ? ad.theme : 'ink', link = safeLink(ad.cta_link), h, src;
    var tx = '<div class="ad-tx"><b class="ad-t">' + esc(ad.title) + '</b>' + (ad.subtitle ? '<span class="ad-s">' + esc(ad.subtitle) + '</span>' : '') +
      (ad.cta_label && link ? '<a class="ad-cta" href="' + esc(link) + '"' + (link.charAt(0) === 'h' ? ' target="_blank" rel="noopener"' : '') + '>' + esc(ad.cta_label) + '</a>' : '') + '</div>';
    if (ad.kind === 'art') return '<div class="ad t-' + th + '">' + tx + '<div class="ad-art">' + (ART[ad.art] || ART.winner) + '</div></div>';
    src = ad._src || (ad.media_path ? mediaUrl(ad.media_path) : '');
    h = ad.kind === 'video'
      ? '<video class="ad-media" src="' + esc(src) + '" muted loop playsinline preload="metadata"' + (ad._autoplay ? ' autoplay' : '') + '></video>'
      : '<img class="ad-media" src="' + esc(src) + '" alt="" loading="lazy">';
    return '<div class="ad has-media t-' + th + '">' + h + tx + '</div>';
  };

  // ---------- الشريط في الرئيسية ----------
  A.load = async function () {
    if (!HZ.configured) return;
    try { A.list = (await HZ.rpc('public_ads')) || []; } catch (e) { A.list = []; }
    render();
  };
  function render() {
    var box = $('ads'); if (!box) return;
    var n = A.list.length;
    if (!n) { box.style.display = 'none'; box.innerHTML = ''; return; }
    if (A.i >= n) A.i = 0;
    box.innerHTML = '<div class="ads-view"><div class="ads-track" id="ads-track">' +
      A.list.map(function (ad) { return '<div class="ads-slide">' + A.card(ad) + '</div>'; }).join('') + '</div></div>' +
      (n > 1 ? '<div class="ads-dots">' + A.list.map(function (_, k) { return '<button aria-label="إعلان ' + (k + 1) + '" onclick="HZ.ads.go(' + k + ')"></button>'; }).join('') + '</div>' : '');
    box.style.display = 'block';
    var tr = $('ads-track'), x0 = null;
    tr.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; A.hold = true; }, { passive: true });
    tr.addEventListener('touchend', function (e) {
      A.hold = false; if (x0 == null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) A.go(A.i + (dx < 0 ? 1 : -1));
    });
    A.go(A.i);
  }
  A.go = function (k) {
    var n = A.list.length, tr = $('ads-track'); if (!n || !tr) return;
    A.i = (k % n + n) % n; A.t0 = Date.now();
    tr.style.transform = 'translateX(' + (-100 * A.i) + '%)';
    [].forEach.call(document.querySelectorAll('.ads-dots button'), function (b, j) { b.className = j === A.i ? 'on' : ''; });
    [].forEach.call(tr.querySelectorAll('.ads-slide'), function (s, j) {
      var v = s.querySelector('video'); if (!v) return;
      if (j === A.i) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
    });
  };
  setInterval(function () {
    var home = !location.hash || location.hash === '#home';
    if (A.list.length > 1 && home && !document.hidden && !A.hold && Date.now() - (A.t0 || 0) >= 5000) A.go(A.i + 1);
  }, 500);

  // ---------- احتفال الفوز (كرات تنزل على الشاشة) ----------
  HZ.celebrate = function () {
    if (REDUCED) return;
    var w = document.createElement('div'), C = ['#FFC72C', '#FFC72C', '#FFC72C', '#E0453A', '#2E9B5F', '#3D63DD', '#FF8A1F'];
    w.className = 'confetti';
    for (var k = 0; k < 40; k++) {
      var b = document.createElement('i'), s = 10 + Math.round(Math.random() * 14);
      b.style.cssText = 'left:' + (Math.random() * 100) + '%;width:' + s + 'px;height:' + s + 'px;background:' + C[k % C.length] +
        ';animation-duration:' + (2.2 + Math.random() * 1.4).toFixed(2) + 's;animation-delay:' + (Math.random() * .9).toFixed(2) + 's';
      w.appendChild(b);
    }
    document.body.appendChild(w);
    setTimeout(function () { if (w.parentNode) w.parentNode.removeChild(w); }, 5000);
  };

  // =====================================================================
  // لوحة الإدارة: تبويب الإعلانات
  // =====================================================================
  var ST = { live: ['شغال', 'approved'], scheduled: ['مجدول', 'pending'], ended: ['انتهى', 'rejected'], off: ['موقوف', 'rejected'] };
  function toLocal(iso) { return iso ? new Date(new Date(iso).getTime() + 2 * 3600e3).toISOString().slice(0, 16) : ''; }   // توقيت السودان
  function fromLocal(v) { if (!v) return ''; var d = new Date(v + ':00+02:00'); return isNaN(d) ? 'bad' : d.toISOString(); }

  A.adminTab = async function () {
    var body = $('ad-body'); if (!body) return;
    body.innerHTML = '<div class="card"><h2>الإعلانات</h2><p class="mut">تظهر تحت بطاقة الجاكبوت وتتقلّب كل 5 ثوانٍ. يظهر حتى 10 إعلانات شغالة.</p>' +
      '<button class="btn" onclick="HZ.ads.edit()">إعلان جديد</button></div><div id="adf"></div>' +
      '<div class="card"><h2>كل الإعلانات</h2><div class="list" id="adl"><span class="mut">...</span></div></div>';
    try {
      A.adminList = (await HZ.rpc('admin_ads')) || [];
      $('adl').innerHTML = A.adminList.map(function (ad, k) {
        var s = ST[ad.status] || ST.off;
        return '<div class="item col"><div class="ad-mini">' + A.card(ad) + '</div>' +
          '<span class="between"><b>' + esc(ad.title) + '</b><span class="tag ' + s[1] + '">' + s[0] + '</span></span>' +
          (ad.starts_at || ad.ends_at ? '<span class="mut">' + (ad.starts_at ? 'من ' + HZ.date(ad.starts_at) : '') + (ad.ends_at ? ' إلى ' + HZ.date(ad.ends_at) : '') + '</span>' : '') +
          '<div class="chips">' +
          '<button class="chip" onclick="HZ.ads.edit(' + ad.id + ')">تعديل</button>' +
          '<button class="chip" onclick="HZ.ads.toggle(' + ad.id + ',' + (!ad.active) + ')">' + (ad.active ? 'إيقاف' : 'تشغيل') + '</button>' +
          (k > 0 ? '<button class="chip" onclick="HZ.ads.move(' + ad.id + ',-1)">لفوق</button>' : '') +
          (k < A.adminList.length - 1 ? '<button class="chip" onclick="HZ.ads.move(' + ad.id + ',1)">لتحت</button>' : '') +
          '<button class="chip" onclick="HZ.ads.del(' + ad.id + ')">حذف</button></div></div>';
      }).join('') || '<span class="mut">لا توجد إعلانات بعد.</span>';
    } catch (e) { $('adl').innerHTML = '<span class="mut">' + esc(HZ.errMsg(e)) + '</span>'; }
  };

  function radios(name, opts, val) {
    return '<div class="chips">' + opts.map(function (o) {
      return '<label class="chip' + (o[0] === val ? ' on' : '') + '" style="margin:0"><input type="radio" name="' + name + '" value="' + o[0] + '"' + (o[0] === val ? ' checked' : '') + ' style="display:none">' + o[1] + '</label>';
    }).join('') + '</div>';
  }
  function rv(name) { var r = document.querySelector('input[name=' + name + ']:checked'); return r ? r.value : ''; }

  A.edit = function (id) {
    var ad = A.adminList.filter(function (a) { return a.id === id; })[0] ||
      { title: '', subtitle: '', kind: 'art', art: 'winner', theme: 'ink', cta_label: 'اشترِ الآن', cta_link: '#buy', active: true };
    A.editing = ad; A.file = null;
    var lk = ad.cta_link ? (ad.cta_link.charAt(0) === 'h' ? 'https' : ad.cta_link) : '';
    $('adf').innerHTML = '<div class="card" oninput="HZ.ads.sync()" onchange="HZ.ads.sync()"><h2>' + (ad.id ? 'تعديل إعلان' : 'إعلان جديد') + '</h2>' +
      '<div class="ad-mini" id="af-prev"></div>' +
      '<label>العنوان</label><input type="text" id="af-title" maxlength="60" value="' + esc(ad.title) + '" placeholder="مبروك! كسب 250,000">' +
      '<label>السطر الثاني (اختياري)</label><input type="text" id="af-sub" maxlength="100" value="' + esc(ad.subtitle || '') + '" placeholder="الجمعة الجاية ممكن تكون إنت">' +
      '<label>النوع</label>' + radios('af-kind', [['art', 'رسمة متحركة'], ['image', 'صورة'], ['video', 'فيديو']], ad.kind) +
      '<div id="af-artbox"><label>الرسمة</label>' + radios('af-art', A.ARTS, ad.art || 'winner') + '</div>' +
      '<div id="af-mediabox"><label>الملف</label><input type="file" id="af-file" accept="image/jpeg,image/png,image/webp,video/mp4" onchange="HZ.ads.pick(this)">' +
      '<p class="note">الصورة تُضغط تلقائياً. الفيديو: MP4 فقط، بدون صوت، 10 ثوانٍ تقريباً، وحجمه 4 ميجا كحد أقصى (الأفضل أقل من 2 ميجا لأن النت في السودان ضعيف).</p></div>' +
      '<label>اللون</label>' + radios('af-theme', A.THEMES, ad.theme) +
      '<label>نص الزر</label><input type="text" id="af-cta" maxlength="24" value="' + esc(ad.cta_label || '') + '">' +
      '<label>الزر يودّي على</label><select id="af-link">' + A.LINKS.map(function (l) { return '<option value="' + l[0] + '"' + (l[0] === lk ? ' selected' : '') + '>' + l[1] + '</option>'; }).join('') + '</select>' +
      '<input type="text" id="af-url" dir="ltr" placeholder="https://..." style="margin-top:8px" value="' + esc(lk === 'https' ? ad.cta_link : '') + '">' +
      '<label>يبدأ (اختياري، بتوقيت السودان)</label><input type="datetime-local" id="af-start" value="' + toLocal(ad.starts_at) + '">' +
      '<label>ينتهي (اختياري، بتوقيت السودان)</label><input type="datetime-local" id="af-end" value="' + toLocal(ad.ends_at) + '">' +
      '<label class="chk"><input type="checkbox" id="af-on"' + (ad.active !== false ? ' checked' : '') + '> شغال</label>' +
      '<div class="msg" id="af-msg"></div><div class="row2"><button class="btn" id="af-save" onclick="HZ.ads.save()">حفظ</button><button class="btn sec" onclick="HZ.ads.cancel()">إلغاء</button></div></div>';
    A.sync();
    $('adf').scrollIntoView({ behavior: 'smooth' });
  };
  A.cancel = function () { A.editing = null; A.file = null; $('adf').innerHTML = ''; };
  A.pick = function (el) {
    var f = el.files[0]; A.file = null;
    if (f) {
      if (f.type === 'video/mp4') {
        if (f.size > 4 * 1048576) { el.value = ''; $('af-msg').textContent = 'الفيديو أكبر من 4 ميجا. صغّره وجرّب تاني.'; return; }
        var r = document.querySelector('input[name=af-kind][value=video]'); if (r) r.checked = true;
      } else if (/^image\//.test(f.type)) {
        var r2 = document.querySelector('input[name=af-kind][value=image]'); if (r2) r2.checked = true;
      } else { el.value = ''; $('af-msg').textContent = 'نوع الملف غير مدعوم'; return; }
      A.file = f; $('af-msg').textContent = '';
    }
    A.sync();
  };
  function collect() {
    var lk = $('af-link').value, ad = A.editing || {};
    return {
      id: ad.id || null, title: $('af-title').value.trim(), subtitle: $('af-sub').value.trim(),
      kind: rv('af-kind') || 'art', art: rv('af-art') || 'winner', theme: rv('af-theme') || 'ink',
      cta_label: lk ? $('af-cta').value.trim() : '', cta_link: lk === 'https' ? $('af-url').value.trim() : lk,
      active: $('af-on').checked, starts_at: fromLocal($('af-start').value), ends_at: fromLocal($('af-end').value),
      media_path: ad.kind === rv('af-kind') ? (ad.media_path || '') : ''
    };
  }
  A.sync = function () {
    if (!$('af-prev')) return;
    var p = collect();
    $('af-artbox').style.display = p.kind === 'art' ? 'block' : 'none';
    $('af-mediabox').style.display = p.kind === 'art' ? 'none' : 'block';
    $('af-url').style.display = $('af-link').value === 'https' ? 'block' : 'none';
    [].forEach.call(document.querySelectorAll('#adf label.chip'), function (l) { var i = l.querySelector('input'); l.className = 'chip' + (i && i.checked ? ' on' : ''); });
    if (A.file) {
      if (A._fileUrl && A._fileFor !== A.file) { URL.revokeObjectURL(A._fileUrl); A._fileUrl = null; }
      if (!A._fileUrl) { A._fileUrl = URL.createObjectURL(A.file); A._fileFor = A.file; }
      p._src = A._fileUrl;
    }
    p._autoplay = true;
    if (!p.title) p.title = 'عنوان الإعلان';
    $('af-prev').innerHTML = p.kind !== 'art' && !p._src && !p.media_path ? '<div class="ad t-' + p.theme + '"><div class="ad-tx"><span class="ad-s">اختر صورة أو فيديو</span></div></div>' : A.card(p);
  };

  function compress(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        var sc = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * sc)); c.height = Math.max(1, Math.round(img.height * sc));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { URL.revokeObjectURL(u); b ? res(b) : rej(new Error('img')); }, 'image/jpeg', .8);
      };
      img.onerror = function () { URL.revokeObjectURL(u); rej(new Error('img')); };
      img.src = u;
    });
  }

  A.save = async function () {
    var p = collect(), m = $('af-msg'), btn = $('af-save'), up = null, old = (A.editing || {}).media_path, S = HZ.sb.storage.from('ads');
    if (p.title.length < 2) { m.textContent = 'اكتب عنوان الإعلان'; return; }
    if (p.starts_at === 'bad' || p.ends_at === 'bad') { m.textContent = 'التاريخ غير صحيح'; return; }
    if (p.cta_link === '' ) p.cta_label = '';
    if (p.cta_link && !p.cta_label) { m.textContent = 'اكتب نص الزر'; return; }
    if (p.cta_link && !safeLink(p.cta_link)) { m.textContent = 'الرابط لازم يبدأ بـ https://'; return; }
    if (p.kind !== 'art' && !A.file && !p.media_path) { m.textContent = p.kind === 'video' ? 'اختر الفيديو' : 'اختر الصورة'; return; }
    if (p.kind === 'video' && A.file && A.file.type !== 'video/mp4') { m.textContent = 'الملف ده ما فيديو MP4'; return; }
    if (p.kind === 'image' && A.file && !/^image\//.test(A.file.type)) { m.textContent = 'الملف ده ما صورة'; return; }
    btn.disabled = true; m.className = 'msg good'; m.textContent = 'جارٍ الحفظ...';
    try {
      if (p.kind !== 'art' && A.file) {
        var blob = p.kind === 'image' ? await compress(A.file) : A.file;
        up = Date.now() + (p.kind === 'image' ? '.jpg' : '.mp4');
        var r = await S.upload(up, blob, { contentType: p.kind === 'image' ? 'image/jpeg' : 'video/mp4' });
        if (r.error) { up = null; throw r.error; }
        p.media_path = up;
      }
      await HZ.rpc('admin_save_ad', { p: p });
      if (old && old !== p.media_path && (up || p.kind === 'art')) { try { await S.remove([old]); } catch (e) {} }
      HZ.toast('تم حفظ الإعلان');
      A.cancel(); A.adminTab(); A.load();
    } catch (e) {
      if (up) { try { await S.remove([up]); } catch (e2) {} }
      m.className = 'msg'; m.textContent = HZ.errMsg(e);
    } finally { btn.disabled = false; }
  };
  A.toggle = async function (id, on) {
    try { await HZ.rpc('admin_set_ad_active', { p_id: id, p_active: on }); HZ.toast(on ? 'تم التشغيل' : 'تم الإيقاف'); A.adminTab(); A.load(); }
    catch (e) { HZ.toast(HZ.errMsg(e)); }
  };
  A.move = async function (id, dir) {
    try { await HZ.rpc('admin_move_ad', { p_id: id, p_dir: dir }); A.adminTab(); A.load(); }
    catch (e) { HZ.toast(HZ.errMsg(e)); }
  };
  A.del = async function (id) {
    if (!confirm('حذف الإعلان نهائياً؟')) return;
    try {
      var mp = await HZ.rpc('admin_delete_ad', { p_id: id });
      if (mp) { try { await HZ.sb.storage.from('ads').remove([mp]); } catch (e) {} }
      HZ.toast('تم حذف الإعلان'); A.adminTab(); A.load();
    } catch (e) { HZ.toast(HZ.errMsg(e)); }
  };

  // ---------- التشغيل ----------
  A.load();
  setInterval(A.load, 600000);   // كل 10 دقائق (الإعلانات المجدولة تبدأ وتنتهي براها)
})();
