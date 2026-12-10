var nf=function(n){return n.toLocaleString("en-US")};
var names=["أحمد م.","فاطمة ع.","محمد ح.","سارة ي.","عمر ب.","هالة ك.","يوسف ص.","منى ط.","خالد د.","رشا ز.","إبراهيم ن.","نهى ف."];
var N=1847,jackpot=N*1000*0.7;
document.getElementById("np").textContent=nf(N);document.getElementById("np2").textContent=nf(N);
(function(){var t0=0;function f(t){if(!t0)t0=t;var k=Math.min(1,(t-t0)/1600),v=Math.round(jackpot*(1-Math.pow(1-k,3)));document.getElementById('jbig').textContent=nf(v)+' ج.س';document.getElementById('jtop').textContent='الجائزة: '+nf(v);if(k<1)requestAnimationFrame(f)}requestAnimationFrame(f)})();
document.getElementById('lastres').innerHTML=[4,11,19,27,33,40,46].map(function(v){return '<div class=ball>'+v+'</div>'}).join('');
function pad(n){return String(n).padStart(2,"0")}
function nextDraw(){var n=new Date(),t=new Date(Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate(),19,0,0));
 t.setUTCDate(t.getUTCDate()+((5-t.getUTCDay()+7)%7));if(t<=n)t.setUTCDate(t.getUTCDate()+7);return t}
function tick(){var df=Math.max(0,nextDraw()-new Date())/1000|0;
 document.getElementById("d").textContent=df/86400|0;document.getElementById("h").textContent=pad(df%86400/3600|0);
 document.getElementById("m").textContent=pad(df%3600/60|0);document.getElementById("s").textContent=pad(df%60)}
tick();setInterval(tick,1000);
var pl=document.getElementById("pl");
for(var i=0;i<12;i++){var r=document.createElement("div");r.className="item";r.innerHTML="<span>"+names[i]+"</span><span class='mut'>تذكرة #"+(N-i)+"</span>";pl.appendChild(r)}
var wins=[["محمد ح.","5 أرقام","12,500"],["منى ط.","4 أرقام","4,100"],["خالد د.","6 أرقام","180,000"]];
document.getElementById("wl").innerHTML=wins.map(function(w){return "<div class='item'><span>"+w[0]+" <span class='mut'>("+w[1]+")</span></span><b>"+w[2]+" ج.س</b></div>"}).join("");
var sel=[],pk=document.getElementById("pick"),mine=document.getElementById("mine");
function draw7(){var a=[];while(a.length<7){var r=1+Math.random()*49|0;if(a.indexOf(r)<0)a.push(r)}return a.sort(function(x,y){return x-y})}
var g=document.createElement("div");g.className="grid";
for(var k=1;k<=49;k++){(function(k){var b=document.createElement("button");b.textContent=k;b.onclick=function(){var i=sel.indexOf(k);if(i>-1)sel.splice(i,1);else if(sel.length<7)sel.push(k);paint()};g.appendChild(b)})(k)}
pk.appendChild(g);
function paint(){[].forEach.call(g.children,function(b,i){b.className=sel.indexOf(i+1)>-1?"s":""});
 document.getElementById("cnt").textContent="("+sel.length+"/7)";
 var s=sel.slice().sort(function(x,y){return x-y});
 mine.innerHTML=[0,1,2,3,4,5,6].map(function(i){var v=s[i];return "<div class='ball "+(v===undefined?"e":"")+"'>"+(v===undefined?"?":v)+"</div>"}).join("")}
paint();
document.getElementById("rnd").onclick=function(){sel=draw7();paint()};
function toast(m){var t=document.getElementById('toast');t.textContent=m;t.className='on';clearTimeout(window.tt);window.tt=setTimeout(function(){t.className=''},2600)}
function route(){var h=(location.hash||"#home").slice(1);if(!document.getElementById(h))h="home";
 [].forEach.call(document.querySelectorAll("section"),function(s){s.className=s.id==h?"on":""});
 [].forEach.call(document.querySelectorAll("#nav a"),function(a){a.className=a.getAttribute("href")=="#"+h?"on":""});window.scrollTo(0,0);rAcct();rBuy();rAdmin()}
window.addEventListener("hashchange",route);route();

document.getElementById('tk').innerHTML=wins.concat(wins).map(function(w){return '🏆 '+w[0]+' — '+w[1]+' — '+w[2]+' ج.س'}).join(' &nbsp;•&nbsp; ');
var H=[['الجمعة الماضية',[4,11,19,27,33,40,46],'لا فائز بالكبرى، الجائزة ترحّلت'],['قبل أسبوعين',[2,9,14,22,31,38,45],'6 أرقام: فائز واحد'],['قبل 3 أسابيع',[7,15,21,29,34,41,48],'لا فائز بالكبرى، الجائزة ترحّلت'],['قبل 4 أسابيع',[1,8,17,24,30,37,44],'5 أرقام: 3 فائزين']];
document.getElementById('hist').innerHTML=H.map(function(x){return '<div class=hist><b>'+x[0]+'</b><span class=bl>'+x[1].map(function(v){return '<i class=mb>'+v+'</i>'}).join('')+'</span><span class=mut>'+x[2]+'</span></div>'}).join('');
