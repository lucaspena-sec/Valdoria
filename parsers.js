// Lectores de texto pegado (fichas de criatura, conjuros —uno o varios—, ítems y escenas). Los usan solo el panel DM y la ficha.
// Necesitan comun.js cargado ANTES (usan aPies, md, HAB, CATN, RARN...).
// Lee el texto de una ficha de criatura pegado (español o inglés) y devuelve {nombre,tipo,rareza,datos,falta}
// Limpia el texto pegado (PDF, web, Markdown) y lo devuelve como lista de líneas listas para leer
function limpiarFicha(txt){
 const LBL='Clase de armadura|Puntos de (?:golpe|vida)|Velocidad|Desplazamiento|Iniciativa|Salvaciones|Tiradas de salvaci[oó]n|Habilidades|Vulnerabilidad(?:es)?(?: a(?:l)?)?(?: da[ñn]os?)?|Resistencia(?:s)?(?: a(?:l)?)?(?: da[ñn]os?)?|Inmunidad(?:es)?(?: a(?:l)?)?(?: (?:los|las|la))?(?: da[ñn]os?| estados?(?: alterad[oa]s?)?| condici(?:ón|ones)(?: alterad[oa]s?)?)?|Sentidos|Idiomas|Equipo|Equipamiento|Gear|Desaf[ií]o|Valor de desaf[ií]o|Nivel de desaf[ií]o|Armor Class|Hit Points|Speed|Challenge(?: Rating)?|Senses|Languages|Skills|Saving Throws|Damage Vulnerabilities|Damage Resistances|Damage Immunities|Condition Immunities';
 let t=txt.normalize('NFC').replace(/\r\n?/g,'\n')
  .replace(/[\u00a0\u2000-\u200a\u202f\u205f\u3000]/g,' ')
  .replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g,'')
  .replace(/[\u2044\u2215]/g,'/').replace(/\uff1a/g,':')
  .replace(/¼/g,'1/4').replace(/½/g,'1/2').replace(/¾/g,'3/4').replace(/⅛/g,'1/8')
  .replace(/[\u2010\u2011\u2012]/g,'-')
  .replace(/\*{1,3}([^*\n]+?)\*{1,3}/g,'$1').replace(/\*+/g,'')
  .replace(/(^|[\s(])_{1,3}([^_\n]+?)_{1,3}(?=[\s.,;:)]|$)/gm,'$1$2')
  .replace(/([a-záéíóúñü])-\n\s*([a-záéíóúñü])/g,'$1$2');
 // texto corrido o en columnas: cada etiqueta con ":" arranca su propia línea
 t=t.replace(new RegExp('(\\S)[ \\t]+((?:'+LBL+')[ \\t]*:)','gi'),'$1\n$2');
 t=t.replace(/(\S)[ \t]+(FUE\s+DES\s+CON\s+INT\s+SAB\s+CAR|STR\s+DEX\s+CON\s+INT\s+WIS\s+CHA)\s+/g,'$1\n$2\n');
 t=t.replace(/(\S)[ \t]+(ACCIONES ADICIONALES|ACCI[OÓ]N(?:ES)? BONUS|ACCIONES BONIFICADAS|ACCI[OÓ]N BONIFICADA|ACCI[OÓ]N(?:ES)? LEGENDARIAS?|ACCIONES|REACCIONES|RASGOS|ATRIBUTOS|COMPORTAMIENTO|ACTIONS|BONUS ACTIONS|LEGENDARY ACTIONS|REACTIONS)(?=[ \t]+\S)/g,'$1\n$2\n');
 t=t.replace(/^([^\wÁÉÍÓÚÑáéíóúñ\n]*(?:ACCIONES ADICIONALES|ACCI[OÓ]N(?:ES)? BONUS|ACCIONES BONIFICADAS|ACCI[OÓ]N BONIFICADA|ACCI[OÓ]N(?:ES)? LEGENDARIAS?|ACCIONES|REACCIONES|RASGOS|ATRIBUTOS|COMPORTAMIENTO|LEGENDARY ACTIONS|BONUS ACTIONS|ACTIONS|REACTIONS|TRAITS))[ \t]+(?=[A-ZÁÉÍÓÚÑ][a-záéíóúñ])/gm,'$1\n');
 const L=t.split('\n').map(s=>s.replace(/^(?:\s*(?:[>#|•·▪◦●■►▶]+|[-–—]\s))+\s*/,'').replace(/\s*\|\s*$/,'').trim()).filter(s=>s&&!/^[\s|:\-–—]+$/.test(s));
 // etiqueta sola en una línea y su valor en la siguiente (típico de PDF): se unen
 const solo=new RegExp('^(?:'+LBL.replace('|Equipo|Equipamiento|Gear','')+'|CA|PG|VD)\\s*:?$','i'),sec=/^(?:ACCIONES|ACCI[OÓ]N|REACCIONES|RASGOS|ATRIBUTOS|COMPORTAMIENTO|EQUIPO|EQUIPAMIENTO|ACTIONS|REACTIONS|BONUS ACTIONS|LEGENDARY ACTIONS)/;
 for(let i=0;i<L.length-1;i++){if(solo.test(L[i])&&!solo.test(L[i+1])&&!sec.test(L[i+1])){L[i]=L[i].replace(/\s*:?$/,'')+': '+L[i+1];L.splice(i+1,1)}}
 // pegado en una sola línea: el nombre viene pegado al tipo y a veces las acciones también
 if(L.length&&L[0].includes(',')){const mm=/\b(?:Tiny|Small|Medium|Large|Huge|Gargantuan|Diminut[oa]|Peque[ñn][oa]|Median[oa]|Grande|Enorme|Gargantuesc[oa])\b/i.exec(L[0]);
  if(mm&&mm.index>0){let cut=mm.index;const tm=L[0].slice(0,cut).match(/\s(?:Muert[oa]s?\s+viviente|No[- ]?muert[oa]s?|Aberraci[oó]n|Bestia|Celestial|Cieno|Constructo|Drag[oó]n|Elemental|Fe[eé]rico|Gigante|Humanoide|Infernal|Diablo|Demonio|Aut[oó]mata|Monstruosidad|Planta)\s*$/i);
   if(tm)cut=tm.index;const nom=L[0].slice(0,cut).trim(),resto=L[0].slice(cut).trim();if(nom&&resto)L.splice(0,1,nom,resto)}}
 if(txt.split('\n').filter(s=>s.trim()).length<=3)return L.flatMap(l=>l.length>250?l.replace(/([.!?])\s+([A-ZÁÉÍÓÚÑ][^.:\n]{2,40}\.\s+(?=Ataque|Attack|Melee|Ranged|El |La |Los |Las |Un |Una |Cuando|Si |Cada|Hasta))/g,'$1\n$2').split('\n'):[l]);
 return L}

// Arma párrafos con renglones pegados: une los renglones cortados (típico de PDF) y respeta el punto y aparte.
// Párrafo nuevo = línea en blanco, viñeta o número de lista, o renglón que termina en . ! ? : y queda más corto que los demás.
// Si el texto no viene cortado (renglones largos, copiado de una web) cada renglón es un párrafo. pre = largo extra del 1.er renglón.
// renglón de frecuencia de un Lanzamiento de conjuros ("A voluntad:", "2/día cada uno:", "Nivel 1 (4 espacios):"…)
const _LZFREQ=/^(?:A voluntad|At will|\d+\s*\/\s*(?:d[ií]a|day)|Trucos?|Cantrips?|Nivel \d|Level \d|\d+\s*(?:st|nd|rd|th|er|º|°)?[\s-]*(?:level|nivel))[^:]{0,40}:/i;
function _parrL(ls,pre){
 ls=(ls||[]).map(s=>String(s??'').trim());
 const ll=ls.map((s,i)=>s?s.length+(i==0?(pre||0):0):0).filter(Boolean);if(!ll.length)return '';
 const mx=Math.max(...ll),cortado=mx<=110&&ll.length>=2,LISTA=/^(?:[•◦·▪●■►▶*\-–—]\s|\d{1,2}[.)]\s|[a-z]\)\s)/;
 let out='',prev=null,len=0,blanco=false;
 ls.forEach((s,i)=>{
  if(!s){if(out)blanco=true;return}
  const n=s.length+(i==0?(pre||0):0);
  if(!out)out=s;
  else if(blanco)out+='\n\n'+s;
  else if(LISTA.test(s)||_LZFREQ.test(s))out+='\n'+s;
  else if(!cortado||(/[.!?:»”")]$/.test(prev)&&len<mx*0.85&&/^[A-ZÁÉÍÓÚÑ¡¿«“"(0-9]/.test(s)))out+='\n\n'+s;
  else out+=' '+s;
  prev=s;len=n;blanco=false});
 return out}

// Lista de equipo de una ficha de criatura → [{n, q}] ("20 flechas", "Flechas (20)", "Daga x2", "… y …")
function _eqLista(t){
 return String(t||'').replace(/\((\d+)\)/g,' x$1 ').replace(/\([^)]*\)/g,' ').replace(/[ \t]+/g,' ').split(/[,;•·\n]|\s+y\s+|\s+and\s+/i).map(x=>{x=x.trim().replace(/\.$/,'');let q=1,r;
  // "Arma principal: Espada larga" → el objeto; "Espada larga: 1d8 cortante" → el nombre
  if((r=/^(?:armas?|armaduras?|escudos?|objetos?|mano|principal|secundari[ao]|munici[oó]n)\b[^:]{0,25}:\s*(.+)$/i.exec(x)))x=r[1];else x=x.replace(/\s*:.*$/,'');
  if((r=/^[x×]\s*(\d+)\s+(.+)$/i.exec(x))){q=+r[1];x=r[2]}
  if((r=/^(\d+)\s+(.+)$/.exec(x))){q=+r[1];x=r[2]}
  if((r=/^(.+?)\s*[x×]\s*(\d+)$/i.exec(x))){x=r[1];q=+r[2]}
  x=x.replace(/^(?:con |lleva |usa )?(?:un|una|unos|unas|el|la|los|las|su|sus|a|an)\s+/i,'').replace(/^con\s+/i,'').replace(/[.*_]+$/,'').trim();
  return{n:x.charAt(0).toUpperCase()+x.slice(1),q:Math.max(1,Math.min(99,q))}}).filter(x=>x.n&&x.n.length<=80&&!/^(?:ningun[oa]?|nada|none|natural|armadura natural|natural armor|[\d\W]+)$/i.test(x.n))}

// Nombres de arma que aparecen en los ataques de una criatura ("Espada corta", "Ataque con daga")
function armasDe(d){const out=[];['acciones','adicionales','reacciones'].forEach(g=>(d[g]||[]).forEach(e=>{if(!/ataque|attack|impacto|\bhit\b|da[ñn]o|damage/i.test(e.t||''))return;
  String(e.n||'').replace(/\([^)]*\)/g,' ').split(/\s+(?:o|u|y|or|and)\s+|\s*[\/,]\s*/i).forEach(n=>{n=n.trim().replace(/^(?:(?:doble|m[uú]ltiples?)\s+)?(?:ataques?|golpes?|tajos?|estocadas?|disparos?|cortes?|lanzar)\s+(?:(?:de|del|con|a)\s+)?(?:(?:su|la|el|una?)\s+)?/i,'').trim();if(n)out.push(n)})})); return out}
function leerCriatura(txt){
 txt=txt.normalize('NFC').replace(/[\u00a0\u2009\u202f\u200b]/g,' ');
 const AL={fue:'FUE|STR|Fuerza|Strength',des:'DES|DEX|Destreza|Dexterity',con:'CON|Constituci[oó]n|Constitution',int:'INT|Inteligencia|Intelligence',sab:'SAB|WIS|Sabidur[ií]a|Wisdom',car:'CAR|CHA|Carisma|Charisma'};
 const SK=[['Acrobacias|Acrobatics',0],['Arcanos|Arcana|Conocimiento arcano|Arcano',1],['Atletismo|Athletics',2],['Enga[ñn]o|Enga[ñn]ar|Deception',3],['Historia|History',4],['Interpretaci[oó]n|Actuaci[oó]n|Performance',5],['Intimidaci[oó]n|Intimidar|Intimidation',6],['Investigaci[oó]n|Investigation',7],['Juego de manos|Prestidigitaci[oó]n|Sleight of Hand',8],['Medicina|Medicine',9],['Naturaleza|Nature',10],['Percepci[oó]n|Perception',11],['Perspicacia|Intuici[oó]n|Insight',12],['Persuasi[oó]n|Persuadir|Persuasion',13],['Religi[oó]n|Religion',14],['Sigilo|Stealth',15],['Supervivencia|Survival',16],['Trato con animales|Manejo de animales|Trato animal|Animal Handling',17]];
 const TP=[['aberraci|aberration','Aberración'],['bestia|beast','Bestia'],['celestial','Celestial'],['cieno|ooze','Cieno'],['constructo|construct|aut[oó]mata|automaton','Constructo'],['drag[oó]n|dragon','Dragón'],['elemental','Elemental'],['fe[eé]rico|fey|hada','Feérico'],['gigante|giant','Gigante'],['humanoide|humanoid','Humanoide'],['infernal|fiend|diabl|demoni|devil|demon','Infernal'],['monstruosidad|monstrosity','Monstruosidad'],['muert[oa]s? viviente|no[- ]?muert|undead','No muerto'],['planta|plant','Planta']];
 const TM={tiny:'Diminuto',diminut:'Diminuto',small:'Pequeño',peque:'Pequeño',medium:'Mediano',median:'Mediano',large:'Grande',grande:'Grande',huge:'Enorme',enorme:'Enorme',gargantuan:'Gargantuesco',gargantuesc:'Gargantuesco'};
 // la especie que aparece primero en el texto ("Infernal (diablo)", "Autómata mediano")
 const especie=t=>{let b=null;TP.forEach(([re,n])=>{const i=String(t).search(new RegExp(re,'i'));if(i>=0&&(!b||i<b.i))b={i,n}});return b&&b.n};
 const m=aPies;
 const L=limpiarFicha(txt);
 const d={desc:'',tamano:'Mediano',alin:'',vd:'0',ca:0,caNota:'',pg:0,dados:'',ini:null,vel:'',car:{fue:10,des:10,con:10,int:10,sab:10,car:10},salv:{},hab:Array(18).fill(0),res:'',vul:'',inmD:'',inmE:'',sentidos:'',idiomas:'',rasgos:[],acciones:[],adicionales:[],reacciones:[],legendarias:[],notas:''};
 let nombre=(L.shift()||'Criatura sin nombre').replace(/^#+\s*/,'');if(nombre===nombre.toUpperCase()&&/[A-ZÁÉÍÓÚÑ]{2}/.test(nombre))nombre=nombre.charAt(0)+nombre.slice(1).toLowerCase();let tipo='Humanoide',tipoOk=false;
 const consumida=new Set();
 // tamaño, especie y alineamiento
 const SZ=/\b(Tiny|Small|Medium|Large|Huge|Gargantuan|Diminut[oa]|Peque[ñn][oa]|Median[oa]|Grande|Enorme|Gargantuesc[oa])\b/i;
 const sz=L.findIndex((l,i)=>i<3&&SZ.test(l.split(',')[0]));
 if(sz>=0){consumida.add(sz);const l=L[sz],w=l.split(',')[0].match(SZ)[1].toLowerCase();
  d.tamano=Object.entries(TM).find(([k])=>w.startsWith(k))[1];
  const partes=l.split(','),pt=partes[0].toLowerCase();
  const t=especie(pt);if(t){tipo=t;tipoOk=true}
  d.alin=partes.slice(1).join(',').trim()}
 // la especie puede venir en otra línea: "Tipo: Diablo" o "Autómata, sin alineamiento"
 for(let i=0;!tipoOk&&i<Math.min(5,L.length);i++){if(consumida.has(i))continue;
  const r=/^(?:Tipo|Especie|Type)(?: de criatura)?\s*:\s*(.+)$/i.exec(L[i]),p=(r?r[1]:L[i]).split(','),t=especie(p[0]);
  if(!t||!r&&(p[0].length>45||/[.:]/.test(L[i])||p.length<2&&p[0].trim().split(' ').length>2))continue;
  tipo=t;tipoOk=true;consumida.add(i);if(!d.alin)d.alin=p.slice(1).join(',').trim()}
 const T=L.join('\n');
 // características
 let n=0;for(const [k,al] of Object.entries(AL)){const r=T.match(new RegExp('(?:^|[\\s|])(?:'+al+')\\s*:?\\s*(\\d{1,2})(?!\\d)','im'));if(r){d.car[k]=+r[1];n++}}
 if(n<6){const h=L.findIndex(l=>(l.match(/\b(STR|DEX|CON|INT|WIS|CHA|FUE|DES|SAB|CAR)\b/gi)||[]).length>=5);
  if(h>=0&&L[h+1]){const v=[...L[h+1].matchAll(/(\d{1,2})\s*\(/g)].map(x=>+x[1]);if(v.length>=6){['fue','des','con','int','sab','car'].forEach((k,i)=>d.car[k]=v[i]);n=6;consumida.add(h);consumida.add(h+1)}}}
 const KEY=[['ca',/^(?:CA|AC|Clase de armadura|Armor Class)\b\s*:?\s*(\d+)\s*(?:\(([^)]*)\))?/i],['pg',/^(?:PG|HP|Puntos de golpe|Puntos de vida|Hit Points)\b\s*:?\s*(\d+)\s*(?:\(([^)]*)\))?/i],['vel',/^(?:Velocidad|Desplazamiento|Speed)\b\s*:?\s*(.+)/i],['ini',/^(?:Iniciativa|Initiative)\b\s*:?\s*([+\-−]?\d+)/i],['salv',/^(?:Salvaciones|Tiradas de salvaci[oó]n|Saving Throws|Saves)\b\s*:?\s*(.+)/i],['hab',/^(?:Habilidades|Skills)\b\s*:?\s*(.+)/i],['vul',/^(?:Vulnerabilidad(?:es)?(?: a(?:l)?)?(?: da[ñn]os?)?\s*:\s*|Vulnerabilidad(?:es)? a(?:l)? da[ñn]os?\b\s*:?\s*|Vulnerabilidades\b\s*:?\s*|(?:Damage )?Vulnerabilities\b\s*:?\s*)(.+)/i],['res',/^(?:Resistencia(?:s)?(?: a(?:l)?)?(?: da[ñn]os?)?\s*:\s*|Resistencia(?:s)? a(?:l)? da[ñn]os?\b\s*:?\s*|Resistencias\b\s*:?\s*|(?:Damage )?Resistances\b\s*:?\s*)(.+)/i],['inmE',/^(?:Inmunidad(?:es)?(?: a(?:l)?)?(?: (?:los|las|la))? (?:estados?|condici(?:ón|ones))(?: alterad[oa]s?)?\b\s*:?\s*|Condition Immunities\b\s*:?\s*)(.+)/i],['inmD',/^(?:Inmunidad(?:es)?(?: a(?:l)?)?(?: da[ñn]os?)?\s*:\s*|Inmunidad(?:es)? a(?:l)? da[ñn]os?\b\s*:?\s*|Inmunidades\b\s*:?\s*|(?:Damage )?Immunities\b\s*:?\s*)(.+)/i],['sentidos',/^(?:Sentidos|Senses)\b\s*:?\s*(.+)/i],['idiomas',/^(?:Idiomas|Languages)\b\s*:?\s*(.+)/i],['pb',/^(?:Bonificador(?: por)? (?:de )?competencia|Proficiency Bonus)\b.*/i],['vd',/^(?:VD|CR|(?:Valor|Nivel) de desaf[ií]o|Desaf[ií]o|Challenge(?: Rating)?)\b\s*:?\s*([\d\/]+)/i]];
 // títulos de sección. "Acción bonus" = acción adicional · "Atributos" = Rasgos · "Comportamiento" = Acciones
 const BON='acci[oó]n(?:es)? (?:adicional(?:es)?|(?:de )?bonus|bonificad[ao]s?|de bonificaci[oó]n|extras?)|bonus actions?',PAR='(?:\\s*\\([^)]*\\))?',rx=s=>new RegExp('^(?:'+s+')'+PAR+'$','i');
 const SEC=[['rasgos',rx('(?:Rasgos|Atributos)(?: especiales)?|Habilidades especiales|Traits')],['acciones',rx('Acciones|Actions|Comportamientos?')],['adicionales',rx(BON)],['reacciones',rx('Reacci[oó]n(?:es)?|Reactions?')]];
 // el título y el texto en el mismo renglón: "Acción bonus: Paso veloz. Se mueve…" (en singular vale solo para esa; en plural abre la sección)
 const INL=[['adicionales',BON,'Acción adicional'],['reacciones','reacci[oó]n(?:es)?|reactions?','Reacción'],['acciones','acciones|actions|comportamientos?','Acción'],['rasgos','rasgos|traits','Rasgo']].map(([g,s,n])=>[g,new RegExp('^('+s+')'+PAR+'\\s*[:.—–-]\\s*(.+)$','i'),n]);
 const LEG=/^(Acci[oó]n(?:es)? legendarias?|Legendary Actions?)\b(?! uses)[\s:.—–-]*(.*)$/i;
 const EQL='(?:Equipo|Equipamiento|Inventario|Armamento|Armas|Armas y armaduras?|Armaduras? y armas|Objetos|Gear|Equipment)(?: (?:y|and) [a-záéíóúñ]+)?'+PAR;
 const EQK=new RegExp('^'+EQL+'\\s*:\\s*(\\S.*)$','i'),EQK2=/^(?:Equipo|Equipamiento|Gear)\s+([A-ZÁÉÍÓÚÑ0-9].*)$/,EQK3=/^(?:EQUIPO|EQUIPAMIENTO|GEAR)\s+(\S.*)$/,EQH=new RegExp('^'+EQL+'$','i');
 const NOMB=/^([A-ZÁÉÍÓÚÑ][^.:\n]{1,60}?)\s*:\s+(.+)$/,NONOM=/^(?:Impacto|Fallo|Acierto|[EÉ]xito|Fracaso|Tirada|Ataque (?:cuerpo|a distancia|de arma|con arma)|Salvaci[oó]n|Desencadenante|Respuesta|Alcance|Da[ñn]o|Efecto|Usos?|Hit|Miss|Melee|Ranged|Trigger|Response|Success|Failure|Legendary|Nivel|A voluntad|Trucos?)\b/i;
 const NUMP={una:1,dos:2,tres:3,cuatro:4,cinco:5,one:1,two:2,three:3,four:4,five:5};
 // texto que presenta las acciones legendarias: de ahí salen los usos por ronda
 const leg=t=>{const g=d.leg=d.leg||{},a=/(?:\busos?\b[^:\d]{0,40}|legendary action uses)\s*:?\s*(\d+)(?:\s*\((\d+)[^)]*\))?/i.exec(t),b=/(\d+|una|dos|tres|cuatro|cinco|one|two|three|four|five)\s+(?:acci[oó]n(?:es)? legendarias?|legendary actions?)/i.exec(t),c=/^\(?\s*(\d+)\b/.exec(t);
  if(!g.n){if(a){g.n=+a[1];if(a[2])g.g=+a[2]}else if(b)g.n=+b[1]||NUMP[b[1].toLowerCase()];else if(c)g.n=+c[1]}
  if(t.length>25||g.t)g.t=(g.t?g.t+'\n':'')+t};
 const ENT=/^([A-ZÁÉÍÓÚÑ0-9][^.:\n]{1,70}?)\.\s+(.+)$/;
 const RUIDO=/^(?:(?:FUE|DES|CON|INT|SAB|CAR|STR|DEX|WIS|CHA|MOD|SAVE|SALV)\b[\s\d+\-−()\/]*)+$|^[\d\s()+\-−]+$/i;
 let sec=null,cur=null,vistoClave=false,ult=null,dosP=false,eqN=0,eqE=false;const skillsTxt=[],salvTxt=[];
 const eqMas=t=>{d.eqTxt=d.eqTxt?d.eqTxt+(/^[a-záéíóúñ]/.test(t)?' ':'\n')+t:t};
 L.forEach((l,i)=>{
  if(consumida.has(i))return;
  const h=l.replace(/^[^A-Za-zÁÉÍÓÚÑÜáéíóúñü\d(+\-−¿¡"“«]+/,''),hs=h.replace(/\s*[:.]$/,''),may=/^[A-ZÁÉÍÓÚÑ]/.test(h);
  const s=SEC.find(([,re])=>re.test(hs));
  if(s){ // "Atributos" arriba de la tabla de características no es la sección de rasgos
   if(/^atributos/i.test(hs)&&L.slice(i+1,i+3).some(x=>/^\W*(?:FUE|DES|STR|DEX|Fuerza|Destreza|Strength)\b/i.test(x)))return;
   sec=s[0];cur=null;ult=null;dosP=false;return}
  let r0=may&&LEG.exec(h);
  if(r0){const resto=r0[2].trim(),uno=/^(?:acci[oó]n|legendary action)$/i.test(r0[1].replace(/ legendarias?$/i,'')),re=ENT.exec(resto)||NOMB.exec(resto);
   sec='legendarias';cur=null;ult=null;dosP=false;
   if(resto){if(uno||re&&re[1].split(' ').length<=8&&!/legendari|legendary|\busos?\b/i.test(re[1])){cur=re?{n:re[1].trim(),t:re[2].trim()}:{n:'Acción legendaria',t:resto};d.legendarias.push(cur)}else leg(resto)}
   return}
  // equipo: "Equipo: …" en cualquier parte de la ficha, o un título "Equipamiento" con la lista abajo
  r0=EQK.exec(h)||(!sec&&EQK2.exec(h))||EQK3.exec(h);
  if(r0){if(d.eqTxt)d.eqTxt+='\n';eqMas(r0[1].trim());cur=null;ult='eqTxt';if(sec=='eq')sec=null;return}
  if(EQH.test(hs)){sec='eq';cur=null;ult=null;eqN=0;eqE=false;return}
  for(const [g,re,nom] of INL){const r=may&&re.exec(h);if(!r)continue;
   const t=r[2].trim(),x=ENT.exec(t)||NOMB.exec(t);cur=x&&x[1].split(' ').length<=8?{n:x[1].trim(),t:x[2].trim()}:{n:nom,t};
   if(/s$/i.test(r[1])&&!/bonus$/i.test(r[1])||/^(?:acciones|comportamiento)/i.test(r[1])||!sec||sec=='eq')sec=g;
   d[g].push(cur);ult=null;return}
  if(sec){const x=/^([A-ZÁÉÍÓÚÑ][^.:()\n]{1,60}\([^)]*\))\s*:\s+(.+)$/.exec(l);if(x&&!NONOM.test(l))l=x[1]+'. '+x[2]}
  if(sec=='eq'){
   if(KEY.some(([,re])=>re.test(l)))sec=null;
   else{const x=ENT.exec(l);
    if(x&&(!eqN||eqE)){eqE=true;eqN++;d.eqTxt=(d.eqTxt?d.eqTxt+'\n':'')+x[1];return}
    if(x)sec='rasgos';
    else{if(!eqE||l.length<40&&!/\.$/.test(l)){eqN++;eqMas(l)}return}}}
  if(!sec||!cur||!ENT.test(l)){
   const kv=KEY.find(([,re])=>re.test(l));
   if(kv&&(!sec||sec=='rasgos'&&!cur)||kv&&!ENT.test(l)&&!sec){
    const r=l.match(kv[1]);vistoClave=true;ult=['vel','salv','hab','vul','res','inmE','inmD','sentidos','idiomas'].includes(kv[0])?kv[0]:null;
    if(kv[0]=='ca'){d.ca=+r[1];d.caNota=(r[2]||'').trim();
     if(!d.caNota){const x=/^\D*\d+\s*[,;:—–-]?\s+([A-Za-zÁÉÍÓÚÑáéíóúñ][A-Za-zÁÉÍÓÚÑáéíóúñ ,+\d]{3,60})$/.exec(l);if(x&&!/iniciativa|initiative|\bPG\b|\bHP\b|puntos|hit points|velocidad|speed/i.test(x[1]))d.caNota=x[1].trim()}}
    else if(kv[0]=='pg'){d.pg=+r[1];d.dados=(r[2]||'').trim()}
    else if(kv[0]=='ini'){d.ini=+r[1].replace('−','-')}
    else if(kv[0]=='salv')salvTxt.push(r[1]);
    else if(kv[0]=='hab')skillsTxt.push(r[1]);
    else if(kv[0]=='vd')d.vd=r[1];
    else if(kv[0]=='pb'){}
    else d[kv[0]]=(d[kv[0]]?d[kv[0]]+'; ':'')+r[1].trim();
    return}}
  if(RUIDO.test(l))return;
  let e=l.match(ENT);
  // fichas con "Nombre: texto" en vez de "Nombre. texto" (lo decide el primer renglón de la sección)
  if(!e&&sec&&(!cur||dosP)&&!NONOM.test(l)&&!KEY.some(([,re])=>re.test(l))){const x=NOMB.exec(l);if(x&&x[1].split(' ').length<=7){e=x;dosP=true}}
  if(ult=='eqTxt'&&!(e&&e[1].split(' ').length<=8)){eqMas(l);return}
  if(sec=='legendarias'&&!cur&&(!(e&&e[1].split(' ').length<=8)||/(?:puede|can take|usos|uses|recupera|regains).*(?:legendari|legendary)|(?:legendari|legendary).*(?:usos|uses)/i.test(l)||(d.leg&&d.leg.t&&!/[.!?:)]$/.test(d.leg.t)))){leg(l);return}
  if(ult&&!sec&&!(e&&e[1].split(' ').length<=8)){if(ult=='salv')salvTxt[salvTxt.length-1]+=' '+l;else if(ult=='hab')skillsTxt[skillsTxt.length-1]+=' '+l;else d[ult]+=' '+l;return}
  ult=null;
  if(e&&e[1].split(' ').length<=8&&!(cur&&!/[.!?)"”»]$/.test(cur.t)&&!_LZFREQ.test(cur.t.split('\n').pop()))){if(!sec){if(!vistoClave)return d.notas+=(d.notas?'\n':'')+l;sec='rasgos'}cur={n:e[1].trim(),t:e[2].trim()};d[sec].push(cur);return}
  if(cur){cur.t+='\n'+l;return}
  d.notas+=(d.notas?'\n':'')+l});
 // lo que se usa como acción bonus va a Acciones adicionales aunque la ficha lo traiga en Rasgos o Acciones
 {const enPar=new RegExp('\\(([^)]*?)(?:'+BON+')([^)]*)\\)','i'),reaPar=/\(([^)]*?)(?:reacci[oó]n|reaction)([^)]*)\)/i,ini=new RegExp('^(?:(?:como|con|usando|usa|gasta|as|using)\\s+)?(?:una?\\s+|su\\s+|a\\s+|its\\s+)?(?:'+BON+')(?![a-záéíóúñ])','i'),
   enm=new RegExp('(?:como|con|usar|usando|gastar|gastando|as|use|using)\\s+(?:una?\\s+|su\\s+|a\\s+|its\\s+)?(?:'+BON+')(?![a-záéíóúñ])','i'),ajeno=/^(?:el objetivo|la criatura|las criaturas|una criatura|cada criatura|cualquier criatura|un aliado|the target|a creature|each creature)/i;
  ['rasgos','acciones'].forEach(g=>{d[g]=d[g].filter(e=>{if(cjLz(e.n))return true;
   const pr=e.t.replace(/\n/g,' ').split(/\.(?:\s|$)/)[0];let a=null,p=null;
   if((p=enPar.exec(e.n)))a='adicionales';else if((p=reaPar.exec(e.n)))a='reacciones';
   else if(ini.test(e.t)||g=='rasgos'&&enm.test(pr)&&!ajeno.test(pr))a='adicionales';
   if(!a)return true;
   if(p){const q=(p[1]+' '+p[2]).replace(/^[\s,;:/]+|[\s,;:/]+$/g,'');e.n=e.n.replace(p[0],q?'('+q+')':'').replace(/\s+/g,' ').trim()||e.n}
   d[a].push(e);return false})})}
 if(d.leg){if(d.leg.t)d.leg.t=m(_parrL(d.leg.t.split('\n')));if(!d.leg.n&&!d.leg.t)delete d.leg}
 // salvaciones y habilidades
 const nv=Math.max(0,+(d.vd.includes('/')?d.vd.split('/')[0]/d.vd.split('/')[1]:d.vd)||0),pb=nv<5?2:nv<9?3:nv<13?4:nv<17?5:nv<21?6:nv<25?7:nv<29?8:9;
 salvTxt.join(',').split(/[,;]/).forEach(t=>{for(const [k,al] of Object.entries(AL)){if(new RegExp('^\\s*(?:'+al+')\\b','i').test(t)&&/[+\-−]\d/.test(t))d.salv[k]=true}});
 skillsTxt.join(',').split(/[,;]/).forEach(t=>{const r=t.match(/([A-Za-zñÑáéíóúÁÉÍÓÚ ]+?)\s*([+\-−]\d+)/);if(!r)return;
  const sk=SK.find(([re])=>new RegExp('^\\s*(?:'+re+')\\s*$','i').test(r[1]));if(!sk)return;
  const idx=sk[1],bon=+r[2].replace('−','-'),mod=md(d.car[HAB[idx][1]]);d.hab[idx]=bon>=mod+2*pb&&pb>0?2:1});
 const COND=/^(?:invisible|tumbad|inmovilizad|cansad|ciego|sord[oa]|cegad|hechizad|ensordecid|agotamient|cansancio|asustad|agarrad|incapacitad|paralizad|petrificad|envenenad|derribad|apresad|aturdid|inconsciente|blinded|charmed|deafened|exhaustion|frightened|grappled|incapacitated|paralyzed|petrified|poisoned|prone|restrained|stunned|unconscious)/i,esEst=t=>{const p=t.split(/,| y | and /).map(s=>s.trim()).filter(Boolean);return p.length>0&&p.every(x=>COND.test(x))};
 if(d.inmD&&!d.inmE){const p=d.inmD.split(';').map(s=>s.trim()).filter(Boolean),u=p[p.length-1];if(p.length&&esEst(u)){d.inmE=u;d.inmD=p.slice(0,-1).join('; ')}}
 // respaldo para CA y PG si venían en la misma línea
 if(!d.ca){const r=T.match(/\b(?:CA|AC)\s*:?\s*(\d+)/i);if(r)d.ca=+r[1]}
 if(!d.pg){const r=T.match(/\b(?:PG|HP)\s*:?\s*(\d+)\s*(?:\(([^)]*)\))?/i);if(r){d.pg=+r[1];d.dados=(r[2]||'').trim()}}
 if(d.ini==null){const r=T.match(/(?:Iniciativa|Initiative)\s*:?\s*([+\-−]\d+)/i);if(r){const v=+r[1].replace('−','-');if(v!=md(d.car.des))d.ini=v}}
 else if(d.ini==md(d.car.des))d.ini=null;
 ['vel','sentidos','res','vul','inmD','inmE','idiomas','notas'].forEach(k=>d[k]=k=='notas'?m(d[k]):m(d[k]).replace(/\.$/,''));
 ['rasgos','acciones','adicionales','reacciones','legendarias'].forEach(k=>d[k].forEach(e=>e.t=m(_parrL(e.t.split('\n'),e.n.length+2))));
 // Lanzamiento de conjuros: arma la sección estructurada de la criatura (los nombres se buscan después en la biblioteca común)
 // y el texto original QUEDA en su sección, para saber de dónde salen los conjuros.
 {const LZ=/^(?:Spellcasting|Innate Spellcasting|Lanzamiento de conjuros|Lanzamiento innato de conjuros|Lanzamiento de conjuros innato|Conjuros innatos)\b/i;
  ['rasgos','acciones','adicionales','reacciones'].forEach(g=>{d[g].forEach(e=>{
   if(!LZ.test(e.n))return;
   const x=leerLanzamiento(e.n+'. '+e.t);if(!x.items.length)return;
   if(g=='reacciones'||g=='adicionales')x.items.forEach(it=>{if(!it.ac)it.ac=g=='reacciones'?'r':'b'});
   const cj=d.cj=d.cj||{ab:x.ab,cd:null,atq:null,esp:{}};
   if(!cj.ab)cj.ab=x.ab;
   const mod=cj.ab?md(d.car[cj.ab]):0;
   if(x.cd!=null&&x.cd!==8+pb+mod&&cj.cd==null)cj.cd=x.cd;
   if(x.atq!=null&&x.atq!==pb+mod&&cj.atq==null)cj.atq=x.atq;
   Object.assign(cj.esp,x.esp);
   d.conjuros=d.conjuros||[];
   x.items.forEach(it=>{if(!d.conjuros.some(y=>cjNorm(y.n)==cjNorm(it.n)))d.conjuros.push({...it,pend:true})})})})}
 // Equipo ("Equipo: Armadura de cuero, Hacha a dos manos" / "Gear Leather Armor, Shortsword"): los nombres se buscan después en el catálogo
 if(d.eqTxt){const l=_eqLista(d.eqTxt);if(l.length)d.equipo=l.map(x=>({...x,pend:true}));else if(!/^\W*(?:ningun|nada|none|natural)/i.test(d.eqTxt))d.notas+=(d.notas?'\n':'')+'Equipo: '+d.eqTxt}
 delete d.eqTxt;
 // pistas: la nota de CA ("cota de mallas, escudo") y las acciones con nombre de arma ("Espada larga"). Llevan soft: si no están en el catálogo se descartan sin avisar
 {const pis=[];if(d.caNota)_eqLista(d.caNota).forEach(x=>pis.push({n:x.n,q:1,pend:true,soft:'ca'}));
  armasDe(d).forEach(n=>pis.push({n,q:1,pend:true,soft:'arma'}));
  if(pis.length)d.equipo=(d.equipo||[]).concat(pis)}
 const rareza=nv<=2?'comun':nv<=6?'infrecuente':nv<=11?'rara':nv<=17?'epica':'legendaria';
 const falta=[];if(!d.ca)falta.push('CA');if(!d.pg)falta.push('PG');if(n<6)falta.push('características');if(d.vd==='0'&&!/\b(?:VD|CR|Desaf[ií]o|Challenge)\s*:?\s*0\b/i.test(T))falta.push('valor de desafío');if(!tipoOk)falta.push('tipo de criatura');
 d.notas.split('\n').forEach(l=>{if(/^(?:Vulnerabilidad|Resistencia|Inmunidad|Desaf[ií]o|VD\b|Valor de desaf|Challenge|Damage (?:Vuln|Resist|Immun)|Condition Immun)/i.test(l))falta.push('línea sin leer: "'+l.slice(0,40)+'"')});
 return{nombre,tipo,rareza,datos:d,falta}}

// Lee el texto de un conjuro pegado (español o inglés) y devuelve el conjuro y una lista de lo que no pudo leer
function leerConjuro(txt){
 txt=String(txt||'').normalize('NFC').replace(/[\u00a0\u2000-\u200a\u202f]/g,' ').replace(/\*{1,3}([^*\n]+?)\*{1,3}/g,'$1');
 const L=txt.replace(/\r/g,'').split('\n').map(s=>s.trim());while(L.length&&!L[0])L.shift();
 const ES=[['abjuraci|abjuration','Abjuración'],['conjuraci|conjuration','Conjuración'],['adivinaci|divination','Adivinación'],['encantamiento|enchantment','Encantamiento'],['evocaci|evocation','Evocación'],['ilusi|illusion','Ilusión'],['nigromanc|necromanc|necromancy','Nigromancia'],['transmutaci|transmutation','Transmutación']];
 const c={n:(L.shift()||'Conjuro sin nombre').replace(/^#+\s*/,''),nv:1,esc:'',tc:'',al:'',cm:'',du:'',conc:false,rit:false,desc:'',sup:'',cl:''};
 const KEY=[['tc',/^(?:Tiempo de lanzamiento|Casting Time)\s*:?\s*(.+)/i],['al',/^(?:Alcance|Range)\s*:?\s*(.+)/i],['cm',/^(?:Componentes|Components)\s*:?\s*(.+)/i],['du',/^(?:Duraci[oó]n|Duration)\s*:?\s*(.+)/i]];
 const SUP=/^(?:A niveles superiores|At Higher Levels|Using a Higher[- ]Level Spell Slot|Usar un espacio de conjuro de nivel superior|Cantrip Upgrade|Mejora de truco|Con espacios de nivel superior)\b[.:]?\s*(.*)$/i;
 let mode='desc',lvl=false,nl=0;const B={desc:[],sup:[]};
 L.forEach(l=>{
  if(!l){B[mode].push('');return}   // línea en blanco = punto y aparte
  const i=nl++;
  const k=KEY.find(([,re])=>re.test(l));if(k){c[k[0]]=l.match(k[1])[1].trim();mode='desc';return}
  if(!lvl&&!c.tc&&i<3&&(/\b(level|nivel|cantrip|truco)\b/i.test(l)||ES.some(([re])=>new RegExp(re,'i').test(l)))){
   lvl=true;
   if(/cantrip|truco/i.test(l))c.nv=0;else{const r=l.match(/(\d+)(?:st|nd|rd|th|\.?º|\.?°)?[- ]?(?:level|nivel)|(?:level|nivel)\s*(\d+)/i);if(r)c.nv=+(r[1]||r[2])}
   const e=ES.find(([re])=>new RegExp(re,'i').test(l));if(e)c.esc=e[1];
   (l.match(/\(([^)]*)\)/g)||[]).forEach(x=>{const t=x.slice(1,-1);if(/^\s*ritual\s*$/i.test(t))c.rit=true;else c.cl=(c.cl?c.cl+', ':'')+t});
   if(/\britual\b/i.test(l))c.rit=true;return}
  const s=l.match(SUP);if(s){mode='sup';if(s[1])B.sup.push(s[1]);return}
  B[mode].push(l)});
 c.desc=_parrL(B.desc);c.sup=_parrL(B.sup);
 c.conc=/concentraci[oó]n|concentration/i.test(c.du);if(/ritual/i.test(c.tc))c.rit=true;
 ['tc','al','cm','du'].forEach(k=>c[k]=aPies(c[k]).replace(/\.$/,''));c.desc=aPies(c.desc);c.sup=aPies(c.sup);
 const falta=[];if(!c.tc)falta.push('tiempo de lanzamiento');if(!c.al)falta.push('alcance');if(!c.cm)falta.push('componentes');if(!c.du)falta.push('duración');if(!c.desc)falta.push('descripción');
 return{...c,falta}}

// Separa VARIOS conjuros pegados juntos (un capítulo entero). Cada uno se reconoce por el patrón:
//   Nombre / línea de nivel y escuela ("Nivel 3 de evocación", "3rd-level evocation", "Truco…") / "Tiempo de lanzamiento: …".
// Devuelve una lista de textos, uno por conjuro, listos para leerConjuro. Si no encuentra al menos dos, devuelve el texto tal cual.
const _CJ_ESCRE=/abjuraci|conjuraci|adivinaci|encantamiento|evocaci|ilusi[oó]n|nigromanc|transmutaci|abjuration|conjuration|divination|enchantment|evocation|illusion|necromanc|transmutation/i;
const _CJ_TC=/^\s*(?:Tiempo de lanzamiento|Casting Time)\s*:/i;
const _CJ_CLAVE=/^\s*(?:Tiempo de lanzamiento|Casting Time|Alcance|Range|Componentes|Components|Duraci[oó]n|Duration)\s*:/i;
const _cjNivel=l=>l.length<=110&&!_CJ_CLAVE.test(l)&&(/\b(level|nivel|cantrip|truco)\b/i.test(l)||_CJ_ESCRE.test(l));
function separarConjuros(txt){
 const L=String(txt||'').normalize('NFC').replace(/\r\n?/g,'\n').replace(/[  -  ]/g,' ').replace(/\*{1,3}([^*\n]+?)\*{1,3}/g,'$1').split('\n').map(s=>s.trim());
 const prev=i=>{let j=i-1;while(j>=0&&!L[j])j--;return j};
 const ini=[];
 for(let i=0;i<L.length;i++){
  if(!_CJ_TC.test(L[i]))continue;
  const k=prev(i);if(k<0||!_cjNivel(L[k]))continue;
  const n=prev(k);if(n<0||L[n].length>90||_CJ_CLAVE.test(L[n]))continue;
  if(!ini.length||n>ini[ini.length-1])ini.push(n)}
 if(ini.length<2)return [String(txt||'')];
 return ini.map((s,i)=>L.slice(s,i+1<ini.length?ini[i+1]:L.length).join('\n'))}

// Lee un bloque de "Lanzamiento de conjuros" de una ficha de criatura (español o inglés, estilos 2014 y 2024).
// Devuelve {ab,cd,atq,esp,items:[{n,fr,mx,nv}]}: ab = int|sab|car (o ''), cd/atq = null si no figuran, items = nombres con su frecuencia.
function leerLanzamiento(txt){
 const t=String(txt||'').normalize('NFC').replace(/\*{1,3}([^*\n]+?)\*{1,3}/g,'$1').replace(/(^|[\s(])_{1,2}([^_\n]+?)_{1,2}(?=[\s.,;:)]|$)/g,'$1$2').replace(/\s+/g,' ');
 const AB=[['int',/Intelligence|Inteligencia/i],['sab',/Wisdom|Sabidur[ií]a/i],['car',/Charisma|Carisma/i]];
 const pr=t.search(/:/),cab=pr>=0?t.slice(0,pr):t;
 const ab=(AB.find(([,re])=>re.test(cab))||[''])[0];
 const mcd=t.match(/\b(?:CD|DC)\s*(\d+)/i),mat=t.match(/([+\-−]\d+)\s*(?:to hit|al ataque|para atacar|de ataque)/i);
 const LB=/(A voluntad|At Will|Trucos?\s*\((?:a voluntad|at will)\)|Cantrips?\s*\((?:at will|a voluntad)\)|(\d+)\s*\/\s*(?:d[ií]a|day)(?:\s+(?:cada\s+(?:uno|una)|each))?|(?:(?:nivel|level)\s*(\d+)|(\d+)\s*(?:st|nd|rd|th|er|º|°)?[\s-]*(?:level|nivel))\s*\(\s*(\d+)\s*(?:slots?|espacios?(?:\s+de\s+conjuro)?)\s*\))\s*:/gi;
 const ms=[...t.matchAll(LB)],items=[],esp={};
 ms.forEach((m,i)=>{
  const fin=i+1<ms.length?ms[i+1].index:t.length,cuerpo=t.slice(m.index+m[0].length,fin);
  const lvl=+(m[3]||m[4]||0),slots=m[5]!=null?+m[5]:null,dia=m[2]!=null?+m[2]:null,esTr=/^(?:trucos?|cantrips?)/i.test(m[1]);
  if(lvl&&slots!=null&&!esTr)esp[lvl]=slots;
  cuerpo.replace(/\.\s*$/,'').split(/[,;]/).map(x=>{const p=(x.match(/\([^)]*\)/g)||[]).join(' '),ac=/reacci|reaction/i.test(p)?'r':/adic+ional|bonus|bonificad/i.test(p)?'b':'';
   return{n:x.replace(/\([^)]*\)/g,'').replace(/^\s*(?:y|and)\s+/i,'').replace(/[.*_]+/g,'').trim(),ac}}).filter(x=>x.n&&x.n.length<=80).forEach(({n,ac})=>{
   const o=lvl&&slots!=null&&!esTr?{n,fr:'e',nv:lvl}:dia!=null?{n,fr:'d',mx:Math.max(1,dia)}:{n,fr:'v'};
   if(ac)o.ac=ac;items.push(o)})});
 return{ab,cd:mcd?+mcd[1]:null,atq:mat?+mat[1].replace('−','-'):null,esp,items}}

