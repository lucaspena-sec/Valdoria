/* 💨 Acciones de criatura que piden una salvación (alientos, miradas, rugidos…): del texto de su ficha arma algo que el Tablero usa igual que un conjuro.
   Un solo global: ACCN. Usa LECTOR (conjuros.js) y aPies (comun.js). Solo lo carga tablero.html.
   ACCN.lista(datos) → [{n, acn:1, g:'acciones'…, desc, sc, cd, ac:'a'|'b'|'r'|'', fr:'d'|'r'|'v', mx, rec (recarga desde ese número), lee (lo leído, con la forma de LECTOR.lee)…}] */
const ACCN=(()=>{
const sin=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const EST=[['encantado',/hechizad|encantad|charmed/],['agarrado',/agarrad|grappled/],['apresado',/apresad|restringid|inmovilizad|restrained/],['asustado',/asustad|atemorizad|frightened/],['aturdido',/aturdid|stunned/],['cegado',/cegad|\bcagado\b|blinded/],
 ['ensordecido',/ensordecid|deafened/],['envenenado',/envenenad|poisoned/],['inconsciente',/inconsciente|unconscious/],['paralizado',/paralizad|paralyzed/],['petrificado',/petrificad|petrified/],['incapacitado',/incapacitad|incapacitated/],['derribado',/derribad|\bpronad|\bprone\b/]];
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
 if(ar)ar={m:ar.m,L:ar.L,W:ar.W||5,em:ar.m==='radio'&&(!!ar.em||emi)};else if(al&&!/de un punto|de ese punto/.test(pre))ar={m:'radio',L:+al[1],W:5,em:true};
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
 if(/que (?:empiece|comience|empiecen|comiencen) su turno/.test(pre)){nota.push('Se usa cuando alguien empieza su turno ahí: dejá solo a quien corresponda.')}
 if(/explota (?:al|cuando) (?:morir|muere)/.test(an))nota.push('Se usa cuando muere.');
 if(o)rev.push('un dado estaba mal copiado: revisalo');if(!dS&&!e)rev.push('no encontré daño ni estado: el efecto resolvelo con el texto');
 if(dS&&dS.c.some(x=>!x.t)&&!dS.c.some(x=>x.t)&&/tipo elegido/.test(mal))nota.push('El tipo de daño lo elegís vos.');
 return{n:String(n).trim(),acn:1,g,mu:/explota (?:al|cuando) (?:morir|muer)|(?:al morir|cuando muer[ea]|cuando cae a 0 pg)[^.]{0,30}(?:explota|estalla)/.test(an),mal:fl,desc:String(txt).trim(),nv:0,sc,cd:cd?clampCd(+cd[1]):12,atq,...ex,
  lee:{ar,at:false,sc,dS,dA:null,mi,es:e?e.k:'',er,rp,e:false,i:false,f:false,mv:false,ld:'t',ray:null,aq:null,ot:'',ea:'',eu:'',vam:false,nota,rev,sup:'',t:'',auto:true,ap:null,seg,enem:/enemig/.test(pre)}}}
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
 return L}
const clampR=n=>Math.max(2,Math.min(6,n));
const C=new WeakMap();
function lista(d){if(!d||typeof d!=='object')return[];if(!C.has(d)){let L=[];try{L=leer(d)}catch(x){console.warn('acciones',x)}C.set(d,L)}return C.get(d)}
return{lista,TIT,recTxt:e=>e.rec?e.rec<6?e.rec+'–6':'6':''}})();
