var adm=false,PD=[];
function admIn(){if(document.getElementById('apin').value=='1234'){adm=true;rAdmin()}else toast('رمز غير صحيح')}
function admOut(){adm=false;rAdmin()}
function admOk(k,ok){var q=PD[k];if(!q)return;var u=DB.u[q.p],r=u.r[q.i];if(r.s!='p')return;if(ok){r.s='d';u.bal+=r.a}else r.s='x';sv();rAdmin();toast(ok?'تم القبول ✅':'تم الرفض')}
function rAdmin(){var A=document.getElementById('admin');
 if(!adm){A.innerHTML='<div class=card><h2>لوحة الإدارة</h2><p class=mut>نسخة تجريبية — الرمز التجريبي 1234</p><label>رمز الدخول</label><input type=password id=apin><button class=btn onclick=admIn() style=margin-top:10px>دخول</button></div>';return}
 var us=Object.keys(DB.u),tk=0;PD=[];
 us.forEach(function(p){var u=DB.u[p];tk+=u.t.length;u.r.forEach(function(r,i){if(r.s=='p')PD.push({p:p,i:i,r:r,n:u.name})})});
 A.innerHTML='<div class=card><h2>لوحة الإدارة</h2><div class=stats><div><b>'+us.length+'</b><span class=mut>مستخدم</span></div><div><b>'+tk+'</b><span class=mut>تذكرة</span></div><div><b>'+nf(tk*1000)+'</b><span class=mut>مبيعات ج.س</span></div></div></div>'
 +'<div class=card><h2>طلبات شحن بانتظار التأكيد <span class=tag>'+PD.length+'</span></h2><div class=list>'+(PD.length?PD.map(function(q,k){return '<div class=item><span>'+q.n+' — '+nf(q.r.a)+' ج.س — '+q.r.m+' #'+q.r.ref+'</span><span><button class=lnk onclick=admOk('+k+',1)>قبول</button><button class=lnk onclick=admOk('+k+',0)>رفض</button></span></div>'}).join(''):'<p class=mut>لا توجد طلبات.</p>')+'</div></div>'
 +'<div class=card><button class=btn onclick=admOut()>خروج</button></div>'}
