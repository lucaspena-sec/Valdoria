// Funciones compartidas por varias páginas (no tocar los nombres)
// Las distancias se guardan en pies ("30 ft") y se muestran en la unidad elegida arriba (pies o metros).
function convUni(t,dest){return String(t??'').replace(/(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+(?:[.,]\d+)?)?)[\s-]*(metros?|m|ft|feet|foot|pies)(\.?)(?![A-Za-zÀ-ÿ])/gi,(a,nums,u,pt,off,s)=>{
 const origen=/^m/i.test(u)?'m':'ft';if(origen==dest&&dest=='m')return a;
 const c=nums.split('/').map(x=>{if(origen==dest)return x.trim();const n=parseFloat(x.replace(',','.'));return dest=='ft'?String(Math.round(n/0.3)):String(Math.round(n*3)/10).replace('.',',')});
 const sig=s.slice(off+a.length).trimStart()[0],punto=(/^ft$/i.test(u)&&pt)?((!sig||/[A-ZÁÉÍÓÚÑ]/.test(sig))?'.':''):pt;
 return c.join('/')+' '+(dest=='ft'?'pies':'m')+punto})}
const uni=t=>convUni(t,getU()),aPies=t=>convUni(t,'ft');
const md=s=>Math.floor((s-10)/2),sgn=n=>(n>=0?'+':'')+n;
// bonificador de iniciativa: el que trae la ficha de la criatura (2024) o, si no trae, su Destreza · el de un PJ lo guarda su Ficha
// (datos.inib: Destreza + Alerta + objetos). La Destreza sola (combatientes.dex) queda para los empates.
const crIni=d=>{d=d||{};return d.ini!=null&&d.ini!==''&&isFinite(+d.ini)?+d.ini:md((d.car||{}).des??10)};
const pjIni=d=>{d=d||{};return typeof d.inib=='number'?d.inib:md((d.car||{}).des??10)};
const AB=[['fue','Fuerza'],['des','Destreza'],['con','Constitución'],['int','Inteligencia'],['sab','Sabiduría'],['car','Carisma']];
const HAB=[['Acrobacias','des'],['Arcanos','int'],['Atletismo','fue'],['Engaño','car'],['Historia','int'],['Interpretación','car'],['Intimidación','car'],['Investigación','int'],['Juego de manos','des'],['Medicina','sab'],['Naturaleza','int'],['Percepción','sab'],['Perspicacia','sab'],['Persuasión','car'],['Religión','int'],['Sigilo','des'],['Supervivencia','sab'],['Trato con animales','sab']];
const CATN={armas:'Armas',armaduras:'Armaduras',escudos:'Escudos',consumibles:'Consumibles',accesorios:'Accesorios',pergaminos:'Pergaminos',valiosos:'Objetos valiosos',varios:'Varios'};
const RARN={comun:'Común',infrecuente:'Infrecuente',rara:'Rara',epica:'Épica',legendaria:'Legendaria'};

function resumenItem(d){d=d||{};const p=[];
 if(d.dano)p.push(d.dano+' '+(d.tipoDano||''));
 if(d.armCA)p.push('CA '+d.armCA);
 if((d.props||[]).length)p.push(d.props.join(', '));
 p.push(...bonLista(d.bon));
 return p.join(' · ')}

function tarjetaItem(i){const d=i.datos||{};
 const ln=(t,v)=>v?'<p><b>'+t+':</b> '+esc(uni(v))+'</p>':'';
 const gr=(t,a)=>(a&&a.length)?'<h4>'+t+'</h4>'+a.map(e=>'<p><b><i>'+esc(e.n)+'.</i></b> '+esc(uni(e.t))+'</p>').join(''):'';
 let x='';
 if(d.dano)x+=ln('Daño',d.dano+' '+(d.tipoDano||'')+(d.versatil?' (versátil: '+d.versatil+')':''));
 x+=ln('Competencia',[d.comp,d.tipoArma].filter(Boolean).join(' · '))+ln('Propiedades',(d.props||[]).join(', '))+ln('Alcance',d.alcance)+ln('Maestría',d.maestria);
 x+=ln('Tipo de armadura',d.armTipo)+ln('CA',d.armCA)+ln('Requisito de Fuerza',d.armFue)+(d.armSig?'<p><b>Desventaja en Sigilo</b></p>':'');
 x+=ln('Bonos al equiparlo',bonLista(d.bon).join(' · '));
 {const c=curaDe(d,i.descripcion);if(c)x+=ln('🧪 Al usarla cura',curaTxt(c))}
 {const l=itLuz(i.nombre,d);if(l)x+=ln('💡 Ilumina',itLuzTxt(l))}
 if(d.cat||d.esp)x+=ln('Ocupa',invTam(d)+' lugar'+(invTam(d)>1?'es':'')+' (mochila o cofre)');
 if(invCapDe(d))x+=ln('Mochila','+'+invCapDe(d)+' espacios al llevarla en la Espalda');
 if(invBolsa(d))x+=ln('Bolsa',bolsaTxt(invBolsa(d)));
 x+=ln('Peso',d.peso)+(i.precio!=null&&i.precio!==''?ln('Valor',i.precio+' po'):'');
 return '<div class="sb">'+(i.imagen?'<img class="foto-cr" src="'+esc(i.imagen)+'" alt="">':'')+
  '<p><i>'+esc(CATN[d.cat]||'')+(d.cat?' · ':'')+esc(RARN[i.rareza]||'')+(d.sint?' · requiere sintonización':'')+'</i></p>'+
  (i.descripcion?'<p style="white-space:pre-wrap">'+esc(uni(i.descripcion))+'</p>':'')+x+
  gr('Pasivas',d.pasivas)+gr('Acción',d.accion)+gr('Acción adicional',d.adicional)+gr('Reacción',d.reaccion)+gr('Multiataque',d.multi)+'<div style="clear:both"></div></div>'}

// ---- Combate: sangre sobre las fotos ----
const etapaSangre=p=>p<=0?4:p<=25?3:p<=50?2:p<=75?1:0;
// Manchas de sangre sobre una foto (0 = limpia ... 4 = tachada). Se dibuja dentro de un <svg viewBox="0 0 100 120" preserveAspectRatio="none">
function sangreSvg(s){if(!s)return'';const R='#a30f17',D='#7a0a10';let o='';
 if(s>=1)o+=[[22,30,3.2],[70,22,2.4],[48,68,3.6],[80,88,2.6]].map(a=>'<circle cx="'+a[0]+'" cy="'+a[1]+'" r="'+a[2]+'" fill="'+R+'" opacity=".85"/>').join('');
 if(s>=2)o+=[[12,50],[35,16],[60,45],[86,60],[28,90],[64,100],[90,15]].map(a=>'<path d="M'+a[0]+' '+a[1]+' q-3 7 0 11 q3 -4 0 -11z" fill="'+R+'"/><circle cx="'+a[0]+'" cy="'+(a[1]+13)+'" r="2.6" fill="'+R+'"/>').join('');
 if(s>=3){o+='<rect x="0" y="0" width="100" height="12" fill="'+D+'" opacity=".92"/>';
  o+=[[4,60,7],[16,95,6],[28,42,8],[43,80,6],[56,52,8],[70,105,6],[82,68,8],[94,45,6]].map(a=>'<rect x="'+a[0]+'" y="0" width="'+a[2]+'" height="'+a[1]+'" rx="'+a[2]/2+'" fill="'+D+'" opacity=".92"/><circle cx="'+(a[0]+a[2]/2)+'" cy="'+a[1]+'" r="'+a[2]*.75+'" fill="'+D+'" opacity=".92"/>').join('')}
 if(s>=4)o+='<rect width="100" height="120" fill="#000" opacity=".25"/><path d="M12 14 L88 106 M88 14 L12 106" stroke="#8b0000" stroke-width="10" stroke-linecap="round"/><path d="M12 14 L88 106 M88 14 L12 106" stroke="#d11a24" stroke-width="5" stroke-linecap="round"/>';
 return o}

// ---- Ficha de criatura (la usan dm-criaturas y combate) ----
// o.rev = Set de claves reveladas a los jugadores: si viene, se dibujan los casilleros del bestiario (solo DM)
const pbVD=v=>{const p=String(v||'0').split('/'),n=p.length>1?p[0]/p[1]:+p[0];return n<5?2:n<9?3:n<13?4:n<17?5:n<21?6:n<25?7:n<29?8:9};
// datos.leg = {n: usos por ronda, g: usos en su guarida, t: texto de presentación}
const crLeg=g=>!g||!(g.n||g.t)?'':'<p style="white-space:pre-wrap">'+(g.n?'<b>Usos por ronda:</b> '+(+g.n)+(g.g?' ('+(+g.g)+' en su guarida)':''):'')+(g.t?(g.n?'\n':'')+'<small>'+esc(uni(g.t))+'</small>':'')+'</p>';
function bloque(c,o){o=o||{};const R=o.rev||null,d=c.datos||{},car=d.car||{},pb=pbVD(d.vd),m=k=>md(car[k]??10);
 const ini=d.ini!=null&&d.ini!==''?+d.ini:m('des');
 const cb=k=>R?'<input type="checkbox" class="rv" data-c="'+c.id+'" data-k="'+esc(k)+'"'+(R.has(k)?' checked':'')+' onchange="revTog(this)" title="Que lo vean los jugadores"> ':'';
 const tabla='<table class="tb2"><tr>'+AB.map(([k])=>'<th>'+k.toUpperCase()+'</th>').join('')+'</tr><tr>'+AB.map(([k])=>'<td>'+(car[k]??10)+'<br>'+sgn(m(k))+(R?'<br>'+cb('car.'+k):'')+'</td>').join('')+'</tr><tr>'+AB.map(([k])=>'<td><small>Salv.</small><br>'+sgn(m(k)+((d.salv||{})[k]?pb:0))+(R?'<br>'+cb('salv.'+k):'')+'</td>').join('')+'</tr></table>';
 const hl=HAB.map(([n,a],i)=>[n,a,(d.hab||[])[i]||0,i]).filter(x=>x[2]),ht=x=>x[0]+' '+sgn(m(x[1])+pb*x[2]);
 const habs=!hl.length?'':R?'<p><b>Habilidades</b></p>'+hl.map(x=>'<div>'+cb('hab.'+x[3])+esc(ht(x))+'</div>').join(''):'<p><b>Habilidades</b> '+esc(hl.map(ht).join(', '))+'</p>';
 const ln=(t,v,k)=>v?'<p>'+(k?cb(k):'')+'<b>'+t+'</b> '+esc(uni(v))+'</p>':'';
 const gr=(t,a,g,x)=>(a&&a.length)?'<h4>'+t+'</h4>'+(x||'')+a.map(e=>'<p style="white-space:pre-wrap">'+cb(g+'|'+e.n)+'<b><i>'+(cjLz(e.n)?'✨ ':'')+esc(e.n)+'.</i></b> '+esc(uni(e.t))+'</p>').join(''):'';
 const top=R?'<div class="revtop"><label>'+cb('u')+'<b>Desbloqueada</b> (aparece en el Bestiario con su nombre y foto)</label><br><button onclick="revBulk('+c.id+',\'todo\')">Revelar todo</button> <button onclick="revBulk('+c.id+',\'basico\')">Solo lo básico</button> <button onclick="revBulk('+c.id+',\'nada\')">Ocultar todo</button><br><small>Tildá lo que los jugadores pueden ver. Las notas del DM nunca se muestran.</small></div>':'';
 return '<div class="sb">'+top+(c.imagen?'<img class="foto-cr" src="'+esc(c.imagen)+'" alt="">':'')+
  '<p>'+cb('tipo')+'<i>'+esc(d.tamano||'')+' '+esc(c.tipo)+(d.alin?', '+esc(d.alin):'')+'</i></p>'+(d.desc?'<p style="white-space:pre-wrap">'+cb('desc')+esc(uni(d.desc))+'</p>':'')+
  '<p>'+cb('ca')+'<b>CA</b> '+esc(d.ca)+(d.caNota?' ('+esc(d.caNota)+')':'')+' &nbsp; '+cb('ini')+'<b>Iniciativa</b> '+sgn(ini)+' ('+(10+ini)+')</p><p>'+cb('pg')+'<b>PG</b> '+esc(d.pg)+(d.dados?' ('+esc(d.dados)+')':'')+'</p>'+
  ln('Velocidad',d.vel,'vel')+tabla+habs+ln('Vulnerabilidades',d.vul,'vul')+ln('Resistencias',d.res,'res')+ln('Inmunidades a daño',d.inmD,'inmD')+ln('Inmunidades a estados',d.inmE,'inmE')+ln('Sentidos',d.sentidos,'sentidos')+ln('Idiomas',d.idiomas,'idiomas')+
  '<p>'+cb('vd')+'<b>VD</b> '+esc(d.vd)+' (bonificador de competencia +'+pb+')</p>'+
  gr('Rasgos',d.rasgos,'rasgos')+cjHtml(d.conjuros,(d.conjuros||[]).length?cjStats(d):null,{cb})+crEqHtml(d,{cb,calc:true})+gr('Acciones',d.acciones,'acciones')+gr('Acciones adicionales',d.adicionales,'adicionales')+gr('Reacciones',d.reacciones,'reacciones')+gr('Acciones legendarias',d.legendarias,'legendarias',crLeg(d.leg))+
  (d.notas&&notaMia(c)?'<h4>Notas del DM</h4><p style="white-space:pre-wrap">'+esc(uni(d.notas))+'</p>':'')+'<div style="clear:both"></div></div>'}

