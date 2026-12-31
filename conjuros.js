/* ✨ Lector de conjuros: de la descripción saca lo que necesita el Tablero (área, ataque, salvación, daño, estado…).
   Un solo global: LECTOR. Usa aPies de comun.js. Se carga después de comun.js en tablero, combate y dm-conjuros.
   Lo corregido a mano en el catálogo vive en conjuros_biblioteca.datos.tb y manda sobre lo leído:
   tb = {ar:'no'|{m,L,W}, at:0|1, sc:''|'sab', dd:'8d6', dt:'fuego', mi:0|1, es:''|'cegado', rp:0|1, e:0|1, i:0|1, f:0|1}  (solo lo corregido)
   Prueba: bash .claude/pruebas/conjuros/correr.sh <carpeta temporal> */
const LECTOR=(()=>{
const sin=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const nom=s=>sin(s).replace(/\s+/g,' ').trim();
const DADOS=[4,6,8,10,12,20,100];
const TIPOS={acido:'ácido',contundente:'contundente',cortante:'cortante',frio:'frío',fuego:'fuego',fuerza:'fuerza',necrotico:'necrótico',perforante:'perforante',psiquico:'psíquico',radiante:'radiante',relampago:'relámpago',rayo:'rayo',trueno:'trueno',veneno:'veneno',
 acid:'ácido',bludgeoning:'contundente',slashing:'cortante',cold:'frío',fire:'fuego',force:'fuerza',necrotic:'necrótico',piercing:'perforante',psychic:'psíquico',radiant:'radiante',lightning:'relámpago',thunder:'trueno',poison:'veneno'};
const RT=new RegExp('\\b('+Object.keys(TIPOS).join('|')+')\\b','g');
const ESTADOS=[['agarrado',/agarrad|grappled/],['apresado',/apresad|restrained/],['asustado',/asustad|frightened/],['aturdido',/aturdid|stunned/],['cegado',/cegad|blinded/],['encantado',/encantad|hechizad|charmed/],
 ['ensordecido',/ensordecid|deafened/],['envenenado',/envenenad|poisoned/],['inconsciente',/inconsciente|unconscious/],['paralizado',/paralizad|paralyzed/],['petrificado',/petrificad|petrified/],['derribado',/derribad|\bprone\b/],['incapacitado',/incapacitad|incapacitated/]];
const NUM={un:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,six:6,ten:10,two:2,three:3,four:4,five:5};
// renglones cortados, metros a pies, sin tildes y con los dados mal copiados arreglados ("748 + 30 de daño" = 7d8 + 30)
function texto(s){let o=0;const t=sin(aPies(String(s||'').replace(/\s+/g,' '))).replace(/(\d)\s*d\s*(\d)/g,'$1d$2')
  .replace(/\b([1-9]\d?)4(4|6|8|10|12|20)\b(?=(?: ?\+ ?\d+)?(?: puntos)? (?:de )?(?:dano|damage))/g,(_,a,b)=>{o++;return a+'d'+b});return{t,o}}
// frases con su posición (no corta en 1.5 ni en 1,5)
function frases(t){const L=[];let i=0;t.replace(/[.;:](?=\s|$)|$/g,(m,p)=>{if(p>=i){L.push({i,f:p,s:t.slice(i,p)});i=p+1}return m});return L.filter(x=>x.s.trim())}
const fraseDe=(F,p)=>F.findIndex(x=>p>=x.i&&p<=x.f);

/* salvación: {k, p posición, n frase, tarde} o null */
const CARS='(fuerza|destreza|constitucion|inteligencia|sabiduria|carisma)',CK={strength:'fue',dexterity:'des',constitution:'con',intelligence:'int',wisdom:'sab',charisma:'car',str:'fue',dex:'des',con:'con',int:'int',wis:'sab',cha:'car'};
function salva(t,F){const re=new RegExp('salvacion(?:es)? (?:de |con |contra )?'+CARS+'|\\b(strength|dexterity|constitution|intelligence|wisdom|charisma|str|dex|con|int|wis|cha) sav','g');let m,tarde=null;
 while(m=re.exec(t)){const n=fraseDe(F,m.index),fr=F[n].s,an=t.slice(Math.max(F[n].i,m.index-70),m.index);
  if(/ventaja|advantage|penaliza|bonifica|\banad|\brest[ae]|cualquier tirada de $|\bhaz una/.test(an))continue;   // "ventaja en las tiradas de salvación de Fuerza", o la hace quien lanza
  const r={k:m[1]?m[1].slice(0,3):CK[m[2]],p:m.index,n};
  if(/(?:final|principio|comienzo|end|start) (?:de|of) (?:cada|each)/.test(t.slice(F[n].i,m.index))||/^[a-z]* (?:throw )?(?:al|at the) (?:final|principio|end|start) (?:de|of) (?:cada|each)/.test(t.slice(re.lastIndex,F[n].f))||/intent[ae] (?:usar|escapar|entrar|salir)|\bacierte a\b|haga objetivo a|se acerquen? a/.test(fr)){tarde=tarde||{...r,tarde:true};continue}
  return tarde&&tarde.n<n&&/repit|otra tirada/.test(fr)?tarde:r}
 return tarde}

/* áreas */
function areas(t,raw,F,sv){const L=[],N='(\\d+(?:[.,]\\d+)?)',v=s=>Math.round(parseFloat(String(s).replace(',','.')));
 const busca=(src,re,f)=>{const g=new RegExp(re,'g');let m;while(m=g.exec(src)){const a=f(m);if(a&&a.L>0)L.push({W:5,...a,p:m.index,en:src===raw,x:m[0]})}};
 busca(t,'hasta '+N+' paneles cuadrados de '+N+' pies',m=>({m:'linea',L:v(m[1])*v(m[2]),pr:2}));
 busca(t,'muro (?:recto )?de (?:hasta )?'+N+' pies de (?:longitud|largo)(?:[^.;]{0,60}?'+N+' pies de (?:grosor|ancho))?',m=>({m:'linea',L:v(m[1]),W:Math.max(5,m[2]?v(m[2]):5),pr:2}));
 busca(t,'linea de '+N+' pies de ancho (?:y|por) '+N+' pies de (?:largo|longitud)',m=>({m:'linea',L:v(m[2]),W:v(m[1]),pr:1}));
 busca(t,'linea de '+N+' pies(?: de (?:largo|longitud))?(?:,? (?:y|por) '+N+' pies de ancho)?',m=>({m:'linea',L:v(m[1]),W:m[2]?v(m[2]):5}));
 busca(t,N+' pies de (?:largo|longitud) y '+N+' pies de ancho',m=>({m:'linea',L:v(m[1]),W:v(m[2])}));
 busca(t,'cono de '+N+' pies',m=>({m:'cono',L:v(m[1])}));
 busca(t,'cubo (?:\\w+ )?de (?:hasta )?'+N+' pies',m=>({m:'cubo',L:v(m[1])}));
 busca(t,'cuadrado de '+N+' pies',m=>({m:'cubo',L:v(m[1])}));
 busca(t,N+' pies de radio',m=>({m:'radio',L:v(m[1])}));
 busca(t,'radio (?:\\w+ )?de (?:hasta )?'+N+' pies',m=>({m:'radio',L:v(m[1])}));
 busca(t,'emanacion (?:\\w+ )?de '+N+' pies',m=>({m:'radio',L:v(m[1]),em:!/inmovil/.test(m[0])}));
 busca(t,'(?:criaturas?|quienes esten) (?:que esten |situadas? )?a '+N+' pies o menos de (?:ese|dicho|el) punto',m=>({m:'radio',L:v(m[1])}));
 const P='[- ]f(?:oo|ee)t';
 busca(raw,N+P+'(?:-long)? line(?:[^.]{0,30}?'+N+P+' wide)?',m=>({m:'linea',L:v(m[1]),W:m[2]?v(m[2]):5}));
 busca(raw,N+P+' cone',m=>({m:'cono',L:v(m[1])}));busca(raw,N+P+' cube',m=>({m:'cubo',L:v(m[1])}));
 busca(raw,N+P+'[- ]radius',m=>({m:'radio',L:v(m[1])}));busca(raw,'radius of '+N+' f(?:oo|ee)t',m=>({m:'radio',L:v(m[1])}));
 busca(raw,N+P+' emanation',m=>({m:'radio',L:v(m[1]),em:true}));
 const B=L.filter(a=>{if(L.some(b=>b!==a&&b.em!==undefined&&a.m==='radio'&&a.em===undefined&&a.p>b.p&&a.p<b.p+b.x.length))return false;   // 'emanación de 10 pies de radio' es una sola
  if(a.en){a.n=-1;return true}a.n=fraseDe(F,a.p);const f=F[a.n],an=t.slice(f.i,a.p),de=t.slice(a.p,f.f);
  // tamaños, luces, sonidos, sentidos y "una criatura en un radio de…" no son el área del conjuro
  if(/\bluz\b[^,]{0,25} en (?:un |otros )?$|\bluz (?:brillante|tenue)[^.]{0,20}$|\bemit[a-z]+ [^.]{0,40}$/.test(an)&&!/\baura\b/.test(an)&&a.m==='radio')return false;
  if(/\bmayor(?:es)? (?:que|de) (?:un )?$|\bcaber en (?:un )?$|\bquepan? en (?:un )?$|una parte de el[^.]*$|al menos (?:un )?$/.test(an))return false;
  if(/^\s*(?:hasta que [^,]*, )?(?:percib|sient|detect|localiz|selecciona|conoc)|\b(?:percib|detect|sientes)[a-z]*\b|\bse oye\b|\boir\b|\baudible/.test(an))return false;
  if(a.m==='radio'&&!a.em&&/en $|en un $/.test(an)&&(/^radio de \d+ pies de (?:ti|tu)\b/.test(de)||/\b(?:la|una) criatura (?:que [^,]*|debe estar )?en (?:un )?$/.test(an)))return false;
  if(/^cuadrado de/.test(a.x)&&/al menos/.test(an.slice(-12)))return false;
  return true});
 if(!B.length)return null;
 const pun=a=>(a.pr||0)*10+(sv&&a.n===sv.n?5:0)+(a.em&&sv&&a.n!==sv.n?-1:0);
 const g=B.sort((a,b)=>pun(b)-pun(a)||a.p-b.p)[0];g.H=alto(g,g.en?raw:(F[g.n]||{s:t}).s);return g}
// ↕ alto de un cilindro o un muro, en pies; 0 = solo el suelo; undefined = lo da la forma (esfera, cubo, cono…)
function alto(a,s){if(/^cuadrado de/.test(a.x))return 0;const p=/^hasta .* paneles cuadrados de (\d+)/.exec(a.x);if(p)return +p[1];
 if(!(a.m==='radio'&&/cilindro|cylinder|\bpilar de luz/.test(s)||a.m==='linea'&&/\bmuro|\bwall/.test(s)))return undefined;
 const m=/(\d+(?:[.,]\d+)?) pies de alt(?:o|ura)|(?:altura|alto) de (\d+(?:[.,]\d+)?) pies|(\d+)[- ]f(?:oo|ee)t[- ](?:high|tall)/.exec(s);return m?Math.max(5,Math.round(parseFloat((m[1]||m[2]||m[3]).replace(',','.')))):undefined}

/* dados del texto: cada grupo {c:[{n,c,t}], fijo, mod, cura, extra (se suma a un ataque), si (depende de otra cosa), p, f frase} */
function grupos(t,F){const G=[],re=/(\d+)d(\d+)/g;let m;
 while(m=re.exec(t)){if(!DADOS.includes(+m[2]))continue;const n=fraseDe(F,m.index),fr=F[n],an=t.slice(Math.max(fr.i,m.index-70),m.index),de=t.slice(re.lastIndex,fr.f);
  if(/\b(?:rest(?!aur)|anad|sum|tir)[a-z]* $|\baumenta(?:ra)? en $|\b(?:tarda|durante)[a-z]* $/.test(an)||/^ ?(?:[x×*]|dias?\b|horas?\b|minutos?\b|asaltos?\b|rondas?\b|menos de|para )/.test(de)||/^(?: ?\+ ?\d+)? puntos de golpe temporales|^[^.]{0,12}temporary/.test(de))continue;
  const cura=(/recuper|restaur|\bcura|\bsana|regain|restor|heal/.test(an)||/^ (?:puntos de golpe|hit points)/.test(de))&&!/dano|damage/.test(de.slice(0,30));
  if(!cura&&!/^(?:(?!\dd\d).){0,45}?(?:dano|damage)/.test(de)&&!/(?:dano|damage)[^.]{0,45}$/.test(an))continue;
  const g={c:[],fijo:0,mod:false,cura,p:m.index,n};let r=de,u=+m[1],c=+m[2];
  for(;;){let q;if(q=r.match(/^(?: puntos de golpe)?\s*(?:\+|mas|plus)\s*(\d+)(?!\d|d\d)/)){g.fijo+=+q[1];r=r.slice(q[0].length)}
   else if(q=r.match(/^(?: puntos de golpe| hit points)?\s*(?:\+|mas|plus)\s*(?:tu |su |your |its |el |the )?(?:modificador|bonificador|mod\b|spellcasting)/)){g.mod=true;r=r.slice(q[0].length)}
   const sg=r.match(/^[^.]{0,40}?(?: y | mas | and | plus |, (?=\d+d\d+ de dano))(?:otros |an additional )?(\d+)d(\d+)(?=[^.]{0,25}(?:dano|damage))/),tr=sg?r.slice(0,sg[0].length-String(sg[1]+'d'+sg[2]).length):r.slice(0,45),ty=tr.match(RT);
   g.c.push({n:u,c,t:!cura&&ty?TIPOS[ty[0]]:''});if(!sg){if(!cura&&g.c.every(x=>!x.t)){const y=an.match(new RegExp("dano (?:de )?("+Object.keys(TIPOS).join("|")+")"));if(y)g.c.forEach(x=>x.t=TIPOS[y[1]])}break}u=+sg[1];c=+sg[2];r=r.slice(sg[0].length);re.lastIndex=fr.f-r.length}
  g.extra=/^[^.]{0,30}(?:dano|damage)[^.]{0,25}(?:adicional|additional|extra)|^ menos|^ (?:extra|additional)/.test(de);
  g.si=/^[^,]{0,45} si (?!(?:la |lo |el objetivo )?(?:fall|super|tiene exito))/.test(de)||/(?:llegan a un espacio|te expulsa|por cada nivel de ese)/.test(fr.s);
  G.push(g)}
 return G}

let CACHE=new WeakMap(),TB=null;
const corr=e=>TB?TB.get('i'+(e.bib||e.bid))||TB.get('n'+nom(e.n))||null:e.tb||null;
function lee(e){if(!e||typeof e!=='object')return null;if(e.lee)return e.lee;   // acciones de criatura: ya vienen leídas (acciones.js)
 if(!CACHE.has(e)){let r;try{r=leer(e)}catch(x){console.warn('conjuro',e.n,x);r={ar:null,at:false,sc:null,dS:null,dA:null,mi:false,es:'',er:null,rp:false,e:false,i:false,f:false,mv:false,ld:'t',ray:null,nota:[],rev:['no se pudo leer'],auto:true}}CACHE.set(e,r)}return CACHE.get(e)}
function leer(e){const{t,o}=texto(e.desc),raw=String(e.desc||'').replace(/\s+/g,' ').toLowerCase(),F=frases(t),sup=texto(e.sup).t,al=sin(e.al),nota=[],rev=[];
 const s0=F.length?salva(t,F):null,sv=s0&&!s0.tarde?s0:null,G=F.length?grupos(t,F):[];
 if(s0&&s0.tarde)nota.push('No pide salvación al lanzarlo: la pide después (mirá la ficha del conjuro).');
 const at=/\b(?:haz|haces|hace|hacer|hagas|realiza[a-z]*|efectu[a-z]*|repetir)\b[^.]{0,30}\bataques?(?: a distancia| cuerpo a cuerpo)? (?:de|con|con un) (?:conjuro|hechizo)|\bhaz\b[^.]{0,25}(?:tirada de ataque|ataque magico)|\bmake[^.]{0,30}(?:spell attack|attack roll)/.test(t);
 let ar=F.length?areas(t,raw,F,sv):null;if(!ar&&/emanaci|emanation|radio|radius|cono|cone|cubo|cube|linea|line/.test(al)){const x=texto(e.al).t;ar=areas(x,String(e.al).toLowerCase(),frases(x),null)}
 // qué dado va con la salvación (dS) y cuál con el ataque, o se tira aparte (dA)
 const dn=G.filter(g=>!g.cura),dS=sv?dn.find(g=>!g.extra&&!g.si&&(g.p>sv.p||g.n===sv.n))||null:null,dA=dn.find(g=>g!==dS&&(at||!sv||g.extra||g.si||g.p<sv.p))||(dn.length?null:G.find(g=>g.cura))||null;
 const cu=!dS&&!dA?G.find(g=>g.cura)||null:null;
 // estado al fallar: en la frase de la salvación o en las que la siguen
 let es='',er=null;if(sv)for(let n=sv.n;n<Math.min(F.length,sv.n+4);n++){const f=F[n].s.trim(),d=n===sv.n?t.slice(sv.p,F[n].f):f;
  if(n>sv.n&&!/^(?:si (?:la |lo |el objetivo la )?falla|si fracasa|mientras|hasta el final|durante|ademas|on a fail|if it fails|while)/.test(f))continue;
  const L=[];ESTADOS.forEach(([k,r])=>{const g=new RegExp(r.source,'g');let m;while(m=g.exec(d)){const a=d.slice(Math.max(0,m.index-45),m.index);if(/inmun|immune|no pued|can.t be|cannot be|ya est|already|cosa que|\bsi (?:esta|la criatura esta)\b|criatura $|objetivo $/.test(a))continue;L.push({k,p:m.index,e:/estados? (?:de )?[^.]{0,30}$|condition/.test(a)?0:1});break}});
  if(L.length){L.sort((a,b)=>a.e-b.e||a.p-b.p);es=(L[0].k==='derribado'&&L[1]&&L[1].e===L[0].e?L[1]:L[0]).k;
   if(/hasta (?:el (?:final|principio|comienzo) de |que acabe )(?:(?:tu|su) (?:siguiente|proximo) turno|l turno actual)|final del turno actual|until the (?:end|start) of (?:its|your) next turn/.test(f))er=1;break}}
 const rp=F.some(({s})=>/turn/.test(s)?(/(?:final|principio|terminar|finalizar|acabar) (?:de )?cada (?:uno de sus|una? de sus|turno)|cada uno de sus turnos|(?:end|start) of each (?:of (?:its|their|his|her) turns|turn)|(?:final|terminar) de (?:cada|todos) sus turnos/.test(s)&&/salvaci|\bsav|tirada/.test(s)&&!/usar una accion|\bpenaliza|tirar \dd|restar/.test(s))||/repit|repeats? (?:the|this) sav/.test(s)&&!/usar una accion|reciba dano|dias/.test(s):/(?:repite|repetir|repita|repeats?)[^.]{0,30}(?:salvacion|save|saving|tirada)/.test(s)&&!/reciba dano|dias|usar una accion/.test(s));
 // 🔥 al entrar / empezar / terminar el turno adentro
 const ad='[^.;]{0,60}\\b(?:dentro|alli|ahi|area|zona|there|inside|en ell[ao]s?\\b|en el(?=[.,;]|$)|en (?:el|la|los|las|su|ese|esa|dicho|dicha) (?!turno|que|cual|espacio de))',ha=x=>new RegExp(x+ad).test(t);
 const sg={e:ha('\\b(?:entran?|entrar|entren? (?=en )|enters?|ingresan?|ingrese)\\b')||/\bentren? (?:en|alli)\b[^.;]{0,40}\b(?:area|zona|cilindro|esfera|emanacion|cubo|nube|muro|espacio)/.test(t),i:ha('(?:empie|empez|comien|comenz|inici|starts?)[^.;]{0,25}\\b(?:su|el|its|their) turno?')||/starts? (?:its|their) turn[^.;]{0,60}(?:there|inside|area)/.test(t),f:ha('(?:termin|acab|finali|ends?)[^.;]{0,25}\\b(?:su|el|its|their) turno?')||/ends? (?:its|their) turn[^.;]{0,60}(?:there|inside|area)/.test(t)};
 if(!ar)sg.e=sg.i=sg.f=false;let tarde=false;   // el texto dice que no salvan al lanzarlo, sino al entrar o empezar el turno adentro
 if(sv&&ar&&(sg.e||sg.i||sg.f)&&/\b(?:cuando|siempre que|que)\b[^.]*\b(?:entr|comien|empie|empiec)[^.]*$/.test(t.slice(F[sv.n].i,sv.p))&&!/al lanzar|cuando (?:el|la) [a-z]+ aparezca/.test(t))tarde=true;
 // ⭕ emanación que va con quien lanza
 let mv=false;if(ar&&ar.em){const f=ar.n>=0?F[ar.n].s:raw;mv=(/\bti\b|tu alrededor|irradi|\bemit|te (?:envuelve|rodea)|from you|around you/.test(f)||/lanzador|personal|self|yourself/.test(al))&&(!!e.conc||/ronda|asalto|minuto|hora|round|minute|hour/.test(sin(e.du)))}
 const ld=!sv&&(/aliad|que elijas|de tu eleccion|allies/.test(t)||!!(dA&&dA.cura))&&!/enemig/.test(t)?'a':/enemig|hostil|enem(?:y|ies)|que (?:elijas|designes)|de tu eleccion|puedes obligar|you can force|you (?:choose|designate)/.test(t)?'e':'t';
 // varios rayos o dardos
 let ray=null;{const w='(rayos?|dardos?|proyectil(?:es)?|haces|rays?|darts?|beams?)',b=t.match(new RegExp('\\b(dos|tres|cuatro|cinco|two|three|four|five|\\d)\\s+(?:\\w+ )?'+w+'\\b')),ex=sup.match(new RegExp('\\b(?:un|una|one)\\s+(?:additional )?'+w+'(?: adicional)?[^.]{0,20}(?:por cada|for each)')),tr=/\b(?:dos|two) (?:rayos|haces|beams)[^.]*\b5/.test(sup);
  if(b||ex||tr)ray={n:b?NUM[b[1]]||+b[1]||1:1,ad:!!ex,tr,w:/dard|dart/.test((b||ex||[])[0]||'')?'dardos':'rayos'};if(ray&&!dA)ray=null}
 // ⚔ desde dónde llega el ataque {n, l, me: pies como atAlc, cerca: sale de algo conjurado (no se mide desde quien lanza)}, si se puede repetir en otros turnos y el estado que deja al pegar
 let aq=null,ot='',ea='',eu='';if(at){const cc=/ataque de (?:conjuro|hechizo) cuerpo a cuerpo|melee spell attack/.test(t),toq=/toque|touch/.test(al),d=texto(e.al).t.match(/(\d+) ?(?:pies|feet|ft)/)||t.match(/a (\d+) pies o menos de ti|within (\d+) feet of you/),n=toq?5:d?+(d[1]||d[2]):cc?5:0;
  aq=/\d+ pies o menos de (?:ella|el|ello)\b(?! punto)/.test(t)&&cc?{cerca:true}:n?{n,l:0,me:cc?n:0}:null;
  const fo=F.find(({s})=>/repetir el ataque|(?:realizar|hacer) (?:el|este|otro) ataque|make (?:the|this) attack again|repeat the attack/.test(s)&&/turno|turn/.test(s));if(fo)ot=/accion (?:adicional|bonus|bonificada)|bonus action/.test(fo.s)?'b':'a';
  const fa=F.find(({s})=>/aciert|on a hit|impacta/.test(s)&&/estado|condition/.test(s));if(fa){const x=ESTADOS.find(([k,r])=>new RegExp('estado (?:de )?(?:'+r.source+')|(?:'+r.source+')[a-z]* condition').test(fa.s));if(x){ea=x[0];eu=/(?:principio|comienzo|inicio) de tu|start of your/.test(fa.s)?'ini':'fin'}}
}
 const vam=at&&/recupera[a-z]* [^.]*mitad del dano|regain[^.]*half the/.test(t);   // Toque vampírico
 let mi=!!dS&&/mitad(?: de(?:l| ese)?)? dano|la mitad si|half (?:as much|damage|the damage)|half on/.test(t);
 // dudas para revisar en el catálogo
 if(o)rev.push('un dado estaba mal copiado (lo leí como '+[dS,dA].filter(Boolean).map(g=>g.c.map(c=>c.n+'d'+c.c).join('+')).join(' y ')+')');
 if(!s0&&/tirada de salvacion|saving throw/.test(t)&&!/salvacion(?:es)? de conjuro/.test(t)&&F.some(({s})=>/\b(?:deber|debe|hac|har|realiz)[a-z]* [^.]{0,30}una tirada de salvacion/.test(s)&&!/ventaja|\bhaz\b|permita/.test(s)))rev.push('habla de una salvación y no encontré cuál');
 if(!dn.length&&/(?:sufr|recib)[a-z]* [^.]{0,15}\d[^.]{0,15}dano/.test(t)&&(sv||at))rev.push('habla de daño y no encontré los dados');
 if(!e.conc&&/concentra/i.test(e.du||''))rev.push('la duración dice Concentración y la casilla está apagada');
 if(at&&sv&&!ar)rev.push('lleva ataque y también salvación');
 const R={ar:ar?{m:ar.m,L:ar.L,W:ar.W,em:!!ar.em,...(ar.H!=null?{H:ar.H}:{})}:null,at,sc:sv?sv.k:null,dS,dA:dA||cu,mi,es,er,rp:rp&&(!!es||!!sv),...sg,mv,ld,ray,aq,ot,ea,eu,vam,nota,rev,sup,t,auto:true};
 // Hambre de Hadar viene cortado en el catálogo: se completan los números de las reglas
 const cort=/^hambre de hadar/.test(nom(e.n))&&!dn.length&&!sv;if(cort){R.sc='des';R.dS=grupo('2d6','ácido');nota.push('El texto del catálogo está cortado: usé 2d6 de frío al empezar el turno adentro y Destreza o 2d6 de ácido al terminarlo. Quien está adentro queda cegado: ponelo con 🩹.')}
 const aj=ajDe(e.n);R.tele=R.luz=null;R.cas=false;if(aj&&aj.a)aj.a(R);
 // lo corregido en el catálogo
 const c=corr(e);if(c&&typeof c==='object'){R.auto=false;R.rev=[];
  if(c.ar!==undefined)R.ar=c.ar&&c.ar.m?{m:c.ar.m,L:+c.ar.L||20,W:+c.ar.W||5,em:!!(R.ar&&R.ar.em&&c.ar.m==='radio'),...(R.ar&&R.ar.H!=null&&R.ar.m===c.ar.m?{H:R.ar.H}:{})}:null;if(!R.ar){R.mv=false;R.e=R.i=R.f=false}
  if(c.at!==undefined)R.at=!!c.at;if(c.sc!==undefined){R.sc=c.sc||null;R.nota=[]}
  if(c.sc&&!dS&&R.dA&&!R.dA.cura&&!R.dA.extra&&!R.at){R.dS=R.dA;R.dA=null}else if(!R.sc&&R.dS){R.dA=R.dA||R.dS;R.dS=null}
  if(c.dd!==undefined){const g=c.dd?grupo(c.dd,c.dt):null,k=R.sc&&!(R.at&&!R.ar)?'dS':'dA';if(g){g.cura=!!(R[k]&&R[k].cura);if(c.dt===undefined&&R[k])g.c.forEach((x,i)=>x.t=(R[k].c[i]||R[k].c[0]).t)}R[k]=g}
  else if(c.dt!==undefined)[R.dS||R.dA].forEach(g=>g&&g.c.forEach(x=>x.t=c.dt));
  ['mi','rp','e','i','f'].forEach(k=>{if(c[k]!==undefined)R[k]=!!c[k]});if(c.es!==undefined){if(R.at&&!R.sc){R.ea=c.es;R.eu=R.eu||'fin'}else{R.es=c.es;R.er=null}}}
 R.ef=efDe(e.n);R.inv=invDe(e.n);if(R.inv){R.ar=R.sc=R.dS=R.dA=null;R.es='';R.at=R.mv=R.e=R.i=R.f=false;R.nota=[];R.rev=[]}
 R.al=e.al;R.gc=G.find(g=>g.cura)||null;R.ap=aplica(R,e,c||{});mapa(R);if(cort&&R.ar&&!c){R.i=false;R.f=true;R.e=false;R.noi=true;R.da=grupo('2d6','frío')}
 // un daño al empezar el turno y otro, con salvación, al terminarlo
 else if(R.ar&&R.sc&&R.dS&&R.dA&&!R.dA.cura&&!R.dA.extra&&!R.at&&R.i&&R.f&&F[R.dA.n]&&/empie|empez|comien|inici|starts?/.test(F[R.dA.n].s)&&R.dA.n!==R.dS.n){R.da=R.dA;R.dA=null;R.i=R.e=false;R.noi=true}if(aj&&aj.z&&!R.inv)aj.z(R);if(tarde&&R.ar&&R.sc&&(R.e||R.i||R.f)&&!R.noi){R.noi=true;R.nota.push("Al lanzarlo no salva nadie: hace efecto a quien después "+[R.e&&"entra",R.i&&"empieza su turno adentro",R.f&&"termina su turno adentro"].filter(Boolean).join(", ")+".")}return R}
/* 🗺 lo que deja o mueve en el mapa (setup_conjuros_mapa.sql):
   tira {n pies hacia quien ataca, t talla máxima} · esp = lastima por cada 5 pies que se recorren adentro, sin salvación · dif = terreno difícil
   nube {L} = queda una nube y se puede repetir el rayo debajo · fic {t talla, L pies desde su borde, mv pies que se mueve, em, fv ventaja en Fuerza al lado} = pone una ficha */
function mapa(R){const t=R.t;let m;R.tira=R.nube=R.fic=null;R.esp=false;
 if(R.at&&(m=t.match(/(?:arrastr|atra[ei]|\btira[rs]?\b|\bpull)[^.]{0,50}?(\d+) (?:pies|feet) (?:hacia (?:ti|donde)|mas cerca|(?:closer|toward))/)))R.tira={n:+m[1],t:/\b(?:grande|large) o (?:mas pequen|menor|inferior)|large or smaller/.test(t)?4:/mediano o (?:mas pequen|menor)|medium or smaller/.test(t)?3:6};
 R.dif=!R.ar||!/terreno dificil|difficult terrain/.test(t)?false:/terreno dificil para (?:tus|los) enemigos|difficult terrain for your enemies/.test(t)?'e':true;
 // tanda 2 (setup_conjuros_mapa2.sql) · emp {n pies, ln en la dirección de la línea} · re {k con qué: a acción, b adicional, m cuando te movés, i sola al empezar tu turno, v pies, pg la línea sale de quien lanza}
 //   rep {g dados, al pies, ya pega al lanzar, sal con salvación o desventaja} = repite el daño al mismo · arm {v pies, em} = ficha desde la que se ataca · dan = el área pega sin salvación · elem {t tipos} · cu dados que curan a los tuyos · yo = no te afecta
 R.emp=R.re=R.rep=R.arm=R.elem=R.cu=null;R.dan=false;R.yo=false;const mag='accion(?: de magia| magica)?',adi='accion (?:adicional|bonus|bonificada)|bonus action',fr=x=>(t.match(new RegExp('[^.]*(?:'+x+')[^.]*'))||[''])[0];
 if(R.sc&&(m=t.match(/(?:empuj[a-z]*|pushed|\bpush)[^.]{0,20}?(\d+) (?:pies|feet)/)))R.emp={n:+m[1],ln:/direccion de la linea|direction of the line/.test(fr('empuj|push'))};
 if(R.ar&&!R.ar.em&&!R.nube){const o='(?:cilindro|esfera|cubo|area|nube|cylinder|sphere|cube)',f=fr('(?:mover|mueve[sn]?|desplaz[a-z]*|teletransport[a-z]*|\\bmove|teleport)[^.]{0,25}\\b'+o+'\\b'),d=f.match(/(\d+) (?:pies|feet)/),g=t.match(/(?:esfera|nube|cilindro|sphere|cloud)[^.]{0,20} (?:se aleja|moves) (\d+) (?:pies|feet)[^.]*(?:comienzo|principio|inicio|start)[^.]*turno?/);
  if(g)R.re={k:'i',v:+g[1]};else if(d)R.re={k:/cuando te mu[a-z]+ en tu turno|when you move/.test(f)?'m':new RegExp(adi).test(f)?'b':'a',v:+d[1]};
  else if(R.ar.m==='linea'&&/cambiar la direccion en (?:la|que)|change the direction/.test(t))R.re={k:new RegExp(adi).test(fr('cambiar la direccion|change the direction'))?'b':'a',v:0,pg:true}}
 {const f=fr('(?:causar|infligir|repetir|deal)[^.]{0,20}(?:este dano|el dano|this damage|\\dd\\d+)'),x=f.match(/(\d+d\d+)/);if(!R.ar&&R.dA&&!R.dA.cura&&new RegExp(adi).test(f)&&/turnos|turns/.test(f)){R.rep={g:x?grupo(x[1],(R.dA.c[0]||{}).t):null,al:(texto(R.al).t.match(/(\d+) ?(?:pies|feet|ft)/)||[])[1]|0,ya:!R.at,sal:!R.at&&!!R.sc}}}
 if(R.at&&R.aq&&R.aq.cerca&&R.ot){const f=fr('(?:mover|teletransport|move)[^.]{0,30}(?:fuerza|espiritu|arma|force|spirit|weapon)'),v=(f.match(/(\d+) (?:pies|feet)/)||[])[1];R.arm={v:v?+v:20,em:/feeric|\bfey\b/.test(t)?'🧚':'⚔️',n:/espiritu/.test(f)?'Espíritu':'Arma'}}
 if(R.ar&&R.sc&&R.dS&&/recupera/.test(t)&&/luz sanadora|healing light|cada criatura[^.]*elige/.test(t)){const g=R.gc;if(g)R.cu=g}
 if(R.sc)R.yo=!!(R.re&&R.re.pg)||/\((?:excepto|salvo) (?:tu|ti)\)|excepto tu\b|que no seas tu|other than you/.test(t)||!!R.emp;
 R.esp=!!(R.ar&&!R.at&&!R.sc&&R.dA&&!R.dA.cura&&/(?:por cada|for every|for each) (?:\d+|cinco|five) (?:pies|feet)[^.]*(?:avan|recorr|muev|despla|travel|move)|(?:avan|recorr|muev|despla|travel|move)[^.]*(?:por cada|for every|for each) (?:\d+|cinco|five) (?:pies|feet)/.test(t));R.dan=!R.esp&&!!(R.ar&&!R.at&&!R.sc&&R.dA&&!R.dA.cura&&!R.dA.extra&&(R.e||R.i||R.f));if(R.esp)R.ar={...R.ar,H:0};
 if(R.ar&&R.sc&&R.dS&&/nube[^.]*tormenta|storm cloud/.test(t)&&/(?:volver a|otra vez|de nuevo|otro (?:relampago|rayo)|again)/.test(t)){m=t.match(/(\d+) pies de radio|radio de (\d+) pies|(\d+)[- ](?:foot|feet|pies)[- ]radi/);const L=m?+(m[1]||m[2]||m[3]):0;if(L>R.ar.L)R.nube={L}}
 if(R.sc&&R.dS&&/\bmanada\b|\bpack of\b/.test(t)&&/sin ocupar|desocupad|unoccupied/.test(t)&&(m=t.match(/(?:a |within )(\d+) (?:pies o menos|feet) (?:de (?:la manada|ella)|of (?:the pack|it))/g))){
  const v=Math.max(...m.map(x=>+x.match(/\d+/)[0])),k=t.match(/(?:mover|mueve|move)[^.]{0,30}?(\d+) (?:pies|feet)/);
  R.fic={t:/enorme|\bhuge\b/.test(t)?5:/grande|\blarge\b/.test(t)?4:3,L:v,mv:k?+k[1]:30,em:"🐺",fv:/ventaja[^.]*fuerza|advantage[^.]*strength/.test(t)};R.ar=null;R.e=R.f=true;R.i=false;R.mv=false;R.ld="e"}
 // 🌪 espíritu que agarra: al entrar en su espacio o empezar el turno al lado; de a uno, y al agarrado le repite al empezar su turno con la mitad de los dados
 if(!R.fic&&R.sc&&R.dS&&R.es==='apresado'&&/espiritu/.test(t)&&/ninguna criatura apresada|no creature restrained/.test(t)){R.fic={t:/grande/.test(t)?4:3,L:5,mv:0,em:'🌪',un:true};R.elem=['frío','relámpago','fuego','trueno'];R.ar=null;R.e=R.i=true;R.f=false;R.rp=false;R.ld='e';R.rev=R.rev.filter(x=>!/mal copiado/.test(x))}
}
/* 💚 se aplica directo a quien se elija (sin ataque ni salvación): {k:'cura'|'temp'|'dano' (dardos, por cada uno), g dados o fijo, n a cuántos, tot puntos a repartir, me solo a sí mismo, al alcance en pies, q estados que saca} */
function aplica(R,e,c){const t=R.t,al=sin(e.al);if(R.at||R.sc||c.dd!==undefined&&!R.dA)return null;
 const d=texto(e.al).t.match(/(\d+) ?(?:pies|feet|ft)/),b={me:/lanzador|personal|\bself\b/.test(al),al:/toque|touch/.test(al)?5:d?+d[1]:0,n:1,tot:0,q:[]},f=n=>({c:[],fijo:n,mod:false,cura:true});let m;
 if(R.ray&&R.dA&&!R.dA.cura)return{...b,k:'dano',g:R.dA};
 if(R.ar&&R.ar.em||R.e||R.i||R.f||/cada uno de (?:tus|sus) turnos|(?:principio|comienzo|inicio|final|start|end) (?:de|of) (?:cada|each)/.test(t))return null;   // las que curan turno a turno
 if(m=t.match(/(?:obtien|obten|\bgan|recib|otorg|gain)[^.]{0,40}?(?<![\dd])(\d+(?:d\d+)?(?: ?\+ ?\d+)?) (?:(?:puntos de golpe|pg) temporales|temporary hit points)/))
  return{...b,k:'temp',g:c.dd!==undefined?R.dA:/d/.test(m[1])?{...grupo(m[1],''),cura:true}:f(+m[1])};
 let g=R.dA&&(R.dA.cura||c.dd!==undefined)?R.dA:null;
 if(m=t.match(/hasta (\d+) (?:puntos de golpe|pg|hit points)[^.]{0,20}repart/)){b.tot=+m[1];b.n=20;g=f(b.tot)}
 else if(!g&&(m=t.match(/(?:recuper|restaur|regain|restor)[^.]{0,60}?(?<![\dd])(\d+) (?:puntos de (?:golpe|vida)|pg|hit points)(?! (?:temp|max))/))&&+m[1]>1)g=f(+m[1]);
 if(!g||R.dA&&!R.dA.cura&&c.dd===undefined)return null;
 if(!b.tot&&(m=t.match(/(?:hasta|up to) (?:a )?([a-z]+|\d+) (?:criaturas|objetivos|creatures)/)))b.n=Math.min(20,NUM[m[1]]||+m[1]||1);
 if(m=t.match(/(?:elimina|libra|pone fin|termina|\bends?\b)[^.]*/))b.q=ESTADOS.filter(([k,r])=>['cegado','ensordecido','envenenado'].includes(k)&&r.test(m[0])).map(x=>x[0]);
 return{...b,k:'cura',g}}
function grupo(s,t){const g={c:[],fijo:0,mod:false,cura:false};String(s).replace(/[−–]/g,'-').replace(/([+-]?)\s*(?:(\d*)\s*d\s*(\d+)|(\d+))/gi,(_,sg,a,c,f)=>{if(c&&DADOS.includes(+c))g.c.push({n:a?+a:1,c:+c,t:t||''});else if(f)g.fijo+=(sg==='-'?-1:1)*f;return ''});return g.c.length?g:null}

/* dados al nivel con que se lanza. cual: 'S' con la salvación · 'A' del ataque o aparte · 'C' lo que se aplica directo (por dardo) · nada = el principal → {x:'8d6', cura, tipo, extra} */
function dado(e,nvL,nivel,mod,cual){const R=lee(e),g=cual==='C'?R.ap&&R.ap.g:cual==='S'?R.dS:cual==='A'?R.dA:R.dS||R.dA;if(!g)return null;const C=g.c.map(c=>({...c})),nv=+e.nv||0;let fijo=g.fijo+(g.mod?mod||0:0);
 const src=R.sup||(R.t.match(/[^.]*por cada nivel[^.]*(?:superior|por encima)[^.]*/)||[''])[0];let m;
 if(nv===0){if(C.length&&/nivel(?:es)? 5\b|\b5\.?[°ºto]{0,2} nivel|5th[- ]level|levels? 5\b/.test(R.t+' '+R.sup)&&!(R.ray&&R.ray.tr))C[0].n*=1+(nivel>=5)+(nivel>=11)+(nivel>=17)}
 else if(nvL>nv&&!(R.ray&&R.ray.ad)&&(m=src.match(/(\d+)d(\d+)[^.]{0,80}?(?:por cada|for each|for every|per)\b([^.]{0,40})/))){
  const k=Math.floor((nvL-nv)/(/\b(?:dos|two)\b/.test(m[3])?2:1)),ty=(src.slice(0,m.index).split('.').pop().match(RT)||[]).map(x=>TIPOS[x]);
  if(k>0){const q=ty.length?C.filter(c=>ty.includes(c.t)):[C[0]];q.forEach(c=>{if(+m[2]===c.c)c.n+=k*m[1];else C.push({n:k*m[1],c:+m[2],t:c.t})})}}
 else if(cual==='C'&&nvL>nv&&g.cura&&!R.ap.tot&&(m=src.match(/(?<![\dd])(\d+)(?: (?:puntos de golpe|pg|hit points))?(?: temporales)?(?: adicionales)? (?:por cada|for each)/)))fijo+=(nvL-nv)*m[1];
 if(R.ray&&!R.at&&cual!=='C'){const n=rayos(e,nvL,nivel);C.forEach(c=>c.n*=n);fijo*=n}   // los dardos que aciertan solos se suman
 return{x:C.length?C.map(c=>c.n+'d'+c.c).join('+')+(fijo>0?'+'+fijo:fijo<0?fijo:''):String(fijo),cura:g.cura,tipo:g.cura?'':C.length?C[0].t||'':g.tp||'',tipos:!g.cura&&new Set(C.map(c=>c.t).filter(Boolean)).size>1&&C.every(c=>c.t)?C.map(c=>c.n+'d'+c.c+' '+c.t).join(' y '):'',extra:!!g.extra}}
function rayos(e,nvL,nivel){const r=lee(e).ray;if(!r)return 1;return r.tr?1+(nivel>=5)+(nivel>=11)+(nivel>=17):r.n+(r.ad?Math.max(0,nvL-(+e.nv||0)):0)}
// área al nivel con que se lanza ("el radio aumenta en 20 pies por cada nivel…")
function area(e,nvL){const R=lee(e),a=R&&R.ar;if(!a)return null;const k=(nvL||0)-(+e.nv||0),m=k>0&&R.sup.match(/(?:radio|cubo|esfera|tamano|radius|size)[^.]{0,60}?(?:aumenta|increases)[^.]{0,20}?(\d+) pies[^.]{0,10}por cada/);return m?{...a,L:a.L+k*m[1]}:a}

// la casilla de concentración apagada con "Concentración, hasta…" en la duración
const ordena=L=>{(Array.isArray(L)?L:[]).forEach(e=>{if(e&&!e.conc&&(/concentraci|concentration/i.test(e.du||'')||(efDe(e.n)||{}).cc||(invDe(e.n)||{}).cc))e.conc=true;if(e&&e.conc&&(invDe(e.n)||{}).cc===0)e.conc=false});return L};
// correcciones del catálogo (valen también para las copias que ya tienen los personajes y las criaturas)
async function correcciones(){const r=await sb.from('conjuros_biblioteca').select('id,nombre,tb:datos->tb,oficial');if(r.error)return false;const M=new Map();
 r.data.filter(b=>b.tb).sort((a,b)=>(a.oficial?1:0)-(b.oficial?1:0)).forEach(b=>{M.set('i'+b.id,b.tb);M.set('n'+nom(b.nombre),b.tb)});
 const c=x=>JSON.stringify([...x]);if(TB&&c(M)===c(TB))return false;TB=M;CACHE=new WeakMap();return true}
const FO={radio:'radio',cubo:'cubo',cono:'cono',linea:'línea'},CN={fue:'Fuerza',des:'Destreza',con:'Constitución',int:'Inteligencia',sab:'Sabiduría',car:'Carisma'};
/* 🌟 efectos que quedan sobre alguien (setup_efectos.sql). Por nombre: sus reglas son conocidas y los textos varían.
   q: 'p' se pone directo · 'f' al fallar la salvación · 'h' al pegar el ataque · me solo a quien lanza · n a cuántos (nx uno más por nivel del espacio) · al pies · ops opciones [valor, texto] · vol: si acepta no salva
   f(c)/s(c) = lo que queda a quien falla o recibe / a quien salva, con c = {nv espacio, niv nivel, mod, atk, op} · d cuánto dura ({} = lo que dure la concentración o el conjuro; mn = minutos) · cc concentración */
const HB=['Acrobacias','Arcanos','Atletismo','Engaño','Historia','Interpretación','Intimidación','Investigación','Juego de manos','Medicina','Naturaleza','Percepción','Perspicacia','Persuasión','Religión','Sigilo','Supervivencia','Trato con animales'];
const CO=()=>Object.entries(CN),RA=[0,1,1,1,1,2,2,3,3,3],MIN={t:'ini',r:10,o:'q',mn:1},EXTR=['celestial','elemental','feerico','hada','infernal','demonio','diablo','no muerto','muerto viviente','aberracion'];
const EFT=[
 [/^guia$/,{q:'p',n:1,al:5,cc:1,d:{mn:1},ot:'¿Para qué habilidad?',ops:()=>HB.map((h,i)=>[String(i),h]).sort((a,b)=>a[1].localeCompare(b[1],'es')),f:c=>({hb:'1d4',hi:c.op})}],
 [/^(shillelagh|garrote magico)$/,{q:'p',me:1,d:MIN,f:c=>({sh:{a:c.atk,d:(c.niv>=17?'2d6':c.niv>=11?'1d12':c.niv>=5?'1d10':'1d8')+(c.mod?(c.mod>0?'+':'')+c.mod:'')}})}],
 [/^fuego feerico$/,{q:'f',cc:1,d:{mn:1},f:()=>({vm:'v',ni:1,x:'No se beneficia de ser invisible y da luz tenue a 10 pies'})}],
 [/^(ver|vision de|detectar) (lo |a los )?invisib/,{q:'p',me:1,f:()=>({vi:1,x:'Ve a las criaturas y objetos invisibles'})}],
 [/^(saeta|rayo|proyectil) (guia|guiador|guiadora)$/,{q:'h',d:{t:'fin',r:1,o:'q'},f:()=>({vm:'v',una:1})}],
 [/^rayo de escarcha$/,{q:'h',d:{t:'ini',r:1,o:'q'},f:()=>({vel:-10})}],
 [/^zancada( prodigiosa)?$/,{q:'p',n:1,nx:1,al:5,f:()=>({vel:10})}],
 [/^(auxilio|ayuda)$/,{q:'p',n:3,al:30,f:c=>({pg:5*Math.max(1,c.nv-1)})}],
 [/^bendicion$/,{q:'p',n:3,nx:1,al:30,cc:1,d:{mn:1},f:()=>({at:'1d4',sv:'1d4'})}],
 [/^perdicion$/,{q:'f',cc:1,d:{mn:1},f:()=>({at:'-1d4',sv:'-1d4'})}],
 [/^maleficio$/,{q:'p',n:1,al:90,cc:1,pasa:1,ot:'Desventaja en las pruebas de',ops:CO,f:c=>({dx:{d:'1d6',t:'necrótico'},cm:{[c.op]:'d'}})}],
 [/^marca del cazador$/,{q:'p',n:1,al:90,cc:1,pasa:1,f:()=>({dx:{d:'1d6',t:'fuerza'}})}],
 [/^escudo$/,{q:'p',me:1,d:{t:'ini',r:1,o:'q'},f:()=>({ca:5,x:'Proyectil mágico no le hace daño'})}],
 [/^escudo de (la )?fe$/,{q:'p',n:1,al:60,cc:1,d:{mn:1},f:()=>({ca:2})}],
 [/^acelerar$/,{q:'p',n:1,al:30,cc:1,d:{mn:1},f:()=>({vx:2,ca:2,sm:{des:'v'},lat:1,x:'Tiene una acción más por turno: un solo ataque con arma, Correr, Destrabarse, Esconderse o Usar'})}],
 [/^armadura (de|del) mago$/,{q:'p',n:1,al:5,f:()=>({cab:13})}],
 [/^piel (robliza|de corteza)$/,{q:'p',n:1,al:5,f:()=>({cab:17,x:'La CA no baja de 17'})}],
 [/^burla (danina|cruel)$/,{q:'f',d:{t:'fin',r:1,o:'t'},f:()=>({am:'d',una:1})}],
 [/^(fragmento|astilla) mental$/,{q:'f',d:{t:'fin',r:1,o:'q'},f:()=>({sv:'-1d4',una:1})}],
 [/^guardia de cuchillas$/,{q:'p',me:1,d:MIN,f:()=>({vs:'-1d4'})}],
 [/^(contorno borroso|borroso)$/,{q:'p',me:1,cc:1,d:{mn:1},f:()=>({vm:'d'})}],
 [/^proteccion contra el bien y el mal$/,{q:'p',n:1,al:5,cc:1,d:{mn:1},f:()=>({vm:'d',vt:EXTR,x:'Esos tipos no lo pueden asustar, encantar ni poseer'})}],
 [/^disipar el bien y el mal$/,{q:'p',me:1,cc:1,d:{mn:1},f:()=>({vm:'d',vt:EXTR})}],
 [/^rayo debilitador$/,{q:'f',rp:1,cc:1,d:{mn:1},ds:{t:'ini',r:1,o:'q'},f:()=>({cm:{fue:'d'},sm:{fue:'d'},dd:'-1d8',x:'También sus ataques con Fuerza van con desventaja'}),s:()=>({am:'d',una:1})}],
 [/^ralentizar$/,{q:'f',rp:1,cc:1,d:{mn:1},f:()=>({vx:.5,ca:-2,svc:{des:'-2'},x:'Sin reacciones; en su turno, acción o adicional, no las dos, y un solo ataque'})}],
 [/^imponer maldicion$/,{q:'f',cc:1,d:{mn:1},ot:'La maldición',ops:()=>CO().map(([k,t])=>[k,'Desventaja en '+t]).concat([['at','Desventaja al atacar a quien lanza'],['dx','+1d8 necrótico con mis ataques'],['tu','Pierde el turno si falla Sabiduría']]),f:c=>c.op==='at'?{am:'d',vq:1}:c.op==='dx'?{dx:{d:'1d8',t:'necrótico'}}:c.op==='tu'?{x:'Al empezar su turno salva Sabiduría o solo puede esquivar'}:{cm:{[c.op]:'d'},sm:{[c.op]:'d'}}}],
 [/^agrandar ?[\/y] ?reducir$/,{q:'f',vol:1,n:1,al:30,cc:1,d:{mn:1},ot:'Efecto',ops:()=>[['a','Agrandar'],['r','Reducir']],f:c=>c.op==='r'?{cm:{fue:'d'},sm:{fue:'d'},wd:'-1d4',tal:-1}:{cm:{fue:'v'},sm:{fue:'v'},wd:'1d4',tal:1}}],
 [/^arma elemental$/,{q:'p',n:1,al:5,cc:1,ot:'Tipo de daño',ops:()=>['ácido','frío','fuego','relámpago','trueno'].map(t=>[t,t]),f:c=>({wa:RA[c.nv]||1,wd:(RA[c.nv]||1)+'d4',wt:c.op})}],
 [/^arma magica$/,{q:'p',n:1,al:5,f:c=>{const n=c.nv>=6?3:c.nv>=3?2:1;return{wa:n,wd:String(n)}}}],
 [/^favor divino$/,{q:'p',me:1,d:MIN,f:()=>({wd:'1d4',wt:'radiante'})}],
 [/^presciencia$/,{q:'p',n:1,al:5,f:()=>({am:'v',cm:{'*':'v'},sm:{'*':'v'},vm:'d'})}],
 [/^pasar sin (dejar )?rastro$/,{q:'p',n:20,al:30,cc:1,d:{mn:1},f:()=>({hb:'10',hi:'15'})}],
 [/^volar$/,{q:'p',n:1,nx:1,al:5,cc:1,d:{mn:1},f:()=>({fly:60})}],
 [/^proteccion contra (el )?veneno$/,{q:'p',n:1,al:5,f:()=>({rd:{r:['veneno']},x:'Ventaja contra el envenenamiento. Si ya estaba Envenenado, sacáselo con 🩹',xr:'Resiste el daño de veneno y tiene ventaja contra el envenenamiento. Si ya estaba Envenenado, sacáselo con 🩹'})}],
 [/^piel petrea$/,{q:"p",n:1,al:5,cc:1,f:()=>({rd:{r:['contundente','cortante','perforante']},xr:"Resiste contundente, cortante y perforante: el daño le entra a la mitad (½)"})}],
 [/^proteccion contra (la )?energia$/,{q:"p",n:1,al:5,cc:1,ot:"Tipo de daño",ops:()=>["ácido","frío","fuego","relámpago","trueno"].map(t=>[t,t]),f:c=>({rd:{r:[nom(c.op)]},xr:"Resiste "+c.op+": ese daño le entra a la mitad (½)"})}],
 [/^resistencia$/,{q:"p",n:1,al:5,cc:1,d:{mn:1},ot:"Tipo de daño",ops:()=>["ácido","contundente","cortante","frío","fuego","necrótico","perforante","radiante","relámpago","trueno","veneno"].map(t=>[t,t]),f:c=>({rx:{d:"1d4",t:nom(c.op)},xr:"Una vez por turno, resta 1d4 al daño de "+c.op+" que reciba"})}],
 [/^santuario$/,{q:'p',n:1,al:30,d:MIN,f:()=>({x:'Quien lo quiera atacar salva Sabiduría o elige otro objetivo; termina si ataca, lanza un conjuro o hace daño'})}],
 [/^(potenciar|mejorar) caracteristica$/,{q:'p',n:1,nx:1,al:5,cc:1,ot:'Ventaja en pruebas de',ops:CO,f:c=>({cm:{[c.op]:'v'}})}],
 [/^embelesar$/,{q:'f',cc:1,d:{mn:1},f:()=>({hb:'-10',hi:'11'})}],
 [/^asesino fantasmal$/,{q:'f',rp:1,cc:1,d:{mn:1},f:c=>({am:'d',cm:{'*':'d'},td:{d:Math.max(4,c.nv)+'d10',t:'psíquico',w:'s'}})}],
 [/^estatica sinaptica$/,{q:'f',rp:1,d:MIN,f:()=>({es:'nublado',at:'-1d6',hb:'-1d6',x:'También resta 1d6 a las salvaciones de concentración'})}],
 [/^baile irresistible/,{q:'f',cc:1,d:{mn:1},f:()=>({am:'d',sm:{des:'d'},vm:'v',x:'Gasta todo su movimiento bailando en el lugar'})}]];
/* Ajustes por nombre: conjuros que el texto solo no alcanza a explicar bien. a = antes de lo corregido a mano (que sigue mandando) · z = al final.
   tele {n pies} = teletransporta · sacar(estados) = los saca al tocar */
const sacar=q=>({k:'saca',me:false,al:5,n:1,tot:0,q,g:{c:[],fijo:0,mod:false,cura:true}});
const AJ=[
 // dev = lo que le vuelve a quien pega cuerpo a cuerpo, según el nivel del espacio; lo pone el Tablero al darse la vida temporal
 [/^(armadura|armor) (de|of) agathys$/,{z:R=>{R.dev=nv=>({x:'Quien le pega cuerpo a cuerpo recibe '+5*Math.max(1,nv)+' de frío, mientras le quede vida temporal'});R.nota.push('A quien te pegue cuerpo a cuerpo le vuelve el mismo número en daño de frío, mientras te quede vida temporal. El DM lo confirma.')}}],
 [/^oscuridad$/,{z:R=>{R.nota.push('Tapa la vista de todos, también la tuya: ni la visión en la oscuridad la atraviesa. Para que vaya con vos (sobre un objeto que llevás), tildá ⭕.')}}],
 [/^(nube de (oscurecimiento|niebla)|nube brumosa)$/,{z:R=>{R.nota.push('Tapa la vista de todos mientras dure. No la atraviesa ni la visión verdadera.')}}],
 [/^esfera de llamas$/,{a:R=>{R.ar={m:'radio',L:5,W:5,em:false};R.f=true;R.e=R.i=R.mv=false},z:R=>{R.re={k:'b',v:30};R.noi=true;R.nota.push('Si la movés al espacio de alguien, también salva: usá el conjuro de nuevo sin gastar.')}}],
 [/^grasa$/,{a:R=>{R.ar={m:'cubo',L:10,W:5,em:false,H:0};R.e=R.f=true;R.i=false},z:R=>{R.dif=true}}],
 [/^mano de bigby$/,{a:R=>{R.at=true;R.sc=R.dS=null;R.es='';R.mi=R.rp=false;R.dA=grupo('5d8','fuerza');R.aq={cerca:true};R.ot='b';R.rev=[]},z:R=>{R.arm={v:60,em:'✋',n:'Mano',t:4};R.emp=null;R.yo=false;R.nota=['Ataca con el puño. Agarrar (Destreza), empujar o interponerse: con el texto y 🩹 Estados.']}}],
 [/^(tanido (por|de) los muertos|toll the dead)$/,{z:R=>{R.nota.push('Si el objetivo ya perdió vida pega con d12: cambia solo si ves su vida o su sangre.')}}],
 [/^duelo forzado$/,{z:R=>{R.yo=false}}],
 [/^enredadera$/,{a:R=>{R.aq={cerca:true};R.ot='b';R.ea='agarrado';R.eu='';R.mi=false},z:R=>{R.arm={v:0,al:30,em:'🌿',n:'Enredadera',t:3};R.tira={n:30,t:5}}}],
 [/^espada de mordenkainen$/,{z:R=>{if(R.arm)R.arm.v=30}}],
 [/^flecha de relampago$/,{a:R=>{R.ar={m:'radio',L:10,W:5,em:false};if(R.dA)R.dA={...R.dA,extra:true};R.nota.push('El 4d8 reemplaza al daño de la flecha (la mitad si falló). Centrá el área en el objetivo.')}}],
 [/^espiritus guardianes$/,{a:R=>{R.ld='e'},z:R=>{R.nota.push('A quien esté adentro, la velocidad le baja a la mitad.')}}],
 [/^fuente de luz lunar$/,{a:R=>{R.sc=R.dS=R.dA=null;R.es='';R.er=null}}],
 [/^(fuerza fantasmal|festin de heroes)$/,{a:R=>{R.ar=null}}],
 [/^globo de invulnerabilidad$/,{a:R=>{R.mv=false}}],
 [/^golpe apresador$/,{a:R=>{R.dS=null}}],
 [/^esfera vitriolica$/,{a:R=>{R.dS=grupo('10d4','ácido')}}],
 [/^flecha acida/,{a:R=>{R.dA=grupo('4d4','ácido');R.nota.push('Si falla, igual hace la mitad del primer daño.')}}],
 [/^golpe de viento acerado$/,{a:R=>{R.ray={n:5,ad:false,tr:false,w:'golpes'};R.nota.push('Un golpe por criatura, hasta cinco distintas.')}}],
 [/^guardian de la fe$/,{a:R=>{R.sc='des';R.dS={c:[],fijo:20,mod:false,cura:false,tp:'radiante'};R.mi=true;R.rev=[]},z:R=>{R.fic={t:4,L:10,mv:0,em:'😇',nom:'Guardián'};R.ar=null;R.e=R.i=true;R.f=false;R.mv=false;R.ld='e';R.nota.push('Se va cuando hizo 60 de daño en total.')}}],
 [/^hoja de fuego$/,{a:R=>{R.ot='a'},z:R=>{R.luz=[10,10]}}],
 [/^(luz|llama permanente|crear llama)$/,{z:R=>{R.luz=[20,20]}}],
 [/^castigo divino$/,{z:R=>{if(R.dA)R.ap={k:'dano',g:R.dA,me:false,al:5,n:1,tot:0,q:[]};R.nota=['Después de pegarle. Contra infernales y muertos vivientes suma 1d8 más.']}}],
 [/^castigo /,{z:R=>{if(R.dA&&R.dA.extra)R.cas=true}}],
 [/^palabra de poder:? matar$/,{z:R=>{R.nota=['Si tiene 100 PG o menos, muere. Si no, 12d12 de daño psíquico.']}}],
 [/^muro de espinas$/,{z:R=>{R.dif=true;R.nota.push('Atravesarlo cuesta cuatro veces el movimiento.')}}],
 [/^mastin fiel/,{z:R=>{R.nota.push('Muerde al empezar cada turno tuyo: volvé a usarlo sin gastar.')}}],
 [/^paso brumoso$/,{z:R=>{R.tele={n:30}}}],
 [/^telarana$/,{a:R=>{R.dS=R.dA=null;R.mi=R.rp=false;R.rev=[]},z:R=>{R.nota=['Al lanzarla nadie salva: salvan al entrar o al empezar su turno adentro. Si se prende fuego, 2d4 de fuego a quien esté ahí.']}}],
 [/choza de leomund$/,{a:R=>{R.mv=false}}],
 [/^resistencia$/,{a:R=>{R.dA=null}}],
 [/^regenerar$/,{z:R=>{if(R.gc)R.ap={k:'cura',g:R.gc,me:false,al:5,n:1,tot:0,q:[]};R.nota.push('Después recupera 1 PG al empezar cada turno suyo: sumalo con ❤.')}}],
 [/^rayo solar$/,{z:R=>{R.nota.push('Mientras dure, con tu Acción podés tirar otra línea: volvé a usarlo sin gastar.')}}],
 [/^puerta dimensional$/,{a:R=>{R.dA=null},z:R=>{R.tele={n:500};R.nota.push('Si llevás a alguien, moveló el DM al lado tuyo.')}}],
 [/^(disipar|disipa) magia$|^dispel magic$/,{z:R=>{R.ap={...sacar([]),k:'disipa',al:120};R.at=false;R.sc=R.dS=R.dA=null;R.es='';R.ar=null;R.rev=[];R.nota=[]}}],
 [/^(restablecimiento|restauracion) menor$/,{z:R=>{R.ap=sacar(['cegado','ensordecido','paralizado','envenenado']);R.nota=[]}}],
 [/^(restablecimiento|restauracion) mayor$/,{z:R=>{R.ap=sacar(['encantado','petrificado']);R.nota=['También puede sacar un nivel de agotamiento o una maldición: eso lo hace el DM.']}}]];
const ajDe=n=>{const k=nom(n),x=AJ.find(([r])=>r.test(k));return x?x[1]:null};
const EF4=[
 // lo que deja un estado (es), lastima por turno o al vencer (td), da vida temporal por turno (tt) o no deja recuperar vida (nc): setup_habilidades.sql
 [/^invisibilidad mejorada$/,{q:'p',n:1,al:5,cc:1,d:{mn:1},f:()=>({es:'invisible'})}],
 [/^invisibilidad$/,{q:'p',n:1,nx:1,al:5,cc:1,f:()=>({es:'invisible',rm:1})}],
 [/^palabra de poder:? aturdir$/,{q:'p',n:1,al:60,rp:'con',f:()=>({es:'aturdido',x:'Solo si tiene 150 PG o menos; si no, velocidad 0 hasta tu próximo turno'})}],
 [/^castigo cegador$/,{q:'p',n:1,al:0,rp:'con',d:MIN,f:()=>({es:'cegado'})}],
 [/^castigo abrasador$/,{q:'p',n:1,al:0,rp:'con',d:MIN,f:c=>({td:{d:Math.max(1,c.nv)+'d6',t:'fuego',w:'i'}})}],
 [/^castigo brillante$/,{q:'p',n:1,al:0,cc:1,d:{mn:1},f:()=>({vm:'v',ni:1,x:'No se beneficia de ser invisible y da luz a 5 pies'})}],
 [/^golpe apresador$/,{q:'f',cc:1,d:{mn:1},f:c=>({td:{d:Math.max(1,c.nv)+'d6',t:'perforante',w:'i',k:'apresado'}})}],
 [/^esfera vitriolica$/,{q:'f',d:{t:'fin',r:1,o:'q'},f:()=>({td:{d:'5d4',t:'ácido',w:'x'}})}],
 [/^flecha acida/,{q:'h',d:{t:'fin',r:1,o:'q'},f:c=>({td:{d:Math.max(2,c.nv||2)+'d4',t:'ácido',w:'x'}})}],
 [/^toque helado$/,{q:'h',d:{t:'fin',r:1,o:'q'},f:()=>({nc:1})}],
 [/^heroismo$/,{q:'p',n:1,nx:1,al:5,cc:1,d:{mn:1},f:c=>({...(c.mod>0?{tt:c.mod}:{}),x:'No puede quedar asustado'})}],
 [/^mal de ojo$/,{q:'f',cc:1,d:{mn:1},ot:'Efecto',ops:()=>[['envenenado','Náuseas (Envenenado)'],['asustado','Pánico (Asustado)'],['inconsciente','Sueño (Inconsciente)']],f:c=>({es:c.op,...(c.op==='inconsciente'?{x:'Se despierta si recibe daño'}:c.op==='asustado'?{x:'Corre para alejarse'}:{})})}],
 [/^orden imperiosa$/,{q:'f',d:{t:'fin',r:1,o:'t'},ot:'Orden',ops:()=>[['a','Acércate'],['d','Detente'],['h','Huye'],['p','Póstrate'],['s','Suelta']],f:c=>({x:({a:'Se acerca por el camino más corto y termina su turno al llegar',d:'En su turno no se mueve ni actúa',h:'Usa su turno para alejarse',p:'Cae derribado y termina su turno',s:'Suelta lo que sostiene y termina su turno'})[c.op]})}],
 [/^duelo forzado$/,{q:'f',cc:1,d:{mn:1},f:()=>({x:'Desventaja al atacar a otros que no sean quien lo desafió; no puede alejarse más de 30 pies'})}],
 [/^esfera elastica/,{q:'f',vol:1,n:1,al:30,cc:1,d:{mn:1},f:()=>({x:'Encerrado en la esfera: nada entra ni sale; rueda a la mitad de su velocidad'})}],
 [/^levitar$/,{q:'f',vol:1,n:1,al:60,cc:1,d:{mn:1},f:()=>({x:'Suspendido hasta 20 pies: solo se mueve agarrándose de algo'})}],
 [/^escudo de fuego$/,{q:'p',me:1,d:{mn:1},ot:'Escudo',ops:()=>[['c','Cálido (resiste frío)'],['f','Frío (resiste fuego)']],f:c=>({rd:{r:[c.op==='f'?'fuego':'frio']},x:'Quien le pega cuerpo a cuerpo recibe 2d8 de '+(c.op==='f'?'frío':'fuego'),xr:c.op==='f'?'Resiste fuego; quien le pega cuerpo a cuerpo recibe 2d8 de frío':'Resiste frío; quien le pega cuerpo a cuerpo recibe 2d8 de fuego'})}],
 [/^fuente de luz lunar$/,{q:'p',me:1,cc:1,d:{mn:1},f:()=>({wd:'2d6',wt:'radiante',rd:{r:['radiante']},x:'Con su reacción ciega a quien lo dañe (Constitución)',xr:'Resiste radiante; con su reacción ciega a quien lo dañe (Constitución)'})}],
 [/^manto del cruzado$/,{q:'p',n:20,al:30,cc:1,d:{mn:1},f:()=>({wd:'1d4',wt:'radiante'})}],
 [/^retirada expeditiva$/,{q:'p',me:1,cc:1,d:{mn:1},f:()=>({x:'Puede Correr con la Acción adicional'})}],
 [/^forma gaseosa$/,{q:'p',n:1,nx:1,al:5,cc:1,f:()=>({fly:10,sm:{fue:'v',des:'v',con:'v'},rd:{r:['contundente','cortante','perforante']},x:'No ataca ni lanza conjuros',xr:'Resiste contundente, cortante y perforante; no ataca ni lanza conjuros'})}],
 [/^libertad de movimiento$/,{q:'p',n:1,nx:1,al:5,f:()=>({x:'Ignora el terreno difícil; la magia no lo frena, apresa ni paraliza; se suelta gastando 5 pies'})}],
 [/^guarda contra la muerte$/,{q:'p',n:1,al:5,f:()=>({x:'La primera vez que caería a 0 PG queda en 1 y termina'})}],
 [/^mente en blanco$/,{q:'p',n:1,al:5,f:()=>({x:'Inmune al daño psíquico y a quedar encantado'})}],
 [/^vision veraz$/,{q:'p',n:1,al:5,f:()=>({x:'Visión verdadera a 120 pies'})}],
 [/^respirar bajo el agua$/,{q:'p',n:10,al:30,f:()=>({x:'Respira bajo el agua'})}],
 [/^trepar cual aracnido$/,{q:'p',n:1,nx:1,al:5,cc:1,f:()=>({x:'Trepa por paredes y techos a su velocidad'})}],
 [/^caida de pluma$/,{q:'p',n:5,al:60,d:MIN,f:()=>({x:'Cae despacio y no recibe daño de caída'})}],
 [/^labia$/,{q:'p',me:1,f:()=>({x:'En pruebas de Carisma puede usar un 15 en lugar del dado'})}],
 [/^carcaj veloz$/,{q:'p',me:1,cc:1,d:{mn:1},f:()=>({x:'Con la Acción adicional hace dos ataques con flechas o virotes'})}],
 [/^fingir muerte$/,{q:'p',n:1,al:5,f:()=>({x:'Parece muerto: cegado, incapacitado y velocidad 0; resiste todo menos psíquico'})}],
 [/^imagen multiple$/,{q:'p',me:1,d:{mn:1},f:()=>({x:'Tres duplicados: si le pegan, tirá 1d6 por cada uno; con 3 o más el golpe va a un duplicado y ese se pierde'})}],
 [/^desplazamiento$/,{q:'p',me:1,d:{mn:1},f:()=>({x:'Al terminar cada turno suyo tirá 1d6: con 4 a 6 desaparece hasta su próximo turno'})}],
 [/^caminar sobre el agua$/,{q:'p',n:10,al:30,f:()=>({x:'Camina sobre cualquier líquido'})}],
 [/^laberinto$/,{q:'p',n:1,al:60,cc:1,d:{mn:10},f:()=>({x:'Encerrado en el laberinto, fuera del mapa: sale con su Acción y una prueba de Inteligencia CD 20'})}],
 [/^indetectable$/,{q:'p',n:1,al:5,f:()=>({x:'No lo encuentra la magia de adivinación'})}]];
EF4.forEach(x=>{x[1].v4=1});EFT.push(...EF4);
const efDe=n=>{const k=nom(n),x=EFT.find(([r])=>r.test(k));return x?x[1]:null};
// en palabras. yo = quién lo lanzó (para el daño de más)
function efTxt(f,yo){if(!f)return '';const sg=t=>String(t).replace(/^(?=\d)/,'+').replace('-','−'),L=[],vd=v=>v==='v'?'ventaja':'desventaja',car=o=>Object.entries(o).map(([k,v])=>vd(v)+' en '+(k==='*'?'todas':CN[k])),pie=n=>typeof uni==='function'?uni(n+' pies'):n+' pies';
 if(f.at&&f.at===f.sv)L.push(sg(f.at)+' a ataques y salvaciones');else{if(f.at)L.push(sg(f.at)+' a los ataques');if(f.sv)L.push(sg(f.sv)+(f.una?' a la próxima salvación':' a las salvaciones'))}
 if(f.hb)L.push(sg(f.hb)+' a '+(f.hi==null||f.hi==='*'?'las pruebas':HB[f.hi]||CN[f.hi]));if(f.vs)L.push(sg(f.vs)+' a quien lo ataque');
 if(f.am)L.push((f.una?'su próximo ataque con ':'ataca con ')+vd(f.am)+(f.vq?' a '+(yo||'quien lo lanzó'):''));if(f.vm)L.push((f.una?'el próximo ataque contra él con ':'lo atacan con ')+vd(f.vm)+(f.vt?' los celestiales, elementales, feéricos, infernales, aberraciones y muertos vivientes':''));
 const s=f.sm?car(f.sm):[],c=f.cm?car(f.cm):[];if(s.length&&s.join()===c.join())L.push('pruebas y salvaciones: '+s.join(', '));else{if(c.length)L.push('pruebas: '+c.join(', '));if(s.length)L.push('salvaciones: '+s.join(', '))}
 if(f.svc)Object.entries(f.svc).forEach(([k,v])=>L.push(sg(v)+' a salvaciones de '+CN[k]));if(f.ca)L.push(sg(f.ca)+' CA');if(f.cab)L.push('CA '+f.cab+(f.cab===13?' + Destreza sin armadura':' como mínimo'));
 if(f.dx)L.push((yo?yo+' le hace ':'quien lo lanzó le hace ')+sg(f.dx.d)+' '+f.dx.t+' cuando le pega');if(f.sh)L.push('bastón o garrote: '+sg(f.sh.a)+' y '+f.sh.d);
 if(f.wa&&String(f.wa)===f.wd)L.push(sg(f.wa)+' a ataque y daño con armas');else{if(f.wa)L.push(sg(f.wa)+' al ataque con armas');if(f.wd)L.push(sg(f.wd)+' de daño '+(f.wt?f.wt+' ':'')+'con armas')}
 if(f.dd)L.push(sg(f.dd)+' a su daño');if(f.vel)L.push(sg(f.vel)+' pies de velocidad');if(f.vx)L.push(f.vx>1?'velocidad doble':'velocidad a la mitad');if(f.fly)L.push('vuela '+pie(f.fly));if(f.pg)L.push(sg(f.pg)+(f.mxv?' de vida máxima (vuelve con un descanso largo)':' de vida máxima y actual'));if(f.tal)L.push(f.tal>0?'un tamaño más grande':'un tamaño más chico');
 if(f.es){const x={invisible:'Invisible',aturdido:'Aturdido',cegado:'Cegado',envenenado:'Envenenado',asustado:'Asustado',inconsciente:'Inconsciente',nublado:'con la Mente nublada'};L.push('queda '+(x[f.es]||f.es)+(f.rm?' hasta que ataque o lance un conjuro':''))}
 if(f.td)L.push(f.td.d+' '+(f.td.t||'de daño')+' '+({i:'al empezar cada turno',f:'al terminar cada turno',x:'cuando se cumpla el plazo',s:'cada vez que falle la salvación'})[f.td.w]+(f.td.k?' mientras siga '+f.td.k:''));if(f.tt)L.push('+'+f.tt+' PG temporales al empezar cada turno');if(f.nc)L.push('no recupera PG');
 if(f.rd)[['r','resiste '],['i','inmune a '],['v','vulnerable a ']].forEach(([g,t])=>{const l=f.rd[g]||[];if(l.length)L.push(t+(l.length>12?'todo el daño':l.map(k=>typeof tdN==='function'?tdN(k):k).join(', ')))});
 if(f.rx)L.push('una vez por turno resta '+f.rx.d+' al daño de '+(typeof tdN==='function'?tdN(f.rx.t):f.rx.t));if(f.wf)L.push(sg(f.wf)+' de daño con Fuerza');
 if(f.lat)L.push('al terminar pierde un turno');if(f.x)L.push(f.x);return L.join(' · ')}

/* ---------- 👻 criaturas invocadas (tanda 4) ----------
   INV va por nombre: {al, tur j|p|s, fin desaparece en 0, dan termina con cualquier daño, gu se puede guardar, una, cc concentración,
     ops(c) → [[clave, texto, cuánto ocupa]], cap(c, clave) = cuántas entran, mix se combinan, u(c, clave) → {n, cr nombre en el Bestiario, em, t talla, v pies, hp, d perfil}, x nota}
   c = {nv nivel del espacio, atk, cd, mod}. Los perfiles son resúmenes propios con el formato de criaturas.datos. */
const cars=(a,b,c,d,e,f)=>({fue:a,des:b,con:c,int:d,sab:e,car:f}),TAM=['','Diminuto','Pequeño','Mediano','Grande','Enorme','Gargantuesco'];
const cc=(c,al,x,y)=>'Ataque cuerpo a cuerpo: '+sgn1(c.atk)+', alcance '+al+' pies. Impacto: '+x+'.'+(y?' '+y:''),ds=(c,al,x,y)=>'Ataque a distancia: '+sgn1(c.atk)+', alcance '+al+' pies. Impacto: '+x+'.'+(y?' '+y:'');
const sgn1=n=>(n>=0?'+':'')+(n||0),multi=c=>{const n=Math.floor(c.nv/2);return n>1?[{n:'Ataque múltiple',t:'Hace '+n+' ataques.'}]:[]};
const pf=(t,ca,v,k,o)=>({tamano:TAM[t],ca,vel:v,car:k,...o});
const OSC='Visión en la oscuridad 60 pies';
// VD 0 para el familiar: [clave en el Bestiario, nombre, emoji, talla, pies, velocidad, CA, PG, características, algo propio]
const FAM=[['arana','Araña','🕷️',1,20,'20 pies, trepar 20 pies',12,1,[2,14,8,1,10,2],'Trepa por paredes y techos sin tirar.'],['buho','Búho','🦉',1,5,'5 pies, volar 60 pies',11,1,[3,13,8,2,12,7],'Sobrevuelo: no provoca ataques de oportunidad al alejarse volando.',{sv:1,o:120}],
 ['cangrejo','Cangrejo','🦀',1,20,'20 pies, nadar 20 pies',11,3,[6,11,10,1,8,2],'Respira en el aire y en el agua.'],['comadreja','Comadreja','🦡',1,30,'30 pies, trepar 30 pies',13,1,[3,16,8,2,12,3],'Muy buen oído y olfato.'],['cuervo','Cuervo','🐦‍⬛',1,10,'10 pies, volar 50 pies',12,2,[2,14,10,5,13,6],'Imita sonidos que haya oído.',{o:0}],
 ['gato','Gato','🐈',1,40,'40 pies, trepar 40 pies',12,2,[3,15,10,3,12,7],'Cae siempre bien parado y ve en la oscuridad.'],['halcon','Halcón','🦅',1,10,'10 pies, volar 60 pies',13,1,[5,16,8,2,14,6],'Vista muy aguda.',{o:0}],['lagarto','Lagarto','🦎',1,20,'20 pies, trepar 20 pies',10,2,[2,11,10,1,8,3],'Trepa por paredes y techos.'],
 ['murcielago','Murciélago','🦇',1,5,'5 pies, volar 30 pies',12,1,[2,15,8,2,12,4],'Ecolocación: visión ciega 60 pies.'],['pulpo','Pulpo','🐙',1,5,'5 pies, nadar 30 pies',12,3,[4,15,11,3,10,4],'Solo respira bajo el agua; suelta tinta para escapar.'],['rana','Rana','🐸',1,20,'20 pies, nadar 20 pies',11,1,[1,13,8,1,8,3],'Salta sin carrera; respira en el aire y en el agua.'],['rata','Rata','🐀',1,20,'20 pies, trepar 20 pies',10,1,[2,11,9,2,10,4],'Se mete entre las criaturas sin provocar ataques.',{sv:1}]];
// ⛓ formas del Pacto de la Cadena (si están en el Bestiario, vale ese perfil): [clave, nombre, emoji, talla, pies, velocidad, CA, PG, características, lo demás]
const A5=(a,x)=>'Ataque cuerpo a cuerpo: '+a+', alcance 5 pies. Impacto: '+x,RMA={n:'Resistencia mágica',t:'Tiene ventaja en las salvaciones contra conjuros y otros efectos mágicos.'},INVI={n:'Invisibilidad',t:'Se vuelve invisible hasta que ataque, haga daño o lance un conjuro.'},CFO=s=>({n:'Cambio de forma',t:'Toma la forma de '+s+', o vuelve a la suya. Solo cambia su velocidad.'});
const CAD=[['diablillo','Diablillo','😈',1,20,'20 pies, volar 40 pies',13,21,[6,17,13,11,12,14],{vd:'1',res:'Frío',inmD:'Fuego, veneno',inmE:'Envenenado',sentidos:'Visión en la oscuridad 120 pies',rasgos:[RMA],acciones:[{n:'Aguijón',t:A5('+5','1d6 + 3 de daño perforante más 2d6 de daño de veneno.')},INVI,CFO('rata, cuervo o araña')]}],
 ['pseudodragon','Pseudodragón','🐉',1,15,'15 pies, volar 60 pies',14,10,[6,15,13,10,12,10],{vd:'1/4',sentidos:'Visión ciega 10 pies, visión en la oscuridad 60 pies, Percepción pasiva 15',rasgos:[RMA],acciones:[{n:'Mordisco',t:A5('+4','1d4 + 2 de daño perforante.')},{n:'Picadura',t:'Tirada de salvación de Constitución CD 12: una criatura que vea a 5 pies. Fallo: 2d4 de daño de veneno y queda Envenenada durante 1 hora. Mientras siga Envenenada también está Inconsciente, hasta que reciba daño o alguien use su acción para despertarla.'}]}],
 ['quasit','Quasit','👿',1,40,'40 pies',13,25,[5,17,10,7,10,10],{vd:'1',res:'Frío, fuego, relámpago',inmD:'Veneno',inmE:'Envenenado',sentidos:'Visión en la oscuridad 120 pies',rasgos:[RMA],acciones:[{n:'Desgarro',t:A5('+5','1d4 + 3 de daño cortante, y el objetivo queda Envenenado hasta el comienzo del próximo turno del quasit.')},INVI,{n:'Asustar (1/día)',t:'Tirada de salvación de Sabiduría CD 10: una criatura a 20 pies. Fallo: queda Asustada durante 1 minuto. Repite la salvación al final de cada uno de sus turnos.'},CFO('murciélago, ciempiés o sapo')]}],
 ['esqueleto','Esqueleto','💀',3,30,'30 pies',14,13,[10,16,15,6,8,5],{vd:'1/4',vul:'Contundente',inmD:'Veneno',inmE:'Agotado, envenenado',sentidos:'Visión en la oscuridad 60 pies',acciones:[{n:'Espada corta',t:A5('+5','1d6 + 3 de daño perforante.')},{n:'Arco corto',t:'Ataque a distancia: +5, alcance 80/320 pies. Impacto: 1d6 + 3 de daño perforante.'}]}],
 ['renacuajo slaad','Renacuajo slaad','🐸',1,30,'30 pies, excavar 10 pies',12,7,[7,15,10,3,5,3],{vd:'1/8',res:'Ácido, frío, fuego, relámpago, trueno',sentidos:'Visión en la oscuridad 60 pies',rasgos:[RMA],acciones:[{n:'Mordisco',t:A5('+4','1d6 + 2 de daño perforante.')}]}],
 ['esfinge de las maravillas','Esfinge de las maravillas','🦁',1,20,'20 pies, volar 40 pies',13,24,[6,17,13,15,12,11],{vd:'1',res:'Necrótico, psíquico, radiante',sentidos:'Visión en la oscuridad 60 pies',rasgos:[RMA],acciones:[{n:'Desgarro',t:A5('+5','1d4 + 3 de daño cortante más 2d6 de daño radiante.')}],reacciones:[{n:'Arranque de ingenio (2/día)',t:'Cuando alguien a 30 pies hace una prueba o una salvación, le suma 2.'}]}],
 ['duende','Duende','🧚',1,10,'10 pies, volar 40 pies',15,10,[3,18,10,14,13,11],{vd:'1/4',sentidos:'Percepción pasiva 13',acciones:[{n:'Espada aguja',t:A5('+6','1d4 + 4 de daño perforante.')},{n:'Arco encantador',t:'Ataque a distancia: +6, alcance 40/160 pies. Impacto: 1 de daño perforante, y el objetivo queda Encantado hasta el comienzo del próximo turno del duende.'},INVI]}],
 ['serpiente venenosa','Serpiente venenosa','🐍',1,30,'30 pies, nadar 30 pies',12,5,[2,15,11,1,10,3],{vd:'1/8',sentidos:'Visión ciega 10 pies',acciones:[{n:'Mordisco',t:A5('+4','1d4 + 2 de daño perforante más 1d6 de daño de veneno.')}]}]];
const espi=(c,base,min,por,ca)=>({hp:base+por*Math.max(0,c.nv-min),ca:ca+c.nv}),UNO=()=>1;
const INV=[
 [/^(encontrar|invocar|hallar|convocar) familiar$/,{al:10,tur:'p',fin:1,gu:1,una:1,fam:1,ops:c=>(c&&c.cad?CAD.map(f=>[f[0],f[2]+' '+f[1]+' ⛓']):[]).concat(FAM.map(f=>[f[0],f[2]+' '+f[1]])),cap:UNO,x:'Tiene su propia iniciativa y no puede atacar. A 100 pies te comunicás con él; con la Acción adicional ves por sus ojos, y puede entregar tus conjuros de toque con su reacción.',
  u:(c,k)=>{const mv=c.cad===2?{mv:c.mv||'volar'}:{},s=c.cad&&CAD.find(z=>z[0]===k);if(s)return{n:s[1],cr:s[0],em:s[2],t:s[3],v:s[4],hp:s[7],d:pf(s[3],s[6],s[5],cars(...s[8]),{na:1,...mv,...s[9]})};
   const f=FAM.find(z=>z[0]===k),o=f[10]||{};return{n:f[1],cr:f[0],em:f[2],t:f[3],v:f[4],hp:f[7],d:pf(f[3],f[6],f[5],cars(...f[8]),{vd:'0',na:1,...mv,...(o.sv?{sv:1}:{}),sentidos:o.o===0?'':'Visión en la oscuridad '+(o.o||30)+' pies',rasgos:[{n:'Propio',t:f[9]}]})}}}],
 [/^invocar feerico$/,{al:90,cc:1,fin:1,cap:UNO,ops:()=>[['al','😊 Alegre'],['bu','😏 Burlón'],['en','😡 Enfurecido']],u:(c,k)=>{const b=espi(c,30,3,10,12);return{n:'Espíritu feérico',em:'🧚',t:2,v:30,hp:b.hp,d:pf(2,b.ca,'30 pies, volar 30 pies',cars(13,16,14,14,11,16),{inmE:'Encantado',sentidos:OSC,
   acciones:[...multi(c),{n:'Hoja feérica',t:cc(c,5,'2d6 + '+(3+c.nv)+' de daño de fuerza')}],adicionales:[{n:'Paso feérico',t:'Se teletransporta hasta 30 pies a un lugar libre que vea. '+(k==='al'?'Alegre: una criatura a 10 pies de donde aparece salva Sabiduría CD '+c.cd+' o queda Encantada por vos y el espíritu 1 minuto, o hasta recibir daño.':k==='bu'?'Burlón: llena de oscuridad mágica un cubo de 10 pies a 5 pies de él hasta el final de su próximo turno.':'Enfurecido: tiene ventaja en su próximo ataque antes de terminar este turno.')}]})}}}],
 [/^invocar (muerto viviente|no muerto)$/,{al:90,cc:1,fin:1,cap:UNO,ops:()=>[['es','💀 Esquelética'],['fa','👻 Fantasmal'],['pu','🧟 Pútrida']],u:(c,k)=>{const b=espi(c,k==='es'?20:30,3,10,11);return{n:'Espíritu muerto viviente',em:k==='es'?'💀':k==='fa'?'👻':'🧟',t:3,v:30,hp:b.hp,d:pf(3,b.ca,k==='fa'?'30 pies, volar 40 pies':'30 pies',cars(12,16,15,4,10,9),{inmD:'Necrótico, veneno',inmE:'Agotado, asustado, envenenado, paralizado',sentidos:OSC,
   rasgos:k==='fa'?[{n:'Paso incorpóreo',t:'Atraviesa criaturas y objetos como terreno difícil; si termina el turno adentro de un objeto recibe 1d10 de daño de fuerza por cada 5 pies que se lo expulsa.'}]:k==='pu'?[{n:'Aura pestilente',t:'Las criaturas (menos vos) que empiecen su turno a 5 pies de él salvan Constitución CD '+c.cd+' o quedan Envenenadas hasta el comienzo de su próximo turno.'}]:[],
   acciones:[...multi(c),k==='es'?{n:'Rayo sepulcral',t:ds(c,150,'2d4 + '+(3+c.nv)+' de daño necrótico')}:k==='fa'?{n:'Toque de la muerte',t:cc(c,5,'1d8 + '+(3+c.nv)+' de daño necrótico','El objetivo queda Asustado de él hasta el final de su próximo turno.')}:{n:'Garra podrida',t:cc(c,5,'1d6 + '+(3+c.nv)+' de daño cortante','Un objetivo Envenenado salva Constitución CD '+c.cd+' o queda Paralizado hasta el final de su próximo turno.')}]})}}}],
 [/^invocar aberracion$/,{al:90,cc:1,fin:1,cap:UNO,ops:()=>[['az','🐙 Azotamentes'],['co','👁️ Contemplador'],['sl','🐸 Slaad']],u:(c,k)=>{const b=espi(c,40,4,10,11);return{n:'Espíritu aberrante',em:k==='az'?'🐙':k==='co'?'👁️':'🐸',t:3,v:30,hp:b.hp,d:pf(3,b.ca,k==='co'?'30 pies, volar 30 pies':'30 pies',cars(16,10,15,16,10,6),{inmD:'Psíquico',sentidos:OSC,
   rasgos:k==='az'?[{n:'Aura susurrante',t:'Al empezar su turno, cada criatura a 5 pies de él salva Sabiduría CD '+c.cd+' o recibe 2d6 de daño psíquico (si no está Incapacitado).'}]:k==='sl'?[{n:'Regeneración',t:'Recupera 5 PG al empezar su turno si tiene al menos 1.'}]:[],
   acciones:[...multi(c),k==='az'?{n:'Golpe psíquico',t:cc(c,5,'1d8 + '+(3+c.nv)+' de daño psíquico')}:k==='co'?{n:'Rayo ocular',t:ds(c,150,'1d8 + '+(3+c.nv)+' de daño psíquico')}:{n:'Garra',t:cc(c,5,'1d10 + '+(3+c.nv)+' de daño cortante','El objetivo no recupera PG hasta el comienzo del próximo turno del espíritu.')}]})}}}],
 [/^invocar infernal$/,{al:90,cc:1,fin:1,cap:UNO,ops:()=>[['de','👹 Demonio'],['di','😈 Diablo'],['yu','👺 Yugoloth']],u:(c,k)=>{const b=espi(c,k==='de'?50:k==='di'?40:60,6,15,12);return{n:'Espíritu infernal',em:k==='de'?'👹':k==='di'?'😈':'👺',t:4,v:40,hp:b.hp,d:pf(4,b.ca,'40 pies'+(k==='de'?', trepar 40 pies':k==='di'?', volar 60 pies':''),cars(13,16,15,10,10,16),{res:'Fuego',inmD:'Veneno',inmE:'Envenenado',sentidos:OSC,
   rasgos:[{n:'Resistencia mágica',t:'Tiene ventaja en las salvaciones contra conjuros y efectos mágicos.'},...(k==='di'?[{n:'Vista de diablo',t:'La oscuridad mágica no le impide ver.'}]:[])],
   acciones:[...multi(c),k==='de'?{n:'Mordisco',t:cc(c,5,'1d12 + '+(3+c.nv)+' de daño necrótico')}:k==='di'?{n:'Golpe ígneo',t:'Ataque cuerpo a cuerpo o a distancia: '+sgn1(c.atk)+', alcance 5 pies o distancia 150/150 pies. Impacto: 2d6 + '+(3+c.nv)+' de daño de fuego.'}:{n:'Garras',t:cc(c,5,'1d8 + '+(3+c.nv)+' de daño cortante','Después se puede teletransportar hasta 30 pies.')},
    ...(k==='de'?[{n:'Estertor mortal',t:'Cuando cae a 0 PG o termina el conjuro, explota. Tirada de salvación de Destreza CD '+c.cd+': cada criatura en una emanación de 10 pies. Fallo: 2d10 + '+c.nv+' de daño de fuego. Éxito: mitad del daño.'}]:[])]})}},nofin:k=>k==='de'}],
 [/^invocar bestia$/,{al:90,cc:1,fin:1,cap:UNO,ops:()=>[['ti','🐺 Tierra'],['ai','🦅 Aire'],['ag','🦈 Agua']],u:(c,k)=>{const b=espi(c,k==='ai'?20:30,2,5,11);return{n:'Espíritu bestial',em:k==='ti'?'🐺':k==='ai'?'🦅':'🦈',t:2,v:30,hp:b.hp,d:pf(2,b.ca,'30 pies'+(k==='ti'?', trepar 30 pies':k==='ai'?', volar 60 pies':', nadar 30 pies'),cars(18,11,16,4,14,5),{sentidos:OSC,...(k==='ai'?{sv:1}:{}),
   rasgos:[k==='ai'?{n:'Sobrevuelo',t:'No provoca ataques de oportunidad al alejarse volando.'}:{n:'Táctica de manada',t:'Tiene ventaja al atacar a quien tenga cerca (5 pies) a un aliado del espíritu que no esté Incapacitado.'}],acciones:[...multi(c),{n:'Desgarrar',t:cc(c,5,'1d8 + '+(4+c.nv)+' de daño perforante')}]})}}}],
 [/^invocar celestial$/,{al:90,cc:1,fin:1,cap:UNO,ops:()=>[['ve','🏹 Vengador'],['de','🛡️ Defensor']],u:(c,k)=>{const b=espi(c,40,5,10,k==='de'?13:11);return{n:'Espíritu celestial',em:'😇',t:4,v:30,hp:b.hp,d:pf(4,b.ca,'30 pies, volar 40 pies',cars(16,14,16,10,14,16),{res:'Radiante',inmE:'Asustado, encantado',sentidos:OSC,
   acciones:[...multi(c),k==='ve'?{n:'Arco radiante',t:'Ataque a distancia: '+sgn1(c.atk)+', distancia 600/600 pies. Impacto: 2d6 + '+(2+c.nv)+' de daño radiante.'}:{n:'Maza radiante',t:cc(c,5,'1d10 + '+(3+c.nv)+' de daño radiante','Él u otro que vea a 10 pies del objetivo gana 1d10 PG temporales.')},{n:'Toque sanador (1/día)',t:'Toca a otra criatura: recupera 2d8 + '+c.nv+' PG.'}]})}}}],
 [/^invocar (constructo|automata)$/,{al:90,cc:1,fin:1,cap:UNO,ops:()=>[['ar','🏺 Arcilla'],['me','⚙️ Metal'],['pi','🗿 Piedra']],u:(c,k)=>{const b=espi(c,40,4,15,13);return{n:'Espíritu autómata',em:k==='ar'?'🏺':k==='me'?'⚙️':'🗿',t:3,v:30,hp:b.hp,d:pf(3,b.ca,'30 pies',cars(18,10,18,14,11,5),{res:'Veneno',inmE:'Agotado, asustado, encantado, envenenado, incapacitado, paralizado, petrificado',sentidos:OSC,
   rasgos:[k==='me'?{n:'Cuerpo ardiente',t:'Quien lo toque o le pegue cuerpo a cuerpo a 5 pies recibe 1d10 de daño de fuego.'}:k==='pi'?{n:'Aura pétrea',t:'Quien empiece su turno a 10 pies y él vea salva Sabiduría CD '+c.cd+' o hasta su próximo turno no hace ataques de oportunidad y su velocidad baja a la mitad.'}:{n:'Arrebato',t:'Reacción: cuando recibe daño, hace un Golpe contra alguien al azar a 5 pies o se mueve hasta la mitad de su velocidad hacia un enemigo.'}],acciones:[...multi(c),{n:'Golpe',t:cc(c,5,'1d8 + '+(4+c.nv)+' de daño contundente')}]})}}}],
 [/^invocar elemental$/,{al:90,cc:1,fin:1,cap:UNO,ops:()=>[['ai','🌪️ Aire'],['ti','🪨 Tierra'],['fu','🔥 Fuego'],['ag','🌊 Agua']],u:(c,k)=>{const b=espi(c,50,4,10,11);return{n:'Espíritu elemental',em:{ai:'🌪️',ti:'🪨',fu:'🔥',ag:'🌊'}[k],t:4,v:40,hp:b.hp,d:pf(4,b.ca,'40 pies'+{ai:', volar 40 pies',ti:', excavar 40 pies',fu:'',ag:', nadar 40 pies'}[k],cars(18,15,17,4,10,16),{res:{ai:'Relámpago, trueno',ti:'Cortante, perforante',fu:'',ag:'Ácido'}[k],inmD:'Veneno'+(k==='fu'?', fuego':''),inmE:'Agotado, envenenado, paralizado, petrificado',sentidos:OSC,
   acciones:[...multi(c),{n:'Golpe',t:cc(c,5,'1d10 + '+(4+c.nv)+' de daño '+{ai:'de relámpago',ti:'contundente',fu:'de fuego',ag:'de frío'}[k])}]})}}}],
 [/^invocar dragon$/,{al:60,cc:1,fin:1,cap:UNO,ops:()=>[['x','🐉 Espíritu dracónico']],u:c=>{const b=espi(c,50,5,10,14);return{n:'Espíritu dracónico',em:'🐉',t:4,v:30,hp:b.hp,d:pf(4,b.ca,'30 pies, volar 60 pies, nadar 30 pies',cars(19,14,17,10,14,14),{res:'Ácido, frío, fuego, relámpago, veneno',inmE:'Asustado, encantado, envenenado',sentidos:'Visión ciega 30 pies, '+OSC.toLowerCase(),
   rasgos:[{n:'Resistencias compartidas',t:'Al aparecer elegís una de sus resistencias: la tenés mientras dure el conjuro.'}],acciones:[{n:'Ataque múltiple',t:'Hace '+Math.max(1,Math.floor(c.nv/2))+' ataques de Desgarrar y usa su Aliento.'},{n:'Desgarrar',t:cc(c,10,'1d6 + '+(4+c.nv)+' de daño perforante')},{n:'Aliento',t:'Tirada de salvación de Destreza CD '+c.cd+': cada criatura en un cono de 30 pies. Fallo: 2d6 de daño del tipo elegido (ácido, frío, fuego, relámpago o veneno). Éxito: mitad del daño.'}]})}}}],
 [/^animar a los muertos$/,{al:10,cc:0,fin:0,mix:1,cap:c=>1+2*Math.max(0,c.nv-3),ops:()=>[['es','💀 Esqueletos',1],['zo','🧟 Zombis',1]],x:'Les das órdenes con la Acción adicional, a 60 pies o menos. Te obedecen 24 horas: para renovar el control de hasta 4, volvé a gastar el conjuro sin crear nuevas.',
  u:(c,k)=>k==='es'?{n:'Esqueleto',cr:'esqueleto',em:'💀',t:3,hp:13,d:pf(3,14,'30 pies',cars(10,16,15,6,8,5),{vd:'1/4',vul:'Contundente',inmD:'Veneno',inmE:'Agotado, envenenado',sentidos:OSC,acciones:[{n:'Espada corta',t:'Ataque cuerpo a cuerpo: +5, alcance 5 pies. Impacto: 1d6 + 3 de daño perforante.'},{n:'Arco corto',t:'Ataque a distancia: +5, distancia 80/320 pies. Impacto: 1d6 + 3 de daño perforante.'}]})}
   :{n:'Zombi',cr:'zombi',em:'🧟',t:3,hp:15,d:pf(3,8,'20 pies',cars(13,6,16,3,6,5),{vd:'1/4',salv:{sab:true},inmD:'Veneno',inmE:'Agotado, envenenado',sentidos:OSC,rasgos:[{n:'Fortaleza de no muerto',t:'Si un daño lo deja en 0, salva Constitución CD 5 + el daño (no si es radiante o crítico): si pasa, queda en 1 PG.'}],acciones:[{n:'Golpe',t:'Ataque cuerpo a cuerpo: +3, alcance 5 pies. Impacto: 1d8 + 1 de daño contundente.'}]})}}],
 [/^crear (muerto viviente|muertos vivientes|no muertos?)$/,{al:10,cc:0,fin:0,ops:c=>[['gu','🧟 Gules']].concat(c.nv>=8?[['gh','🧟‍♂️ Ghasts'],['tu','⚔️ Tumularios']]:[],c.nv>=9?[['mo','🤕 Momias']]:[]),cap:(c,k)=>k==='gu'?Math.max(3,c.nv-3):k==='mo'?2:c.nv>=9?3:2,x:'Solo de noche, sobre cadáveres de humanoides. Les das órdenes con la Acción adicional, a 120 pies o menos, durante 24 horas.',
  u:(c,k)=>({gu:{n:'Gul',cr:'gul',em:'🧟',t:3,hp:22,d:pf(3,12,'30 pies',cars(13,15,10,7,10,6),{vd:'1',inmD:'Veneno',inmE:'Agotado, encantado, envenenado',sentidos:OSC,acciones:[{n:'Ataque múltiple',t:'Hace dos ataques de Mordisco.'},{n:'Mordisco',t:'Ataque cuerpo a cuerpo: +4, alcance 5 pies. Impacto: 1d6 + 2 de daño perforante más 1d6 de daño necrótico.'},{n:'Garra',t:'Ataque cuerpo a cuerpo: +4, alcance 5 pies. Impacto: 1d4 + 2 de daño cortante. Si no es elfo ni no muerto, salva Constitución CD 10 o queda Paralizado hasta el final de su próximo turno.'}]})},
   gh:{n:'Ghast',cr:'ghast',em:'🧟‍♂️',t:3,hp:36,d:pf(3,13,'30 pies',cars(16,17,10,11,10,8),{vd:'2',salv:{sab:true},res:'Necrótico',inmD:'Veneno',inmE:'Agotado, encantado, envenenado',sentidos:OSC,rasgos:[{n:'Hedor',t:'Quien empiece su turno a 5 pies salva Constitución CD 10 o queda Envenenado hasta el comienzo de su próximo turno.'}],acciones:[{n:'Mordisco',t:'Ataque cuerpo a cuerpo: +5, alcance 5 pies. Impacto: 1d8 + 3 de daño perforante más 2d8 de daño necrótico.'},{n:'Garra',t:'Ataque cuerpo a cuerpo: +5, alcance 5 pies. Impacto: 2d6 + 3 de daño cortante. Si no es no muerto, salva Constitución CD 10 o queda Paralizado hasta el final de su próximo turno.'}]})},
   tu:{n:'Tumulario',cr:'tumulario',em:'⚔️',t:3,hp:82,d:pf(3,14,'30 pies',cars(15,14,16,10,13,15),{vd:'3',res:'Necrótico',inmD:'Veneno',inmE:'Agotado, envenenado',sentidos:OSC,acciones:[{n:'Ataque múltiple',t:'Hace dos ataques.'},{n:'Espada necrótica',t:'Ataque cuerpo a cuerpo: +4, alcance 5 pies. Impacto: 1d8 + 2 de daño cortante más 1d8 de daño necrótico.'},{n:'Arco necrótico',t:'Ataque a distancia: +4, distancia 150/600 pies. Impacto: 1d8 + 2 de daño perforante más 1d8 de daño necrótico.'}]})},
   mo:{n:'Momia',cr:'momia',em:'🤕',t:3,hp:58,d:pf(3,11,'20 pies',cars(16,8,15,6,12,12),{vd:'3',salv:{sab:true},vul:'Fuego',inmD:'Necrótico, veneno',inmE:'Agotado, asustado, encantado, envenenado, paralizado',sentidos:OSC,acciones:[{n:'Ataque múltiple',t:'Hace dos ataques de Puño putrefacto y usa Mirada aterradora.'},{n:'Puño putrefacto',t:'Ataque cuerpo a cuerpo: +5, alcance 5 pies. Impacto: 1d10 + 3 de daño contundente más 3d6 de daño necrótico.'}]})}})[k]}],
 [/^animar objetos$/,{al:120,cc:1,fin:1,mix:1,cap:c=>Math.max(1,c.mod),ops:()=>[['me','🪑 Medianos o menores',1],['gr','🛏️ Grandes',2],['en','🗿 Enormes',3]],x:'Les das órdenes con la Acción adicional, a 500 pies o menos.',
  u:(c,k)=>{const n=1+Math.max(0,c.nv-5),t=k==='me'?3:k==='gr'?4:5,x=k==='me'?n+'d4 + 3':k==='gr'?(1+n)+'d6 + '+(3+c.mod):(1+n)+'d12 + '+(3+c.mod);return{n:'Objeto '+(k==='me'?'animado':k==='gr'?'grande':'enorme'),em:k==='me'?'🪑':k==='gr'?'🛏️':'🗿',t,v:30,hp:k==='me'?10:k==='gr'?20:40,d:pf(t,15,'30 pies',cars(16,10,10,3,3,1),{inmD:'Psíquico, veneno',inmE:'Agotado, asustado, encantado, ensordecido, envenenado, paralizado, petrificado',sentidos:'Visión ciega 30 pies',acciones:[{n:'Golpe',t:cc(c,5,x+' de daño de fuerza')}]})}}}],
 [/^corcel fantasma(l)?$/,{al:30,cc:0,tur:'s',fin:1,dan:1,una:1,cap:UNO,ops:()=>[['x','🐎 Corcel']],x:'Se mueve en tu turno, a 100 pies. Montado, vas a su velocidad. Termina si recibe daño; al terminar hay 1 minuto para desmontar.',u:()=>({n:'Corcel fantasma',cr:'caballo de monta',em:'🐎',t:4,v:100,hp:13,d:pf(4,11,'100 pies',cars(16,13,12,2,11,7),{na:1,mo:1})})}],
 [/^sirviente invisible$/,{al:60,cc:0,tur:'s',fin:1,una:1,cap:UNO,ops:()=>[['x','🫥 Sirviente']],x:'No ataca. Con tu Acción adicional lo movés hasta 15 pies y usa un objeto. Termina si se aleja a más de 60 pies de vos.',u:()=>({n:'Sirviente invisible',em:'🫥',t:3,v:15,hp:1,d:pf(3,10,'15 pies',cars(2,10,10,1,10,1),{na:1})})}]];
const INV2=[
 [/^hallar corcel$/,{al:30,cc:0,fin:1,una:1,cap:UNO,ops:()=>[['ce','🐎 Celestial'],['fe','🦄 Feérico'],['in','🔥 Infernal']],x:'Actúa justo después de tu turno; montado van juntos. No lleva concentración: queda hasta que cae o lo despedís.',
  u:(c,k)=>({n:'Corcel sobrenatural',em:k==='ce'?'🐎':k==='fe'?'🦄':'🐴',t:4,v:60,hp:5+10*c.nv,d:pf(4,10+c.nv,'60 pies'+(c.nv>=4?', volar 60 pies':''),cars(18,12,14,6,12,8),{mo:1,sentidos:'Percepción pasiva 11',
   rasgos:[{n:'Vínculo vital',t:'Cuando recuperás PG con un conjuro de nivel 1 o más, el corcel recupera lo mismo si está a 5 pies de vos.'}],acciones:[{n:'Golpe sobrenatural',t:cc(c,5,'1d8 + '+c.nv+' de daño '+{ce:'radiante',fe:'psíquico',in:'necrótico'}[k])}],
   adicionales:[k==='ce'?{n:'Toque sanador (1/día)',t:'Una criatura a 5 pies recupera 2d8 + '+c.nv+' PG.'}:k==='fe'?{n:'Paso feérico (1/día)',t:'Se teletransporta con su jinete hasta 60 pies a un lugar libre que vea.'}:{n:'Mirada infernal (1/día)',t:'Tirada de salvación de Sabiduría CD '+c.cd+', una criatura a 60 pies o menos que vea. Fallo: queda Asustada hasta el final de tu próximo turno.'}]})})}],
 [/^insecto gigante$/,{al:60,cc:1,fin:1,cap:UNO,ops:()=>[['ar','🕷️ Araña'],['av','🐝 Avispa'],['ci','🐛 Ciempiés']],
  u:(c,k)=>({n:k==='ar'?'Araña gigante':k==='av'?'Avispa gigante':'Ciempiés gigante',em:k==='ar'?'🕷️':k==='av'?'🐝':'🐛',t:4,v:40,hp:30+10*Math.max(0,c.nv-4),d:pf(4,11+c.nv,'40 pies, trepar 40 pies'+(k==='av'?', volar 40 pies':''),cars(17,13,15,4,14,3),{sentidos:OSC,
   rasgos:[{n:'Trepar como araña',t:'Trepa por paredes y techos sin tirar.'}],acciones:[...multi(c),{n:'Aguijón venenoso',t:cc(c,10,'1d6 + '+(3+c.nv)+' de daño perforante más 1d4 de daño de veneno')},...(k==='ar'?[{n:'Rayo de telaraña',t:ds(c,60,'1d10 + '+(3+c.nv)+' de daño contundente','La velocidad del objetivo baja a 0 hasta el comienzo del próximo turno del insecto.')}]:[])],
   adicionales:k==='ci'?[{n:'Vómito venenoso',t:'Tirada de salvación de Constitución CD '+c.cd+', una criatura a 10 pies o menos que vea. Fallo: queda Envenenada hasta el comienzo del próximo turno del insecto.'}]:[]})})}]];
INV.push(...INV2);
const invDe=n=>{const k=nom(n),x=INV.find(([r])=>r.test(k));return x?x[1]:null};
// las criaturas que salen: q = {clave: cantidad}
function invLista(e,c,q){const I=invDe(e.n),L=[];if(!I)return L;I.ops(c).forEach(([k])=>{const n=q[k]|0;for(let i=1;i<=n;i++){const u=I.u(c,k);L.push({...u,n:u.n+(n>1?' '+i:'')})}});return L}

// en una línea, para el catálogo
function resumen(e){const R=lee(e),nv=+e.nv||0,g=k=>{const d=dado(e,nv,1,0,k);return d?(d.cura?'💚 ':'💥 ')+d.x+(R[k==='S'?'dS':'dA'].mod?' + mod.':'')+(d.tipo?' '+d.tipo:'')+(d.extra?' (se suma al ataque)':''):''},r=rayos(e,nv,1);
 if(R.inv)return '👻 invoca';
 return[R.ar?'📐 '+FO[R.ar.m]+' de '+R.ar.L+' pies'+(R.ar.m==='linea'?' × '+R.ar.W:'')+(R.mv?' que va con quien lanza':''):'',R.at?'⚔ ataque'+(r>1?' × '+r:''):'',R.ap&&R.ap.k==='disipa'?'✨ termina los conjuros de alguien o de un área':R.ap&&R.ap.k==='saca'?'💚 saca '+R.ap.q.join(', '):R.ap&&R.ap.k!=='dano'?(R.ap.k==='temp'?'🛡 vida temporal ':'💚 cura ')+(R.ap.tot?R.ap.tot+' a repartir':dado(e,nv,1,0,'C').x+(R.ap.g.mod?' + mod.':'')+(R.ap.n>1?' a hasta '+R.ap.n:'')):g('A'),R.sc?'🛡 '+CN[R.sc]:'',g('S')+(R.dS&&R.mi?' (½ si salva)':''),R.luz?'💡 prende una luz':'',R.tele?'✨ teletransporta '+R.tele.n+' pies':'',R.tira?'🪝 atrae '+R.tira.n+' pies':'',R.esp?'🌵 por cada 5 pies que recorren'+(R.dif?', terreno difícil':''):'',R.nube?'⛈ nube de '+R.nube.L+' pies de radio':'',R.fic?(R.fic.un?'🌪 pone un espíritu que agarra de a uno':'🐾 pone una ficha que alcanza a '+R.fic.L+' pies'):'',R.emp?'🫸 empuja '+R.emp.n+' pies':'',R.dan?'🔥 pega sin salvación':'',!R.esp&&R.dif?'🌿 terreno difícil'+(R.dif==='e'?' para los enemigos':''):'',R.ef?'🌟 deja: '+efTxt(R.ef.f({nv,niv:1,mod:0,atk:0,op:R.ef.ops?R.ef.ops()[0][0]:null})):'',R.arm?'⚔ ataca desde una ficha que se mueve '+R.arm.v+' pies':'',R.cu?'💚 cura a los tuyos':'',R.rep?'🔁 repite el daño con la adicional':'',R.re?'🔁 '+(R.re.pg?'cambia de dirección':'se mueve '+R.re.v+' pies')+' '+{a:'con la acción',b:'con la adicional',m:'cuando te movés',i:'sola'}[R.re.k]:'',R.es||R.ea?'🩹 '+(R.es||R.ea):'',R.rp?'🔁 repite':'',[R.e?'al entrar':'',R.i?'al empezar':'',R.f?'al terminar':''].filter(Boolean).join(', ').replace(/^(?=.)/,'🔥 ')].filter(Boolean).join(' · ')}
return{interno:{texto,frases,areas,grupos},lee,dado,area,rayos,ordena,correcciones,grupo,resumen,efDe,efTxt,invDe,invLista,ESTADOS:ESTADOS.map(x=>x[0]).concat('nublado'),TIPOS:[...new Set(Object.values(TIPOS))],CARS:CN}})();
