var DB=null;try{DB=JSON.parse(localStorage.getItem('hz'))}catch(e){}if(!DB)DB={u:{},cur:null};
function sv(){try{localStorage.setItem('hz',JSON.stringify(DB))}catch(e){}}
function me(){return DB.cur?DB.u[DB.cur]:null}
var mode='in',AF=document.getElementById('acct');
function tg(){mode=mode=='in'?'up':'in';rAcct()}
function rAcct(){var u=me(),h='';
 if(!u){h='<div class=card><h2>'+(mode=='in'?'تسجيل الدخول':'إنشاء حساب')+'</h2><p class=mut>الحساب يحفظ تذاكرك ويطابقها تلقائياً بعد السحب، ويسمح لك بشحن رصيدك مسبقاً.</p>'+(mode=='in'?'':'<label>الاسم</label><input type=text id=an>')+'<label>رقم الهاتف</label><input type=tel id=ap placeholder=09XXXXXXXX><label>كلمة المرور</label><input type=password id=aw><div class=mut id=ae style=color:#c0392b></div><button class=btn onclick=doAuth()>'+(mode=='in'?'دخول':'إنشاء الحساب')+'</button><p style=text-align:center><button class=lnk onclick=tg()>'+(mode=='in'?'ما عندي حساب، أنشئ حساباً':'عندي حساب، تسجيل دخول')+'</button></p></div>';AF.innerHTML=h;return}
 var rl=u.r.map(function(r,i){return '<div class=item><span>'+nf(r.a)+' ج.س — '+r.m+(r.ref?' #'+r.ref:'')+'</span>'+(r.s=='p'?'<span class=tag>بانتظار الإدارة</span>':(r.s=='x'?'<span class=tag>مرفوض</span>':'<span class=tag>تم ✓</span>'))+'</div>'}).reverse().join('');
 var tl=u.t.map(function(t){return '<div class=item><span class=bl>'+t.n.map(function(v){return '<i class='+(t.hit&&t.hit.indexOf(v)>-1?'mh':'mb')+'>'+v+'</i>'}).join('')+'</span><span class=tag>'+(t.res==null?'بانتظار السحب':'طابقت '+t.res)+'</span></div>'}).reverse().join('');
 AF.innerHTML='<div class="card hero"><div>أهلاً '+u.name+'</div><div style=opacity:.85>رصيدك</div><div class=big>'+nf(u.bal)+' ج.س</div><button class=lnk onclick=out() style=color:#fff>تسجيل الخروج</button></div>'
 +'<div class=card><h2>شحن الرصيد</h2><label>المبلغ</label><select id=ta><option value=5000>5,000 ج.س</option><option value=10000>10,000 ج.س</option><option value=20000>20,000 ج.س</option><option value=50000>50,000 ج.س</option></select><label>طريقة الدفع</label><select id=tm><option>بنكك</option><option>فوري</option><option>فيزا</option></select><label>رقم العملية (بنكك/فوري)</label><input type=text id=tr placeholder=رقم_العملية><p class=mut>بنكك وفوري: حوّل المبلغ لحساب الموقع (•••• ••••) ثم أدخل رقم العملية، ويضاف الرصيد بعد تأكيد الإدارة. فيزا: فوري.</p><button class=btn onclick=topup()>إرسال طلب الشحن</button></div>'
 +(rl?'<div class=card><h2>طلبات الشحن</h2><div class=list>'+rl+'</div></div>':'')
 +'<div class=card><h2>تذاكري</h2>'+(tl?'<div class=list>'+tl+'</div>':'<p class=mut>لا توجد تذاكر بعد.</p>')+'</div>'}
function doAuth(){var p=document.getElementById('ap').value.trim(),w=document.getElementById('aw').value,e=document.getElementById('ae');
 if(!/^0\d{9}$/.test(p)){e.textContent='أدخل رقم هاتف صحيح (10 أرقام يبدأ بصفر)';return}
 if(w.length<6){e.textContent='كلمة المرور 6 أحرف على الأقل';return}
 if(mode=='up'){var n=document.getElementById('an').value.trim();if(!n){e.textContent='أدخل الاسم';return}if(DB.u[p]){e.textContent='الرقم مسجل، سجّل دخولك';return}DB.u[p]={name:n,pw:w,bal:0,t:[],r:[]}}
 else if(!DB.u[p]||DB.u[p].pw!=w){e.textContent='الرقم أو كلمة المرور غير صحيحة';return}
 DB.cur=p;sv();rAcct();rBuy()}
function out(){DB.cur=null;sv();rAcct();rBuy()}
function topup(){var u=me(),a=+document.getElementById('ta').value,m=document.getElementById('tm').value,rf=document.getElementById('tr').value.trim();
 if(m!='فيزا'&&!rf){toast('أدخل رقم العملية بعد التحويل');return}
 if(m=='فيزا'){u.bal+=a;u.r.push({a:a,m:m,s:'d'})}else u.r.push({a:a,m:m,ref:rf,s:'p'});sv();rAcct();rBuy();toast(m=='فيزا'?'تمت إضافة الرصيد ✅':'تم إرسال الطلب، بانتظار تأكيد الإدارة')}
function conf(i){var u=me(),r=u.r[i];if(r.s=='p'){r.s='d';u.bal+=r.a;sv();rAcct();rBuy()}}
function rBuy(){var u=me(),b=document.getElementById('bcard');
 if(!u){b.innerHTML='<h2>سجّل دخولك لتشتري</h2><p class=mut>حسابك يحفظ تذاكرك ويطابقها تلقائياً بعد السحب.</p><a class=btn href=#acct>تسجيل / دخول</a>';return}
 b.innerHTML='<h2>الدفع من رصيدك</h2><div class=item><span>رصيدك</span><b>'+nf(u.bal)+' ج.س</b></div><div class=item style=margin-top:8px><span>سعر التذكرة</span><b>1,000 ج.س</b></div><div class=mut id=bm style=margin:8px></div><button class=btn onclick=buyT()>اشترِ التذكرة بالرصيد</button>'+(u.bal<1000?'<p class=mut>رصيدك لا يكفي. <a href=#acct>اشحن حسابك</a></p>':'')}
function buyT(){var u=me(),m=document.getElementById('bm');if(sel.length<7){m.textContent='اختر 7 أرقام أولاً';return}if(u.bal<1000){m.textContent='رصيدك لا يكفي، اشحن حسابك أولاً';return}
 u.bal-=1000;u.t.push({n:sel.slice().sort(function(a,b){return a-b}),res:null,hit:[]});sv();sel=[];paint();rBuy();document.getElementById('bm').textContent='✅ تم حفظ تذكرتك في حسابك، وستُطابَق تلقائياً بعد السحب.'}
function checkTickets(){var u=me();if(!u||!final.length||!u.t.length)return;var fn=final.map(function(b){return b.n}),best=0;u.t.forEach(function(t){t.hit=t.n.filter(function(v){return fn.indexOf(v)>-1});t.res=t.hit.length;if(t.res>best)best=t.res});sv();setT('تذاكرك المحفوظة: أفضل مطابقة '+best+' من 7');rAcct()}