// ---- Bestiario revelable: qué ve cada jugador de una criatura ----
// revelado = {u:true (desbloqueada), k:[claves]}. Claves: tipo, desc, ca, ini, pg, vel, vd, vul, res, inmD, inmE, sentidos, idiomas,
// car.fue…, salv.fue…, hab.<n>, y "rasgos|Nombre" (también acciones, adicionales, reacciones, legendarias).
// Cada página que usa los casilleros define revGet(id) (devuelve la criatura) y revRedraw(id) (vuelve a dibujar la ficha).
const REVG=['rasgos','conjuros','equipo','acciones','adicionales','reacciones','legendarias'];
function revSet(c){const r=c.revelado||{},s=new Set(r.k||[]);if(r.u)s.add('u');return s}
function revClaves(c){const d=c.datos||{},k=['tipo','ca','ini','pg'];if(d.desc)k.push('desc');
 ['vel','vd','vul','res','inmD','inmE','sentidos','idiomas'].forEach(x=>{if(d[x])k.push(x)});
 AB.forEach(([a])=>k.push('car.'+a,'salv.'+a));(d.hab||[]).forEach((v,i)=>{if(v)k.push('hab.'+i)});
 REVG.forEach(g=>(d[g]||[]).forEach(e=>k.push(g+'|'+e.n)));if((d.conjuros||[]).length)k.push('conjcd');return k}
async function revGuardar(c){const{error}=await sb.from('criaturas').update({revelado:c.revelado}).eq('id',c.id);
 const m=document.getElementById('msg');if(m)m.textContent=error?error.message:'';return error}
async function revTog(el){const c=revGet(+el.dataset.c);if(!c)return;const k=el.dataset.k,r=c.revelado=c.revelado||{};
 if(k=='u')r.u=el.checked;else{const s=new Set(r.k||[]);if(el.checked)s.add(k);else s.delete(k);r.k=[...s]}
 if(await revGuardar(c))el.checked=!el.checked}
async function revBulk(id,modo){const c=revGet(id);if(!c)return;
 c.revelado=modo=='todo'?{u:true,k:revClaves(c)}:modo=='basico'?{u:true,k:['tipo']}:{u:false,k:[]};
 await revGuardar(c);revRedraw(id)}
// Lo que ve un jugador (viene filtrado desde el servidor): lo que falta se muestra como ???
function bloqueJ(f){const Q='<span class="qq">???</span>',has=k=>Object.prototype.hasOwnProperty.call(f,k),car=f.car||{},salv=f.salv||{},hab=f.hab||{},oc=f.oc||{};
 const val=(k,fn)=>has(k)?(f[k]===null||f[k]===''?'—':esc(uni(fn?fn(f[k]):String(f[k])))):Q;
 const ln=(t,k)=>'<p><b>'+t+'</b> '+val(k)+'</p>';
 const tabla='<table class="tb2"><tr>'+AB.map(([k])=>'<th>'+k.toUpperCase()+'</th>').join('')+'</tr><tr>'+AB.map(([k])=>'<td>'+(k in car?car[k]+'<br>'+sgn(md(car[k])):Q)+'</td>').join('')+'</tr><tr>'+AB.map(([k])=>'<td><small>Salv.</small><br>'+(k in salv?sgn(salv[k]):Q)+'</td>').join('')+'</tr></table>';
 const hl=Object.keys(hab).map(i=>esc(HAB[i][0]+' '+sgn(hab[i]))).concat(f.habOc>0?[Q]:[]);
 const gr=(t,g)=>{const a=f[g]||[];return(a.length||oc[g])?'<h4>'+t+'</h4>'+a.map(e=>'<p style="white-space:pre-wrap"><b><i>'+(cjLz(e.n)?'✨ ':'')+esc(e.n)+'.</i></b> '+esc(uni(e.t||''))+'</p>').join('')+(oc[g]?'<p><b><i>'+Q+'.</i></b> '+Q+'</p>':''):''};
 return '<div class="sb">'+(f.imagen?'<img class="foto-cr" src="'+esc(f.imagen)+'" alt="">':'')+
  '<p><i>'+(has('tipo')?esc((f.tamano||'')+' '+f.tipo+(f.alin?', '+f.alin:'')):Q)+'</i></p>'+(f.desc?'<p style="white-space:pre-wrap">'+esc(uni(f.desc))+'</p>':'')+
  '<p><b>CA</b> '+(has('ca')?esc(f.ca)+(f.caNota?' ('+esc(f.caNota)+')':''):Q)+' &nbsp; <b>Iniciativa</b> '+(has('ini')?sgn(f.ini)+' ('+(10+f.ini)+')':Q)+'</p>'+
  '<p><b>PG</b> '+(has('pg')?esc(f.pg)+(f.dados?' ('+esc(f.dados)+')':''):Q)+'</p>'+ln('Velocidad','vel')+tabla+
  (hl.length?'<p><b>Habilidades</b> '+hl.join(', ')+'</p>':'')+ln('Vulnerabilidades','vul')+ln('Resistencias','res')+ln('Inmunidades a daño','inmD')+ln('Inmunidades a estados','inmE')+ln('Sentidos','sentidos')+ln('Idiomas','idiomas')+
  '<p><b>VD</b> '+(has('vd')?esc(f.vd)+' (bonificador de competencia +'+pbVD(f.vd)+')':Q)+'</p>'+
  gr('Rasgos','rasgos')+cjHtml(f.conjuros,f.cj||null,{oc:oc.conjuros||0,hid:!f.cj&&((f.conjuros||[]).length>0||(oc.conjuros||0)>0)})+crEqHtml({equipo:f.equipo||[]},{oc:oc.equipo||0})+gr('Acciones','acciones')+gr('Acciones adicionales','adicionales')+gr('Reacciones','reacciones')+gr('Acciones legendarias','legendarias')+'<div style="clear:both"></div></div>'}