// ===== Ítems: leer el texto pegado de una ficha de ítem (catálogo del DM) =====
// Entiende fichas de libro (nombre / tipo, rareza / texto) y fichas tipo carta (ESTADÍSTICAS, ESTILO,
// DESCRIPCIÓN...), incluso con errores de escaneo (OCR). Puede haber VARIOS ítems pegados juntos.
const _sa=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const _lev1=(a,b)=>{if(a.length!==b.length)return 9;let d=0;for(let i=0;i<a.length;i++)if(a[i]!==b[i]&&++d>1)return 9;return d};
const _VOC='anillo amuleto abanico botas capa collar cinturon daga espada escudo armadura yelmo guantes varita baston portal pocion pergamino instinto reactivo velocidad paralisis viento estatica centinela cetro corona talisman bolsa manto hacha lanza maza martillo ballesta cuchillo brazalete diadema'.split(' ');
const _CHICAS=['de','del','la','las','el','los','y','en','con','a','al','para','por','un','una','o'];
const _esMay=s=>{const l=s.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g,'');if(l.length<3)return false;return (l.match(/[A-ZÁÉÍÓÚÑ]/g)||[]).length/l.length>=0.7};
const _tipoSig=s=>{if(!s||s.length>140)return false;const a=_sa(s).toLowerCase();
 return (/maravillos/.test(a)||/\b(poco comun|comun|infrecuente|raro|rara|muy raro|muy rara|legendari[oa]|artefacto)\b/.test(a))&&(/[,(•]/.test(s)||/maravillos/.test(a)||s.length<=40)};
const _kw=/^(propiedad\s+especial|efecto\s+pasivo|habilidad\s+pasiva|habilidad|pasiva|acci[oó]n\s+(?:adicional|bonus|bonificada)|reacci[oó]n)\b/i;
const _seccion=s=>{const a=_sa(s).toLowerCase().trim();return /^estadisticas?$/.test(a)||/^estilos?$/.test(a)||/^descripcion$/.test(a)||/^notas?\s+de\b/.test(a)||/^requiere\s+sintoni/.test(a)};

function _itemLineas(txt){
 let t=txt.normalize('NFC').replace(/\r\n?/g,'\n')
  .replace(/[\u00a0\u2000-\u200a\u202f\u205f\u3000]/g,' ').replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g,'')
  .replace(/[\u2044\u2215]/g,'/').replace(/\uff1a/g,':').replace(/[\u2010\u2011\u2012]/g,'-')
  .replace(/[\u0400-\u04ff]/g,c=>({'А':'A','В':'B','Е':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','Х':'X','а':'a','е':'e','о':'o','р':'p','с':'c','х':'x','у':'y','і':'i'}[c]||c))
  .replace(/(ob)(i)(et)/gi,(m,a,b,c)=>a+(b==='I'?'J':'j')+c)
  .replace(/OU(E|I)/g,'QU$1')
  .replace(/\*{1,3}([^*\n]+?)\*{1,3}/g,'$1').replace(/\*+/g,'')
  .replace(/([a-záéíóúñü])-\n\s*([a-záéíóúñü])/g,'$1$2');
 return t.split('\n').map(s=>s.replace(/^(?:\s*(?:[>#|]+|[-–—]\s))+\s*/,'').replace(/\s*\|\s*$/,'').trim())
  .filter(s=>!/^[\d\s\-–—•◦·|.,:;]{1,8}$/.test(s)&&!/^[A-Za-z]$/.test(s)||s==='')
  .map(s=>s.replace(/^(?:[•◦·▪●■►▶]\s*)+/,'').replace(/^(?:[VvXx✓✔√]\s+)+(?=\S)/,'').replace(/^(?:[A-Za-z]\s){2}(?=[A-ZÁÉÍÓÚÑ])/,''))
}

function separarItems(txt){
 const L=_itemLineas(txt),idx=[];
 const sig=j=>{let a=j;while(a<L.length&&!L[a])a++;return a};
 for(let i=0;i<L.length;i++){
  if(!L[i]||(i>0&&L[i-1]))continue;
  if(_tipoSig(L[i])||_seccion(L[i]))continue;
  const b=sig(i+1),c=sig(b+1);
  if(b>=L.length)continue;
  if(_tipoSig(L[b])||/^estad[ií]sticas?$/i.test(_sa(L[b]))||(_esMay(L[b])&&L[c]&&/^estad[ií]sticas?$/i.test(_sa(L[c]))))idx.push(i)}
 if(idx.length<2)return [txt];
 return idx.map((s,k)=>L.slice(s,k+1<idx.length?idx[k+1]:L.length).join('\n'))}

function _nombreBonito(s){
 let t=s.replace(/^[\s•◦·\-–—]+|[\s•◦·\-–—]+$/g,'').replace(/\s+/g,' ');
 const l=t.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g,''),may=(l.match(/[A-ZÁÉÍÓÚÑ]/g)||[]).length;
 let cor=false;
 const mixto=/[a-záéíóúñ][A-ZÁÉÍÓÚÑ]|[A-ZÁÉÍÓÚÑ]{2,}[a-záéíóúñ]\b/.test(t);
 if(l.length&&(may/l.length>=0.5||mixto))t=t.toLowerCase().split(' ').map((w,i)=>i&&_CHICAS.includes(w)?w:w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
 t=t.split(' ').map(w=>{const b=_sa(w).toLowerCase();if(b.length<5||_VOC.includes(b))return w;
  const m=_VOC.find(v=>v[0]===b[0]&&_lev1(v,b)===1);if(!m)return w;cor=true;
  const f=w.charAt(0)===w.charAt(0).toUpperCase()&&w.charAt(0)!==w.charAt(0).toLowerCase();return f?m.charAt(0).toUpperCase()+m.slice(1):m}).join(' ');
 return {n:t,cor}}
const _oracion=s=>{const t=s.toLowerCase().replace(/\s+/g,' ').trim();return t.charAt(0).toUpperCase()+t.slice(1)};

function _parrafos(lineas){const out=[];let cur='';
 lineas.forEach(s=>{
  if(!s){if(cur){out.push(cur);cur=''}return}
  if(cur&&/[.!?:»”"]$/.test(cur)&&/^[A-ZÁÉÍÓÚÑ¡¿«“"]/.test(s)){out.push(cur);cur=s}
  else cur=cur?cur+' '+s:s});
 if(cur)out.push(cur);return out}

const _ARMAS_DIST=['arco corto','arco largo','ballesta ligera','ballesta de mano','ballesta pesada','honda','dardo','cerbatana'];
const _ARMAS_MARC=['espada larga','espada corta','mandoble','estoque','cimitarra','hacha de batalla','gran hacha','alabarda','pica','lanza de caballeria','latigo','martillo de guerra','tridente','pica','guja','maza estrellada','martillo de guerra','arco largo','ballesta de mano','ballesta pesada','cerbatana'];
const _ARM_TIPO={ligera:['acolchada','cuero'],media:['pieles','camisote','escamas','coraza','semiplacas','semi placas'],pesada:['anillas','mallas','bandas','placas','completa']};
const _ARMAS_SIMPLES=['daga','baston','hacha de mano','jabalina','maza','garrote','gran garrote','lanza','martillo ligero','hoz','arco corto','ballesta ligera','dardo','honda'];
const _TD={acido:'ácido',frio:'frío',fuego:'fuego',fuerza:'fuerza',necrotico:'necrótico',psiquico:'psíquico',radiante:'radiante',relampago:'relámpago',electrico:'relámpago',trueno:'trueno',veneno:'veneno',contundente:'contundente',cortante:'cortante',perforante:'perforante'};
const _PROPS=['Ligera','Sutil','Pesada','Alcance','Arrojadiza','Carga','Distancia','Dos manos','Munición','Versátil'];

function _catDe(s){const a=_sa(s||'').toLowerCase();
 if(/pergamino/.test(a))return 'pergaminos';
 if(/pocion|elixir|aceite|unguento|municion|bomba/.test(a))return 'consumibles';
 if(/\bescudo\b/.test(a))return 'escudos';
 if(/armadura|coraza|cota de/.test(a))return 'armaduras';
 if(/\barma\b/.test(a))return 'armas';
 if(/\b(gema|joya|tesoro|obra de arte|valios)/.test(a))return 'valiosos';
 if(/maravillos|anillo|varita|\bvara\b|cetro|amuleto|collar|\bcapa\b|botas|guantes|cinturon|yelmo|corona|talisman|orbe|cubo|abanico/.test(a))return 'accesorios';
 return ''}
function _rarDe(s){const a=_sa(s||'').toLowerCase();
 if(/muy rar/.test(a))return 'epica';if(/legendari|artefacto/.test(a))return 'legendaria';
 if(/poco comun|infrecuente/.test(a))return 'infrecuente';if(/\brar[oa]\b/.test(a))return 'rara';if(/\bcomun\b/.test(a))return 'comun';return ''}

function _statsDe(txt){
 const K='Tipo|Da[ñn]o|Propiedades?|Bonificador|CA|Clase de armadura|Peso|Fuerza|Sigilo|Alcance|Precio|Valor|Maestr[ií]a|Competencia';
 const re=new RegExp('(?:^|[\\s•◦·|])('+K+')\\s*:\\s*','gi'),pos=[];let m;
 while((m=re.exec(txt)))pos.push({k:_sa(m[1]).toLowerCase(),i:m.index+m[0].length,s:m.index});
 const r={};pos.forEach((p,j)=>{r[p.k]=txt.slice(p.i,j+1<pos.length?pos[j+1].s:txt.length).replace(/[•◦·|\s.,;]+$/,'').trim()});return r}

function _grupoDe(nombre,texto){
 const h=_sa(nombre).toLowerCase(),t=_sa(texto).toLowerCase().slice(0,220);
 if(/pasiv/.test(h))return 'pasivas';
 if(/accion (?:adicional|bonus|bonificada)|bonus action/.test(h))return 'adicional';
 if(/^\s*reaccion\b/.test(h))return 'reaccion';
 const cand=[['adicional',t.search(/accion (?:adicional|bonus|bonificada)|bonus action/)],['reaccion',t.search(/reaccion/)],['accion',t.search(/(como|usar|emplear|utilizar|gastar|con) una accion|accion de magia/)]].filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1]);
 return cand.length?cand[0][0]:'pasivas'}

const _FREQ=/\(?\s*((?:\d+|una|un)\s+vez(?:es)?\s+por\s+[a-záéíóúñ]+(?:\s+(?:corto|largo))?)\s*\)?/i;

function leerItem(txt){
 const ruido=/[\u0400-\u04ff]/.test(txt)||/[A-Z]{2,}[a-z]{1,2}[A-Z]/.test(txt)||/\b[A-Z]{3,}[a-z]\b/.test(txt);
 const L=_itemLineas(txt),avisos=[],falta=[];
 let i=0;while(i<L.length&&!L[i])i++;
 const nom=_nombreBonito(L[i]||'');i++;
 let tipoL='';const subt=[];
 for(let k=0;k<2;k++){let j=i;while(j<L.length&&!L[j])j++;const s=L[j];if(s==null)break;
  if(_tipoSig(s)){tipoL=tipoL?tipoL+' '+s:s;i=j+1}
  else if(_esMay(s)&&s.split(' ').length<=6&&!_seccion(s)&&!_kw.test(s)&&!/:/.test(s)){subt.push(s);i=j+1}
  else break}
 const sec={intro:[],desc2:[],notas:[],estilo:[],stats:[],quotes:[]},ents=[];
 let cur='intro',ent=null,sint=false,abierta=false,notasEt='';
 const nuevaEnt=(n,t,tipoKw)=>{const fm=_FREQ.exec(n);let freq='';if(fm){freq=fm[1].toLowerCase();n=n.replace(_FREQ,'').trim()}
  ent={n:_nombreBonito(n).n,t:t?[t]:[],freq,kw:tipoKw||''};ents.push(ent);cur='entry'};
 for(;i<L.length;i++){
  const s=L[i];
  if(!s){if(cur==='intro'||cur==='desc2'||cur==='notas')sec[cur].push('');continue}
  if(abierta){sec.quotes[sec.quotes.length-1]+=' '+s;if(/["”»]/.test(s))abierta=false;continue}
  if(/^["“«‘]/.test(s)&&cur!=='stats'&&cur!=='notas'){sec.quotes.push(s);if(!/["”»]/.test(s.slice(1)))abierta=true;continue}
  const a=_sa(s).toLowerCase().trim();
  if(/^estadisticas?$/.test(a)){cur='stats';continue}
  if(/^estilos?$/.test(a)){cur='estilo';continue}
  if(/^descripcion$/.test(a)){cur='desc2';continue}
  if(/^notas?\s+de\b/.test(a)){cur='notas';notasEt=_nombreBonito(s).n;continue}
  if(/^requiere\s+sintoni/.test(a)){sint=true;cur='sint';continue}
  if(cur==='entry'&&ent&&!ent.t.length&&!ent.freq&&/^\(?\s*(\d+|una|un)\s+vez/i.test(s)){ent.freq=(_FREQ.exec(s)||[0,s])[1].toLowerCase();continue}
  const km=_kw.exec(s);
  if(km){const kl=km[1].replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g,''),ratio=(kl.match(/[A-ZÁÉÍÓÚÑ]/g)||[]).length/kl.length;
   if(ratio>=0.5){
    const resto=s.slice(km[0].length).replace(/^\s*(?:--|—|–|-|:)?\s*/,''),toks=resto.split(/\s+/);
    let corte=-1,marc=false;
    for(let k=1;k<toks.length;k++)if(/^[vVxX✓✔√]$/.test(toks[k])){corte=k;marc=true;break}
    if(corte<0)for(let k=1;k<toks.length;k++)if(/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}$/.test(toks[k])){corte=k;break}
    const nombre=corte>=0?toks.slice(0,corte).join(' '):resto,texto=corte>=0?toks.slice(corte+(marc?1:0)).join(' '):'';
    nuevaEnt(nombre||km[1],texto,km[1]);continue}}
  if(_esMay(s)&&s.split(' ').length<=7&&!/[.!?]$/.test(s)){nuevaEnt(s.replace(/^[•◦·]\s*/,''),'');continue}
  if(cur==='stats')sec.stats.push(s);
  else if(cur==='entry')ent.t.push(s);
  else if(cur==='sint'){}
  else sec[cur].push(s)}

 // --- datos básicos
 const st=_statsDe(sec.stats.join(' '));
 let rareza=_rarDe(tipoL),catTxt=[tipoL,subt.join(' ')].join(' ');
 let categoria=_catDe(tipoL)||'';
 if(st.tipo){const c=_catDe(st.tipo);if(c)categoria=c}
 if(!categoria&&(st.dano||_catDe(subt.join(' '))==='armas'))categoria='armas';
 if(!categoria)categoria=_catDe(subt.join(' '))||'';
 if(/sintoni/i.test(_sa(tipoL)))sint=true;
 const datos={peso:st.peso||'',sint,pasivas:[],accion:[],adicional:[],reaccion:[],multi:[]},extra=[];

 if(categoria==='armas'||(!categoria&&st.dano)){
  categoria='armas';
  const base=_sa(st.tipo||((/\(([^)]*)\)/.exec(tipoL)||[,''])[1])||'').toLowerCase().trim();
  datos.comp=/marcial/.test(_sa((st.competencia||'')+' '+(st.tipo||'')).toLowerCase())||_ARMAS_MARC.some(x=>base.includes(x))?'Marcial':(_ARMAS_SIMPLES.some(x=>base.includes(x))||/simple/.test(_sa(st.tipo||'').toLowerCase())?'Simple':'');
  datos.tipoArma=(/distancia/.test(base)||_ARMAS_DIST.some(x=>base.includes(x)))?'A distancia':'Cuerpo a cuerpo';
  datos.dano='';datos.tipoDano='cortante';datos.versatil='';datos.alcance='';datos.maestria='';datos.props=[];
  const dm=/(\d+d\d+(?:\s*[+\-]\s*\d+)?)\s*(?:de\s+da[ñn]o\s+)?([a-záéíóúñ]+)?/i.exec(st.dano||'');
  if(dm){datos.dano=dm[1].replace(/\s+/g,'');const td=_TD[_sa(dm[2]||'').toLowerCase()];if(td)datos.tipoDano=td}
  (st.propiedades||st.propiedad||'').split(/\s*[.,;]\s*(?![^()]*\))/).forEach(p=>{p=p.trim();if(!p)return;
   const b=_sa(p).toLowerCase().replace(/\(.*$/,'').trim(),pr=_PROPS.find(x=>_sa(x).toLowerCase()===b);
   if(pr){if(!datos.props.includes(pr))datos.props.push(pr);
    const vm=/\((\d+d\d+)/.exec(p);if(pr==='Versátil'&&vm)datos.versatil=vm[1];
    const am=/(\d+\s*\/\s*\d+)/.exec(p);if(am&&(pr==='Arrojadiza'||pr==='Munición'))datos.alcance=am[1].replace(/\s/g,'')+' pies'}
   else if(/^[+\-−]\d+\s+al\s+ataque/i.test(p))datos.pasivas.push({n:'Bonificador de ataque',t:p.replace(/^[−]/,'-')});
   else if(p.length>2)extra.push(p.charAt(0).toUpperCase()+p.slice(1)+'.')});
  if(st.alcance&&!datos.alcance)datos.alcance=st.alcance;
  if(st.maestria){const mm=['Hendir','Rozar','Mella','Empujar','Debilitar','Ralentizar','Derribar','Hostigar'].find(x=>_sa(x).toLowerCase()===_sa(st.maestria).toLowerCase());if(mm)datos.maestria=mm}
 }else if(categoria==='armaduras'||categoria==='escudos'){
  const tp=_sa(st.tipo||catTxt).toLowerCase();
  datos.armTipo=/escudo/.test(tp)||categoria==='escudos'?'Escudo':/pesada/.test(tp)||_ARM_TIPO.pesada.some(x=>tp.includes(x))?'Pesada':/media/.test(tp)||_ARM_TIPO.media.some(x=>tp.includes(x))?'Media':'Ligera';
  const ca=st.ca||st['clase de armadura']||st.bonificador||'';
  datos.armCA=/des/i.test(ca)?ca.replace(/\s+/g,' ').replace(/[.;]+$/,'').trim():(/^[+\-]?\d+/.exec(ca)||[''])[0].replace(/^(\d)/,(m,d)=>categoria==='escudos'?'+'+d:d);
  if(!datos.armCA&&ca)datos.armCA=ca;
  datos.armFue=(/\d+/.exec(st.fuerza||'')||[''])[0];datos.armSig=/desventaja/i.test(st.sigilo||'');
  if(st.propiedades||st.propiedad){const p=st.propiedades||st.propiedad;extra.push(p.charAt(0).toUpperCase()+p.slice(1)+'.')}
 }

 // --- habilidades con nombre
 ents.forEach(e=>{const texto=_parrafos(e.t).join(' ').trim();
  const g=_grupoDe(e.kw+' '+e.n,texto);
  datos[g].push({n:e.n,t:(e.freq?'('+e.freq+') ':'')+texto})});

 // --- descripción
 const partes=[];
 const reqS=/sintoni[a-z]*\s+con\s+([^)]+)/i.exec(_sa(tipoL));
 if(reqS)partes.push('Requiere sintonización con '+reqS[1].trim()+'.');
 if(subt.length)partes.push(subt.map(_oracion).join(' · '));
 partes.push(..._parrafos(sec.intro),..._parrafos(sec.desc2));
 if(sec.notas.some(Boolean))partes.push((notasEt||'Notas')+': '+_parrafos(sec.notas).join(' '));
 sec.quotes.forEach(q=>partes.push(q.replace(/['‘’]+"$/,'"')));
 const tags=sec.estilo.join(' ').replace(/["“”'’]/g,' ').replace(/(?:^|\s)[VvXx✓✔√](?=\s)/g,' ').replace(/\s+/g,' ').trim();
 if(tags)partes.push('Estilo: '+tags.split(/\s+(?=[A-ZÁÉÍÓÚÑ])/).join(' · '));
 extra.forEach(x=>partes.push(x));
 const descripcion=partes.filter(Boolean).join('\n\n').replace(/\n{3,}/g,'\n\n').trim();

 if(!rareza){falta.push('rareza');rareza='comun'}
 if(!categoria){falta.push('categoría');categoria='accesorios'}
 const bon=leerBonos([descripcion,...(datos.pasivas||[]).map(e=>e.n+'. '+e.t)].join('\n'),categoria==='armas');if(bon)datos.bon=bon;
 if(nom.cor)avisos.push('corregí el nombre a “'+nom.n+'” (parecía mal escaneado)');
 if(ruido)avisos.push('el texto parece de un escaneo (OCR): revisá las palabras mal leídas');
 return {nombre:nom.n,categoria,rareza,descripcion,datos,falta,avisos,tags:tags?1:0}
}

// ===== Escenas de misión: leer un texto pegado (títulos + párrafos) =====
// Detecta "ETAPA 1 — ...", "Escena: ...", títulos de sección (con o sin ":"), listas con o sin número,
// diálogos ("Elias: ...") y une los renglones cortados por el copiado, aunque no haya líneas en blanco.
const _ESC_ETAPA=/^(etapa|cap[ií]tulo|acto|parte)\s+(\d+|[ivxlc]+)\b\s*(?:[—–:\-]+\s*(.*))?$/i;
const _ESC_ESCENA=/^escena\s*(\d+)?\s*[:—–\-]+\s*(.+)$/i;
const _eLetras=s=>s.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g,'');
const _eMay=s=>{const l=_eLetras(s);return l.length>=3&&(l.match(/[A-ZÁÉÍÓÚÑ]/g)||[]).length/l.length>=0.7};
const _eCap=s=>{s=s.replace(/\s+/g,' ').trim();if(!s)return s;if(_eMay(s))s=s.toLowerCase();return s.charAt(0).toUpperCase()+s.slice(1)};
const _eEtapa=s=>_eCap(s).replace(/([—–:\-]\s*)([a-záéíóúñ])/,(m,a,b)=>a+b.toUpperCase());
const _eIni=/^[A-ZÁÉÍÓÚÑ¿¡"“«(]/;
const _eFin=/[.!?:)"”»…]$/;
const _eHabla=/^[A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñ ]{1,24}:\s+\S/;

function _esTitulo(R,i){
 const s=R[i].s;if(s.length>80)return null;
 let p=i-1;while(p>=0&&!R[p].s)p--;
 const prev=p>=0?R[p].s:'',vacioAntes=i>0&&!R[i-1].s;
 let n=i+1;while(n<R.length&&!R[n].s)n++;
 const next=n<R.length?R[n].s:'';
 const finPrev=!prev||vacioAntes||/[.!?)"”»…]$/.test(prev)||_ESC_ESCENA.test(prev)||_ESC_ETAPA.test(prev);
 const may=/^[A-ZÁÉÍÓÚÑ¿¡]/.test(s),pal=s.split(/\s+/).length;
 if(/^\d+[.)]\s/.test(s)||/^[•◦▪●\-–]\s/.test(s))return null;
 if(_eMay(s)&&!/[.!?]$/.test(s)&&!_eHabla.test(s))return s;
 if(may&&/:$/.test(s)&&finPrev&&pal<=10&&!/[.!?]\s/.test(s))return s;
 if(may&&!/[.!?:,;]/.test(s)&&s.length<=45&&pal<=6&&finPrev&&next&&_eIni.test(next))return s;
 if(may&&s.length<=50&&!/[.!?:,;]/.test(s)&&/\s[—–-]\s[A-ZÁÉÍÓÚÑ]/.test(s)&&pal<=8)return s;
 return null}

function _armarTexto(lines,lista){
 const out=[];let cur=null,modo=lista?'?':'';
 const push=()=>{if(cur){out.push(cur);cur=null}};
 const esItem=s=>/^(\d+[.)])\s+/.test(s)||/^[•◦▪●\-–]\s+/.test(s);
 // junta el renglón k con los siguientes que lo continúan (en minúscula, sin ser ítem ni línea en blanco)
 const frase=k=>{let t=lines[k],j=k+1;while(j<lines.length&&lines[j]&&!esItem(lines[j])&&!_eIni.test(lines[j])){t+=' '+lines[j];j++}return[t,j]};
 for(let k=0;k<lines.length;k++){
  const s=lines[k];
  if(!s){push();if(modo==='bul'||modo==='num')modo='';continue}
  const num=/^(\d+[.)])\s+(.*)$/.exec(s),bul=/^[•◦▪●\-–]\s+(.*)$/.exec(s);
  if(num){push();cur={li:1,t:num[1]+' '+num[2]};modo='num';continue}
  if(bul){push();cur={li:1,t:'• '+bul[1]};modo='bul';continue}
  const may=_eIni.test(s);
  if(modo==='?'){
   if(s.length<=60&&!/[.!?]$/.test(s)){cur={li:1,t:'• '+s};modo='bul';continue}
   modo=''}
  if((modo==='num'||modo==='bul')&&cur){
   if(may){
    const[f,j]=frase(k);
    if(/[.!?]$/.test(f)&&!/[.!?)]$/.test(cur.t)){push();modo='';cur={t:f};k=j-1;continue}   // vuelve el texto normal
    if(modo==='bul'){push();cur={li:1,t:'• '+f};k=j-1;continue}}
   cur.t+=' '+s;continue}
  if(cur&&!cur.li&&!(_eFin.test(cur.t)&&(may||_eHabla.test(s))))cur.t+=' '+s;
  else{push();cur={t:s}}}
 push();
 let res='';
 out.forEach((u,k)=>{
  const t=u.li&&!/^\d/.test(u.t)?u.t.replace(/\)\s+(?=[A-ZÁÉÍÓÚÑ])/g,')\n• '):u.t;
  res+=(k?(u.li&&out[k-1].li?'\n':'\n\n'):'')+t});
 return res.trim()}

// Bloques especiales por su título: "DM" / "Nota" / "Nota del DM" → {k:'nota'}; "Susurro para Lira" → {sus:'Lira'}
const _ESC_NOTA=/^(?:dm|nota|notas|nota del dm|notas del dm|nota para el dm|notas para el dm|solo dm|solo el dm|para el dm)$/;
const _ESC_SUS=/^\W*susurros?\s+(?:para|a)\s+(.+?)\s*$/i;
// "Pista: Carta manchada" · "Pista (mapa): Los túneles" → un documento para entregar (setup_pistas2); lo que sigue a "Oculto:" lo ve solo el DM
const _ESC_PIS=/^\W*(?:pista|documento)\s*(?:\(\s*(carta|mapa|imagen|nota)\s*\))?\s*[:：]\s*(.+?)\s*$/i,_ESC_OCU=/^(?:texto\s+)?(?:oculto|secreto)\s*[:：]\s*/i;
function _escPista(b){const m=_ESC_PIS.exec(b.t||'');if(!m)return null;let F='';const l=b.l.filter(x=>{const f=/^(?:foto|imagen)\s*:\s*(.+)$/i.exec(x);if(f&&!F){F=f[1].trim();return false}return true}),i=l.findIndex(x=>_ESC_OCU.test(x));
 return{k:(m[1]||'carta').toLowerCase(),t:m[2].slice(0,80),x:_armarTexto(i<0?l:l.slice(0,i),false).slice(0,8000),o:i<0?'':_armarTexto([l[i].replace(_ESC_OCU,'')].concat(l.slice(i+1)),false).slice(0,4000),f:F}}
function _escKind(t){
 const a=_sa(String(t||'')).toLowerCase().replace(/[^a-z0-9ñ ]/g,' ').replace(/\s+/g,' ').trim();
 if(_ESC_NOTA.test(a))return{k:'nota'};
 const m=_ESC_SUS.exec(String(t||'').replace(/[:：]\s*$/,''));
 return m&&m[1].trim()?{sus:m[1].trim()}:null}
// "### 3. El puente · foto: la del muelle · tablero: X" → {n:3, titulo, foto ('' = falta), tablero}
function _escHdr(h){
 const o={n:null,titulo:'',foto:null,tablero:''};if(!h)return o;
 String(h).replace(/\*+/g,'').split(/\s+[·|]\s+/).forEach((p,i)=>{let m;p=p.trim();
  if(m=/^foto\s*:\s*(.*)$/i.exec(p)){const f=m[1].trim();o.foto=/^(falta|faltan|no hay|ninguna|sin foto|-+|—|\?)$/i.test(f)?'':f}
  else if(m=/^tablero\s*:\s*(.*)$/i.exec(p))o.tablero=m[1].trim();
  else if(!i){m=/^(\d+)[.)\-]?\s*(.*)$/.exec(p);if(m){o.n=+m[1];p=m[2]}o.titulo=p.replace(/^[:—–\-]\s*/,'').trim()}});
 return o}
// Archivo en Markdown con cada escena entre ``` … ```: solo cuenta lo de adentro de los cuadros.
// Arriba de cada cuadro puede ir "### N. Título · foto: X" y antes una sección "## Lugar". Sin cuadros, lee todo el texto como siempre.
function leerEscena(txt){
 const L=String(txt||'').replace(/\r\n?/g,'\n').split('\n'),cuadros=[];let ab=null,hdr=null,lug='';
 for(let i=0;i<L.length;i++){const l=L[i].trim();let m;
  if(/^(```|~~~)/.test(l)){if(ab){cuadros.push(ab);ab=null;hdr=null}else ab={l:[],h:hdr,lug};continue}
  if(ab){ab.l.push(L[i]);continue}
  if(m=/^###\s+(.+?)\s*#*$/.exec(l)){hdr=m[1];continue}
  if(m=/^##\s+(.+?)\s*#*$/.exec(l)){lug=m[1].replace(/\*+/g,'').trim();hdr=null}}
 if(ab&&ab.l.some(x=>x.trim()))cuadros.push(ab);
 const sesion=_escSes(L);
 if(!cuadros.length){const nh=L.filter(l=>/^\s*#{1,6}\s+\S/.test(l)).length,r=_escCore(txt,nh>=2);
  // lo que está antes de la primera "Escena:" (título del archivo, explicaciones) no es una escena
  if(r.escenas.length>1&&!r.escenas[0].titulo&&r.escenas[0].foto==null&&r.escenas.slice(1).every(e=>e.titulo)){r.escenas.shift();r.avisos.push('no usé el texto que está antes de la primera escena')}
  r.sesion=sesion;return r}
 const escenas=[],avisos=[];
 cuadros.forEach((c,k)=>{
  const H=_escHdr(c.h),r=_escCore(c.l.join('\n'),c.l.some(l=>/^\s*#{1,6}\s+\S/.test(l)));
  if(!r.escenas.length){avisos.push('el cuadro '+(H.n||k+1)+' está vacío');return}
  r.escenas.forEach((e,j)=>{if(!e.titulo)e.titulo=H.titulo;
   if(!j){if(H.n!=null)e.n=H.n;if(H.titulo)e.hdr=H.titulo;if(H.foto!=null)e.foto=H.foto;if(H.tablero)e.tablero=H.tablero}
   if(c.lug&&!e.lugar)e.lugar=c.lug.slice(0,40);escenas.push(e)})});
 if(!escenas.length)avisos.push('no encontré texto para armar la escena');
 return {escenas,avisos,cuadros:cuadros.length,sesion}}
// nombre de la sesión: el primer "# Título" antes de la primera escena
function _escSes(L){
 for(const x of L){const l=x.trim();if(/^(```|~~~)/.test(l)||_ESC_ESCENA.test(l.replace(/^#+\s*/,'')))break;
  const m=/^#\s+(.+?)\s*#*$/.exec(l);if(m&&!_ESC_ETAPA.test(m[1]))return m[1].replace(/\*+/g,'').replace(/^textos?\s+para\s+la\s+app\s*[:—–\-]\s*/i,'').trim().slice(0,80)}
 return ''}
// kit de la escena, también debajo del título y se pueden repetir: "Encuentro: 2 orcos, Chamán" · "Botín: 50 po, 2 Poción" · "Lleva a: La cripta (si abren la reja)" · "Contador: Miedo 6; 2: se apagan las antorchas"
const _ESC_KIT=/^[-•*]?\s*(encuentro|combate|enemigos|criaturas|bot[ií]n|loot|recompensa|lleva a|puede llevar a|caminos?|contador|pista)\s*:\s*(.+)$/i,_escKit=k=>/^pis/i.test(k)?'pis':/^(enc|com|ene|cri)/i.test(k)?'enc':/^(bot|loo|rec)/i.test(k)?'bot':/^con/i.test(k)?'cont':'lleva';
const _ESC_META=/^(foto|imagen|lugar|tablero|mapa)\s*:\s*(.+)$/i,_ESC_FALTA=/^(falta|faltan|no hay|ninguna|sin foto|-+|—|\?)$/i;
function _escCore(txt,soloH){
 const raw=String(txt||'').normalize('NFC').replace(/\r\n?/g,'\n')
  .replace(/[\u00a0\u2000-\u200a\u202f\u205f\u3000]/g,' ').replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g,'')
  .replace(/([a-záéíóúñü])-\n\s*([a-záéíóúñü])/g,'$1$2');
 const R=raw.split('\n').map(l=>{l=l.trim();
  const m=/^#{1,6}\s+(.+?)\s*#*$/.exec(l)||/^\*\*(.+?)\*\*\s*:?$/.exec(l)||/^__(.+?)__\s*:?$/.exec(l);
  return m?{s:m[1].trim(),h:true}:{s:l.replace(/\*{1,3}/g,''),h:false}});
 const escenas=[];let etapa='',S=null,B=null;
 const cerrarBloque=()=>{if(S&&B&&(B.l.some(Boolean)||B.t))S.bloques.push(B);B=null};
 const cerrarEsc=()=>{cerrarBloque();if(S&&(S.bloques.length||S.titulo))escenas.push(S);S=null};
 for(let i=0;i<R.length;i++){
  const{s,h}=R[i];
  if(!s){if(B)B.l.push('');continue}
  let m;
  if(s.length<=80&&(m=_ESC_ETAPA.exec(s))&&(h||_eMay(s)||/[—–:\-]/.test(s))){cerrarEsc();etapa=_eEtapa(s);continue}
  if(s.length<=120&&(m=_ESC_ESCENA.exec(s))){if(S&&S.nuevo&&!S.bloques.length&&!B){S.titulo=_eCap(m[2]);continue}cerrarEsc();S={etapa,titulo:_eCap(m[2]),bloques:[]};B=null;continue}
  // "### 3. Título · foto: X" (sin cuadros, p. ej. desde Word) también empieza una escena
  if(h&&s.length<=200&&/[·|]\s*(?:foto|tablero)\s*:/i.test(s)){const H=_escHdr(s);cerrarEsc();S={etapa,titulo:H.titulo,bloques:[],nuevo:1,n:H.n,hdr:H.titulo};if(H.foto!=null)S.foto=H.foto;if(H.tablero)S.tablero=H.tablero;B=null;continue}
  // "Foto: X", "Lugar: X", "Tablero: X" justo debajo del título de la escena
  if(S&&!B&&!S.bloques.length&&s.length<=150&&(m=_ESC_META.exec(s))){const k=m[1].toLowerCase(),v=m[2].trim();
   if(k==='lugar')S.lugar=v.slice(0,40);else if(k==='tablero'||k==='mapa')S.tablero=v;else S.foto=_ESC_FALTA.test(v)?'':v;continue}
  if(S&&(S.titulo||S.hdr)&&!B&&!S.bloques.length&&s.length<=600&&(m=_ESC_KIT.exec(s))&&!(h&&/^pis/i.test(m[1]))){const k=_escKit(m[1]);S.kit=S.kit||{};(S.kit[k]=S.kit[k]||[]).push(m[2].trim());continue}
  if(!S)S={etapa,titulo:'',bloques:[]};
  const tit=h?s:soloH?null:_esTitulo(R,i);
  if(tit){cerrarBloque();B={t:_eCap(tit.replace(/[:：]\s*$/,'')),l:[],lista:/[:：]\s*$/.test(tit)};continue}
  if(!B)B={t:'',l:[],lista:false};
  B.l.push(s)}
 cerrarEsc();
 escenas.forEach(e=>{e.bloques=e.bloques.filter(b=>{const p=_escPista(b);if(!p)return true;e.kit=e.kit||{};(e.kit.pis=e.kit.pis||[]).push(p);return false})});
 const res=escenas.map(e=>Object.assign({etapa:e.etapa,titulo:e.titulo,bloques:e.bloques.map(b=>{const t=b.t||e.titulo||'Narración';return Object.assign({t,x:_armarTexto(b.l,b.lista)},_escKind(b.t))}).filter(b=>b.x||b.t)},
  e.foto!=null?{foto:e.foto}:{},e.lugar?{lugar:e.lugar}:{},e.tablero?{tablero:e.tablero}:{},e.kit?{kit:e.kit}:{},e.n!=null?{n:e.n}:{},e.hdr?{hdr:e.hdr}:{}));
 const avisos=[];
 if(!res.length)avisos.push('no encontré texto para armar la escena');
 res.forEach(e=>{if(e.bloques.length===1&&!e.titulo)avisos.push('no detecté títulos: quedó todo en un solo bloque (podés dividirlo a mano)')});
 return {escenas:res,avisos}}


// ---- Bonos de un objeto leídos del texto ("+1 a la CA", "bonificador de +1 a las tiradas de ataque y de daño",
// "tu Fuerza es 19", "+1 a las tiradas de salvación", "+2 a la CD de tus conjuros"…). ES y EN. Devuelve datos.bon o null.
const _BON_CAR={fuerza:'fue',strength:'fue',destreza:'des',dexterity:'des',constitucion:'con',constitution:'con',inteligencia:'int',intelligence:'int',sabiduria:'sab',wisdom:'sab',carisma:'car',charisma:'car'};
const _BON_CARS='fuerza|strength|destreza|dexterity|constitucion|constitution|inteligencia|intelligence|sabiduria|wisdom|carisma|charisma';
const _BON_HABEN=['acrobatics','arcana','athletics','deception','history','performance','intimidation','investigation','sleight of hand','medicine','nature','perception','insight','persuasion','religion','stealth','survival','animal handling'];
// otros nombres en español de algunas habilidades (traducciones viejas), sin tildes
const _BON_HABALT={1:'conocimiento arcano|arcano',3:'enganar',5:'actuacion',8:'prestidigitacion',12:'intuicion',17:'manejo de animales'};
function leerBonos(txt,arma){
 const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
 const t=nz(txt).replace(/[−–]/g,'-').replace(/\*\*/g,'');if(!t.trim())return null;
 const b={},add=(k,v)=>{b[k]=(b[k]||0)+v},addG=(g,k,v)=>{const o=b[g]||(b[g]={});o[k]=(o[k]||0)+v};let m;
 const C=_BON_CARS;
 const rf=new RegExp('(?:tu|your)\\s+(?:puntuacion\\s+de\\s+)?('+C+')(?:\\s+score)?\\s+(?:es|pasa\\s+a\\s+ser|cambia\\s+a|is|becomes|changes\\s+to)\\s+(?:de\\s+)?(\\d{1,2})\\b','g');
 while((m=rf.exec(t))){const k=_BON_CAR[m[1]],o=b.cf||(b.cf={});o[k]=Math.max(o[k]||0,Math.min(30,+m[2]))}
 const ra=new RegExp('(?:aumenta|incrementa|increases?)\\s+(?:en\\s+(\\d)\\s+)?(?:tu\\s+|your\\s+)?(?:puntuacion\\s+de\\s+)?('+C+')(?:\\s+score)?(?:\\s+(?:en|by)\\s+(\\d))?','g');
 while((m=ra.exec(t))){const v=+(m[1]||m[3]||0);if(v)addG('car',_BON_CAR[m[2]],v)}
 const ru=(n,u)=>/^m/.test(u)?Math.round(+n.replace(',','.')/0.3):+n;
 const rv=/(?:velocidad[^.\n]{0,30}?(?:aumenta|se\s+incrementa)\s+en|speed\s+increases\s+by)\s+(\d+(?:,\d+)?)\s*(pies|ft|feet|foot|metros?|m)\b/g;
 while((m=rv.exec(t)))add('vel',ru(m[1],m[2]));
 const rv2=/\+\s?(\d+(?:,\d+)?)\s*(pies|ft|feet|metros?|m)\s+(?:a|to)\s+(?:tu\s+|your\s+)?(?:velocidad|speed)/g;
 while((m=rv2.exec(t)))add('vel',ru(m[1],m[2]));
 t.split(/[.\n;]+/).forEach(s=>{
  // lo que vale solo a veces no se suma: un ejemplo, un bono que se reparte, "a la CA contra ataques a distancia"
  if(/por ejemplo|for example|puedes (?:reducir|transferir)|\b(?:ca|clase de armadura|ac|armor class) (?:contra|against)\b/.test(s))return;
  const x=/bonificador\s+(?:de\s+)?([+-]?)\s?(\d{1,2})\b(?!\s*d)/.exec(s)||/([+-])\s?(\d{1,2})\b(?!\s*d\s*\d)\s*(?:de\s+)?(?:bonificador|bonus|a\b|al\b|en\b|to\b|on\b)/.exec(s)||/(penalizador|penalty)\s+(?:de\s+|of\s+)?-?\s?(\d{1,2})\b/.exec(s);
  if(!x)return;const v=(x[1]==='-'||/^pen/.test(x[1])?-1:1)*+x[2];if(!v)return;
  let r=s,hit=false;const on=(k,re)=>{if(re.test(r)){add(k,v);hit=true;return true}return false};
  if(on('cd',/\bcd\s+de\s+(?:(?:las\s+)?(?:tiradas\s+de\s+)?salvacion\s+(?:de|contra|para)\s+)?(?:(?:tus|los|sus)\s+)?conjuros|spell\s+save\s+dcs?|saving\s+throw\s+dcs?\s+(?:of|for)\s+your[^,]*spells/))r=r.replace(/\bcd\s+de\s+(?:(?:las\s+)?(?:tiradas\s+de\s+)?salvacion\s+(?:de|contra|para)\s+)?(?:(?:tus|los|sus)\s+)?conjuros|spell\s+save\s+dcs?|saving\s+throw\s+dcs?\s+(?:of|for)\s+your[^,]*spells/g,' ');
  if(on('catk',/(?:tiradas?\s+de\s+)?ataques?\s+(?:de|con)\s+conjuros?|spell\s+attack/))r=r.replace(/(?:tiradas?\s+de\s+)?ataques?\s+(?:de|con)\s+conjuros?|spell\s+attack(?:\s+rolls?)?/g,' ');
  on('ca',/\b(?:ca|clase\s+de\s+armadura|ac|armor\s+class)\b/);
  const atq=/tiradas?\s+de\s+ataque|attack\s+rolls?|\bataques?\b/.test(r);
  if(atq){add('atk',v);hit=true}
  if(/tiradas?\s+de\s+dano|damage\s+rolls?/.test(r)||(atq&&/\bdano\b|\bdamage\b/.test(r))){add('dmg',v);hit=true}
  on('ini',/iniciativa|initiative/);
  if(/salvacion|saving\s+throws?/.test(r)){const e=new RegExp('salvacion(?:es)?\\s+de\\s+('+C+')').exec(r)||new RegExp('('+C+')\\s+saving\\s+throws?').exec(r);
   if(e)addG('sv',_BON_CAR[e[1]],v);else add('st',v);hit=true}
  if(!hit)HAB.forEach(([n],i)=>{if(r.includes(nz(n))||new RegExp('\\b(?:'+_BON_HABEN[i]+(_BON_HABALT[i]?'|'+_BON_HABALT[i]:'')+')\\b').test(r))addG('hb',String(i),v)});
 });
 if(arma===undefined)arma=false;
 {const rd=rdTexto(txt),dx=arma?dxTexto(txt):null;if(rd)b.rd=rd;if(dx)b.dx=dx}   // 🛡 resistencias que da y daño extra al pegar (comun.js)
 Object.keys(b).forEach(k=>{if(typeof b[k]=='number'&&!b[k])delete b[k]});
 return Object.keys(b).length?b:null}