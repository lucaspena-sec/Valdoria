// 🔁 Salvaciones que se repiten al final del turno (setup_salvas.sql). Lo cargan tablero.html y combate.html DESPUÉS de comun.js y rt.js.
// El servidor abre una por cada estado con salvación cuando su dueño termina el turno; si salva, el estado se va solo.
// Un solo global: SALVA {ok, N, iniciar(), cargar(), rep(id de conjuro), ctl(combatiente, estado), aura(combatiente, tu) = recordatorio de auras (lo pone tablero.js)} · evento 'valdoria-salva' cuando cambió algo.
var SALVA=(()=>{
const N={fue:'Fuerza',des:'Destreza',con:'Constitución',int:'Inteligencia',sab:'Sabiduría',car:'Carisma'},Q=new URLSearchParams(location.search);
let D=null,PLEG=false,YA=false,MD={},V=new Set(),SIG='',MX=0,ERR='',INI=false,n=0;
try{V=new Set(JSON.parse(localStorage.getItem('valdoriaSvV')||'[]'))}catch(e){}
const A={ok:null,v2:false,seg:id=>D&&D.seg&&D.seg[id]||null,N,iniciar,cargar,rep:id=>!!(D&&Array.isArray(D.ev)&&D.ev.includes(id)),ctl,aura:null};
const aur=(z,tu)=>A.aura?A.aura(z.c,tu):'';
const sg=x=>(x<0?'−':'+')+Math.abs(x|0),est=k=>typeof ESTK!='undefined'&&ESTK[k]?ESTK[k].ic+' '+esc(ESTK[k].n):esc(k),falta=e=>e&&(e.code==='PGRST202'||/could not find the function/i.test(e.message||''));
const por=z=>z.x?' <small>('+esc(z.x)+')</small>':'',dis=()=>YA?' disabled':'';
const tir=z=>{const s=z.sv||{};if(s.auto)return 'falla sola por su estado';if(s.man)return D.dir?'a mano':'lo marcó el DM';const v=Array.isArray(s.v)?s.v:[];
 return '🎲 '+v.map((x,i)=>i===(s.e|0)?'<b>'+x+'</b>':'<s>'+x+'</s>').join(' / ')+(s.m?' '+sg(s.m):'')+(s.b?' '+esc(s.b):'')+' = <b>'+s.t+'</b>'+(D.dir&&z.cd!=null?' contra CD '+z.cd:'')};
const lista=()=>D&&D.act?(D.l||[]).filter(z=>z.ok==null||!V.has(z.id)):[];
function filaDM(z){const q=' data-id="'+z.id+'"'+dis();
 if(z.ok!=null)return '<div class="svf">'+(z.ok?'✅':'❌')+' <span><b>'+esc(z.n)+'</b> '+(z.ok?'salvó: ya no está ':z.sv&&z.sv.e2?'falló otra vez: queda ':'falló: sigue ')+est(!z.ok&&z.sv&&z.sv.e2||z.k)+' <small>'+tir(z)+'</small></span></div>';
 return '<div class="svf"><span><b>'+esc(z.n)+'</b> · '+est(z.k)+por(z)+(z.e2?' <small>→ si falla, '+est(z.e2)+'</small>':'')+'<br><small>'+N[z.sc]+' CD '+z.cd+(z.pj?' · ⏳ la tira el jugador':'')+'</small></span><button type="button" data-sv="tirar"'+q+' title="'+(z.pj?'Tirarla por el jugador':'Tirar su salvación')+'">🎲 '+sg(z.m)+(z.md==='v'?' ⬆':z.md==='d'?' ⬇':'')+
  '</button><button type="button" data-sv="ok"'+q+' title="Salvó">✔</button><button type="button" data-sv="mal"'+q+' title="Falló">✖</button><button type="button" data-sv="sacar"'+q+' title="Dejarla pasar: el estado sigue">🗑</button>'+aur(z)+'</div>'}
function cartaJ(z){if(z.ok!=null)return '<div class="svj"><div class="svg">'+(z.ok?'✅ <b>¡Te lo sacaste de encima!</b>':'❌ <b>Fallaste'+(z.sv&&z.sv.e2?' otra vez':'')+'</b>')+'</div><div>'+(z.ok?'Ya no estás ':z.sv&&z.sv.e2?'Ahora quedás ':'Seguís ')+est(!z.ok&&z.sv&&z.sv.e2||z.k)+por(z)+'. <small>'+tir(z)+'</small></div>'+(z.ok||z.sv&&z.sv.e2?'':'<small>Volvés a tirar al final de tu próximo turno.</small>')+'</div>';
 const md=MD[z.id]||z.md||'n';
 return '<div class="svj"><div>Terminó tu turno y seguís <b>'+est(z.k)+'</b>'+por(z)+'.</div><div class="svg">🛡 Salvación de <b>'+N[z.sc]+'</b>'+(z.cd!=null?' · CD <b>'+z.cd+'</b>':'')+'</div>'+aur(z,true)+'<div class="svm">'+
  [['n','Normal'],['v','⬆ Ventaja'],['d','⬇ Desventaja']].map(([k,t])=>'<button type="button" data-svm="'+k+'" data-id="'+z.id+'" class="'+(md===k?'on':'')+'">'+t+'</button>').join('')+suBtn()+'</div><button type="button" class="svt" data-sv="tirar" data-id="'+z.id+'"'+dis()+'>🎲 Tirar salvación '+sg(z.m)+'</button></div>'}
function caja(){let o=document.getElementById('svOv');const p=document.fullscreenElement||document.body;
 if(!o){const s=document.createElement('style');s.textContent='#svOv{position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:77;width:min(460px,calc(100% - 16px));max-height:60vh;overflow:auto;background:#f3fbff;color:#222;border:3px solid #1d6f8f;border-radius:10px;box-shadow:0 4px 18px #0008;padding:6px 10px;font:14px Tahoma,Verdana,sans-serif;box-sizing:border-box;cursor:auto;touch-action:pan-y;text-align:left}#svOv[hidden]{display:none}#svOv button{margin:0;padding:3px 9px;min-height:34px}#svOv button:disabled{opacity:.5}.svh{display:flex;align-items:center;gap:6px}.svh b{flex:1}.svf{display:flex;flex-wrap:wrap;align-items:center;gap:4px;border-top:1px dotted #8bb;padding:5px 0}.svf span{flex:1 1 130px;min-width:0;overflow-wrap:anywhere}.svj{border-top:1px dotted #8bb;padding:6px 0;overflow-wrap:anywhere}.svg{font-size:16px;margin:4px 0}.svm{display:flex;flex-wrap:wrap;gap:4px;margin:5px 0}#svOv .on{background:#ffd54a;border-color:#8a6a2a;color:#222;font-weight:bold}#svOv .svt{background:#1d6f8f;color:#fff;width:100%;min-height:44px;font-size:16px}.sve{color:#b00020}.svc{display:block;margin:3px 0}.svc select,.svc input{width:auto;max-width:100%;margin:1px 0;display:inline-block}.svc input{width:58px}';document.head.appendChild(s);
  o=document.createElement('div');o.id='svOv';o.hidden=true;['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>o.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));o.addEventListener('click',clic)}
 if(o.parentNode!==p)p.appendChild(o);return o}
// debajo de la tira del turno y, si ya hay otro cartel arriba (conjuros, agarres, ataques, trampas), debajo de ese
function ubicar(){const o=document.getElementById('svOv');if(!o||o.hidden)return;let t=64;
 ['turnoT','csOv','mnOv','atOv','trpOv'].forEach(i=>{const x=document.getElementById(i);if(x&&!x.hidden&&x.getClientRects().length)t=Math.max(t,x.getBoundingClientRect().bottom+6)});
 t=Math.min(t,Math.max(64,innerHeight-190));const v=Math.round(t)+'px';if(o.style.top!==v){o.style.top=v;o.style.maxHeight='min(60vh,calc(100vh - '+(Math.round(t)+12)+'px))'}}
function pintar(){const L=lista(),P=L.filter(z=>z.ok==null),o0=document.getElementById('svOv'),mx=Math.max(0,...P.map(z=>z.id));
 if(mx>MX){MX=mx;PLEG=false;try{navigator.vibrate&&navigator.vibrate(D.dir?80:[200,80,200])}catch(e){}}
 if(!L.length&&!ERR){if(o0)o0.hidden=true;SIG='';return}
 const cr=P.filter(z=>!z.pj);
 const h='<div class="svh"><b>🔁 '+(P.length?'Salvación de fin de turno':'Resultado')+(PLEG&&P.length?' ('+P.length+')':'')+'</b>'+(P.length?'<button type="button" data-sv="plegar" title="'+(PLEG?'Abrir':'Achicar')+'">'+(PLEG?'▢':'➖')+'</button>':'<button type="button" data-sv="visto">OK</button>')+'</div>'+(ERR?'<div class="sve">⚠ '+esc(ERR)+'</div>':'')+
  (PLEG&&P.length?'':(D.dir&&cr.length>1?'<button type="button" class="svt" data-sv="todas"'+dis()+'>🎲 Tirar todas ('+cr.length+')</button>':'')+L.map(D.dir?filaDM:cartaJ).join(''));
 const o=caja();if(h!==SIG||o.hidden){SIG=h;o.innerHTML=h;o.hidden=false}ubicar()}
async function cargar(){if(A.ok===false)return;let r;try{r=await sb.rpc('salvas_ver')}catch(e){return false}
 if(r.error){if(falta(r.error)){A.ok=false;return}return false}A.ok=true;D=r.data;A.v2=!!(D&&D.v2);pintar();document.dispatchEvent(new Event('valdoria-salvas'))}   // el cartel 🛡 del Tablero muestra el segundo fallo con estos datos: que se redibuje si llegaron después
function avisar(){try{['combate','tablero','dados'].forEach(c=>rtPing(c))}catch(e){}document.dispatchEvent(new Event('valdoria-salva'))}
async function clic(ev){const b=ev.target.closest('button');if(!b||b.disabled||!D)return;const id=+b.dataset.id,k=b.dataset.sv;
 if(b.dataset.svm){MD[id]=b.dataset.svm;pintar();return}
 if(k==='plegar'){PLEG=!PLEG;pintar();return}
 if(k==='visto'){ERR='';lista().forEach(z=>V.add(z.id));V=new Set([...V].slice(-80));try{localStorage.setItem('valdoriaSvV',JSON.stringify([...V]))}catch(e){}pintar();return}
 if(YA||!k)return;
 const[f,p]=k==='todas'?['salvas_todas',{}]:k==='sacar'?['salva_sacar',{p_id:id}]:['salva_tirar',k==='tirar'?(MD[id]?{p_id:id,p_modo:MD[id]}:{p_id:id}):{p_id:id,p_ok:k==='ok'}];
 YA=true;ERR='';pintar();let r;try{r=await sb.rpc(f,p)}catch(e){r={error:e}}YA=false;if(r.error)ERR=r.error.message||String(r.error);else delete MD[id];
 await cargar();pintar();avisar()}
// 🔁 fila para poner o cambiar la salvación de un estado (quien dirige; dentro de ⏳ Duración). c = fila de combatientes
function ctl(c,k){if(!c||k==='conc'||c.salv===undefined)return '';const s=(c.salv||[]).find(x=>x.k===k)||{};
 return '<span class="svc">🔁 <small>Al final de cada turno salva</small> <select data-svk="'+esc(k)+'" data-svc="'+c.id+'" aria-label="Salvación que repite"><option value="">no repite</option>'+Object.keys(N).map(x=>'<option value="'+x+'"'+(s.sc===x?' selected':'')+'>'+N[x]+'</option>').join('')+'</select>'+
  (s.sc?' CD <input type="number" min="1" max="40" data-svd="'+esc(k)+'" data-svc="'+c.id+'" value="'+(+s.cd||13)+'" aria-label="CD">':'')+(s.cj?'<br><small>🧠 Se va solo si quien lanzó «'+esc(s.x||'')+'» pierde la concentración.</small>':'')+'</span>'}
document.addEventListener('change',async e=>{const t=e.target,d=t&&t.dataset;if(!d||!d.svc)return;const k=d.svk||d.svd,id=+d.svc;t.blur();
 const r=await sb.from('combatientes').select('salv').eq('id',id).maybeSingle();let er=r.error;
 if(!er&&r.data){const L=(r.data.salv||[]).map(x=>({...x})),s=L.find(x=>x.k===k)||{k};if(!L.includes(s))L.push(s);
  if(d.svd)s.cd=Math.max(1,Math.min(40,parseInt(t.value)||13));else if(t.value){s.sc=t.value;s.cd=+s.cd||13}else{delete s.sc;delete s.cd}
  er=(await sb.from('combatientes').update({salv:L}).eq('id',id)).error}
 if(er){ERR=er.message;pintar()}avisar();cargar()});
function iniciar(){if(INI||Q.get('tv')==='1')return;INI=true;const oye=puOye('sv',cargar,{max:()=>lista().some(z=>z.ok==null)?12000:150000});cargar();if(typeof rtIniciar=='function')['combate','conjuro'].forEach(c=>rtIniciar(c,oye));
 document.addEventListener('valdoria-turno',()=>setTimeout(cargar,300));document.addEventListener('fullscreenchange',()=>pintar());document.addEventListener('visibilitychange',()=>{if(!document.hidden)oye()});
 setInterval(()=>{ubicar();if(document.hidden||A.ok===false||puVivo())return;if(++n%(lista().some(z=>z.ok==null)?4:D&&D.act?6:25)===0)cargar()},1000)}
return A})();