// ---- Ficha de jugador, con el mismo formato que la de las criaturas (la usa combate) ----
function bloquePJ(f,o){o=o||{};
 const d=f.datos||{},car=d.car||{},salv=d.salv||{},hab=d.hab||[],nv=Math.max(1,Math.min(20,parseInt(d.nivel)||1)),pb=Math.ceil(nv/4)+1,m=k=>md(car[k]??10);
 const tabla='<table class="tb2"><tr>'+AB.map(([k])=>'<th>'+k.toUpperCase()+'</th>').join('')+'</tr><tr>'+AB.map(([k])=>'<td>'+(car[k]??10)+'<br>'+sgn(m(k))+'</td>').join('')+'</tr><tr>'+AB.map(([k])=>'<td><small>Salv.'+(salv[k]?' ●':'')+'</small><br>'+sgn(m(k)+(salv[k]?pb:0))+'</td>').join('')+'</tr></table>';
 const habs=HAB.map(([n,a],i)=>[n,a,hab[i]||0]).filter(x=>x[2]).map(x=>x[0]+' '+sgn(m(x[1])+pb*x[2])+(x[2]==2?' ◆':' ●')).join(', ');
 const perc=10+m('sab')+pb*(hab[11]||0);
 const ln=(t,v)=>v?'<p><b>'+t+'</b> '+esc(uni(String(v)))+'</p>':'';
 const lim=a=>(a||[]).filter(e=>(e.n||'').trim()||(e.t||'').trim());
 // cada rasgo, dote, conjuro y ataque es un desplegable para leerlo desde Combate
 const gr=(t,a)=>{a=lim(a);return a.length?'<h4>'+t+'</h4>'+a.map(e=>(e.t||'').trim()?'<details class="cjd"><summary><i>'+esc(e.n||'(sin nombre)')+'</i></summary><p style="white-space:pre-wrap">'+esc(uni(e.t))+'</p></details>':'<p><b><i>'+esc(e.n)+'</i></b></p>').join(''):''};
 const cab=[(d.clase||'')+(d.sub?' ('+d.sub+')':'')+' nivel '+nv,d.esp,d.tras,d.ali].filter(Boolean).map(esc).join(' · ');
 let cj='';
 const pre=(d.conjuros||[]).filter(x=>(x.n||'').trim()&&(x.prep||(+x.nv||0)==0)).sort((x,y)=>(+x.nv||0)-(+y.nv||0)||String(x.n).localeCompare(String(y.n),'es'));
 if(d.conj||pre.length){const ab=AB.find(x=>x[0]==d.conj);
  cj='<h4>Conjuros preparados</h4>'+(d.conj?'<p>'+esc(ab?ab[1]:'')+' · <b>CD</b> '+(8+pb+m(d.conj))+' · <b>Ataque</b> '+sgn(pb+m(d.conj))+'</p>':'')+
   [...new Set(pre.map(x=>+x.nv||0))].map(n=>'<p><b>'+(n==0?'Trucos':'Nivel '+n)+'</b></p>'+pre.filter(x=>(+x.nv||0)==n).map(x=>'<details class="cjd"><summary><i>'+esc(x.n)+'</i>'+(x.conc?' <small>🧠</small>':'')+(x.rit?' <small>(ritual)</small>':'')+'</summary>'+cjCarta(x)+'</details>').join('')).join('')}
 const eql=((d.cmbEq||{}).l||[]).filter(x=>x&&x.n);
 const arm=eql.length?'<h4>Equipo y ataques</h4>'+eql.map(x=>'<details class="cjd"><summary><i>'+esc(x.n)+'</i> <small>'+(x.a!=null?esc(x.a)+(x.d?' · '+esc(x.d)+(x.t?' '+esc(x.t):''):''):esc(x.x||x.sl||''))+'</small></summary><div class="sb">'+
  ((x.ch||[]).length?'<p><i>'+x.ch.map(esc).join(' · ')+'</i></p>':'')+(x.w?'<p>'+esc(x.w)+'</p>':'')+(x.b?'<p>✨ '+esc(x.b)+'</p>':'')+(x.ds?'<p style="white-space:pre-wrap">'+esc(uni(x.ds))+'</p>':'')+
  (x.ef||[]).map(e=>'<p><b><i>'+esc(e.n||'')+'.</i></b> '+esc(uni(e.t||''))+'</p>').join('')+'</div></details>').join(''):'';
 const usos=(d.cmb||[]).filter(x=>(x.n||'').trim()).map(x=>esc(x.n)+' '+x.act+'/'+x.max).join(' · ');
 return '<div class="sb">'+(o.img?'<img class="foto-cr" src="'+esc(o.img)+'" alt="" onerror="this.style.display=\'none\'">':'')+
  '<p><i>'+cab+'</i></p>'+
  '<p><b>CA</b> '+esc(d.ca||'—')+' &nbsp; <b>Iniciativa</b> '+sgn(pjIni(d))+' ('+(10+pjIni(d))+')</p>'+
  '<p><b>PG</b> '+f.hp+'/'+f.hp_max+(f.hp_temp?' (+'+f.hp_temp+' temporales)':'')+'</p>'+
  ln('Velocidad',d.vel)+ln('Daño',rdTxt(d.rd))+tabla+ln('Habilidades',habs)+ln('Percepción pasiva',perc)+ln('Idiomas',d.idiomas)+
  '<p><b>Bonificador de competencia</b> +'+pb+'</p>'+arm+cj+(usos?'<p><b>Usos y espacios</b> '+usos+'</p>':'')+
  gr('Rasgos de especie',d.rasgosEsp)+gr('Dotes',d.dotes)+gr('Rasgos de clase',d.rasgosClase)+gr('Rasgos de subclase',d.rasgosSub)+
  (o.notas&&d.notas?'<h4>Notas del jugador</h4><p style="white-space:pre-wrap">'+esc(uni(d.notas))+'</p>':'')+'<div style="clear:both"></div></div>'}

// ===== Estados (condiciones) de D&D 2024 para el combate =====
// k = clave guardada en la base · ic = ícono · c = color del marco · r = resumen corto · d = descripción completa
const ESTADOS=[
 {k:'agarrado',n:'Agarrado',ic:'✊',c:'#a0522d',r:'Velocidad 0. Desventaja al atacar a quien no lo agarra.',d:'Velocidad 0 (no puede aumentar). Desventaja en tiradas de ataque contra objetivos distintos a quien lo agarra. Quien agarra puede arrastrarlo o cargarlo pagando 1 pie extra de movimiento por pie (salvo si es Diminuto o dos tamaños menor).'},
 {k:'apresado',n:'Apresado',ic:'⛓',c:'#8d6e63',r:'Velocidad 0. Ventaja en ataques contra él; desventaja en sus ataques y salvaciones de Destreza.',d:'Velocidad 0 (no puede aumentar). Ataques contra la criatura tienen ventaja; sus propios ataques tienen desventaja y tiene desventaja en salvaciones de Destreza.'},
 {k:'asustado',n:'Asustado',ic:'😱',c:'#8e44ad',r:'Desventaja en pruebas y ataques mientras vea la fuente del miedo; no puede acercarse a ella.',d:'Desventaja en pruebas de característica y tiradas de ataque mientras la fuente del miedo esté a la vista. No puede acercarse voluntariamente a la fuente.'},
 {k:'aturdido',n:'Aturdido',ic:'💫',c:'#f1c40f',r:'Incapacitado, no habla; falla salvaciones de Fuerza y Destreza; ataques en su contra con ventaja.',d:'Está Incapacitado, no puede hablar, falla automáticamente salvaciones de Fuerza y Destreza y los ataques en su contra tienen ventaja.'},
 {k:'cegado',n:'Cegado',ic:'🙈',c:'#546e7a',r:'No ve. Ataques en su contra con ventaja; los suyos con desventaja.',d:'No puede ver; falla automáticamente pruebas de característica que requieran vista. Ataques en su contra tienen ventaja y sus ataques tienen desventaja.'},
 {k:'encantado',n:'Encantado',ic:'💘',c:'#ec407a',r:'No puede atacar ni dañar a quien lo encantó.',d:'No puede atacar ni elegir como objetivo de efectos dañinos o mágicos a quien lo encantó. Quien encantó tiene ventaja en pruebas de característica para interactuar socialmente.'},
 {k:'ensordecido',n:'Ensordecido',ic:'🔇',c:'#78909c',r:'No oye; falla pruebas que requieran oído.',d:'No puede oír; falla automáticamente pruebas de característica que requieran oído.'},
 {k:'envenenado',n:'Envenenado',ic:'🤢',c:'#2ecc40',r:'Desventaja en ataques y pruebas de característica.',d:'Tiene desventaja en tiradas de ataque y en pruebas de característica.'},
 {k:'agotado',n:'Agotado',ic:'😩',c:'#c19a3a',r:'',d:'Tiene hasta 6 niveles acumulados. Por cada nivel, resta -2 a todas las pruebas con d20 (pruebas de característica, ataques y salvaciones) y reduce su velocidad en 5 pies. Al llegar al nivel 6, la criatura muere. Un descanso largo reduce el nivel en 1.'},
 {k:'incapacitado',n:'Incapacitado',ic:'🚫',c:'#7f8c8d',r:'Sin acciones ni reacciones; pierde la concentración; desventaja en iniciativa.',d:'No puede realizar ninguna acción, acción adicional ni reacción. Pierde la concentración, no puede hablar y tiene desventaja en iniciativa.'},
 {k:'inconsciente',n:'Inconsciente',ic:'💤',c:'#3949ab',r:'Incapacitado y derribado, velocidad 0. Ataques con ventaja; cuerpo a cuerpo a 5 pies o menos son críticos.',d:'Está Incapacitado y Derribado, suelta lo que sostiene y su velocidad es 0. Falla automáticamente salvaciones de Fuerza y Destreza; los ataques contra ella tienen ventaja (y si impactan a 5 pies o menos, son críticos).'},
 {k:'invisible',n:'Invisible',ic:'👻',c:'#81d4fa',r:'Ataques en su contra con desventaja; los suyos con ventaja.',d:'Tiene ventaja en iniciativa. No le afectan efectos que requieran ver al objetivo (salvo excepciones), su equipo se oculta con ella, los ataques contra ella tienen desventaja y sus propios ataques tienen ventaja.'},
 {k:'paralizado',n:'Paralizado',ic:'🧊',c:'#00e5ff',r:'Incapacitado, velocidad 0. Ataques con ventaja; cuerpo a cuerpo a 5 pies o menos son críticos.',d:'Está Incapacitado y su velocidad es 0. Falla automáticamente salvaciones de Fuerza y Destreza; ataques contra ella tienen ventaja y los impactos cuerpo a cuerpo a 5 pies o menos son críticos.'},
 {k:'petrificado',n:'Petrificado',ic:'🗿',c:'#9e9e9e',r:'Convertido en piedra: incapacitado, inmóvil, resistente a todo daño. Ataques en su contra con ventaja.',d:'Se transforma (junto con su equipo no mágico) en una sustancia sólida inanimada (generalmente piedra), gana resistencia a todo daño y no puede quedar Envenenado. Está Incapacitado, no puede moverse ni hablar, falla automáticamente salvaciones de Fuerza y Destreza, y los ataques en su contra tienen ventaja.'},
 {k:'derribado',n:'Derribado',ic:'🛌',c:'#a1887f',r:'Se arrastra al doble de costo; levantarse gasta la mitad de su velocidad. Desventaja al atacar; cuerpo a cuerpo a 5 pies o menos en su contra con ventaja, a más distancia con desventaja.',d:'Solo puede moverse arrastrándose (cada pie cuesta 1 pie extra) o levantarse gastando la mitad de su velocidad; con velocidad 0 no se levanta. Tiene desventaja en tiradas de ataque. Los ataques cuerpo a cuerpo contra ella a 5 pies o menos tienen ventaja; los ataques a más de 5 pies tienen desventaja.'},
 {k:'nublado',n:'Mente nublada',ic:'🌀',c:'#7e57c2',r:'Resta 1d6 a ataques, pruebas y salvaciones para mantener la concentración.',d:'No es un estado oficial: lo deja Estática sináptica (nivel 5). Resta 1d6 a sus tiradas de ataque, a sus pruebas de característica (también a la iniciativa) y a las salvaciones de Constitución para mantener la concentración. Al final de cada uno de sus turnos salva Inteligencia para librarse; dura hasta 1 minuto.'},
 {k:'ventaja',n:'Ventaja',ic:'⬆',c:'#43a047',r:'Tira 2d20 y se queda con el mayor (ataques, pruebas y salvaciones).',d:'Marca del DM (no es un estado oficial): por un efecto, un conjuro o la situación, tira 2d20 en ataques, pruebas de característica y salvaciones y se queda con el resultado mayor. Si al mismo tiempo tiene ventaja y desventaja, se cancelan y tira un solo d20, aunque tenga varias de cada una.'},
 {k:'desventaja',n:'Desventaja',ic:'⬇',c:'#e53935',r:'Tira 2d20 y se queda con el menor (ataques, pruebas y salvaciones).',d:'Marca del DM (no es un estado oficial): por un efecto, un conjuro o la situación, tira 2d20 en ataques, pruebas de característica y salvaciones y se queda con el resultado menor. Si al mismo tiempo tiene ventaja y desventaja, se cancelan y tira un solo d20, aunque tenga varias de cada una.'},
 {k:'conc',n:'Concentración',ic:'🧠',c:'#5c6bc0',r:'Si recibe daño, salvación de Constitución (CD 10 o la mitad del daño, hasta 30). La pierde si queda en 0 PG o Incapacitado.',d:'Mantiene un conjuro o efecto que pide concentración. Solo puede mantener uno: si empieza otro, termina el anterior. Cada vez que recibe daño hace una salvación de Constitución con CD 10 o la mitad del daño recibido (la que sea mayor, hasta 30); si falla, la pierde. También la pierde si queda Incapacitado o en 0 puntos de golpe, y puede dejarla cuando quiera.'},
];
const ESTK=Object.fromEntries(ESTADOS.map(e=>[e.k,e]));
// Estados que traen otros incluidos (se muestran como "heredados", no hace falta tildarlos)
const ESTINC={aturdido:['incapacitado'],inconsciente:['incapacitado','derribado'],paralizado:['incapacitado'],petrificado:['incapacitado']};
// {dir: estados aplicados, der: claves heredadas que no están aplicadas}
function estEfec(est){const dir=(est||[]).filter(e=>e&&ESTK[e.k]),set=new Set(dir.map(e=>e.k)),der=[];
 dir.forEach(e=>(ESTINC[e.k]||[]).forEach(h=>{if(!set.has(h)&&!der.includes(h))der.push(h)}));return{dir,der}}
