/* dados.js — "Tiradas de la mesa" (setup_dados.sql). Lo cargan tablero.html y combate.html, después de app.js y rt.js.
   Un solo nombre global: DMESA.
   DMESA.iniciar()            empieza a consultar (dados_ver) y escucha los pings 'dados' y 'combate'.
   DMESA.ok                   null = sin probar · true = está el SQL · false = falta setup_dados.sql.
   DMESA.tirar(pedido, etq, priv, modo) → {data, error, falta}  (dados_tirar; manda el ping).
   DMESA.lista(n)             HTML con las últimas n tiradas.     DMESA.texto(x) una tirada en una línea.
   DMESA.oyentes              funciones que se llaman cuando cambia la lista.
   DMESA.alNuevo              funciones que reciben cada tirada NUEVA de otro (no la primera carga).
   Cuando otro tira, sale un cartelito abajo (dentro de la pantalla completa si la hay). */
var DMESA=(function(){
'use strict';
const D={ok:null,l:[],ult:0,primera:true,cargando:false,ini:false,oyentes:[],alNuevo:[]};
const e_=s=>(typeof esc==='function'?esc(s):String(s??''));
const falta=er=>!!er&&(er.code==='PGRST202'||/Could not find the function|does not exist/i.test(er.message||''));
const ping=c=>{try{if(typeof rtPing==='function')rtPing(c)}catch(x){}};

/* detalle de una tirada en texto: "d20 14/7 ⬆ +3", "2d6 (3, 5) + 1d4 (2)", "máx. 10 + 1d10 (4) + 2" */
function detalle(x){const d=Array.isArray(x.d)?x.d:[],g=d[0]||{};
 if(g.l!=null&&g.c==20&&Array.isArray(g.v)){
  return 'd20 '+(g.v.length>1?g.v.join(' / ')+(g.k=='v'?' ⬆':g.k=='d'?' ⬇':''):g.v[0])+
   (g.m?(g.m>0?' + ':' − ')+Math.abs(g.m):'')+(g.x?' − '+(-g.x)+' agot.':'')+(g.b?' '+g.b:'')}
 const p=d.filter(z=>(z.v||[]).length).map(z=>z.v.length+'d'+z.c+' ('+(z.v||[]).join(', ')+')').join(' + ');
 return (g.mx?'máx. '+g.mx+' + ':'')+(!p&&g.dm?g.dm:p+(g.dm?(g.dm>0?' + ':' − ')+Math.abs(g.dm):''))}
function nat(x){const g=(x.d||[])[0];if(!g||g.c!=20||!Array.isArray(g.v))return 0;
 if(g.l!=null)return g.v[g.v.length>1?(g.e|0):0];
 return x.d.length==1&&g.v.length==1?g.v[0]:0}
function etq(x){const g=(x.d||[])[0]||{};return x.e||g.l||g.dl||g.et||''}
function texto(x){const n=nat(x);
 return (x.p?'🔒 ':'')+'<b>'+e_(x.n||'¿?')+'</b>'+(etq(x)?' · '+e_(etq(x)):'')+': <b class="dmt'+(n==20?' n20':n==1?' n1':'')+'">'+((((x.d||[])[0])||{}).cu?'❤ +'+e_(x.t)+' PG':e_(x.t))+'</b>'+
  (n==20?' ✨':n==1?' 💀':'')+' <small>'+e_(detalle(x))+'</small>'}
function hace(ts){const s=Math.max(0,Math.round((Date.now()-ts)/1000));return s<60?'recién':s<3600?'hace '+Math.floor(s/60)+' min':'hace '+Math.floor(s/3600)+' h'}
function lista(n){if(D.ok===false)return '<i>Para ver las tiradas de toda la mesa corré setup_dados.sql en Supabase.</i>';
 const l=D.l.slice(-(n||30)).reverse();
 if(!l.length)return '<i>'+(D.ok?'Todavía nadie tiró.':'Cargando…')+'</i>';
 return '<div class="dmlist">'+l.map(x=>'<div class="dmrow'+(x.yo?' yo':'')+(x.p?' priv':'')+'">'+texto(x)+' <small class="dmts">'+hace(x.ts)+'</small></div>').join('')+'</div>'}

/* cartelitos */
function caja(){let b=document.getElementById('dmToast');const f=document.fullscreenElement,p=!f||f===document.documentElement?document.body:f;
 if(!b){b=document.createElement('div');b.id='dmToast';
  b.style.cssText='position:fixed;left:50%;bottom:44px;transform:translateX(-50%);z-index:70;display:flex;flex-direction:column;gap:4px;align-items:center;pointer-events:none;width:min(94vw,520px)'}
 if(b.parentNode!==p)p.appendChild(b);return b}
function cartel(x){if(document.body&&document.body.classList.contains('tv')&&x.p)return;
 const b=caja(),t=document.createElement('div');
 if(document.body.classList.contains('tv')){   /* la tele: tarjeta grande con el número bien a la vista (estilos en tablero.html) */
  const n=nat(x),cu=(((x.d||[])[0])||{}).cu;t.className='tvD'+(n==20?' n20':n==1?' n1':cu?' cu':'');
  t.innerHTML='<span>'+e_(x.n||'¿?')+'</span>'+(etq(x)?'<small>'+e_(etq(x))+'</small>':'')+'<b>'+(cu?'❤ +':'')+e_(x.t)+'</b>'+(n==20?'<em>¡20 natural!</em>':n==1?'<em>¡1 natural!</em>':'')+'<small>🎲 '+e_(detalle(x))+'</small>';
  b.appendChild(t);while(b.children.length>3)b.firstChild.remove();setTimeout(()=>{t.classList.add('va');setTimeout(()=>t.remove(),550)},n==20||n==1?12000:9000);return}
 t.style.cssText='background:#1d1830f0;color:#fff;border:2px solid '+(x.p?'#9c6ade':'#c9a227')+';border-radius:10px;padding:4px 10px;font:14px Tahoma,Verdana,sans-serif;box-shadow:0 3px 10px #0008;pointer-events:auto;cursor:pointer;max-width:100%';
 t.innerHTML='🎲 '+texto(x);t.querySelectorAll('b.dmt').forEach(z=>z.style.color='#ffd54a');t.querySelectorAll('small').forEach(z=>z.style.opacity='.8');
 t.onclick=()=>t.remove();b.appendChild(t);while(b.children.length>3)b.firstChild.remove();
 setTimeout(()=>{t.style.transition='opacity .5s';t.style.opacity='0';setTimeout(()=>t.remove(),550)},7000)}

async function cargar(){if(D.ok===false||typeof sb==='undefined')return;if(D.cargando)return false;D.cargando=true;
 let r;try{r=await sb.rpc('dados_ver')}catch(x){r={error:x}}D.cargando=false;
 if(r.error){if(falta(r.error)){D.ok=false;avisar();return}return false}
 D.ok=true;   /* la tele se abre con la cuenta del DM: lo privado (y lo de criaturas ocultas) se descarta acá, antes de que lo use nadie */
 const tele=!!document.body&&document.body.classList.contains('tv'),l=((r.data&&Array.isArray(r.data.l))?r.data.l:[]).filter(x=>!(tele&&x.p)),mx=l.reduce((a,x)=>Math.max(a,+x.id||0),0);
 const nuevos=D.primera?[]:l.filter(x=>x.id>D.ult&&(tele||!x.yo));D.primera=false;
 const cambio=mx!==D.ult||l.length!==D.l.length;D.ult=Math.max(D.ult,mx);D.l=l;
 nuevos.slice(-3).forEach(cartel);nuevos.forEach(x=>D.alNuevo.forEach(f=>{try{f(x)}catch(e){}}));if(nuevos.length&&navigator.vibrate)try{navigator.vibrate(30)}catch(x){}
 if(cambio)avisar()}
function avisar(){D.oyentes.forEach(f=>{try{f()}catch(x){}})}
function iniciar(){if(D.ini)return;D.ini=true;const oye=puOye('da',cargar);cargar();
 try{if(typeof rtIniciar==='function'){rtIniciar('dados',oye);rtIniciar('combate',oye)}}catch(x){}
 setInterval(()=>{if(!puVivo()&&!document.hidden&&(typeof rtTocaPoll!=='function'||rtTocaPoll(6,'dados')))cargar()},5000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)oye()});
 document.addEventListener('fullscreenchange',()=>{const b=document.getElementById('dmToast');if(b)caja()})}
async function tirar(pedido,et,priv,modo){if(D.ok===false)return {falta:true};
 let r;try{r=await sb.rpc('dados_tirar',{p_dados:pedido,p_etq:et||null,p_priv:!!priv,p_modo:modo||'n'})}catch(x){r={error:x}}
 if(r.error){if(falta(r.error)){D.ok=false;avisar();return {falta:true}}return {error:r.error}}
 D.ok=true;ping('dados');if(r.data&&r.data.cmb)ping('combate');setTimeout(cargar,250);return {data:r.data}}

return {get ok(){return D.ok},get l(){return D.l},iniciar,cargar,tirar,lista,texto,detalle,oyentes:D.oyentes,alNuevo:D.alNuevo};
})();
