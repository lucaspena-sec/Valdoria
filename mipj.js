/* mipj.js — "Mis dados" y "Mi ficha" en una ventanita (lo usa el Tablero).
   Un solo nombre global: MPJ. Usa de afuera: sb, esc, getU, rtPing (si está) y TU de app.js (estados de mi_turno).
   MPJ.yo = id del personaje activo (lo pone la página).  MPJ.abrir(tab, el): 'dados' | 'ficha'; con el = se dibuja ahí
   (por ejemplo el cajón de la barra lateral); sin el = ventanita propia encima de todo.  MPJ.cerrar(). */
(function(){
'use strict';
const CARAS=[4,6,8,10,12,20,100];
const FORMA={4:'12,2 22,21 2,21',6:'3,3 21,3 21,21 3,21',8:'12,1 22,12 12,23 2,12',10:'12,1 22,10 17,23 7,23 2,10',12:'12,1 22,9 18,22 6,22 2,9',20:'12,1 21,6 21,18 12,23 3,18 3,6'};
const AB=[['fue','FUE'],['des','DES'],['con','CON'],['int','INT'],['sab','SAB'],['car','CAR']];
const RG=[['rasgosEsp','Rasgos de especie'],['dotes','Dotes'],['rasgosClase','Rasgos de clase'],['rasgosSub','Rasgos de subclase']];
const EATV=['ventaja','invisible'],EATD=['desventaja','envenenado','cegado','derribado','apresado','asustado'];   // copia de EST_ATQV/EST_ATQD de comun.js
const MUNT=[[/ballesta|crossbow/i,/virote|bolt/i],[/arco|bow/i,/flecha|arrow/i],[/honda|sling/i,/bala|bullet|piedra/i],[/cerbatana|blowgun/i,/aguja|dardo|needle/i]];
const MUNW=/flecha|virote|bala|aguja|dardo|arrow|bolt|bullet|needle/i;
const M={yo:null,tab:'dados',el:null,ov:null,F:null,EQ:null,CIN:null,CIN_OK:true,modo:'n',man:false,res:'',bd:{},roll:false,carga:0,tm:null,pend:false};
const e_=s=>(typeof esc==='function'?esc(s):String(s??''));
const md=s=>Math.floor(((+s||10)-10)/2),sgn=n=>(n>=0?'+':'')+n,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const uni=t=>{t=String(t??'');if(typeof getU!=='function'||getU()!=='m')return t;   // distancias en metros si el jugador eligió metros
 return t.replace(/(\d+(?:[.,]\d+)?)\s*(pies|pie|ft|feet|foot)\b/gi,(a,n)=>(parseFloat(n.replace(',','.'))*.3).toFixed(1).replace('.',',').replace(/,0$/,'')+' m')};
const ping=c=>{try{if(typeof rtPing==='function')rtPing(c)}catch(x){}};
function misEst(){try{const d=typeof TU!=='undefined'&&TU.d;return d&&d.a&&Array.isArray(d.e)?d.e:[]}catch(x){return []}}
function modoAuto(){const ks=misEst().map(x=>typeof x==='string'?x:x&&x.k),v=ks.some(k=>EATV.includes(k)),d=ks.some(k=>EATD.includes(k));return v&&!d?'v':d&&!v?'d':'n'}
const modoEf=()=>M.man?M.modo:modoAuto();
const enCmb=()=>{try{return !!(typeof TU!=='undefined'&&TU.d&&TU.d.a)}catch(x){return false}};
const firma=a=>(a||[]).slice().sort((x,y)=>x.pos-y.pos||x.id-y.id).map(x=>x.pos+':'+x.id+':'+x.nombre+':'+JSON.stringify(x.datos||{}).length).join('|');   // igual que eqFirma de la ficha
const cinIc=c=>c.lz?(c.on?'🔥':'🕯'):/flecha|virote|bala|aguja|dardo|arrow|bolt|bullet/i.test(c.n)?'🏹':c.cat=='consumibles'?'🧪':c.cat=='pergaminos'?'📜':'🎒';
function expr(s){const d={};let m=0,hay=false;   // igual que tzExpr de la ficha
 String(s||'').replace(/[−–]/g,'-').replace(/([+-]?)\s*(?:(\d*)\s*d\s*(\d+)|(\d+))/gi,(_,sg,a,c,f)=>{const neg=sg=='-';
  if(c){c=+c;if(!neg&&[4,6,8,10,12,20,100].includes(c)){d[c]=(d[c]||0)+(+a||1);hay=true}}else if(f)m+=neg?-f:+f;return ''});
 return hay?{d,m}:null}
const azar=c=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%c+1};

/* ---------- dados (dibujo igual al de Combate) ---------- */
function svg(c,v,s,solo){let fill='#1d1830';if(c==20&&solo){if(v==20)fill='#1e7b34';else if(v==1)fill='#8b1a1a'}
 const f=c==100?'<circle cx="12" cy="12" r="11" fill="'+fill+'" stroke="#ffd54a" stroke-width="1.5"/>':'<polygon points="'+FORMA[c]+'" fill="'+fill+'" stroke="#ffd54a" stroke-width="1.5" stroke-linejoin="round"/>';
 const fs=v>=100?8:v>=10?10:12,y=(c==4?15:12)+fs*.35;
 return '<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" style="position:static;width:'+s+'px;height:'+s+'px;flex:none">'+f+(v==null?'':'<text x="12" y="'+y.toFixed(1)+'" text-anchor="middle" font-size="'+fs+'" font-weight="bold" fill="#fff" font-family="Arial,sans-serif">'+v+'</text>')+'</svg>'}
function dados(t,s){const g0=(t.d||[])[0];
 if(g0&&g0.l!=null&&Array.isArray(g0.v)){const e=g0.v.length>1?(g0.e|0):0,det=g0.v[e]+(g0.m?(g0.m>0?' + ':' − ')+Math.abs(g0.m):'')+(g0.x?' − '+(-g0.x)+' agot.':'')+(g0.b?' '+e_(g0.b):'')+(g0.k=='v'?' · ventaja':g0.k=='d'?' · desventaja':'');
  return '<div class="cds">'+g0.v.map((v,i)=>'<span'+(i!==e?' class="tzno"':'')+'>'+svg(20,v,s,i===e)+'</span>').join('')+'</div><div class="ctot"><small class="tzlab">'+e_(g0.l)+(g0.k=='v'?' ⬆':g0.k=='d'?' ⬇':'')+'</small>= '+t.t+'</div><div class="mpdet">'+e_(det)+'</div>'}
 const todos=[];(t.d||[]).forEach(g=>(g.v||[]).forEach(v=>todos.push([g.c,v])));
 const dl=g0&&g0.dl!=null,solo=todos.length==1&&!dl,mx=20;
 const det=(dl&&g0.mx?g0.mx+' (máx.) + ':'')+(t.d||[]).map(g=>(g.v||[]).join('+')).join(' + ')+(dl&&g0.dm?(g0.dm>0?' + ':' − ')+Math.abs(g0.dm):'');
 return '<div class="cds">'+todos.slice(0,mx).map(x=>svg(x[0],x[1],s,solo)).join('')+(todos.length>mx?'<b class="mas">+'+(todos.length-mx)+'</b>':'')+'</div><div class="ctot">'+(dl?'<small class="tzlab">'+e_(g0.dl)+'</small>':'')+'= '+t.t+'</div>'+(todos.length>1||dl?'<div class="mpdet">'+e_(det)+'</div>':'')}
function resultado(data,txt,boton,local){
 M.res='<div class="mdres">'+dados({d:data.d,t:data.t},28)+(txt?'<div>'+e_(txt)+'</div>':'')+(boton||'')+
  (data.cmb?'<div><small>⚔ Se ve en tu carta de Combate</small></div>':local?'<div><small>📱 Solo en tu pantalla (fuera de combate)</small></div>':'')+'</div>';
 if(data.cmb)ping('combate');else if(!local)ping('dados');
 if(document.activeElement&&M.el&&M.el.contains(document.activeElement))document.activeElement.blur();pintar();
 const r=M.el&&M.el.querySelector('.mpres');if(r&&r.scrollIntoView)try{r.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(x){}}

/* ---------- datos ---------- */
async function cargar(){if(!M.yo||typeof sb==='undefined')return;const n=++M.carga;
 const[f,eq,,fs]=await Promise.all([sb.from('fichas').select('hp,hp_max,hp_temp,datos').eq('user_id',M.yo).maybeSingle(),sb.from('inventario').select('id,nombre,datos,pos').eq('user_id',M.yo).eq('lugar','equipo'),cargarCin(),sb.from('formas').select('n,d,ov').eq('pj',M.yo).eq('activa',true).maybeSingle()]);
 if(n!==M.carga||M.gn)return;M.F=f&&!f.error?f.data:null;M.fs=fs&&!fs.error&&fs.data||null;
 if(M.F&&M.F.datos&&M.fs)M.F.datos={...M.F.datos,...M.fs.ov,cmbEq:{...(M.F.datos.cmbEq||{}),ca:M.fs.ov.ca,cad:'🐾 '+M.fs.n,l:[]}};/* 🐾 transformada: sus números (de acá solo se guardan los usos) */M.EQ=eq&&!eq.error?(eq.data||[]):null;pintar()}
async function cargarCin(){if(!M.CIN_OK)return;const{data,error}=await sb.rpc('cinturon_ver');if(error){M.CIN_OK=false;M.CIN=null;return}M.CIN=data||[]}
const armas=()=>{const r=M.F&&M.F.datos&&M.F.datos.cmbEq;return r&&Array.isArray(r.l)?r.l:[]};

/* ---------- tiradas ---------- */
async function atq(i){const e=armas()[i];if(!e||e.a==null||M.roll)return;
 const m=parseInt(String(e.a).replace(/[−–]/g,'-').replace('+',''))||0,modo=modoEf();
 M.roll=true;pintar();const{data,error}=await sb.rpc('tirar_prueba',{p_etiqueta:(e.u?'Desarmado':'Ataque: '+e.n).slice(0,30),p_mod:m,p_modo:modo});
 if(error){M.roll=false;msg(error.message);pintar();return}
 const g=data.d[0],nat=g.v[g.e|0],mun=e.mun?await gastarMun(e.n):'';M.roll=false;M.modo='n';M.man=false;
 const cm=+(M.F&&M.F.datos&&M.F.datos.critMin)||20,cr=nat>=cm;   // Crítico mejorado del Campeón (lo guarda la ficha)
 const txt=(cr?'¡CRÍTICO! '+(nat<20?'('+nat+' natural) ':''):nat==1?'¡Pifia! El ataque falla. ':'')+mun,x=nat!=1&&expr(e.d);
 resultado(data,txt,x?'<button data-a="dano" data-i="'+i+'" data-c="'+(cr?1:0)+'">'+(cr?'💥 Tirar daño crítico':'🎲 Tirar daño')+'</button>':'')}
async function dano(i,cr){const e=armas()[i],x=e&&expr(e.d);if(!x||M.roll)return;
 M.roll=true;pintar();const{data,error}=await sb.rpc('tirar_dano',{p_etiqueta:((cr?'💥 ':'')+'Daño: '+e.n).slice(0,30),p_dados:x.d,p_mod:x.m,p_crit:!!cr});M.roll=false;
 if(error){msg(error.message);pintar();return}
 resultado(data,cr?'Crítico: máximo de los dados + la tirada':'')}
async function gastarMun(nom){await cargarCin();if(!M.CIN)return '';   // munición automática, igual que en la ficha y en Combate
 const t=MUNT.find(x=>x[0].test(nom)),w=t?t[1]:MUNW,ls=M.CIN.filter(c=>w.test(c.n));
 if(!ls.length)return '⚠ No tenés munición para '+nom+' en el cinturón.';
 const c=ls.find(c=>c.c>0);if(!c)return '⚠ Sin munición: no te quedan '+ls[0].n+'.';
 const x=await sb.rpc('cinturon_usar',{p_pos:c.p,p_cant:1,p_ver:false});if(x.error)return '⚠ '+x.error.message;
 c.c=x.data.q;return '🏹 −1 '+c.n+' (te quedan '+x.data.q+')'}
const totBD=()=>CARAS.reduce((a,c)=>a+(M.bd[c]||0),0);
const mesa=()=>typeof DMESA!=='undefined'&&DMESA.ok!==false;   // dados compartidos (setup_dados.sql)
const LIM=()=>mesa()?[20,60]:[10,20];
function sumar(c){const[pt,tt]=LIM();if((M.bd[c]||0)>=pt){msg('Máximo '+pt+' dados de cada tipo.');return}if(totBD()>=tt){msg('Máximo '+tt+' dados por tirada.');return}msg('');M.bd[c]=(M.bd[c]||0)+1;pintar()}
const etqLibre=()=>(M.etq||'').trim().slice(0,40);
async function tirarLibre(){if(M.roll)return;if(!totBD()){msg('Tocá al menos un dado.');return}
 const pedido={};CARAS.forEach(c=>{if(M.bd[c])pedido[c]=M.bd[c]});M.roll=true;pintar();
 let data=null,local=false,donde='';
 if(mesa()){const r=await DMESA.tirar(pedido,etqLibre(),M.priv);
  if(r.error){M.roll=false;msg(r.error.message);pintar();return}
  if(r.data){data=r.data;donde=data.cmb?'':M.priv?'🔒 La ven solo vos y el DM.':'📢 La ve toda la mesa.'}}
 if(!data&&enCmb()){if(Object.values(pedido).some(n=>n>10)||totBD()>20){M.roll=false;msg('Máximo 10 por tipo y 20 en total (corré setup_dados.sql para más).');pintar();return}
  const r=await sb.rpc('tirar_dados',{p_dados:pedido});if(!r.error&&r.data){data=r.data;data.cmb=true}}
 if(!data){local=true;let t=0;data={d:CARAS.filter(c=>pedido[c]).map(c=>{const v=[];for(let i=0;i<pedido[c];i++){const x=azar(c);v.push(x);t+=x}return {c,v}}),t}}
 await new Promise(r=>setTimeout(r,350));M.roll=false;msg('');resultado(data,donde,'',local)}
async function d20(){if(M.roll)return;const modo=modoEf();M.modo='n';M.man=false;
 if(mesa()){M.roll=true;pintar();const r=await DMESA.tirar({20:1},etqLibre()||'d20',M.priv,modo);M.roll=false;
  if(r.error){msg(r.error.message);pintar();return}
  if(r.data){resultado(r.data,r.data.cmb?'':M.priv?'🔒 La ven solo vos y el DM.':'📢 La ve toda la mesa.');return}}
 const a=azar(20),b=modo=='n'?null:azar(20),v=b==null?[a]:[a,b],e=b!=null&&((modo=='v'&&b>a)||(modo=='d'&&b<a))?1:0;
 resultado({d:[{c:20,v,e,l:'d20',m:0,k:modo}],t:v[e]},'','',true)}

/* ---------- cinturón y usos ---------- */
const uso=()=>{try{document.dispatchEvent(new Event('valdoria-usar'))}catch(x){}};
async function cinUsar(p){const c=(M.CIN||[]).find(x=>x.p==p);if(!c||M.roll)return;
 if(c.cu&&typeof curaAbrir==='function'&&curaAbrir(c,()=>{cargar();uso()}))return;   // poción que cura (comun.js, setup_pociones.sql)
 const cq='¿Usar 1 '+c.n+'? (te quedan '+c.c+')';
 if(document.fullscreenElement||document.querySelector('.fsx')){if(!(M.cinOk&&M.cinOk.p==p&&Date.now()-M.cinOk.t<5000)){M.cinOk={p,t:Date.now()};msg(cq+' Tocá Usar de nuevo para confirmar.');return}M.cinOk=null}
 else if(!confirm(cq))return;
 M.roll=true;const{data,error}=await sb.rpc('cinturon_usar',{p_pos:p});M.roll=false;
 if(error){msg(error.message);await cargarCin();pintar();return}
 msg('Usaste '+c.n+'. Te quedan '+data.q+'.',true);c.c=data.q;pintar();uso();if(data.cmb)ping('combate')}
// 🔥 luces del cinturón (setup_luces.sql): prender/apagar en la ficha del tablero y "se gastó" (descarta 1, primero la equipada)
async function luzPrender(p,on){const c=(M.CIN||[]).find(x=>x.p==p);if(!c||M.roll)return;
 M.roll=true;const{data,error}=await sb.rpc('luz_prender',{p_pos:p,p_on:on});M.roll=false;
 if(error){msg(error.message);return}
 await cargarCin();pintar();ping('tablero');try{document.dispatchEvent(new Event('valdoria-luz'))}catch(x){}
 msg(on?'🔥 '+c.n+' prendida: '+data.b+' pies de luz y '+data.t+' más de penumbra.':'🌑 Apagaste '+c.n+'.',true)}
async function luzGastar(p){const c=(M.CIN||[]).find(x=>x.p==p);if(!c||M.roll)return;
 if(!confFs('g'+p,'¿Se te gastó, perdió o rompió 1 '+c.n+'? Se descarta'+(c.eq?' (primero la que tenés equipada)':'')+'.'))return;
 M.roll=true;const{data,error}=await sb.rpc('luz_gastar',{p_pos:p});M.roll=false;
 if(error){msg(error.message);return}
 await cargarCin();pintar();ping('tablero');try{document.dispatchEvent(new Event('valdoria-luz'))}catch(x){}
 msg('🗑 Se fue 1 '+c.n+'. Te quedan '+data.q+'.'+(c.on&&!data.on?' La luz se apagó.':''),true)}
// guardar.js: cada toque manda solo su −1 o +1, de a uno por vez, y al final queda lo que dice el servidor
function usoCambiar(i,s){const c=M.F&&M.F.datos&&(M.F.datos.cmb||[])[i];if(!c)return;const n=cl((c.act|0)+s,0,c.max|0);if(n===c.act)return;c.act=n;pintar();
 M.gn=(M.gn||0)+1;M.carga++;   // descarta una lectura que ya venía en camino
 M.gq=(M.gq||Promise.resolve()).then(async()=>{const r=await GF.guardar(M.yo,{c:[{i,d:s}]});M.gn--;if(M.gn)return;
  if(r.error){await cargar();msg(r.error.message);return}
  if(M.F&&M.F.datos&&r.data.cmb&&!GF.igual(r.data.cmb,M.F.datos.cmb)){M.F.datos.cmb=r.data.cmb;pintar()}})}

/* ---------- descansos (setup_descanso.sql) ---------- */
const dgQ=d=>{const n=cl(parseInt(d.nivel)||1,1,20),g=d.dg&&typeof d.dg=='object'?d.dg:{};return [n-Math.min(n,g.g|0),n,g.d||d.dgx||null]};
function confFs(k,txt){   // en pantalla completa confirm() la cierra: se confirma tocando dos veces
 if(document.fullscreenElement||document.querySelector('.fsx')){if(!(M.dOk&&M.dOk.k==k&&Date.now()-M.dOk.t<5000)){M.dOk={k,t:Date.now()};msg(txt+' Tocá de nuevo para confirmar.');return false}M.dOk=null;return true}
 return confirm(txt)}
async function descansar(largo){const F=M.F;if(!F||M.roll)return;const d=F.datos||{},[q,,dd]=dgQ(d),n=largo?0:cl(M.dcn??Math.min(1,q),0,q);
 if(!largo&&n&&!dd){msg('Elegí tu dado de golpe en la Ficha PJ.');return}
 if(!confFs(largo?'l':'c'+n,largo?'¿Descanso largo? Vida llena, todos los dados de golpe y los usos; sin temporales.':n?'¿Descanso corto gastando '+n+' dado'+(n>1?'s':'')+' de golpe?':'¿Descanso corto sin gastar dados?'))return;
 M.roll=true;msg('Descansando…',true);const{data,error}=largo?await sb.rpc('descanso_largo'):await sb.rpc('descanso_corto',{p_n:n});M.roll=false;
 if(error){msg(/descanso_|could not find|schema cache/i.test(error.message||'')||error.code==='PGRST202'?'Falta correr setup_descanso.sql (podés descansar desde la Ficha PJ).':error.message);return}
 M.dcn=null;await cargar();ping('dados');
 const g0=data.d&&data.d[0],rec=data.rec&&data.rec.length?' Recuperaste: '+data.rec.join(', ')+'.':'';
 msg(largo?'☀ Descanso largo: vida llena.'+rec+(data.ag!=null?' Agotado: '+(data.ag?'queda en '+data.ag:'se te fue')+'.':''):'🌙 Descanso corto'+(g0?': 🎲 '+g0.v.join(', ')+' → +'+data.cur+' PG':'')+'.'+rec,true)}
function htmlDesc(d){const[q,n,dd]=dgQ(d),k=cl(M.dcn??Math.min(1,q),0,q);
 return '<details id="mpDe" class="mdet"><summary><b>🌙 Descansos</b> <small>dados de golpe '+q+'/'+n+(dd?' (d'+dd+')':'')+'</small></summary>'+
  '<div class="mprow"><b>🌙 Corto: gastar</b><span><button data-a="dcn" data-s="-1">−</button> <b>'+k+'</b> <button data-a="dcn" data-s="1">+</button></span></div>'+
  '<div><button data-a="dc"'+(M.roll?' disabled':'')+'>'+(k?'🎲 Descanso corto ('+k+'d'+(dd||'¿?')+')':'🌙 Descanso corto')+'</button> <button data-a="dl"'+(M.roll?' disabled':'')+'>☀ Descanso largo</button></div>'+
  '<small>No se puede en medio de un combate. Qué usos vuelven se elige en la Ficha PJ.</small></details>'}

/* ---------- dibujo ---------- */
function msg(t,ok){const m=M.el&&M.el.querySelector('.mpmsg');if(m){m.textContent=t||'';m.style.color=ok?'#1e7b34':'#b00020'}}
function cartaCj(c){const ln=(t,v)=>v?'<p><b>'+t+':</b> '+e_(uni(v))+'</p>':'';
 return '<div class="mpcj"><p><i>'+(c.nv==0?'Truco':'Nivel '+c.nv)+(c.esc?' · '+e_(c.esc):'')+(c.conc?' · Concentración':'')+(c.rit?' · Ritual':'')+'</i></p>'+ln('Tiempo de lanzamiento',c.tc)+ln('Alcance',c.al)+ln('Componentes',c.cm)+ln('Duración',c.du)+
  (c.desc?'<p style="white-space:pre-wrap">'+e_(uni(c.desc))+'</p>':'')+(c.sup?'<p style="white-space:pre-wrap"><b>A niveles superiores:</b> '+e_(uni(c.sup))+'</p>':'')+'</div>'}
function htmlDados(){const L=armas(),m=modoEf();
 let h='<div class="mdmodo">Tirar d20: '+[['n','Normal'],['v','Ventaja'],['d','Desventaja']].map(([k,t])=>'<button data-a="modo" data-k="'+k+'" class="'+(m==k?'on':'')+'">'+t+'</button>').join('')+suBtn()+'</div>'+
  (!M.man&&m!='n'?'<small>Elegido solo por tus estados (podés cambiarlo).</small>':'')+'<div class="mpres">'+M.res+'</div>';
 h+='<details id="mpA" class="mdet" open><summary><b>⚔ Ataques de tu equipo</b>'+(M.F&&M.F.datos&&M.F.datos.cmbEq?' <small>CA '+e_(M.F.datos.cmbEq.ca)+'</small>':'')+'</summary>';
 if(M.fs)h+='<i>🐾 Estás transformada en '+e_(M.fs.n)+': atacá con ⚔ Atacar, tocando al enemigo en el mapa.</i>';
 else if(!M.F)h+='<i>'+(M.yo?'Todavía no tenés ficha: abrí Ficha PJ una vez.':'Sin personaje.')+'</i>';
 else if(!M.F.datos||!M.F.datos.cmbEq)h+='<i>Abrí tu Ficha PJ una vez para ver acá tus ataques.</i>';
 else{if(M.EQ&&firma(M.EQ)!==M.F.datos.cmbEq.s)h+='<div class="mdav">⚠ Cambió tu equipo: abrí tu ficha para actualizar estos números.</div>';
  const ar=L.map((e,i)=>[e,i]).filter(([e])=>e.a!=null);
  h+=ar.length?ar.map(([e,i])=>'<div class="mprow"><b>'+(e.u?'🖐 ':'')+e_(e.n||'')+'</b><span><button data-a="atq" data-i="'+i+'">🎲 Ataque '+e_(e.a)+'</button>'+(expr(e.d)?'<button data-a="dano" data-i="'+i+'" data-c="0">Daño '+e_(e.d)+'</button>':'')+'</span></div>').join(''):'<i>No tenés armas equipadas.</i>'}
 h+='</details><details id="mpL" class="mdet" open><summary><b>🎲 Dados a elección</b></summary>'+
  '<div class="dpal">'+CARAS.map(c=>'<button class="dpick" data-a="sum" data-c="'+c+'">'+svg(c,c,28)+'<span>d'+c+'</span></button>').join('')+'</div>'+
  '<div class="mpband">'+(totBD()?CARAS.filter(c=>M.bd[c]).map(c=>'<button class="chipd" data-a="res" data-c="'+c+'" title="Tocá para quitar uno">'+M.bd[c]+'d'+c+' ✖</button>').join(' + '):'<i>Tocá los dados para armar la tirada (podés mezclarlos).</i>')+'</div>'+
  (mesa()?'<div class="mprow"><input id="mpEtq" maxlength="40" placeholder="¿Para qué? (opcional: Percepción, Bola de fuego…)" value="'+e_(M.etq||'')+'" style="flex:1 1 160px;margin:2px 0">'+
   '<span><button data-a="priv" data-p="0" class="'+(M.priv?'':'on')+'" title="La ven todos">📢 Mesa</button><button data-a="priv" data-p="1" class="'+(M.priv?'on':'')+'" title="La ven solo quien dirige y vos">🔒 Solo el DM</button></span></div>':'')+
  '<div><button data-a="tirar"'+(M.roll?' disabled':'')+'>🎲 Tirar</button> <button data-a="borrar">Borrar</button> <button data-a="d20"'+(M.roll?' disabled':'')+' title="Un d20 rápido (con el modo de arriba)">d20 rápido</button></div>'+
  '<small>'+(mesa()?(enCmb()?'En combate, lo que mandás a la mesa también se ve en tu carta. ':'')+'Hasta 20 dados de cada tipo.':enCmb()?'Con combate en curso la tirada se ve en tu carta de Combate.':'Fuera de combate la tirada queda solo en tu pantalla.')+' Podés tirar aunque no sea tu turno.</small></details>';
 if(typeof DMESA!=='undefined')h+='<details id="mpM" class="mdet" open><summary><b>📜 Tiradas de la mesa</b></summary>'+DMESA.lista(15)+'</details>';
 return h}
// 🎒 Usar: solo el cinturón y los usos (el Tablero, en la barra del turno)
function htmlUsar(){const F=M.F;if(!F)return '<i>'+(M.yo?'Cargando…':'Sin personaje.')+'</i>';const c=htmlCin(true),u=htmlUsos((F.datos||{}).cmb,true);
 return (c||'<p><i>No tenés nada en el cinturón: se arma en <a href="equipo.html" target="_blank" rel="noopener">Equipamiento</a>.</i></p>')+u}
function htmlCin(ab){if(!M.CIN||!M.CIN.length)return '';return '<details id="mpCin'+(ab?'U':'')+'" class="mdet"'+(ab?' open':'')+'><summary><b>🎒 Cinturón</b> <small>'+M.CIN.map(c=>cinIc(c)+'×'+c.c).join(' · ')+'</small></summary>'+
  M.CIN.map(c=>'<div class="mprow"><b>'+cinIc(c)+' '+e_(c.n)+' <span'+(c.c?'':' style="color:#b00020"')+'>×'+c.c+'</span></b><span>'+(c.lz&&c.c?'<button data-a="luz" data-p="'+c.p+'" data-on="'+(c.on?0:1)+'"'+(c.eq||c.on?'':' title="Tiene que estar equipada"')+'>'+(c.on?'🌑 Apagar':'🔥 Prender')+'</button>'+(c.lz.m?'':' <button data-a="luzg" data-p="'+c.p+'" title="Se gastó, se perdió o se rompió">🗑</button>'):c.c?'<button data-a="cin" data-p="'+c.p+'">Usar</button>':'')+'</span></div>').join('')+'</details>'}
// 🏔 Forma grande (goliat): el Tablero pone MPJ.grande = {on(), ir()}; ir() devuelve true si hay que gastar el uso
const RXFG=/forma grande|large form/i,filaFg=()=>((M.F&&M.F.datos&&M.F.datos.cmb)||[]).findIndex(c=>RXFG.test((c&&c.n)||''));
function botFg(){const d=(M.F&&M.F.datos)||{},G=MPJ.grande;if(!G||!((d.cmbEq||{}).rg||{}).fg)return '';const on=G.on(),c=(d.cmb||[])[filaFg()];
 return '<button data-a="fg"'+(M.roll?' disabled':'')+' title="'+(on?'Termina Forma grande':'Acción adicional: tamaño Grande, +10 pies y ventaja en pruebas de Fuerza, 10 minutos')+'">'+(on?'↩ Tu tamaño':'🏔 Crecer'+(c&&!(c.act>0)?' igual':''))+'</button>'}
async function fgIr(){if(M.roll||!MPJ.grande)return;M.roll=true;let r=false;try{r=await MPJ.grande.ir()}finally{M.roll=false}const i=filaFg();if(r&&i>=0)usoCambiar(i,-1);pintar()}
// ☁ Excursión de las nubes (goliat): el Tablero pone MPJ.nubes = {ir()}, elige la casilla y descuenta con MPJ.gastarUso
const RXNUB=/(excursi[oó]n|salto|paso) de las nu[bv]es|cloud.?s jaunt/i,rgM=()=>(((M.F&&M.F.datos)||{}).cmbEq||{}).rg||{},filaDe=re=>((M.F&&M.F.datos&&M.F.datos.cmb)||[]).findIndex(c=>re.test((c&&c.n)||''));
const botNub=c=>!MPJ.nubes||!rgM().nub?'':'<button data-a="nub"'+(M.roll?' disabled':'')+' title="Acción adicional: aparecés en un lugar libre que veas, hasta 30 pies">☁ Saltar'+(c&&!(c.act>0)?' igual':'')+'</button>';
// 🔮 dados psiónicos (app.js)
const botPsi=()=>!rgM().psi||typeof psiTirar!=='function'?'':'<button data-a="psi" title="Don psirreforzado: sumalo a una prueba con competencia que hayas fallado">🔮 Sumar a una prueba</button><button data-a="sus" title="Susurros psíquicos: hablar en silencio con quienes elijas">💬 Susurros</button>';
// 💪 Tomar aliento y Astucia mágica (rasgos.js)
// ✨ Forma estelar y 🌿 Resurgir salvaje, en la fila de Forma salvaje
function botEst(g,c){const b=(k,t,q,no)=>'<button data-a="ras" data-k="'+k+'"'+(no?' disabled':'')+' title="'+q+'">'+t+'</button>',e=g.es?RASGOS.est():null,sin=!!c&&!(c.act>0);
 const z=g.dr>=2?RASGOS.forma():null,fz=g.dr>=2?z?'<small>🐾 '+e_(z.n)+'</small> '+b('fv','✖','Volver a tu cuerpo'):RASGOS.formas().map(q=>b('fz:'+q.id,'🐾 '+e_(q.n),'Transformarte en '+e_(q.n),sin)).join(''):'';
 return fz+(e?'<small>✨ '+RASGOS.nomEst(e)+'</small> '+b('ef','✖','Terminar la Forma estelar'):g.es?b('ea','🏹','Forma estelar: Arquero',sin)+b('ec','🏆','Forma estelar: Cáliz',sin)+b('ed','🐉','Forma estelar: Dragón',sin):'')+(g.dr>=5&&!sin?b('r2','🌿 Nv 1','Resurgir salvaje: una Forma salvaje por un espacio de nivel 1, una vez por descanso largo'):'')}
// 🎵 Inspiración bárdica: un botón por compañero y, si gastó alguno, recuperar uno con el espacio más bajo
function botBar(g,c){if(!g.ib)return'';const b=(k,t,q,no)=>'<button data-a="ras" data-k="'+k+'"'+(no?' disabled':'')+' title="'+e_(q)+'">'+t+'</button>',sin=!!c&&!(c.act>0),z=g.ib.u&&c&&c.act<c.max?RASGOS.bajo():null;
 return RASGOS.comp().map(p=>b('ib:'+e_(p.id),'🎵 '+e_(p.n),p.ya?'Ya tiene un dado':'Darle 1d'+g.ib.d+' durante una hora',sin||p.ya)).join('')+(z?b('r3:'+z.i,'↩ Nv '+z.nv,'Recuperar un uso gastando un espacio de nivel '+z.nv):'')}
function botRas(n,c){const k=typeof RASGOS!=='undefined'&&RASGOS.ctx&&RASGOS.deFila(n),g=((((M.F||{}).datos||{}).cmbEq||{}).rg)||{};if(k==='fs')return botEst(g,c);if(k==='bi')return botBar(g,c);return !k||!(k==='ta'?g.ta:g.am)?'':'<button data-a="ras" data-k="'+k+'"'+(c&&!(c.act>0)?' disabled':'')+' title="'+(k==='ta'?'Recuperás 1d10 + '+g.ta+' de vida':'Rito de 1 minuto: recuperás la mitad de tus espacios de pacto')+'">'+(k==='ta'?'💚 Usar':'🌑 Usar')+'</button>'}
function htmlUsos(cmb,ab){const nu=filaDe(RXNUB),ps=typeof psiFila==='function'?(psiFila(cmb)||{i:-1}).i:-1,us=(cmb||[]).map((c,i)=>[c,i]).filter(([c])=>(c.n||'').trim()),fg=filaFg(),b=botFg();const nb=(typeof BI!=='undefined'&&BI.d?'<div class="mprow"><b>🎵 Inspiración de '+e_(BI.d.de)+'</b><span><button data-a="bi" title="Se ofrece sola cuando fallás algo. Esto es para cuando la web no se entera">Sumar 1d'+BI.d.d+'</button></span></div>':'')+(nu<0&&botNub(null)?'<div class="mprow"><b>☁ Excursión de las nubes</b><span>'+botNub(null)+'</span></div>':'')+(!(cmb||[]).some(c=>c&&/astucia magica|magical cunning/.test(String(c.n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()))&&botRas('astucia magica',null)?'<div class="mprow"><b>🌑 Astucia mágica</b><span>'+botRas('astucia magica',null)+'</span></div>':'');if(!us.length)return (b?'<div class="mprow"><b>🏔 Forma grande</b><span>'+b+'</span></div>':'')+nb;
 return '<details id="mpUs'+(ab?'U':'')+'" class="mdet"'+(ab?' open':'')+'><summary><b>🔋 Usos y espacios</b> <small>'+us.map(([c])=>e_(c.n)+' '+c.act+'/'+c.max).join(' · ')+'</small></summary>'+
  us.map(([c,i])=>'<div class="mprow"><b>'+e_(c.n)+' <span>'+c.act+' / '+c.max+'</span></b><span>'+(i===fg?b:i===nu?botNub(c):i===ps?botPsi():botRas(c.n,c))+'<button data-a="uso" data-i="'+i+'" data-s="-1">−</button><button data-a="uso" data-i="'+i+'" data-s="1">+</button></span></div>').join('')+(b&&fg<0?'<div class="mprow"><b>🏔 Forma grande</b><span>'+b+'</span></div>':'')+nb+'</details>'}
function htmlFicha(){const F=M.F;if(!F)return '<i>'+(M.yo?'Todavía no tenés ficha: abrí Ficha PJ una vez.':'Sin personaje.')+'</i>';
 const d=F.datos||{},car=d.car||{},salv=d.salv||{},pb=Math.ceil(cl(d.nivel||1,1,20)/4)+1,pct=F.hp_max>0?F.hp/F.hp_max*100:100,r=d.cmbEq;
 let h='<p style="margin:2px 0"><b>'+e_(d.nombre||'Mi personaje')+'</b> '+e_([d.clase,d.sub].filter(Boolean).join(' · '))+(d.nivel?' · nivel '+e_(d.nivel):'')+'</p>'+
  '<div class="bar"><div class="fill rojo" style="width:'+cl(pct,0,100)+'%"></div><span>❤ '+F.hp+' / '+F.hp_max+(F.hp_temp?' (+'+F.hp_temp+' temporales)':'')+'</span></div>'+
  '<p style="margin:4px 0">'+(r&&r.ca!=null?'🛡 CA <b>'+e_(r.ca)+'</b> · ':d.ca?'🛡 CA <b>'+e_(d.ca)+'</b> · ':'')+(d.vel?'🏃 '+e_(uni(d.vel))+' · ':'')+(d.vuelo?'🪽 '+e_(uni(d.vuelo))+' · ':'')+'Percepción pasiva '+(d.pp||'—')+(d.rd&&rdTxt(d.rd)?'<br>🛡 '+e_(rdTxt(d.rd)):'')+'</p>'+
  '<p style="margin:4px 0"><b>Salvaciones:</b> '+AB.map(([k,t])=>t+' '+sgn(md(car[k]??10)+(salv[k]?pb:0))+(salv[k]?'●':'')).join(' · ')+'</p>'+
  '<p style="margin:4px 0"><small>'+AB.map(([k,t])=>t+' '+(car[k]??10)+' ('+sgn(md(car[k]??10))+')').join(' · ')+'</small></p>';
 h+=htmlCin()+htmlUsos(d.cmb)+htmlDesc(d);
 if(r&&Array.isArray(r.l)&&r.l.length)h+='<details id="mpEq" class="mdet"><summary><b>⚔ Equipo</b> <small>CA '+e_(r.ca)+'</small></summary>'+(r.cad?'<small>CA: '+e_(r.cad)+'</small>':'')+
  r.l.map(e=>'<details id="mpE'+e.p+(e.u?'u':'')+'" class="mdslot r-'+e_(e.r||'comun')+'"><summary><b>'+e_(e.sl||'')+'</b> · '+e_(e.n||'')+(e.a!=null?' · <b>'+e_(e.a)+'</b>'+(e.d?' · '+e_(e.d)+(e.t?' '+e_(e.t):''):''):(e.x?' · <small>'+e_(e.x)+'</small>':''))+'</summary>'+
   (e.ch?'<div class="mdch">'+e.ch.map(c=>'<span>'+e_(c)+'</span>').join('')+'</div>':'')+(e.w?'<div class="mdw">'+e_(e.w)+'</div>':'')+(e.cr?'<div><small>Crítico: '+e_(e.cr)+'</small></div>':'')+(e.b?'<div><small>✨ '+e_(e.b)+'</small></div>':'')+
   (e.ef||[]).map(f=>'<div class="mdef"><b>'+e_(f.n)+'</b> <small>('+e_(f.g)+')</small> '+e_(uni(f.t||''))+'</div>').join('')+(e.ds?'<p class="mdds">'+e_(uni(e.ds))+'</p>':'')+'</details>').join('')+'</details>';
 const pre=(d.conjuros||[]).filter(c=>c.prep||c.nv==0).sort((x,y)=>x.nv-y.nv||String(x.n).localeCompare(y.n,'es'));
 if(pre.length)h+='<details id="mpCj" class="mdet"><summary><b>✨ Conjuros preparados</b> <small>('+pre.length+')</small></summary>'+[...new Set(pre.map(c=>c.nv))].map(n=>'<h5 style="margin:6px 0 2px">'+(n==0?'Trucos':'Nivel '+n)+'</h5>'+
  pre.filter(c=>c.nv==n).map(c=>'<details id="mpc'+e_(String(c.id))+'" class="cjd"><summary><b>'+e_(c.n)+'</b> <small>'+e_(c.esc||'')+(c.conc?' · 🧠':'')+'</small></summary>'+cartaCj(c)+'</details>').join('')).join('')+'</details>';
 const grs=RG.map(([k,t])=>[k,t,(d[k]||[]).filter(e=>(e.n||'').trim()||(e.t||'').trim())]).filter(g=>g[2].length);
 if(grs.length)h+='<details id="mpRa" class="mdet"><summary><b>📘 Rasgos y talentos</b> <small>('+grs.reduce((s,g)=>s+g[2].length,0)+')</small></summary>'+grs.map(([k,t,a])=>'<h5 style="margin:6px 0 2px">'+t+'</h5>'+
  a.map((e,i)=>'<details id="mpr_'+k+i+'" class="cjd"><summary><b>'+e_(e.n||'(sin nombre)')+'</b></summary><p style="white-space:pre-wrap;margin:4px 0">'+e_(uni(e.t||''))+'</p></details>').join('')).join('')+'</details>';
 return h+'<p><a href="ficha.html" target="_blank" rel="noopener">📄 Abrir la ficha completa</a></p>'}
function pintar(){const el=M.el;if(!el)return;
 const a=document.activeElement;if(a&&el.contains(a)&&a.tagName==='INPUT')return;
 const ab=new Set([...el.querySelectorAll('details[id]')].filter(x=>x.open).map(x=>x.id)),ce=new Set([...el.querySelectorAll('details[id]')].filter(x=>!x.open).map(x=>x.id));
 const sc=el.scrollTop,cuerpo=el.querySelector('.mpcuerpo'),sc2=cuerpo?cuerpo.scrollTop:0;
 el.innerHTML=(M.tab=='usar'?'':'<div class="mptabs"><button data-a="tab" data-t="dados" class="'+(M.tab=='dados'?'on':'')+'">🎲 Mis dados</button><button data-a="tab" data-t="ficha" class="'+(M.tab=='ficha'?'on':'')+'">👤 Mi ficha</button>'+(M.ov?'<button data-a="x" title="Cerrar" class="mpx">✖</button>':'')+'</div>')+
  '<div class="mpmsg"></div><div class="mpcuerpo">'+(M.tab=='dados'?htmlDados():M.tab=='usar'?htmlUsar():htmlFicha())+'</div>';
 el.querySelectorAll('details[id]').forEach(x=>{if(ab.has(x.id))x.open=true;else if(ce.has(x.id))x.open=false});
 el.scrollTop=sc;const c2=el.querySelector('.mpcuerpo');if(c2)c2.scrollTop=sc2}
function clic(ev){const b=ev.target.closest('[data-a]');if(!b||!M.el||!M.el.contains(b))return;const A=b.dataset.a;
 if(b.tagName==='BUTTON'&&b.closest('summary'))ev.preventDefault();
 if(A==='tab'){M.tab=b.dataset.t;try{localStorage.setItem('mpjTab',M.tab)}catch(x){}pintar();if(M.tab==='ficha')cargar()}
 else if(A==='x')MPJ.cerrar();
 else if(A==='modo'){M.modo=b.dataset.k;M.man=true;pintar()}
 else if(A==='atq')atq(+b.dataset.i);
 else if(A==='dano')dano(+b.dataset.i,b.dataset.c==='1');
 else if(A==='sum')sumar(+b.dataset.c);
 else if(A==='res'){const c=+b.dataset.c;if(M.bd[c]){M.bd[c]--;if(!M.bd[c])delete M.bd[c]}pintar()}
 else if(A==='borrar'){M.bd={};pintar()}
 else if(A==='tirar')tirarLibre();
 else if(A==='d20')d20();
 else if(A==='priv'){M.priv=b.dataset.p==='1';pintar()}
 else if(A==='cin')cinUsar(+b.dataset.p);
 else if(A==='luz')luzPrender(+b.dataset.p,b.dataset.on==='1');
 else if(A==='luzg')luzGastar(+b.dataset.p);
 else if(A==='fg')fgIr();
 else if(A==='nub')MPJ.nubes.ir();
 else if(A==='ras')RASGOS.ir(b.dataset.k);
 else if(A==='bi')biLibre();
 else if(A==='psi')psiTirar(null);
 else if(A==='sus')psiSusurro();
 else if(A==='uso')usoCambiar(+b.dataset.i,+b.dataset.s)
 else if(A==='dcn'){const q=dgQ((M.F&&M.F.datos)||{})[0];M.dcn=cl((M.dcn??Math.min(1,q))+(+b.dataset.s),0,q);pintar()}
 else if(A==='dc')descansar(false);
 else if(A==='dl')descansar(true)}

window.MPJ={
 get yo(){return M.yo},set yo(v){M.yo=v||null},
 abierto:()=>!!M.el,
 tab:()=>M.el?M.tab:null,
 abrir(tab,el){if(tab)M.tab=tab;else try{M.tab=localStorage.getItem('mpjTab')||'dados'}catch(x){}
  if(M.el&&M.el!==el)MPJ.cerrar(true);
  if(!el){M.ov=document.createElement('div');M.ov.id='mpOv';M.ov.innerHTML='<div id="mpBox"></div>';
   M.ov.addEventListener('click',e=>{if(e.target===M.ov)MPJ.cerrar()});
   (document.fullscreenElement||document.body).appendChild(M.ov);el=M.ov.firstChild}
  M.el=el;if(!el._mpj){el._mpj=1;el.addEventListener('click',clic)}
  pintar();cargar()},
 cerrar(sinAviso){if(M.ov){M.ov.remove();M.ov=null}else if(M.el){M.el.innerHTML=''}M.el=null;if(!sinAviso&&typeof MPJ.alCerrar==='function')MPJ.alCerrar()},
 refrescar(){if(M.el)pintar()},
 grande:null,nubes:null,
 gastarUso(re){const i=filaDe(re||RXNUB);if(i>=0)usoCambiar(i,-1)},
 gastarMun,   // la usa ⚔ Atacar del Tablero: gasta 1 munición del cinturón y devuelve el aviso
 alCerrar:null};
['valdoria-psi','valdoria-golpe','valdoria-ras','valdoria-insp','valdoria-insp0'].forEach(e=>document.addEventListener(e,()=>{if(M.el)cargar()}));
document.addEventListener('fullscreenchange',()=>{if(M.ov){(document.fullscreenElement||document.body).appendChild(M.ov)}});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='mpEtq')M.etq=e.target.value});
// la lista de "Tiradas de la mesa" se actualiza sola (dados.js)
if(typeof DMESA!=='undefined')DMESA.oyentes.push(()=>{if(M.el&&M.tab==='dados')pintar()});
})();