function estLista(est){const E=estEfec(est);return E.dir.concat(E.der.map(k=>({k})))}
function estResumen(e){const s=ESTK[e.k];if(!s)return '';
 if(e.k=='agotado'){const n=Math.max(1,Math.min(6,parseInt(e.n)||1));return '−'+2*n+' a toda tirada de d20 y −'+5*n+' pies de velocidad'+(n>=6?' (¡muere!)':'')}
 return s.r}
// Modo de las tiradas de ataque propias según los estados: 'v' ventaja · 'd' desventaja · 'n' normal (si hay de las dos, se cancelan)
const EST_ATQV=['ventaja','invisible'],EST_ATQD=['desventaja','envenenado','cegado','derribado','apresado','asustado'];
function estModoAtq(est){const ks=estLista(est).map(e=>e.k),v=ks.some(k=>EST_ATQV.includes(k)),d=ks.some(k=>EST_ATQD.includes(k));return v&&!d?'v':d&&!v?'d':'n'}

// ===== Sub-DM: autor, compartir y filtro (Etapa B) =====
// Cada página DM asigna YO=<perfil> y define refiltrarDM() y recargarDM(). Sin setup_subdm_b.sql nada de esto aparece.
let YO=null,_NDM={};
const _cuenta=()=>YO&&(YO.cuenta_id||YO.id);
const esMio=x=>!x||!YO||!('creador' in x)||!x.creador||x.creador===_cuenta();
const puedeEd=x=>esMio(x)||!!(YO&&YO.is_dm&&x.compartido);
const notaMia=c=>esMio(c)||!!(YO&&YO.espia);
const filtroDM=()=>{try{return localStorage.getItem('fdm')||'todos'}catch(e){return 'todos'}};
const pasaF=x=>{if(!x||!('creador' in x))return true;const f=filtroDM();return f=='todos'||(f=='mios'?esMio(x):!esMio(x))};
async function cargarNombresDM(){const{data}=await sb.from('profiles').select('cuenta_id,username');_NDM={};(data||[]).forEach(r=>{if(!_NDM[r.cuenta_id])_NDM[r.cuenta_id]=r.username})}
function chipDM(tab,x){if(!x||!('creador' in x))return '';
 if(esMio(x))return '<div class="chipdm"><button onclick="compartirDM(\''+tab+'\','+x.id+','+!x.compartido+')" title="Tocá para cambiarlo">'+(x.compartido?'👥 Compartido con los DM':'🔒 Privado')+'</button></div>';
 return '<div class="chipdm">'+(x.compartido?'🎭 De <b>'+esc(_NDM[x.creador]||'otro DM')+'</b> (compartido)':'🕵 De <b>'+esc(_NDM[x.creador]||'otro DM')+'</b> · privado (solo lectura)')+'</div>'}
function selFiltroDM(){const f=filtroDM();return '<select id="fdm" onchange="try{localStorage.setItem(\'fdm\',this.value)}catch(e){}refiltrarDM()">'+[['todos','👥 Todo lo que veo'],['mios','🙋 Solo lo mío'],['otros','🎭 Solo de otros DM']].map(([k,t])=>'<option value="'+k+'"'+(f==k?' selected':'')+'>'+t+'</option>').join('')+'</select>'}
async function compartirDM(tab,id,on){const{error}=await sb.from(tab).update({compartido:on}).eq('id',id);const m=document.getElementById('msg');if(m)m.textContent=error?error.message:'';recargarDM()}

// ===== Conjuros de criatura (ficha de criatura, combate y bestiario) =====
// datos.cj = {ab:'sab', cd:null|n, atq:null|n, esp:{"1":4,"2":3}}   (cd y atq vacíos = automáticos)
// datos.conjuros = [{n,nv,esc,tc,al,cm,du,conc,rit,desc,sup,cl, bid,bv, fr,mx}]  (copia del conjuro de la biblioteca)
// fr: 'v' a voluntad · 'd' mx veces por día (cada uno) · 'e' con espacios de su nivel (la cantidad por nivel está en cj.esp)
const cjNv=n=>n==0?'Truco':'Nivel '+n;
const cjNorm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
function cjStats(d){const cj=d.cj||{},ab=cj.ab||'',mod=ab?md((d.car||{})[ab]??10):0,pb=pbVD(d.vd),num=v=>v!==null&&v!==undefined&&v!==''&&!isNaN(+v)?+v:null;
 return{ab,cd:num(cj.cd)??8+pb+mod,atq:num(cj.atq)??pb+mod,esp:cj.esp||{}}}
function cjCarta(c){const ln=(t,v)=>v?'<p><b>'+t+':</b> '+esc(uni(v))+'</p>':'';
 return '<div class="sb"><p><i>'+cjNv(c.nv)+(c.esc?' · '+esc(c.esc):'')+(c.conc?' · Concentración':'')+(c.rit?' · Ritual':'')+'</i></p>'+ln('Tiempo de lanzamiento',c.tc)+ln('Alcance',c.al)+ln('Componentes',c.cm)+ln('Duración',c.du)+
  (c.desc?'<p style="white-space:pre-wrap">'+esc(uni(c.desc))+'</p>':'')+(c.sup?'<p style="white-space:pre-wrap"><b>A niveles superiores:</b> '+esc(uni(c.sup))+'</p>':'')+ln('Clases',c.cl)+'</div>'}
// Cómo se lanza un conjuro de criatura: 'a' acción · 'b' acción adicional · 'r' reacción.
// Manda e.ac (lo elige el DM o sale de la ficha pegada); si no está, se deduce del tiempo de lanzamiento.
const CJAC={a:'Acción',b:'Acción adicional',r:'Reacción'};
const cjAc=e=>{e=e||{};if(CJAC[e.ac])return e.ac;const t=String(e.tc||'');return /reacci|reaction/i.test(t)?'r':/adic+ional|bonus|bonificad/i.test(t)?'b':'a'};
const cjAcTag=e=>{const a=cjAc(e);return a=='r'?' <small class="cjac" title="Se lanza como reacción">⚡ Reacción</small>':a=='b'?' <small class="cjac" title="Se lanza como acción adicional">⏩ Adicional</small>':''};
// ¿Es el rasgo o acción "Lanzamiento de conjuros" de una ficha? (se marca con ✨)
const cjLz=n=>/^(?:Spellcasting|Innate Spellcasting|Lanzamiento (?:innato )?de conjuros|Conjuros innatos)/i.test(String(n||''));
// Agrupa como en los bestiarios: a voluntad, N/día cada uno y por nivel de espacio
function cjGrupos(lst,esp){esp=esp||{};const g=[],v=lst.filter(e=>e.fr!='d'&&e.fr!='e'),mxs=e=>Math.max(1,+e.mx||1);
 if(v.length)g.push({k:'v',t:'A voluntad',l:v});
 [...new Set(lst.filter(e=>e.fr=='d').map(mxs))].sort((a,b)=>b-a).forEach(m=>g.push({k:'d',m,t:m+'/día cada uno',l:lst.filter(e=>e.fr=='d'&&mxs(e)==m)}));
 [...new Set(lst.filter(e=>e.fr=='e').map(e=>Math.max(1,+e.nv||1)))].sort((a,b)=>a-b).forEach(n=>{const c=+esp[n]||0;g.push({k:'e',n,t:'Nivel '+n+' ('+c+' espacio'+(c==1?'':'s')+')',l:lst.filter(e=>e.fr=='e'&&Math.max(1,+e.nv||1)==n)})});
 return g}
// Sección "Lanzamiento de conjuros". o.cb(k) = casillero de revelar · st = {ab,cd,atq,esp} o null · o.oc = cuántos siguen ocultos · o.hid = mostrar ??? en CD/ataque
function cjHtml(lst,st,o){o=o||{};lst=lst||[];const cb=o.cb||(()=>''),Q='<span class="qq">???</span>';
 if(!lst.length&&!o.oc&&!st&&!o.hid)return '';
 const sp=e=>'<div style="display:flex;gap:4px;align-items:flex-start">'+cb('conjuros|'+e.n)+'<details class="cjd" style="flex:1"><summary><i>'+esc(e.n)+'</i> <small>'+cjNv(e.nv)+'</small>'+cjAcTag(e)+'</summary>'+cjCarta(e)+'</details></div>';
 let h='<h4>Lanzamiento de conjuros</h4>';
 if(st){const a=AB.find(x=>x[0]==st.ab);h+='<p>'+cb('conjcd')+(a?'<b>Característica</b> '+esc(a[1])+' · ':'')+'<b>CD</b> '+st.cd+' · <b>Ataque</b> '+sgn(st.atq)+'</p>'}
 else if(o.hid)h+='<p><b>CD</b> '+Q+' · <b>Ataque</b> '+Q+'</p>';
 cjGrupos(lst,st&&st.esp).forEach(g=>h+='<p><b>'+esc(g.t)+'</b></p>'+g.l.map(sp).join(''));
 if(o.oc)h+='<p><b>'+Q+'</b> '+Q+(o.oc>1?' <small>(+'+(o.oc-1)+' más)</small>':'')+'</p>';
 return h}

