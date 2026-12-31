/* 💨 Acciones de criatura que piden una salvación (alientos, miradas, rugidos…): del texto de su ficha arma algo que el Tablero usa igual que un conjuro.
   Un solo global: ACCN. Usa LECTOR (conjuros.js) y aPies (comun.js). Lo cargan tablero.html y dm-criaturas.html.
   ACCN.lista(datos) → [{n, acn:1, g:'acciones'…, desc, sc, cd, ac:'a'|'b'|'r'|'', fr:'d'|'r'|'v', mx, rec (recarga desde ese número), lee (lo leído, con la forma de LECTOR.lee)…}] */
const ACCN=(()=>{
const sin=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const EST=[['encantado',/hechizad|encantad|charmed/],['agarrado',/agarrad|grappled/],['apresado',/apresad|restringid|inmovilizad|restrained/],['asustado',/asustad|atemorizad|frightened/],['aturdido',/aturdid|stunned/],['cegado',/cegad|\bcagado\b|blinded/],
 ['ensordecido',/ensordecid|deafened/],['envenenado',/envenenad|poisoned/],['inconsciente',/inconsciente|unconscious/],['paralizado',/paralizad|paralyzed/],['petrificado',/petrificad|petrified/],['incapacitado',/incapacitad|incapacitated/],['derribado',/derribad|\bpronad|\bprone\b/],
 ['agotado',/\b(?:suma|gana|sufre|recibe|obtiene|gains?)[^.]{0,25}?\b(?:nivel(?:es)? de (?:cansancio|agotamiento)|exhaustion)/]];
// 🩸 baja la vida máxima lo que dañó: {k tipo que cuenta ('' todo), cur quien pega se cura lo mismo}. Lo que va en dados cada 24 horas (Momia, Otyugh) no entra
const mxLee=s=>{const m=/(?:(?:puntos de (?:golpe|vida)|pg|vida) maxim[oa]s?|maximos? de (?:puntos de (?:golpe|vida)|pg))[^.]{0,60}?(?:reduc|reduz|disminu|baj)[^.]{0,40}?(?:cantidad|igual)[^.]{0,30}?dano(?: (?:de )?(acido|contundente|cortante|frio|fuego|fuerza|necrotico|perforante|psiquico|radiante|relampago|trueno|veneno))?/.exec(s);return m?{k:m[1]||'',cur:/recupera[^.]{0,30}(?:esa|la) misma cantidad/.test(s)}:null};
const FALLO=/(?:^|[\s•\-])(?:primer )?fallo ?:|on a fail|failure ?:/,CORTA=/segundo fallo ?:|second failure ?:|(?:^|[\s•])(?:fallo o )?exito ?:|success ?:/;
// el estado que deja al fallar: el primero que nombra; derribado queda para el final porque suele venir de regalo
function estado(t){const L=[];EST.forEach(([k,r])=>{const g=new RegExp(r.source,'g');let m;while(m=g.exec(t)){const a=t.slice(Math.max(0,m.index-40),m.index),q=t.slice(Math.max(0,t.lastIndexOf('.',m.index)+1),m.index);
  if(/inmun|ya est|\bsi (?:al |esta|sigue|tiene)|criaturas? $|\bno (?:puede|podra)/.test(a)||/^\s*(?:mientras|hasta que)\b[^,]*$/.test(q))continue;L.push({k,p:m.index});break}});
 L.sort((a,b)=>(a.k==='derribado')-(b.k==='derribado')||a.p-b.p);return L[0]||null}
function uno(n,txt,g,ex){
 const X=LECTOR.interno,{t,o}=X.texto(String(txt).replace(/des ?alvaci/gi,'de salvaci')),m=/salvacion(?:es)?,? (?:de |con |contra )?(?:una? )?(fuerza|destreza|constitucion|inteligencia|sabiduria|carisma)|\b(strength|dexterity|constitution|intelligence|wisdom|charisma) sav/.exec(t);
 const rev=[],nota=[];if(!m&&(!/salvacion/.test(t)||/\blanz[a-z]* |conjuro/.test(t)))return null;   // "lanza Dormir (CD de salvación de conjuros 12)" es un conjuro
 const p=m?m.index:t.indexOf('salvacion'),de=t.slice(p),an=t.slice(0,p),cd=/\bcd ?(?:de )?:? ?(\d{1,2})(?!\d)/.exec(de.slice(0,90))||/\bcd ?(\d{1,2})(?!\d)/.exec(an.slice(-60))||/\b(?:cd|dc) ?:? ?(\d{1,2})/.exec(de);
 // la que hace la propia criatura (Fortaleza de los no muertos) no es de esto
 if(/^[^.]{0,80}\bcd ?5 ?(?:mas|\+)/.test(de)||/^salvacion[^.]{0,60}ventaja/.test(de)||/ventaja en las? (?:tiradas? de )?$/.test(an))return null;
 const sc=m?(m[1]?m[1].slice(0,3):{strength:'fue',dexterity:'des',constitution:'con',intelligence:'int',wisdom:'sab',charisma:'car'}[m[2]]):'con';
 if(!m)rev.push('no encontré de qué característica es la salvación');if(!cd)rev.push('no encontré la CD');else if(+cd[1]<8)rev.push('la CD '+cd[1]+' parece mal copiada');
 // partes: antes del fallo (a quién) · el fallo · lo que sigue
 const f=FALLO.exec(de);let pre,mal,res='';if(f){pre=de.slice(0,f.index);const r=de.slice(f.index+f[0].length),c=CORTA.exec(r);mal=c?r.slice(0,c.index):r;res=c?r.slice(c.index):''}
 else{const c=/\. /.exec(de);pre=an.split('. ').pop()+' '+de;mal=de;res=de;if(c)nota.push('El texto es del formato viejo: revisá el daño y el estado.')}
 const atq=/(?:ataque|attack)[^.]{0,60}\+ ?\d/.test(an);
 mal=mal.replace(/\b\d+ ?\((\d+d\d+(?: ?[+-] ?\d+)?) ?\)/g,'$1');   // sin el promedio: "10 (3d6)" → "3d6"
 // área
 let ar=null,F=X.frases(pre);const A=F.length?X.areas(pre,pre,F,null):null;
 if(A&&(A.m!=='radio'||!/, (?:una criatura|un humanoide)/.test(pre)))ar=A;
 const cr='(?:criaturas?|enemig[oa]s?|humanoides?|gigantes?|objetivos?)',al=new RegExp('(?:tod[oa]s? (?:l[oa]s )?|cada |cualquier )'+cr+'[^.]{0,90}?a (?:menos de )?(\\d+) pies').exec(pre),emi=/emanacion/.test(pre);
 if(ar)ar={m:ar.m,L:ar.L,W:ar.W||5,em:ar.m==='radio'&&(!!ar.em||emi),...(ar.H!=null?{H:ar.H}:{})};else if(al&&!/de un punto|de ese punto/.test(pre))ar={m:'radio',L:+al[1],W:5,em:true};
 if(!ar){const c=/\bcubo [^.]{0,30}?(\d+) pies/.exec(an);if(c)ar={m:'cubo',L:+c[1],W:5,em:false}}
 if(!ar&&/tod[oa]s las criaturas|cada criatura/.test(pre))nota.push('Afecta a varias: tocá en el mapa a cada una.');
 // daño, mitad y estado
 // lo que se lee al atacar: desde "Si el objetivo es…" (la condición) hasta el final
 const fq=/(?:acierto|impacto|hit)[^.]*\.\s*([^]*)/i.exec(String(txt)),fl=atq&&fq?fq[1].replace(/\s+/g,' ').trim():'';
 let G=[];{const z=X.frases(mal);if(z.length)G=X.grupos(mal,z).filter(x=>!x.cura&&!/\b(?:perdera|principio|comienzo|inicio) (?:de|del) (?:cada|sus)|cada uno de sus turnos/.test((z[x.n]||{s:''}).s.slice(0,Math.max(0,x.p-(z[x.n]||{i:0}).i))))}
 let dS=G.find(x=>!/\brest(?:a|ara)\b[^.]{0,15}$/.test(mal.slice(Math.max(0,x.p-20),x.p)))||null;if(dS&&/al (?:principio|comienzo|inicio|final) de cada|\btirar? 1d/.test((X.frases(mal)[dS.n]||{s:''}).s))dS=null;
 const e=estado(mal),mi=!!dS&&/mitad/.test(res||mal),ef=e?mal.slice(mal.lastIndexOf('.',e.p)+1).split('.')[0]:'',tod=mal;
 let er=null;if(e){if(/hasta el (?:final|principio|comienzo|inicio) (?:de su|del|de l[oa]s?|de el)? ?(?:siguiente |proximo )?turno/.test(ef)||/(?:este efecto|la condicion|el estado)[^.]{0,20} (?:durara|dura) hasta el final de su siguiente turno/.test(tod))er=1;else if(/(?:durante|tras|despues de) (?:1|un) minuto/.test(tod+res))er=10}
 const dos=/segundo fallo|second failure/.test(de),rp=!!e&&!dos&&(/(?:repit|repet)[a-z]* la (?:tirada|salvacion)[^.]{0,40}(?:al )?(?:final|principio) de cada/.test(tod+res)||/salvacion al final de cada uno de sus turnos/.test(tod+res));
 if(rp&&er===1)er=null;
 if(e&&e.k==='agarrado')er=null;
 // segundo fallo: en qué se convierte el estado si vuelve a fallar al final de su próximo turno
 let seg=null;if(dos&&e){const q=/(?:segundo fallo|second failure) ?:?/.exec(de),z=de.slice(q.index+q[0].length).split(/(?:fallo o )?exito ?:|success ?:/)[0],k=estado(z);
  if(k&&k.k!==e.k)seg={k:k.k,r:/(?:1|un) minuto|1 minute/.test(z)?10:null,p:/(?:repit|repet)[a-z]* la (?:tirada|salvacion)[^.]{0,40}final de cada/.test(z)}}
 if(dos&&!seg)nota.push('Tiene un segundo fallo que no pude leer: ponelo vos con 🩹 Estados (el texto está abajo).');
 if(seg)er=null;if(seg&&/sufre dano|recibe dano/.test(res+de))nota.push('El segundo estado también termina si sufre daño o lo despiertan: sacalo vos.');
 if(atq)nota.push('Va después de pegar: si atacás con ⚔ Atacar se abre sola al descontar el daño.');
 // 🔥 auras y zonas: quien empieza, termina o entra
 const si=/que (?:empiece|comience|empiecen|comiencen|empieza|comienza|inicie)n? su turno/.test(pre),sf=/(?:que |o )(?:termine|acabe|finalice)n? su turno/.test(pre),se=/que entre[^.]{0,30}(?:area|emanacion|alli|zona|cubo|ella|el)\b/.test(pre),sig=!!ar&&(si||sf||se),mv=sig&&ar.m==='radio'&&!!ar.em;
 if(sig)nota.push((mv?'Es un aura: queda puesta y lo acompaña.':'La zona queda puesta.')+' Salva quien '+[se?'entre':'',si?'empiece su turno ahí':'',sf?'termine su turno ahí':''].filter(Boolean).join(' o ')+', no los que están ahora.');
 else if(si)nota.push('Se usa cuando alguien empieza su turno ahí: dejá solo a quien corresponda.');
 // 🫸 empujar o atraer a quien falla
 let emp=null;{const h=/(?:arrastrad|atraid)[^.]{0,40}?(\d+) pies/.exec(mal),p=/empujad[^.]{0,30}?(\d+) pies/.exec(mal);if(h)emp={n:+h[1],h:true};else if(p)emp={n:+p[1]}}
 // 🌟 lo que sigue doliendo o no deja curarse
 let ef2=null,len=false;{const t2=porTurno(mal+(dos?'':'. '+res.split(/(?:fallo o )?exito ?:/)[0])),nc=NC.test(mal),du=nc?dura((mal.match(new RegExp('[^.]*'+NC.source+'[^.]*'))||[''])[0])||(er===1?{t:'fin',r:1,o:'t'}:null):null;
  if(t2||nc)ef2={q:'f',v4:1,d:t2?{}:du||{},f:()=>({...(t2?{td:e&&['agarrado','apresado','envenenado'].includes(e.k)?{...t2,k:e.k}:t2}:{}),...(nc?{nc:1}:{})})}}
 // 🐌 ralentizar y 💪 debilitar (los alientos de los dragones de cobre y de oro): velocidad a la mitad, sin reacciones, Fuerza con desventaja y menos daño
 if(!dos){const lt=/velocidad[^.]{0,25}(?:reduc|disminu)[^.]{0,20}\bmitad/.test(mal),nr=/\bno (?:podra|puede)[^.]{0,25}\breacciones/.test(mal),un=/una accion o (?:bien )?una accion (?:bonus|adicional|extra)/.test(mal),df=/desventaja en (?:las|todas las) (?:pruebas|tiradas)[^.]{0,40}\b(?:basadas en|de) (?:la )?fuerza/.test(mal),md=/\brest(?:a|ara) (\d+d\d+) a (?:sus|las|todas sus) tiradas de dano/.exec(mal),du=dura(mal),rr=/(?:repit|repet)[a-z]* la (?:tirada|salvacion)[^.]{0,40}final de cada/.test(tod+res),uno=/(?:durante|tras|despues de) (?:1|un) minuto/.test(tod+res);
  if((lt||nr||df||md)&&(du||rr||uno)){const f0=ef2&&ef2.f;len=!/\btir[a-z]* (?:1|un) ?d\d/.test(mal);const x=[nr?'Sin reacciones':'',un?'en su turno, acción o adicional, no las dos':'',df&&md?'también sus ataques con Fuerza van con desventaja':''].filter(Boolean).join('; ');
   ef2={q:'f',v4:1,rp:rr,d:du&&!rr?du:{t:'fin',r:10,o:'t',mn:1},f:()=>({...(f0?f0():{}),...(lt?{vx:.5}:{}),...(df?{cm:{fue:'d'},sm:{fue:'d'}}:{}),...(md?{dd:'-'+md[1]}:{}),...(x?{x:x[0].toUpperCase()+x.slice(1)}:{})})}}}
 if(/explota (?:al|cuando) (?:morir|muere)/.test(an))nota.push('Se usa cuando muere.');
 if(o)rev.push('un dado estaba mal copiado: revisalo');const mxv=mxLee(mal);if(!dS&&!e&&!len&&!mxv)rev.push('no encontré daño ni estado: el efecto resolvelo con el texto');
 if(dS&&dS.c.some(x=>!x.t)&&!dS.c.some(x=>x.t)&&/tipo elegido/.test(mal))nota.push('El tipo de daño lo elegís vos.');
 return{n:String(n).trim(),acn:1,g,mu:/explota (?:al|cuando) (?:morir|muer)|(?:al morir|cuando muer[ea]|cuando cae a 0 pg)[^.]{0,30}(?:explota|estalla)/.test(an),mal:fl,desc:String(txt).trim(),nv:0,sc,cd:cd?clampCd(+cd[1]):12,atq,...ex,
  lee:{ar,at:false,sc,dS,dA:null,mi,es:e?e.k:'',er,rp,e:sig&&se,i:sig&&si,f:sig&&sf,noi:sig,mv,ld:/enemig/.test(pre)?'e':'t',emp,ef:ef2,yo:mv||!!emp,mxv,dif:!mv&&!!ar&&/terreno dificil/.test(an+pre)||false,ray:null,aq:null,ot:'',ea:'',eu:'',vam:false,nota,rev,sup:'',t:'',auto:true,ap:null,seg,enem:/enemig/.test(pre)}}}
const clampCd=n=>Math.max(1,Math.min(30,n));
const AC={acciones:'a',adicionales:'b',reacciones:'r',legendarias:'',rasgos:''},TIT={acciones:'Acciones',adicionales:'Acciones adicionales',reacciones:'Reacciones',legendarias:'👑 Legendarias',rasgos:'Rasgos'};
function leer(d){const L=[],ya={};
 ['acciones','adicionales','reacciones','legendarias','rasgos'].forEach(g=>(Array.isArray(d[g])?d[g]:[]).forEach(x=>{if(!x||cjLz(x.n)||!/salvaci|saving throw/i.test(String(x.t||'').replace(/des ?alvaci/gi,'de salvaci'))||!/\b(?:CD|DC)\b/i.test(x.t))return;
  const nn=String(x.n||'Acción'),cab=sin(nn),r=/(?:recarga|recharge) ?:? ?(\d)/.exec(cab),dia=/(\d+) ?(?:\/|al|por|veces al) ?dia/.exec(cab),cu=/(?:cuesta|costs?) (\d)/.exec(cab),nom=nn.replace(/\s*\((?:[^)]*(?:recarga|recharge|\/ ?d[ií]a|al d[ií]a|cuesta|costs?)[^)]*)\)/i,'').replace(/[\s:.]+$/,'')||nn;
  const ex={ac:AC[g],fr:r?'r':dia?'d':'v',mx:dia?+dia[1]:1,rec:r?clampR(+r[1]):null,leg:g==='legendarias'?cu?+cu[1]:1:0,uso:nom.slice(0,40)};
  // "1: Rayo paralizante. Tirada de salvación… 2: …": cada rayo por separado (el DM elige o tira cuál)
  const P=[...String(x.t).matchAll(/(?:^|[\s•\-])(\d{1,2}) ?[:.] ?([A-ZÁÉÍÓÚÑ][^.:]{3,45}?) ?[.:] /g)].filter(m=>/rayo|ray\b|aliento|breath|mirada/i.test(m[2]));
  const pon=(n,t)=>{let e=null;try{e=uno(n,t,g,ex)}catch(z){console.warn('acción',n,z)}if(!e)return;let k=e.n,i=2;while(ya[k.toLowerCase()])k=e.n+' '+i++;ya[k.toLowerCase()]=1;e.n=k;L.push(e)};
  if(P.length>1)P.forEach((m,i)=>pon((m[1]+' '+m[2]).slice(0,40),x.t.slice(m.index,P[i+1]?P[i+1].index:undefined)));else pon(nom.slice(0,40),x.t)}));

 ['acciones','adicionales'].forEach(g=>(Array.isArray(d[g])?d[g]:[]).forEach(x=>{if(!x||cjLz(x.n))return;const t=LECTOR.interno.texto(String(x.t||'')).t.replace(/\b\d+ ?\((\d+d\d+(?: ?[+-] ?\d+)?) ?\)/g,'$1');if(/salvacion|ataque (?:cuerpo|a distancia)/.test(t))return;
  const c=/(?:recuper|gana|obtien)[a-z]*[^.]{0,40}?(\d+d\d+(?: ?\+ ?\d+)?)[^.]{0,12}?(?:puntos de (?:golpe|vida)|pg)( temporales)?/.exec(t);if(!c||ya[sin(x.n)])return;const nn=String(x.n),dia=/(\d+) ?(?:\/|al|por) ?dia/.exec(sin(nn)),re=/(?:recarga|recharge) ?:? ?(\d)/.exec(sin(nn)),nom=nn.replace(/\s*\(.*/,'').slice(0,40),k=c[2]?'temp':'cura',G={...LECTOR.grupo(c[1],''),cura:true},me=!/(?:otra?|una?) (?:criatura|objetivo|aliad)|toca|aliado|\bo una criatura/.test(t),al=/(\d+) pies/.exec(t);
  L.push({n:nom,acn:1,g,desc:String(x.t).trim(),nv:0,sc:null,cd:null,ac:AC[g],fr:re?'r':dia?'d':'v',mx:dia?+dia[1]:1,rec:re?clampR(+re[1]):null,leg:0,uso:nom,lee:{ar:null,at:false,sc:null,dS:null,dA:G,mi:false,es:'',er:null,rp:false,e:false,i:false,f:false,mv:false,ld:'t',ray:null,aq:null,ot:'',ea:'',eu:'',vam:false,nota:[],rev:[],sup:'',t:'',auto:true,al:'',ap:{k,g:G,me,al:al?+al[1]:5,n:1,tot:0,q:[]}}})}));
 return L}
/* 🩹 lo que hace un ataque al pegar, además del daño y sin salvación (setup_habilidades): {es [{k, t talla máxima, d duración, si condición}], emp {n, h hacia, t, si}, ef efecto 🌟, d su duración, tmp|vam con el daño, nota[]}
   duración como en 🌟: {t:'ini'|'fin', r:1, o:'q' el turno de quien ataca | 't' el del objetivo} */
const DUR=/hasta el (final|principio|comienzo|inicio) (de su|del) (?:siguiente |proximo )?turno(?: (?:del?|de la) (?!objetivo|criatura))?/;
function dura(s){const m=DUR.exec(s);if(!m)return null;return{t:m[1]==='final'?'fin':'ini',r:1,o:m[2]==='de su'||!/turno (?:del?|de la) (?!objetivo|criatura)/.test(m[0]+s.slice(m.index+m[0].length,m.index+m[0].length+12))?'t':'q'}}
const talla=s=>/enorme o (?:mas peque|menor)/.test(s)?5:/grande o (?:mas peque|menor)/.test(s)?4:/median[oa] o (?:mas peque|menor)/.test(s)?3:6;
// daño que se repite en cada turno del que lo sufre: {d, t, w}
function porTurno(t){for(const s of t.split(/\. |\n/)){const q=/(principio|comienzo|inicio|final) de cada (?:uno de sus turnos|turno suyo|turno del objetivo)/.exec(s);if(!q||/salvacion/.test(s))continue;const g=/(\d+d\d+)(?: ?([+-]) ?(\d+))?[^.]{0,40}/.exec(s);if(!g||/recupera|\bpg temporales/.test(s))continue;
  const p=/(acido|contundente|cortante|frio|fuego|fuerza|necrotico|perforante|psiquico|radiante|relampago|trueno|veneno)/.exec(g[0]),T={acido:'ácido',frio:'frío',necrotico:'necrótico',psiquico:'psíquico',relampago:'relámpago'};return{d:g[1]+(g[2]?g[2]+g[3]:''),t:p?T[p[1]]||p[1]:'',w:q[1]==='final'?'f':'i'}}return null}
const NC=/no (?:(?:podra|puede) recuperar|recupera) (?:puntos de golpe|pg|puntos de vida)/;
function golpe(txt){const t0=LECTOR.interno.texto(String(txt||'')).t,h=/\b(?:acierto|impacto|hit)\b(?: o fallo)? ?:? ?([^]*)/.exec(t0);if(!h||/salvacion/.test(h[1]))return null;
 const t=h[1].replace(/\b\d+ ?\((\d+d\d+(?: ?[+-] ?\d+)?) ?\)/g,'$1').split(/ acciones bonus /)[0],R={es:[],emp:null,ef:{},d:null,nota:[]},ya={};
 if(/una condicion determinada por una tirada de 1d4/.test(t)){R.ef=null;R.rnd=['encantado','asustado','envenenado','incapacitado'];R.d={t:'ini',r:1,o:'q'};return R}
 let tl=6,ce=null;t.split(/\. |; /).forEach(s=>{const z=talla(s);if(z<6)tl=z;const mov=/(?:movi[o]|recorre|recorrio)[^,]{0,25}(\d+) pies/.exec(s)||/\d+\+? pies en linea recta hacia (?:el|ella|el objetivo) (?:justo|inmediatamente)/.exec(s),cero=/reduce a 0|a 0 (?:los|sus) puntos/.test(s),ven=/tenia ventaja en la tirada|con ventaja/.test(s);
   if(cero)ce=true;const si=mov?'si vino corriendo en línea recta':cero||ce&&/^mientras/.test(s.trim())?'si lo dejó en 0':ven?'si atacó con ventaja':'',du=dura(s),mien=/^\s*(?:mientras|hasta que termine)/.test(s);
   if(/tentaculo se puede|danar el/.test(s))return;
   EST.forEach(([k,r])=>{const g=new RegExp(r.source,'g');let m;while(m=g.exec(s)){const a=s.slice(Math.max(0,m.index-38),m.index),q=s.slice(Math.max(0,m.index-60),m.index);
     if(ya[k]||/inmun|ya est|\bno (?:puede|podra)|soltara a una criatura|criaturas? $/.test(a)||mien&&/^\s*mientras (?:el objetivo |la criatura )?(?:este|esta|tenga)[^,]*$/.test(s.slice(0,m.index))||/si (?:el|la) [a-z ]+ tiene $/.test(q)||/si [^,]{0,30}(?:tiene|esta) $/.test(q))continue;
     ya[k]=1;R.es.push({k,t:tl,d:['agarrado','apresado','derribado'].includes(k)&&!du?null:du,si});break}});
   let e=/(?:atra[ei][a-z]*|arrastr[a-z]*)[^.]{0,40}?(\d+) pies/.exec(s);if(e)R.emp={n:+e[1],h:true,t:tl,si};
   else if(e=/empuj[a-z]*[^.]{0,30}?(\d+) pies/.exec(s))R.emp={n:+e[1],h:false,t:tl,si};
   else if(e=/(?:lo mueve|mueve al objetivo)[^.]{0,15}?(\d+) pies[^.]*(?:hacia si|alejandolo)/.exec(s)){R.emp={n:+e[1],h:true,t:tl,si,dos:true}}
   const pon=(k,v)=>{R.ef[k]=v;if(du)R.d=du};
   if(NC.test(s))pon('nc',1);if(e=/velocidad(?: del objetivo)? (?:se reduc[a-z]*|disminuye|baja) (?:en )?(\d+) pies/.exec(s))pon('vel',-e[1]);
   if(/desventaja en (?:las tiradas de ataque|la proxima tirada de ataque|su siguiente tirada de ataque)/.test(s)&&!/uno de los siguientes/.test(t)){pon('am','d');if(/proxima|siguiente tirada/.test(s))R.ef.una=1}
   if(/siguiente tirada de ataque realizada contra el objetivo[^.]*ventaja/.test(s)){pon('vm','v');R.ef.una=1}
   if(/gana puntos de golpe temporales iguales al dano|obtiene[^.]*temporales[^.]*igual/.test(s))R.tmp=true;if(/recupera[^.]*(?:igual|mitad)[^.]*dano/.test(s))R.vam=/mitad/.test(s)?.5:1});
 if(/velocidad del objetivo (?:baja|se reduce) a 0/.test(t)){R.ef.vel=-60;R.d=R.d||dura(t)}if(/criatura[^.]*(?:empezara|empieza|comienza) a arder/.test(t)){R.ef.td={d:'1d4',t:'fuego',w:'i'};R.ef.x='Arde: se apaga con una Acción o agua'}
 const p=porTurno(t);if(p){const k=(R.es.find(x=>x.k==='agarrado')||R.es.find(x=>x.k==='apresado')||R.es.find(x=>x.k==='envenenado')||{}).k;R.ef.td=k?{...p,k}:p}
 // agarrado y, "mientras dure", otro estado: se cortan juntos
 R.mx=mxLee(t);if(/maldit[oa]|fuerza del objetivo se reduce/.test(t)||!R.mx&&/maximos? (?:del objetivo )?se reduce/.test(t))R.nota.push('Tiene un efecto más que resolvés con el texto.');if(/uno de los siguientes efectos/.test(t))R.nota.push('Elegí uno de sus efectos con el texto.');
 if(!R.d&&R.ef.nc){const x=R.es.find(x=>x.d);if(x)R.d=x.d}
 if(!Object.keys(R.ef).length)R.ef=null;return R.es.length||R.emp||R.ef||R.tmp||R.vam||R.mx||R.nota.length?R:null}
/* rasgos que cambian una tirada o pasan solos en su turno: {man ventaja con un aliado al lado, fre contra heridos, mal maltrecho, bor lo atacan con desventaja, aut aura de autoridad, eva evasión, reg {n, g, sin}, au [{n, g, t, L, w}]} */
const CR2=new WeakMap();
function rasgos(d){if(!d||typeof d!=='object')return{au:[]};if(CR2.has(d))return CR2.get(d);const R={au:[]};
 try{(Array.isArray(d.rasgos)?d.rasgos:[]).forEach(x=>{if(!x)return;const n=sin(x.n),t=LECTOR.interno.texto(String(x.t||'')).t.replace(/\b\d+ ?\((\d+d\d+(?: ?[+-] ?\d+)?) ?\)/g,'$1');let m;
  if(/ventaja en (?:las|una|sus)? ?tiradas? de ataque|ventaja al atacar/.test(t)&&/aliad/.test(t)&&/5 pies/.test(t)&&!/emanacion/.test(t))R.man=x.n;
  if(/ventaja en las tiradas de ataque contra cualquier criatura que no tenga todos/.test(t))R.fre=x.n;
  if(/mientras este maltrech[^.]*ventaja en las tiradas de ataque|ventaja en las tiradas de ataque[^.]*mientras este maltrech/.test(t))R.mal=x.n;
  if(/tiradas de ataque contra (?:el|la) [^.]{0,40}(?:tienen|haran con|se hacen con|con) desventaja/.test(t))R.bor=x.n;
  if(/emanacion de 10 pies[^.]*aliad[^.]*ventaja en las tiradas de ataque/.test(t))R.aut=x.n;
  if(/^evasion/.test(n))R.eva=x.n;
  if((m=/recupera (\d+)(d\d+)?[^.]{0,30}(?:principio|comienzo|inicio) de (?:cada|sus|su)/.exec(t))&&!m[2]){const p=(/(?:recib|sufr)[^.]*dano (?:de |por )?([^.]*)/.exec(t)||[])[1]||'';R.reg={n:x.n,g:+m[1],x:String(x.t).replace(/\s+/g,' '),no:tdDe(p),lev:/(?:solo|unicamente) (?:se )?(?:muere|morira|destruye|destruira|es destruid|sera destruid)[^.]*(?:empieza|comienza) su turno con [0o] /.test(t)}}
  // al llegar a 0 puede quedar en 1 (Fortaleza de los no muertos): b = la CD es b + el daño; rad y cri = cuándo no hay salvación. Quién lo tiene lo decide caer_tipo (setup_aguante.sql): si cambia una, cambiar la otra
  if(!R.agu&&/(?:reduc|reduz|dej|baj|lleg|cae|caig)[^.]* [0o] /.test(t)&&/(?:queda|pasa a|pasara a|tiene|tendra|conserva|mantiene)[^.]{0,40} 1 (?:punto|pg|pv|hp)/.test(t)&&!/puntos de (?:golpe|vida) (?:del objetivo|de la victima)/.test(t)){const b=/(?:cd|dc) (\d+) ?(?:mas|\+) ?(?:el )?dano/.exec(t);R.agu={n:x.n,x:String(x.t).replace(/\s+/g,' '),b:b?+b[1]:null,rad:/radiante/.test(t),cri:/critico/.test(t)}}
  if(!/salvacion/.test(t)&&(m=/(final|principio|comienzo|inicio) de cada (?:uno de los turnos|turno) del?[^.]*emanacion de (\d+) pies[^.]*?(\d+d\d+(?: ?\+ ?\d+)?)[^.]{0,25}/.exec(t))){const p=/(acido|frio|fuego|necrotico|radiante|relampago|trueno|veneno|psiquico)/.exec(m[0]);R.au.push({n:x.n,L:+m[2],g:m[3].replace(/ /g,''),t:p?p[1]:'',w:m[1]==='final'?'f':'i'})}})
  // reacción que sube la CA contra un golpe (Parada, Contraataque) y cuántos ataques hace con Ataque múltiple
  ;(Array.isArray(d.reacciones)?d.reacciones:[]).forEach(x=>{if(!x||R.par)return;const t=sin(String(x.t||'').replace(/\s+/g,' ')),m=/(?:suma|anade|adds?) (\d+) ?(?:a|to) (?:su|its) (?:ca|ac)\b/.exec(t);if(m)R.par={n:x.n,v:+m[1],m:/cuerpo a cuerpo|melee/.test(t),x:/si falla,/.test(t)?String(x.t).replace(/\s+/g,' ').replace(/^.*?(?=si falla,)/i,''):''}});
  (Array.isArray(d.acciones)?d.acciones:[]).concat(Array.isArray(d.rasgos)?d.rasgos:[]).forEach(x=>{if(!x||R.mul||!/^(ataques? multiples?|multiataque|multiattack)/.test(sin(x.n)))return;R.mul={n:cuantos(x.t),t:String(x.t||'').replace(/\s+/g,' ').trim()}})}catch(x){console.warn('rasgos',x)}
 CR2.set(d,R);return R}
// "dos ataques con sus garras y uno con su aguijón" → 3 (0 = no se sabe, p. ej. uno por cabeza)
const NUM={un:1,una:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6};
function cuantos(x){const t=sin(String(x||'').replace(/\s+/g,' ')).split(/[.;]| o (?:bien|realiza|hace|usa)| en (?:vez|lugar) de| o (?:un|dos|tres|cuatro) (?:ataques|si )/)[0],N='(una?|uno|dos|tres|cuatro|cinco|seis)';if(/por cada/.test(t))return 0;let n=0;
 for(const m of t.matchAll(new RegExp('\\b'+N+' (?:att?aques?\\b|ve(?:z|ces)\\b)','g')))n+=NUM[m[1]];for(const m of t.matchAll(new RegExp('\\by '+N+' (?:con|de)\\b','g')))n+=NUM[m[1]];return n}
const clampR=n=>Math.max(2,Math.min(6,n));
const C=new WeakMap();
function lista(d){if(!d||typeof d!=='object')return[];if(!C.has(d)){let L=[];try{L=leer(d)}catch(x){console.warn('acciones',x)}C.set(d,L)}return C.get(d)}
/* ⚔ el ataque escrito en una acción: {n, a, d, t, ps, va, al…} o null. Lo usan el Tablero (⚔ Atacar) y partes.js */
/* lo que cambia el daño según el momento: "o 5 (1d4 + 3) … si el enjambre está maltrecho" (en: reemplaza al primer dado) y "más 2 (1d4) … si tenía ventaja" (se suma).
   Se saca del texto antes de leer el resto, así no se pierde lo que sigue ("… , más 10 (3d6) de veneno"). c = mal maltrecho · ven ventaja · aga lo tiene agarrado */
const VAC=[['mal',/maltrech|ensangrentad|bloodied/i,'está maltrecho'],['ven',/ventaja|advantage/i,'ataca con ventaja'],['aga',/agarrad|grappl/i,'lo tiene agarrado']];
function atVar(hit){const va=[],s=hit.replace(/,?\s*(?<!\p{L})(o|u|más|mas|plus|or)\s+\d+\s*\(\s*(\d+d\d+(?:\s*[+-]\s*\d+)?)\s*\)?\s*((?:puntos? )?(?:de )?da[ñn]o[^,.;]*?)\s+(?:si|if)\s+([^,.;]+)/giu,(z,k,d,t,c)=>{const q=VAC.find(x=>x[1].test(c));if(!q)return z;va.push({c:q[0],d:d.replace(/\s+/g,''),t:tdN(tdDe(t)[0]||''),en:/^(?:o|u|or)$/i.test(k)});return''});return{s,va}}
// acciones escritas en la ficha de la criatura: "Mordisco: … +5 … alcance 5 pies … Impacto: 10 (2d6 + 3) de daño perforante"
// dados mal copiados de un libro escaneado: "14 (2410 + 3)" es 2d10 + 3; se corrige solo si el promedio escrito lo confirma
const atOcr=t=>t.replace(/(\d+)\s*\(\s*(\d{1,2}?)[4a](4|6|8|10|12|20)\s*([+-]\s*\d+)?\s*\)/g,(z,p,n,c,k)=>Math.floor(n*(+c+1)/2)+(k?+k.replace(/\s+/g,''):0)===+p?p+' ('+n+'d'+c+(k?' '+k:'')+')':z);
const RXO=/(?<!\p{L})(?:o|or|u)(?!\p{L})/iu,RXY=/(?<!\p{L})(?:más|mas|plus|y|and)(?!\p{L})/iu;   // con \b la "ñ" de "daño" cortaba la palabra y la "o" contaba como "o"
function atAccion(e){const t=atOcr(aPies(String(e.t||'')).replace(/[−–]/g,'-')),a=/(?:ataque|attack)[^.]{0,60}?([+-]\s*\d+)|([+-]\s*\d+)\s*(?:al ataque|para golpear|para impactar|a impactar|to hit)/i.exec(t);if(!a)return null;
 const ih=/(?:impacto|acierto|al impactar|si impacta|hit)\s*:?/i.exec(t.slice(a.index)),hit0=ih?t.slice(a.index+ih.index+ih[0].length):t.slice(a.index+a[0].length),{s:hit,va}=atVar(hit0),fj=/^[^(\d]{0,12}(\d+)\s+(?:puntos? )?(?:de )?da[ñn]o[^.;(\d]{0,30}(?:más|mas|plus)\s+\d+\s*\(\s*\d+d/i.exec(hit),rx=/(\d*d\d+)((?:\s*[+-]\s*\d+(?!\d*\s*d\d))?)/gi;let m,x='',fin=0,ti='';const ps=[];
 while((m=rx.exec(hit))){if(x){const en=hit.slice(fin,m.index);if(/[.;]/.test(en.replace(/\d\.\d/g,''))||RXO.test(en)||!RXY.test(en)||/salvaci|saving/i.test(en))break;
   if(!/da[ñn]o|damage|veneno|fuego|fr[ií]o|[aá]cido|rel[aá]mpago|trueno|necr[oó]tico|radiante|ps[ií]quico/i.test(hit.slice(m.index+m[0].length).split(/[.;,]/)[0].slice(0,40)))break;   // "y su Fuerza baja 1d4" no es daño
   if(/(?<!\p{L})(?:si|if)(?!\p{L})/iu.test(en+hit.slice(m.index).split(/[.;]/)[0]))break}   // "más 1d4 si atacó con ventaja": no va siempre
  x+=(x?' + ':'')+m[1]+m[2].replace(/\s+/g,'');fin=m.index+m[0].length;if(!ti){const q=/(contundente|cortante|perforante|fuego|fr[ií]o|[aá]cido|veneno|rel[aá]mpago|trueno|necr[oó]tico|radiante|ps[ií]quico|fuerza)/i.exec(hit.slice(fin,fin+50));ti=q?q[1].toLowerCase():''}
  ps.push({d:(m[1]+m[2]).replace(/\s+/g,''),t:tdN(tdDe(hit.slice(fin,fin+45).split(/\d/)[0])[0]||tdDe(ti)[0]||'')})}
 if(x&&fj){x+='+'+fj[1];ps[0].d+='+'+fj[1]}   // "1 de daño perforante más 2 (1d4) de veneno"
 if(!x){const q=/(\d+)\s*(?:puntos? )?de da[ñn]o/i.exec(hit);x=q?q[1]:'';if(q){const k=tdDe(hit.slice(q.index,q.index+45).split(/[,.;]/)[0])[0];ti=k?tdN(k):''}}
 const al=/(?:alcance|reach|rango|range|distancia)\s*(?:de\s*)?:?\s*(\d+(?:\s*\/\s*\d+)?)/gi,as=[];let z;while((z=al.exec(t)))as.push(z[1]);
 let lar=as.find(s=>/\//.test(s));const cor=as.find(s=>!/\//.test(s)),dist=/a distancia|ranged/i.test(t),cc=/cuerpo a cuerpo|melee/i.test(t)||!dist;
 // "cuerpo a cuerpo o a distancia … alcance 5 pies o 20/60 pies" (o "o 120 pies", "o alcance 20 pies/60 pies", "o 9/36" en metros sin decirlo): el segundo alcance es el de tiro. Solo se mira antes del Impacto
 if(cc&&dist&&!lar&&cor){const cab=t.slice(0,ih?a.index+ih.index:t.length).replace(/(\d+)\s*pies\s*\/\s*(\d+)/gi,'$1/$2'),L=[...cab.matchAll(/(?:alcance|reach|rango|range|distancia|(?<!\p{L})(?:o|u|or)(?!\p{L}))\s*(?:de\s*)?:?\s*(\d+\s*\/\s*\d+|\d+(?=\s*pies))/giu)].map(m=>m[1].split('/').map(Number)),
   b=L.find(p=>p.length>1),mx=Math.max(0,...L.filter(p=>p.length<2).map(p=>p[0]));if(b)lar=b.map(v=>b.some(z=>z%5)?Math.round(v/1.5)*5:v).join('/');else if(mx>+cor)lar=mx+'/'+mx}
 const q=lar?lar.split('/').map(Number):dist&&cor?[+cor,+cor]:null;
 return{n:e.n||'Ataque',a:parseInt((a[1]||a[2]).replace(/\s+/g,''))||0,d:x,t:ti,...(ps.length>1?{ps:ps.slice(1)}:{}),...(va.length?{va}:{}),...(/(?:arma|ataque)s? m[aá]gic/i.test(t)?{mg:1}:{}),al:cc?{n:q&&lar?q[0]:+cor||5,l:q&&lar?q[1]:0,me:lar?(+cor||5):+cor||5}:q?{n:q[0],l:q[1],me:0}:null}}
return{lista,golpe,rasgos,cuantos,ataque:atAccion,VAC,TIT,recTxt:e=>e.rec?e.rec<6?e.rec+'–6':'6':''}})();
