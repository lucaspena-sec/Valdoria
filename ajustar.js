/* ✏ Ajustar una criatura solo en este combate (setup_ajustar.sql). Lo cargan tablero.html y combate.html, después de comun.js. Un solo global: AJU.
   El ajuste vive en combatientes.aj = {ov:{ca, car:{}, res, vul, inmD}, a ataque, d daño, cd, vel, k élite|jefe|débil, mx0 los PG que tenía, mas lo que se le trajo de otras (partes.js, setup_partes.sql)}. La criatura del Bestiario no se toca.
   AJU.con(datos, aj) = la ficha con el ajuste encima: es la MISMA cuenta que aj_con del SQL (si cambia una, cambiar la otra). */
const AJU=(()=>{
 const K={elite:['💪','Élite',{pg:1.5,ca:1,a:1,d:2,cd:1}],jefe:['👑','Jefe',{pg:2,ca:2,a:2,d:4,cd:2}],debil:['🐣','Débil',{pg:.5,ca:-2,a:-2,d:-2,cd:-1}]},
  CAR=['fue','des','con','int','sab','car'],TX=[['res','Resistencias'],['inmD','Inmunidades a daño'],['vul','Vulnerabilidades']],
  s=n=>(n<0?'−':'+')+Math.abs(n),ent=v=>{const n=parseInt(String(v??'').replace('−','-'));return isNaN(n)?null:n},lim=(n,a,b)=>Math.max(a,Math.min(b,n)),W=new WeakMap();
 // 🧩 mas = {rasgos|acciones|adicionales|reacciones|legendarias:[{n, t, r nombre de la que reemplaza}], conjuros, cj:{ab,cd,atq,esp}, leg}
 const GR=['rasgos','acciones','adicionales','reacciones','legendarias'],key=x=>String(x??'').trim().toLowerCase(),lis=x=>Array.isArray(x)?x:[];
 function suma2(d,m){const r={...d};if(lis(m.legendarias).length&&m.leg&&!(d.leg||{}).n&&!lis(d.legendarias).length)r.leg={...(d.leg||{}),n:m.leg};
  GR.forEach(k=>{if(!Array.isArray(m[k]))return;const a=lis(d[k]),q=({r,...y})=>y;r[k]=a.map(x=>{const y=m[k].find(y=>y.r!=null&&key(y.r)===key(x&&x.n));return y?q(y):x}).concat(m[k].filter(y=>y.r==null||!a.some(x=>key(x&&x.n)===key(y.r))).map(q))});
  if(Array.isArray(m.conjuros)){const a=lis(d.conjuros);r.conjuros=a.concat(m.conjuros.filter(y=>!a.some(x=>key(x&&x.n)===key(y.n))))}
  if(m.cj){const{esp,...h}=m.cj;let c={...(d.cj||{})};if(!c.ab&&h.ab)c={...c,cd:null,atq:null,...h};const e={...(c.esp||{})};Object.keys(esp||{}).forEach(k=>e[k]=Math.max(+e[k]||0,+esp[k]||0));r.cj={...c,esp:e}}
  return r}
 const masN=m=>m?GR.flatMap(k=>lis(m[k]).map(x=>x.n)).concat(lis(m.conjuros).length?[m.conjuros.length+' conjuro'+(m.conjuros.length===1?'':'s')]:[]):[];
 function con(d,aj){if(!d||!aj)return d;const d0=d;const f=JSON.stringify(aj),y=W.get(d);if(y&&y.f===f)return y.r;
  if(aj.mas)d=suma2(d,aj.mas);const o=aj.ov||{},{car,...ov}=o,b=d.aj||{},r={...d,...ov,...(car?{car:{...(d.car||{}),...car}}:{}),aj:{...aj,a:(b.a|0)+(aj.a|0),d:(b.d|0)+(aj.d|0),cd:(b.cd|0)+(aj.cd|0)}};   // una especial ya trae lo suyo en datos.aj
  if((aj.cd||aj.a)&&((d.cj||{}).ab||(d.conjuros||[]).length)){const st=cjStats(r);r.cj={...(d.cj||{}),cd:st.cd+(aj.cd|0),atq:st.atq+(aj.a|0)}}
  W.set(d0,{f,r});return r}
 // daño: suma un número fijo a "1d8+2", "7" o "1d6 + 2d4"
 const suma=(x,n)=>{if(!n||x==null||x==='')return x;x=String(x);if(/^\s*\d+\s*$/.test(x))return String(Math.max(0,+x+n));
  const m=/^\s*(\d*d\d+)\s*(?:([+-])\s*(\d+))?\s*$/i.exec(x.replace(/[−–]/g,'-')),t=m?(m[3]?(m[2]==='-'?-m[3]:+m[3]):0)+n:n;return(m?m[1]:x)+(t?(t>0?'+':'-')+Math.abs(t):'')};
 const arma=(w,aj)=>!aj||!(aj.a||aj.d)?w:{...w,...('atk'in w?{atk:w.atk+(aj.a|0),dmg:suma(w.dmg,aj.d|0)}:{a:(+w.a||0)+(aj.a|0),d:suma(w.d,aj.d|0)})};
 // en una línea, qué tiene de distinto (d = los datos originales)
 function txt(aj,d,mx){if(!aj)return'';d=d||{};const o=aj.ov||{},L=[];if(aj.mx0!=null)L.push('PG máx. '+(mx!=null?mx+' (eran '+aj.mx0+')':'cambiados'));if(o.ca!=null)L.push('CA '+o.ca+(d.ca?' (era '+d.ca+')':''));
  if(aj.a)L.push(s(aj.a)+' al ataque');if(aj.d)L.push(s(aj.d)+' al daño');if(aj.cd)L.push('CD '+s(aj.cd));if(aj.vel!=null)L.push('velocidad '+aj.vel+' pies');
  Object.keys(o.car||{}).forEach(k=>L.push(k.toUpperCase()+' '+o.car[k]));TX.forEach(([k,t])=>{if(o[k]!=null)L.push(t.toLowerCase()+': '+(o[k]||'ninguna'))});
  const M=masN(aj.mas);if(M.length)L.push('🧩 '+M.join(', '));
  return(aj.k&&K[aj.k]?K[aj.k][0]+' '+K[aj.k][1]+': ':'')+L.join(' · ')}
 // lo que una especial suma siempre a lo escrito en su ficha
 const base=d=>{const t=d&&d.aj?txt({a:d.aj.a,d:d.aj.d,cd:d.aj.cd}):'';return t?'⭐ '+t+' (sumado a lo que dicen sus ataques y acciones)':''};
 let O=null,OCU=false;
 const el=()=>{let b=document.getElementById('ajOv');const p=document.fullscreenElement||document.body;
  if(!b){const c=document.createElement('style');c.textContent='#ajOv{position:fixed;inset:0;z-index:95;background:#000a;display:flex;align-items:flex-end;justify-content:center;color:#222;font-size:14px;cursor:auto;touch-action:auto}#ajOv[hidden]{display:none}#ajOv .fcard{max-width:470px}#ajOv .ajc{overflow:auto;padding:8px 10px}#ajOv .ajf{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:6px 8px;margin:6px 0}#ajOv .ajf label{margin:0;font-size:12px;font-weight:bold;min-width:0}#ajOv .ajf small{display:block;font-weight:normal;color:#555}#ajOv input[type=number],#ajOv input[type=text]{width:100%;margin:1px 0;padding:5px;font-size:16px;box-sizing:border-box}#ajOv input[type=checkbox]{width:auto;margin:0 5px 0 0}#ajOv .ajk{display:flex;gap:5px;flex-wrap:wrap}#ajOv .ajk button{flex:1 1 auto;margin:0;min-height:38px}#ajOv .ajk .on{background:#c9a227;color:#221a08}#ajOv .ajl{display:block;margin:7px 0;font-weight:normal}#ajOv .cam{outline:2px solid #c9a227}#ajOv .ajp{display:flex;gap:6px;padding:7px 10px;border-top:1px solid #a99;flex-wrap:wrap}#ajOv .ajp button{margin:0;min-height:40px}#ajG{flex:1}#ajOv details{margin:6px 0;border:1px dotted #888;padding:4px 6px}#ajOv summary{cursor:pointer;font-weight:bold}#ajA{font-size:13px;margin:4px 0}#ajOv .ajcs{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px}#ajOv .ajch{background:#fff3cf;border:1px solid #c9a227;padding:2px 2px 2px 7px;font-size:13px;overflow-wrap:anywhere}#ajOv .ajch button{margin:0;padding:2px 7px;min-height:28px}#ajOv .foto{width:52px;height:52px;object-fit:cover;border:1px solid #7a1f1f}@media(min-width:700px){#ajOv{align-items:center}}';
   document.head.appendChild(c);b=document.createElement('div');b.id='ajOv';b.hidden=true;['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick','keydown'].forEach(v=>b.addEventListener(v,e=>{e.stopPropagation();if(v==='keydown'&&e.key==='Escape')cerrar()},{passive:true}));
   b.addEventListener('click',clic);b.addEventListener('input',e=>{if(e.target.id==='ajT')return;if(['ajca','aja','ajd','ajcd','ajmx'].includes(e.target.id))O.k='';if(e.target.id!=='ajof'&&O&&!O.ofT&&!O.of&&O.d){const c=document.getElementById('ajof');if(c)c.checked=cambio(leer())}else if(O)O.ofT=true;marcar()})}
  if(b.parentNode!==p)p.appendChild(b);return b};
 document.addEventListener('fullscreenchange',()=>{if(O)el()});
 const v=i=>{const x=document.getElementById('aj'+i);return x?x.value.trim():''},num=(id,t,val,ph,ex)=>'<label>'+t+'<input type="number" inputmode="numeric" id="aj'+id+'" value="'+(val??'')+'" placeholder="'+esc(ph??'')+'">'+(ex?'<small>'+ex+'</small>':'')+'</label>';
 // lee el formulario: solo queda lo que es distinto del original
 function leer(){const d=O.d||{},ov={},car={},aj={},n=ent(v('ca'));if(O.d){if(n!=null&&n!==ent(d.ca))ov.ca=lim(n,1,40);
   CAR.forEach(k=>{const x=ent(v('c'+k));if(x!=null&&x!==(+(d.car||{})[k]||10))car[k]=lim(x,1,30)});if(Object.keys(car).length)ov.car=car;
   TX.forEach(([k])=>{const x=v(k).slice(0,200);if(x!==String(d[k]||'').trim())ov[k]=x});if(Object.keys(ov).length)aj.ov=ov;
   [['a',20],['d',50],['cd',10]].forEach(([k,t])=>{const x=ent(v(k));if(x)aj[k]=lim(x,-t,t)});const w=ent(v('vel'));if(w!=null&&w!==O.vel)aj.vel=lim(w,0,600);if(O.k&&Object.keys(aj).length)aj.k=O.k;if(O.mas)aj.mas=O.mas}
  const mx=ent(v('mx')),hp=ent(v('hp'));return{aj:Object.keys(aj).length?aj:null,mx:mx==null?O.mx:lim(mx,1,9999),hp:hp!=null&&hp!==O.hp?hp:null}}
 const m0=()=>(O.aj&&O.aj.mx0)??O.mx,cambio=r=>!!(r.aj||r.mx!==m0());
 function marcar(){if(!O)return;const r=leer(),d=O.d||{},a=document.getElementById('ajA');document.querySelectorAll('#ajOv [data-k]').forEach(b=>b.classList.toggle('on',O.k===b.dataset.k));
  if(a){const Z=O.arm(r.aj);a.innerHTML=O.arm(null).slice(0,8).map((w,i)=>{const z=Z[i]||w,c=z!==w;return'<div>⚔ '+esc(w.n)+': '+s(+w.a||0)+(c&&z.a!==w.a?' → <b>'+s(z.a)+'</b>':'')+(w.d?' · '+esc(w.d)+(c&&z.d!==w.d?' → <b>'+esc(z.d)+'</b>':''):'')+'</div>'}).join('')}
  [['ca',ent(d.ca)],['mx',m0()],['vel',O.vel]].concat(CAR.map(k=>['c'+k,+(d.car||{})[k]||10])).forEach(([i,x])=>{const e=document.getElementById('aj'+i);if(e)e.classList.toggle('cam',e.value!==''&&ent(e.value)!==x)});
  ['a','d','cd'].forEach(i=>{const e=document.getElementById('aj'+i);if(e)e.classList.toggle('cam',!!ent(e.value))})}
 function pintar(msg){const b=el(),d=O.d,aj=O.aj||{},o=aj.ov||{},st=d&&((d.cj||{}).ab||(d.conjuros||[]).length)?cjStats(d):null;
  b.innerHTML='<div class="fcard" role="dialog" aria-label="Ajustar criatura"><div class="fcab"><b>✏ '+esc(O.n)+'</b><button type="button" data-x title="Cerrar" aria-label="Cerrar">✖</button></div><div class="ajc"><small>Solo para este combate: la del Bestiario no cambia.</small>'+
   (d?'<div class="ajk" style="margin-top:6px">'+Object.keys(K).map(k=>'<button type="button" data-k="'+k+'">'+K[k][0]+' '+K[k][1]+'</button>').join('')+'</div>':'')+
   '<div class="ajf">'+num('mx','❤ PG máximos',O.mx,'','eran '+m0())+(O.pre?'':num('hp','PG ahora',O.hp))+(d?num('ca','🛡 CA',o.ca??ent(d.ca),'','era '+esc(d.ca||'?'))+num('a','⚔ Ataque ±',aj.a,'0','se suma a todos')+num('d','💥 Daño ±',aj.d,'0','se suma a todos')+num('cd','✨ CD ±',aj.cd,'0',st?'conjuros: '+st.cd:'de sus acciones'):'')+'</div>'+
   (d?'<div id="ajA"></div><details'+(o.car||aj.vel!=null||TX.some(([k])=>o[k]!=null)?' open':'')+'><summary>Más: velocidad, características y resistencias</summary><div class="ajf">'+(O.vel!=null?num('vel','👣 Velocidad (pies)',aj.vel??O.vel):'')+CAR.map(k=>num('c'+k,k.toUpperCase(),(o.car||{})[k]??(+(d.car||{})[k]||10))).join('')+'</div>'+
     TX.map(([k,t])=>'<label class="ajl">'+t+'<input type="text" id="aj'+k+'" maxlength="200" value="'+esc(o[k]??d[k]??'')+'" placeholder="fuego, frío…"></label>').join('')+'<small>Las características cambian salvaciones y pruebas. Los ataques escritos en su ficha se cambian con Ataque ± y Daño ±.</small></details>':'<small>No tiene ficha en el Bestiario: solo se le puede cambiar la vida.</small>')+
   (d?'<div id="ajP">'+masH()+'</div>':'')+
   (O.foto?'<div style="display:flex;gap:8px;align-items:center;margin:7px 0">'+(O.img?'<img class="foto" src="'+esc(O.img)+'" alt="">':'')+'<button type="button" data-foto style="margin:0">📷 Cambiar foto</button></div>':'')+
   (d?'<label class="ajl"><input type="checkbox" id="ajof"'+(O.of?' checked':'')+'>🎭 Que los jugadores no vean su ficha 📖</label>':'')+
   (O.cop>1?'<label class="ajl"><input type="checkbox" id="ajT">Aplicar a las '+O.cop+' copias de esta criatura</label>':'')+
   (O.esp&&d?'<div id="ajE" style="margin:7px 0"><button type="button" data-esp style="margin:0">⭐ Guardar como especial</button></div>':'')+
   '<p id="ajM" class="err" style="margin:4px 0">'+esc(msg||'')+'</p></div><div class="ajp"><button type="button" id="ajG" data-g>✔ Aplicar</button><button type="button" data-rs>↺ Volver al original</button></div></div>';
  b.hidden=false;marcar()}
 // 🧩 habilidades de otras criaturas, solo en este combate
 let PT=null;const ptOk=async()=>{if(PT===null){const r=await sb.rpc('ajuste_partes');if(!r.error)PT=true;else if(/PGRST202|could not find|does not exist/i.test((r.error.code||'')+' '+(r.error.message||'')))PT=false}return PT};
 function masH(){const m=O.mas||{},c=(g,i,t)=>'<span class="ajch">'+esc(t)+' <button type="button" data-mq="'+g+'" data-mi="'+i+'" title="Sacar" aria-label="Sacar '+esc(t)+'">✖</button></span>',L=GR.flatMap(g=>lis(m[g]).map((x,i)=>c(g,i,x.n)));if(lis(m.conjuros).length)L.push(c('conjuros',0,'✨ '+m.conjuros.length+' conjuro'+(m.conjuros.length===1?'':'s')));
  return'<div style="margin:7px 0">'+(L.length?'<div class="ajcs">'+L.join('')+'</div>':'')+(PT===false?'<small>🧩 Para traerle habilidades de otras criaturas falta correr el SQL nuevo en Supabase.</small>':'<button type="button" data-tr style="margin:0">🧩 Traer de otra criatura</button>')+'</div>'}
 const masV=m=>{const b=document.getElementById('ajP');Object.keys(m).forEach(k=>{if(Array.isArray(m[k])&&!m[k].length)delete m[k]});if(!lis(m.legendarias).length)delete m.leg;O.mas=Object.keys(m).length?m:null;if(b)b.innerHTML=masH();const c=document.getElementById('ajof');if(c&&!O.ofT&&!O.of)c.checked=cambio(leer());marcar()};
 let CRT=null;
 async function traerDe(){const A=O,M=x=>{const m=document.getElementById('ajM');if(m)m.textContent=x};M('Buscando las criaturas…');let L=null;try{if(!await ptOk()){if(O===A){document.getElementById('ajP').innerHTML=masH();M(PT===false?'':'No hubo conexión: probá de nuevo.')}return}
   if(!CRT||Date.now()-CRT.t>300000){const r=await traer('id,nombre,tipo,datos');if(!r.error)CRT={t:Date.now(),l:r.data||[]}}L=CRT&&CRT.l}catch(e){}if(O!==A)return;if(!L){M('No pude traer las criaturas: probá de nuevo.');return}M('');
  PARTES.abrir({n:A.n.replace(/\s+\d+$/,''),id:A.cid,lista:L,bot:'a '+A.n,d:()=>con(A.d,leer().aj)||A.d,poner:X=>{if(O!==A)return;const m=JSON.parse(JSON.stringify(A.mas||{})),pon=(g,e)=>(m[g]=lis(m[g])).push(e);
   X.forEach(x=>{if(x.g!=='conjuros'){if(x.rep==null)pon(x.g,{n:x.n,t:x.t});else{const v=(lis((con(A.d,{mas:A.mas})||{})[x.g])[x.rep]||{}).n,y=lis(m[x.g]).find(y=>key(y.n)===key(v));if(y){y.n=x.n;y.t=x.t}else pon(x.g,{n:x.n,t:x.t,r:v})}
      if(x.g==='legendarias'&&!lis(A.d.legendarias).length&&!m.leg)m.leg=(x.leg||{}).n||3;return}
     const ya=con(A.d,{mas:m});if(!x.conjuros.length)return;x.conjuros.forEach(e=>{if(!lis(ya.conjuros).concat(lis(m.conjuros)).some(z=>key(z.n)===key(e.n)))pon('conjuros',e)});const c={...(m.cj||{}),esp:{...((m.cj||{}).esp||{})}};if(x.cj&&x.cj.ab&&!c.ab)Object.assign(c,x.cj);
     x.conjuros.filter(e=>e.fr==='e').forEach(e=>{const n=Math.max(1,+e.nv||1);c.esp[n]=Math.max(+c.esp[n]||0,+x.esp[n]||1)});m.cj=c;if(x.lz&&!GR.some(g=>lis(ya[g]).some(z=>z&&cjLz(z.n))))pon(x.lz.g,{n:x.lz.n,t:x.lz.t})});
   masV(m)}})}
 function masSaca(g,i){const m=JSON.parse(JSON.stringify(O.mas||{}));if(g==='conjuros'){delete m.conjuros;delete m.cj;GR.forEach(k=>{if(m[k])m[k]=m[k].filter(x=>!cjLz(x.n))})}else m[g].splice(i,1);masV(m)}
 function abrir(o){O={...o,mas:(o.aj||{}).mas||null,k:(o.aj||{}).k||'',ofT:!!o.aj};OCU=false;pintar()}
 function cerrar(){O=null;const b=document.getElementById('ajOv');if(b){b.hidden=true;b.innerHTML=''}}
 function poner(k){const p=K[k][2],d=O.d,P=(i,x)=>{const e=document.getElementById('aj'+i);if(e)e.value=x};if(O.k===k){O.k='';P('mx',m0());P('ca',ent(d.ca)??'');['a','d','cd'].forEach(i=>P(i,''))}
  else{O.k=k;P('mx',Math.max(1,Math.round(m0()*p.pg)));if(ent(d.ca)!=null)P('ca',Math.max(1,ent(d.ca)+p.ca));P('a',p.a);P('d',p.d);P('cd',p.cd)}
  const c=document.getElementById('ajof');if(c&&!O.ofT&&!O.of)c.checked=cambio(leer());marcar()}
 async function clic(e){if(!O)return;const t=e.target;if(t.id==='ajOv'||t.closest('[data-x]')){cerrar();return}const k=t.closest('[data-k]');if(k){poner(k.dataset.k);return}
  const A=O;if(t.closest('[data-foto]')){O.foto();return}if(t.closest('[data-tr]')){traerDe();return}{const q=t.closest('[data-mq]');if(q){masSaca(q.dataset.mq,+q.dataset.mi);return}}
  if(t.closest('[data-esp]')){const b=document.getElementById('ajE');b.innerHTML='<label class="ajl" style="margin:0">Nombre de la especial<input type="text" id="ajen" maxlength="80" value="'+esc(O.n.replace(/\s+\d+$/,''))+'"></label><button type="button" data-esg style="margin:3px 0">⭐ Guardar</button><small style="display:block">Queda con estos números y esta foto en Criaturas › ⭐ Especiales, privada. La del combate sigue igual.</small>';const i=document.getElementById('ajen');i.focus();i.select();return}
  if(t.closest('[data-esg]')){if(OCU)return;const M=x=>{const m=document.getElementById('ajM');if(m)m.textContent=x},r=leer(),n=v('en');if(!n){M('Ponele un nombre.');return}OCU=true;M('Guardando…');let q;try{q=await especial({cid:A.cid,nombre:n,aj:r.aj,mx:r.mx,imagen:A.img||''})}catch(x){q={err:(x&&x.message)||String(x)}}OCU=false;if(O!==A)return;if(q.err){M(q.err);return}
   M('');document.getElementById('ajE').innerHTML='<b>⭐ Guardada: '+esc(n)+'.</b> <small>'+(q.av?esc(q.av)+' ':'')+'<a href="dm-criaturas.html?ed='+q.id+'" target="_blank" rel="noopener">Abrirla</a></small>';if(A.esp)A.esp(q.id);return}
  const g=t.closest('[data-g]'),rs=t.closest('[data-rs]');if(!g&&!rs||OCU)return;const M=x=>{const m=document.getElementById('ajM');if(m)m.textContent=x},r=leer(),c=document.getElementById('ajof'),tod=!!(document.getElementById('ajT')||{}).checked;
  const p=rs?{rs:true,...(A.aj&&A.of&&!A.ofFijo?{of:false}:{})}:{aj:r.aj,mx:r.mx,...(r.hp!=null?{hp:r.hp}:{}),...(c?{of:c.checked}:{})};
  OCU=true;M('Guardando…');let err;try{err=await A.guardar(p,tod)}catch(x){err=(x&&x.message)||String(x)}OCU=false;if(O!==A)return;if(err){M(err);return}cerrar()}
 /* ⭐ guarda una especial (setup_especiales.sql). Las fotos skin-… las barre Combate al terminar: se copian con otro nombre */
 async function especial(p){let av='';if(/\/items\/skin-/.test(p.imagen||'')){try{const f=await fetch(p.imagen);if(!f.ok)throw 0;const b=sb.storage.from('items'),nom='cr-'+(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2))+'.jpg',u=await b.upload(nom,await f.blob(),{contentType:'image/jpeg'});if(u.error)throw 0;p={...p,imagen:b.getPublicUrl(nom).data.publicUrl}}catch(e){p={...p,imagen:''};av='No pude copiar la foto: quedó la original.'}}
  const r=await sb.rpc('criatura_especial',{p});return r.error?{err:/PGRST202|could not find|does not exist/i.test((r.error.code||'')+' '+(r.error.message||''))?'Falta correr el SQL de las criaturas especiales en Supabase.':r.error.message}:{id:r.data,av}}
 // las especiales en su grupo, arriba (listas desplegables)
 const grupos=(L,op)=>{const e=L.filter(c=>c.especial),n=L.filter(c=>!c.especial);return e.length?'<optgroup label="⭐ Especiales">'+e.map(op).join('')+'</optgroup>'+(n.length?'<optgroup label="Bestiario">'+n.map(op).join('')+'</optgroup>':''):n.map(op).join('')};
 // trae criaturas con la marca; sin el SQL, como antes
 const traer=async(cols,f=q=>q)=>{const r=await f(sb.from('criaturas').select(cols+',especial'));return r.error?await f(sb.from('criaturas').select(cols)):r};
 // la foto se cambia aparte y al momento: acá solo se muestra la nueva (y su ficha quedó oculta a los jugadores)
 function img(id,url){if(!O||O.id!=id)return;O.img=url;O.of=O.ofFijo=true;const c=document.getElementById('ajof'),i=document.querySelector('#ajOv .foto'),b=document.querySelector('#ajOv [data-foto]');if(c)c.checked=true;if(i)i.src=url;else if(b)b.insertAdjacentHTML('beforebegin','<img class="foto" src="'+esc(url)+'" alt="">')}
 // guarda en la base; null = salió bien
 async function mandar(ids,p){const r=await sb.rpc('criatura_ajustar',{p_ids:ids,p});if(!r.error){try{rtPing('combate');rtPing('tablero')}catch(e){}return null}
  return/PGRST202|could not find|does not exist/i.test((r.error.code||'')+' '+(r.error.message||''))?'Para ajustar criaturas falta correr el SQL nuevo en Supabase (CORRER_…_ajustar.sql).':r.error.message}
 return{base,grupos,traer,con,arma,txt,abrir,cerrar,mandar,img}})();