// ---- Bonos de objetos (datos.bon): {ca, atk, dmg, cd, catk, ini, st, vel (pies), pg, car:{fue:2}, cf:{fue:19}, sv:{sab:1}, hb:{"11":2}}
// En un arma, atk y dmg valen solo para esa arma; en otro objeto valen para todas las armas. cf = puntuación fija (si es mayor).
// ---- 🛡 Resistencias, inmunidades y vulnerabilidades. Perfil = {r,i,v: {tipo: 1 | 'nm' (solo contra armas no mágicas)}}. La misma regla está en dano_factor (setup_resistencias.sql): si cambia una, cambiar la otra ----
// Las de un PJ las guarda su ficha en datos.rd = {r:[],i:[],v:[]}; las de una criatura salen de res, inmD y vul; las de un objeto, de datos.bon.rd o de su texto
const TDA=[['acido','ácido',/\bacid/],['contundente','contundente',/\b(?:contundent|bludgeon)/],['cortante','cortante',/\b(?:cortant|slash)/],['frio','frío',/\b(?:frio|cold)\b/],['fuego','fuego',/\b(?:fuego|fire)\b/],['fuerza','fuerza',/\b(?:fuerza|force)\b/],['necrotico','necrótico',/\bnecrot/],['perforante','perforante',/\b(?:perforant|pierc)/],['psiquico','psíquico',/\b(?:psiquic|psychic)/],['radiante','radiante',/\bradiant/],['relampago','relámpago',/\b(?:relampago|electric|lightning)/],['trueno','trueno',/\b(?:trueno|thunder)/],['veneno','veneno',/\b(?:veneno|poison)\b/]];
const tdDe=t=>{const s=cjNorm(t);return s?TDA.filter(x=>x[2].test(s)).map(x=>x[0]):[]},tdN=k=>(TDA.find(x=>x[0]===k)||[0,k])[1];
function rdPerfil(d){const P={r:{},i:{},v:{}};if(!d)return P;
 const lee=(g,txt)=>cjNorm(txt).split(/[;.]/).forEach(s=>{const nm=g!=='v'&&/no (?:sean |son |es )?magic|nonmagic/.test(s),c=/\b(?:excepto|salvo|menos)\b.*$/.exec(s),no=c?tdDe(c[0]):[];
   (/\btodo (?:el|tipo de) dano/.test(s)?TDA.map(x=>x[0]).filter(k=>!no.includes(k)):[]).concat(tdDe(c?s.slice(0,c.index):s)).forEach(k=>{if(P[g][k]!==1)P[g][k]=nm?'nm':1})});
 const rs=cjNorm(d.res),im=rs.search(/\binmun/);lee('r',im<0?rs:rs.slice(0,im));if(im>=0)tdDe(rs.slice(im)).forEach(k=>P.i[k]=1);lee('i',d.inmD);lee('v',d.vul);
 (Array.isArray(d.equipo)?d.equipo:[]).forEach(e=>rdSuma(P,((e.d||{}).bon||{}).rd));return P}
function rdSuma(P,rd){['r','i','v'].forEach(g=>(rd&&Array.isArray(rd[g])?rd[g]:[]).forEach(k=>P[g][k]=1));return P}
// 0 inmune · .5 resiste · 1 · 2 vulnerable (con resistencia y vulnerabilidad a la vez, normal)
function rdFac(P,k,mag){const on=g=>{const x=P&&P[g]&&P[g][k];return !!x&&!(x==='nm'&&mag)};return on('i')?0:on('r')?on('v')?1:.5:on('v')?2:1}
const rdTxt=rd=>[['r','resistencia a '],['i','inmune a '],['v','vulnerable a ']].map(([g,t])=>rd&&(rd[g]||[]).length?t+rd[g].map(tdN).join(', '):'').filter(Boolean).join(' · ');
// lee "tenés resistencia al daño de fuego" de un rasgo de especie o de un objeto; lo que pide una acción, dura un rato o hay que elegir no se toma
function rdTexto(txt){const R={r:[],i:[],v:[]};cjNorm(String(txt||'').replace(/\n/g,' . ')).split(/[.;]/).forEach(s=>{
  if(!/resisten|inmun|vulnerab/.test(s)||/\b(?:cuando|puedes|podes|reaccion|accion|hasta|durante|ignora|criaturas?|objetivo|ca de|pg|elij\w*|elig\w*|eleg\w*|un tipo)\b|(?:^|\s)-\s?[a-z]+:/.test(s))return;
  const rx=/\b(resistencias?|resistente|inmunidad(?:es)?|inmune|vulnerabilidad(?:es)?|vulnerable) (?:a|al|contra|por)\b/g,M=[...s.matchAll(rx)];
  M.forEach((m,n)=>{let q=s.slice(m.index+m[0].length,n+1<M.length?M[n+1].index:undefined).split(/\bventaja\b/)[0];if(/\bese dano/.test(q))q=s.slice(0,m.index);
   const g=m[1][0];tdDe(q).forEach(k=>{if(!R[g].includes(k))R[g].push(k)})})});
 ['r','i','v'].forEach(g=>{if(!R[g].length)delete R[g]});return Object.keys(R).length?R:null}
// daño extra de un arma mágica ("…usando esta arma mágica, el objetivo recibirá 1d6 de daño de frío adicional") → '1d6 frío'
const DXRE=/^(\d{1,2}d(?:4|6|8|10|12)) (.+)$/;
function dxLee(v){const m=DXRE.exec(cjNorm(v).replace(/(\d)\s*d\s*(\d)/,'$1d$2').replace(/\b(?:de|dano)\b ?/g,'')),k=m&&tdDe(m[2])[0];return k?{d:m[1],t:tdN(k)}:null}
function dxTexto(txt){const m=/\b(?:aciert|acert|golpe|impact)\w*[^.]{0,60}usando esta arma[^.]{0,40}?(\d{1,2}d(?:4|6|8|10|12)) (?:puntos )?de dano (?:de |por )?([a-z]+) adicional/.exec(cjNorm(txt)),x=m&&dxLee(m[1]+' '+m[2]);return x?x.d+' '+x.t:null}
const BONC=[['ca','CA'],['atk','ataque'],['dmg','daño'],['cd','CD de conjuros'],['catk','ataque de conjuros'],['ini','iniciativa'],['st','todas las salvaciones'],['vel','pies de velocidad'],['pg','PG máximos']];
function bonLista(b){if(!b||typeof b!='object')return[];const l=[],n=v=>+v||0,an=k=>(AB.find(a=>a[0]==k)||[0,k])[1];
 BONC.forEach(([k,t])=>{const v=n(b[k]);if(v)l.push(k=='vel'?uni(sgn(v)+' pies')+' de velocidad':sgn(v)+' '+t)});
 Object.keys(b.cf||{}).forEach(k=>{const v=n(b.cf[k]);if(v)l.push(an(k)+' '+v+' (fija)')});
 Object.keys(b.car||{}).forEach(k=>{const v=n(b.car[k]);if(v)l.push(sgn(v)+' '+an(k))});
 Object.keys(b.sv||{}).forEach(k=>{const v=n(b.sv[k]);if(v)l.push(sgn(v)+' salv. de '+an(k))});
 Object.keys(b.hb||{}).forEach(k=>{const v=n(b.hb[k]),h=HAB[+k];if(v&&h)l.push(sgn(v)+' '+h[0])});
 if(b.dx)l.push('+'+b.dx+' al pegar');if(b.rd){const t=rdTxt(b.rd);if(t)l.push('🛡 '+t)}
 return l}
function bonForm(px,b){b=b&&typeof b=='object'?b:{};
 const inp=(id,val,t,ph)=>'<label>'+t+'<input type="number" id="'+px+id+'" value="'+(+val?+val:'')+'" placeholder="'+(ph||'0')+'"></label>';
 const hay=g=>Object.keys(b[g]||{}).some(k=>+b[g][k])?' open':'';
 return '<div class="fg">'+BONC.map(([k,t])=>inp(k,b[k],k=='vel'?'Velocidad (pies)':t.charAt(0).toUpperCase()+t.slice(1))).join('')+'</div>'+
  '<details'+(hay('car')||hay('cf'))+'><summary><small>Características (+N o puntuación fija)</small></summary><div class="fg">'+AB.map(([k,n])=>inp('car_'+k,(b.car||{})[k],n+' +N')+inp('cf_'+k,(b.cf||{})[k],n+' fija','—')).join('')+'</div></details>'+
  '<details'+hay('sv')+'><summary><small>Salvación de una característica</small></summary><div class="fg">'+AB.map(([k,n])=>inp('sv_'+k,(b.sv||{})[k],n)).join('')+'</div></details>'+
  '<details'+hay('hb')+'><summary><small>Habilidades</small></summary><div class="fg">'+HAB.map(([n],i)=>inp('hb_'+i,(b.hb||{})[i],n)).join('')+'</div></details>'+
  '<details'+(b.rd?' open':'')+'><summary><small>🛡 Resistencias que da</small></summary><div class="fg">'+TDA.map(([k,t])=>'<label>'+t.charAt(0).toUpperCase()+t.slice(1)+'<select id="'+px+'rd_'+k+'">'+[['','—'],['r','Resiste (½)'],['i','Inmune'],['v','Vulnerable (×2)']].map(([g,n])=>'<option value="'+g+'"'+(g&&b.rd&&(b.rd[g]||[]).includes(k)?' selected':'')+'>'+n+'</option>').join('')+'</select></label>').join('')+'</div><small>Todo en «—»: se lee del texto de sus pasivas, si lo dice.</small></details>'+
  '<label>Si es un arma: daño extra al pegar<input id="'+px+'dx" maxlength="30" placeholder="1d6 fuego" value="'+esc(b.dx||'')+'"></label>'+
  '<small>En un arma, Ataque y Daño valen solo para esa arma; en otro objeto (anillo, guantes…) valen para todas tus armas. Se aplican mientras está equipado (y sintonizado, si lo requiere). Negativo = penalización.</small>'}
function bonLeer(px){const g=(id,a,z)=>{const e=document.getElementById(px+id),n=e?parseInt(e.value):NaN;return isNaN(n)?0:Math.max(a,Math.min(z,n))},b={};
 BONC.forEach(([k])=>{const x=g(k,k=='vel'?-120:-30,k=='vel'?300:k=='pg'?500:30);if(x)b[k]=x});
 const grp=(k,keys,pre,a,z)=>{const o={};keys.forEach(x=>{const y=g(pre+x,a,z);if(y)o[x]=y});if(Object.keys(o).length)b[k]=o};
 const ks=AB.map(a=>a[0]);grp('car',ks,'car_',-10,10);grp('cf',ks,'cf_',0,30);grp('sv',ks,'sv_',-10,10);grp('hb',HAB.map((_,i)=>String(i)),'hb_',-10,10);
 const rd={};TDA.forEach(([x])=>{const e=document.getElementById(px+'rd_'+x),v=e&&e.value;if(v)(rd[v]=rd[v]||[]).push(x)});if(Object.keys(rd).length)b.rd=rd;
 const de=document.getElementById(px+'dx'),dx=de&&dxLee(de.value);if(dx)b.dx=dx.d+' '+dx.t;
 return Object.keys(b).length?b:null}
