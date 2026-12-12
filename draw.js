// ماكينة السحب (رسم + صوت) والتحقق من النزاهة
(function () {
  var HZ = window.HZ, $ = HZ.$, esc = HZ.esc, nf = HZ.nf;
  var D = HZ.draw = { lastDraw: null };

  var cv = $('cv'), cx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1,
      SX = 180, SY = 135, SR = 118, RY = 300, SLY = 422, XS = [36, 84, 132, 180, 228, 276, 324],
      ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع'],
      CL = ['#FFC72C', '#E0453A', '#2E9B5F', '#3D63DD', '#FF8A1F', '#8A4FD1', '#16A3B5'];
  cv.width = 360 * dpr; cv.height = 470 * dpr; cx.scale(dpr, dpr);

  var balls = [], final = [], cur = null, phase = 'idle', pt = 0, mixT = 3600, idx = 0, nums = [],
      shake = 0, last = 0, lastc = 0, parts = [], flash = 0, mine = [], onDone = null, running = false, muted = false, poll = null;

  function setT(t) { $('dst').textContent = t; }

  // ---------- الصوت ----------
  function ac() { return window.AC || (window.AC = new (window.AudioContext || window.webkitAudioContext)()); }
  function beep(f, d) {
    if (muted) return;
    try { var a = ac(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; o.connect(g); g.connect(a.destination);
      g.gain.setValueAtTime(.07, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + d); o.start(); o.stop(a.currentTime + d); } catch (e) {}
  }
  function rumble(on) {
    try {
      if (on && muted) return;
      var a = ac();
      if (on) {
        if (window.RB) return;
        var len = a.sampleRate * 2, buf = a.createBuffer(1, len, a.sampleRate), dd = buf.getChannelData(0);
        for (var i = 0; i < len; i++) dd[i] = Math.random() * 2 - 1;
        var s = a.createBufferSource(); s.buffer = buf; s.loop = true;
        var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
        var g = a.createGain(); g.gain.value = .12; s.connect(f); f.connect(g); g.connect(a.destination); s.start(); window.RB = { s: s, g: g };
      } else if (window.RB) {
        var r = window.RB; window.RB = null; r.g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .3);
        setTimeout(function () { try { r.s.stop(); } catch (e) {} }, 400);
      }
    } catch (e) {}
  }
  function fan() { [523, 659, 784, 1047].forEach(function (f, i) { setTimeout(function () { beep(f, .7); }, i * 160); }); }
  D.toggleMute = function () { muted = !muted; if (muted) rumble(false); $('mute').textContent = muted ? 'تشغيل الصوت' : 'كتم الصوت'; };

  // ---------- الفيزياء ----------
  function mk() {
    balls = [];
    for (var n = 1; n <= 49; n++) {
      var a = Math.random() * 6.283, r = Math.random() * (SR - 24);
      balls.push({ n: n, x: SX + Math.cos(a) * r, y: SY + Math.sin(a) * r, vx: 0, vy: 0, c: CL[n % 7], in: true });
    }
  }
  function step(mix) {
    var i, j, a, b;
    for (i = 0; i < balls.length; i++) {
      b = balls[i]; if (!b.in || b === cur) continue;
      b.vy += .12; if (mix) { b.vy -= .34 + Math.random() * .4; b.vx += (Math.random() - .5) * 1.4; }
      var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy); if (sp > 9) { b.vx *= 9 / sp; b.vy *= 9 / sp; }
      b.vx *= .995; b.vy *= .995; b.x += b.vx; b.y += b.vy;
      var dx = b.x - SX, dy = b.y - SY, d = Math.sqrt(dx * dx + dy * dy), lim = SR - 11;
      if (d > lim) { var nx = dx / d, ny = dy / d, dp = b.vx * nx + b.vy * ny; if (dp > 0) { b.vx -= 1.7 * dp * nx; b.vy -= 1.7 * dp * ny; } b.x = SX + nx * lim; b.y = SY + ny * lim; }
    }
    for (i = 0; i < balls.length; i++) {
      a = balls[i]; if (!a.in || a === cur) continue;
      for (j = i + 1; j < balls.length; j++) {
        b = balls[j]; if (!b.in || b === cur) continue;
        var ex = b.x - a.x, ey = b.y - a.y, d2 = ex * ex + ey * ey;
        if (d2 < 484 && d2 > 0) {
          var q = Math.sqrt(d2), mx = ex / q, my = ey / q, ov = (22 - q) / 2;
          a.x -= mx * ov; a.y -= my * ov; b.x += mx * ov; b.y += my * ov;
          var rv = (b.vx - a.vx) * mx + (b.vy - a.vy) * my;
          if (rv < 0) { a.vx += rv * mx; a.vy += rv * my; b.vx -= rv * mx; b.vy -= rv * my; }
        }
      }
    }
  }
  function tubePos(k, tx) {
    var y0 = SY + SR - 16, L1 = RY - y0, L2 = Math.abs(tx - SX), L3 = SLY - RY, L = L1 + L2 + L3,
        e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, d = e * L;
    if (d <= L1) return [SX, y0 + d]; d -= L1;
    if (d <= L2) return [SX + (tx > SX ? 1 : -1) * d, RY]; d -= L2;
    return [tx, RY + Math.min(d, L3)];
  }
  function burst(x, y) { for (var i = 0; i < 30; i++) { var a = Math.random() * 6.283, v = 2 + Math.random() * 4; parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, l: 1, c: CL[i % 7] }); } }

  // ---------- مراحل السحب ----------
  function update(dt) {
    parts.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.vy += .12; p.l -= .012; });
    parts = parts.filter(function (p) { return p.l > 0; });
    if (flash > 0) flash -= .03;
    if (phase === 'idle' || phase === 'done') { step(false); return; }
    pt += dt;
    if (phase === 'cd') {
      step(false); var c = 3 - Math.floor(pt / 1000);
      if (c !== lastc && c > 0) { lastc = c; beep(440, .15); }
      if (pt > 3000) { phase = 'mix'; pt = 0; beep(880, .2); rumble(true); setT('السحب جارٍ... الكرات تدور'); }
    } else if (phase === 'mix') {
      step(true);
      if (pt > mixT) {
        if (nums.length) { phase = 'calm'; pt = 0; rumble(false); }
        else if (pt > 90000) setT('السحب تأخر قليلاً... سنكمل تلقائياً');
        else setT('نجهّز نتيجة السحب...');
      }
    } else if (phase === 'calm') {
      step(false);
      if (pt > 1000) { cur = balls[nums[idx] - 1]; cur.sx = cur.x; cur.sy = cur.y; phase = 'hover'; pt = 0; setT('الكرة ' + ORD[idx] + ' تقترب من المخرج...'); }
    } else if (phase === 'hover') {
      step(false);
      var k = Math.min(1, pt / 1500), e = k * k * (3 - 2 * k);
      cur.x = cur.sx + (SX - cur.sx) * e; cur.y = cur.sy + (SY + SR - 16 - cur.sy) * e;
      shake = pt > 1500 ? Math.min(5, (pt - 1500) / 150) : 0;
      var tn = function (p) { return Math.floor((p - 1500) / 350 + Math.pow((p - 1500) / 1300, 2) * 5); };
      if (pt > 1500 && tn(pt) !== tn(pt - dt)) beep(200 + (pt - 1500) / 4, .08);
      if (pt > 2800) { phase = 'tube'; pt = 0; cur.in = false; shake = 0; setT('الكرة في الأنبوب!'); }
    } else if (phase === 'tube') {
      step(false);
      var p = tubePos(Math.min(1, pt / 2600), XS[idx]); cur.x = p[0]; cur.y = p[1];
      if (pt >= 2600) { phase = 'land'; pt = 0; final.push(cur); beep(660, .25); flash = 1; burst(XS[idx], SLY); setT('الرقم ' + ORD[idx] + ': ' + cur.n); }
    } else if (phase === 'land') {
      step(false);
      if (pt > 1200) {
        idx++;
        if (idx < 7) { phase = 'mix'; pt = 0; mixT = 2400; cur = null; rumble(true); setT('السحب جارٍ... الكرات تدور'); }
        else {
          phase = 'done'; cur = null; running = false; fan(); rumble(false);
          for (var z = 0; z < 6; z++) burst(40 + z * 56, 150);
          var sb = $('sim'); sb.disabled = false; sb.textContent = 'أعد مشاهدة آخر سحب';
          var cb = onDone; onDone = null; if (cb) cb();
        }
      }
    }
  }

  // ---------- الرسم ----------
  function ball(c, n, x, y, r, show) {
    cx.beginPath(); cx.arc(x, y, r, 0, 6.283); cx.fillStyle = c; cx.fill();
    var bg = cx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r * 1.05);
    bg.addColorStop(0, 'rgba(255,255,255,.55)'); bg.addColorStop(.35, 'rgba(255,255,255,0)'); bg.addColorStop(1, 'rgba(0,0,0,.5)');
    cx.beginPath(); cx.arc(x, y, r, 0, 6.283); cx.fillStyle = bg; cx.fill();
    cx.beginPath(); cx.arc(x, y, r * .6, 0, 6.283); cx.fillStyle = 'rgba(255,255,255,.96)'; cx.fill();
    cx.beginPath(); cx.ellipse(x - r * .4, y - r * .46, r * .22, r * .12, -.6, 0, 6.283); cx.fillStyle = 'rgba(255,255,255,.75)'; cx.fill();
    cx.fillStyle = '#14213d'; cx.font = '400 ' + Math.round(r * .82) + 'px Lalezar,Arial'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(show ? n : '?', x, y + 1);
  }
  function rr(x, y, w, h) { cx.fillRect(x, y, w, h); cx.strokeRect(x, y, w, h); }
  function render() {
    cx.save(); cx.clearRect(0, 0, 360, 470);
    var s = phase === 'mix' ? 2.2 : shake; if (s) cx.translate((Math.random() - .5) * s, (Math.random() - .5) * s);
    var z = 1;
    if (phase === 'hover' && pt > 1500) { var zk = Math.min(1, (pt - 1500) / 1300); z = 1 + .45 * zk * zk; }
    else if (phase === 'tube' && pt < 700) z = 1.45 - .45 * pt / 700;
    if (z !== 1) { cx.translate(SX, SY + SR); cx.scale(z, z); cx.translate(-SX, -(SY + SR)); }
    var g = cx.createLinearGradient(0, 0, 0, 470); g.addColorStop(0, '#233574'); g.addColorStop(1, '#111A45'); cx.fillStyle = g; cx.fillRect(-10, -10, 380, 490);
    var gl = cx.createRadialGradient(SX, SY, SR * .6, SX, SY, SR * 1.55); gl.addColorStop(0, 'rgba(255,199,44,' + (phase === 'mix' ? .28 : .1) + ')'); gl.addColorStop(1, 'rgba(255,199,44,0)'); cx.fillStyle = gl; cx.fillRect(-10, -10, 380, 490);
    var gs = cx.createRadialGradient(SX - SR * .3, SY - SR * .35, SR * .1, SX, SY, SR); gs.addColorStop(0, 'rgba(180,210,255,.22)'); gs.addColorStop(1, 'rgba(60,100,170,.08)');
    cx.beginPath(); cx.arc(SX, SY, SR, 0, 6.283); cx.fillStyle = gs; cx.fill();
    balls.forEach(function (b) { if (b.in && b !== cur) ball(b.c, b.n, b.x, b.y, 11, true); });
    cx.fillStyle = 'rgba(255,255,255,.09)'; cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = 2;
    rr(SX - 18, SY + SR - 4, 36, RY - (SY + SR) + 18); rr(18, RY - 18, 324, 36);
    cx.setLineDash([4, 5]); cx.strokeStyle = 'rgba(255,199,44,.6)';
    XS.forEach(function (x) { cx.beginPath(); cx.moveTo(x, RY + 18); cx.lineTo(x, SLY - 22); cx.stroke(); cx.beginPath(); cx.arc(x, SLY, 21, 0, 6.283); cx.stroke(); });
    cx.setLineDash([]);
    final.forEach(function (b, i) {
      var r = 16 + (phase === 'land' && i === final.length - 1 ? 5 * Math.sin(Math.min(1, pt / 800) * 3.14) : 0);
      ball(b.c, b.n, XS[i], SLY, r, true);
      if (phase === 'done' && mine.indexOf(b.n) > -1) { cx.beginPath(); cx.arc(XS[i], SLY, r + 4, 0, 6.283); cx.strokeStyle = '#FFC72C'; cx.lineWidth = 3; cx.stroke(); }
    });
    if (cur && (phase === 'hover' || phase === 'tube')) {
      cx.shadowColor = '#FFC72C'; cx.shadowBlur = 22; ball(cur.c, cur.n, cur.x, cur.y, phase === 'hover' ? 11 + 5 * Math.min(1, pt / 1500) : 16, phase === 'tube'); cx.shadowBlur = 0;
    }
    if (phase === 'hover' && pt > 1500) { cx.beginPath(); cx.arc(SX, SY + SR - 16, 22 + (pt % 400) / 14, 0, 6.283); cx.strokeStyle = 'rgba(255,199,44,' + (1 - (pt % 400) / 400) + ')'; cx.lineWidth = 3; cx.stroke(); }
    cx.beginPath(); cx.arc(SX, SY, SR, 0, 6.283); cx.strokeStyle = 'rgba(255,255,255,.55)'; cx.lineWidth = 4; cx.stroke();
    cx.beginPath(); cx.arc(SX, SY, SR - 10, 3.6, 4.5); cx.strokeStyle = 'rgba(255,255,255,.5)'; cx.lineWidth = 5; cx.stroke();
    parts.forEach(function (p) { cx.globalAlpha = Math.max(0, p.l); cx.fillStyle = p.c; cx.fillRect(p.x, p.y, 5, 5); }); cx.globalAlpha = 1;
    if (flash > 0) { cx.fillStyle = 'rgba(255,199,44,' + flash * .25 + ')'; cx.fillRect(-10, -10, 380, 490); }
    if (phase === 'cd') {
      var c0 = 3 - Math.floor(pt / 1000), f = 1 - (pt % 1000) / 1000;
      cx.fillStyle = 'rgba(17,26,69,.6)'; cx.fillRect(-10, -10, 380, 490); cx.fillStyle = '#FFC72C';
      cx.font = '400 ' + Math.round(90 + 60 * f) + 'px Lalezar,Arial'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.globalAlpha = .4 + .6 * f;
      cx.fillText(c0 > 0 ? c0 : '', SX, 235); cx.globalAlpha = 1;
    }
    if (phase === 'land' && pt < 1000 && final.length) {
      cx.globalAlpha = 1 - pt / 1000; cx.fillStyle = '#fff'; cx.font = '400 ' + Math.round(70 + pt / 12) + 'px Lalezar,Arial'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText(final[final.length - 1].n, SX, 200); cx.globalAlpha = 1;
    }
    cx.restore();
  }
  function frame(t) {
    requestAnimationFrame(frame);
    if ($('draw').className !== 'on') { last = t; return; }
    var dt = Math.min(50, t - last); last = t; update(dt); render();
  }
  mk(); for (var q0 = 0; q0 < 150; q0++) step(false); requestAnimationFrame(frame);

  // ---------- التشغيل ----------
  function begin(numbers, done) {
    if (running) return false;
    running = true; mk(); final = []; cur = null; idx = 0; mine = []; parts = []; lastc = 0; pt = 0; mixT = 3600;
    nums = numbers ? numbers.slice() : []; onDone = done || null; phase = 'cd';
    $('sim').disabled = true; $('mysum').style.display = 'none';
    setT('استعدّوا... السحب على وشك البدء!');
    return true;
  }
  function rand7() { var a = []; while (a.length < 7) { var r = 1 + Math.floor(Math.random() * 49); if (a.indexOf(r) < 0) a.push(r); } return a; }

  async function summarize(row) {   // مطابقة تذاكر المستخدم بعد انتهاء السحب
    var box = $('mysum'); box.style.display = 'none';
    if (!row || !HZ.user) return;
    var r = await HZ.sb.from('tickets').select('numbers,matches,prize,lucky').eq('draw_id', row.id).eq('user_id', HZ.user.id).order('matches', { ascending: false });
    var T = r.data || []; if (!T.length) return;
    mine = T[0].numbers.slice();
    var total = T.reduce(function (s, t) { return s + Number(t.prize || 0); }, 0);
    var h = '<h2>تذاكرك في هذا السحب</h2>' + (total > 0 ? '<div class="note win">مبروك، ربحت ' + nf(total) + ' ج.س، أُضيفت إلى رصيدك.</div>' +
      '<p class="mut">حوّلها من «حسابي» إلى أي حساب تختاره، وتصلك خلال 24 ساعة. لا توجد أي رسوم.</p>' +
      '<label class="chk"><input type="checkbox"' + (HZ.profile && HZ.profile.show_name ? ' checked' : '') + ' onchange="HZ.acct.saveShow(this)"> أظهر اسمي في قائمة الفائزين</label>'
      : '<p class="mut">لم تربح هذه المرة، بالتوفيق في السحب القادم.</p>');
    h += '<div class="list">' + T.map(function (t) {
      return '<div class="item col"><span class="bl">' + t.numbers.map(function (n) { return '<i class="' + (row.numbers.indexOf(n) > -1 ? 'mh' : 'mb') + '">' + n + '</i>'; }).join('') + '</span><span class="between"><span class="mut">طابقت ' + t.matches + (t.lucky ? ' + جائزة حظ' : '') + '</span>' + (t.prize > 0 ? '<span class="tag">' + nf(t.prize) + ' ج.س</span>' : '') + '</span></div>';
    }).join('') + '</div>';
    box.innerHTML = h; box.style.display = 'block';
    if (total > 0 && HZ.celebrate) HZ.celebrate();   // احتفال بالكرات عند الفوز
  }
  function finished(row) {
    return async function () {
      try { await summarize(row); } catch (e) { console.error(e); }
      setT('انتهى السحب');
      await HZ.refresh(); if (HZ.app) HZ.app.loadInfo(); if (HZ.app) HZ.app.loadPublic();
    };
  }

  D.live = function (drawId) {   // سحب حقيقي: ننتظر النتيجة من الخادم أثناء الدوران
    var row = null;
    if (!begin(null, null)) return;
    onDone = function () { return finished(row)(); };
    var tries = 0;
    clearInterval(poll);
    poll = setInterval(async function () {
      tries++;
      try {
        var r = await HZ.sb.from('draws').select('*').eq('id', drawId).maybeSingle();
        if (r.data && r.data.status === 'done') { clearInterval(poll); row = r.data; D.lastDraw = row; nums = row.numbers.slice(); }
        if (r.data && r.data.status === 'cancelled') { clearInterval(poll); HZ.toast('تم إلغاء هذا السحب، وأُعيد ثمن التذاكر'); setTimeout(function () { location.hash = '#home'; location.reload(); }, 1500); }
      } catch (e) {}
      if (tries > 200) clearInterval(poll);
    }, 1200);
  };

  D.replay = async function () {
    if (running) return;
    var row = D.lastDraw;
    if (!row && HZ.configured) {
      var r = await HZ.sb.from('draws').select('*').eq('status', 'done').order('draw_time', { ascending: false }).limit(1);
      row = r.data && r.data[0]; D.lastDraw = row || null;
    }
    if (row) { begin(row.numbers, function () { return finished(row)(); }); }
    else { begin(rand7(), function () { setT('انتهت المعاينة التجريبية (لا يوجد سحب حقيقي بعد)'); }); setT('معاينة تجريبية: لا يوجد سحب سابق بعد'); }
  };

  D.onShow = function () {
    $('shash').textContent = HZ.info && HZ.info.seed_hash ? HZ.info.seed_hash : '-';
  };

  // ---------- التحقق من النزاهة ----------
  async function sha(s) { return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); }
  function hex(u) { return Array.prototype.map.call(u, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  async function derive(seed) {
    var pool = [], res = [], i;
    for (i = 1; i <= 49; i++) pool.push(i);
    for (i = 1; i <= 7; i++) {
      var h = await sha(seed + ':' + i), r = (h[0] * 16777216 + h[1] * 65536 + h[2] * 256 + h[3]) % (50 - i);
      res.push(pool[r]); pool.splice(r, 1);
    }
    return res;
  }
  D.verify = async function () {
    var out = $('vres'); out.style.display = 'block'; out.textContent = 'جارٍ التحقق...';
    try {
      var r = await HZ.sb.from('draws').select('*').eq('status', 'done').order('draw_time', { ascending: false }).limit(1), d = r.data && r.data[0];
      if (!d) { out.textContent = 'لا يوجد سحب سابق للتحقق منه بعد.'; return; }
      var okHash = hex(await sha(d.seed)) === d.seed_hash, calc = await derive(d.seed), okNums = JSON.stringify(calc) === JSON.stringify(d.numbers);
      out.innerHTML = '<b>' + (okHash && okNums ? 'السحب سليم: الأرقام خرجت من الرقم السري المعلن' : 'فشل التحقق') + '</b><br>' +
        'سحب ' + HZ.date(d.draw_time) + '<br>' +
        (okHash ? '✔' : '✘') + ' الرقم السري يطابق البصمة المعلنة قبل السحب<br>' +
        (okNums ? '✔' : '✘') + ' الأرقام المحسوبة من الرقم السري = الأرقام التي خرجت<br>' +
        '<span class="mut" dir="ltr" style="word-break:break-all;display:block;text-align:left;margin-top:6px">' + esc(d.seed_hash) + '</span>';
    } catch (e) { out.textContent = 'تعذّر التحقق من هذا المتصفح (يحتاج اتصالاً آمناً https).'; }
  };

  $('sim').onclick = D.replay;
  $('mute').onclick = D.toggleMute;
  $('vbtn').onclick = D.verify;
})();