// ---- Espacios (setup_espacios.sql): lo mismo que inv_tam e inv_capde del servidor; mantenerlos iguales ----
// datos.esp (1 a 4) = lugares que ocupa (si no, por tipo) · datos.cap = espacios extra si se lleva en la Espalda (de a 6, máx. 30)
function invTam(d){d=d||{};if(/^[1-4]$/.test(String(d.esp??'')))return +d.esp;const p=Array.isArray(d.props)?d.props:[];
 if(d.cat==='armas')return p.includes('Dos manos')||p.includes('Pesada')?3:p.includes('Ligera')?1:2;
 if(d.cat==='armaduras')return d.armTipo==='Pesada'?4:d.armTipo==='Media'?3:2;
 return d.cat==='escudos'?2:1}
function invCapDe(d){const c=String((d||{}).cap??'');return /^\d{1,3}$/.test(c)?Math.min(30,Math.floor(+c/6)*6):0}
function espForm(px,d){d=d||{};const e=/^[1-4]$/.test(String(d.esp??''))?+d.esp:0,c=invCapDe(d);
 return '<div class="fg"><label>Lugares que ocupa<select id="'+px+'esp"><option value="0">Automático (según tipo)</option>'+[1,2,3,4].map(n=>'<option value="'+n+'"'+(e===n?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
  '<label>Si es mochila: espacios extra<select id="'+px+'cap"><option value="0">— (no es mochila)</option>'+[6,12,18,24,30].map(n=>'<option value="'+n+'"'+(c===n?' selected':'')+'>+'+n+' (una fila cada 6)</option>').join('')+'</select></label></div>'+curaForm(px,d)+itLuzForm(px,d)+bolForm(px,d)}
function espLeer(px,d){const g=id=>{const e=document.getElementById(px+id);return e?parseInt(e.value)||0:0},e=g('esp'),c=g('cap');
 if(e>=1&&e<=4)d.esp=e;else delete d.esp;if(c>0)d.cap=Math.min(30,Math.floor(c/6)*6);else delete d.cap;
 const cu=document.getElementById(px+'cura');if(cu){const v=cu.value.trim().toLowerCase(),l=curaLeer(v);if(v=='no')d.cura='no';else if(l)d.cura=l.t;else delete d.cura}
 itLuzLeer(px,d);
 const on=document.getElementById(px+'bol');
 if(on){if(on.checked){const b={c:Math.min(20,Math.max(1,g('bc')||1)),x:Math.min(99,Math.max(1,g('bx')||1))};
   const k=Object.keys(CATN).filter(c=>{const e=document.getElementById(px+'bk_'+c);return e&&e.checked});if(k.length)b.cats=k;
   const p=(document.getElementById(px+'bp').value||'').trim().slice(0,80);if(p)b.pal=p;if(document.getElementById(px+'bg').checked)b.g=true;
   d.bolsa=b;delete d.cap}else delete d.bolsa}
 return d}
/* bolsas (setup_bolsas.sql): datos.bolsa = {c casilleros 1-20, x apila 1-99, cats[], pal 'flecha, virote', g armas grandes} */
function invBolsa(d){const b=(d||{}).bolsa;if(!b||typeof b!=='object')return null;
 const n=(v,a,z)=>Math.min(z,Math.max(a,parseInt(v)||a));
 return {c:n(b.c,1,20),x:n(b.x,1,99),cats:Array.isArray(b.cats)?b.cats:[],pal:String(b.pal||'').trim(),g:!!b.g}}
function bolsaTxt(b){return b.c+' casillero'+(b.c>1?'s':'')+' · apila '+b.x+(b.x>1?' iguales':' (uno por casillero)')+
 (b.cats.length?' · solo: '+b.cats.map(c=>CATN[c]||c).join(', '):'')+(b.pal?' · con «'+b.pal+'» en el nombre':'')+(b.g?' · admite armas grandes':'')}
function bolForm(px,d){const b=invBolsa(d)||{c:1,x:1,cats:[],pal:'',g:false},on=!!invBolsa(d);
 return '<details'+(on?' open':'')+'><summary>🎒 Bolsa (guarda otros objetos adentro)</summary><label><input type="checkbox" id="'+px+'bol" style="width:auto"'+(on?' checked':'')+'> Es una bolsa</label>'+
  '<div class="fg"><label>Casilleros (objetos distintos)<input type="number" id="'+px+'bc" min="1" max="20" value="'+b.c+'"></label>'+
  '<label>Apila (iguales por casillero)<input type="number" id="'+px+'bx" min="1" max="99" value="'+b.x+'"></label></div>'+
  '<p style="margin:4px 0">Solo estas categorías (ninguna = cualquiera):<br>'+Object.keys(CATN).map(c=>'<label style="display:inline-block;margin-right:8px"><input type="checkbox" id="'+px+'bk_'+c+'" style="width:auto"'+(b.cats.includes(c)?' checked':'')+'> '+CATN[c]+'</label>').join('')+'</p>'+
  '<label>Solo si el nombre tiene (separá con comas; vacío = cualquiera)<input id="'+px+'bp" value="'+esc(b.pal)+'" placeholder="flecha, virote"></label>'+
  '<label><input type="checkbox" id="'+px+'bg" style="width:auto"'+(b.g?' checked':'')+'> Admite armas grandes (de 2 o más lugares)</label></details>'}

// ---- Luz de un objeto (setup_luces.sql y setup_luces2.sql): la MISMA regla que luz_de del servidor; mantenerlas iguales ----
// datos.luz = {b, t, m?, s?} (pies de luz brillante y de tenue extra; m = no se gasta; s = siempre encendida al equiparla) o "no".
// Sin el campo: por el nombre (antorcha 20/20, linterna sorda 60/60, linterna o farol 30/30, lámpara 15/30, vela 5/5).
const ITLUZ=[['🕯 Vela',5,5],['🔥 Antorcha',20,20],['🪔 Lámpara',15,30],['🏮 Linterna',30,30],['🔦 Linterna sorda',60,60],['✨ Luz / Llama continua',20,20]];
function itLuz(n,d){const l=(d||{}).luz;if(l==='no')return null;
 if(l&&typeof l==='object'){const c=v=>Math.max(0,Math.min(120,parseInt(v)||0)),b=c(l.b),t=c(l.t);if(b+t<1)return null;
  const r={b,t};if(l.m===true)r.m=true;if(l.s===true)r.s=true;return r}
 const s=String(n||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 // la palabra tiene que empezar así: "relámpago" no es una lámpara
 if(/(^|[^a-z])(antorcha|torch)/.test(s))return {b:20,t:20};if(/linterna sorda|bullseye/.test(s))return {b:60,t:60};
 if(/(^|[^a-z])(linterna|farol|lantern)/.test(s))return {b:30,t:30};if(/(^|[^a-z])(lampara|lamp)/.test(s))return {b:15,t:30};if(/(^|[^a-z])(vela|candle)/.test(s))return {b:5,t:5};
 return null}
const itLuzTxt=x=>x.b+' pies de luz brillante'+(x.t?' y '+x.t+' pies más de luz tenue':'')+(x.m?' · no se gasta':'')+(x.s?' · siempre encendida al equiparla':'');
function itLuzForm(px,d){const l=(d||{}).luz,o=!!(l&&typeof l==='object'),k=l==='no'?'no':o?'si':'',x=(o&&itLuz('',d))||{b:20,t:20};
 return '<details'+(k?' open':'')+'><summary>💡 Da luz</summary><label>¿Da luz?<select id="'+px+'lzk" onchange="itLuzVer(\''+px+'\')">'+
  '<option value="">Automático por el nombre (antorchas, lámparas, linternas, velas)</option>'+
  '<option value="si"'+(k=='si'?' selected':'')+'>Sí: elijo cuánto ilumina</option>'+
  '<option value="no"'+(k=='no'?' selected':'')+'>No da luz (aunque el nombre lo diga)</option></select></label>'+
  '<div id="'+px+'lzc"'+(k=='si'?'':' style="display:none"')+'><p style="margin:4px 0">'+ITLUZ.map(p=>'<button type="button" onclick="itLuzPon(\''+px+'\','+p[1]+','+p[2]+')">'+p[0]+' '+p[1]+'/'+p[2]+'</button> ').join('')+'</p>'+
  '<div class="fg"><label>Luz brillante (pies)<input type="number" id="'+px+'lzb" min="0" max="120" step="5" value="'+x.b+'"></label>'+
  '<label>Más luz tenue (pies)<input type="number" id="'+px+'lzt" min="0" max="120" step="5" value="'+x.t+'"></label></div>'+
  '<label><input type="checkbox" id="'+px+'lzm" style="width:auto"'+(x.m?' checked':'')+'> ✨ No se gasta (mágica: no aparece el 🗑 «Se gastó»)</label><br>'+
  '<label><input type="checkbox" id="'+px+'lzs" style="width:auto"'+(x.s?' checked':'')+'> ☀ Siempre encendida: se prende sola al equiparla (no hace falta el cinturón)</label></div></details>'}
function itLuzVer(px){document.getElementById(px+'lzc').style.display=document.getElementById(px+'lzk').value=='si'?'':'none'}
function itLuzPon(px,b,t){document.getElementById(px+'lzb').value=b;document.getElementById(px+'lzt').value=t}
function itLuzLeer(px,d){const k=document.getElementById(px+'lzk');if(!k)return;
 if(k.value=='no'){d.luz='no';return}if(k.value!='si'){delete d.luz;return}
 const n=id=>Math.max(0,Math.min(120,parseInt(document.getElementById(px+id).value)||0)),l={b:n('lzb'),t:n('lzt')};
 if(document.getElementById(px+'lzm').checked)l.m=true;if(document.getElementById(px+'lzs').checked)l.s=true;
 if(l.b+l.t>0)d.luz=l;else delete d.luz}

// ---- Pociones que curan (setup_pociones.sql): la MISMA regla que cura_leer y cura_de del servidor; mantenerlas iguales ----
// datos.cura = "2d4+2" (o "no" = nunca cura). Sin ese campo, un consumible cura si su texto dice que recupera NdN puntos de golpe.
// Regla de la mesa: acción adicional = se tiran los dados; acción = cura el máximo.
function curaLeer(s){const t=String(s??'').toLowerCase().replace(/[−–]/g,'-').replace(/\s/g,'');
 if(!/^(\d{0,2}d\d{1,2}|\d{1,3})([+-](\d{0,2}d\d{1,2}|\d{1,3}))*$/.test(t))return null;
 let n=0,m=0,mn=0,mx=0,mal=false;
 t.replace(/([+-]?)(?:(\d*)d(\d+)|(\d+))/g,(_,g,a,c,f)=>{if(c){const q=a===''?1:+a;if(g=='-'||q<1||![4,6,8,10,12,20].includes(+c))mal=true;n+=q;mn+=q;mx+=q*c}else m+=g=='-'?-f:+f;return ''});
 return mal||n>40||mx+m<1||mx+m>999?null:{t,mn:Math.max(1,mn+m),mx:mx+m}}
function curaDe(d,desc){d=d||{};const c=String(d.cura??'').trim();if(c.toLowerCase()=='no')return null;if(c)return curaLeer(c);
 if(d.cat&&d.cat!='consumibles')return null;
 const t=[desc||''].concat(...['accion','adicional','pasivas','reaccion'].map(k=>Array.isArray(d[k])?d[k].map(e=>(e&&e.t)||''):[])).join('.').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
 const s=t.split(/[.;\n\r]/).find(s=>/\b(recuper|restaur|restablec|cura|sana|regain|restore|heal)/.test(s)&&/\d\s*d\s*\d/.test(s)&&/\b(pg|hp|vida|hit points?|puntos? de golpe)\b/.test(s)&&!/\b(tempora|cada|each)/.test(s));
 return s?curaLeer(/\d+\s*d\s*\d+(?:\s*\+\s*\d+(?:\s*d\s*\d+)?)*/.exec(s)[0]):null}
const curaTxt=c=>c.t.replace(/([+-])/g,' $1 ')+' PG'+(c.mn<c.mx?' (entre '+c.mn+' y '+c.mx+')':'');
function curaForm(px,d){const v=String((d||{}).cura??'');
 return '<label>🧪 Cura al usarla (dados)<input id="'+px+'cura" value="'+esc(v)+'" placeholder="vacío = lo lee del texto · 2d4+2 · no" maxlength="30" oninput="curaPista(this)"></label><small id="'+px+'cura_p">'+curaPistaTxt(v)+'</small>'}
function curaPistaTxt(v){v=String(v||'').trim();if(!v)return 'Se usa desde el cinturón: con la acción adicional se tiran los dados; con la acción cura el máximo. Vacío: si es un consumible, lo saca del texto («recuperás 2d4 + 2 PG»).';
 if(v.toLowerCase()=='no')return '🚫 No cura, aunque el texto lo diga.';const c=curaLeer(v);
 return c?'✔ '+curaTxt(c):'⚠ No lo entiendo: escribilo como 2d4+2 (dados d4 a d20). Así no se va a guardar.'}
function curaPista(i){document.getElementById(i.id+'_p').textContent=curaPistaTxt(i.value)}
// ventanita para usarla: c = casillero de cinturon_ver {p, n, c, cu}; alUsar(data) se llama cuando ya se gastó
let CURA=null;
function curaAbrir(c,alUsar){const x=curaLeer(c&&c.cu);if(!x)return false;curaCerrar();
 const ov=document.createElement('div');ov.id='curaOv';ov.style.cssText='position:fixed;inset:0;z-index:95;background:#0009;display:flex;align-items:center;justify-content:center;padding:10px;font:15px Tahoma,Verdana,sans-serif;color:#1a1a1a';
 ['pointerdown','wheel','touchstart'].forEach(e=>ov.addEventListener(e,v=>v.stopPropagation(),{passive:true}));   // en el Tablero el mapa se roba los toques
 ov.addEventListener('click',e=>{if(e.target==ov){curaCerrar();return}const b=e.target.closest('button[data-k]');if(!b||CURA.yendo)return;const k=b.dataset.k;
  if(k=='x')curaCerrar();else if(k=='v'){CURA.conf=null;curaPintar()}else if(k=='si')curaUsar(CURA.conf.mx,true);else curaUsar(k=='a',false)});
 ov.addEventListener('change',e=>{if(e.target.id=='curaA')CURA.para=e.target.value});
 (document.fullscreenElement||document.body).appendChild(ov);
 CURA={c,x,alUsar,ov,para:'',dest:[],conf:null,res:null,err:'',yendo:false};curaPintar();
 const yo=CURA;sb.rpc('cura_destinos').then(r=>{if(CURA!==yo||r.error)return;yo.dest=r.data||[];if(!yo.res&&!yo.conf&&!yo.yendo)curaPintar()});
 return true}
function curaCerrar(){if(CURA){CURA.ov.remove();CURA=null}}
function curaPintar(){const z=CURA;if(!z)return;const {c,x}=z,bt='display:block;width:100%;margin:6px 0;padding:10px;font-size:16px',ds=z.yendo?' disabled':'';
 let h='<b style="font-size:17px">🧪 '+esc(c.n)+'</b> ';
 if(z.res){const r=z.res,g=r.d||[],m=(g[0]||{}).dm|0,ls=g.flatMap(q=>q.v||[]);
  h+='<div style="text-align:center;margin:10px 0"><div style="font-size:40px;font-weight:bold;color:#1e7b34;line-height:1.1">+'+(r.cur|0)+' PG</div>'+
   '<div>'+(r.a?'<b>'+esc(r.a)+'</b> recuperó vida.':'Ahora tenés <b>'+r.hp+' / '+r.hpmax+'</b>.')+(r.lev?' <b>¡'+(r.a?'Se levanta':'Te levantás')+'!</b>':'')+'</div>'+
   '<small>'+(z.mx?'Máximo: ':'🎲 ')+(ls.length?ls.join(' + ')+(m?(m>0?' + ':' − ')+Math.abs(m):'')+' = ':'')+r.t+(r.cur<r.t?' (hasta completar la vida)':'')+'<br>'+(r.q?'Te quedan '+r.q+'.':'Era la última.')+'</small></div><button data-k="x" style="'+bt+'">OK</button>'}
 else if(z.conf)h+='<div style="margin:8px 0;color:#8a4b00"><b>⚠ Ojo:</b><br>'+z.conf.l.map(esc).join('<br>')+'</div><button data-k="si" style="'+bt+'"'+ds+'>Usarla igual</button><button data-k="v" style="'+bt+'"'+ds+'>Volver</button>';
 else h+='<small>(te quedan '+c.c+')</small>'+(z.dest.length?'<label style="display:block;margin:8px 0">¿Quién la toma?<select id="curaA" style="width:100%"><option value="">La tomo yo</option>'+z.dest.map(d=>'<option value="'+esc(d.u)+'"'+(z.para==d.u?' selected':'')+'>Se la doy a '+esc(d.n)+(d.k?' 💔 (caído)':'')+'</option>').join('')+'</select></label>':'')+
   '<button data-k="b" style="'+bt+'"'+ds+'>🎲 <b>Acción adicional</b><br><small>'+(x.mn==x.mx?'Cura ':'Tirás ')+esc(x.t.replace(/([+-])/g,' $1 '))+'</small></button>'+
   '<button data-k="a" style="'+bt+'"'+ds+'>⚔ <b>Acción</b><br><small>Cura el máximo: '+x.mx+' PG</small></button><button data-k="x" style="'+bt+'"'+ds+'>Cancelar</button>';
 if(z.err)h+='<div style="color:#b00020;font-weight:bold">'+esc(z.err)+'</div>';
 z.ov.innerHTML='<div role="dialog" aria-label="Usar poción" style="background:#fffdf4;border:3px outset #c9a227;box-shadow:0 6px 24px #000a;padding:12px;width:min(360px,100%);max-height:100%;overflow:auto;box-sizing:border-box">'+h+'</div>'}
async function curaUsar(mx,ok){const z=CURA;if(!z||z.yendo)return;z.yendo=true;z.err='';curaPintar();
 const a={p_pos:z.c.p,p_max:!!mx,p_ok:!!ok};if(z.para)a.p_para=z.para;
 let r;try{r=await sb.rpc('pocion_usar',a)}catch(e){r={error:{message:'Sin conexión: revisá tu inventario antes de volver a tocar.'}}}
 z.yendo=false;const d=r.data;
 if(r.error){z.conf=null;z.err=r.error.message||'No se pudo usar.'}
 else if(d&&d.conf)z.conf={l:d.conf,mx};
 else{z.conf=null;z.res=d;z.mx=mx;if(navigator.vibrate)try{navigator.vibrate(40)}catch(e){}
  if(typeof rtPing=='function'){rtPing('combate');rtPing('dados')}
  if(z.alUsar)try{z.alUsar(d)}catch(e){}}
 if(CURA===z)curaPintar()}

// ---- Equipo de las criaturas: COPIAS de ítems del catálogo dentro de criaturas.datos.equipo ----
// Cada objeto: {n, q (cantidad), iid (id del catálogo), r (rareza), img, ds (descripción), d (datos del ítem), k ('fue'|'des'|'' = auto)}
// Mientras se importa una ficha pegada, los que no están en el catálogo llevan pend:true (nunca se guardan).
const crEqArma=e=>{const d=(e&&e.d)||{};return d.cat==='armas'||!!d.dano};
const crEqEsc=e=>{const d=(e&&e.d)||{};return d.cat==='escudos'||d.armTipo==='Escudo'};
const crEqCrit=s=>String(s).replace(/(\d+)\s*d\s*(\d+)/gi,(m,n,c)=>(n*c)+' + '+n+'d'+c);   // regla de la mesa: máximo de los dados + la tirada
const crEqF=f=>f>0?'+'+f:f<0?'-'+(-f):'';
// CA sugerida (armadura + escudo + bonos) y ataque/daño de cada arma (competencia + Fue o Des + bonos), como en la ficha de los PJ
function crEqCalc(dat){dat=dat||{};const lst=(dat.equipo||[]).filter(e=>!e.pend),car=dat.car||{},pb=pbVD(dat.vd),m=k=>md(car[k]??10),B=(e,k)=>+(((e.d||{}).bon||{})[k])||0;
 let gA=0,gD=0,bca=0;const bdet=[];
 lst.forEach(e=>{if(!crEqArma(e)){gA+=B(e,'atk');gD+=B(e,'dmg')}const v=B(e,'ca');if(v){bca+=v;bdet.push(sgn(v)+' '+e.n)}});
 const arm=lst.find(e=>(e.d||{}).cat==='armaduras'),es=lst.find(e=>crEqEsc(e)&&e!==arm);
 let ca=null;
 if(arm||es||bca){let tot,det=[];const s=arm?String(arm.d.armCA||''):'',mm=/\d+/.exec(s);
  if(mm){tot=+mm[0];if(/des/i.test(s)){const x=m('des'),c=/m[aá]x\.?\s*(\d)/i.exec(s),lim=c?+c[1]:(arm.d.armTipo==='Media'?2:null);tot+=lim!=null?Math.min(x,lim):x}det.push(arm.n+' '+tot)}
  else{tot=10+m('des');det.push('10 + Des '+sgn(m('des')))}
  if(es){const v=+((/\d+/.exec(String(es.d.armCA||''))||[2])[0]);tot+=v;det.push('+'+v+' '+es.n)}
  tot+=bca;det.push(...bdet);ca={tot,det:det.join(' '),txt:[arm&&arm.n,es&&es.n].filter(Boolean).join(', ').toLowerCase()}}
 const armas=[];
 (dat.equipo||[]).forEach((e,i)=>{if(e.pend||!crEqArma(e))return;const d=e.d||{},pr=d.props||[],dist=d.tipoArma==='A distancia'||pr.includes('Distancia')||pr.includes('Munición');
  const k=e.k==='fue'||e.k==='des'?e.k:pr.includes('Sutil')?(m('des')>m('fue')?'des':'fue'):(dist?'des':'fue');
  const atk=m(k)+pb+B(e,'atk')+gA,fl=m(k)+B(e,'dmg')+gD,dice=d.dano||'',dmg=dice?dice+crEqF(fl):String(Math.max(0,fl));
  armas.push({i,n:e.n,k,atk,dmg,t:d.tipoDano||'',vers:d.versatil?d.versatil+crEqF(fl):'',cr:/\d+\s*d\s*\d+/.test(dmg)?crEqCrit(dmg):''})});
 return{ca,armas}}
// Sección "Equipo" de la ficha de una criatura. o.cb(k) = casillero de revelar · o.calc = con los números (DM) · o.oc = cuántos siguen ocultos
function crEqHtml(dat,o){o=o||{};dat=dat||{};const all=dat.equipo||[],cb=o.cb||(()=>''),Q='<span class="qq">???</span>';
 if(!all.some(e=>!e.pend)&&!o.oc)return '';
 const cc=o.calc?crEqCalc(dat):null;let h='<h4>Equipo</h4>';
 if(cc&&cc.ca)h+='<p><small>CA con este equipo: <b>'+cc.ca.tot+'</b> ('+esc(cc.ca.det)+')</small></p>';
 all.forEach((e,i)=>{if(e.pend)return;const a=cc&&cc.armas.find(x=>x.i==i),rs=resumenItem(e.d);
  h+='<div style="display:flex;gap:4px;align-items:flex-start">'+cb('equipo|'+e.n)+'<details class="cjd" style="flex:1"><summary><i>'+esc(e.n)+'</i>'+(e.q>1?' ×'+e.q:'')+
   (a?' <small>· '+sgn(a.atk)+' · '+esc(a.dmg)+(a.t?' '+esc(a.t):'')+'</small>':rs?' <small>· '+esc(rs)+'</small>':'')+'</summary>'+
   (a?'<p><small>Ataque '+sgn(a.atk)+' ('+(a.k=='des'?'Destreza':'Fuerza')+' + competencia) · Daño '+esc(a.dmg)+(a.t?' '+esc(a.t):'')+(a.vers?' · a dos manos '+esc(a.vers):'')+(a.cr?' · Crítico '+esc(a.cr):'')+'</small></p>':'')+
   tarjetaItem({nombre:e.n,descripcion:e.ds||'',rareza:e.r||'comun',imagen:e.img||'',datos:e.d||{},precio:null}).replace(/<p><b>(?:Ocupa|Mochila):<\/b>[^<]*<\/p>/g,'')+'</details></div>'});   // los lugares de mochila no aplican a criaturas
 if(o.oc)h+='<p>'+Q+(o.oc>1?' <small>(+'+(o.oc-1)+' más)</small>':'')+'</p>';
 return h}

/* ---- 👑 acciones legendarias en combate (Combate y Tablero, solo quien dirige). Sin SQL nuevo ----
   Lo gastado vive en combatientes.conj_usos: "leg" = {n: gastadas, e: vuelta en la que se gastaron}, "legg" = 1 si pelea en su guarida.
   La vuelta (legVta) sube sola cuando empieza el turno de la criatura: lo gastado en una vuelta anterior ya no cuenta. */
const LEGD={};   // id de criatura → {n, g, t: nombres de sus acciones} (se pide una vez por página; se renueva a los 60 s)
async function legCargar(cids){const l=[...new Set(cids)].filter(i=>i!=null&&!(LEGD[i]&&Date.now()-LEGD[i].ts<60000));if(!l.length)return false;
 const{data,error}=await sb.from('criaturas').select('id,leg:datos->leg,l:datos->legendarias,r:datos->rasgos').in('id',l);if(error)return false;
 l.forEach(i=>{LEGD[i]={ts:Date.now(),n:0,g:0,t:''}});
 (data||[]).forEach(x=>{const g=x.leg||{},a=Array.isArray(x.l)?x.l:[],n=+g.n||(a.length?3:0);LEGD[x.id]={ts:Date.now(),n,g:+g.g||0,t:a.map(e=>e&&e.n).filter(Boolean).join(' · '),...resLee(x.r)}});return true}
/* 🛡 Resistencia legendaria: "(3/día, o 4/día en la guarida)" → {r 3, rg 4}. Lo gastado va en conj_usos.rl y dura todo el combate */
function resLee(l){for(const e of Array.isArray(l)?l:[]){const n=e&&String(e.n||'')||'';if(!/resistencia legendaria|legendary resistance/i.test(n))continue;const m=n.match(/\d+/g)||String(e.t||'').match(/\d+(?=\s*(?:\/|veces|per))/g)||[3];return{r:+m[0],rg:/guarida|lair/i.test(n)&&m[1]?+m[1]:0}}return{r:0,rg:0}}
// las suyas más las que se le trajeron en este combate (combatientes.aj.mas, ajustar.js)
function legD(c){const d=c&&c.tipo!='pj'&&c.criatura_id!=null&&LEGD[c.criatura_id],m=((c||{}).aj||{}).mas;if(!d||!m)return d;const l=Array.isArray(m.legendarias)?m.legendarias:[],q=resLee(m.rasgos);
 return{...d,n:d.n||(l.length?+m.leg||3:0),t:[...new Set((d.t?d.t.split(' · '):[]).filter(n=>!l.some(e=>e.r&&cjNorm(e.r)==cjNorm(n))).concat(l.map(e=>e.n)))].join(' · '),...(q.r?q:{})}}
function resSt(c){const d=legD(c);if(!d||!d.r)return null;const u=c.conj_usos||{},mx=u.legg&&d.rg?d.rg:d.r;return{mx,q:Math.max(0,mx-(+u.rl||0))}}
const resBtns=(c,s)=>'<span class="legc" title="Resistencia legendaria: si falla una salvación, puede elegir salvar"><span style="white-space:nowrap">🛡 Resist. <b>'+s.q+'/'+s.mx+'</b></span> <span style="white-space:nowrap"><button type="button" style="padding:2px 9px;margin:0" onclick="resMover('+c.id+',1)"'+(s.q?'':' disabled')+' title="Gastar una">−</button><button type="button" style="padding:2px 9px;margin:0 0 0 3px" onclick="resMover('+c.id+',-1)"'+(s.q<s.mx?'':' disabled')+' title="Devolver una">+</button></span></span>';
async function resMover(id,dl){if(LEG_YA)return;LEG_YA=true;let err=null;
 try{const a=await sb.from('combatientes').select('conj_usos').eq('id',id).single();err=a.error;if(!err){const u={...(a.data.conj_usos||{})},n=Math.max(0,(+u.rl||0)+dl);if(n)u.rl=n;else delete u.rl;err=(await sb.from('combatientes').update({conj_usos:u}).eq('id',id)).error}if(!err)rtPing('combate')}
 catch(e){err=e}finally{LEG_YA=false}
 document.dispatchEvent(new CustomEvent('valdoria-leg',{detail:err?err.message:''}))}
const legOrd=(a,b)=>((b.ini||0)-(a.ini||0))||((b.dex||0)-(a.dex||0))||((a.tipo=='pj'?0:1)-(b.tipo=='pj'?0:1))||(a.id-b.id);   // el mismo orden que pasar_turno
function legVta(c,L,turno,ronda){const t=L.find(x=>x.id==turno);return !t||t.id==c.id||legOrd(c,t)<0?ronda:ronda-1}
// {mx, q: las que quedan, gua: en su guarida, puede: tiene usos de guarida} o null si no es legendaria
function legSt(c,L,turno,ronda){const d=legD(c);if(!d||!d.n)return null;
 const u=c.conj_usos||{},gua=!!(u.legg&&d.g),mx=gua?d.g:d.n,g=u.leg&&u.leg.e===legVta(c,L,turno,ronda)?+u.leg.n||0:0;return{mx,q:Math.max(0,mx-g),gua,puede:!!d.g,t:d.t}}
const legBtns=(c,s)=>'<span class="legc" title="'+esc('Acciones legendarias'+(s.t?': '+s.t:'')+'. Se recuperan solas al empezar su turno.')+'"><span style="white-space:nowrap">👑 <b>'+s.q+'/'+s.mx+'</b></span> <span style="white-space:nowrap"><button type="button" style="padding:2px 9px;margin:0" onclick="legMover('+c.id+',1)"'+(s.q?'':' disabled')+' title="Gastar una">−</button><button type="button" style="padding:2px 9px;margin:0 0 0 3px" onclick="legMover('+c.id+',-1)"'+(s.q<s.mx?'':' disabled')+' title="Devolver una">+</button></span></span>';
const legGua=(c,s)=>s.puede?' <label style="font-size:12px"><input type="checkbox"'+(s.gua?' checked':'')+' onchange="legMover('+c.id+',0,this.checked)"> 🏰 En su guarida</label>':'';
// recordatorio en el cartel del turno: las que todavía pueden usar una cuando termine este turno (de otro)
function legAviso(L,turno,ronda){const l=L.filter(c=>c.id!=turno&&c.hp>0&&!(Array.isArray(c.estados)?c.estados:[]).some(e=>e&&(e.k=='incapacitado'||(ESTINC[e.k]||[]).includes('incapacitado')))).map(c=>[c,legSt(c,L,turno,ronda)]).filter(x=>x[1]&&x[1].q);
 return l.length?'<div class="legav" style="margin-top:4px;font-size:13px">Al terminar este turno: '+l.map(([c,s])=>'<b>'+esc(c.alias||c.nombre)+'</b> '+legBtns(c,s)).join(' · ')+'</div>':''}
let LEG_YA=false;
// dl = 1 gasta, -1 devuelve; gua (opcional) = pelea o no en su guarida. Relee antes de escribir. Avisa con el evento valdoria-leg
async function legMover(id,dl,gua){if(LEG_YA)return;LEG_YA=true;let err=null;
 try{const[a,b]=await Promise.all([sb.from('combatientes').select('*'),sb.from('combate_estado').select('turno,ronda').eq('id',1).single()]);err=a.error||b.error;
  if(!err){const c=a.data.find(x=>x.id==id);if(!c)err={message:'Esa criatura ya no está en el combate.'};
   else{const u={...(c.conj_usos||{})};if(gua!==undefined){if(gua)u.legg=1;else delete u.legg}
    const s=legSt({...c,conj_usos:u},a.data,b.data.turno,b.data.ronda);
    if(s){const n=Math.max(0,Math.min(s.mx,s.mx-s.q+dl));if(n)u.leg={n,e:legVta(c,a.data,b.data.turno,b.data.ronda)};else delete u.leg;
     err=(await sb.from('combatientes').update({conj_usos:u}).eq('id',id)).error}}}
  if(!err)rtPing('combate')}
 catch(e){err=e}finally{LEG_YA=false}
 document.dispatchEvent(new CustomEvent('valdoria-leg',{detail:err?err.message:''}))}
