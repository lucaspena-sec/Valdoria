// Tablero (fase 2): cuadrícula hexagonal o cuadrada, fondo (foto, GIF o video) y fichas que se mueven, compartido en vivo.
// Con setup_tablero.sql: el DM que dirige la mesa edita y los jugadores ven (y, si el DM lo permite, mueven su ficha).
// Sin el SQL funciona en modo local, como la fase 1. Necesita app.js y rt.js cargados ANTES (usa cabecera, getU, rtIniciar).
// Vive dentro de una función: no deja variables globales, así no choca con app.js, comun.js ni rt.js.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const R3=Math.sqrt(3),KEY='valdoriaTablero1',MIN_K=.015,MAX_K=6;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const WD=2800,HD=2000,FT=5;
// topes (Mapas gigantes, setup_mapas2.sql): mapa de hasta 400 × 400 celdas, 200 agregadas a la izquierda/arriba, 6000 agregados, 10000 celdas de niebla
var DIMX=400,EXX=200,AGMAX=6000,NBMAX=10000;   // tablero sin fondo (el doble que antes) y pies por celda
const COL={pj:'#2e6fd8',criatura:'#c0392b',npc:'#27ae60'};
const EMO={pj:['🧙','🛡️','🏹','🗡️','🧝'],criatura:['🐺','👹','🐲','💀','🕷️'],npc:['🧑']};
// Agregados: [clave, nombre, color, ayuda]
const ATOOLS=[['cob_media','Cobertura media','#f1c40f','+2 a la CA y a las salvaciones de Destreza; cruzar ese borde cuesta el doble'],['cob_34','Cobertura 3/4','#e67e22','+5 a la CA y a las salvaciones de Destreza; cruzar ese borde cuesta el doble'],['cob_total','Cobertura total','#c0392b','no se puede apuntar directamente ni cruzar ese borde'],['dificil','Terreno difícil','#8d5a2b','cada pie cuesta un pie extra de movimiento'],['altura','Altura','#9e9e9e','terreno elevado (pies sobre el suelo)'],['profundidad','Profundidad','#1e66c8','terreno hundido (pies bajo el suelo)'],['trampa','Trampa','#b71c1c','con icono y nombre (se puede dejar oculta)'],['objeto','Objetos y estructuras','#795548','columnas, rocas, mesas, barriles… ocupan su lugar y pueden bloquear el paso'],['goma','🧽 Goma','#666','borra todo lo que haya en la celda']];
const AICO={cob_media:'🟨',cob_34:'🟧',cob_total:'🟥',dificil:'🟫',altura:'⬜',profundidad:'🟦',trampa:'🪤',objeto:'🏛️',goma:''};
// Objetos y estructuras: [icono, nombre, categoría, tamaño (3 = 1 celda · 4 = 3 hex o 2×2 · 5 = 7 hex o 3×3), cobertura (0 nada · 1 media · 2 3/4 · 3 total), bloquea el paso (1/0)]
// OJO: solo agregar al final (los "recientes" guardan nombre e icono, pero mejor no reordenar).
const OBJS=[
 ['🏛️','Columna','est',3,2,1],['🧱','Muro','est',3,3,1],['🧱','Muro bajo','est',3,1,2],['🚪','Puerta','est',3,3,1],['🚧','Barricada','est',3,1,2],['🗿','Estatua','est',3,2,1],
 ['🪦','Lápida','est',3,1,2],['⚰️','Ataúd','est',3,1,2],['⛲','Fuente','est',4,1,2],['🕳️','Pozo','est',3,1,1],['🪜','Escalera','est',3,0,0],['⛩️','Arco / portal','est',3,0,0],
 ['🌉','Puente','est',3,0,0],['⛺','Carpa','est',4,3,1],['🛖','Choza','est',5,3,1],['🏠','Casa','est',5,3,1],['🛕','Templete','est',5,3,1],['🗼','Torre','est',5,3,1],
 ['🪨','Roca','nat',3,1,2],['⛰️','Peñasco','nat',4,3,1],['🌳','Árbol','nat',3,2,1],['🌲','Pino','nat',3,2,1],['🌴','Palmera','nat',3,1,1],['🌵','Cactus','nat',3,1,1],
 ['🌿','Arbusto','nat',3,1,2],['🪵','Tronco caído','nat',4,1,2],['🍄','Hongo gigante','nat',3,1,1],['🌾','Pastizal alto','nat',3,0,0],['🌸','Flores','nat',3,0,0],['🌊','Agua','nat',3,0,2],
 ['🧊','Bloque de hielo','nat',3,2,1],['💎','Cristal','nat',3,2,1],['🕸️','Telaraña','nat',3,0,2],['🐚','Caracola','nat',3,0,0],
 ['🍽️','Mesa','mue',3,1,2],['🍽️','Mesa larga','mue',4,1,2],['🪑','Silla','mue',3,0,0],['🛋️','Sillón','mue',3,1,2],['🛏️','Cama','mue',4,1,2],['🗄️','Armario','mue',3,2,1],
 ['📚','Biblioteca','mue',3,2,1],['🛁','Bañera','mue',3,1,2],['🪞','Espejo','mue',3,1,1],['🕰️','Reloj de pie','mue',3,1,1],['⚗️','Mesa de alquimia','mue',3,1,2],['⚒️','Yunque','mue',3,1,2],
 ['🛐','Altar','mue',3,1,2],['🪔','Lámpara','mue',3,0,0],['🕯️','Candelabro','mue',3,0,0],['🖼️','Cuadro','mue',3,0,0],
 ['🛢️','Barril','obj',3,1,2],['📦','Cajón','obj',3,1,2],['🧰','Cofre','obj',3,1,2],['⚱️','Urna','obj',3,1,2],['🏺','Ánfora','obj',3,1,2],['🪣','Balde','obj',3,0,0],
 ['🧺','Canasta','obj',3,0,0],['🔥','Fogata','obj',3,0,0],['🛒','Carro','obj',4,2,1],['⛵','Bote','obj',4,1,2],['🎯','Blanco de tiro','obj',3,1,1],['🔔','Campana','obj',3,1,1],
 ['⚔️','Armero','obj',3,1,1],['🔮','Orbe mágico','obj',3,0,1],['⚙️','Máquina','obj',4,2,1],['⚓','Ancla','obj',3,0,0],['🪧','Cartel','obj',3,0,0],['🏴','Estandarte','obj',3,0,0],
 ['⛓️','Cadenas','obj',3,0,0],['💀','Huesos','obj',3,0,0],['💰','Tesoro','obj',3,0,0],['🗝️','Llave','obj',3,0,0],['📜','Pergamino','obj',3,0,0],['🧪','Pociones','obj',3,0,0]];
const OBJCAT=[['','Todos'],['est','🏛 Estructuras'],['nat','🌳 Naturaleza'],['mue','🪑 Muebles'],['obj','📦 Objetos']];
const COBN=['Sin cobertura','Cobertura media','Cobertura 3/4','Cobertura total'],COBCOL=['','#f1c40f','#e67e22','#c0392b'];
// niebla (solo el DM): pintar y quitar
const FTOOLS=[['niebla','🌫 Pintar niebla','#90a4ae','celdas que los jugadores no ven, salvo hasta cierta distancia de un PJ'],['niebla_x','☀ Quitar niebla','#ffb300','despeja las celdas que toques']];
// sombras (solo el DM): paredes, ventanas y puertas sobre los BORDES de las celdas
const MTOOLS=[['mu_muro','🧱 Pared','#5d4037','arrastrá por las líneas de la cuadrícula, de esquina a esquina'],['mu_ventana','🪟 Ventana / reja','#4fc3f7','deja ver pero no pasar; se traza igual que la pared'],['mu_puerta','🚪 Puerta','#8d6e63','tocá un borde para poner la puerta (si había pared, la reemplaza); después, sin herramienta, tocala para abrirla o cerrarla'],['mu_x','🧽 Borrar','#666','pasá el dedo por los bordes que querés borrar']];
// luz (setup_tablero17.sql): fuentes de luz en el mapa (agregado 'luz': v = pies de luz brillante, l = pies extra de tenue) y oscuridad mágica ('oscuro')
const LTOOLS=[['luz','💡 Fuente de luz','#ffca28','ilumina alrededor (brillante y después tenue); las paredes la cortan'],['oscuro','🌑 Oscuridad mágica','#6a1b9a','nadie ve ahí, ni con visión en la oscuridad; la luz no la aclara']];
// [icono, nombre, pies de luz brillante, pies extra de luz tenue] (reglas 2024)
const LUZPRE=[['🔥','Antorcha',20,20],['🏮','Farol',30,30],['🪔','Lámpara',15,30],['🕯️','Vela',5,5],['✨','Luz (truco)',20,20],['☀️','Luz del día (conjuro)',60,60],['🔥','Fogata',20,20],['💎','Cristal que brilla',10,10]];
let LUZ_OK=false,LUZ_I=0,LUZ_B=20,LUZ_T=20,LUZC={k:null,h:''},LUZFSIG='';
// alcance máximo de la vista y lo explorado con o sin foto (setup_tablero24.sql); ambientes rápidos [icono, nombre, luz, alcance]
var VST_OK=false,NIEBC={k:null,h:''},VS_ON=true,VG_OK=false,SOP_OK=false;   // SOP_OK: setup_sombra_op.sql (qué tanto tapa la sombra)
const sopN=()=>Math.min(100,Math.max(60,+S.sop||100))/100;   // VG_OK: setup_luces.sql (visión del grupo)
const AMBS=[['☀','Día','dia',null],['🌆','Atardecer','tenue',120],['🌫','Neblina','tenue',30],['🌲','Bosque cerrado','dia',60],['🌙','Noche','oscuro',null],['🕳','Subterráneo','oscuro',null]];
const MEMTOOLS=[['mem_rev','🗺 Revelar zona','#90a4ae','pinta como “ya explorado” para todos (se ve el mapa en gris, no lo que hay ahí)'],['mem_x','🕳 Olvidar zona','#37474f','vuelve a negro lo explorado o revelado']];
const ALLT=ATOOLS.concat(FTOOLS,MTOOLS,MEMTOOLS,LTOOLS);
const TRAMPAS=[['💣','Bomba'],['🪤','Atrapa osos'],['🔥','Fuego'],['🗡️','Pinchos'],['☠️','Veneno'],['⚡','Descarga'],['🕸️','Red'],['🕳️','Foso'],['🪨','Derrumbe'],['❄️','Hielo'],['🔔','Alarma'],['🌀','Glifo mágico'],['💧','Ácido'],['⚙️','Mecanismo'],['🪓','Hoja oscilante'],['❓','Otra']];
const trapNombre=i=>(TRAMPAS.find(x=>x[0]===i)||[0,'Trampa'])[1];
// NPC y animales: [icono, nombre, categoría, tamaño (1 Diminuto … 6 Gargantuesco)]. Solo agregar al final (los recientes guardan icono y nombre).
const NPCS=[
 ['👶','Bebé','gen',1],['👦','Nene','gen',2],['👧','Nena','gen',2],['🧒','Chico','gen',2],['👨','Hombre','gen',3],['👩','Mujer','gen',3],['🧔','Viajero','gen',3],['👩‍🦰','Viajera','gen',3],
 ['👱‍♂️','Joven rubio','gen',3],['👱‍♀️','Joven rubia','gen',3],['👨‍🦰','Pelirrojo','gen',3],['👴','Anciano','gen',3],['👵','Anciana','gen',3],['🧓','Abuelo','gen',3],['🧑‍🦯','Ciego','gen',3],['🤰','Embarazada','gen',3],
 ['🧕','Mujer con velo','gen',3],['👳','Hombre con turbante','gen',3],['🧑‍🦽','En silla de ruedas','gen',3],['🧝','Elfo','gen',3],['🧝‍♀️','Elfa','gen',3],
 ['👨‍🌾','Aldeano','ofi',3],['👩‍🌾','Aldeana','ofi',3],['👨‍🍳','Cocinero','ofi',3],['👩‍🍳','Cocinera','ofi',3],['👨‍🔧','Herrero','ofi',3],['👩‍🔧','Herrera','ofi',3],['🧑‍⚕️','Curandero','ofi',3],['👩‍⚕️','Curandera','ofi',3],
 ['🧑‍🏫','Maestro','ofi',3],['🧑‍🎨','Artista','ofi',3],['🧑‍🎤','Bardo','ofi',3],['🤹','Malabarista','ofi',3],['🤡','Bufón','ofi',3],['🧑‍💼','Mercader','ofi',3],['💁‍♀️','Posadera','ofi',3],['👷','Obrero','ofi',3],
 ['🧙‍♂️','Mago','ofi',3],['🧙‍♀️','Bruja','ofi',3],['🕵️','Espía','ofi',3],['🥷','Ladrón','ofi',3],['🧑‍🌾','Pastor','ofi',3],['🎣','Pescador','ofi',3],
 ['🤴','Príncipe','nob',3],['👸','Princesa','nob',3],['🫅','Monarca','nob',3],['👑','Rey','nob',3],['🧑‍⚖️','Juez','nob',3],['🤵','Mayordomo','nob',3],['🙇','Sirviente','nob',3],['👰','Novia','nob',3],
 ['🧘','Monje','nob',3],['🙏','Sacerdote','nob',3],['📿','Clérigo','nob',3],
 ['💂‍♂️','Guardia','gua',3],['💂‍♀️','Guardiana','gua',3],['👮‍♂️','Alguacil','gua',3],['👮‍♀️','Alguacila','gua',3],['🪖','Soldado','gua',3],['🤺','Esgrimista','gua',3],['🏹','Arquero','gua',3],
 ['🗡️','Mercenario','gua',3],['🛡️','Escudero','gua',3],['⚔️','Capitán','gua',3],['🏇','Jinete','gua',4],
 ['🐎','Caballo','dom',4],['🐴','Poni','dom',3],['🫏','Burro','dom',3],['🐄','Vaca','dom',4],['🐂','Buey','dom',4],['🐖','Cerdo','dom',3],['🐑','Oveja','dom',3],['🐐','Cabra','dom',3],
 ['🐕','Perro','dom',2],['🐩','Caniche','dom',1],['🦮','Perro guía','dom',2],['🐈','Gato','dom',1],['🐈‍⬛','Gato negro','dom',1],['🐓','Gallo','dom',1],['🐔','Gallina','dom',1],['🦆','Pato','dom',1],
 ['🐇','Conejo','dom',1],['🐁','Ratón','dom',1],['🐀','Rata','dom',1],
 ['🐺','Lobo','sal',3],['🦊','Zorro','sal',2],['🐻','Oso','sal',4],['🐻‍❄️','Oso polar','sal',4],['🐗','Jabalí','sal',3],['🦌','Ciervo','sal',4],['🐆','Leopardo','sal',3],['🐅','Tigre','sal',4],
 ['🦁','León','sal',4],['🐊','Cocodrilo','sal',4],['🐍','Serpiente','sal',3],['🦎','Lagarto','sal',2],['🦍','Gorila','sal',4],['🐒','Mono','sal',2],['🐘','Elefante','sal',5],['🦏','Rinoceronte','sal',4],
 ['🦬','Bisonte','sal',4],['🐫','Camello','sal',4],['🦡','Tejón','sal',2],['🦫','Castor','sal',2],['🦇','Murciélago','sal',1],
 ['🦅','Águila','ave',2],['🦉','Búho','ave',1],['🐦‍⬛','Cuervo','ave',1],['🕊️','Paloma','ave',1],['🦜','Loro','ave',1],['🦢','Cisne','ave',2],['🦩','Flamenco','ave',2],['🦚','Pavo real','ave',2],['🦃','Pavo','ave',2],
 ['🕷️','Araña','bic',3],['🦂','Escorpión','bic',3],['🐝','Abeja','bic',1],['🪲','Escarabajo','bic',2],['🐜','Hormiga','bic',2],['🐌','Caracol','bic',1],['🦀','Cangrejo','bic',2],['🐙','Pulpo','bic',3],
 ['🦈','Tiburón','bic',4],['🐟','Pez','bic',1],['🐸','Rana','bic',1],['🐢','Tortuga','bic',2],['🪼','Medusa','bic',2],['🪱','Gusano','bic',2],
 ['👻','Fantasma','mon',3],['💀','Esqueleto','mon',3],['🧟','Zombi','mon',3],['🧛','Vampiro','mon',3],['🧌','Trol','mon',4],['👹','Ogro','mon',4],['👺','Demonio','mon',3],['👿','Diablillo','mon',2],
 ['🧞','Genio','mon',4],['🧜‍♀️','Sirena','mon',3],['🧚','Hada','mon',1],['🐉','Dragón','mon',5],['🐲','Dragoncito','mon',3],['🦄','Unicornio','mon',4],['🎃','Calabaza animada','mon',2],['🦖','Tiranosaurio','mon',5],['🦕','Saurio gigante','mon',6]];
const NPCCAT=[['','Todos'],['gen','🧑 Gente'],['ofi','🧑‍🔧 Oficios'],['nob','👑 Nobleza y clero'],['gua','💂 Guardias'],['dom','🐄 Domésticos'],['sal','🐺 Salvajes'],['ave','🦅 Aves'],['bic','🕷️ Bichos y agua'],['mon','👻 Monstruos']];
/* Estado. Las fichas viven en CELDAS (a,b), no en píxeles. */
const DEF=()=>({forma:'hex',orient:'punta',size:56,ox:0,oy:0,ver:true,color:'#ffffff',alpha:.45,W:WD,H:HD,cw:null,ch:null,ex:0,ey:0,fit:false,bgW:0,bgH:0,bg:{tipo:'',url:''},bgc:[],activo:false,mover:false,yo:null,agr:[],nb:[],mu:[],som:false,mem:true,mg:true,luz:'dia',lz:[],deleg:false,delegado:null,
 fichas:[{id:'f1',tipo:'pj',nombre:'Aria',em:'🧙',imagen:'',talla:3,a:2,b:2,jugador:null,cid:null,vis:true},{id:'f2',tipo:'criatura',nombre:'Lobo',em:'🐺',imagen:'',talla:3,a:5,b:3,jugador:null,cid:null,vis:true},{id:'f3',tipo:'criatura',nombre:'Troll',em:'👹',imagen:'',talla:4,a:7,b:5,jugador:null,cid:null,vis:true}]});
// talla: 1 Diminuto · 2 Pequeño · 3 Mediano · 4 Grande · 5 Enorme · 6 Gargantuesco (si viene solo "tam" de antes: 2 = Grande, el resto Mediano)
const normFicha=f=>{const t=f.talla!=null?clamp(Math.round(+f.talla)||3,1,6):(f.tam==2?4:3);
 return{tipo:'criatura',nombre:'?',em:'❓',imagen:'',a:0,b:0,jugador:null,cid:null,...f,talla:t,rot:((Math.round(+f.rot||0)%6)+6)%6,tam:t>=4?2:1,vis:f.vis!==false,vel:f.vel==null?30:clamp(+f.vel||0,0,600),oc:Array.isArray(f.oc)?f.oc:[],sg:(f.sg==null||f.sg==='')?null:clamp(+f.sg|0||1,1,40),
  lb:clamp(+f.lb|0,0,120),lt:clamp(+f.lt|0,0,120),vo:f.vo==null?null:clamp(+f.vo|0,0,300),vx:(f.vx==null||f.vx==='')?null:clamp(+f.vx|0,0,300),al:clamp(+f.al|0,0,500)}};
const voDe=f=>f.vx!=null?f.vx:(f.vo|0);   // visión en la oscuridad (pies): la que puso el DM, si no la de la ficha del personaje
let S=DEF(),V={x:0,y:0,k:1},sel=null,G=null,blobUrl='',tG=null;
let modo='local';        // 'local' (sin SQL) · 'dm' (dirige la mesa: edita) · 'jug' (mira y, si se permite, mueve la suya)
let pend=0,tmC=null,ULT='',primera=true,CRS=[],PJS=[],ultPJ=0,REG_ON=false,RG=null;
let HIST=[],LGK=-1,HIST_OK=false;
let AG_TOOL=null,AG_LADOS=1,AG_OK=false,AGK=-1,ACUENTAS=[];
// alturas (setup_tablero18.sql): ojos por tamaño, alto por defecto de los objetos que tapan del todo (vacío = hasta el techo)
const OJO=[5,1,3,5,10,15,20],OBJH={'Muro':10,'Puerta':8,'Carpa':8,'Choza':12,'Casa':20,'Templete':20,'Torre':40,'Peñasco':15};
let ALT_OK=false,OBJ_H=null;
// 👣 qué frena al caminar (setup_paso.sql). PASN: 0 se pasa libre · 1 bloquea · 2 cuesta el doble. En OBJS es el último dato de cada objeto
var PAS_OK=false;const PASN=['🟢 se pasa libre','🚫 bloquea el paso','🟤 cuesta el doble'],pasOn=()=>PAS_OK||modo==='local',pasDe=x=>x.k?1:x.d?2:0;
const pasDef=o=>o[5]===2&&!pasOn()?(o[4]&&o[1]!=='Arbusto'?1:0):o[5]|0;   // sin el SQL, como era antes
let OBJ_I=0,OBJ_Z=3,OBJ_R=0,OBJ_P=1,OBJ_C=2,OBJ_CAT='',OBJ_OK=false,OBJ_REC=[];   // objetos: el elegido, tamaño, giro, bloquea, cobertura, filtro, ¿hay SQL?, recientes
let NB_OK=false,NBK=null,NB_PREV=false,FOG_VIS=10,TRAP_IC='💣',NBM=new Map();   // niebla y trampas: ¿hay SQL?, versión vista, vista de jugador, espesor, icono   // agregados: herramienta elegida, lados de la cobertura, ¿hay SQL?, versión vista   // historial de movimientos (de la base, o local si no hay SQL)
const KEYLOG='valdoriaTableroLog1',ICO={pj:'🔵',criatura:'🔴',npc:'🟢'};
const P=new Map();
let EF=[],EFAF={},EFSET=new Set(),EF_OK=false,HAB_ON=false,HABS=[],efTm=null,LOCID=0,VIS_OK=false,TALLA_OK=false,VISFORCE=null,visSig='';const EFCOL=['#ff5722','#e91e63','#9c27b0','#00bcd4','#4caf50','#ffc107','#3f51b5','#795548'];   // habilidades compartidas (📣)
const TV=new URLSearchParams(location.search).get('tv')==='1';document.body.classList.add(TV?'tv':'gr');   // modo TV: tablero.html?tv=1 · gr = el mapa ocupa toda la pantalla y lo demás va en el cajón ❯
let TV_OK=false,CAMK='',CAMP=0;   // ¿está corrido setup_tablero14.sql? · encuadre actual de la cámara de la TV · pausa si alguien la toca
let DIM_OK=false;   // ¿está corrido setup_tablero13.sql? (tamaño del mapa en celdas)
// sombras: ¿está corrido setup_tablero15.sql? · versión de paredes vista · bordes por clave "a,b,l" · contador de cambios · firma de objetos y niebla · caché de lo visible
let MU_OK=false,MUK=null,MUM=new Map(),MUV=0,AGSIG='',NBSIG='',VISC={k:null,v:null},PU_T='normal',PU_CD=15,MUPRI=true,PJSIG='';
const MUT={muro:1,puerta:1,ventana:1};
// memoria de lo explorado (setup_tablero16.sql): MEMJ = lo que el jugador ya vio (suyo o del grupo) · MEMR = revelado por el DM · MEMP = por personaje (DM) · MEMQ = por mandar
let CARGAS=0,MULISTO=false,MEM_OK=false,MEMK=null,MEMJ=new Set(),MEMR=new Set(),MEMP=new Map(),MEMQ=new Set(),tmMem=null;
const normMu=x=>({a:x.a|0,b:x.b|0,l:x.l|0,t:MUT[x.t]?x.t:'muro',ab:!!x.ab,k:!!x.k,s:!!x.s,h:!!x.h,cd:x.cd==null?null:clamp(+x.cd|0||15,1,40)});
function setMu(arr){S.mu=arr;MUM=new Map(arr.map(m=>[m.a+','+m.b+','+m.l,m]));MUV++}
function cargarLocal(){try{const j=JSON.parse(localStorage.getItem(KEY)||'null');
 if(j&&typeof j==='object'){const d=DEF();S={...d,...j,bg:{...d.bg,...(j.bg||{})}};
  if(!Array.isArray(S.fichas))S.fichas=d.fichas;
  S.fichas=S.fichas.filter(f=>f&&f.id).map(normFicha);
  S.size=clamp(+S.size||56,24,140);S.ox=clamp(+S.ox||0,-140,140);S.oy=clamp(+S.oy||0,-140,140);S.alpha=clamp(+S.alpha||.45,.05,1);
  if(S.forma!=='cuad')S.forma='hex';if(S.orient!=='plano')S.orient='punta';
  S.agr=(Array.isArray(j.agr)?j.agr:[]).filter(g=>g&&Number.isInteger(g.a)&&Number.isInteger(g.b)&&ATOOLS.concat(LTOOLS).some(x=>x[0]===g.t&&g.t!=='goma')).map(g=>({a:g.a,b:g.b,t:g.t,l:g.l|0,v:g.v|0,vis:true,i:String(g.i||'').slice(0,16),n:String(g.n||'').slice(0,30),z:clamp(g.z|0||3,3,5),r:clamp(g.r|0,0,5),k:!!g.k,d:!!g.d&&!g.k,c:clamp(g.c|0,0,3),h:g.h==null?null:clamp(g.h|0,1,500)}));
  S.vista=j.vista?clamp(+j.vista|0,5,1000):null;S.memf=j.memf!==false;S.vg=!!j.vg;S.sop=Math.min(100,Math.max(60,+j.sop||100));
  S.bgc=(Array.isArray(j.bgc)?j.bgc:[]).filter(c=>c&&/^https?:/.test(c.u||'')).slice(0,40).map(mosNorm);
  S.nb=(Array.isArray(j.nb)?j.nb:[]).filter(g=>g&&Number.isInteger(g.a)&&Number.isInteger(g.b)).map(g=>({a:g.a,b:g.b,v:clamp(g.v|0,0,300),ok:true}));
  setMu((Array.isArray(j.mu)?j.mu:[]).filter(m=>m&&Number.isInteger(m.a)&&Number.isInteger(m.b)&&Number.isInteger(m.l)&&MUT[m.t]).map(normMu));S.som=!!j.som;S.mem=j.mem!==false;S.mg=j.mg!==false;S.luz=['dia','tenue','oscuro'].includes(j.luz)?j.luz:'dia';S.lz=[];
  const cel=x=>Array.isArray(x)?x.filter(c=>Array.isArray(c)&&Number.isInteger(c[0])&&Number.isInteger(c[1])).map(c=>c[0]+','+c[1]):[];
  MEMJ=new Set(cel(j.exl));MEMR=new Set(cel(j.rev));delete S.exl;delete S.rev;
  S.cw=j.cw==null?null:clamp(+j.cw||20,4,DIMX);S.ch=j.ch==null?null:clamp(+j.ch||20,4,DIMX);S.ex=clamp(j.ex|0,-EXX,EXX);S.ey=clamp(j.ey|0,-EXX,EXX);S.fit=!!j.fit;S.bgW=0;S.bgH=0;
  S.W=WD;S.H=HD;S.activo=false;S.mover=false;S.yo=null;S.deleg=false;S.delegado=null}}catch(e){S=DEF()}}

const aviso=(t,ok)=>{const m=$('msg');m.className=ok?'ok':'err';if(!ok&&t&&/dim_chk|Máximo (2000|3000|8000) /.test(t))t+=' (para mapas gigantes corré setup_mapas2.sql en Supabase)';m.textContent=t||''};
const nuevoId=()=>'f'+Date.now().toString(36)+Math.floor(Math.random()*999);
const fmt=d=>{const ft=d*FT;return getU()==='m'?(ft*.3).toFixed(1).replace('.',',').replace(/,0$/,'')+' m':ft+' pies'};
const ficha=id=>id&&id[0]==='@'?casF(id):S.fichas.find(f=>f.id===id);
// 🎯 casilla atacada sin ver a nadie (setup_buscar.sql): una ficha de mentira con id '@a,b'. Quién estaba ahí lo sabe la base y solo se lo dice a quien dirige
const CASM=new Map(),casF=id=>{let f=CASM.get(id);if(!f){const m=/^@(-?\d+),(-?\d+)$/.exec(id);if(!m)return;CASM.set(id,f={id,cas:true,tipo:'criatura',nombre:'una casilla',em:'🎯',a:+m[1],b:+m[2],talla:3,rot:0,al:0,vis:true})}return f};
const elF=id=>$('fichasEl').querySelector('[data-id="'+id+'"]');
// el delegado mueve todas las fichas visibles (PJ, criaturas y NPC); un jugador común, solo la suya y solo si el DM lo permitió
const velDe=f=>f.vel==null?30:f.vel;
const enAire=f=>f.al>0||!!f.ra;   // f.ra = vuela a ras del suelo (a 0 pies, setup_vuelo_ras)
const velBase=f=>{const v=vueDe(f);return efVel(f,enAire(f)&&v>0?v:(ajDe(f)||{}).vel??velDe(f))};   // 🪽 en el aire usa la velocidad de vuelo (si tiene)
const turnoOk=f=>!S.cmb||(ivDe(f)?S.cmb.f===f.id||ivDe(f).t==='s'&&S.cmb.tipo==='pj'&&S.cmb.jugador===ivDe(f).p:S.cmb.tipo==='pj'&&!!f.jugador&&S.cmb.jugador===f.jugador);   // con combate en curso, un PJ se mueve solo en su turno
const puedeMover=f=>!!f&&(modo!=='jug'||(f.vis!==false&&(S.deleg||(S.mover&&esMia(f)&&turnoOk(f)))));

/* ---------- matemática de la cuadrícula ---------- */
function centroLocal(a,b){const s=S.size;
 if(S.forma==='hex')return S.orient==='punta'?{x:s*R3*(a+b/2),y:s*1.5*b}:{x:s*1.5*a,y:s*R3*(b+a/2)};
 return{x:(a+.5)*s,y:(b+.5)*s}}
// ---- tamaño del mapa en celdas (S.cw × S.ch; null = como antes) y celdas agregadas a la izquierda/arriba (S.ex, S.ey) ----
// El origen de la cuadrícula (celda 0,0) queda en OX(),OY(): el ajuste fino (ox, oy) + lo agregado a la izquierda/arriba (sin foto de fondo).
const colW=()=>S.forma==='hex'?(S.orient==='punta'?S.size*R3:S.size*1.5):S.size;   // cuánto ocupa una columna
const rowH=()=>S.forma==='hex'?(S.orient==='punta'?S.size*1.5:S.size*R3):S.size;   // cuánto ocupa una fila
const padW=()=>S.forma!=='hex'?0:S.orient==='punta'?colW()/2:S.size/2;
const padH=()=>S.forma!=='hex'?0:S.orient==='punta'?S.size/2:rowH()/2;
const conBg=()=>!!(S.bg&&S.bg.tipo);
const OX=()=>S.ox+(conBg()?0:(S.ex|0)*colW());
const OY=()=>S.oy+(conBg()?0:(S.ey|0)*rowH());
// recalcula el tamaño en píxeles: con foto (sin estirar) = la foto; si no, las celdas elegidas; sin elegir = 2800 × 2000 como antes
function medidas(){
 if(conBg()&&!(S.fit&&S.cw)){S.W=S.bgW||WD;S.H=S.bgH||HD;return}
 if(S.cw==null||S.ch==null){S.W=WD;S.H=HD;return}
 S.W=Math.round(S.cw*colW()+padW());S.H=Math.round(S.ch*rowH()+padH())}
function centroCelda(a,b){const c=centroLocal(a,b);return{x:c.x+OX(),y:c.y+OY()}}
// ---- tamaños de D&D 2024 (talla 1..6) y cuántas celdas ocupa cada uno ----
// 1 Diminuto · 2 Pequeño · 3 Mediano = 1 celda · 4 Grande · 5 Enorme · 6 Gargantuesco. El ancla (a,b) es la celda de referencia.
// Hexágonos: Grande = 3 hex en triángulo (el ancla + 2 vecinos seguidos, según "rot"), Enorme = 7 (flor), Gargantuesco = 19 (radio 2).
// Cuadrados: Grande 2x2 (ancla en un vértice), Enorme 3x3 (ancla = celda central), Gargantuesco 4x4 (ancla en un vértice).
const TALLAS=['Diminuto','Pequeño','Mediano','Grande','Enorme','Gargantuesco'];
const INFO_T={hex:['1 hex (chica: hasta 4 por hex)','1 hex','1 hex','3 hex (triángulo)','7 hex','19 hex'],cuad:['1 casilla (chica: hasta 4)','1 casilla','1 casilla','2×2 casillas','3×3 casillas','4×4 casillas']};
const DIRH=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];   // vecinos de un hexágono en orden: cada par seguido también es vecino entre sí
const _OFC=new Map();
function offsets(t,r,forma){forma=forma||S.forma;t=t||3;r=(((r||0)%6)+6)%6;const k=forma+t+r,h=_OFC.get(k);if(h)return h;let o;
 if(t<=3)o=[[0,0]];
 else if(forma==='cuad'){const lo=t===6?-2:-1,hi=t===4?0:1;o=[];for(let da=lo;da<=hi;da++)for(let db=lo;db<=hi;db++)o.push([da,db])}
 else if(t===4)o=[[0,0],DIRH[r],DIRH[(r+1)%6]];
 else{const R=t-4;o=[];for(let da=-R;da<=R;da++)for(let db=-R;db<=R;db++)if((Math.abs(da)+Math.abs(da+db)+Math.abs(db))/2<=R)o.push([da,db])}
 _OFC.set(k,o);return o}
const huella=f=>offsets(f.talla,f.rot).map(o=>({a:f.a+o[0],b:f.b+o[1]}));
// en cuadrícula cuadrada, las fichas de tamaño par (Grande y Gargantuesco) se apoyan en un vértice, no en el centro de una celda
const vertice=f=>S.forma==='cuad'&&(f.talla===4||f.talla===6);
// centro de la ficha = promedio de los centros de sus celdas
function centroFicha(f){const h=huella(f);if(h.length===1)return centroCelda(h[0].a,h[0].b);let x=0,y=0;h.forEach(c=>{const p=centroCelda(c.a,c.b);x+=p.x;y+=p.y});return{x:x/h.length,y:y/h.length}}
// cuánto se aparta el centro de la ficha del centro de su celda ancla
function offCentro(f){const h=offsets(f.talla,f.rot);if(h.length===1)return{x:0,y:0};let x=0,y=0;h.forEach(o=>{const p=centroLocal(o[0],o[1]);x+=p.x;y+=p.y});const c0=centroLocal(0,0);return{x:x/h.length-c0.x,y:y/h.length-c0.y}}
// varias fichas Diminutas en la misma celda se reparten el lugar (hasta 4)
function dispTiny(f){if(f.talla!==1)return{x:0,y:0};
 const mis=S.fichas.filter(g=>g.talla===1&&g.a===f.a&&g.b===f.b),n=mis.length;if(n<2)return{x:0,y:0};
 const i=Math.max(0,mis.indexOf(f)),s=S.size,dx=(S.forma==='hex'?R3*s:s)*.24,dy=s*(S.forma==='hex'?.38:.24),P=n===2?[[-1,0],[1,0]]:[[-1,-1],[1,-1],[-1,1],[1,1]],p=P[Math.min(i,P.length-1)];
 return{x:p[0]*dx,y:p[1]*dy}}
function posFicha(f){const c=centroFicha(f),d=dispTiny(f);return{x:c.x+d.x,y:c.y+d.y}}
// ancla que deja el centro de la ficha lo más cerca posible de (cx,cy)
function anclaDeCentro(cx,cy,f){if(vertice(f))return celdaEn(cx,cy,f);const o=offCentro(f);return celdaEn(cx-o.x,cy-o.y)}
function anclaDe(px,py,f){const d=dispTiny(f);return anclaDeCentro(px-d.x,py-d.y,f)}
function hexRedondo(q,r){const x=q,z=r,y=-x-z;let rx=Math.round(x),ry=Math.round(y),rz=Math.round(z);
 const dx=Math.abs(rx-x),dy=Math.abs(ry-y),dz=Math.abs(rz-z);
 if(dx>dy&&dx>dz)rx=-ry-rz;else if(dy>dz)ry=-rx-rz;else rz=-rx-ry;
 return{a:rx,b:rz}}
function celdaEn(x,y,f){const s=S.size,lx=x-OX(),ly=y-OY();
 if(S.forma==='hex')return S.orient==='punta'?hexRedondo((R3/3*lx-ly/3)/s,(2/3*ly)/s):hexRedondo((2/3*lx)/s,(-lx/3+R3/3*ly)/s);
 if(f&&vertice(f))return{a:Math.round(lx/s),b:Math.round(ly/s)};
 return{a:Math.floor(lx/s),b:Math.floor(ly/s)}}
function distancia(c1,c2){const da=c2.a-c1.a,db=c2.b-c1.b;
 return S.forma==='hex'?(Math.abs(da)+Math.abs(da+db)+Math.abs(db))/2:Math.max(Math.abs(da),Math.abs(db))}
function poligono(a,b){const s=S.size,c=centroLocal(a,b),p=[];
 if(S.forma==='hex'){const off=S.orient==='punta'?30:0;
  for(let i=0;i<6;i++){const t=(60*i-off)*Math.PI/180;p.push((c.x+s*Math.cos(t)).toFixed(1)+','+(c.y+s*Math.sin(t)).toFixed(1))}}
 else{const h=s/2;p.push((c.x-h)+','+(c.y-h),(c.x+h)+','+(c.y-h),(c.x+h)+','+(c.y+h),(c.x-h)+','+(c.y+h))}
 return p.join(' ')}

// La cuadrícula es un PATRÓN: un azulejo chico (una o dos filas de celdas) que el navegador repite en un solo rectángulo.
// Antes era un trazo con todas las celdas a la vista (en un mapa colosal, 1,6 MB que se repintaba al mover el mapa).
// El grosor de la línea se ajusta al zoom (gridMira); con las celdas de menos de 6 px en pantalla no se dibuja.
var GRIDR=null;
function gridVista(m){const r=rect(),s=S.size;if(!r.width)return{x0:-s,y0:-s,x1:S.W+s,y1:S.H+s};
 const w=r.width/V.k,h=r.height/V.k,x0=-V.x/V.k,y0=-V.y/V.k;
 return{x0:Math.max(-s,x0-w*m),y0:Math.max(-s,y0-h*m),x1:Math.min(S.W+s,x0+w*(1+m)),y1:Math.min(S.H+s,y0+h*(1+m))}}
function gridTile(){const s=S.size;
 if(S.forma==='cuad')return{w:s,h:s,d:'M0 0V'+s+'M'+s+' 0V'+s+'M0 0H'+s+'M0 '+s+'H'+s};
 const off=S.orient==='punta'?30:0,K=[];for(let i=0;i<6;i++){const t=(60*i-off)*Math.PI/180;K.push([s*Math.cos(t),s*Math.sin(t)])}
 const out=[],hexa=(a,b)=>{const c=centroLocal(a,b);out.push('M'+K.map(p=>(c.x+p[0]).toFixed(2)+' '+(c.y+p[1]).toFixed(2)).join('L')+'Z')};
 let w,h;
 if(S.orient==='punta'){w=s*R3;h=3*s;for(let r=-1;r<=3;r++)for(let q=Math.floor(-1-r/2)-1;q<=Math.ceil(2-r/2)+1;q++)hexa(q,r)}
 else{w=3*s;h=s*R3;for(let q=-1;q<=3;q++)for(let r=Math.floor(-1-q/2)-1;r<=Math.ceil(2-q/2)+1;r++)hexa(q,r)}
 return{w,h,d:out.join('')}}
function gridMira(){const p=$('gridT'),g=$('gridP');if(!p||!g)return;
 const chico=S.size*V.k<6;const fi=chico?'none':'url(#pGrid)';if(g.getAttribute('fill')!==fi)g.setAttribute('fill',fi);if(chico)return;
 if(GRIDR&&Math.abs(Math.log(V.k/GRIDR.k))<(ZOOMT?.4:.08))return;
 GRIDR={k:V.k};p.setAttribute('stroke-width',(1.5/V.k).toFixed(3))}
var GRIDRAF=0;function gridLuego(){if(GRIDRAF)return;GRIDRAF=requestAnimationFrame(()=>{GRIDRAF=0;gridMira();culMira()})}
// mapas gigantes: paredes, agregados y la niebla del DM se dibujan solo cerca de lo que se ve (como la cuadrícula); se rehace al salir de la zona
var CULR=null;
function culR(){if(celdasTot()<=GRANDE_N){CULR=null;return null}if(!CULR)CULR=gridVista(1);return CULR}
function culCel(R,a,b){if(!R)return true;const c=centroCelda(a,b),m=S.size*3;return c.x>=R.x0-m&&c.x<=R.x1+m&&c.y>=R.y0-m&&c.y<=R.y1+m}
function culMira(){if(celdasTot()<=GRANDE_N){if(CULR){CULR=null;culRedib()}return}
 const v=gridVista(0),R=CULR;
 if(R){const fuera=v.x0<R.x0-1||v.y0<R.y0-1||v.x1>R.x1+1||v.y1>R.y1+1,sobra=(R.x1-R.x0)*(R.y1-R.y0)>9*Math.max(1,(v.x1-v.x0)*(v.y1-v.y0));if(!fuera&&!sobra)return}
 CULR=gridVista(1);culRedib()}
function culRedib(){dibujarAgr();dibujarMuros();if(!sombraOn())dibujarNiebla()}
function dibujarGrid(){
 const W=S.W,H=S.H,ox=OX(),oy=OY();GRIDR=null;CULR=null;const T=gridTile(),sz=S.size;
 const svg=$('svg');svg.setAttribute('width',W);svg.setAttribute('height',H);
 svg.innerHTML='<defs><pattern id="pDif" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#8d5a2b" fill-opacity=".25"/><line x1="0" y1="0" x2="0" y2="12" stroke="#6b3f1a" stroke-width="4"/></pattern><pattern id="pGrid" width="'+T.w+'" height="'+T.h+'" patternUnits="userSpaceOnUse"><path id="gridT" d="'+T.d+'" fill="none" stroke="'+S.color+'" stroke-opacity="'+S.alpha+'" stroke-width="1.5"/></pattern></defs><g transform="translate('+ox+' '+oy+')"><rect id="gridP" x="'+(-ox-sz)+'" y="'+(-oy-sz)+'" width="'+(W+2*sz)+'" height="'+(H+2*sz)+'" fill="none" style="pointer-events:none;display:'+(S.ver?'inline':'none')+'"/><g id="agr"></g><g id="muros"></g><g id="alc"></g><g id="hue"></g><g id="nieb"></g>'+
  '<path id="hsf" d="" fill="rgba(255,213,74,.22)" stroke="none"/><path id="hsc" d="" fill="none" stroke="#ffd54a" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>'+
  '<path id="hhf" d="" fill="rgba(255,255,255,.2)" stroke="none"/><path id="hhc" d="" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></g><g id="aub"></g><g id="efc"></g><g id="reg"></g><g id="area"></g><g id="rut"></g>';
 gridMira();pintarHl();dibujarHuellas();dibujarAgr();dibujarMuros();dibujarNiebla();dibujarRegla();recalcArea();recalcEf()}
/* ---------- agregados: coberturas, terreno difícil, altura y profundidad ---------- */
const nLados=()=>S.forma==='hex'?6:4;
const todosLados=()=>(1<<nLados())-1;
const esCob=t=>t.indexOf('cob_')===0;
// esquinas de una celda centrada en (cx,cy); la arista i va de la esquina i a la i+1 (en cuadrado: 0 arriba, 1 derecha, 2 abajo, 3 izquierda)
function esquinas(cx,cy,s){
 if(S.forma==='hex'){const off=S.orient==='punta'?30:0,p=[];for(let i=0;i<6;i++){const t=(60*i-off)*Math.PI/180;p.push([cx+s*Math.cos(t),cy+s*Math.sin(t)])}return p}
 const h=s/2;return[[cx-h,cy-h],[cx+h,cy-h],[cx+h,cy+h],[cx-h,cy+h]]}
const valTxt=v=>getU()==='m'?(v*.3).toFixed(1).replace('.',',').replace(/,0$/,'')+' m':v+' pies';
/* ---------- objetos y estructuras: ocupan su huella (como las fichas) y pueden bloquear el paso ---------- */
const esObj=x=>x.t==='objeto';
const huellaObj=x=>offsets(x.z||3,x.r||0).map(o=>({a:x.a+o[0],b:x.b+o[1]}));
const objDef=x=>OBJS.find(o=>o[0]===x.i&&o[1]===x.n)||OBJS.find(o=>o[0]===x.i);
const nomObj=x=>x.n||(objDef(x)||[0,'Objeto'])[1];
const tamObjTxt=z=>z===3?'1 celda':S.forma==='hex'?(z===4?'3 hex':'7 hex'):(z===4?'2×2':'3×3');
// celda -> objeto que la ocupa (todos, o solo los que bloquean y se ven)
function mapaObj(soloBloq){const m=new Map();S.agr.forEach(x=>{if(!esObj(x)||(soloBloq&&(!x.k||x.vis===false)))return;huellaObj(x).forEach(h=>m.set(h.a+','+h.b,x))});return m}
const objEn=c=>mapaObj(false).get(c.a+','+c.b)||null;
// ¿la ficha f, parada en la celda c, pisaría un objeto que bloquea? devuelve el objeto o null
function objBloquea(f,c){const m=mapaObj(true);if(!m.size)return null;for(const o of offsets(f.talla,f.rot)){const x=m.get((c.a+o[0])+','+(c.b+o[1]));if(x&&!(f.al>0&&x.h!=null&&x.h<=f.al))return x}return null}
const objTxt=x=>(x.vis===false?'🙈 ':'')+x.i+' '+nomObj(x)+' · '+tamObjTxt(x.z||3)+' · '+COBN[x.c|0].toLowerCase()+' · '+PASN[pasDe(x)]+(x.h?' · '+x.h+' pies de alto':'');
function dibujarObjs(L){let h='';
 (L||S.agr).forEach(x=>{if(!esObj(x))return;const cs=huellaObj(x),op=x.vis===false?' opacity=".5"':'';let cx=0,cy=0;
  cs.forEach(c=>{const p=centroLocal(c.a,c.b);cx+=p.x;cy+=p.y});cx/=cs.length;cy/=cs.length;
  const z=x.z||3,fs=S.size*(z===3?.95:z===4?1.45:2.1),s=S.size,def=objDef(x),lab=x.n&&!(def&&def[1]===x.n);
  h+='<g'+op+'><path d="'+pathCeldas(cs)+'" fill="'+(x.k?'#4e342e':x.d?'#a1662f':'#7cb342')+'" fill-opacity="'+(x.k?.42:x.d?.32:.2)+'" stroke="none"/>'+
   '<path d="'+contorno(cs)+'" fill="none" stroke="'+(x.k?'#1b120c':x.d?'#ffcc80':'#dcedc8')+'" stroke-width="2.5"'+(x.k?'':' stroke-dasharray="6 4"')+' stroke-linejoin="round" vector-effect="non-scaling-stroke"/>'+
   '<text x="'+cx.toFixed(1)+'" y="'+(cy+fs*.35).toFixed(1)+'" text-anchor="middle" font-size="'+fs.toFixed(1)+'">'+esc(x.i)+'</text>'+
   (x.c?'<circle cx="'+(cx+s*.5).toFixed(1)+'" cy="'+(cy-s*.5).toFixed(1)+'" r="'+(s*.15).toFixed(1)+'" fill="'+COBCOL[x.c]+'" stroke="#000" stroke-width="1.5" vector-effect="non-scaling-stroke"/>':'')+
   (lab?'<text x="'+cx.toFixed(1)+'" y="'+(cy+fs*.35+s*.32).toFixed(1)+'" text-anchor="middle" font-size="'+(s*.19).toFixed(1)+'" font-weight="bold" font-family="Tahoma,Verdana,sans-serif" fill="#fff" stroke="#000" stroke-width="'+(s*.05).toFixed(1)+'" paint-order="stroke" stroke-linejoin="round">'+esc(x.n)+'</text>':'')+'</g>'});
 return h}
function dibujarAgr(){const g=$('agr');if(!g)return;
 const RC=culR(),A=RC?S.agr.filter(x=>x.t==='luz'||x.t==='trampa'||culCel(RC,x.a,x.b)):S.agr,col=t=>(ATOOLS.find(x=>x[0]===t)||[])[2],w=Math.max(3,S.size*.1);let h='';
 A.forEach(x=>{if(x.t==='dificil'||x.t==='altura'||x.t==='profundidad'){
  h+='<polygon points="'+poligono(x.a,x.b)+'" fill="'+(x.t==='dificil'?'url(#pDif)':col(x.t))+'" fill-opacity="'+(x.t==='dificil'?'.75':'.4')+'" stroke="none"'+(x.vis===false?' opacity=".5"':'')+'/>'}});
 A.forEach(x=>{if(!esCob(x.t))return;const c=centroLocal(x.a,x.b),e=esquinas(c.x,c.y,S.size),n=e.length;
  for(let i=0;i<n;i++)if((x.l>>i)&1){const p=e[i],q=e[(i+1)%n],
   f=(P1,P2)=>[P1[0]+(P2[0]-P1[0])*.08,P1[1]+(P2[1]-P1[1])*.08],a=f(p,q),b=f(q,p),
   ln=(cc,ww,ex)=>'<line x1="'+a[0].toFixed(1)+'" y1="'+a[1].toFixed(1)+'" x2="'+b[0].toFixed(1)+'" y2="'+b[1].toFixed(1)+'" stroke="'+cc+'" stroke-width="'+ww+'" stroke-linecap="round"'+(ex||'')+'/>';
   h+='<g'+(x.vis===false?' opacity=".5"':'')+'>'+ln('#000',w+3)+ln(col(x.t),w,x.t==='cob_media'?' stroke-dasharray="'+(w*1.6)+' '+(w*.9)+'"':'')+'</g>'}});
 A.forEach(x=>{if(x.t!=='altura'&&x.t!=='profundidad')return;const c=centroLocal(x.a,x.b);
  h+='<text x="'+c.x.toFixed(1)+'" y="'+(c.y+S.size*.1).toFixed(1)+'" text-anchor="middle" font-size="'+(S.size*.28)+'" font-weight="bold" font-family="Tahoma,Verdana,sans-serif" fill="#fff" stroke="#000" stroke-width="'+(S.size*.07)+'" paint-order="stroke" stroke-linejoin="round"'+(x.vis===false?' opacity=".6"':'')+'>'+(x.t==='altura'?'▲ +':'▼ −')+valTxt(x.v)+'</text>'});
 A.forEach(x=>{if(x.t!=='trampa')return;const c=centroLocal(x.a,x.b),op=x.vis===false?' opacity=".55"':'';
  {const tr=modo==='dm'&&typeof TRC!=='undefined'&&TRC.get(x.a+','+x.b);   // 📐 alcance de la trampa (solo quien dirige)
   if(tr&&tr.r){const st=Math.hypot(centroLocal(1,0).x-centroLocal(0,0).x,centroLocal(1,0).y-centroLocal(0,0).y)||S.size;
    h+='<circle cx="'+c.x.toFixed(1)+'" cy="'+c.y.toFixed(1)+'" r="'+((tr.r/5+.5)*st).toFixed(1)+'" fill="#b71c1c" fill-opacity=".06" stroke="#b71c1c" stroke-width="1.5" stroke-dasharray="6 4" vector-effect="non-scaling-stroke"'+op+'/>'}}
  h+='<polygon points="'+poligono(x.a,x.b)+'" fill="#b71c1c" fill-opacity=".16" stroke="#b71c1c" stroke-width="2" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"'+op+'/>'+
   '<text x="'+c.x.toFixed(1)+'" y="'+(c.y+S.size*.12).toFixed(1)+'" text-anchor="middle" font-size="'+(S.size*.46)+'"'+op+'>'+esc(x.i)+'</text>'+
   (x.n?'<text x="'+c.x.toFixed(1)+'" y="'+(c.y+S.size*.42).toFixed(1)+'" text-anchor="middle" font-size="'+(S.size*.19)+'" font-weight="bold" font-family="Tahoma,Verdana,sans-serif" fill="#fff" stroke="#000" stroke-width="'+(S.size*.05)+'" paint-order="stroke" stroke-linejoin="round"'+op+'>'+esc(x.n)+'</text>':'')});
 {const st=Math.hypot(centroLocal(1,0).x-centroLocal(0,0).x,centroLocal(1,0).y-centroLocal(0,0).y)||S.size,dm=modo!=='jug';
  A.forEach(x=>{const op=x.vis===false?' opacity=".55"':'';
   if(x.t==='oscuro'&&dm)h+='<polygon points="'+poligono(x.a,x.b)+'" fill="#4a148c" fill-opacity=".35" stroke="#6a1b9a" stroke-width="1.5" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"'+op+'/>';
   if(x.t!=='luz')return;const c=centroLocal(x.a,x.b);
   if(dm){const r1=((x.v|0)/FT+.5)*st,r2=(((x.v|0)+(x.l|0))/FT+.5)*st;
    if(x.l)h+='<circle cx="'+c.x.toFixed(1)+'" cy="'+c.y.toFixed(1)+'" r="'+r2.toFixed(1)+'" fill="none" stroke="#ffca28" stroke-opacity=".45" stroke-width="1.5" stroke-dasharray="6 5" vector-effect="non-scaling-stroke"'+op+'/>';
    if(x.v)h+='<circle cx="'+c.x.toFixed(1)+'" cy="'+c.y.toFixed(1)+'" r="'+r1.toFixed(1)+'" fill="none" stroke="#ffca28" stroke-opacity=".8" stroke-width="1.5" vector-effect="non-scaling-stroke"'+op+'/>'}
   h+='<text x="'+c.x.toFixed(1)+'" y="'+(c.y+S.size*.14).toFixed(1)+'" text-anchor="middle" font-size="'+(S.size*.42)+'"'+op+'>'+esc(x.i||'🔥')+'</text>'})}
 g.innerHTML=h+dibujarObjs(A);
 const sig=S.agr.filter(x=>(esObj(x)&&x.vis!==false&&(x.c|0)===3)||x.t==='luz'||x.t==='oscuro'||x.t==='altura'||x.t==='profundidad').map(x=>x.t.slice(0,2)+x.a+','+x.b+','+(x.z||3)+','+(x.r|0)+','+(x.v|0)+','+(x.l|0)+','+(x.h||'')+(x.vis===false?'o':'')).join(';');   // objetos que tapan la vista (para la sombra)
 if(sig!==AGSIG){AGSIG=sig;if(S.som)dibujarNiebla()}}
/* ---------- niebla: celdas que los jugadores no ven, salvo hasta cierta distancia de un PJ ---------- */
// Cada celda guarda su espesor (v = pies que se ven adentro). El servidor decide lo que llega a cada jugador; el DM puede previsualizarlo.
// 🌫 la pantalla del jugador destapa la niebla sola apenas se mueve su PJ (setup_niebla.sql le manda cuánto deja ver cada casilla). Misma cuenta que tablero_niebla.
// NBL = tengo ese dato · NBH = última huella de lo que veo en la niebla · NBMOV = cambió algo en esta caminata · AGJUN = en qué caminata ya se pidieron los agregados
var NBL=false,NBH=null,NBMOV=false,AGJUN=-1,VERNP=0,NPASO=0,CAMF=[],NBQ=null,NBQK='';
function nbAlDia(){if(!NBL||modo!=='jug'||!S.nb.length||S.tvg)return false;   // en la tele lo decide la base: cuenta lo que ya vio cada uno
 const O=S.fichas.filter(f=>f.vis!==false&&(f.tipo==='pj'&&f.jugador&&(TV||f.jugador===S.yo)||IV3&&ivDe(f)&&(TV||ivDe(f).p===S.yo))),k=O.map(f=>f.a+','+f.b+(ivSolo(f)?'s':'')).join(';')+S.forma;if(NBQ===S.nb&&NBQK===k)return false;NBQ=S.nb;NBQK=k;let n=0;
 S.nb.forEach(c=>{const ok=O.some(f=>{const d=distancia(f,c);return d*FT<=c.v&&(!d||!ivSolo(f))});if(ok!==c.ok){c.ok=ok;n++}});if(n)NBMOV=true;return n>0}
function setNb(arr){S.nb=arr;NBM=new Map(arr.map(c=>[c.a+','+c.b,c]))}
// pintar de a muchas casillas (pincel, ▭, 🪣): se redibuja UNA vez por cuadro de pantalla y no por casilla (en un mapa colosal eran miles de redibujos completos)
var RDQ=new Set(),RDR=0;
function redib(...k){k.forEach(x=>RDQ.add(x));if(!RDR)RDR=requestAnimationFrame(()=>{RDR=0;const q=RDQ;RDQ=new Set();
 if(q.has('ag'))dibujarAgr();if(q.has('al'))dibujarAlcance();if(q.has('mu'))dibujarMuros();if(q.has('n'))dibujarNiebla();if(q.has('f'))pintarFichas()})}
let PREV_J='',PREV_KEY='';   // vista previa: '' = todos los PJ juntos; si no, el id del jugador
const nbOk=c=>S.fichas.some(f=>f.tipo==='pj'&&f.vis!==false&&(!PREV_J||f.jugador===PREV_J)&&distancia({a:f.a,b:f.b},c)*FT<=c.v);
// lista de jugadores para la vista previa (solo se rehace si cambian, para no cerrar el desplegable)
function pintarPrevSel(){const js=S.fichas.filter(f=>f.tipo==='pj'&&f.jugador),key=js.map(f=>f.jugador+':'+f.nombre).join('|');
 if(key===PREV_KEY)return;PREV_KEY=key;const sel=$('fogPrevSel'),v=sel.value;
 sel.innerHTML='<option value="">Todos los PJ juntos</option>'+js.map(f=>'<option value="'+esc(f.jugador)+'">'+esc(f.nombre)+'</option>').join('');
 if([...sel.options].some(o=>o.value===v))sel.value=v;else{sel.value='';PREV_J=''}}
const verComoJug=()=>modo==='jug'||NB_PREV;
const celdaTapada=c=>modo==='jug'?c.ok===false:!nbOk(c);
const fogOcultaFicha=f=>sombraOn()?!fichaALaVista(f):huella(f).every(h=>{const c=NBM.get(h.a+','+h.b);return !!c&&celdaTapada(c)});   // una ficha grande se ve si se ve alguna de sus celdas
function dibujarNiebla(){const g=$('nieb');if(!g)return;
 {let s=S.nb.length;S.nb.forEach(c=>{s=(s*31+c.a*7+c.b*13+(c.v|0)+(c.ok===false&&!(NBL&&S.som)?5:0))%1000000007});NBSIG=String(s)}
 const cel=c=>'M'+poligono(c.a,c.b).split(' ').join('L')+'Z';let h='';
 if(sombraOn()){const V=visibles(),ver=[];memAnotar(V);const M=memSet();   // primero se anota lo que se está viendo: si no, el borde de lo nuevo quedaba negro hasta el próximo dibujo
  // una sola capa negra que tapa TODO (también los bordes del mapa) con huecos donde se ve: no asoma la foto por ningún lado
  const mf=S.memf!==false,jg=modo==='jug'||NB_PREV,sop=sopN(),ck=[sop,VISC.k,M?M.size:0,MEMV,mf,modo,MUV,S.mu.length,S.fichas.map(f=>f.a+','+f.b+','+(f.talla|0)).join(';')].join('#');
  if(NIEBC.k===ck){if(g._k!==ck){g._k=ck;g.innerHTML=NIEBC.h}return}
  g._k=null;
  if(VS_ON&&vsUsar(VISC.X)){try{h=vsDibujar(VISC.X,V,M,mf,jg?sop:.8,jg?.62*sop:.45,jg);NIEBC={k:ck,h};g._k=ck;g.innerHTML=h;return}catch(e){console.warn('visión suave:',e);h=''}}
  else if(VS_ON&&CANV_OK){try{h=vsCeldasDib(VISC.X,V,M,mf,jg?sop:.8,jg?.62*sop:.45,jg);NIEBC={k:ck,h};g._k=ck;g.innerHTML=h;return}catch(e){console.warn('sombra en imagen:',e);h=''}}
  const hue=[],gris=[],key=k=>{const q=k.split(',');return{a:+q[0],b:+q[1]}};
  V.forEach(k=>hue.push(cel(key(k))));
  if(M)M.forEach(k=>{if(!V.has(k)){const p=cel(key(k));gris.push(p);if(mf)hue.push(p)}});
  const BW=S.W+4000,BH=S.H+4000,bx=-OX()-2000,by=-OY()-2000,neg=jg?sop:.8;
  h+='<path fill-rule="evenodd" d="M'+bx+' '+by+'h'+BW+'v'+BH+'h'+(-BW)+'Z'+hue.join('')+'" fill="#06080b" fill-opacity="'+neg+'" stroke="none"/>';
  if(gris.length&&mf)h+='<path d="'+gris.join('')+'" fill="#0b0f14" fill-opacity="'+(jg?.62*sop:.45)+'" stroke="#0b0f14" stroke-opacity="'+(jg?.62*sop:.45)+'" stroke-width="1"/>';
  if(gris.length&&!mf){   // lo explorado sin la foto: un plano oscuro con las paredes que recuerdan
   h+='<path d="'+gris.join('')+'" fill="#18202a" fill-opacity="'+neg+'" stroke="#18202a" stroke-opacity="'+neg+'" stroke-width="1"/>';
   const s=S.size,w=Math.max(3,s*.1);let d='';
   S.mu.forEach(m=>{if(m.t==='puerta'&&m.s&&!m.h&&jg)return;const o=otraCelda(m);if(!M.has(m.a+','+m.b)&&!M.has(o.a+','+o.b))return;
    const c=centroLocal(m.a,m.b),e=esquinas(c.x,c.y,s),p=e[m.l],q=e[(m.l+1)%e.length];
    d+='M'+p[0].toFixed(1)+' '+p[1].toFixed(1)+'L'+q[0].toFixed(1)+' '+q[1].toFixed(1)});
   if(d)h+='<path d="'+d+'" fill="none" stroke="#7d8794" stroke-width="'+w.toFixed(1)+'" stroke-linecap="round"/>'}
  S.nb.forEach(c=>{if(V.has(c.a+','+c.b))ver.push(cel(c))});
  if(ver.length)h+='<path d="'+ver.join('')+'" fill="#cfd8dc" fill-opacity=".38" stroke="none"/>';
  {const pe=[],ov=[];(VISC.nv||new Map()).forEach((n,k)=>{const q=k.split(',');(n===2?pe:ov).push(cel({a:+q[0],b:+q[1]}))});   // penumbra y lo que se ve solo con visión en la oscuridad
   if(pe.length)h+='<path d="'+pe.join('')+'" fill="#05070a" fill-opacity="'+(modo==='jug'?.34:.25)+'" stroke="none"/>';
   if(ov.length)h+='<path d="'+ov.join('')+'" fill="#0b1a2c" fill-opacity="'+(modo==='jug'?.55:.4)+'" stroke="none"/>'}
  NIEBC={k:ck,h};g._k=ck;g.innerHTML=h;return}
 NIEBC.k=null;g._k=null;
 const lzH=luzDM();
 if(!S.nb.length){g.innerHTML=lzH;return}
 const RC=culR(),NB=RC?S.nb.filter(c=>culCel(RC,c.a,c.b)):S.nb;
 if(!verComoJug()){const gr={};NB.forEach(c=>{(gr[c.v]=gr[c.v]||[]).push(cel(c))});
  Object.keys(gr).forEach(v=>{h+='<path d="'+gr[v].join('')+'" fill="#90a4ae" fill-opacity="'+(.6-.35*Math.min(+v,60)/60).toFixed(2)+'" stroke="none"/>'})}
 else{const tap=[],ver=[];NB.forEach(c=>(celdaTapada(c)?tap:ver).push(cel(c)));
  if(ver.length)h+='<path d="'+ver.join('')+'" fill="#cfd8dc" fill-opacity=".38" stroke="none"/>';
  if(tap.length)h+='<path d="'+tap.join('')+'" fill="#8d98a5" fill-opacity="1" stroke="none"/>'}
 g.innerHTML=lzH+h}
// lo que ve el DM (sin "Ver como un jugador"): un oscurecido suave donde no hay luz, para ubicar las luces
function luzDM(){if(modo==='jug'||!S.som)return '';
 const k=[S.forma,S.orient,S.size,S.W,S.H,OX(),OY(),MUV,AGSIG,luzSig()].join('|');if(LUZC.k===k)return LUZC.h;
 const X=losCtx([]);let h='';
 if(X.luz){const cel=c=>'M'+poligono(c.a,c.b).split(' ').join('L')+'Z',o=[],t=[],m=[];
  if(celdasTot()>GRANDE_N){   // mapa gigante: solo se miran las celdas cerca de las luces; el resto tiene la luz del mapa
   const base=X.L===0?.42:X.L===1?.2:0,hue=[],cs=celdasCerca(X.Z.map(z=>({a:z[0],b:z[1],r:Math.ceil((z[2]+z[3])/FT)})),0);
   X.K.forEach(k=>{const q=k.split(',');cs.push({a:+q[0],b:+q[1]})});
   cs.forEach(c=>{const l=luzEn(X,c.a,c.b);if(l<0)m.push(cel(c));else if(l>X.L){hue.push(cel(c));if(l===1)t.push(cel(c))}});
   if(base)h+='<path fill-rule="evenodd" d="M'+(-OX())+' '+(-OY())+'h'+S.W+'v'+S.H+'h'+(-S.W)+'Z'+hue.join('')+'" fill="#05070a" fill-opacity="'+base+'" stroke="none"/>';
   if(t.length)h+='<path d="'+t.join('')+'" fill="#05070a" fill-opacity=".2" stroke="none"/>';
   if(m.length)h+='<path d="'+m.join('')+'" fill="#2a0a3a" fill-opacity=".6" stroke="none"/>';
   LUZC={k,h};return h}
  celdasMundo().forEach(c=>{const l=luzEn(X,c.a,c.b);if(l===0)o.push(cel(c));else if(l===1)t.push(cel(c));else if(l<0)m.push(cel(c))});
  if(t.length)h+='<path d="'+t.join('')+'" fill="#05070a" fill-opacity=".2" stroke="none"/>';
  if(o.length)h+='<path d="'+o.join('')+'" fill="#05070a" fill-opacity=".42" stroke="none"/>';
  if(m.length)h+='<path d="'+m.join('')+'" fill="#2a0a3a" fill-opacity=".6" stroke="none"/>'}
 LUZC={k,h};return h}
async function cargarNiebla(){CARGAS++;let r;try{r=await sb.rpc(TV?'tablero_niebla_tv':'tablero_niebla')}finally{CARGAS--}if(r.error||!Array.isArray(r.data)){NBK=null;ULT='';return}
 setNb(r.data.map(x=>({a:x.a,b:x.b,v:x.v|0,ok:x.ok!==false})));NBL=modo==='jug'&&r.data.length>0&&r.data.every(x=>x.v!=null);nbAlDia();dibujarNiebla();pintarFichas()}
// Mapas gigantes: con más de GRANDE_N celdas la vista se calcula solo cerca de cada PJ (60 celdas en hex, 50 en cuadrado) y la
// sombra se dibuja solo en esa zona (y en lo explorado). Una ficha más lejos igual se mira de a una (como el servidor).
const GRANDE_N=25000;
const celdasTot=()=>S.W*S.H/(colW()*rowH());
const vistaCalc=()=>celdasTot()>GRANDE_N?(S.forma==='hex'?60:50)*FT:0;
function enMapa(a,b){const s=S.size,c=centroCelda(a,b);return c.x>=-s/2&&c.x<=S.W+s/2&&c.y>=-s/2&&c.y<=S.H+s/2}
// celdas a rc celdas o menos de alguno de los puntos (p.r = su propio radio), dentro del mapa
function celdasCerca(P,rc){const out=[],vis=new Set();
 P.forEach(p=>{const r=p.r!=null?p.r:rc;for(let da=-r;da<=r;da++)for(let db=-r;db<=r;db++){const a=p.a+da,b=p.b+db,k=a+','+b;if(vis.has(k)||distancia(p,{a,b})>r)continue;vis.add(k);if(enMapa(a,b))out.push({a,b})}});
 return out}
// todas las celdas que cubren el mapa (para "cubrir todo")
function celdasMundo(){const s=S.size,W=S.W,H=S.H,ox=OX(),oy=OY(),out=[],ok=(a,b)=>{const c=centroCelda(a,b);return c.x>=-s/2&&c.x<=W+s/2&&c.y>=-s/2&&c.y<=H+s/2};
 if(S.forma==='cuad'){for(let a=Math.floor(-ox/s)-1;a<=Math.ceil((W-ox)/s)+1;a++)for(let b=Math.floor(-oy/s)-1;b<=Math.ceil((H-oy)/s)+1;b++)if(ok(a,b))out.push({a,b});return out}
 if(S.orient==='punta'){for(let r=Math.floor(-oy/(1.5*s))-1;r<=Math.ceil((H-oy)/(1.5*s))+1;r++){const q0=Math.floor(-ox/(s*R3)-r/2)-1,q1=Math.ceil((W-ox)/(s*R3)-r/2)+1;for(let q=q0;q<=q1;q++)if(ok(q,r))out.push({a:q,b:r})}}
 else{for(let q=Math.floor(-ox/(1.5*s))-1;q<=Math.ceil((W-ox)/(1.5*s))+1;q++){const r0=Math.floor(-oy/(s*R3)-q/2)-1,r1=Math.ceil((H-oy)/(s*R3)-q/2)+1;for(let r=r0;r<=r1;r++)if(ok(q,r))out.push({a:q,b:r})}}
 return out}
// manda toda la niebla a la base (quita lo anterior y pone lo nuevo, agrupado por espesor)
function enviarNb(){if(modo!=='dm')return;
 op((async()=>{let r=await sb.rpc('tablero_niebla_limpiar');if(r.error)return r;const gr={};S.nb.forEach(c=>(gr[c.v]=gr[c.v]||[]).push({a:c.a,b:c.b}));
  for(const v of Object.keys(gr))for(let i=0;i<gr[v].length;i+=500){r=await sb.rpc('tablero_niebla_poner',{p_cells:gr[v].slice(i,i+500),p_vis:+v});if(r.error)return r}
  return r})())}
/* ---------- sombras: paredes, puertas y ventanas en los bordes + línea de vista ---------- */
// La cuenta de la línea de vista es la MISMA que hace el servidor (setup_tablero15.sql: tablero_rayo, tablero_paso): si se cambia acá, cambiarla allá.
// Bordes: hexágono, el lado l da al vecino HED[l]; cuadrado: 0 arriba, 1 derecha, 2 abajo, 3 izquierda. Cada borde se guarda una sola vez (forma canónica).
const HED=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
function ladoCanon(a,b,l){
 if(S.forma==='hex'){l=((l%6)+6)%6;if(l>=3){a+=HED[l][0];b+=HED[l][1];l-=3}}
 else{l=((l%4)+4)%4;if(l===0){b-=1;l=2}else if(l===3){a-=1;l=1}}
 return{a,b,l}}
const ladoK=(a,b,l)=>{const c=ladoCanon(a,b,l);return c.a+','+c.b+','+c.l};
const otraCelda=m=>S.forma==='hex'?{a:m.a+HED[m.l][0],b:m.b+HED[m.l][1]}:{a:m.a+(m.l===1?1:0),b:m.b+(m.l===2?1:0)};
const sombraOn=()=>!!S.som&&(modo==='jug'||NB_PREV);   // el DM ve todo, salvo con "Ver como un jugador"
// quiénes miran: el jugador, sus PJ; la TV, todos los PJ; el DM con la vista previa, el elegido o todos
function obsVista(){return S.fichas.map(f=>ivDe(f)?{...f,tipo:'pj',jugador:ivDe(f).p}:f).filter(f=>f.tipo==='pj'&&f.vis!==false&&(modo==='jug'?(TV&&S.tvg?S.tvg.g.includes(f.jugador):TV||S.vg?!!f.jugador:(!!S.yo&&f.jugador===S.yo)):(!PREV_J||S.vg||f.jugador===PREV_J))).map(f=>({a:f.a,b:f.b,vo:voDe(f),h:ojoDe(f),s:ivSolo(f)?1:0,j:f.jugador,se:!ivSolo(f)&&S.osc&&S.osc.s?S.osc.s[f.id]:null}))}
// 📺 la tele muestra solo lo que ya descubrió el grupo entero (setup_tele.sql). S.tvg = {g ids de los que juegan, m mapa, c} · TVIS = lo que esta pantalla vio que miraba cada uno · MEMP = lo que exploró cada uno según la base
var TVIS=new Map(),TVISM=null,TVT=0;const tvListo=()=>!CARGAS&&(!MU_OK||MULISTO);
const tvTodos=kk=>MEMR.has(kk)||S.tvg.g.every(p=>{const a=TVIS.get(p),b=MEMP.get(p);return !!(a&&a.has(kk)||b&&b.has(kk))});
const tvK=()=>S.tvg?'|tv'+[S.tvg.g.join(),S.tvg.m,MEMV,tvListo(),S.fichas.map(f=>f.id+f.a+','+f.b+','+(f.talla|0)+(f.rot|0)).join(';')].join('|'):'';
// de lo que alguien ve ahora (V por casilla, P por jugador) queda lo que ya conocen todos, más el lugar de cada ficha que manda la base
function tvFiltra(v,nv,P){if(tvListo()){if(TVISM!==S.tvg.m){TVISM=S.tvg.m;TVIS=new Map()}P.forEach((s,p)=>{let t=TVIS.get(p);if(!t)TVIS.set(p,t=new Set());s.forEach(k=>t.add(k))})}else if(!TVT)TVT=setTimeout(()=>{TVT=0;dibujarNiebla()},400);
 let falta=0;v.forEach(k=>{if(!tvTodos(k)){v.delete(k);nv.delete(k);falta++}});S.fichas.forEach(f=>huella(f).forEach(h=>v.add(h.a+','+h.b)));return falta}
// altura del suelo de una celda (altura +, profundidad −; solo lo visible) y de los ojos de una ficha (igual que tablero_elev / tablero_ojo)
function elevDe(a,b){let v=null,p=null;for(const g of S.agr){if(g.a!==a||g.b!==b||g.vis===false)continue;if(g.t==='altura')v=g.v|0;else if(g.t==='profundidad')p=g.v|0}return v!=null?v:p!=null?-p:0}
const ojoDe=f=>elevDe(f.a,f.b)+(f.al|0)+OJO[f.talla|0||3];
// niebla: en la pantalla del DM se usa el espesor real; el jugador usa lo que le mandó el servidor (ok)
// celda como número (los rayos preguntan millones de veces: armar el texto "a,b" en cada paso era lo que más tardaba)
const cN=(a,b)=>(a+4096)*8192+(b+4096);
function nbBloq(X,oa,ob,ca,cb){if(X.nl||!NBM.size)return false;const n=X.NBN?X.NBN.get(cN(ca,cb)):NBM.get(ca+','+cb);if(!n)return false;
 if(!X.ex)return n.ok===false;
 return distancia({a:oa,b:ob},{a:ca,b:cb})*FT>n.v}
function losCtx(obs){const W=new Set(),WN=new Set(),O=new Map(),E=new Map();
 S.mu.forEach(m=>{if(m.t==='muro'||(m.t==='puerta'&&!m.ab)){W.add(m.a+','+m.b+','+m.l);WN.add(wNum(m.a,m.b,m.l))}});
 S.agr.forEach(g=>{if(esObj(g)&&g.vis!==false&&(g.c|0)===3){const t=g.h?g.h:1e5;huellaObj(g).forEach(h=>{const k=h.a+','+h.b;O.set(k,Math.max(O.get(k)||0,t))})}});
 // alturas: nivel del suelo por celda (solo con sombras y si hay algo que tenga altura)
 S.agr.forEach(g=>{if(g.vis!==false&&(g.t==='altura'||g.t==='profundidad')){const k=g.a+','+g.b;if(!E.has(k)){const v=elevDe(g.a,g.b);if(v)E.set(k,v)}}});
 const hz=!!S.som&&(S.agr.some(g=>g.vis!==false&&(g.t==='altura'||g.t==='profundidad'||(esObj(g)&&(g.c|0)===3&&g.h)))||S.fichas.some(f=>f.vis!==false&&f.al>0));
 // luz: nivel del mapa (2 de día · 1 penumbra · 0 oscuro), fuentes Z [a,b,brillante,tenue] y oscuridad mágica K
 const K=new Set(),Z=[],L=S.luz==='oscuro'?0:S.luz==='tenue'?1:2;
 S.agr.forEach(g=>{if(g.vis===false)return;if(g.t==='oscuro')K.add(g.a+','+g.b);else if(g.t==='luz'&&(g.v|0)+(g.l|0)>0)Z.push([g.a,g.b,g.v|0,g.l|0,elevDe(g.a,g.b)+5])});
 // conjuros que tapan (setup_oscuridad.sql): la base manda las casillas · KF = las que son niebla
 const KF=new Set();if(S.osc){(S.osc.k||[]).forEach(c=>K.add(c[0]+','+c[1]));(S.osc.f||[]).forEach(c=>{K.add(c[0]+','+c[1]);KF.add(cN(c[0],c[1]))})}
 if(modo==='jug')(S.lz||[]).forEach(z=>{if(Array.isArray(z)){const a=z[0]|0,b=z[1]|0,f=S.fichas.find(x=>x.a===a&&x.b===b&&x.lb+x.lt>0);Z.push([a,b,z[2]|0,z[3]|0,f?ojoDe(f):elevDe(a,b)+5])}});
 else S.fichas.forEach(f=>{if(f.vis!==false&&f.sg==null&&f.lb+f.lt>0)Z.push([f.a,f.b,f.lb,f.lt,ojoDe(f)])});
 const R=S.vista?+S.vista:0;   // alcance máximo de la vista (pies; 0 = sin límite), igual que 'R' en tablero_ve
 const ON=new Map(),EN=new Map(),KN=new Set(),NBN=new Map(),num=k=>{const i=k.indexOf(',');return cN(+k.slice(0,i),+k.slice(i+1))};
 O.forEach((v,k)=>ON.set(num(k),v));E.forEach((v,k)=>EN.set(num(k),v));K.forEach(k=>KN.add(num(k)));NBM.forEach((v,k)=>NBN.set(num(k),v));
 return{hex:S.forma==='hex',W,WN,O,E,ON,EN,KN,KF,NBN,hz,obs,ex:modo!=='jug'||NBL,K,Z,L,R,luz:!!S.som&&(L<2||K.size>0||R>0),kb:!!S.som&&K.size>0}}   // kb: la oscuridad mágica no deja ver (ni pasar la luz) a través
// ¿la vista pasa de la celda p a la vecina c? (en diagonal, alcanza con uno de los dos caminos en L)
// ¿la celda tapa la vista a la altura hh? (sin alturas: solo los objetos que tapan del todo) — igual que tablero_tapa
function tapa(X,a,b,hh){if(hh==null)return X.ON.size>0&&X.ON.has(cN(a,b));const k=cN(a,b),e=X.EN.get(k)||0;return e>hh||(X.ON.has(k)&&e+X.ON.get(k)>hh)}
// lo mismo que ladoK pero con un número (sin armar textos: el rayo lo pregunta miles de veces)
const wNum=(a,b,l)=>((a+4096)*8192+(b+4096))*8+l;
function wHay(X,a,b,l){if(!X.WN.size)return false;if(X.hex){if(l>=3){a+=HED[l][0];b+=HED[l][1];l-=3}}else if(l===0){b-=1;l=2}else if(l===3){a-=1;l=1}return X.WN.has(wNum(a,b,l))}
function pasoV(X,pa,pb,ca,cb,oa,ob,nl,hh){const da=ca-pa,db=cb-pb,w=(a,b,l)=>wHay(X,a,b,l);
 if(X.hex){const l=HED.findIndex(d=>d[0]===da&&d[1]===db);return l<0||!w(pa,pb,l)}
 if(!da||!db)return !w(pa,pb,db===-1?0:da===1?1:db===1?2:3);
 const hx=da===1?1:3,vy=db===1?2:0,op=(a,b)=>tapa(X,a,b,hh)||(X.kb&&X.KN.has(cN(a,b)))||(!nl&&nbBloq(X,oa,ob,a,b));
 return(!w(pa,pb,hx)&&!w(pa+da,pb,vy)&&!op(pa+da,pb))||(!w(pa,pb,vy)&&!w(pa,pb+db,hx)&&!op(pa,pb+db))}
// un rayo del centro de la celda o al centro de la celda t (sg = 1 o -1: apenas corrido a un lado o al otro)
function rayo(X,oa,ob,ta,tb,sg,nl,h0){const hex=X.hex,n=hex?(Math.abs(ta-oa)+Math.abs(ta-oa+tb-ob)+Math.abs(tb-ob))/2:Math.max(Math.abs(ta-oa),Math.abs(tb-ob));
 if(n===0)return true;const e1=sg*1e-6,e2=sg*2e-6,e3=sg*3e-6;let pa=oa,pb=ob;
 const hz=X.hz,H0=hz?(h0!=null?h0:(X.EN.get(cN(oa,ob))||0)+5):0,H1=hz?(X.EN.get(cN(ta,tb))||0)+5:0;
 for(let i=1;i<=n;i++){const k=i/n;let ca,cb;
  if(hex){const fx=oa+(ta-oa)*k+e1,fz=ob+(tb-ob)*k+e2,fy=(-oa-ob)+((-ta-tb)-(-oa-ob))*k-e3;
   let rx=Math.floor(fx+.5),ry=Math.floor(fy+.5),rz=Math.floor(fz+.5);const dx=Math.abs(rx-fx),dy=Math.abs(ry-fy),dz=Math.abs(rz-fz);
   if(dx>dy&&dx>dz)rx=-ry-rz;else if(dy>dz)ry=-rx-rz;else rz=-rx-ry;ca=rx+0;cb=rz+0}
  else{ca=Math.floor(oa+(ta-oa)*k+e1+.5);cb=Math.floor(ob+(tb-ob)*k+e2+.5)}
  if(ca===pa&&cb===pb)continue;const hh=hz?H0+(H1-H0)*k:null;
  if(!pasoV(X,pa,pb,ca,cb,oa,ob,nl,hh))return false;
  if(ca===ta&&cb===tb)return !!nl||!nbBloq(X,oa,ob,ta,tb);
  if(tapa(X,ca,cb,hh)||(X.kb&&X.KN.has(cN(ca,cb)))||(!nl&&nbBloq(X,oa,ob,ca,cb)))return false;
  pa=ca;pb=cb}
 return true}
// luz de una celda: 2 brillante · 1 tenue · 0 oscuro · -1 oscuridad mágica (igual que tablero_luz_en)
function luzEn(X,a,b){const k=a+','+b;if(X.K.has(k))return -1;if(X.L>=2)return 2;
 if(!X.LC)X.LC=new Map();const c=X.LC.get(k);if(c!=null)return c;let l=X.L;
 for(const z of X.Z){const d=distancia({a:z[0],b:z[1]},{a,b})*FT;if(d>z[2]+z[3]||(d>z[2]&&l>=1))continue;
  if(d===0||rayo(X,z[0],z[1],a,b,1,true,z[4])||rayo(X,z[0],z[1],a,b,-1,true,z[4])){l=Math.max(l,d<=z[2]?2:1);if(l>=2)break}}
 X.LC.set(k,l);return l}
// la luz que dan SOLO las fuentes (sin la luz del mapa): sirve para ver más allá del alcance de la vista (igual que tablero_luz_fuente)
function luzFuente(X,a,b){const k=a+','+b;if(X.K.has(k))return -1;
 if(!X.LF)X.LF=new Map();const c=X.LF.get(k);if(c!=null)return c;let l=0;
 for(const z of X.Z){const d=distancia({a:z[0],b:z[1]},{a,b})*FT;if(d>z[2]+z[3]||(d>z[2]&&l>=1))continue;
  if(d===0||rayo(X,z[0],z[1],a,b,1,true,z[4])||rayo(X,z[0],z[1],a,b,-1,true,z[4])){l=Math.max(l,d<=z[2]?2:1);if(l>=2)break}}
 X.LF.set(k,l);return l}
// cómo se ve una celda: los = la tiene a la vista (paredes); n = 3 bien · 2 en penumbra · 1 solo con visión en la oscuridad · 0 no se ve
// visión ciega, verdadera y Vista del diablo (o.se = {ci, ve, od}) — igual que ve_sentido
function veSent(X,o,a,b){const d=distancia(o,{a,b})*FT,s=o.se,kb=X.kb,KN=X.KN;let r=false;
 if(d<=(s.ci|0)){X.kb=false;r=rayo(X,o.a,o.b,a,b,1,true,o.h)||rayo(X,o.a,o.b,a,b,-1,true,o.h)}
 if(!r&&d<=Math.max(s.ve|0,s.od|0)&&!X.KF.has(cN(a,b))){X.KN=X.KF;X.kb=X.KF.size>0;r=rayo(X,o.a,o.b,a,b,1,false,o.h)||rayo(X,o.a,o.b,a,b,-1,false,o.h)}
 X.kb=kb;X.KN=KN;return r}
function veNivel(X,a,b){let los=false,best=0;
 for(const o of X.obs){const yo=o.a===a&&o.b===b;if(o.se&&!yo&&veSent(X,o,a,b)){los=true;best=3;break}if(!yo&&!rayo(X,o.a,o.b,a,b,1,false,o.h)&&!rayo(X,o.a,o.b,a,b,-1,false,o.h))continue;los=true;
  if(X.R&&!yo&&distancia(o,{a,b})*FT>X.R){   // más lejos que el alcance de la vista: solo lo que ilumina una fuente de luz (se puede caminar igual)
   const lf=luzFuente(X,a,b),n=lf===2?3:lf===1?2:0;if(n>best)best=n;if(best===3)break;continue}
  if(!X.luz||yo)return{los,n:3};
  const l=luzEn(X,a,b),d=distancia(o,{a,b})*FT,vo=o.vo|0,n=l===2?3:l===1?(d<=vo?3:2):l===0?(d<=vo?1:0):0;
  if(n>best)best=n;if(best===3)break}
 if(!los&&(X.kb||X.hz)){const kb=X.kb,hz=X.hz;X.kb=false;X.hz=false;for(const o of X.obs)if(rayo(X,o.a,o.b,a,b,1)||rayo(X,o.a,o.b,a,b,-1)){los=true;break}X.kb=kb;X.hz=hz}   // para moverse cuentan solo las paredes
 return{los,n:best}}
function veCelda(X,a,b){return veNivel(X,a,b).n>0}
const luzSig=()=>S.luz+'|'+(S.oscK||'')+'|'+(S.vista||0)+'|'+(modo==='jug'?JSON.stringify(S.lz||[]):S.fichas.filter(f=>f.lb+f.lt>0&&f.vis!==false&&f.sg==null).map(f=>f.a+','+f.b+','+f.lb+','+f.lt).join(';'));
// celdas del mapa a la vista (Set de "a,b"); se recalcula solo si cambió algo
// Lo que ve cada observador se guarda aparte (VOBS): si se mueve un PJ, solo se recalcula el suyo y se junta con lo de los demás.
var VOBS={k:null,X:null,m:new Map(),cm:null,dm:null,seg:null,pm:new Map()};
function visCtxK(){return[S.forma,S.orient,S.size,S.W,S.H,OX(),OY(),MUV,AGSIG,NBSIG,modo,S.som,luzSig(),S.fichas.filter(f=>f.al>0&&f.vis!==false).map(f=>f.id+f.al).join()].join('|')}
function visibles(){const O0=obsVista(),obs=O0.filter(o=>!o.s),ck=visCtxK(),k=ck+'|'+O0.map(o=>o.a+','+o.b+','+o.vo+','+o.h+(o.s?'s':'')).join(';')+tvK();
 if(VISC.k===k)return VISC.v;
 if(VOBS.k!==ck){const X0=losCtx([]);X0.LC=new Map();X0.LF=new Map();VOBS={k:ck,X:X0,m:new Map(),cm:null,dm:null,seg:null,pm:new Map()}}
 const RV=vistaCalc(),X=Object.assign({},VOBS.X,{obs,RV}),B=new Map(),los=new Set(),usa=new Set(),PV=S.tvg?new Map(S.tvg.g.map(p=>[p,new Set()])):null;
 obs.forEach(o=>{const ko=o.a+','+o.b+','+o.vo+','+o.h+','+RV+(o.se?JSON.stringify(o.se):'');usa.add(ko);let r=VOBS.m.get(ko);
  if(!r){r=visObs(o,RV);VOBS.m.set(ko,r)}else{VOBS.m.delete(ko);VOBS.m.set(ko,r)}   // al final: es el más reciente
  r.n.forEach((n,kk)=>{if(n>(B.get(kk)||0))B.set(kk,n)});r.los.forEach(kk=>los.add(kk));if(PV)PV.forEach((s,p)=>{if(S.vg||p===o.j)r.n.forEach((n,kk)=>s.add(kk))})});
 if(VOBS.m.size>24)for(const kk of [...VOBS.m.keys()]){if(VOBS.m.size<=24)break;if(!usa.has(kk))VOBS.m.delete(kk)}   // se olvidan los más viejos
 O0.forEach(o=>{if(o.s){const kk=o.a+','+o.b;B.set(kk,3);los.add(kk);if(PV&&PV.has(o.j))PV.get(o.j).add(kk);if(modo==='jug'&&!TV)visObs(o,RV).los.forEach(z=>los.add(z))}});
 const v=new Set(),nv=new Map();B.forEach((n,kk)=>{v.add(kk);if(n===1||n===2)nv.set(kk,n)});
 if(RV&&obs.length)S.fichas.forEach(f=>{if(f.vis===false)return;const hs=huella(f);if(hs.some(h=>obs.some(o=>distancia(o,h)*FT<=RV)))return;   // más lejos de lo calculado: se mira de a una
  hs.forEach(h=>{const kk=h.a+','+h.b,r=veNivel(X,h.a,h.b);if(r.los)los.add(kk);if(r.n>0)v.add(kk)})});
 X.tvf=PV?tvFiltra(v,nv,PV):0;VISC={k,v,los,nv,X};return v}
// lo que ve un solo observador: {n: Map celda→nivel (3 bien, 2 penumbra, 1 visión en la oscuridad), los: Set con línea de vista}
function visObs(o,RV){const X=Object.assign({},VOBS.X,{obs:[o]}),n=new Map(),los=new Set();
 let cs,din;if(RV)cs=celdasCerca([o],RV/FT);else{if(!VOBS.cm){VOBS.cm=celdasMundo();VOBS.dm=new Set(VOBS.cm.map(c=>c.a+','+c.b))}cs=VOBS.cm;din=VOBS.dm}
 const A=vsAlcanzables(X,cs,din);   // solo se mira lo que se puede alcanzar sin cruzar paredes (lo demás no se ve nunca)
 // y, a oscuras o con alcance máximo, solo lo que está cerca (su visión en la oscuridad o alguna luz)
 const lejos=c=>{if(o.se&&distancia(o,c)*FT<=Math.max(o.se.ci|0,o.se.ve|0,o.se.od|0))return false;if(X.R&&distancia(o,c)*FT>X.R)return !X.Z.some(z=>distancia({a:z[0],b:z[1]},c)*FT<=z[2]+z[3]);   // más allá del alcance: solo cerca de una luz
  if(X.luz&&X.L===0)return !((o.a===c.a&&o.b===c.b)||distancia(o,c)*FT<=(o.vo|0))&&!X.Z.some(z=>distancia({a:z[0],b:z[1]},c)*FT<=z[2]+z[3]);
  return false};
 cs.forEach(c=>{const kk=c.a+','+c.b;if(!A.has(kk)||lejos(c))return;const r=veNivel(X,c.a,c.b);if(r.los)los.add(kk);if(r.n>0)n.set(kk,r.n)});
 return{n,los}}
// celdas a las que se llega desde algún observador sin cruzar paredes ni puertas cerradas: un rayo de vista solo puede
// pasar por ellas, así que el resto ni se calcula (en una mazmorra es la gran mayoría del mapa)
function vsAlcanzables(X,cells,din){const dentro=din||new Set(cells.map(c=>c.a+','+c.b)),out=new Set(),q=[];
 X.obs.forEach(o=>{const k=o.a+','+o.b;if(!out.has(k)){out.add(k);q.push([o.a,o.b])}});
 const N=X.hex?HED:[[0,-1],[1,0],[0,1],[-1,0]];
 while(q.length){const p=q.pop(),a=p[0],b=p[1];
  for(let l=0;l<N.length;l++){const na=a+N[l][0],nb=b+N[l][1],k=na+','+nb;if(out.has(k)||!dentro.has(k)||wHay(X,a,b,l))continue;out.add(k);q.push([na,nb])}}
 return out}
/* ---------- visión suave (tanda 2): polígono de visión desde el centro de cada PJ y de cada luz, cortado por las paredes,
   dibujado en un lienzo chico que el navegador agranda (bordes suaves). Las fichas y la memoria siguen saliendo de las celdas
   (visibles), que es lo mismo que calcula el servidor. Con alturas o niebla se usa el dibujo por celdas de siempre. ---------- */
const VSN=[[0,-1],[1,0],[0,1],[-1,0]];
const CANV_OK=typeof document.createElement('canvas').getContext==='function';
function vsUsar(X){return !!X&&!X.obs.some(o=>o.se)&&!X.tvf&&!X.hz&&!S.nb.length&&CANV_OK}
// segmentos que cortan la vista: paredes y puertas cerradas, el borde de los objetos que tapan del todo y de la oscuridad mágica, y el borde del mapa
function vsSegs(X){const s=S.size,seg=[],r=v=>Math.round(v*64)/64,add=(p,q)=>seg.push([r(p[0]),r(p[1]),r(q[0]),r(q[1])]);   // extremos redondeados: dos tramos que se tocan comparten el punto exacto (si no, la vista se cuela por la unión)
 X.W.forEach(k=>{const q=k.split(',').map(Number),c=centroLocal(q[0],q[1]),e=esquinas(c.x,c.y,s);add(e[q[2]],e[(q[2]+1)%e.length])});
 const B=new Set(X.O.keys());if(X.kb)X.K.forEach(k=>B.add(k));const N=X.hex?HED:VSN;
 B.forEach(k=>{const q=k.split(',').map(Number),c=centroLocal(q[0],q[1]),e=esquinas(c.x,c.y,s);
  for(let l=0;l<e.length;l++){if(B.has((q[0]+N[l][0])+','+(q[1]+N[l][1])))continue;add(e[l],e[(l+1)%e.length])}});
 const x0=-OX()-s,y0=-OY()-s,x1=S.W-OX()+s,y1=S.H-OY()+s;add([x0,y0],[x1,y0]);add([x1,y0],[x1,y1]);add([x1,y1],[x0,y1]);add([x0,y1],[x0,y0]);
 return seg}
// polígono de lo que se ve desde (px,py); rad (opcional) = solo importa hasta esa distancia
function vsPoly(px,py,seg,rad){
 // distancia mínima de cada tramo al punto: los rayos los miran de más cerca a más lejos y cortan apenas chocan
 const dm=g=>{const sx=g[2]-g[0],sy=g[3]-g[1],l2=sx*sx+sy*sy,t=l2?Math.max(0,Math.min(1,((px-g[0])*sx+(py-g[1])*sy)/l2)):0,dx=g[0]+t*sx-px,dy=g[1]+t*sy-py;return Math.sqrt(dx*dx+dy*dy)};
 let L=seg.map(g=>[g[0],g[1],g[2],g[3],dm(g)]);
 if(rad){L=L.filter(g=>g[4]<=rad);const r=rad*1.5;[[px-r,py-r,px+r,py-r],[px+r,py-r,px+r,py+r],[px+r,py+r,px-r,py+r],[px-r,py+r,px-r,py-r]].forEach(g=>{g.push(dm(g));L.push(g)})}
 L.sort((a,b)=>a[4]-b[4]);
 const ang=[],vis=new Set();
 for(const g of L)for(let i=0;i<4;i+=2){const x=g[i],y=g[i+1],k=Math.round(x*4)+','+Math.round(y*4);if(vis.has(k))continue;vis.add(k);const a=Math.atan2(y-py,x-px);ang.push(a-1e-4,a,a+1e-4)}
 ang.sort((a,b)=>a-b);const pts=[];
 for(const a of ang){const dx=Math.cos(a),dy=Math.sin(a);let best=Infinity;
  for(const g of L){if(g[4]>best)break;const sx=g[2]-g[0],sy=g[3]-g[1],den=dx*sy-dy*sx;if(den>-1e-12&&den<1e-12)continue;
   const ax=g[0]-px,ay=g[1]-py,t=(ax*sy-ay*sx)/den;if(t<=0||t>=best)continue;const u=(ax*dy-ay*dx)/den;if(u>=-1e-6&&u<=1+1e-6)best=t}
  if(best<Infinity)pts.push(px+dx*best,py+dy*best)}
 return pts}
// el mismo polígono no se vuelve a calcular mientras no cambien las paredes (VOBS.pm se vacía con ellas)
function vsPolyC(x,y,seg,rad){const k=x.toFixed(1)+','+y.toFixed(1)+','+rad.toFixed(1);let p=VOBS.pm.get(k);if(p)return p;if(VOBS.pm.size>60)VOBS.pm.clear();p=vsPoly(x,y,seg,rad);VOBS.pm.set(k,p);return p}
function vsPath(g,pts){g.beginPath();if(pts.length<6)return;g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath()}
function vsCelda(g,k){const i=k.indexOf(','),c=centroLocal(+k.slice(0,i),+k.slice(i+1)),e=esquinas(c.x,c.y,S.size);g.moveTo(e[0][0],e[0][1]);for(let j=1;j<e.length;j++)g.lineTo(e[j][0],e[j][1]);g.closePath()}
// muchas celdas juntas: armar el camino de una vez (Path2D) es decenas de veces más rápido que celda por celda
function vsCeldas(L){const e=esquinas(0,0,S.size),n=e.length;let d='l';for(let j=1;j<n;j++)d+=(e[j][0]-e[j-1][0]).toFixed(2)+' '+(e[j][1]-e[j-1][1]).toFixed(2)+(j<n-1?' ':'');d+='z';const o=[];
 L.forEach(k=>{const i=k.indexOf(','),c=centroLocal(+k.slice(0,i),+k.slice(i+1));o.push('M'+(c.x+e[0][0]).toFixed(2)+' '+(c.y+e[0][1]).toFixed(2)+d)});return new Path2D(o.join(''))}
// imagen de la sombra (con huecos donde se ve, tonos de penumbra y de visión en la oscuridad) + el borde de afuera del mapa
function vsDibujar(X,V,M,mf,neg,grisA,jg){
 const W=S.W,H=S.H,ox=OX(),oy=OY(),s=S.size,RL=X.R&&X.RV?Math.min(X.R,X.RV):(X.R||X.RV||0);
 const st=Math.hypot(centroLocal(1,0).x-centroLocal(0,0).x,centroLocal(1,0).y-centroLocal(0,0).y)||s;
 // zona del lienzo (en píxeles del mapa): todo el mapa; en un mapa gigante, solo alrededor de los PJ, lo que se ve y lo explorado
 let bx0=0,by0=0,bx1=W,by1=H;
 if(X.RV){bx0=by0=1e9;bx1=by1=-1e9;const add=(x,y,r)=>{bx0=Math.min(bx0,x-r);by0=Math.min(by0,y-r);bx1=Math.max(bx1,x+r);by1=Math.max(by1,y+r)},en=kk=>{const q=kk.split(','),c=centroCelda(+q[0],+q[1]);add(c.x,c.y,s)};
  const rr=(RL/FT+2)*st;X.obs.forEach(o=>{const c=centroCelda(o.a,o.b);add(c.x,c.y,rr)});if(M)M.forEach(en);if(V)V.forEach(en);
  bx0=Math.max(0,Math.floor(bx0));by0=Math.max(0,Math.floor(by0));bx1=Math.min(W,Math.ceil(bx1));by1=Math.min(H,Math.ceil(by1));if(bx1<=bx0+2||by1<=by0+2){bx0=by0=0;bx1=by1=3}}
 const BWc=bx1-bx0,BHc=by1-by0,k=Math.max(.06,Math.min(1,12/s,(X.RV?2400:1600)/Math.max(BWc,BHc))),cw=Math.max(1,Math.ceil(BWc*k)),ch=Math.max(1,Math.ceil(BHc*k));
 const lienzo=()=>{const c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d');g.setTransform(k,0,0,k,(ox-bx0)*k,(oy-by0)*k);return{c,g}};
 // zona a tantos pies o menos, con la misma cuenta de distancia que las celdas: cuadrado en cuadrícula, hexágono grande en hexágonos
 const c0=centroLocal(0,0),HV=HED.map(d=>{const p=centroLocal(d[0],d[1]);return[p.x-c0.x,p.y-c0.y]});
 const forma=(g,cx,cy,ft)=>{const n=ft/FT+.5;if(S.forma==='cuad'){const h=n*s;g.rect(cx-h,cy-h,2*h,2*h)}else{HV.forEach((v,i)=>g[i?'lineTo':'moveTo'](cx+v[0]*n,cy+v[1]*n));g.closePath()}};
 const todo=g=>g.fillRect(-ox-s,-oy-s,W+2*s,H+2*s);
 const seg=VOBS.seg||(VOBS.seg=vsSegs(X)),hayLuz=X.luz&&X.L<2;
 const mkZ=z=>{const c=centroLocal(z[0],z[1]),t=z[2]+z[3];return{x:c.x,y:c.y,b:z[2],t,p:vsPolyC(c.x,c.y,seg,(t/FT+2)*st)}};
 const Z=hayLuz?X.Z.filter(z=>z[2]+z[3]>0).map(mkZ):[];
 // con alcance de la vista: lo que ilumina una fuente se ve también más lejos (el polígono del PJ no se corta en el alcance)
 const ZF=X.R&&X.luz?(hayLuz?Z:X.Z.filter(z=>z[2]+z[3]>0).map(mkZ)):[];
 const rO=ZF.length?(X.RV?(X.RV/FT+2)*st:0):(RL?(RL/FT+2)*st:0);
 const O=X.obs.map(o=>{const c=centroLocal(o.a,o.b);return{x:c.x,y:c.y,vo:o.vo|0,p:vsPolyC(c.x,c.y,seg,rO)}});
 // recorta a lo que ve el observador o (y a su alcance máximo)
 const enO=(g,o)=>{vsPath(g,o.p);g.clip();if(RL){g.beginPath();forma(g,o.x,o.y,RL);g.clip()}};
 const luces=(g,campo,LL)=>(LL||Z).forEach(z=>{if(!z[campo])return;g.save();vsPath(g,z.p);g.clip();g.beginPath();forma(g,z.x,z.y,z[campo]);g.fill();g.restore()});
 const A=lienzo(),g=A.g;
 g.fillStyle='rgba(6,8,11,'+neg+')';todo(g);
 if(M&&M.size){const PM=vsCeldas(M);
  if(mf){g.globalCompositeOperation='destination-out';g.fillStyle='rgba(0,0,0,'+Math.max(0,1-grisA/neg).toFixed(3)+')';g.fill(PM)}
  else{g.fillStyle='rgba(24,32,42,'+neg+')';g.fill(PM);let d=false;g.beginPath();
   S.mu.forEach(m=>{if(m.t==='puerta'&&m.s&&!m.h&&jg)return;const o=otraCelda(m);if(!M.has(m.a+','+m.b)&&!M.has(o.a+','+o.b))return;
    const c=centroLocal(m.a,m.b),e=esquinas(c.x,c.y,s),p=e[m.l],q=e[(m.l+1)%e.length];g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);d=true});
   if(d){g.strokeStyle='#7d8794';g.lineWidth=Math.max(3,s*.1);g.lineCap='round';g.stroke()}}}
 // lo que se ve: dentro del polígono de algún PJ, de su alcance, y con luz o dentro de su visión en la oscuridad
 g.globalCompositeOperation='destination-out';g.fillStyle='#000';
 O.forEach(o=>{g.save();enO(g,o);if(!hayLuz||X.L>=1)todo(g);else{luces(g,'t');if(o.vo){g.beginPath();forma(g,o.x,o.y,o.vo);g.fill()}}g.restore()});
 if(ZF.length)O.forEach(o=>{g.save();vsPath(g,o.p);g.clip();luces(g,'t',ZF);g.restore()});   // más allá del alcance: lo iluminado
 // donde hay una ficha que se ve (cuenta por celdas, igual que el servidor), su lugar queda abierto: nunca una ficha visible en la sombra
 if(V&&V.size){const F=new Set();S.fichas.forEach(f=>huella(f).forEach(c=>{const kk=c.a+','+c.b;if(V.has(kk))F.add(kk)}));
  if(F.size)g.fill(vsCeldas(F))}
 g.globalCompositeOperation='source-over';
 const pegar=(T,a)=>{g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=a;g.drawImage(T.c,0,0);g.restore()};
 if(hayLuz&&X.L===0&&O.some(o=>o.vo)){   // 🔵 se ve solo con visión en la oscuridad (sin luz)
  const T=lienzo(),t=T.g;t.fillStyle='#0b1a2c';O.forEach(o=>{if(!o.vo)return;t.save();enO(t,o);t.beginPath();forma(t,o.x,o.y,o.vo);t.fill();t.restore()});
  t.globalCompositeOperation='destination-out';luces(t,'t');pegar(T,jg?.55:.4)}
 if(hayLuz){   // penumbra: luz tenue sin visión en la oscuridad que la aclare
  const T=lienzo(),t=T.g;t.fillStyle='#05070a';O.forEach(o=>{t.save();enO(t,o);if(X.L===1)todo(t);else luces(t,'t');t.restore()});
  t.globalCompositeOperation='destination-out';luces(t,'b');O.forEach(o=>{if(!o.vo)return;t.save();enO(t,o);t.beginPath();forma(t,o.x,o.y,o.vo);t.fill();t.restore()});
  pegar(T,jg?.34:.25)}
 if(X.kb&&X.K.size){g.fillStyle='rgba(6,8,11,'+neg+')';g.fill(vsCeldas(X.K))}   // 🌑 oscuridad mágica: nadie ve ahí
 const BW=W+4000,BH=H+4000,bx=-ox-2000,by=-oy-2000;
 return '<path fill-rule="evenodd" d="M'+bx+' '+by+'h'+BW+'v'+BH+'h'+(-BW)+'ZM'+(bx0-ox+1)+' '+(by0-oy+1)+'h'+(BWc-2)+'v'+(BHc-2)+'h'+(2-BWc)+'Z" fill="#06080b" fill-opacity="'+neg+'"/>'+
  '<image href="'+A.c.toDataURL()+'" x="'+(bx0-ox)+'" y="'+(by0-oy)+'" width="'+(cw/k).toFixed(1)+'" height="'+(ch/k).toFixed(1)+'" preserveAspectRatio="none"/>'}
// lo mismo, pero por casillas (con alturas o niebla, donde el polígono no sirve): UNA imagen en vez de un SVG con miles de celdas
function vsCeldasDib(X,V,M,mf,neg,grisA,jg){
 const W=S.W,H=S.H,ox=OX(),oy=OY(),s=S.size,RL=X.R&&X.RV?Math.min(X.R,X.RV):(X.R||X.RV||0);
 const st=Math.hypot(centroLocal(1,0).x-centroLocal(0,0).x,centroLocal(1,0).y-centroLocal(0,0).y)||s;
 let bx0=0,by0=0,bx1=W,by1=H;
 if(X.RV){bx0=by0=1e9;bx1=by1=-1e9;const add=(x,y,r)=>{bx0=Math.min(bx0,x-r);by0=Math.min(by0,y-r);bx1=Math.max(bx1,x+r);by1=Math.max(by1,y+r)},en=kk=>{const i=kk.indexOf(','),c=centroCelda(+kk.slice(0,i),+kk.slice(i+1));add(c.x,c.y,s)};
  const rr=(RL/FT+2)*st;X.obs.forEach(o=>{const c=centroCelda(o.a,o.b);add(c.x,c.y,rr)});if(M)M.forEach(en);V.forEach(en);
  bx0=Math.max(0,Math.floor(bx0));by0=Math.max(0,Math.floor(by0));bx1=Math.min(W,Math.ceil(bx1));by1=Math.min(H,Math.ceil(by1));if(bx1<=bx0+2||by1<=by0+2){bx0=by0=0;bx1=by1=3}}
 const BWc=bx1-bx0,BHc=by1-by0,k=Math.max(.06,Math.min(1,12/s,(X.RV?2400:1600)/Math.max(BWc,BHc))),cw=Math.max(1,Math.ceil(BWc*k)),ch=Math.max(1,Math.ceil(BHc*k));
 const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const g=cv.getContext('2d');g.setTransform(k,0,0,k,(ox-bx0)*k,(oy-by0)*k);
 g.fillStyle='rgba(6,8,11,'+neg+')';g.fillRect(-ox-s,-oy-s,W+2*s,H+2*s);
 // lo explorado que no se ve ahora: con la foto en gris, o un plano oscuro con las paredes que recuerdan
 if(M&&M.size){const MM=[];M.forEach(kk=>{if(!V.has(kk))MM.push(kk)});
  if(MM.length){const PM=vsCeldas(MM);
   if(mf){g.globalCompositeOperation='destination-out';g.fillStyle='rgba(0,0,0,'+Math.max(0,1-grisA/neg).toFixed(3)+')';g.fill(PM);g.globalCompositeOperation='source-over'}
   else{g.fillStyle='rgba(24,32,42,'+neg+')';g.fill(PM);let d=false;g.beginPath();
    S.mu.forEach(m=>{if(m.t==='puerta'&&m.s&&!m.h&&jg)return;const o=otraCelda(m);if(!M.has(m.a+','+m.b)&&!M.has(o.a+','+o.b))return;
     const c=centroLocal(m.a,m.b),e=esquinas(c.x,c.y,s),p=e[m.l],q=e[(m.l+1)%e.length];g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);d=true});
    if(d){g.strokeStyle='#7d8794';g.lineWidth=Math.max(3,s*.1);g.lineCap='round';g.stroke()}}}}
 // lo que se ve: hueco
 if(V.size){g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.fill(vsCeldas(V));g.globalCompositeOperation='source-over'}
 // niebla a la vista, penumbra y lo que se ve solo con visión en la oscuridad
 {const nb=[];S.nb.forEach(c=>{const kk=c.a+','+c.b;if(V.has(kk))nb.push(kk)});if(nb.length){g.fillStyle='rgba(207,216,220,.38)';g.fill(vsCeldas(nb))}}
 {const pe=[],ov=[];(VISC.nv||new Map()).forEach((n,kk)=>(n===2?pe:ov).push(kk));
  if(pe.length){g.fillStyle='rgba(5,7,10,'+(jg?.34:.25)+')';g.fill(vsCeldas(pe))}
  if(ov.length){g.fillStyle='rgba(11,26,44,'+(jg?.55:.4)+')';g.fill(vsCeldas(ov))}}
 const BW=W+4000,BH=H+4000,bx=-ox-2000,by=-oy-2000;
 return '<path fill-rule="evenodd" d="M'+bx+' '+by+'h'+BW+'v'+BH+'h'+(-BW)+'ZM'+(bx0-ox+1)+' '+(by0-oy+1)+'h'+(BWc-2)+'v'+(BHc-2)+'h'+(2-BWc)+'Z" fill="#06080b" fill-opacity="'+neg+'"/>'+
  '<image href="'+cv.toDataURL()+'" x="'+(bx0-ox)+'" y="'+(by0-oy)+'" width="'+(cw/k).toFixed(1)+'" height="'+(ch/k).toFixed(1)+'" preserveAspectRatio="none"/>'}
const fichaALaVista=f=>{const V=visibles();return huella(f).some(h=>V.has(h.a+','+h.b))};
// dibujo de paredes, ventanas y puertas (debajo de la sombra: lo que está a oscuras no se ve)
function dibujarMuros(){const g=$('muros');if(!g)return;if(!S.mu.length){g.innerHTML='';return}
 const s=S.size,w=Math.max(4,s*.14),dm=modo!=='jug';let mu='',ve='',pc='',pa='',ps='',ic='';
 const seg=(p,q)=>'M'+p[0].toFixed(1)+' '+p[1].toFixed(1)+'L'+q[0].toFixed(1)+' '+q[1].toFixed(1),
  ln=(d,c,ww,ex)=>d?'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+ww.toFixed(1)+'" stroke-linecap="round"'+(ex||'')+'/>':'';
 const RC=culR();
 S.mu.forEach(m=>{if(RC&&!culCel(RC,m.a,m.b))return;const c=centroLocal(m.a,m.b),e=esquinas(c.x,c.y,s),p=e[m.l],q=e[(m.l+1)%e.length],mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;
  if(m.t==='muro')mu+=seg(p,q);
  else if(m.t==='ventana')ve+=seg(p,q);
  else if(dm&&m.s&&!m.h)ps+=seg(p,q);
  else if(m.ab){const t=.24,P=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],Q=[q[0]+(p[0]-q[0])*t,q[1]+(p[1]-q[1])*t];pa+=seg(p,P)+seg(Q,q);ic+=ln(seg(P,Q),'#d7ccc8',Math.max(1.5,w*.25),' stroke-dasharray="3 4"')}
  else pc+=seg(p,q);
  if(dm&&m.t==='puerta'&&(m.k||m.s))ic+='<text x="'+mx.toFixed(1)+'" y="'+(my+s*.1).toFixed(1)+'" text-anchor="middle" font-size="'+(s*.28).toFixed(1)+'">'+(m.s?(m.h?'🔍':'🕵'):'')+(m.k?'🔒':'')+'</text>'});
 g.innerHTML=ln(mu,'#111',w+3)+ln(mu,'#c9bfb4',w)+ln(ve,'#111',w+2)+ln(ve,'#b3e5fc',w*.6,' stroke-dasharray="'+(w*.9).toFixed(1)+' '+(w*.7).toFixed(1)+'"')+
  ln(pc,'#2b1b14',w+4)+ln(pc,'#e0a04f',w*.9)+ln(pa,'#e0a04f',w*.9)+ln(ps,'#4a148c',w+2)+ln(ps,'#ce93d8',w*.7,' stroke-dasharray="'+(w*1.2).toFixed(1)+' '+(w*.8).toFixed(1)+'"')+ic}
// vértice de la cuadrícula más cercano a (x,y) y borde más cercano
function vertCerca(x,y){const c=celdaEn(x,y),cc=centroCelda(c.a,c.b);let best=null,bd=1e18;
 esquinas(cc.x,cc.y,S.size).forEach(p=>{const d=(p[0]-x)*(p[0]-x)+(p[1]-y)*(p[1]-y);if(d<bd){bd=d;best=p}});return best}
const vK=p=>Math.round(p[0]*2)+','+Math.round(p[1]*2);
function bordeCerca(x,y,c,tol){c=c||celdaEn(x,y);const cc=centroCelda(c.a,c.b),e=esquinas(cc.x,cc.y,S.size),n=e.length;let bl=-1,bd=1e18;
 for(let i=0;i<n;i++){const p=e[i],q=e[(i+1)%n],d=Math.hypot((p[0]+q[0])/2-x,(p[1]+q[1])/2-y);if(d<bd){bd=d;bl=i}}
 if(tol!=null&&bd>tol)return null;return ladoCanon(c.a,c.b,bl)}
// borde entre dos vértices vecinos (o null si no lo son)
function bordeEntre(p,q){const s=S.size,L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(Math.abs(L-s)>s*.1)return null;
 const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,nx=-(q[1]-p[1])/L,ny=(q[0]-p[0])/L;
 return bordeCerca(mx,my,celdaEn(mx+nx*s*.3,my+ny*s*.3),s*.12)}
function muItem(b,t){const it={a:b.a,b:b.b,l:b.l,t,ab:false,k:false,s:false,h:false,cd:null};
 if(t==='puerta'){it.k=PU_T==='llave';it.s=PU_T==='secreta';it.cd=it.s?PU_CD:null}return it}
function muPoner(b,t,g){const k=b.a+','+b.b+','+b.l,o=MUM.get(k);
 if(o&&o.t===t&&(t!=='puerta'||(o.k===(PU_T==='llave')&&o.s===(PU_T==='secreta')&&(!o.s||o.cd===PU_CD))))return;
 if(!o&&S.mu.length>=6000){aviso('Máximo 6000 paredes, puertas y ventanas.');return}
 const it=muItem(b,t);if(o)Object.assign(o,it);else{S.mu.push(it);MUM.set(k,it)}MUV++;g.cells.set(k,it)}
// trazo de pared o ventana: el dedo va de vértice en vértice y cada par de vértices vecinos es un borde
function muTrazar(w,g,t){const s=S.size,n=g.lw?Math.max(1,Math.ceil(Math.hypot(w.x-g.lw.x,w.y-g.lw.y)/(s*.15))):1;
 for(let i=1;i<=n;i++){const x=g.lw?g.lw.x+(w.x-g.lw.x)*i/n:w.x,y=g.lw?g.lw.y+(w.y-g.lw.y)*i/n:w.y,v=vertCerca(x,y),k=vK(v);
  if(g.vk&&k!==g.vk){const b=bordeEntre(g.vp,v);if(b)muPoner(b,t,g)}g.vk=k;g.vp=v}
 g.lw=w}
function muPintar(w,g){const m=g.mode;
 if(m==='mu_muro'||m==='mu_ventana')muTrazar(w,g,m==='mu_muro'?'muro':'ventana');
 else if(m==='mu_puerta'){const b=bordeCerca(w.x,w.y,null,S.size*.5);if(b)muPoner(b,'puerta',g)}
 else{const s=S.size,n=g.lw?Math.max(1,Math.ceil(Math.hypot(w.x-g.lw.x,w.y-g.lw.y)/(s*.15))):1;
  for(let i=1;i<=n;i++){const x=g.lw?g.lw.x+(w.x-g.lw.x)*i/n:w.x,y=g.lw?g.lw.y+(w.y-g.lw.y)*i/n:w.y,b=bordeCerca(x,y,null,s*.35);if(!b)continue;
   const k=b.a+','+b.b+','+b.l;if(!MUM.has(k))continue;MUM.delete(k);S.mu=S.mu.filter(z=>!(z.a===b.a&&z.b===b.b&&z.l===b.l));MUV++;g.cells.set(k,{a:b.a,b:b.b,l:b.l})}
  g.lw=w}
 dibujarMuros();
 const c=g.cells.size;estado(c?(m==='mu_x'?c+' borde'+(c==1?'':'s')+' borrado'+(c==1?'':'s')+'.':c+' × '+(m==='mu_muro'?'🧱 pared':m==='mu_ventana'?'🪟 ventana':'🚪 puerta')+'.'):'Seguí las líneas de la cuadrícula, de esquina a esquina.')}
function muFlush(g,arr){if(modo==='local'){guardarLocal();return}if(modo!=='dm')return;
 for(let i=0;i<arr.length;i+=500){const p=arr.slice(i,i+500);
  op(g.mode==='mu_x'?sb.rpc('tablero_muros_borrar',{p_items:p.map(x=>({a:x.a,b:x.b,l:x.l}))}):sb.rpc('tablero_muros_poner',{p_items:p.map(x=>({a:x.a,b:x.b,l:x.l,t:x.t,k:x.k,s:x.s,cd:x.cd}))}))}}
// tocar una puerta (sin herramienta): abrir o cerrar
function puertaEn(w){const b=bordeCerca(w.x,w.y,null,S.size*.28);if(!b)return null;const m=MUM.get(b.a+','+b.b+','+b.l);return m&&m.t==='puerta'?m:null}
function tocarPuerta(m){const ab=!m.ab;
 if(modo==='local'||modo==='dm'){m.ab=ab;if(m.s&&ab)m.h=true;MUV++;dibujarMuros();dibujarNiebla();pintarFichas();dibujarAlcance();
  if(modo==='local')guardarLocal();else op(sb.rpc('tablero_puerta',{p_a:m.a,p_b:m.b,p_l:m.l,p_abrir:ab}));
  estado(ab?'🚪 Puerta abierta.':'🚪 Puerta cerrada.');return}
 if(!MU_OK)return;estado(ab?'🚪 Abriendo la puerta…':'🚪 Cerrando la puerta…');
 pend++;sb.rpc('tablero_puerta',{p_a:m.a,p_b:m.b,p_l:m.l,p_abrir:ab}).then(r=>{pend--;
  if(r.error){aviso(r.error.message);estado('');return}
  aviso('',true);m.ab=ab;MUV++;dibujarMuros();dibujarNiebla();rtPing('tablero');estado(ab?'🚪 Abriste la puerta.':'🚪 Cerraste la puerta.');cargarMuros();ver(true)},
  e=>{pend--;aviso(String(e.message||e))})}
// ¿puede tocar esta puerta? El DM siempre; el jugador con un PJ suyo pegado a ella (el ayudante, cualquiera); si no, avisa
function puertaPuede(m){if(modo!=='jug')return true;
 if(!MU_OK||!S.activo)return false;
 if(m.k&&!m.ab){estado('🔒 Esa puerta está cerrada con llave.');return false}
 if(S.deleg)return true;
 const o=otraCelda(m),pega=S.fichas.some(f=>f.tipo==='pj'&&f.jugador&&f.jugador===S.yo&&huella(f).some(h=>(h.a===m.a&&h.b===m.b)||(h.a===o.a&&h.b===o.b)));
 if(!pega){estado('🚪 Para abrirla o cerrarla, tu personaje tiene que estar pegado a la puerta.');return false}
 if(S.cmb&&!(S.cmb.tipo==='pj'&&S.cmb.jugador===S.yo)){estado('⚔ Todavía no es tu turno.');return false}
 return true}
async function cargarMuros(){CARGAS++;let r;try{r=await sb.rpc(TV?'tablero_muros_tv':'tablero_muros')}finally{CARGAS--}if(r.error||!Array.isArray(r.data)){MUK=null;ULT='';return}MULISTO=true;
 const ant=MUM,nv=r.data.map(normMu);setMu(nv);
 if(!MUPRI){const nuevas=nv.filter(m=>{const o=ant.get(m.a+','+m.b+','+m.l);return o&&(modo==='jug'?(o.t==='muro'&&m.t==='puerta'):(m.s&&m.h&&!o.h))});
  if(nuevas.length){estado('🔍 ¡'+(modo==='jug'?'Encontraron':'Los jugadores encontraron')+' '+(nuevas.length>1?nuevas.length+' puertas secretas':'una puerta secreta')+'!');if(modo==='jug'&&navigator.vibrate)navigator.vibrate([120,60,120])}}
 MUPRI=false;dibujarMuros();dibujarNiebla();pintarFichas();dibujarAlcance()}
// el paso de una ficha entre celdas: no cruza paredes, ventanas ni puertas cerradas (toda su huella)
function bordesMov(){const s=new Set();S.mu.forEach(m=>{if(!(m.t==='puerta'&&m.ab))s.add(m.a+','+m.b+','+m.l)});if(pasOn())bordesCob(true,s);return s}
// bordes pintados de cobertura: total (como una pared) o media y 3/4 (cruzarlos cuesta el doble)
function bordesCob(total,s){s=s||new Set();S.agr.forEach(g=>{if(!esCob(g.t)||g.vis===false||(g.t==='cob_total')!==total)return;for(let l=0,n=nLados();l<n;l++)if((g.l>>l)&1)s.add(ladoK(g.a,g.b,l))});return s}
// ¿tiene su combatiente? (cuenta aunque ya haya usado la Reacción; sin datos, sí)
// 👻 a quién se puede atravesar (lo dice la base, setup_atravesar): 1 incorpórea, 2 enjambre (además se comparte la casilla)
const pasaDe=x=>(S.inc&&S.inc[x.id])|0;
const enPelea=x=>{const L=INI.d&&INI.d.l;return !Array.isArray(L)||L.some(o=>(o.f&&o.f===x.id)||(x.tipo==='pj'&&!!x.jugador&&o.j===x.jugador))};
// quién ocupa cada casilla en combate, para la ficha f (misma regla que mov_pasa de la base): b = le cierra el paso, d = cuesta el doble. AR = lo que arrastra
function genteDe(f,AR){const m=new Map();if(!pasOn()||!S.cmb)return m;const q=f.al|0,qh=OJO[f.talla]||5,INC=['incapacitado','aturdido','inconsciente','paralizado','petrificado'],pf=pasaDe(f);
 S.fichas.forEach(x=>{if(x.id===f.id||znF(x)||znF(f)||ivJunto(f,x)||(AR||[]).includes(x)||(f.talla<=1&&x.talla<=1)||esMuerta(x)||fichaTapada(x)||(x.vis===false&&!enPelea(x)))return;
  const al=x.al|0;if(!(al<q+qh&&q<al+(OJO[x.talla]||5)))return;
  const pg=pasaDe(x),nf=pf||pg,en=nf?!!pf||!znBando(f,x):!znBando(f,x)&&x.talla>1,b=!nf&&en&&Math.abs(x.talla-f.talla)<2&&!esCaido(x)&&!(estF(x)||[]).some(e=>e&&INC.includes(e.k));
  huella(x).forEach(c=>{const k=c.a+','+c.b,o=m.get(k);m.set(k,{x:o&&o.x?o.x:pf>1||pg>1?null:x,b:b||!!(o&&o.b),d:en||!!(o&&o.d)})})});return m}
function pasoMov(M,a,b,da,db){const w=l=>M.has(ladoK(a,b,l));
 if(S.forma==='hex'){const l=HED.findIndex(d=>d[0]===da&&d[1]===db);return l<0||!w(l)}
 if(!da||!db)return !w(db===-1?0:da===1?1:db===1?2:3);
 const hx=da===1?1:3,vy=db===1?2:0;return(!w(hx)&&!M.has(ladoK(a+da,b,vy)))||(!w(vy)&&!M.has(ladoK(a,b+db,hx)))}
/* ---------- memoria de lo explorado (sombras tanda 2) ---------- */
// lo que se dibuja en gris: lo explorado (del jugador, del grupo o del elegido en la vista previa) más lo revelado por el DM
function memSet(){const J=[];
 if(S.tvg){const o=new Set(MEMR);if(S.mem!==false&&S.tvg.g.length){const p=S.tvg.g[0];[TVIS.get(p),MEMP.get(p)].forEach(s=>s&&s.forEach(k=>{if(tvTodos(k))o.add(k)}))}return o.size?o:null}   // 📺 lo que ya exploraron todos
 if(S.mem!==false){
  if(modo==='dm'){if(PREV_J&&!S.mg){const s=MEMP.get(PREV_J);if(s)J.push(s)}else MEMP.forEach(s=>J.push(s))}
  else J.push(MEMJ)}
 if(MEMR.size)J.push(MEMR);
 if(!J.length)return null;if(J.length===1)return J[0];
 const U=new Set();J.forEach(s=>s.forEach(k=>U.add(k)));return U}
const celdasArr=s=>[...s].map(k=>k.split(',').map(Number));
// el jugador anota lo que ve y lo manda (de a tandas); en modo local queda en el dispositivo
function memAnotar(V){if(S.mem===false)return;
 if(modo==='local'){let n=0;V.forEach(k=>{if(!MEMJ.has(k)){MEMJ.add(k);n++}});if(n)guardarLocal();return}
 if(modo!=='jug'||TV||!MEM_OK||!S.activo)return;
 if(CARGAS>0||(MU_OK&&!MULISTO)){if(!tmMem)tmMem=setTimeout(()=>{tmMem=null;dibujarNiebla()},700);return}   // recién con paredes, objetos y niebla al día
 V.forEach(k=>{if(!MEMJ.has(k)){MEMJ.add(k);MEMQ.add(k)}});
 if(MEMQ.size&&!tmMem)tmMem=setTimeout(memEnviar,900)}
var MEMF=new Set();   // lo que ya se mandó y la base todavía no confirmó
function memEnviar(){tmMem=null;if(!MEMQ.size)return;const Q=MEMQ,arr=celdasArr(Q);MEMQ=new Set();Q.forEach(k=>MEMF.add(k));
 const p=[];for(let i=0;i<arr.length;i+=3000)p.push(sb.rpc('tablero_explorar',{p_cells:arr.slice(i,i+3000)}).then(()=>{},()=>{}));   // sin aviso: las demás pantallas lo traen en su próximo refresco (con aviso, cada zona descubierta hacía pedir el tablero a todos otra vez)
 Promise.all(p).then(()=>setTimeout(()=>Q.forEach(k=>MEMF.delete(k)),3000))}
// el DM, al mover un PJ, anota lo que ese PJ ve desde su nuevo lugar (así queda explorado aunque el jugador no tenga el tablero abierto)
function memDesdeDM(f){if(modo!=='dm'||!MEM_OK||!S.som||S.mem===false||f.tipo!=='pj'||!f.jugador||f.vis===false)return;
 const X=losCtx([{a:f.a,b:f.b,vo:voDe(f)}]),s=MEMP.get(f.jugador)||new Set(),nu=[];MEMP.set(f.jugador,s);
 (vistaCalc()?celdasCerca([{a:f.a,b:f.b}],vistaCalc()/FT):celdasMundo()).forEach(c=>{const k=c.a+','+c.b;if(!s.has(k)&&veCelda(X,c.a,c.b)){s.add(k);nu.push([c.a,c.b])}});
 for(let i=0;i<nu.length;i+=3000)op(sb.rpc('tablero_explorar',{p_cells:nu.slice(i,i+3000),p_pj:f.jugador}))}
var MEMV=0;   // sube solo si lo explorado que llega es distinto de lo que ya se ve
const mismoSet=(a,b)=>{if(a.size!==b.size)return false;for(const k of a)if(!b.has(k))return false;return true};
var MEMN=null,MEMD=true,MEMQK='',MEMCO=Promise.resolve();   // hasta dónde bajé lo explorado {n,b} · ¿la base sabe mandar solo lo nuevo? (setup_vision_rapida.sql) · de a una por vez
function cargarMem(){if(!MEMN)return MEMCO=MEMCO.then(memBajar,memBajar);cadaTanto('mem',4000,()=>{MEMCO=MEMCO.then(memBajar,memBajar)})}
// lo que no apura (historial, zonas exploradas): la primera vez al toque y después, como mucho, una cada tantos ms. La última siempre se hace
var CTT={};function cadaTanto(k,ms,f){const c=CTT[k]||(CTT[k]={u:-1e9,t:0});if(c.t)return;const q=c.u+ms-performance.now(),ya=()=>{c.t=0;c.u=performance.now();f()};if(q<=0)ya();else c.t=setTimeout(ya,q)}
async function memBajar(){const N=MEMN,tv=TV?'_tv':'';let r=MEMD?await sb.rpc('tablero_memoria_desde'+tv,{p_n:N?N.n:null,p_b:N?N.b:null}):null;
 if(r&&r.error&&r.error.code==='PGRST202'){MEMD=false;r=null}
 if(!r)r=await sb.rpc('tablero_memoria'+tv);
 if(r.error||!r.data){MEMK=null;MEMN=null;ULT='';return}const d=r.data,k=c=>c[0]+','+c[1];
 if(N===MEMN)MEMN=d.n!==undefined?{n:d.n,b:d.b}:null;   // si mientras tanto se pidió empezar de cero, la próxima baja todo
 if(MEMD&&!d.todo){   // solo lo nuevo: se suma a lo que ya tengo
  const vi=memSet()||new Set();let nu=false;const L=[],suma=(s,cs)=>(cs||[]).forEach(c=>{const x=k(c);if(!s.has(x))L.push([s,x])});
  suma(MEMR,d.rev);if(d.d)Object.entries(d.pj||{}).forEach(([p,cs])=>{if(!MEMP.has(p))MEMP.set(p,new Set());suma(MEMP.get(p),cs)});else suma(MEMJ,d.c);
  L.forEach(([s,x])=>{if(!vi.has(x))nu=true;s.add(x)});
  if(nu){MEMV++;dibujarNiebla()}if(L.length)pintarSom();return}
 const ant=memSet()||new Set();
 if(S.tvg&&N)TVIS=new Map();   // 🕳 el DM olvidó lo explorado
 MEMR=new Set((d.rev||[]).map(k));
 if(d.d){MEMP=new Map(Object.entries(d.pj||{}).map(([p,cs])=>[p,new Set(cs.map(k))]))}
 else{const s=new Set((d.c||[]).map(k));MEMQ.forEach(x=>s.add(x));MEMF.forEach(x=>s.add(x));MEMJ=s}
 if(!mismoSet(ant,memSet()||new Set()))MEMV++;dibujarNiebla();pintarSom()}
// pincel del DM (revelar u olvidar celdas)
function memPintar(c,g){const k=c.a+','+c.b;
 if(g.mode==='mem_rev'){if(MEMR.has(k))return;MEMR.add(k)}
 else{let hay=MEMR.delete(k);if(MEMJ.delete(k))hay=true;MEMP.forEach(s=>{if(s.delete(k))hay=true});if(!hay)return}
 g.cells.set(k,[c.a,c.b]);redib('n');
 estado(g.cells.size+' celda'+(g.cells.size==1?'':'s')+(g.mode==='mem_rev'?' revelada'+(g.cells.size==1?'':'s')+' (los jugadores la ven en gris).':' olvidada'+(g.cells.size==1?'':'s')+'.'))}
function memFlush(g,arr){if(modo==='local'){guardarLocal();return}
 for(let i=0;i<arr.length;i+=3000)op(sb.rpc('tablero_revelar',{p_cells:arr.slice(i,i+3000),p_on:g.mode==='mem_rev'}))}
const memCuenta=()=>{let n=0;MEMP.forEach(s=>n+=s.size);return modo==='dm'?n:MEMJ.size};
// panel de sombras (solo DM y modo local)
function pintarSom(){const c=$('somOn');if(!c)return;c.checked=!!S.som;
 $('somInfo').innerHTML=modo==='dm'&&!MU_OK?'<i>Para usar sombras, paredes y puertas corré setup_tablero15.sql en Supabase.</i>':
  S.som?'🌑 <b>Sombras activadas</b>: cada jugador ve solo lo que sus PJ tienen a la vista. Vos ves todo (tildá “Ver como un jugador” para ver lo que ve cada uno).':
  'Sin sombras los jugadores ven todo el mapa (salvo la niebla). Las paredes igual frenan el movimiento.';
 $('puOpts').style.display=AG_TOOL==='mu_puerta'?'':'none';$('puCdL').style.display=PU_T==='secreta'?'':'none';
 $('muCnt').textContent=S.mu.length?'('+S.mu.length+')':'';
 $('memOn').checked=S.mem!==false;$('memGr').checked=S.mg!==false;$('memGrL').style.display=modo==='dm'?'':'none';
 $('memInfo').innerHTML=modo==='dm'&&!MEM_OK?'<i>Para la memoria de lo explorado corré setup_tablero16.sql en Supabase.</i>':
  (S.mem!==false?(S.memf!==false?'🧠 Lo que ya vieron queda en <b>gris</b>: se ve el lugar, no lo que se mueve ahí.':'🧠 Lo que ya vieron queda como un <b>plano oscuro con las paredes</b>, sin la foto.'):'🧠 Memoria apagada: lo que no tienen a la vista queda en negro.')+
  ' <small>('+memCuenta()+' celdas exploradas · '+MEMR.size+' reveladas)</small>'+(S.som?'':'<br><i>Funciona con las 🌑 Sombras activadas.</i>');
 $('memF').checked=S.memf!==false;$('somOp').value=String(Math.round(sopN()*100));$('somOp').disabled=modo==='dm'&&!SOP_OK;$('memFL').style.display=S.mem!==false?'':'none';
 $('vistaMapa').value=S.vista?String(S.vista):'';$('visGr').checked=!!S.vg;
 if(![...$('vistaMapa').options].some(o=>o.value===$('vistaMapa').value)){const o=document.createElement('option');o.value=String(S.vista);o.textContent=S.vista+' pies';$('vistaMapa').appendChild(o);$('vistaMapa').value=o.value}
 $('ambBox').innerHTML='<small style="flex-basis:100%">Ambiente rápido:</small>'+AMBS.map((x,i)=>'<button data-amb="'+i+'" class="'+(S.luz===x[2]&&(S.vista||null)===x[3]?'on':'')+'" title="Luz: '+x[2]+(x[3]?' · se ve hasta '+x[3]+' pies':'')+'">'+x[0]+' '+x[1]+'</button>').join('');
 $('luzMapa').value=S.luz||'dia';$('luzOpts').style.display=AG_TOOL==='luz'?'':'none';
 $('luzInfo').innerHTML=modo==='dm'&&!LUZ_OK?'<i>Para la luz y la oscuridad corré setup_tablero17.sql en Supabase.</i>':
  (S.luz==='dia'?'☀ De día: todo iluminado (la oscuridad mágica igual tapa).':S.luz==='tenue'?'🌆 Penumbra: se ve, pero en luz tenue.':'🌑 Oscuro: solo se ve donde hay luz o con visión en la oscuridad.')+(S.som?'':'<br><i>Funciona con las 🌑 Sombras activadas.</i>');
 if(AG_TOOL==='luz'){if(!$('luzPre').innerHTML)$('luzPre').innerHTML=LUZPRE.map((x,i)=>'<button class="objic" data-i="'+i+'" title="'+x[1]+' ('+x[2]+'/'+x[3]+' pies)">'+x[0]+'</button>').join('');
  $('luzPre').querySelectorAll('[data-i]').forEach(b=>b.classList.toggle('on',+b.dataset.i===LUZ_I));$('luzB').value=LUZ_B;$('luzT').value=LUZ_T;
  $('luzNom').placeholder='Nombre (si lo dejás vacío: '+(LUZPRE[LUZ_I]||LUZPRE[0])[1]+')'}}
// luz de una ficha: la ponen el DM, el ayudante o el dueño del PJ (antorcha, farol…); la visión en la oscuridad la corrige el DM
function puedeLuz(f){return !!f&&(modo==='local'||modo==='dm'||(modo==='jug'&&!TV&&(S.deleg||(f.tipo==='pj'&&!!f.jugador&&f.jugador===S.yo))))}
function pintarLuzF(){const b=$('luzBox');if(!b)return;const f=ficha(sel);
 const lok=modo==='local'||LUZ_OK,aok=modo==='local'||ALT_OK;
 if(!(puedeLuz(f)&&(lok||aok))){b.hidden=true;LUZFSIG='';return}
 b.hidden=false;const sig=[f.id,f.nombre,f.lb,f.lt,f.vx,f.vo,f.al,modo,f.tipo,lok,aok].join('|');if(sig===LUZFSIG)return;LUZFSIG=sig;
 $('luzFNom').textContent=f.nombre;$('luzFR').style.display=lok?'':'none';$('altR').style.display=aok?'':'none';$('altF').value=f.al||'';const i=LUZPRE.findIndex(x=>x[2]===f.lb&&x[3]===f.lt);
 $('luzF').innerHTML='<option value="-1">Sin luz</option>'+LUZPRE.map((x,j)=>'<option value="'+j+'">'+x[0]+' '+esc(x[1])+' ('+x[2]+' + '+x[3]+' pies)</option>').join('')+'<option value="-2">Otra (elegí los pies)</option>';
 $('luzF').value=String(f.lb+f.lt===0?-1:i>=0?i:-2);$('luzFb').value=f.lb;$('luzFt').value=f.lt;
 const pj=f.tipo==='pj',dm=modo==='dm'||modo==='local';$('voR').style.display=dm&&pj?'':'none';
 $('voF').value=f.vx==null?'':f.vx;$('voInfo').textContent=f.vx==null?(modo==='dm'?'Vacío = automático: '+(f.vo|0)+' pies (de la ficha del personaje).':'Vacío = no ve en la oscuridad.'):'';
 $('voJ').textContent=!dm&&pj?('🌙 Visión en la oscuridad: '+(voDe(f)?valTxt(voDe(f)):'no tiene')):''}
function guardarLuzF(f){
 if(modo==='local')guardarLocal();else if(modo==='dm')persistirF([f]);else op(sb.rpc('tablero_ficha_luz',{p_id:f.id,p_b:f.lb,p_t:f.lt})).then(()=>ver(true));
 VISC.k=null;LUZC.k=null;dibujarNiebla();pintarFichas()}
/* ---------- combate: velocidad, alcance de movimiento y turnos ---------- */
let MOV={},MOVKEY='',ALC_ON=true,CMB_OK=false;   // MOV = pies gastados este turno por ficha (solo modo local o sin setup_movimiento)
// T7 (setup_movimiento): el servidor lleva el movimiento de la ficha del turno. MVI = {f ficha, c combatiente, g gastado, x extra por correr, r con qué corrió, v velocidad con estados}
var MV_OK=false,XP_OK=false,MVI=null,CORRIENDO=false,VU_OK=false,RAS_OK=false,ARR_ON=true;
const mvDe=f=>MV_OK&&modo!=='local'?(MVI&&MVI.f===f.id?MVI:null):null;
// "9 m", "30 pies", "40 ft", "30" -> pies. Sin unidad, los números chicos (hasta 18) se toman como metros.
function leerVel(t){if(t==null)return null;const m=String(t).replace(',','.').match(/(\d+(?:\.\d+)?)\s*(metros?\b|mts?\b|m\b|ft\b|feet\b|foot\b|pies?\b)?/i);if(!m)return null;
 const n=parseFloat(m[1]),u=(m[2]||'').toLowerCase(),metros=u?u.charAt(0)==='m':n<=18;return clamp(Math.round(metros?n/.3:n),0,600)}
/* 🏊 otras formas de moverse que trae el texto de la velocidad: "10 pies, nadar 40 pies, trepar 20 pies" → [{k c|n|t|e|x, i ícono, t nombre, v pies}]. Volar no va acá: tiene su botón 🪽 */
const VMOD=[['n',/nad|nataci|swim/,'🏊','Nadar'],['t',/trep|escal|climb/,'🧗','Trepar'],['e',/excav|cavar|burrow/,'⛏','Excavar']];
function velModos(txt){const s=String(txt==null?'':txt),L=[],M=[...s.matchAll(/\d+(?:[.,]\d+)?\s*(?:metros?\b|mts?\b|m\b|ft\b|feet\b|foot\b|pies?\b)?/gi)];let fin=0;
 M.forEach((m,i)=>{const an=s.slice(fin,m.index).toLowerCase(),f0=m.index+m[0].length,de=s.slice(f0,M[i+1]?M[i+1].index:s.length).split(/[,;.]/)[0].toLowerCase();fin=f0;if(/vol|vuel|fly/.test(an)||/^\s*\+\s*$/.test(an))return;
  const v=leerVel(m[0]),q=VMOD.find(z=>z[1].test(an));if(!v||L.some(x=>q&&x.k===q[0]))return;
  if(q)L.push({k:q[0],i:q[2],t:q[3],v});else if(!i)L.push({k:'c',i:'🚶',t:'Caminar',v});
  else{const n=de.replace(/[()]/g,' ').replace(/\bsolo\b/g,'').replace(/\s+/g,' ').trim();if(n&&L.length)L.push({k:'x',i:'🐾',t:n.charAt(0).toUpperCase()+n.slice(1,34),v})}});
 return L}
// con qué velocidad entra al mapa: lo que casi no camina y nada (un tiburón) entra nadando
const velCr=txt=>{const v=leerVel(txt),n=velModos(txt).find(x=>x.k==='n');return n&&v!=null&&v<=5&&n.v>v&&!/vol|vuel|fly/i.test(txt)?n.v:v};
const usado=f=>{if(MV_OK&&modo!=='local'){const m=mvDe(f);return m?m.g|0:0}return(S.cmb&&S.cmb.tipo==='pj'&&f.jugador&&f.jugador===S.cmb.jugador)?(MOV[f.id]||0):0};
// lo que le queda caminando (velocidad + lo de correr − lo gastado) y si todavía puede correr (sumaría su velocidad otra vez)
function movResto(f,V){const m=mvDe(f),x=m?m.x|0:0,r=m?m.r||'':'';return{w:Math.max(0,V+x-usado(f)),corre:!MV_OK||modo==='local'||!m?true:r.length<2,x,r}}
// el camino que encontró alcance() hasta una celda: [[a,b],…] sin la de partida
function caminoA(A,k){const out=[];let c=k,n=0;while(A.prev.has(c)&&n++<200){const p=c.split(',');out.unshift([+p[0],+p[1]]);c=A.prev.get(c)}return out}
const DIRS_HEX=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]],DIRS_SQ=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
// terreno marcado con agregados: difícil (cuesta el doble) y niveles (altura +, profundidad −; subir cuesta 1 pie extra por pie)
function terrenoMapas(q){const dif=new Set(),niv=new Map(),bl=new Set(),blH=new Map();   // bl = celdas con objetos que bloquean el paso; blH = el alto más alto (1e9 = hasta el techo), para quien vuela
 S.agr.forEach(x=>{if(!esObj(x)||!x.k||x.vis===false)return;const h=x.h==null?1e9:x.h;huellaObj(x).forEach(c=>{const k=c.a+','+c.b;bl.add(k);blH.set(k,Math.max(blH.get(k)||0,h))})});
 S.agr.forEach(g=>{if(g.vis===false)return;const k=g.a+','+g.b;if(g.t==='dificil')dif.add(k);else if(esObj(g)&&g.d&&!g.k&&pasOn())huellaObj(g).forEach(c=>dif.add(c.a+','+c.b));else if(g.t==='altura')niv.set(k,g.v);else if(g.t==='profundidad'&&!niv.has(k))niv.set(k,-g.v)});EF.forEach(g=>{const z=znDe(g),o=z&&z.d==='e'?ficha(z.f):null;if(z&&z.d&&!(o&&q&&znBando(o,q)))celdasEf(efGeom(g)).forEach(c=>dif.add(c.a+','+c.b))});return{dif,niv,bl,blH}}
// costo mínimo para llegar a cada celda, hasta el doble de la velocidad (carrera)
// mult = 2 si arrastra a alguien; en el aire (f.al>0) no cuentan el terreno difícil ni las subidas y pasa sobre objetos más bajos que su altura
// AR = las que arrastra (no le estorban). Quien dirige pasa por donde quiera: solo le cuesta
// mal(a,b,na,nb) = pasos que se quieren evitar (camino automático con avisos de peligro)
// hasta = "a,b": corta apenas sabe lo que cuesta llegar a ESA casilla (mismo costo y mismo camino, sin recorrer medio mapa)
// ¿se puede estar en esa casilla? el mapa y 3 casillas alrededor. Una ficha que arranca más afuera no tiene ese límite
function cercaMapa(f){const m=4*S.size,dentro=(a,b)=>{const c=centroCelda(a,b);return c.x>=-m&&c.x<=S.W+m&&c.y>=-m&&c.y<=S.H+m};return dentro(f.a,f.b)?dentro:()=>true}
// ¿hay algún paso hasta esa casilla, cueste lo que cueste? (se pregunta recién cuando la búsqueda se alarga) Avanza desde las dos puntas a la vez: si una quedó encerrada se sabe enseguida (antes, tocar una habitación cerrada recorría todo y trababa la pantalla)
function hayPaso(f,hasta,P,dirs,den){const k0=f.a+','+f.b;if(k0===hasta)return true;const c=hasta.split(',').map(Number);if(!den(c[0],c[1]))return false;
 const A=new Set([k0]),Z=new Set([hasta]);let fa=[[f.a,f.b]],fz=[c];
 while(fa.length&&fz.length){const ida=fa.length<=fz.length,sig=[],yo=ida?A:Z,ot=ida?Z:A;
  for(const[a,b]of ida?fa:fz)for(const[da,db]of dirs){const na=a+da,nb=b+db,k=na+','+nb;if(yo.has(k)||!den(na,nb)||(ida?P.paso(a,b,da,db):P.paso(na,nb,-da,-db))<0)continue;if(ot.has(k))return true;yo.add(k);sig.push([na,nb])}
  if(ida)fa=sig;else fz=sig}
 return false}
function alcance(f,tope,vel,mult,AR,mal,hasta){const V=vel!=null?vel:velDe(f),lim=tope!=null?tope:Math.min(600,2*V),dirs=S.forma==='hex'?DIRS_HEX:DIRS_SQ,cost=new Map(),prev=new Map(),B=Array.from({length:lim+1},()=>[]),P=pasador(f,mult,AR),den=cercaMapa(f);
 cost.set(f.a+','+f.b,0);
 let sirve=null;if(hasta){   // una sola casilla: va derecho hacia ella (lo gastado + lo que falta como mínimo) y descarta lo que ya no llega. Eso dice cuánto cuesta; el camino se arma después con la regla de siempre, solo con casillas que pueden ser parte (entre dos que cuestan igual tiene que salir el mismo: el derecho)
  const h=hasta.split(',').map(Number),D={a:h[0],b:h[1]},mi=5*(mult||1),falta=(a,b)=>distancia({a,b},D)*mi;let n=0,f0=falta(f.a,f.b);if(f0>lim||!den(D.a,D.b))return{cost,V,lim,prev};B[f0].push([f.a,f.b,0]);
  for(let c=f0;c<=lim;c++){const L=B[c];while(L.length){const[a,b,g]=L.pop(),k=a+','+b;if(cost.get(k)!==g)continue;if(k===hasta){sirve=(x,y,z)=>z+falta(x,y)<=g;break}if(++n===600&&!hayPaso(f,hasta,P,dirs,den))return{cost:new Map([[f.a+','+f.b,0]]),V,lim,prev};
   for(const[da,db]of dirs){const na=a+da,nb=b+db;if(!den(na,nb))continue;const p=P.paso(a,b,da,db);if(p<0||mal&&mal(a,b,na,nb))continue;const kk=na+','+nb,nc=g+p,t=nc+falta(na,nb);if(t<=lim&&(!cost.has(kk)||nc<cost.get(kk))){cost.set(kk,nc);prev.set(kk,k);B[t].push([na,nb,nc])}}}if(sirve)break}
  if(!sirve){cost.delete(hasta);return{cost,V,lim,prev}}
  cost.clear();prev.clear();B.forEach(x=>x.length=0);cost.set(f.a+','+f.b,0)}
 B[0].push([f.a,f.b]);
 for(let c=0;c<=lim;c++){if(hasta&&cost.get(hasta)<=c)break;const L=B[c];for(let i=0;i<L.length;i++){const[a,b]=L[i],k=a+','+b;if(cost.get(k)!==c)continue;
  for(const[da,db]of dirs){const na=a+da,nb=b+db;if(Math.abs(na)>500||Math.abs(nb)>500||!den(na,nb))continue;const kk=na+','+nb,p=P.paso(a,b,da,db);if(p<0||mal&&mal(a,b,na,nb))continue;   // un objeto que bloquea, un enemigo o una pared: no se puede pasar
   const nc=c+p;if(nc<=lim&&(!sirve||sirve(na,nb,nc))&&(!cost.has(kk)||nc<cost.get(kk))){cost.set(kk,nc);prev.set(kk,k);B[nc].push([na,nb])}}}}
 return{cost,V,lim,prev}}
// lo que cuesta UN paso de la ficha (−1 = no se puede). Es la misma cuenta para el alcance y para el camino dibujado
const zn5=()=>!!ZON&&+ZON.v>=5;   // setup_estados3.sql
// 🛌 derribado (o inconsciente) en combate: cada casilla cuesta 5 pies más (la misma regla que tablero_caminar)
const gatea=f=>{if(!f||!S.cmb||!zn5()||(f.al|0)>0)return false;const E=estEf(estF(f));return E.dir.some(e=>e.k==='derribado')||E.der.includes('derribado')};
function pasador(f,mult,AR){const fly=enAire(f),GA=gatea(f)?5:0,MU=mult||1,T=terrenoMapas(f),off=offsets(f.talla,f.rot),memo=new Map(),
  M=bordesMov(),C=pasOn()&&!fly?bordesCob(false):new Set(),GE=genteDe(f,AR),dmv=modo==='dm',pasa=(a,b,da,db)=>!M.size||off.every(o=>pasoMov(M,a+o[0],b+o[1],da,db));   // paredes y puertas cerradas: toda la huella tiene que poder pasar
 // terreno bajo TODA la huella: si algo es difícil el paso cuesta doble; el nivel que cuenta es el más alto de la huella
 const ter=(a,b)=>{const k=a+','+b;let r=memo.get(k);if(!r){let d=false,n=-1e9,x=false;for(const o of off){const q=(a+o[0])+','+(b+o[1]),ge=GE.get(q);if(ge){if(ge.b&&!dmv)x=true;if(ge.d)d=true}if(T.dif.has(q))d=true;if(T.bl.has(q)&&(!fly||T.blH.get(q)>f.al))x=true;const v=T.niv.get(q)||0;if(v>n)n=v}r={d,n,x};memo.set(k,r)}return r},
  dob=(a,b,da,db)=>!fly&&(ter(a+da,b+db).d||!!C.size&&off.some(o=>!pasoMov(C,a+o[0],b+o[1],da,db)));
 return{dob,paso:(a,b,da,db)=>{const tt=ter(a+da,b+db);if(tt.x||!pasa(a,b,da,db))return -1;return(fly?5:5*(dob(a,b,da,db)?2:1)+GA+Math.max(0,tt.n-ter(a,b).n))*MU},
  quien:(a,b)=>{for(const o of off){const g=GE.get((a+o[0])+','+(b+o[1]));if(g&&g.x)return g.x}return null},
  por:(a,b,da,db)=>{if(!pasa(a,b,da,db))return '🧱 Hay una pared, una puerta cerrada o una cobertura total';
   for(const o of off){const g=GE.get((a+da+o[0])+','+(b+db+o[1]));if(g&&g.b&&!dmv)return '🚫 '+g.x.nombre+' cierra el paso'}
   const ob=objBloquea(f,{a:a+da,b:b+db});return ob?'🚫 '+nomObj(ob)+' bloquea el paso':'🚫 No hay paso'}}}
const alcFuera=()=>{const g=$('alc');if(g&&g.firstChild)g.innerHTML=''};   // mientras camina: rehacerlo en cada paso era lo que más pesaba, y se veía saltar
function dibujarAlcance(){const g=$('alc');if(!g)return;if(GIR){g.innerHTML=girDibujo();return}const zd=znDib();if(zd){g.innerHTML=zd;return}const f=ficha(sel);
 if(!ALC_ON||!f||AG_TOOL||REG_ON||!puedeMover(f)){g.innerHTML='';return}
 // velocidad con 🩹 estados (con setup_movimiento la calcula el servidor); lleno = lo que le queda caminando, punteado = si corre
 const m=mvDe(f),VE=m?m.v|0:velEf(f).v,R=movResto(f,VE),wm=R.w,dm=Math.min(600,wm+(R.corre?VE:0));
 if(dm<=0){g.innerHTML='';return}
 const AR=arrDe(f),A=alcance(f,dm,VE,arrMult(f,AR),AR),oc=new Set(),off=offsets(f.talla,f.rot),cel=(a,b)=>'M'+poligono(a,b).split(' ').join('L')+'Z';
 S.fichas.forEach(x=>{if(x.id===f.id||znF(x)||ivJunto(f,x)||AR.includes(x)||(f.talla===1&&x.talla===1)||esMuerta(x)||fichaTapada(x))return;huella(x).forEach(h=>oc.add(h.a+','+h.b))});   // no se pinta donde la huella pisaría a otra ficha
 const V0=sombraOn()?visibles():null,M0=V0&&ivSolo(f)?memSet():null,VS=M0?{has:k=>V0.has(k)||M0.has(k)}:V0,X1=modo==='jug'&&!S.deleg&&!S.cmb&&VU_OK&&S.xp!==false&&S.xp1;
 let w='',d='';A.cost.forEach((c,k)=>{if(c===0)return;const p=k.split(','),a=+p[0],b=+p[1];if(off.some(o=>oc.has((a+o[0])+','+(b+o[1]))))return;
  if(modo==='jug'){const n=NBM.get(k);if(n&&n.ok===false)return}
  if(VS&&!VS.has(k))return;if(X1&&distancia(f,{a,b})>1)return;
  if(c<=wm)w+=cel(a,b);else if(c<=dm)d+=cel(a,b)});
 g.innerHTML=(d?'<path d="'+d+'" fill="rgba(33,150,243,.11)" stroke="rgba(33,150,243,.35)" stroke-width="1" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"/>':'')+
  (w?'<path d="'+w+'" fill="rgba(33,150,243,.30)" stroke="rgba(33,150,243,.75)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>':'')}
// cartel del turno: solo 👣 lo que queda y ✊ a quién agarra (o quién lo agarra); tocarlos abre ✊ Moverse y agarrar, donde están los botones
function turnoChips(){let h='';const f=turnoF();if(!f)return '';const ch=(t,ti)=>' <span class="cmbchip" data-abag="1" role="button" tabindex="0" title="'+ti+'">'+t+'</span>';
 if(MVI&&MVI.f===f.id)h+=ch('👣 '+valTxt(movResto(f,MVI.v|0).w),'Movimiento que le queda en este turno. Tocá para correr, agarrar, soltar o girar');
 const L=agMia(f)?agarradas(f):[],p=agMia(f)?agPor(f):null;
 if(L.length)h+=ch('✊ '+esc(L.map(x=>x.nombre).join(', ')),'Lo que tiene agarrado. Tocá para arrastrar, soltar o girar');
 if(gatea(f))h+=ch('🛌 Derribado','Se arrastra: cada casilla cuesta 5 pies más. Tocá para levantarse');
 if(p)h+=ch('✊ Agarrado por '+esc(p.n),'Tocá para escaparse');
 if(modo==='dm'&&f.tipo==='criatura'&&f.cid!=null){if(!CJT.CR[f.cid])atCargar([f]).then(()=>{if(CJT.CR[f.cid]&&acDe(f).length)pintarCmb()})}
 return h}
// 🏃 Correr (como Acción o como Acción adicional; tocar otra vez la misma lo deshace)
function corHtml(){if(!MVI)return '';const f=ficha(MVI.f);if(!f)return '';const R=movResto(f,MVI.v|0),r=MVI.r||'',ds=CORRIENDO?' disabled':'';
 const b=(k,t)=>'<button type="button" data-cor="'+k+'"'+(r.includes(k)?' class="corOn"':'')+ds+'>'+(r.includes(k)?'↩ Deshacer '+t:t)+'</button>';
 return '<div class="corW"><div>👣 A <b>'+esc(f.nombre)+'</b> le quedan <b>'+valTxt(R.w)+'</b></div>'+velModH(f)+(gatea(f)?'<div class="trow"><span>🛌 Se arrastra: cada casilla cuesta '+valTxt(5)+' más.</span><button type="button" data-lev="1"'+(LEV_YA||!(MVI.v|0)?' disabled':'')+'>🧍 Levantarse ('+valTxt(Math.floor((MVI.v|0)/2))+')</button></div>':'')+'<div class="trow"><b>🏃 Correr</b> '+corModoHtml(f)+b('a','⚔ Como Acción')+b('b','⚡ Como Adicional')+'</div>'+retHtml(f)+'</div>'}

// 🏊 nadar, trepar o excavar: cambia la velocidad con la que se mueve la ficha. Quien dirige, cualquiera; el jugador, la suya (setup_modo.sql)
var VMO_OK=true,VMO_YA=false;
const velTexto=f=>fsDe(f)?(fsDe(f).d||{}).vel:f.tipo==='pj'?(ATPJ[f.jugador]||{}).vel:(crd(f,true)||{d:{}}).d.vel;
function velModH(f){if(!f||TV||znF(f)||(ajDe(f)||{}).vel!=null||modo==='jug'&&(!VMO_OK||!esMia(f))||modo==='local')return'';const L=velModos(velTexto(f));if(L.length<2||modo==='jug'&&!L.some(x=>'nte'.includes(x.k)))return'';const on=L.find(x=>x.v===velDe(f));
 return'<div class="trow velM"><b>Se mueve:</b> '+L.filter(x=>modo!=='jug'||x.k!=='x').map(x=>'<button type="button" data-velm="'+x.k+'" data-v="'+x.v+'" data-f="'+esc(f.id)+'"'+(x===on?' class="corOn" aria-pressed="true"':'')+(VMO_YA?' disabled':'')+'>'+x.i+' '+esc(x.t)+' '+valTxt(x.v)+'</button>').join('')+'</div>'}
async function velModPon(b){const f=ficha(b.dataset.f),v=+b.dataset.v,k=b.dataset.velm;if(!f||VMO_YA||velDe(f)===v)return;
 if(modo==='dm'){f.vel=v;pintarSel();await op(sb.from('tablero_fichas').upsert([aFila(f)]))}
 else{VMO_YA=true;pintarAg();let r;try{r=await sb.rpc('tablero_modo',{p_id:f.id,p_k:k})}catch(e){r={error:e}}VMO_YA=false;
  if(r.error){if(faltaFn(r.error)){VMO_OK=false;avisoMapa('Para nadar o trepar, el DM tiene que correr setup_modo.sql.')}else avisoMapa(r.error.message||String(r.error));pintarAg();return}
  f.vel=r.data;try{rtPing('tablero')}catch(e){}}
 pintarHl();pintarSel();avisoMapa(b.textContent.trim()+': así se mueve ahora '+f.nombre+'.');await ver(true);pintarSel();pintarAg()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-velm]');if(b&&!b.disabled)velModPon(b)});
// 🏃🪽 Correr (2024): suma tu Velocidad, o una velocidad especial (vuelo) si elegís esa. CORM: null = automático (volando si está en el aire)
var CORM=null,COR2=true,LEV_YA=false;
// 🧍 levantarse: gasta la mitad de la velocidad y saca Derribado
async function levantar(){const f=MVI&&ficha(MVI.f);if(!f||LEV_YA)return;LEV_YA=true;pintarCmb();pintarAg();let r;
 try{r=await vdO(sb.rpc('tablero_levantar',{p_id:f.id}))}catch(e){r={error:e}}LEV_YA=false;
 if(r.error){avisoMapa(faltaFn(r.error)?'Para levantarse desde acá, el DM tiene que correr setup_estados3.sql.':r.error.message||String(r.error));pintarCmb();pintarAg();return}
 if(MVI&&MVI.f===f.id)Object.assign(MVI,{g:r.data.g,x:r.data.x,v:r.data.v});if(modo==='dm')await vidaCargar(true);avisoMapa('🧍 '+f.nombre+' se levanta (gastó '+valTxt(r.data.c)+').');
 try{rtPing('combate');rtPing('tablero')}catch(e){}await ver(true);pintarCmb();pintarAg();dibujarAlcance()}
function corVel(f,md){return velEf({...f,al:md==='v'?Math.max(1,f.al|0):0,ra:false,vux:md==='v'?vueDe(f):f.vux}).v}
function corModo(f){const vu=vueDe(f)>0;if(!vu||!COR2)return 'c';return CORM||(enAire(f)?'v':'c')}
function corModoHtml(f){if(!f||!COR2||!VU_OK||!(vueDe(f)>0))return '';const md=corModo(f);
 return '<span style="white-space:nowrap">Suma: <button type="button" data-corm="c" style="padding:1px 8px'+(md==='c'?';background:#c9a227;color:#000':'')+'">🚶 Caminando +'+valTxt(corVel(f,'c'))+'</button> <button type="button" data-corm="v" style="padding:1px 8px'+(md==='v'?';background:#c9a227;color:#000':'')+'">🪽 Volando +'+valTxt(corVel(f,'v'))+'</button></span> '}
async function correr(k){if(!MVI||CORRIENDO)return;const on=!(MVI.r||'').includes(k),f=ficha(MVI.f);CORRIENDO=true;pintarCmb();
 const md=f&&on?corModo(f):null,P={p_id:MVI.f,p_k:k,p_on:on};
 let r;try{r=await sb.rpc('tablero_correr',COR2&&md?{...P,p_modo:md}:P)}catch(e){r={error:e}}
 if(r.error&&COR2&&md&&faltaFn(r.error)){COR2=false;try{r=await sb.rpc('tablero_correr',P)}catch(e){r={error:e}}}   // sin setup_correr2.sql
 CORRIENDO=false;
 if(r.error){aviso(r.error.message||String(r.error));pintarCmb();return}
 const n=r.data.n!=null?r.data.n:r.data.v;
 Object.assign(MVI,{g:r.data.g,x:r.data.x,r:r.data.r},r.data.n!=null?{v:r.data.v}:{});CORM=null;pintarCmb();dibujarAlcance();
 estado(on?'🏃 '+(f?f.nombre:'')+' corre'+(r.data.m==='v'?' volando':'')+': +'+valTxt(n)+' (usó su '+(k==='a'?'Acción':'Acción adicional')+').'+(!COR2&&f&&vueDe(f)>0?' (Para correr volando con la velocidad de vuelo, corré setup_correr2.sql)':''):'↩ Se deshizo correr con la '+(k==='a'?'Acción':'Acción adicional')+'.');
 try{rtPing('combate');rtPing('tablero')}catch(e){}if(typeof iniCargar==='function')iniCargar(true)}
/* ---------- T8 (setup_vuelo): ✊ arrastrar a quien agarra y 🪽 volar ---------- */
// estados de todas las fichas en combate: [{fid, c combatiente, s estados}] (quien dirige: combatientes; el resto: lo que manda el servidor)
function estTodos(){if(!S.cmb)return [];
 const pjDe=j=>j?S.fichas.find(f=>f.tipo==='pj'&&f.jugador===j):null;
 if(modo==='dm'&&!TV&&VIDA&&VIDA.t)return VIDA.cb.map(c=>{const fp=c.ficha?ficha(c.ficha):(c.tipo==='pj'?pjDe(c.jugador):null);return{fid:fp?fp.id:null,c:c.id,s:Array.isArray(c.estados)?c.estados:[]}});
 const L=S.cmb.e;if(!Array.isArray(L))return [];
 return L.map(o=>{const fp=o.f?ficha(o.f):pjDe(o.j);return{fid:fp?fp.id:null,c:o.c,s:Array.isArray(o.s)?o.s:[]}})}
// fichas que f tiene agarradas (estado ✊ Agarrado con c = su combatiente)
// combatiente de una ficha aunque no tenga estados (tablero_cmb solo manda los que tienen alguno): tira de iniciativa o turno
function cmbIdDe(f){if(!f||!S.cmb)return null;const x=estFC(f);if(x&&x.c!=null)return x.c;
 const o=INI&&INI.d&&Array.isArray(INI.d.l)?INI.d.l.find(o=>(o.f&&o.f===f.id)||(f.tipo==='pj'&&!!f.jugador&&o.j===f.jugador)):null;if(o&&o.c!=null)return o.c;
 const t=turnoF();return t&&t.id===f.id&&S.cmb.id!=null?S.cmb.id:null}
function agarradas(f){const c=cmbIdDe(f);if(c==null)return [];const x={c};
 const L=estTodos().filter(o=>o.fid&&o.fid!==f.id&&o.s.some(e=>e.k==='agarrado'&&e.c!=null&&String(e.c)===String(x.c))).map(o=>ficha(o.fid)).filter(Boolean);
 // el jugador puede no ver los estados de lo que agarra (el DM los ocultó): lo pregunta al servidor (setup_agarre3)
 if(modo==='jug'&&!TV&&!ivDe(f)){agMioCargar(x.c);const m=AGMIO[x.c];if(m)m.L.forEach(e=>{const g=e.f&&ficha(e.f);if(g&&g.id!==f.id&&!L.includes(g))L.push(g)})}
 return L}
var AGMIO={},AGMIO_OK=true;
function agMioCargar(c,forzar){if(!AGMIO_OK||!S.cmb||c==null)return;const m=AGMIO[c],t=Date.now();if(!forzar&&m&&(m.cargando||t-m.t<4000))return;
 const o=AGMIO[c]=Object.assign(m||{L:[]},{t,cargando:true});
 sb.rpc('agarre_mios',{p_c:c}).then(r=>{o.cargando=false;if(r.error){if(faltaFn(r.error))AGMIO_OK=false;return}
  const L=Array.isArray(r.data)?r.data:[],sg=JSON.stringify(L);if(sg===o.sg)return;o.sg=sg;o.L=L;AGRSIG='';pintarCmb();pintarAg();dibujarAlcance()},()=>{o.cargando=false})}
// combatiente de una ficha agarrada por f (de los estados o de lo que dijo el servidor)
function agCDe(g){const y=estFC(g);if(y&&y.c!=null)return y.c;for(const k in AGMIO){const e=AGMIO[k].L.find(e=>e.f===g.id);if(e)return e.c}return null}
var GRAP={};   // dote Agarrador por jugador (fichas.datos.grap, la guarda la ficha)
function grapCargar(f){if(!f||f.tipo!=='pj'||!f.jugador||(f.jugador in GRAP))return;GRAP[f.jugador]=false;
 sb.from('fichas').select('g:datos->grap').eq('user_id',f.jugador).then(r=>{const d=r&&r.data&&(Array.isArray(r.data)?r.data[0]:r.data);GRAP[f.jugador]=!!(d&&(d.g===true||d.g==='true'));pintarCmb()},()=>{})}
// arrastrar cuesta el doble salvo Diminuto, 2 tamaños menor o la dote Agarrador (igual que el servidor)
function arrMult(f,L){if(!L.length)return 1;if(f.tipo==='pj'&&f.jugador&&GRAP[f.jugador])return 1;return L.every(x=>x.talla<=1||x.talla<=f.talla-2)?1:2}
// lo que arrastraría ahora la ficha del turno (si ARR_ON)
function arrDe(f){if(!VU_OK||!S.cmb||!mvDe(f))return [];return ARR_ON?agarradas(f):[]}
function arrHtml(){if(!MVI||!VU_OK)return '';const f=ficha(MVI.f);if(!f)return '';const L=agarradas(f);if(!L.length)return '';grapCargar(f);
 const mu=arrMult(f,L);
 return '<div>✊ <b>'+esc(f.nombre)+'</b> agarra a <b>'+esc(L.map(x=>x.nombre).join(', '))+'</b></div><div class="trow"><span>Al moverse:</span><button type="button" id="cmbArrB" title="Tocá para cambiar: llevarlo o soltarlo al moverse">'+(ARR_ON?'🔗 Lo arrastra'+(mu>1?' (cuesta ×2)':''):'✋ Lo suelta')+'</button></div><div class="trow">'+
  '<button type="button" data-agsol="'+L.map(x=>{const c=agCDe(x);return c!=null?c:''}).filter(Boolean).join(',')+'"'+(AG_YA?' disabled':'')+' title="Soltarlo ya, sin moverse (no gasta nada)">✋ Soltar ya</button>'+
  L.map(x=>'<button type="button" data-aggir="'+esc(x.id)+'"'+(GIR&&GIR.g===x.id?' style="outline:3px solid #ff9800"':'')+' title="Se queda quieto y lo pone en otra casilla a su alrededor (no gasta movimiento)">🔄 Girar'+(L.length>1?' a '+esc(x.nombre):'')+'</button>').join('')+'</div>'}
/* ---------- ✊🔄 Girar con lo agarrado (setup_girar): quien agarra se queda y lo pone en otra casilla a su alrededor, sin gastar movimiento ---------- */
var GIR=null,GIR_YA=false;   // {f: quien agarra, g: la agarrada, ok: Set de anclas 'a,b'}
function girOpc(F,G){const ok=new Set(),M=bordesMov(),otros=new Set(),dirs=S.forma==='hex'?HED:[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 S.fichas.forEach(o=>{if(o.id!==G.id&&!(o.talla<=1&&G.talla<=1))huella(o).forEach(c=>otros.add(c.a+','+c.b))});
 const HF=huella(F),R=4+(F.talla|0)+(G.talla|0);
 for(let da=-R;da<=R;da++)for(let db=-R;db<=R;db++){const n={...G,a:F.a+da,b:F.b+db};if(n.a===G.a&&n.b===G.b)continue;
  if(mnDist(F,n)!==1)continue;const HN=huella(n);if(HN.some(c=>otros.has(c.a+','+c.b)))continue;
  if(modo!=='dm'&&modo!=='local'){if(!((G.al|0)>0)&&objBloquea(n,n))continue;
   if(!HF.some(h=>HN.some(c=>distancia(h,c)===1&&dirs.some(d=>d[0]===c.a-h.a&&d[1]===c.b-h.b)&&pasoMov(M,h.a,h.b,c.a-h.a,c.b-h.b))))continue}
  ok.add(n.a+','+n.b)}
 return ok}
function girAbrir(gid){if(GIR&&GIR.g===gid){GIR=null;dibujarAlcance();pintarCmb();estado('🔄 Giro cancelado.');return}
 const G=ficha(gid),F=MVI&&ficha(MVI.f);if(!G||!F){aviso('No encuentro las fichas para girar.');return}
 const ok=girOpc(F,G);if(!ok.size){aviso('🔄 No hay otra casilla libre alrededor de '+F.nombre+' para poner a '+G.nombre+'.');return}
 if(REG_ON)$('bReg').click();GIR={f:F.id,g:G.id,ok};dibujarAlcance();pintarCmb();
 avisoMapa('🔄 Tocá una casilla naranja para poner ahí a '+G.nombre+' (no gasta movimiento). Tocá 🔄 Girar otra vez para cancelar.')}
function girDibujo(){const G=GIR&&ficha(GIR.g);if(!G)return '';let d='';const off=offsets(G.talla,G.rot);
 GIR.ok.forEach(k=>{const p=k.split(','),a=+p[0],b=+p[1];off.forEach(o=>{d+='M'+poligono(a+o[0],b+o[1]).split(' ').join('L')+'Z'})});
 return d?'<path d="'+d+'" fill="rgba(255,152,0,.30)" stroke="rgba(255,152,0,.9)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>':''}
// toque en el mapa con el giro abierto: true si lo usó
function girTap(w){if(!GIR)return false;const G=ficha(GIR.g);if(!G){GIR=null;return false}
 let c=anclaDeCentro(w.x,w.y,G);if(!GIR.ok.has(c.a+','+c.b)){const k=[...GIR.ok].find(k=>{const p=k.split(',');return huella({...G,a:+p[0],b:+p[1]}).some(h=>{const q=celdaEn(w.x,w.y);return q&&h.a===q.a&&h.b===q.b})});
  if(!k){const nub=GIR.nub;GIR=null;dibujarAlcance();pintarCmb();if(nub){avisoMapa('☁ Salto cancelado: no gastó nada.')}else estado('🔄 Giro cancelado.');return true}const p=k.split(',');c={a:+p[0],b:+p[1]}}
 girHacer(G,c);return true}
async function girHacer(G,c){if(GIR_YA)return;const F=ficha(GIR.f),nub=GIR.nub;GIR=null;
 if(nub){await nubHacer(G,c);return}
 if(modo==='local'){G.a=c.a;G.b=c.b;guardarLocal()}
 else{GIR_YA=true;let r;try{r=await sb.rpc('agarre_girar',{p_f:G.id,p_a:c.a,p_b:c.b})}catch(e){r={error:e}}GIR_YA=false;
  if(r.error){if(faltaFn(r.error)&&modo==='dm'){G.a=c.a;G.b=c.b;persistirF([G]);aviso('(Para que los jugadores también puedan girar, corré setup_girar.sql)')}
   else{aviso(faltaFn(r.error)?'Para girar con lo agarrado, el DM tiene que correr setup_girar.sql.':(r.error.message||String(r.error)));dibujarAlcance();pintarCmb();return}}
  else{const d=r.data||{};G.a=d.a!=null?d.a:c.a;G.b=d.b!=null?d.b:c.b;try{rtPing('tablero')}catch(e){}ver(true)}}
 VISC.k=null;pintarFichas();pintarHl();dibujarNiebla();estado('🔄 '+(F?F.nombre+' gira y pone a ':'Ahora ')+G.nombre+' en otra casilla, sin gastar movimiento.')}
/* ---------- ✊ Agarre 2024 (setup_agarre): ✋ soltar y 🤸 escaparse ---------- */
var AG_FALTA=false,AGRSIG='',AG_YA=false,AGX=null;
// quién agarra a f → {c: combatiente que agarra (o null), n: su nombre, yo: combatiente de f} o null
function agPor(f){const x=estFC(f);if(!x)return null;const e=x.s.find(o=>o&&o.k==='agarrado');if(!e)return null;
 const g=e.c!=null?S.fichas.find(o=>{const y=estFC(o);return y&&y.c!=null&&String(y.c)===String(e.c)}):null;
 return {c:e.c==null?null:e.c,n:g?g.nombre:(nomComb(e.c)||e.f||'alguien'),yo:x.c}}
// f es mía (o dirijo): puedo escaparme con ella o soltar lo que agarra
function agMia(f){return !!f&&!TV&&modo!=='local'&&(modo==='dm'||(modo==='jug'&&!S.deleg&&esMia(f)))}
// ficha del turno (para el cartel)
function turnoF(){if(!S.cmb)return null;if(MVI&&ficha(MVI.f))return ficha(MVI.f);if(S.cmb.f&&ficha(S.cmb.f))return ficha(S.cmb.f);
 if(S.cmb.tipo==='pj'&&S.cmb.jugador)return S.fichas.find(f=>f.tipo==='pj'&&f.jugador===S.cmb.jugador)||null;return null}
// ✊ Moverse y agarrar: arriba lo del turno (correr, arrastrar, soltar, girar) y abajo la ficha elegida (agarrar, empujar, escaparse).
// Sin ficha elegida: el jugador ve la suya y quien dirige la del turno. AGLUZ enciende el ✊ de la barra si agarra a alguien o lo agarran.
var AGLUZ=false;
function pintarAg(){const b=$('agBox');if(!b)return;const tf=turnoF(),f=ficha(sel)||(modo==='jug'&&!S.deleg&&S.yo?S.fichas.find(x=>x.tipo==='pj'&&x.jugador===S.yo):modo==='dm'?tf:null);
 const mt=!TV&&agMia(tf),T=$('agTu'),ht=mt?corHtml()+arrHtml():'';if(T._h!==ht){T._h=ht;T.innerHTML=ht}
 const p=f&&agMia(f)?agPor(f):null,L0=f&&agMia(f)?agarradas(f):[];AGLUZ=!!p||L0.length>0||(mt&&tf!==f&&agarradas(tf).length>0);
 const L=mt&&tf===f&&MVI&&VU_OK?[]:L0;   // lo que agarra la ficha del turno ya está arriba
 const atk=mnAtk(f);
 if(!p&&!L.length&&!atk){b.hidden=!ht;AGRSIG='';$('agIn').innerHTML='';$('agRes').textContent='';return}b.hidden=false;MNF=f.id;
 const tu=!!(S.cmb&&p&&p.yo!=null&&String(S.cmb.id)===String(p.yo)),jug=modo==='jug';
 const sig=[f.id,p?p.c+'|'+p.n+'|'+p.yo:'',L.map(x=>x.id).join(','),tu,AG_YA,modo,atk?mnVec(f).map(x=>x.g.id+':'+x.g.nombre+':'+x.no).join(',')+'|'+mnTurno(f)+'|'+MN_YA:''].join('|');
 $('agRes').textContent=p?'· agarrado':L0.length?'· agarra a '+L0.length:'';if(sig===AGRSIG)return;AGRSIG=sig;
 $('agIn').innerHTML=(p?'<div class="trow" style="align-items:center"><span style="flex:1 1 160px">✊ <b>'+esc(f.nombre)+'</b> está agarrado por <b>'+esc(p.n)+'</b>. <small>Velocidad 0; desventaja al atacar a otro que no sea quien lo agarra.</small></span>'+
   (p.yo!=null?'<button type="button" data-ages="'+esc(f.id)+'"'+(AG_YA||(jug&&!tu)?' disabled':'')+' title="Prueba de Atletismo o Acrobacias contra la CD de quien agarra">🤸 Escaparse</button>':'')+
   (modo==='dm'&&p.yo!=null?'<button type="button" data-agsol="'+esc(p.yo)+'"'+(AG_YA?' disabled':'')+'>✋ Que lo suelte</button>':'')+'</div>'+
   (jug&&!tu?'<small>🤸 Escaparse usa tu Acción: lo podés hacer en tu turno.</small>':''):'')+
  (L.length?'<div class="trow" style="align-items:center"><span style="flex:1 1 160px">✊ <b>'+esc(f.nombre)+'</b> agarra a <b>'+esc(L.map(x=>x.nombre).join(', '))+'</b>. <small>Soltar no gasta nada; arrastrarlo cuesta el doble de movimiento (salvo que sea mucho más chico).</small></span>'+
   L.map(x=>{const yc=agCDe(x);return yc!=null?'<button type="button" data-agsol="'+esc(yc)+'"'+(AG_YA?' disabled':'')+'>✋ Soltar'+(L.length>1?' a '+esc(x.nombre):'')+'</button>':''}).join('')+'</div>':'')+
  (atk?mnHtml(f):'')}
// ✋ soltar (lista de combatientes agarrados)
async function agSoltar(ids){ids=String(ids||'').split(',').map(x=>parseInt(x)).filter(Boolean);if(!ids.length||AG_YA)return;
 AG_YA=true;AGRSIG='';pintarAg();const ok=[];let err=null;
 for(const c of ids){let r;try{r=await vdO(sb.rpc('agarre_soltar',{p_c:c}))}catch(e){r={error:e}}
  if(r.error&&faltaFn(r.error)&&modo==='dm'&&VIDA&&VIDA.cb){   // sin setup_agarre.sql: quien dirige lo hace igual
   const cb=VIDA.cb.find(x=>x.id==c);if(cb){const a=(Array.isArray(cb.estados)?cb.estados:[]).filter(o=>o.k!=='agarrado');
    r=await vdO(sb.from('combatientes').update({estados:a}).eq('id',c));if(!r.error){cb.estados=a;ok.push(nomComb(c)||'?')}else err=r.error;continue}}
  if(r.error){err=faltaFn(r.error)?{message:'Para soltar desde el tablero, el DM tiene que correr setup_agarre.sql.'}:r.error;break}
  ok.push((r.data&&r.data.n)||nomComb(c)||'?')}
 AG_YA=false;AGRSIG='';
 if(err)aviso(err.message||String(err));if(ok.length){estado((modo==='jug'?'✋ Soltaste a ':'✋ Soltó a ')+ok.join(', ')+'.');try{rtPing('combate');rtPing('tablero')}catch(e){}}
 AGMIO={};if(modo==='dm')await vidaCargar(true);await ver(true);pintarCmb();pintarAg();dibujarAlcance()}
// 🤸 escaparse: ventanita con Atletismo / Acrobacias y Normal / Ventaja / Desventaja
function agModoAuto(f){const s=(estF(f)||[]).map(e=>e&&e.k),v=s.includes('ventaja'),d=s.includes('desventaja')||s.includes('envenenado')||s.includes('asustado');
 return v&&!d?'v':d&&!v?'d':'n'}
function agOv(){let o=$('agOv');const p=document.fullscreenElement||document.body;
 if(!o){o=document.createElement('div');o.id='agOv';o.hidden=true;
  o.style.cssText='position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:76;width:min(460px,calc(100% - 16px));max-height:70vh;overflow:auto;background:#fffdf3;color:#222;border:3px solid #8d6e63;border-radius:10px;box-shadow:0 4px 18px rgba(0,0,0,.5);padding:8px 10px;font:14px Tahoma,Verdana,sans-serif';
  ['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>o.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
  o.addEventListener('click',agOvClick)}
 if(o.parentNode!==p)p.appendChild(o);return o}
var AGM={n:'Normal',v:'⬆ Ventaja',d:'⬇ Desventaja'};
function pintarAgOv(){const o=agOv(),X=AGX;if(!X){o.hidden=true;return}o.hidden=false;const I=X.i||{},sg=n=>(n>=0?'+':'−')+Math.abs(n|0);
 const tit='<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;color:#5d4037"><b>🤸 Escaparse'+(I.dn?' de '+esc(I.dn):'')+'</b><button type="button" data-agx="1" style="padding:0 8px">✖</button></div>';
 if(X.cargando){o.innerHTML=tit+'<p>Cargando…</p>';return}
 if(X.r){const r=X.r,g=(r.d||[])[0]||{},v=Array.isArray(g.v)?g.v:[],dado=v[g.e|0];
  o.innerHTML=tit+'<div style="text-align:center;margin:6px 0"><span style="font-size:40px;font-weight:bold;line-height:1.1;color:'+(r.ok===true?'#2e7d32':r.ok===false?'#c62828':'#5d4037')+'">'+r.t+'</span>'+
   (r.cd!=null?' <span style="font-size:18px">contra CD '+r.cd+'</span>':'')+'<br><small>'+(r.h==='atl'?'💪 Atletismo':'🤸 Acrobacias')+': 🎲 '+(v.length>1?v.map((x,i)=>i===(g.e|0)?'<b>'+x+'</b>':'<s>'+x+'</s>').join(' / '):dado)+' '+sg(g.m)+(g.b?' '+esc(g.b):'')+(g.k&&g.k!=='n'?' ('+AGM[g.k]+')':'')+'</small><br>'+
   '<b style="font-size:18px">'+(r.ok===true?(modo==='jug'?'✅ ¡Te soltaste!':'✅ ¡Se soltó!'):r.ok===false?(modo==='jug'?'❌ Seguís agarrado':'❌ Sigue agarrado'):'❓ No se sabe quién lo agarra: el DM decide')+'</b></div>'+
   '<div style="text-align:center"><button type="button" data-agx="1" style="padding:4px 22px">OK</button></div>';return}
 const ag=I.ag|0,m=X.m;
 o.innerHTML=tit+'<div style="margin:4px 0">'+(I.cd!=null?'Tenés que sacar <b>CD '+I.cd+'</b> (8 + Fuerza + competencia de '+esc(I.dn||'quien agarra')+').':'⚠ No se sabe quién lo agarra: tirá igual y el DM decide.')+'</div>'+
  '<div style="margin:4px 0"><small>Usa la <b>Acción</b> del turno'+(I.acc?' — ⚠ ya figura usada':'')+'. '+(ag?'Agotado '+ag+': −'+(2*ag)+' a la tirada.':'')+'</small></div>'+
  '<div class="trow" style="margin:4px 0">'+['n','v','d'].map(k=>'<button type="button" data-agm="'+k+'" style="padding:2px 8px'+(m===k?';background:#c9a227;color:#000;font-weight:bold':'')+'">'+AGM[k]+'</button>').join('')+suBtn()+(X.auto&&m!=='n'?' <small>(por sus estados)</small>':'')+'</div>'+
  '<div class="trow" style="margin:6px 0">'+
   '<button type="button" data-agh="atl" style="flex:1 1 150px;padding:8px"'+(AG_YA?' disabled':'')+'>🎲 💪 Atletismo '+sg((I.atl|0)-2*ag)+'</button>'+
   '<button type="button" data-agh="acr" style="flex:1 1 150px;padding:8px"'+(AG_YA?' disabled':'')+'>🎲 🤸 Acrobacias '+sg((I.acr|0)-2*ag)+'</button></div>'+
  '<small>Elegí la que te convenga: es la regla 2024 (prueba de Fuerza (Atletismo) o Destreza (Acrobacias)).</small>'}
async function agAbrir(fid){const f=ficha(fid),x=estFC(f);if(!f||!x||x.c==null)return;if(AG_FALTA){aviso('Para escaparse desde el tablero, el DM tiene que correr setup_agarre.sql.');return}
 const auto=agModoAuto(f);AGX={f:f.id,c:x.c,i:null,m:auto,auto:true,cargando:true,r:null};pintarAgOv();
 let r;try{r=await sb.rpc('agarre_info',{p_c:x.c})}catch(e){r={error:e}}
 if(!AGX||AGX.c!==x.c)return;
 if(r.error){AGX=null;pintarAgOv();if(faltaFn(r.error))AG_FALTA=true;aviso(faltaFn(r.error)?'Para escaparse desde el tablero, el DM tiene que correr setup_agarre.sql.':(r.error.message||String(r.error)));return}
 if(r.data&&r.data.no){AGX=null;pintarAgOv();aviso(f.nombre+' ya no está agarrado.',true);await ver(true);return}
 AGX.i=r.data||{};AGX.cargando=false;pintarAgOv()}
async function agTirar(h){const X=AGX;if(!X||AG_YA)return;AG_YA=true;pintarAgOv();
 let r;try{r=await sb.rpc('agarre_escapar',{p_c:X.c,p_h:h,p_modo:X.m==='n'&&!X.auto?'N':X.m})}catch(e){r={error:e}}AG_YA=false;
 if(AGX!==X)return;
 if(r.error){aviso(r.error.message||String(r.error));pintarAgOv();return}
 if(r.data&&r.data.ya){AGX=null;pintarAgOv();aviso('Ya no estaba agarrado.',true)}
 else{X.r=r.data;pintarAgOv();try{if(navigator.vibrate)navigator.vibrate(r.data.ok?[60,40,60]:[120])}catch(e){}
  estado('🤸 '+(r.data.n||'')+' intenta escaparse: '+r.data.t+(r.data.cd!=null?' contra CD '+r.data.cd:'')+(r.data.ok===true?' → ¡se soltó!':r.data.ok===false?' → sigue agarrado.':'.'))}
 try{rtPing('combate');rtPing('tablero');rtPing('dados')}catch(e){}
 if(modo==='dm')await vidaCargar(true);AGRSIG='';await ver(true);pintarCmb();pintarAg();if(typeof iniCargar==='function')iniCargar(true)}
function agOvClick(e){const b=e.target.closest('button');if(!b||!AGX)return;
 if(b.dataset.agx){AGX=null;pintarAgOv();return}
 if(b.dataset.agm){AGX.m=b.dataset.agm;AGX.auto=false;pintarAgOv();return}
 if(b.dataset.agh)agTirar(b.dataset.agh)}
/* ---------- ✊ Agarrar y 🫸 Empujar 2024 (setup_agarre2): intento → salvación del objetivo → el DM aplica ---------- */
var MN_OK=true,MEV=[],MNV=0,MNMIN=0,MNMX=0,MNSIG='',MN_YA=false,MNM={},MNF=null;
try{MNV=parseInt(localStorage.getItem('valdoriaMnV'))||0}catch(e){}
var MNEF={agarrar:'✊ Agarrar',d:'🫸 Derribar',p:'🫸 Alejar 5 pies'};
function mnQue(e){return e.t==='agarrar'?'agarrar':(e.ef==='p'?'p':'d')}
// puede intentar con f: es suya (o dirijo) y hay combate
function mnAtk(f){return MN_OK&&!!f&&agMia(f)&&!!S.cmb&&(modo!=='dm'||!!combDe(f))}
// distancia de borde a borde entre dos fichas
function mnDist(f,g){let m=1e9;huella(f).forEach(h=>{const d=distFicha(g,h);if(d<m)m=d});return m}
// fichas al lado (5 pies) → [{g, no: motivo por el que no se puede}]
function mnVec(f){return S.fichas.filter(g=>g.id!==f.id&&!znF(g)&&!fichaTapada(g)&&mnDist(f,g)<=1).map(g=>({g,
  no:(g.talla||3)>(f.talla||3)+1?'muy grande':(modo==='dm'&&!combDe(g)?'no está en el combate':''),ya:agarradas(f).some(z=>z.id===g.id)}))}
function mnTurno(f){if(modo==='dm')return true;const c=S.cmb;return !!c&&c.tipo==='pj'&&c.jugador===S.yo&&f.tipo==='pj'&&f.jugador===S.yo}
function mnHtml(f){const V=mnVec(f),tu=mnTurno(f);
 let h='<div style="margin-top:4px;border-top:1px dashed #bca;padding-top:4px"><b>✊ Agarrar / 🫸 Empujar</b> <small>(en lugar de un ataque; el otro salva Fuerza o Destreza)</small>';
 if(!V.length)return h+'<div><small>No hay nadie al lado (a 5 pies).</small></div></div>';
 h+=V.map(({g,no,ya})=>'<div class="trow" style="align-items:center"><span style="flex:1 1 110px">'+esc(g.em||'')+' <b>'+esc(g.nombre)+'</b>'+(no?' <small>('+no+')</small>':'')+'</span>'+
  (ya?['d','p']:['agarrar','d','p']).map(k=>'<button type="button" data-mn="'+k+'" data-fo="'+esc(g.id)+'"'+(no||MN_YA||!tu?' disabled':'')+'>'+MNEF[k]+'</button>').join('')+'</div>').join('');
 return h+(!tu?'<small>Agarrar y empujar usan un ataque: en tu turno.</small>':'')+'</div>'}
async function mnPedir(k,fo){const f=ficha(MNF),g=ficha(fo);if(!f||!g||MN_YA)return;
 MN_YA=true;AGRSIG='';pintarAg();let r;
 try{r=await sb.rpc('maniobra_pedir',{p_fa:f.id,p_fo:g.id,p_t:k==='agarrar'?'agarrar':'empujar',p_ef:k==='agarrar'?'d':k})}catch(e){r={error:e}}
 MN_YA=false;AGRSIG='';
 if(r.error){if(faltaFn(r.error)){MN_OK=false;aviso('Para agarrar y empujar desde el tablero, el DM tiene que correr setup_agarre2.sql.')}else aviso(r.error.message||String(r.error));pintarAg();return}
 const d=r.data||{};estado((k==='agarrar'?'✊ Intentás agarrar a ':k==='p'?'🫸 Intentás alejar a ':'🫸 Intentás derribar a ')+(d.n||g.nombre)+(d.cd?' (CD '+d.cd+')':'')+(d.st==='res'?': no se puede resistir.':': ahora tira su salvación.'));
 if(!TV)sbAviso((k==='agarrar'?'✊ ':'🫸 ')+(d.n||g.nombre)+': esperando su salvación',true);
 // va en lugar de UNO de sus ataques: si tiene Ataque adicional, le queda el otro. En una Ráfaga reemplaza un golpe y no gasta la Acción
 if(modo==='jug'&&RASGOS.ctx.mio()){const y=iniDe(f),ex=RASGOS.extra(f,{u:1});RASGOS.ataque(ex,null);if(ex&&y&&!(y.acc||{}).a)try{await sb.rpc('acc_marcar',{p_c:y.c,p_k:'a',p_on:false})}catch(e){}}
 mnPing();if(modo==='dm')vidaCargar(true);iniCargar(true);await mnCargar();pintarAg()}
function mnPing(){try{rtPing('maniobra');rtPing('dados');rtPing('combate')}catch(e){}}
async function mnCargar(){if(!MN_OK||TV||modo==='local')return;let r;try{r=await sb.rpc('maniobras_ev')}catch(e){return false}
 if(r.error){if(faltaFn(r.error)){MN_OK=false;AGRSIG='';pintarAg();return}return false}
 const L=Array.isArray(r.data)?r.data:[];if(JSON.stringify(L.map(e=>e.id+e.st))!==JSON.stringify(MEV.map(e=>e.id+e.st)))AGMIO={};MEV=L;pintarMn()}
function mnVisto(){const m=Math.max(MNV,...MEV.map(e=>+e.id));MNV=m;try{localStorage.setItem('valdoriaMnV',String(m))}catch(e){}}
// modo automático de la salvación: marcas de ventaja/desventaja; Apresado = desventaja en Destreza
function mnModoAuto(e,car){const f=ficha(e.fo),s=(f?estF(f)||[]:[]).map(x=>x&&x.k),v=s.includes('ventaja')||car==='fue'&&!!f&&EF.some(g=>{const z=znDe(g),m=z&&z.fv&&z.fa===f.id&&ficha(z.f);return m&&mnDist(m,f)<=1}),d=s.includes('desventaja')||(car==='des'&&s.includes('apresado'));
 return v&&!d?'v':d&&!v?'d':'n'}
function mnModo(e,car){return MNM[e.id]||mnModoAuto(e,car)}
function mnTir(e){const s=e.sv;if(!s)return '';if(s.auto)return '🎲 Falla sola (paralizado, aturdido, inconsciente o petrificado)';if(s.man)return '🎲 Lo marcó el DM';
 const v=Array.isArray(s.v)?s.v:[],sg=n=>(n>=0?'+':'−')+Math.abs(n|0);
 return '🎲 '+(e.car==='fue'?'💪 Fuerza':'🤸 Destreza')+': '+(v.length>1?v.map((x,i)=>i===(s.e|0)?'<b>'+x+'</b>':'<s>'+x+'</s>').join(' / '):v[0])+' '+sg(s.m)+(s.b?' '+esc(s.b):'')+' = <b>'+s.t+'</b>'+(s.k==='v'?' ⬆':s.k==='d'?' ⬇':'')+' contra CD '+e.cd}
function mnRes(e){return e.t==='agarrar'?'Agarrado':e.ef==='p'?'alejado 5 pies':'Derribado'}
function mnModoH(e){const m=MNM[e.id]||null;return '<div class="trow" style="margin:4px 0">'+['n','v','d'].map(k=>'<button type="button" data-mnm="'+k+'" data-id="'+e.id+'" style="padding:2px 8px'+(m===k?';background:#c9a227;color:#000;font-weight:bold':'')+'">'+AGM[k]+'</button>').join('')+suBtn()+
  (!m?' <small>(automático'+(mnModoAuto(e,'fue')!=='n'||mnModoAuto(e,'des')!=='n'?': Fue '+AGM[mnModoAuto(e,'fue')]+', Des '+AGM[mnModoAuto(e,'des')]:'')+')</small>':'')+'</div>'}
function mnTirB(e,big){const sg=n=>(n>=0?'+':'−')+Math.abs(n|0),st=big?'flex:1 1 140px;padding:8px;font-weight:bold':'';
 return '<button type="button" data-mns="fue" data-id="'+e.id+'" style="'+st+'"'+(MN_YA?' disabled':'')+'>🎲 💪 Fuerza'+(e.sf!=null?' '+sg(e.sf):'')+'</button>'+
  '<button type="button" data-mns="des" data-id="'+e.id+'" style="'+st+'"'+(MN_YA?' disabled':'')+'>🎲 🤸 Destreza'+(e.sd!=null?' '+sg(e.sd):'')+'</button>'}
function mnCartaJ(e){const que=e.t==='agarrar'?'agarrarte':e.ef==='p'?'empujarte 5 pies':'derribarte',st=e.st;
 if(e.mio){let h='<div class="trE"><div class="trH">'+(e.t==='agarrar'?'✊ ':'🫸 ')+esc(e.na||'Alguien')+' intenta '+que+'</div>';
  if(st==='pend')return h+'<div>Salvación de <b>Fuerza o Destreza</b> (elegís) contra <b>CD '+e.cd+'</b>.</div>'+abTxt(e.fo,true)+mnModoH(e)+'<div class="trow">'+mnTirB(e,true)+'</div></div>';
  h+='<div class="trR">'+mnTir(e)+'</div><div style="font-size:17px;font-weight:bold;color:'+(e.ok?'#2e7d32':'#c62828')+'">'+(e.ok?'✅ ¡Resististe!':'❌ No pudiste resistir')+'</div>';
  return h+(e.ok?'':'<div><small>'+(st==='ok'?'✔ Quedaste '+mnRes(e)+'.':st==='no'?'El DM lo dejó pasar.':'El DM lo aplica.')+'</small></div>')+'</div>'}
 const q=e.t==='agarrar'?'agarrar':e.ef==='p'?'alejar':'derribar';
 let h='<div class="trE"><div class="trH">'+(e.t==='agarrar'?'✊':'🫸')+' Intentás '+q+' a '+esc(e.no||'?')+' <small>(CD '+e.cd+')</small></div>';
 if(st==='pend')return h+'<div>⏳ Esperando su salvación…</div></div>';
 return h+'<div class="trR">'+mnTir(e)+'</div><div style="font-weight:bold;color:'+(e.ok?'#c62828':'#2e7d32')+'">'+(e.ok?'✖ Resistió':'✔ No pudo resistir')+'</div>'+
  (e.ok?'':'<div><small>'+(st==='ok'?'✔ Quedó '+mnRes(e)+'.':st==='no'?'El DM lo dejó pasar.':'El DM lo aplica.')+'</small></div>')+'</div>'}
function mnCartaD(e){const hecho=e.st==='ok'||e.st==='no';
 let h='<div class="trE'+(hecho?' hecho':'')+'"><div style="text-align:left">'+(e.t==='agarrar'?'✊':'🫸')+' <b>'+esc(e.na||'?')+'</b> → <b>'+esc(e.no||'?')+'</b> <small>'+MNEF[mnQue(e)]+' · CD '+e.cd+'</small></div>';
 if(e.st==='pend')return h+'<div>⏳ Falta su salvación de Fuerza o Destreza'+(e.pj?' <small>(la tira el jugador)</small>':'')+'</div>'+abTxt(e.fo)+mnModoH(e)+
  '<div class="trow">'+mnTirB(e)+'<button type="button" data-mno="1" data-id="'+e.id+'">✔ Resistió</button><button type="button" data-mno="0" data-id="'+e.id+'">✖ Falló</button></div></div>';
 h+='<div>'+mnTir(e)+' → '+(e.ok?'✔ resistió':'✖ falló')+'</div>';
 if(e.st==='res'){if(e.ok)return h+'<div><button type="button" data-mna="0" data-id="'+e.id+'">OK</button><button type="button" data-mna="1" data-id="'+e.id+'"><small>Aplicar igual</small></button></div></div>';
  const ot=e.t==='empujar'?(e.ef==='p'?'d':'p'):null;
  return h+'<div class="trow"><button type="button" data-mna="1" data-id="'+e.id+'" style="font-weight:bold"'+(MN_YA?' disabled':'')+'>✔ Aplicar: '+(e.t==='agarrar'?'Agarrado':e.ef==='p'?'alejar 5 pies':'Derribado')+'</button>'+
   (ot?'<button type="button" data-mna="1" data-ef="'+ot+'" data-id="'+e.id+'"'+(MN_YA?' disabled':'')+'>'+(ot==='p'?'🫸 Mejor alejarlo':'🫸 Mejor derribarlo')+'</button>':'')+
   '<button type="button" data-mna="0" data-id="'+e.id+'">Ignorar</button>'+(z=>z&&z.q?'<button type="button" data-mna="0" data-res="1" data-id="'+e.id+'">👑 Resistir ('+z.q+'/'+z.mx+')</button>':'')(e.pj?null:csRes({f:e.fo}))+'</div></div>'}
 return h+'<div><small>'+(e.st==='ok'?'✔ Aplicado: '+mnRes(e)+'.':'Ignorado.')+'</small></div></div>'}
function mnOvEl(){let o=$('mnOv');const p=document.fullscreenElement||document.body;
 if(!o){o=document.createElement('div');o.id='mnOv';o.hidden=true;
  o.style.cssText='position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:77;width:min(460px,calc(100% - 16px));max-height:60vh;overflow:auto;background:#fffdf3;color:#222;border:3px solid #8d6e63;border-radius:10px;box-shadow:0 4px 18px rgba(0,0,0,.5);padding:8px 10px;font:14px Tahoma,Verdana,sans-serif';
  ['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>o.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
  o.addEventListener('click',mnOvClick)}
 if(o.parentNode!==p)p.appendChild(o);return o}
function pintarMn(){if(TV||modo==='local')return;const dm=modo==='dm';
 const L=MEV.filter(e=>dm?(e.st==='pend'||e.st==='res'||+e.id>MNV):((e.mio&&(e.st==='pend'||+e.id>MNV))||(e.yo&&+e.id>MNV))),mx=Math.max(0,...L.map(e=>+e.id));
 const mia=!dm&&L.some(e=>e.mio&&e.st==='pend'),mostrar=L.length&&(mx>MNMIN||mia);
 if(mx>MNMX){if(MNMX||mia)try{navigator.vibrate&&navigator.vibrate(mia?[200,80,200]:[100])}catch(e){}MNMX=mx}
 const sig=mostrar?JSON.stringify([L,MNM,MN_YA,dm]):'';if(sig===MNSIG&&(!mostrar||$('mnOv')))return;MNSIG=sig;
 if(!mostrar){const o=$('mnOv');if(o){o.hidden=true;o.innerHTML=''}return}
 const o=mnOvEl(),abiertos=L.some(e=>(dm&&(e.st==='pend'||e.st==='res'))||(e.mio&&e.st==='pend'));
 o.innerHTML=(dm?'<div class="trH">✊ Agarrar y empujar</div>'+L.slice(-5).map(mnCartaD).join(''):L.slice(-3).map(mnCartaJ).join(''))+
  '<div style="margin-top:6px">'+(dm&&abiertos?'<button type="button" data-mnl="1">Más tarde</button>':'')+(!abiertos?'<button type="button" data-mnok="1">OK</button>':'')+'</div>';
 o.hidden=false}
async function mnOvClick(ev){const b=ev.target.closest('button');if(!b)return;
 if(b.dataset.mnm){const id=+b.dataset.id;MNM[id]=MNM[id]===b.dataset.mnm?null:b.dataset.mnm;pintarMn();return}
 if(b.dataset.mnok){mnVisto();MNMIN=Math.max(MNMIN,...MEV.map(x=>+x.id));pintarMn();return}
 if(b.dataset.mnl){MNMIN=Math.max(MNMIN,...MEV.map(x=>+x.id));pintarMn();estado('✊ Lo pendiente sigue esperando: vuelve a aparecer con el próximo intento.');return}
 if(MN_YA)return;const id=+b.dataset.id,e=MEV.find(x=>+x.id===id);if(!e)return;
 MN_YA=true;pintarMn();let r;
 try{if(b.dataset.mns)r=await sb.rpc('maniobra_salvar',{p_ev:id,p_car:b.dataset.mns,p_modo:mnModo(e,b.dataset.mns)});
  else if(b.dataset.mno!=null)r=await sb.rpc('maniobra_salvar',{p_ev:id,p_car:'fue',p_modo:'n',p_ok:b.dataset.mno==='1'});
  else r=await vdO(sb.rpc('maniobra_aplicar',Object.assign({p_ev:id,p_on:b.dataset.mna==='1'},b.dataset.ef?{p_ef:b.dataset.ef}:{})))}catch(x){r={error:x}}
 MN_YA=false;
 if(r.error){aviso(r.error.message||String(r.error));MNSIG='';pintarMn();return}
 const d=r.data||{};
 if(b.dataset.mns)try{navigator.vibrate&&navigator.vibrate(d.ok?[60,40,60]:[120])}catch(x){}
 if(b.dataset.res){const h=hpDe(ficha((MEV.find(x=>+x.id===id)||{}).fo)||{});if(h&&h.c)await resMover(h.c.id,1)}
 if(b.dataset.mna==='1'&&d.st==='ok'){
  if(d.ef==='p')await mnEmpujar(d.fa,d.fo);
  estado('✔ '+(e.no||'?')+' quedó '+mnRes(Object.assign({},e,{ef:d.ef||e.ef}))+'.')}
 mnPing();if(modo==='dm')await vidaCargar(true);await mnCargar();await ver(true);pintarCmb();AGRSIG='';pintarAg()}
// 🫸 alejar 5 pies: la casilla vecina libre que más se aleja de quien empuja (no cruza paredes ni objetos que bloquean)
async function mnEmpujar(fa,fo){const A=ficha(fa),O=ficha(fo);if(!O){aviso('No encuentro la ficha empujada en este mapa: movela a mano.');return}
 const dirs=S.forma==='hex'?HED:[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]],M=bordesMov(),d0=A?mnDist(A,O):0,ca=A?centroFicha(A):null;
 const otros=new Set();S.fichas.forEach(g=>{if(g.id!==O.id&&!esMuerta(g)&&!(g.talla<=1&&O.talla<=1))huella(g).forEach(c=>otros.add(c.a+','+c.b))});
 let best=null,bs=-1;
 dirs.forEach(([da,db])=>{const g={...O,a:O.a+da,b:O.b+db};
  if(A&&mnDist(A,g)<=d0)return;if(!pasoMov(M,O.a,O.b,da,db))return;if(objBloquea(g,g))return;
  if(huella(g).some(c=>otros.has(c.a+','+c.b)))return;
  const p=centroFicha(g),q=centroFicha(O),ux=q.x-(ca?ca.x:q.x),uy=q.y-(ca?ca.y:q.y),vx=p.x-q.x,vy=p.y-q.y,s=ca?(ux*vx+uy*vy)/((Math.hypot(ux,uy)||1)*(Math.hypot(vx,vy)||1)):0;if(s>bs){bs=s;best=g}});
 if(!best){aviso('🫸 No hay lugar para alejar a '+O.nombre+' (paredes u otras fichas): queda donde está.');return}
 O.a=best.a;O.b=best.b;op(sb.rpc('tablero_mover',{p_id:O.id,p_a:O.a,p_b:O.b})).then(()=>{if(HIST_OK)cargarLog();ver(true);if(znHay())znGolpes()});   // por el servidor: cuenta como entrar a un área 🔥
 pintarFichas();pintarHl();try{rtPing('tablero')}catch(e){}}
function mnIniciar(){if(TV||modo==='local')return;
 sb.rpc('maniobras_ev').then(r=>{if(r.error){if(faltaFn(r.error))MN_OK=false;AGRSIG='';pintarAg();return}
  MEV=Array.isArray(r.data)?r.data:[];MNMX=Math.max(0,...MEV.map(e=>+e.id));pintarMn()},()=>{});
 rtIniciar('maniobra',puOye('mn',mnCargar,{max:()=>MEV.some(e=>e.st==='pend'||e.st==='res')?12000:150000}));
 let n=0;setInterval(()=>{if(puVivo()||!MN_OK||document.hidden||!S.cmb)return;n++;
  const hay=MEV.some(e=>e.st==='pend'||e.st==='res');if(hay||n%2===0)mnCargar()},4000)}
// 🪽 vuelo: velocidad de vuelo (la del servidor, o la puesta a mano por el DM)
const vueDe=f=>Math.max(f.vux!=null?f.vux:(f.vu|0),efN(f,'fly'));
function vuePuede(f){if(!f||TV)return false;if(modo==='local'||modo==='dm')return true;
 if(!ALT_OK||!VU_OK)return false;if(S.deleg)return f.vis!==false;return esMia(f)}
var VUESIG='',VUE_YA=false,VUEF={};
// lo que el jugador escribió en 🪽 Vuelo de su ficha (para avisar si falta setup_vuelo2.sql)
function vueFicha(f){if(!f||f.tipo!=='pj'||!f.jugador||(f.jugador in VUEF))return;VUEF[f.jugador]='';
 sb.from('fichas').select('v:datos->>vuelo').eq('user_id',f.jugador).then(r=>{const d=r&&r.data&&(Array.isArray(r.data)?r.data[0]:r.data);VUEF[f.jugador]=((d&&d.v)||'').trim();if(VUEF[f.jugador]){VUESIG='';pintarVue()}},()=>{})}
function pintarVue(){const b=$('vueBox');if(!b)return;const f=ficha(sel);
 if(!f||!vuePuede(f)){b.hidden=true;VUESIG='';return}
 const vu=vueDe(f),al=f.al|0,jug=modo==='jug'&&!S.deleg,ras=!!f.ra&&!al,puRas=vu>0&&(RAS_OK||modo==='local'),sig=[f.id,vu,al,ras,puRas,f.vux,modo,VUE_YA,!!S.cmb].join('|');b.hidden=false;
 $('vueRes').textContent=al?'· a '+valTxt(al)+' del suelo':ras?'· volando a ras del suelo':'· en el suelo';
 if(sig===VUESIG)return;const ae=document.activeElement;if(ae&&ae.tagName==='INPUT'&&b.contains(ae))return;VUESIG=sig;
 const puede=!jug||vu>0,dis=VUE_YA?' disabled':'';if(jug&&!vu)vueFicha(f);
 $('vueIn').innerHTML='<div style="margin:2px 0">🪽 <b>'+esc(f.nombre)+'</b>: '+(al?'está a <b>'+valTxt(al)+'</b> del suelo'+(vu?' (vuela)':' (trepa o está arriba de algo)'):ras?'vuela <b>a ras del suelo</b> (0 pies)':'está en el suelo')+'. '+
   (vu?'<small>Velocidad de vuelo '+valTxt(vu)+'.</small>':'<small>'+(jug?(VUEF[f.jugador]?'⚠ En tu ficha pusiste vuelo «'+esc(VUEF[f.jugador])+'», pero el tablero todavía no lo lee: el DM tiene que correr setup_vuelo2.sql.':'Tu personaje no tiene velocidad de vuelo. Si vuela, cargala en tu <a href="ficha.html" target="_blank">Ficha PJ</a> (campo 🪽 Vuelo, por ejemplo 18 m); si es por un conjuro o trepa, pedile al DM que te la ponga.'):'Sin velocidad de vuelo: lo podés subir igual (trepa) o ponérsela abajo (el conjuro Volar da 60 pies).')+'</small>')+'</div>'+
  '<div class="trow">'+(al||ras?'':puRas?'<button type="button" data-vu="ras"'+dis+' title="Activa la velocidad de vuelo sin subir: después elegís si subís o seguís a ras del suelo">🪽 Volar</button>':'<button type="button" data-vu="5"'+(puede?'':' disabled')+dis+'>'+(vu||jug?'🪽 Volar':'▲ Subir 5')+'</button>')+
   (al||ras?'<button type="button" data-vu="+5"'+(puede?'':' disabled')+dis+'>▲ +5</button><button type="button" data-vu="+30"'+(puede?'':' disabled')+dis+'>▲ +30</button>'+(al?'<button type="button" data-vu="-5"'+dis+'>▼ −5</button>':'')+''+(ras&&velDe(f)===0?'':'<button type="button" data-vu="0"'+dis+'>⬇ Aterrizar</button>')+(al?'<button type="button" data-caer="1"'+dis+' title="Cae al suelo sin gastar movimiento. Si abajo hay otra ficha, cae en la casilla libre más cercana.">🪂 Dejarse caer</button>':''):'')+'</div>'+
  (al?'<small>🪂 Dejarse caer no gasta movimiento (⬇ Aterrizar baja volando y sí gasta). Daño de caída: '+(al>=10?Math.min(20,Math.floor(al/10))+'d6':'ninguno (menos de 10 pies)')+'.</small><br>':'')+
  (S.cmb&&jug?'<small>En combate subir o bajar gasta movimiento (1 pie por pie)'+(puRas?'; empezar a volar y aterrizar desde 0 pies, no':'')+'. En el aire no cuenta el terreno difícil y pasás por encima de los objetos más bajos.</small>':'<small>En el aire no cuenta el terreno difícil ni las subidas, y pasa por encima de los objetos más bajos que su altura.</small>')+
  (modo!=='jug'&&(VU_OK||modo==='local')?'<div class="trow" style="align-items:center;margin-top:3px"><small style="flex:1 1 150px">Velocidad de vuelo a mano (vacío = la de la ficha o el bestiario'+(f.vu?': '+valTxt(f.vu):'')+')</small><input type="number" id="vueX" min="0" max="600" step="5" value="'+(f.vux==null?'':f.vux)+'" style="width:80px"><button type="button" data-vx="60" title="El conjuro Volar da 60 pies de vuelo">✨ Volar (60)</button>'+(f.vux!=null?'<button type="button" data-vx="">↺ Automática</button>':'')+'</div>':'')}
var VUE3=true;   // false = falta setup_vuelo3.sql (tablero_volar sin p_lleva: lo agarrado no se va con quien vuela)
// ras = queda en el aire aunque sea a 0 pies
async function vueAlto(f,n,ras){n=clamp(n|0,0,500);ras=!!ras&&!n&&vueDe(f)>0&&(RAS_OK||modo==='local');if(n===(f.al|0)&&ras===!!f.ra||VUE_YA)return;const antes=f.al|0;
 const m=mvDe(f),srv=modo!=='local'&&VU_OK&&(modo==='jug'||!!m||RAS_OK);
 // ✊ lo que agarra sube y baja con ella (setup_vuelo3); en su turno, si eligió "lo soltás al moverte", lo suelta
 const AG=(VU_OK||modo==='local')&&S.cmb&&n!==antes?agarradas(f):[],lleva=!srv||!m||ARR_ON;let LV=[],SU=[];
 if(!srv){f.al=n;f.ra=ras;LV=AG;LV.forEach(x=>{x.al=n;x.ra=false});if(modo==='local')guardarLocal();else if(modo==='dm')persistirF([f].concat(LV));else{LV=[];op(sb.rpc('tablero_ficha_alto',{p_id:f.id,p_alt:n})).then(()=>ver(true))}}
 else{VUE_YA=true;pintarVue();const pr={p_id:f.id,p_alt:n};if(VUE3)pr.p_lleva=lleva;if(ras)pr.p_ras=true;
  let r;try{r=await sb.rpc('tablero_volar',pr)}catch(e){r={error:e}}
  if(r.error&&VUE3&&faltaFn(r.error)){VUE3=false;delete pr.p_lleva;try{r=await sb.rpc('tablero_volar',pr)}catch(e){r={error:e}}}
  VUE_YA=false;
  if(r.error){aviso(r.error.message||String(r.error));VUESIG='';pintarVue();return}
  const d=r.data||{};f.al=d.al!=null?d.al:n;f.ra=!!d.ra;if(m&&d.g!=null)m.g=d.g;if(m&&d.v!=null)m.v=d.v;
  if(Array.isArray(d.lv))LV=d.lv.map(ficha).filter(Boolean);LV.forEach(x=>{x.al=f.al;x.ra=false});if(Array.isArray(d.su))SU=d.su;
  if(d.op&&d.op.length)setTimeout(()=>avisoMapa(f.nombre+':'+opTxt(d)),50);if(d.fr)setTimeout(()=>frVi(d.fr),60);
  if(modo==='dm'&&!VUE3&&AG.length&&lleva){LV=AG;LV.forEach(x=>{x.al=f.al});persistirF(LV)}
  if(SU.length){AGMIO={};AGRSIG=''}
  try{rtPing('tablero');if(SU.length)rtPing('combate')}catch(e){}ver(true)}
 LUZFSIG='';VISC.k=null;VUESIG='';pintarVue();pintarLuzF();dibujarNiebla();pintarFichas();pintarHl();if(SU.length||m)pintarCmb();dibujarAlcance();rutMira();
 estado((ras?'🪽 '+f.nombre+(antes?' baja y vuela':' vuela')+' a ras del suelo: velocidad '+valTxt(velEf(f).v):n?'🪽 '+f.nombre+' '+(n>antes?'sube':'baja')+' a '+valTxt(n)+' del suelo':'🪽 '+f.nombre+' aterrizó')+
  (LV.length?' llevando a '+LV.map(x=>x.nombre).join(', '):'')+(m&&srv&&n!==antes?' (gastó '+valTxt(Math.abs(n-antes))+(LV.length&&arrMult(f,LV)>1?' ×2':'')+')':'')+'.'+
  (SU.length?' ✋ Soltó a '+SU.join(', ')+'.':'')+(AG.length&&lleva&&srv&&!VUE3&&modo==='jug'?' (Para que lo agarrado suba con '+f.nombre+', el DM tiene que correr setup_vuelo3.sql)':''))}
// 🪂 dónde cae: donde está si no pisa otra ficha ni un objeto que bloquea; si no, la casilla libre más cercana (hasta 6)
function caerDonde(f){const otros=new Set(),g0={...f,al:0};
 S.fichas.forEach(g=>{if(g.id!==f.id&&!esMuerta(g)&&!(g.talla<=1&&f.talla<=1))huella(g).forEach(c=>otros.add(c.a+','+c.b))});
 const libre=c=>!huella({...g0,a:c.a,b:c.b}).some(x=>otros.has(x.a+','+x.b))&&!objBloquea(g0,c);
 if(libre(f))return {a:f.a,b:f.b};let best=null,bd=99;
 for(let da=-6;da<=6;da++)for(let db=-6;db<=6;db++){const c={a:f.a+da,b:f.b+db},d=distancia(f,c);if(d<1||d>6||d>=bd)continue;if(libre(c)){best=c;bd=d}}
 return best}
// auto = motivo de la caída automática ("quedó Derribado"…): sin avisos de error (otro dispositivo puede haberla hecho caer antes)
async function vueCaer(f,auto){if(VUE_YA||!((f.al|0)>0))return false;const h=f.al|0,c=caerDonde(f),CON=[];if(!c){if(!auto)aviso('No hay ningún lugar libre cerca para caer.');return false}const mov=c.a!==f.a||c.b!==f.b;
 if(modo==='local'){f.al=0;f.a=c.a;f.b=c.b;agarradas(f).forEach(g=>{if((g.al|0)>0){CON.push([g,g.al|0]);g.al=0}});guardarLocal()}
 else{VUE_YA=true;pintarVue();let r;try{r=await sb.rpc('tablero_caer',{p_id:f.id,p_a:c.a,p_b:c.b,p_auto:!!auto})}catch(e){r={error:e}}VUE_YA=false;
  if(r.error){if(faltaFn(r.error)&&modo==='dm'){f.al=0;f.a=c.a;f.b=c.b;agarradas(f).forEach(g=>{if((g.al|0)>0){CON.push([g,g.al|0]);g.al=0}});persistirF([f].concat(CON.map(x=>x[0])));aviso('(Para que los jugadores también puedan dejarse caer, corré setup_caer.sql)')}
   else{if(!auto)aviso(faltaFn(r.error)?'Para dejarse caer, el DM tiene que correr setup_caer.sql.':(r.error.message||String(r.error)));VUESIG='';pintarVue();return false}}
  else{const d=r.data||{};f.al=0;if(d.a!=null){f.a=d.a;f.b=d.b}
   // ✊ lo que tenía agarrado en el aire cayó con ella (setup_vuelo3)
   if(Array.isArray(d.ar))d.ar.forEach(o=>{const g=ficha(o.id);if(g){g.al=0;if(o.a!=null){g.a=o.a;g.b=o.b}CON.push([g,o.h|0])}});
   try{rtPing('tablero')}catch(e){}ver(true)}}
 LUZFSIG='';VISC.k=null;VUESIG='';pintarVue();pintarLuzF();dibujarNiebla();pintarFichas();pintarHl();
 estado('🪂 '+f.nombre+(auto?' se cayó ('+auto+')':' se dejó caer sin gastar movimiento')+': '+valTxt(h)+(mov?' · abajo había otra ficha: cayó en la casilla libre más cercana':'')+'.');
 caerDano(f,h,auto);
 if(CON.length){estado('🪂 '+f.nombre+' cayó con '+CON.map(x=>x[0].nombre).join(', ')+' (lo tenía agarrado).');
  for(const[g,hg]of CON){await new Promise(z=>setTimeout(z,2500));caerDano(g,hg,'cayó con '+f.nombre)}}
 return true}
// 🎲 daño de caída: 1d6 cada 10 pies (máx. 20d6). Se tira en la mesa (todos lo ven); quien dirige elige ❤ Descontar o Ignorar en el cartel.
async function caerDano(f,h,auto){const n=h>=10?Math.min(20,Math.floor(h/10)):0;
 if(!n){caerCartel(f,h,auto,null,[]);return}
 let v=null,t=null;
 if(typeof DMESA!=='undefined'&&modo!=='local'){const r=await DMESA.tirar({'6':n},('🪂 Caída de '+f.nombre).slice(0,30),false,'n');
  if(r&&r.data){const g=(r.data.d||[]).find(x=>x.c==6)||(r.data.d||[])[0];v=g&&Array.isArray(g.v)?g.v:null;t=r.data.t}}
 if(!v){const a=new Uint32Array(n);crypto.getRandomValues(a);v=[...a].map(x=>1+x%6);t=null}
 if(t==null)t=v.reduce((s,x)=>s+x,0);
 await caeCargar();try{rtPing('conjuro')}catch(e){}
 caerCartel(f,h,auto,t,v)}
// cartel de caída: una fila por caída (hasta 4). Quien dirige ve ❤ Descontar / Ignorar; los demás, dados y resultado.
// ext = llegó de otro dispositivo por las tiradas de la mesa (DMESA.alNuevo): no se sabe la altura.
var CAEL=[],CAEN=0;
function caerCartel(f,h,auto,t,v,ext,md){
 if(t>0&&CAED.some(e=>caeIgual(e,(f&&f.nombre)||'',t,md))){pintarCae();return}   // le cayó encima a alguien: ya está en el cartel, con el reparto
 CAEL.push({k:++CAEN,f:f&&f.id?f:null,nom:(f&&f.nombre)||'¿?',h,auto,t,v:v||[],ext:!!ext,md,st:'pend',m:''});
 while(CAEL.length>4)CAEL.shift();
 pintarCae();try{if(navigator.vibrate)navigator.vibrate([40,40,80])}catch(e){}}
const caeDM=()=>modo==='dm'&&!TV;
function caeCerrar(){const b=$('caeRes');if(b)b.hidden=true;CAEL=[];CAED.forEach(e=>{if(!caeP(e))CAEV.add(caeK(e))});if(CAED.some(caeP))pintarCae()}
function pintarCae(){const p=!TV&&document.fullscreenElement||document.body;let b=$('caeRes');
 if(!b){b=document.createElement('div');b.id='caeRes';
  b.style.cssText='position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:75;background:#2a1414f2;color:#fff;border:3px solid #e0533c;border-radius:12px;padding:10px 16px;font:15px Tahoma,Verdana,sans-serif;text-align:center;box-shadow:0 4px 16px #000a;cursor:pointer;width:min(92vw,420px);max-height:76vh;overflow:auto';if(TV)b.style.zoom=Math.max(1,innerHeight/560)}
 b.onclick=e=>{const c=e.target.closest('[data-cev]');if(c){e.stopPropagation();caeClic(c);return}const x=e.target.closest('[data-cae]');
  if(x&&x.dataset.cae==='pl'){e.stopPropagation();CAEPL=!CAEPL;pintarCae();return}
  if(x){e.stopPropagation();const it=CAEL.find(z=>z.k==x.dataset.i);if(x.dataset.cae==='x'){caeCerrar();return}if(!it||it.st!=='pend')return;
   if(x.dataset.cae==='no'){it.st='no';pintarCae()}else caerAplicar(it);return}
  if(!CAED.some(caeP)&&!CAEL.some(z=>caeDM()&&z.st==='pend'&&z.t>0))caeCerrar()};
 if(b.parentNode!==p)p.appendChild(b);
 const EV=caeLis();if(!CAEL.length&&!EV.length){b.hidden=true;return}
 const dm=caeDM(),pe=EV.some(caeP),pl=pe&&CAEPL,pend=pe||dm&&CAEL.some(z=>z.st==='pend'&&z.t>0);
 b.title=pend?'':'Tocá para cerrar';
 const s0=b.scrollTop;b.innerHTML='<div style="text-align:right;margin:-4px -8px -6px 0">'+(pl?'<b style="float:left">'+(dm?'🪂 Caída por resolver':'🛡 ¡Te cayeron encima!')+'</b>':'')+'<button type="button" data-cae="'+(pe?'pl':'x')+'" title="'+(pl?'Abrir':pe?'Achicar':'Cerrar')+'" style="padding:0 8px">'+(pl?'▢':pe?'➖':'✖')+'</button></div>'+
  (pl?'':EV.map(e=>'<div class="caeE">'+caeEv(e)+'</div>').join('')+CAEL.map((it,i)=>'<div style="'+(i||EV.length?'border-top:1px solid #e0533c88;margin-top:8px;padding-top:8px':'')+'">'+
  '🪂 <b>'+esc(it.nom)+'</b> '+(it.ext?'se cayó':(it.auto?'se cayó ('+esc(it.auto)+')':'se dejó caer'))+(it.h!=null?' desde <b>'+esc(valTxt(it.h))+'</b>':'')+'<br>'+
  (it.t==null?'<span style="font-size:18px">Menos de 10 pies: sin daño</span>':
   '<span style="font-size:40px;font-weight:bold;color:#ffd54a;line-height:1.2">'+it.t+'</span> <span style="font-size:18px">de daño</span><br><small style="opacity:.85">🎲 '+it.v.length+'d6: '+it.v.join(', ')+'</small>')+
  (it.t>0?'<br>'+(it.st==='ok'?'<b style="color:#8be08b">✔ Descontado'+(it.m?': '+esc(it.m):'')+'</b>':it.st==='no'?'<b style="opacity:.8">✖ Ignorado: no se descontó</b>':it.st==='err'?'<b style="color:#ff9d8a">⚠ '+esc(it.m)+'</b>':
   dm?(it.st==='ya'?'<small>Descontando…</small>':'<div class="trow" style="justify-content:center;margin-top:4px"><button type="button" data-cae="ok" data-i="'+it.k+'">❤ Descontar '+it.t+'</button><button type="button" data-cae="no" data-i="'+it.k+'">Ignorar</button></div>'):
   '<small style="opacity:.75">El DM decide si se descuenta de la vida.</small>'):'')+'</div>').join(''));
 b.hidden=false;b.scrollTop=s0;clearTimeout(b._t);if(!pend)b._t=setTimeout(caeCerrar,15000)}
const caeG=f=>f.tipo==='pj'?{or:'k'}:null;   // el daño viene de una caída (Caída lenta del monje)
// quien cae y recibe daño queda Derribado (2024). CAETU = a quiénes se lo puso esto: si Caída lenta deja el daño en 0, pkVer se lo saca
const CAETU=new Set();
async function caeTumba(f){const v=f&&S.cmb&&hpDe(f),d=f&&f.tipo!=='pj'&&(crd(f)||{}).d;if(!v||!v.c||!(v.hp>0)||d&&/derribad|tumbad|prone/.test(sinTil(d.inmE||''))||(v.c.estados||[]).some(e=>e&&e.k==='derribado'))return;CAETU.add(f.id);await estPoner([f],'derribado')}
async function caeLevanta(f){const c=f&&CAETU.delete(f.id)&&combDe(f);if(!c)return;const a=(Array.isArray(c.estados)?c.estados:[]).filter(e=>e&&e.k!=='derribado');if(a.length!==(c.estados||[]).length)await estGuardar(c,{estados:a})}
async function caerAplicar(it){const f=it.f&&ficha(it.f.id)||S.fichas.find(g=>g.nombre===it.nom)||S.fichas.find(g=>g.nombre.startsWith(it.nom));
 if(!f){it.st='err';it.m='No encontré a '+it.nom+' en el tablero.';pintarCae();return}
 it.st='ya';pintarCae();
 try{if(S.cmb){await vidaAplicar([{f,d:-it.t,g:caeG(f)}]);await caeTumba(f);const v=hpDe(f);
   if(v&&v.hp!=null){it.st='ok';it.m=f.nombre+' '+hpTxt(v)}
   else if(v){it.st='ok'}
   else{it.st='err';it.m=f.nombre+' no está en el combate: no tiene PG que descontar.'}}
  else if(f.tipo==='pj'&&f.jugador){const r=await vdO(PK_OK===true?sb.rpc('pj_golpe',{p:{...caeG(f),fo:f.id,n:it.t}}):sb.rpc('dm_hp',{p_user:f.jugador,p_delta:-it.t}));if(r.data&&r.data.id)try{rtPing('golpe')}catch(e){}
   if(r.error){it.st='err';it.m=r.error.message}else{it.st='ok';try{rtPing('combate')}catch(e){}}}
  else{it.st='err';it.m='Sin combate en curso '+f.nombre+' no tiene PG: sumala al combate para llevar su vida.'}}
 catch(e){it.st='err';it.m=e.message||String(e)}
 pintarCae()}
// lo que tiraron otros dispositivos: "🪂 Caída de X" en las tiradas de la mesa
async function caerDeMesa(x){const g0=(x&&x.d||[])[0]||{},et=String(x.e||g0.l||g0.dl||g0.et||''),P='🪂 Caída de ';
 if(!et.startsWith(P))return;const nom=et.slice(P.length).trim();if(!nom)return;
 const g=(x.d||[]).find(z=>z.c==6)||g0,f=S.fichas.find(z=>z.nombre===nom)||S.fichas.find(z=>z.nombre.startsWith(nom));
 await caeCargar();caerCartel(f||{nombre:nom},null,null,x.t!=null?+x.t:null,Array.isArray(g.v)?g.v:[],true,x.id)}
// 🪂 caer sobre una criatura (setup_caer_encima): el servidor mira a quién le cae encima; acá se muestra y quien dirige confirma cada parte.
var CAED=[],CAE_OK=null,CAEV=new Set(),CAE1=true,CAEPL=false,CAEMX=0,CAE_ES=false,CAEM={};
const caeK=e=>e.id+':'+(e.no?'n':'')+(e.o?e.o.id+(e.o.ok==null?'?':e.o.ok):'')+(caeDM()?e.st:''),caeMia=e=>!!(e.o&&e.o.mio&&e.o.ok==null&&!e.no&&e.st==='abierto'),caeP=e=>caeDM()?e.st==='abierto':caeMia(e);
const caeLis=()=>CAED.filter(e=>caeP(e)||!CAEV.has(caeK(e)));
// la misma tirada llega también por la mesa: si ya está acá, no se repite
const caeIgual=(e,nom,t,md)=>e.md!=null&&e.md===md||e.tot===t&&!!e.n&&!!nom&&(e.n.startsWith(nom)||nom.startsWith(e.n));
async function caeCargar(){if(modo==='local'||CAE_OK===false)return;let r;try{r=await sb.rpc('caidas_ver',{p_tv:TV})}catch(e){return false}
 if(r.error){if(faltaFn(r.error)){CAE_OK=false;return}return false}
 CAE_OK=true;CAED=Array.isArray(r.data)?r.data:[];
 if(CAE1){CAE1=false;CAED.forEach(e=>{if(!caeP(e))CAEV.add(caeK(e))})}
 const n0=CAEL.length;CAEL=CAEL.filter(it=>it.st!=='pend'||!CAED.some(e=>caeIgual(e,it.nom,it.t,it.md)));
 const mx=Math.max(0,...CAED.filter(caeP).map(e=>+e.id));if(mx>CAEMX){CAEMX=mx;CAEPL=false;try{navigator.vibrate&&navigator.vibrate([40,40,80])}catch(e){}}
 if(caeLis().length||n0||$('caeRes')&&!$('caeRes').hidden)pintarCae()}
function caeEv(e){const dm=caeDM(),o=e.o,p=e.p,ap=e.ap||{},hizo=Object.values(ap).includes('si'),dis=CAE_ES?' disabled':'',nom=e.n||'Algo',
  bt=(k,v,t,on)=>'<button type="button" data-cev="'+k+'" data-i="'+e.id+'" data-v="'+esc(v)+'"'+(on?' class="on"':'')+dis+'>'+t+'</button>',fila=h=>'<div class="caeB">'+h+'</div>',
  una=(k,n,x,t)=>'<div class="caeF"><b>'+esc(n)+'</b> <span>'+x+'</span>'+(ap[k]==='si'?'<b class="ok">✔ '+(k==='d'?'Puesto':'Descontado')+'</b>':ap[k]==='no'?'<b class="no">✖ Ignorado</b>':dm?fila(bt('si',k,t)+bt('nada',k,'Ignorar')):'')+'</div>';
 let h='🪂 <b>'+esc(nom)+'</b> cayó'+(e.h!=null?' desde <b>'+esc(valTxt(e.h))+'</b>':'')+(o&&!e.no?' sobre <b>'+esc(o.n)+'</b>':'')+'<br><span class="caeT">'+e.tot+'</span> de daño<br><small>🎲 '+(e.v||[]).length+'d6: '+(e.v||[]).join(', ')+'</small>';
 if(dm&&e.cs&&!hizo)h+='<div class="caeQ">¿Sobre quién cayó?</div>'+fila(e.cs.map(c=>bt('el',c.o,esc(c.n),o&&o.id===c.o&&!e.no)).join(''));
 if(o&&!e.no){h+='<div class="caeQ">🛡 '+esc(o.n)+' · Destreza CD 15</div>'+
   (o.ok==null?o.mio?fila([['n','Normal'],['v','⬆ Ventaja'],['d','⬇ Desventaja']].map(([k,t])=>bt('modo',k,t,(CSM[o.id]||o.md||'n')===k)).join('')+suBtn())+abTxt(o.f||abYo(),true)+fila(bt('tirar',o.id,'🎲 Tirar salvación '+cjSg(o.m|0)))
     :'<div>⏳ Falta la salvación'+(o.pj?': la tira su jugador':'')+'</div>'+(dm?abTxt(o.f)+fila(bt('tirar',o.id,'🎲 Tirarla yo '+cjSg(o.m|0)+(o.md==='v'?' ⬆':o.md==='d'?' ⬇':''))):'')
    :'<div><b>'+(o.ok?'✅ La pasó':'❌ Falló')+'</b> <small>'+csTirT(o)+'</small></div>')}
 if(dm&&!hizo&&(o||e.no))h+=fila((o?bt('ok','true','✅ Pasó',!e.no&&o.ok===true)+bt('ok','false','❌ Falló',!e.no&&o.ok===false):'')+bt('no',e.no?'false':'true','🚫 No le cayó encima',!!e.no));
 if(p)h+=una('c',nom,'recibe <b>'+p.c+'</b>','❤ Descontar '+p.c)+(o&&!e.no?p.v>0?una('v',o.n,'recibe <b>'+p.v+'</b>','❤ Descontar '+p.v):o.ok?'<div class="caeF"><b>'+esc(o.n)+'</b> no recibe nada</div>':'':'')+(p.d&&o?una('d',o.n,'queda '+ETK.derribado.ic+' Derribado',ETK.derribado.ic+' Ponerlo'):'');
 if(CAEM[e.id]&&dm)h+='<div class="caeM">⚠ '+esc(CAEM[e.id])+'</div>';
 if(!dm&&e.st==='abierto'&&!caeMia(e))h+='<small class="caeN">El DM decide si se descuenta de la vida.</small>';
 return h}
async function caeClic(x){const id=+x.dataset.i,k=x.dataset.cev,v=x.dataset.v,e=CAED.find(z=>+z.id===id);if(!e||CAE_ES)return;
 if(k==='modo'){CSM[e.o.id]=v;pintarCae();return}
 let n,a;if(k==='tirar'){n='conjuro_salvar';a={p_obj:+v};if(!caeDM())a.p_modo=CSM[v]||e.o.md||'n'}
 else if(k==='si'||k==='nada'){n='caida_aplicar';a={p_ev:id,p_q:v,p_on:k==='si'}}
 else{n='caida_fijar';a={p_ev:id,p_k:k,p_v:v}}
 CAE_ES=true;delete CAEM[id];pintarCae();let r;try{r=k==='si'?await vdO(sb.rpc(n,a)):await sb.rpc(n,a)}catch(z){r={error:z}}CAE_ES=false;
 if(r.error)CAEM[id]=r.error.message||String(r.error);
 else if(r.data&&r.data.sin)CAEM[id]=(v==='c'?e.n:e.o.n)+' no está en un combate: sumalo para llevar su vida y sus estados.';
 else{try{['conjuro','dados'].concat(k==='si'?['combate','tablero']:[]).forEach(c=>rtPing(c))}catch(z){}
  if(k==='si'){await vidaCargar(true);if(v==='c')await caeTumba(ficha(e.f));ESTSIG='';pintarEst();estIconos();dibujarAlcance();ver(true)}}
 if(await caeCargar()===false||CAEM[id])pintarCae()}
function caeIniciar(){if(modo==='local')return;const oye=puOye('cj',caeCargar);caeCargar();rtIniciar('conjuro',oye);setInterval(()=>{if(!puVivo()&&!document.hidden&&(S.cmb||CAED.length))caeCargar()},6000)}

// caída automática: si una ficha en el aire queda Derribada, con velocidad 0 (Agarrada, Apresada, Paralizada, Petrificada, Inconsciente) o en 0 PG.
// Solo al CAMBIAR el estado (si el DM la vuelve a subir con el mismo estado, se queda: sirve para las que flotan).
// Lo hace quien dirige para cualquier ficha y cada jugador para su PJ (el servidor deja caer una sola vez).
var CAEK={},CAEG={},CAE_YA=false;
// ✊ ficha que agarra a f ({} si no se sabe quién; null si no está agarrada)
function agQuien(f){const s=estF(f),e=Array.isArray(s)?s.find(o=>o&&o.k==='agarrado'):null;if(!e)return null;if(e.c==null)return {};
 return S.fichas.find(o=>o.id!==f.id&&String(cmbIdDe(o))===String(e.c))||{}}
function caerCond(f){if(!S.cmb)return '';if(esMuerta(f)||esCaido(f))return 'quedó en 0 PG';
 const E=estEf(estF(f)),gq=agQuien(f);let all=E.dir.map(e=>e.k).concat(E.der);
 if(gq&&gq.id&&(gq.al|0)>0)all=all.filter(k=>k!=='agarrado');   // la sostiene en el aire quien la agarra
 const q=ETQUIETO.find(k=>all.includes(k));
 if(q)return 'quedó '+ETK[q].n+', velocidad 0';return all.includes('derribado')?'quedó Derribado':''}
async function caerMira(){if(TV||modo==='local'||!S.cmb||CAE_YA)return;const L=[];
 S.fichas.forEach(f=>{let m=caerCond(f),prev=CAEK[f.id];CAEK[f.id]=m;
  const ag=!!agQuien(f),pg=CAEG[f.id];CAEG[f.id]=ag;
  // ✊ la soltaron en el aire y no vuela: cae
  if(pg===true&&!ag&&!m&&(f.al|0)>0&&!(vueDe(f)>0)){m='lo soltaron en el aire';prev=''}
  if(prev===undefined||!m||prev===m||!((f.al|0)>0))return;
  if(modo==='dm'||(modo==='jug'&&!S.deleg&&f.tipo==='pj'&&f.jugador===S.yo))L.push([f,m])});
 if(!L.length)return;CAE_YA=true;try{for(const[f,m]of L)await vueCaer(f,m)}finally{CAE_YA=false}}
$('vueIn').addEventListener('click',e=>{if(e.target.closest('[data-caer]')){const f=ficha(sel);if(f)vueCaer(f);return}
 const x=e.target.closest('[data-vx]');if(x){const i=$('vueX');if(i){i.value=x.dataset.vx;i.dispatchEvent(new Event('change',{bubbles:true}))}return}
 const t=e.target.closest('[data-vu]');if(!t)return;const f=ficha(sel);if(!f)return;const v=t.dataset.vu;
 if(v==='ras')vueAlto(f,0,true);else vueAlto(f,/^[+-]/.test(v)?(f.al|0)+parseInt(v):parseInt(v),v.charAt(0)==='-')});   // ▼ hasta 0 pies sigue volando; ⬇ Aterrizar pisa el suelo
$('vueIn').addEventListener('change',e=>{if(e.target.id!=='vueX')return;const f=ficha(sel);if(!f)return;const v=e.target.value.trim();
 f.vux=v===''?null:clamp(parseInt(v)||0,0,600);VUESIG='';if(modo==='local')guardarLocal();else persistirF([f]);pintarVue();pintarHl();
 estado('🪽 '+f.nombre+': '+(f.vux==null?'velocidad de vuelo automática.':'vuela '+valTxt(f.vux)+'.'))});
// tira de arriba: iniciativa + turno. CMBAB = desplegada (se recuerda en este dispositivo)
var CMBAB=false;try{CMBAB=localStorage.getItem('valdoriaCmbAb')==='1'}catch(e){}
var turnoT=document.createElement('div');turnoT.id='turnoT';
function pintarCmb(){rutMira();const t=$('cmbTurno'),i=$('alcInfo');if(!t||!i)return;
 if(S.cmb){const mio=modo==='jug'&&!S.deleg&&cmbMio();
  const quien=esc(S.cmb.n||(S.cmb.tipo==='pj'?'un jugador':'el DM'));let h;
  if(TV)h='⚔ <b>Combate</b> · Ronda '+S.cmb.ronda+' · Turno de <b>'+quien+'</b>';
  else{   // un renglón: ronda, de quién es y ⏭ · lo demás se despliega con ▾ (queda armado aunque esté cerrado)
   const leg=modo==='dm'?legAvisoT():'',ven=modo==='dm'?vencHtmlT():'',av=(leg?'👑':'')+(ven?'⏳':'');
   h='<div class="cmbL"><b class="cmbR">R'+S.cmb.ronda+'</b> <span class="cmbQ" title="Turno de '+quien+'">'+(mio?'<span class="miturno">¡Tu turno!</span>':'<span class="lg">Turno de </span><b>'+quien+'</b>')+'</span>'+
    (modo==='dm'||mio&&!mtOn()?'<span class="cmbC">'+turnoChips()+'</span>':'')+
    (modo==='dm'&&S.cmb.tipo!=='pj'&&acDe(turnoF()).length?'<button type="button" data-acc="1" title="Alientos, miradas y otras acciones con salvación">💨</button>':'')+
    (modo==='dm'||mio&&!mtOn()?'<button type="button" id="cmbPasB"'+(pasArm()?' class="arm"':'')+' title="'+(mio?'Terminar mi turno':'Pasa al siguiente en la iniciativa')+'">'+(pasArm()?'✔ ¿Seguro?<span class="lg"> Tocá otra vez</span>':'⏭<span class="lg"> '+(mio?'Terminar mi turno':'Pasar turno')+'</span>')+'</button>':'')+
    (av?'<span class="cmbAv" title="Hay avisos: tocá para verlos">'+av+'</span>':'')+'<button type="button" id="cmbMinB"'+(modo==='dm'?'':' class="solocel"')+' title="'+(CMBAB?'Achicar':'Ver más del turno')+'" aria-expanded="'+CMBAB+'">'+(CMBAB?'▴':'▾')+'</button></div>'+(modo==='dm'?acRecHtml()+muHtml()+(S.cmb.tipo==='pj'?mueFilaT(turnoF()):''):'')+
    '<div class="cmbX"><div class="cmbN">⚔ Combate · Ronda '+S.cmb.ronda+' · Turno de <b>'+quien+'</b></div>'+(modo==='dm'?'<div class="trow"><button type="button" id="cmbAtrB" title="Volver al turno anterior">⏮ Turno anterior</button><button type="button" id="cmbFinB">🏁 Terminar el combate</button><span id="cmbRevS"></span></div>'+
     (S.cmb.m===undefined?'<small>(corré setup_tablero19.sql para ver 💀 y el turno de las criaturas)</small>':'')+leg+ven:'')+'</div>'}
  if(t._h!==h){t._h=h;t.innerHTML=h}pintarRevB();if(!TV){turnoT.classList.toggle('ab',CMBAB);turnoT.classList.toggle('mio',mio)}}
 else if(t._h!==''){t._h='';t.innerHTML=''}
 if(!TV)vista.classList.toggle('contira',!!S.cmb);
 if(SUMP&&SUMP.size&&!S.cmb)sumCerrar();if(modo==='dm'&&!TV&&S.cmb)vidaCargar();pintarVida();pintarDmg();iniCargar();pintarAg();
 if(TV)cmbBar.style.visibility=S.cmb?'':'hidden';else mtPintar();
 const f=ficha(sel);
 if(f&&puedeMover(f)){const VE=velEf(f),m=mvDe(f),V=m?m.v|0:VE.v,u=usado(f),R=movResto(f,V);
  i.textContent=f.nombre+': velocidad '+valTxt(V)+(!S.cmb?' ('+valTxt(Math.min(600,2*V))+' corriendo)':(u?' · gastaste '+valTxt(u):'')+(R.x?' · 🏃 +'+valTxt(R.x):'')+' · te quedan '+valTxt(R.w)+(R.corre&&V?' (+'+valTxt(V)+' si corrés)':''))+(VE.txt?' · '+VE.txt:'')+
   (modo==='jug'&&!S.deleg&&XP_OK&&S.xp!==false&&!S.cmb?(VU_OK&&S.xp1?' · 👣 Exploración de a una casilla: tocá una celda vecina por vez.':' · 🚶 Exploración: tu ficha camina casilla por casilla.'):'')}
 else i.textContent=ALC_ON?'Tocá una ficha para ver hasta dónde puede llegar.':''}
$('alcVer').onchange=e=>{ALC_ON=e.target.checked;dibujarAlcance();pintarCmb()};
$('bVel').onclick=()=>{const f=elegida();if(!f)return;const v=prompt('Velocidad de '+f.nombre+' (en pies)',velDe(f));if(v===null)return;const n=parseInt(v);
 if(!(n>=0&&n<=600)){aviso('Poné un número de 0 a 600 pies.');return}f.vel=n;persistirF([f]);pintarHl();estado(f.nombre+': velocidad '+valTxt(n)+'.')};
// trae la velocidad de cada ficha desde la ficha del jugador o desde el bestiario
$('bVelSync').onclick=async()=>{
 const[fi,cr]=await Promise.all([sb.from('fichas').select('user_id,vel:datos->>vel'),sb.from('criaturas').select('id,vel:datos->>vel')]);
 if(fi.error||cr.error){aviso((fi.error||cr.error).message);return}
 const mp={};(fi.data||[]).forEach(x=>{mp['p'+x.user_id]=leerVel(x.vel)});(cr.data||[]).forEach(x=>{mp['c'+x.id]=velCr(x.vel)});
 const cam=[];S.fichas.forEach(f=>{const v=(f.tipo==='pj'&&f.jugador)?mp['p'+f.jugador]:(f.cid?mp['c'+f.cid]:null);if(v!=null&&v!==f.vel){f.vel=v;cam.push(f)}});
 if(!cam.length){aviso('Las velocidades ya están al día (o no se pudieron leer).',true);return}
 aviso('',true);persistirF(cam);pintarHl();estado('Velocidad actualizada en '+cam.length+' ficha'+(cam.length==1?'':'s')+'.')};
/* ---------- mapas: biblioteca con carpetas por sesión, dueño y miniatura (solo quien dirige) ---------- */
let MAPS=[],MAPA=null,MAPS_OK=false,MAPV2=false,SESS=[],ESCS=[],ESC_OPT='',MQ='',MDM='todos',MCARP=null,tmMini=null;
const MOPEN=new Set(),SESICO={prep:'✏️',lista:'✅',jugada:'🎲',arch:'📦'};
try{MCARP=localStorage.getItem('valdoriaMapCarp')}catch(e){}
async function cargarMapas(){if(modo!=='dm')return;
 const r=await MINI.mapas();
 if(r.error||!r.data){MAPS_OK=false;$('mapActual').textContent='';$('mapLista').innerHTML='<small><i>Para usar mapas corré setup_tablero7.sql en Supabase.</i></small>';return}
 MAPS_OK=true;MAPV2=(r.data.v||0)>=2;MAPS=r.data.maps||[];MAPA=r.data.actual;$('mapAuto').checked=r.data.auto!==false;
 if(!SESS.length&&!ESCS.length)await cargarEscenas();
 if(MCARP==null){const m=MAPS.find(x=>x.id===MAPA);MCARP=m&&m.s!=null?String(m.s):'todas'}
 pintarMapas();
 const m=MAPS.find(x=>x.id===MAPA);if(MAPV2&&m&&!m.mini&&!m.mk)miniSubeLuego();mapaPedido()}
// la lista trae una miniatura por mapa y pesa: con cada aviso de escena solo se vuelve a bajar si cambió el mapa en pantalla
async function mapaCambio(){if(modo!=='dm')return;const r=await sb.from('tablero_estado').select('mapa_id').eq('id',1).maybeSingle();if(r.error||!r.data||(r.data.mapa_id??null)!==(MAPA??null))await cargarMapas()}
// tablero.html?mapa=ID (desde el kit de la escena en Escenarios): ofrece abrir ese mapa
let MPED=(()=>{const v=+new URLSearchParams(location.search).get('mapa');return v>0?v:null})();
function mapaPedido(){if(MPED==null)return;const id=MPED;MPED=null;try{const u=new URL(location.href);u.searchParams.delete('mapa');history.replaceState(null,'',u)}catch(e){}
 const m=MAPS.find(x=>x.id===id);if(!m){aviso('Ese mapa no existe o es privado de otro DM.');return}
 if(id===MAPA){estado('«'+m.n+'» ya está en pantalla.');return}
 pedirAbrir(m)}
// sesiones (escenarios) y sus escenas, para las carpetas y el vínculo con escenas
const sesRango=s=>s.estado==='jugada'?1:s.estado==='arch'?2:0;
async function cargarEscenas(){
 let ec=await sb.from('escenarios').select('id,nombre,estado,fecha').order('nombre');
 if(ec.error)ec=await sb.from('escenarios').select('id,nombre').order('nombre');
 const es=await sb.from('escenas').select('id,escenario_id,orden,titulo').order('orden');
 SESS=ec.error?[]:(ec.data||[]).slice().sort((a,b)=>sesRango(a)-sesRango(b)||String(b.fecha||'9999').localeCompare(String(a.fecha||'9999'))||a.nombre.localeCompare(b.nombre));
 ESCS=es.error?[]:(es.data||[]);
 ESC_OPT=SESS.map(e=>{const l=ESCS.filter(x=>x.escenario_id===e.id);return l.length?'<optgroup label="'+esc(e.nombre)+'">'+l.map(escOpt).join('')+'</optgroup>':''}).join('')}
const escOpt=x=>'<option value="'+x.id+'">'+(x.orden+1)+'. '+esc(x.titulo||'(sin título)')+'</option>';
const fCorta=d=>d?String(d).slice(8,10)+'/'+String(d).slice(5,7):'';
const sesNom=id=>{const s=SESS.find(x=>x.id===+id);return s?s.nombre:'(sesión borrada)'};
const sesTxt=s=>(SESICO[s.estado]||'🎬')+' '+s.nombre+(s.fecha?' · '+fCorta(s.fecha):'');
function opcSes(){const a=SESS.filter(s=>!sesRango(s)),b=SESS.filter(s=>sesRango(s));
 return (a.length?'<optgroup label="Sesiones">'+a.map(s=>'<option value="'+s.id+'">'+esc(sesTxt(s))+'</option>').join('')+'</optgroup>':'')+
  (b.length?'<optgroup label="Jugadas y archivadas">'+b.map(s=>'<option value="'+s.id+'">'+esc(sesTxt(s))+'</option>').join('')+'</optgroup>':'')}
const opcCarp=todas=>(todas?'<option value="todas">📂 Todas las carpetas</option>':'')+'<option value="pl">🧩 Plantillas (sin sesión)</option>'+opcSes();
const escOptsDe=x=>MAPV2&&x.s!=null?ESCS.filter(e=>e.escenario_id===x.s).map(escOpt).join(''):ESC_OPT;
function cartaMapa(x){
 const on=x.id===MAPA,mm=MINI.mapaMini(x),es=!mm&&!!x.mk,bg=mm||(!es&&x.bt==='image'&&x.bu?x.bu:''),escN=x.e!=null?(ESCS.find(e=>e.id===x.e)||{}).titulo:null;
 const quien=!MAPV2?'':x.mio?(x.comp?'👥':'🔒 privado'):'🎭 '+esc(x.cn||'otro DM')+(x.comp?'':' 🔒');
 const info=[MCARP==='todas'&&MAPV2?(x.s==null?'🧩 Plantilla':esc(sesNom(x.s))):'',escN!==null&&x.e!=null?'🎬 '+esc(escN||'(escena)'):'',x.nf?x.nf+' ficha'+(x.nf>1?'s':''):'',quien,fechaHora(x.u)].filter(Boolean).join(' · ');
 let h='<div class="mcard'+(on?' on':'')+'" data-id="'+x.id+'"><div class="mth"'+(bg?' style="background-image:url(\''+esc(bg)+'\')"':'')+(es?MINI.mapa(x):'')+'>'+(bg?'':(x.bt==='video'?'🎞':'🗺'))+(on?'<span class="mon">✅ en pantalla</span>':'')+'</div>'+
  '<b>'+esc(x.n)+'</b><small>'+info+'</small><div class="trow">'+(on?'<button data-a="vers">🔄 Volver a cargar</button>':'<button data-a="abrir">▶ Abrir</button>')+'<button data-a="dup" title="Duplicar">📋</button></div>';
 if(MAPV2&&x.s==null&&SESS.length)h+='<label class="mlbl">➕ Usar en sesión <select data-a="usar"><option value="">(elegí)</option>'+opcSes()+'</select></label>';
 h+='<details'+(MOPEN.has(x.id)?' open':'')+'><summary>⚙ Más</summary>';
 if(x.ed!==false){
  if(MAPV2)h+='<label class="mlbl">📁 Carpeta <select data-a="carp">'+opcCarp(false)+'</select></label>';
  h+='<label class="mlbl">🎬 Escena <select data-a="esc"><option value="">(ninguna)</option>'+escOptsDe(x)+'</select></label>';
  h+='<div class="trow">'+(MAPV2&&x.mio?'<button data-a="comp">'+(x.comp?'🔒 Hacer privado':'👥 Compartir')+'</button>':'')+'<button data-a="ren">✏</button><button data-a="del">🗑</button></div>'}
 else h+='<small>Es de otro DM: podés abrirlo o duplicarlo (📋) para tener tu copia.</small>';
 return h+'</details></div>'}
function pintarMapas(){
 const m=MAPS.find(x=>x.id===MAPA),cs=$('mapCarp');
 $('mapActual').textContent=m?'· en pantalla: '+m.n:'· en pantalla: sin guardar';
 cs.innerHTML=opcCarp(true);cs.value=MCARP;if(cs.value!==MCARP){MCARP='todas';cs.value='todas'}
 cs.disabled=!MAPV2;$('mapDm').disabled=!MAPV2;$('mapDm').value=MDM;
 $('mapAv').innerHTML=MAPV2?'':'<i>Para ordenar los mapas en carpetas por sesión, con dueño y miniatura, corré setup_sesiones.sql en Supabase.</i>';
 const q=sinTil(MQ.trim().toLowerCase());
 const L=MAPS.filter(x=>(!MAPV2||MCARP==='todas'||(MCARP==='pl'?x.s==null:String(x.s)===MCARP))&&(!MAPV2||MDM==='todos'||(MDM==='mios'?x.mio:!x.mio))&&(!q||sinTil(x.n.toLowerCase()).includes(q)));
 L.sort((a,b)=>(b.id===MAPA)-(a.id===MAPA));
 $('mapLista').innerHTML=L.length?L.map(cartaMapa).join(''):'<small><i>'+(MAPS.length?'No hay mapas en esta carpeta con ese filtro.':'Todavía no hay mapas guardados.')+'</i></small>';
 L.forEach(x=>{const c=$('mapLista').querySelector('.mcard[data-id="'+x.id+'"]');if(!c)return;
  const e=c.querySelector('select[data-a="esc"]');if(e)e.value=x.e==null?'':String(x.e);
  const f=c.querySelector('select[data-a="carp"]');if(f)f.value=x.s==null?'pl':String(x.s)})}
const nomMapa=id=>(MAPS.find(x=>x.id===+id)||{}).n||'';
// escritura de mapas: devuelve la respuesta (o null si falló, con el aviso a la vista)
async function mres(p){pend++;let r=null;try{if(MOSP)await MOSP.catch(()=>{});r=await p;if(r&&r.error){aviso(r.error.message);r=null}}catch(e){aviso(String(e.message||e));r=null}finally{pend--}if(r)rtPing('tablero');return r}
async function mapaOp(p,msg,recargarTablero){const r=await mres(p);if(recargarTablero)undoLimpiar();await cargarMapas();if(recargarTablero)await ver('todo');if(msg&&r)estado(msg);return r}
// 🗺 Al mapa (telon.js): abre el mapa atado a esa escena. Con un combate en curso no cambia de mapa. Devuelve un aviso o ''
async function mapaTelon(id){await cargarMapas();const m=MAPS.find(x=>x.e===id);if(!m||m.id===MAPA)return '';
 if(S.cmb)return 'Hay un combate en curso: quedó el mapa que estaba.';await abrirMapa(m.id);return ''}
// ↩ después de una carta del mazo: el mapa que estaba antes
async function volverMapa(id){if(id===MAPA||!MAPS.some(m=>m.id===id))return '';if(S.cmb)return 'Hay un combate en curso: quedó el mapa que está.';await abrirMapa(id);return ''}
// carpeta elegida arriba para lo que se guarda nuevo
async function aCarpeta(id){if(!MAPV2||!id)return '';
 if(MCARP==null||MCARP==='todas'||MCARP==='pl')return ' en 🧩 Plantillas';
 const r=await mres(sb.rpc('tablero_mapa_carpeta',{p_id:id,p_sesion:+MCARP}));return r?' en «'+sesNom(MCARP)+'»':''}
async function abrirMapa(id,sinG){await mapaQuieto();if(!sinG)await miniSubir();await mapaOp(sb.rpc('tablero_mapa_abrir',sinG?{p_id:id,p_guardar:false}:{p_id:id}),'Mapa «'+nomMapa(id)+'» abierto.'+(sinG?' El anterior quedó como estaba guardado.':''),true);miniSubeLuego()}
// antes de cambiar de mapa: que no quede nada viajando (un ajuste que llega tarde se escribiría en el mapa nuevo)
async function mapaQuieto(){clearTimeout(tmMini);if(tmC){clearTimeout(tmC);flushCfg()}for(let i=0;i<50&&pend;i++)await new Promise(r=>setTimeout(r,100))}
/* ---------- 🔄 versiones: volver a cargar un guardado, o cambiar de mapa sin guardar (setup_mapas_ver.sql) ---------- */
const VERK={man:'💾 Guardado a mano',auto:'🔁 Guardado solo al cambiar de mapa',desc:'↩ Lo que había antes de descartar o recargar'};
const VERSQL='Para volver a un guardado o salir sin guardar, corré setup_mapas_ver.sql en Supabase.';
// {l: versiones} del mapa en pantalla, {falta:true} si no está el SQL, {error}
async function mapaVers(){if(MAPA==null)return{l:[]};const r=await sb.rpc('tablero_mapa_versiones');return r.error?(faltaFn(r.error)?{falta:true}:{error:r.error.message}):{l:r.data||[]}}
// cuadro con botones: devuelve el valor del que se tocó, o null (✖, afuera o Escape)
let MVOK=null;
function mapaCuadro(h){const o=$('mapOv');if(MVOK)MVOK(null);(document.fullscreenElement||document.body).appendChild(o);$('mapVBox').innerHTML=h;o.hidden=false;return new Promise(ok=>{MVOK=v=>{MVOK=null;o.hidden=true;ok(v)}})}
$('mapOv').addEventListener('click',e=>{const b=e.target.closest('[data-mv]');if(b){if(MVOK)MVOK(b.dataset.mv||null)}else if(e.target.id==='mapOv'&&MVOK)MVOK(null)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&MVOK){e.stopImmediatePropagation();e.preventDefault();MVOK(null)}},true);
document.addEventListener('fullscreenchange',()=>{if(MVOK)(document.fullscreenElement||document.body).appendChild($('mapOv'))});
['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>$('mapOv').addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
// qué hacer con el mapa en pantalla antes de irse: 'si' guardar, 'no' dejarlo como estaba guardado, null = quedarse
async function mapaSalir(tit,bot){const v=await mapaVers(),n=esc(nomMapa(MAPA)),g=(v.l||[]).find(x=>x.k!=='desc'),
  b=(k,t,s)=>'<button type="button" class="mvb" data-mv="'+k+'"><b>'+t+'</b><small>'+s+'</small></button>';
 return mapaCuadro('<b>'+tit+'</b><small>Los jugadores ven el cambio al instante.</small>'+
  (MAPA==null?'<p>⚠ Lo que está ahora en el tablero <b>no está guardado como mapa: se pierde</b>. Si lo querés, tocá Quedarme y después 💾 Guardar.</p>'+b('si',bot,'Lo que hay ahora no se guarda.'):
   b('si','💾 Guardar y '+bot.toLowerCase(),'«'+n+'» queda como está ahora.')+
   (v.falta?'<small>'+VERSQL+'</small>':b('no','🚪 '+bot+' sin guardar','«'+n+'» queda como en su último guardado'+(g?' ('+fechaHora(g.f)+')':'')+'.')))+
  b('','✖ Quedarme','No cambia nada.'))}
async function pedirAbrir(x){await mapaCambio();if(x.id===MAPA){estado('«'+x.n+'» ya está en pantalla.');return}
 const q=await mapaSalir('Abrir el mapa «'+esc(x.n)+'»','Abrir');if(q)await abrirMapa(x.id,q==='no')}
async function verVersiones(){
 if(!MAPS_OK){aviso('Para usar mapas corré setup_tablero7.sql en Supabase.');return}
 if(MAPA==null){avisoMapa('Este tablero todavía no está guardado como mapa: primero tocá 💾 Guardar.');return}
 await mapaQuieto();await mapaCambio();const id=MAPA,v=await mapaVers();if(v.falta||v.error){avisoMapa(v.falta?VERSQL:v.error);return}
 const n=(k,s,p)=>k?k+' '+(k>1?p:s):'',um=v.l.find(x=>x.k==='man');
 const q=await mapaCuadro('<b>🔄 Volver a cargar «'+esc(nomMapa(id))+'»</b><small>Elegí cómo querés que quede: fichas, niebla, alturas, paredes, fondo y cuadrícula. Lo que hay ahora se guarda en esta misma lista, así que podés arrepentirte.'+(S.cmb?' La vida, los estados y los turnos del combate no cambian.':'')+'</small>'+
  (v.l.length?v.l.map(x=>'<button type="button" class="mvb'+(x===um?' ult':'')+'" data-mv="'+x.id+'"><b>'+VERK[x.k]+(x===um?' (el último)':'')+'</b><small>'+fechaHora(x.f)+' · '+([n(x.nf,'ficha','fichas'),n(x.na,'agregado','agregados'),n(x.nn,'casilla de niebla','casillas de niebla'),n(x.nm,'pared','paredes')].filter(Boolean).join(', ')||'vacío')+'</small></button>').join(''):'<p>Todavía no hay guardados.</p>')+
  '<button type="button" class="mvb" data-mv=""><b>✖ Cerrar</b></button>');
 if(!q)return;if(MAPA!==id){avisoMapa('Mientras tanto cambió el mapa en pantalla: no se tocó nada.');return}
 const x=v.l.find(z=>String(z.id)===q);await mapaQuieto();
 const r=await mapaOp(sb.rpc('tablero_mapa_recargar',{p_ver:+q}),'',true);TLB={m:undefined,f:'',t:0};TLSUC=false;
 if(r){avisoMapa('🔄 «'+nomMapa(id)+'» volvió a como estaba: '+fechaHora(x.f)+'.');miniSubeLuego()}}
$('bMapVer').onclick=$('tlVer').onclick=()=>verVersiones();
$('mapLista').addEventListener('toggle',e=>{const d=e.target;if(d.tagName!=='DETAILS')return;const c=d.closest('.mcard');if(!c)return;if(d.open)MOPEN.add(+c.dataset.id);else MOPEN.delete(+c.dataset.id)},true);
$('mapLista').onclick=e=>{const b=e.target.closest('button[data-a]');if(!b)return;const c=b.closest('.mcard');if(!c)return;const id=+c.dataset.id,a=b.dataset.a,x=MAPS.find(m=>m.id===id);if(!x)return;
 if(a==='abrir')pedirAbrir(x)
 else if(a==='vers')verVersiones()
 else if(a==='dup')mapaOp(sb.rpc('tablero_mapa_duplicar',{p_id:id}),'Mapa duplicado.')
 else if(a==='comp')mapaOp(sb.rpc('tablero_mapa_compartir',{p_id:id,p_on:!x.comp}),x.comp?'Ahora es privado: solo vos lo ves.':'Compartido: los otros DM lo ven y lo pueden duplicar.')
 else if(a==='ren'){const n=prompt('Nuevo nombre del mapa',x.n);if(n&&n.trim())mapaOp(sb.rpc('tablero_mapa_renombrar',{p_id:id,p_nombre:n.trim().slice(0,40)}))}
 else if(a==='del'){if(confirm('¿Borrar el mapa «'+x.n+'»? No se puede deshacer.'))mapaOp(sb.rpc('tablero_mapa_borrar',{p_id:id}),'Mapa borrado.')}};
$('mapLista').onchange=e=>{const s=e.target.closest('select[data-a]');if(!s)return;const c=s.closest('.mcard');if(!c)return;const id=+c.dataset.id,a=s.dataset.a;
 if(a==='esc')mapaOp(sb.rpc('tablero_mapa_escena',{p_id:id,p_escena:s.value?+s.value:null}),s.value?(MAPV2?'Mapa vinculado a la escena (queda en la carpeta de su sesión).':'Mapa vinculado a la escena.'):'Mapa desvinculado.');
 else if(a==='carp')mapaOp(sb.rpc('tablero_mapa_carpeta',{p_id:id,p_sesion:s.value==='pl'?null:+s.value}),s.value==='pl'?'Mapa movido a 🧩 Plantillas.':'Mapa movido a «'+sesNom(s.value)+'».');
 else if(a==='usar'&&s.value)mapaOp(sb.rpc('tablero_mapa_copiar',{p_id:id,p_sesion:+s.value}),'Copia de la plantilla guardada en «'+sesNom(s.value)+'».')};
$('mapCarp').onchange=e=>{MCARP=e.target.value;try{localStorage.setItem('valdoriaMapCarp',MCARP)}catch(x){}pintarMapas()};
$('mapDm').onchange=e=>{MDM=e.target.value;pintarMapas()};
$('mapQ').oninput=e=>{MQ=e.target.value;pintarMapas()};
$('mapDet').addEventListener('toggle',()=>{if($('mapDet').open&&modo==='dm'&&MAPS_OK)cargarEscenas().then(pintarMapas)});
$('mapAuto').onchange=e=>{op(sb.rpc('tablero_auto_mapa_set',{p_on:e.target.checked}));estado(e.target.checked?'Al mostrar una escena se abre su mapa.':'Mostrar una escena ya no cambia el mapa.')};
$('bMapGuardar').onclick=async()=>{
 if(!MAPS_OK){aviso('Para usar mapas corré setup_tablero7.sql en Supabase.');return}
 let n=null;if(MAPA==null){n=prompt('Nombre para guardar este tablero como mapa');if(!n||!n.trim())return;n=n.trim().slice(0,40)}
 const r=await mres(sb.rpc('tablero_mapa_guardar',{p_nombre:n,p_nuevo:false}));if(!r)return;
 const donde=n?await aCarpeta(r.data):'';await cargarMapas();tlGuardado();await miniSubir();estado('Mapa guardado'+donde+'.')};
$('bMapNuevoG').onclick=async()=>{
 if(!MAPS_OK){aviso('Para usar mapas corré setup_tablero7.sql en Supabase.');return}
 const n=prompt('Nombre del mapa nuevo (copia de lo que ves ahora)');if(!n||!n.trim())return;
 const r=await mres(sb.rpc('tablero_mapa_guardar',{p_nombre:n.trim().slice(0,40),p_nuevo:true}));if(!r)return;
 const donde=await aCarpeta(r.data);await cargarMapas();await miniSubir();estado('Guardado como mapa nuevo'+donde+'.')};
$('bMapVacio').onclick=async()=>{
 if(!MAPS_OK){aviso('Para usar mapas corré setup_tablero7.sql en Supabase.');return}
 const n=prompt('Nombre del mapa vacío');if(!n||!n.trim())return;
 const q=await mapaSalir('Abrir el mapa vacío «'+esc(n.trim().slice(0,40))+'»','Abrir');if(!q)return;
 await mapaQuieto();if(q==='si')await miniSubir();
 const r=await mres(sb.rpc('tablero_mapa_nuevo',{p_nombre:n.trim().slice(0,40),...(q==='no'?{p_guardar:false}:{})}));if(!r)return;
 undoLimpiar();const donde=await aCarpeta(r.data);await cargarMapas();await ver('todo');miniSubeLuego();estado('Mapa vacío abierto'+donde+'.')};
// miniatura: dibujo chico del mapa en pantalla (fondo, objetos y fichas). Si el fondo no deja copiarse, va sin fondo.
async function miniHacer(sinBg){try{
 const W=S.W||WD,H=S.H||HD,k=Math.min(240/W,170/H),w=Math.max(8,Math.round(W*k)),h=Math.max(8,Math.round(H*k));
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
 x.fillStyle='#37474f';x.fillRect(0,0,w,h);
 if(!sinBg&&S.bg&&S.bg.tipo&&S.bg.url){const bw=(S.fit?S.W:S.bgW)||W,bh=(S.fit?S.H:S.bgH)||H;let src=null;
  if(S.bg.tipo==='video'){const v=$('bgBox').querySelector('video');if(v&&v.readyState>=2)src=v}
  else src=await new Promise(ok=>{const i=new Image();i.crossOrigin='anonymous';const t=setTimeout(()=>ok(null),6000);i.onload=()=>{clearTimeout(t);ok(i)};i.onerror=()=>{clearTimeout(t);ok(null)};i.src=S.bg.url});
  if(src)x.drawImage(src,0,0,bw*k,bh*k)}
 if(!sinBg)for(const cp of (S.bgc||[])){const im=await new Promise(ok=>{const i=new Image();i.crossOrigin='anonymous';const t=setTimeout(()=>ok(null),6000);i.onload=()=>{clearTimeout(t);ok(i)};i.onerror=()=>{clearTimeout(t);ok(null)};i.src=cp.u});   // 🧩 fotos del mosaico
  if(!im)continue;const C=mosCen(cp),w2=cp.w*S.size*k,h2=cp.h*S.size*k;x.save();x.translate(C.x*k,C.y*k);x.rotate(cp.g*Math.PI/180);x.drawImage(im,-w2/2,-h2/2,w2,h2);x.restore()}
 const s=Math.max(2,S.size*k*.8);x.fillStyle='rgba(150,120,85,.9)';
 S.agr.forEach(o=>{if(esObj(o))huellaObj(o).forEach(q=>{const p=centroCelda(q.a,q.b);x.fillRect(p.x*k-s/2,p.y*k-s/2,s,s)})});
 S.fichas.forEach(f=>{const p=posFicha(f),r=Math.max(4,anchoFicha(f)*k*.6);x.beginPath();x.arc(p.x*k,p.y*k,r,0,Math.PI*2);
  x.fillStyle=f.tipo==='pj'?'#42a5f5':f.tipo==='criatura'?'#ef5350':'#ffca28';x.fill();x.lineWidth=1;x.strokeStyle='#000';x.stroke()});
 return c.toDataURL('image/jpeg',.72)}catch(e){return sinBg?null:miniHacer(true)}}
async function miniSubir(){if(!MAPV2||MAPA==null||modo!=='dm')return;const u=await miniHacer();if(!u)return;
 const r=await sb.rpc('tablero_mapa_mini',{p_id:MAPA,p_mini:u});
 if(!r.error){const m=MAPS.find(x=>x.id===MAPA);if(m){m.mini=u;pintarMapas()}}}
function miniSubeLuego(){clearTimeout(tmMini);tmMini=setTimeout(miniSubir,3500)}
/* ---------- áreas de efecto: radio, cubo, cono y línea (solo en tu pantalla, como la regla) ---------- */
const AMODOS=[['medir','📏','Medir'],['radio','⚪','Radio'],['cubo','▢','Cubo'],['cono','🔺','Cono'],['linea','➖','Línea']];
const ADEF={radio:20,cubo:30,cono:15,linea:30};
const AAYUDA={medir:'Arrastrá de un punto a otro para medir.',radio:'Radio: tocá para ubicar el centro; con la manija lo corrés. Afecta a las fichas dentro del radio. Arrastrar mueve el mapa.',cubo:'Cubo: tocá para ubicar su centro; con la manija lo corrés. El tamaño es el lado. Arrastrar mueve el mapa.',cono:'Cono: tocá para ubicar el vértice y arrastrá la manija de la punta para apuntar. Al final mide de ancho lo mismo que de largo.',linea:'Línea: tocá para ubicar el inicio y arrastrá la manija de la punta para apuntar. Elegí el largo y el ancho.'};
const ANOM={radio:'Radio',cubo:'Cubo',cono:'Cono',linea:'Línea'};
let AREA_M='medir',AREA_L=20,AREA_W=5,AREA_O='celda',AREA=null,ACELDAS=[],AFEC=new Set();
const pxFt=()=>(S.forma==='hex'?R3*S.size:S.size)/FT;
// ¿el punto (x,y) del mundo está dentro del área? (se usa con el centro de cada celda y de cada ficha)
// lv = a qué altura (pies, contando el suelo); sin lv o sin A.v se mira solo para los costados
function enEf(A,LF,WF,x,y,lv){const dx=x-A.x,dy=y-A.y,k=pxFt(),L=LF*k,e=Math.max(1,S.size*.02),V3=lv==null||A.v&&A.v.h===0?null:A.v;
 if(V3&&!(A.m==='linea'&&V3.h)){const en=h=>lv>=V3.z-.1&&lv<V3.z+h-.1,d=Math.hypot(dx,dy);
  if(A.m==='radio'){if(V3.h)return en(V3.h)&&d<=L+e;const X=(V3.x||0)*k;return Math.hypot(Math.max(0,d-X),Math.max(0,V3.z-lv,lv-(V3.t!=null?V3.t:V3.z))*k)<=L-X+e}
  if(A.m==='cubo')return en(V3.h||LF)&&Math.abs(dx)<=L/2+e&&Math.abs(dy)<=L/2+e;
  const c=Math.cos(A.ang),s=Math.sin(A.ang),u0=dx*c+dy*s,v=dy*c-dx*s,i=V3.i||0,w=(lv-V3.z)*k,u=u0*Math.cos(i)+w*Math.sin(i),o=w*Math.cos(i)-u0*Math.sin(i);
  return u>e&&u<=L+e&&(A.m==='cono'?Math.hypot(v,o)<=u/2+e:Math.abs(v)<=WF*k/2+e&&Math.abs(o)<=WF*k/2+e)}
 if(V3&&!(lv>=V3.z-.1&&lv<V3.z+V3.h-.1))return false;
 if(A.m==='radio')return Math.hypot(dx,dy)<=L+e;
 if(A.m==='cubo')return Math.abs(dx)<=L/2+e&&Math.abs(dy)<=L/2+e;
 const ca=Math.cos(A.ang),sa=Math.sin(A.ang),u=dx*ca+dy*sa,v=-dx*sa+dy*ca;
 if(A.m==='cono')return u>e&&u<=L+e&&Math.abs(v)<=u/2+e;
 return u>e&&u<=L+e&&Math.abs(v)<=WF*k/2+e}
function celdasArea(){const A=AREA,c0=celdaEn(A.x,A.y),R=Math.ceil((A.m==='cubo'?AREA_L*.75:Math.max(AREA_L,A.m==='linea'?AREA_W:0))/FT*1.25)+3,out=[];
 for(let da=-R;da<=R;da++)for(let db=-R;db<=R;db++){const a=c0.a+da,b=c0.b+db,c=centroCelda(a,b);if(enEf(A,AREA_L,AREA_W,c.x,c.y,A.v?elevC(a,b):null))out.push({a,b})}
 return out}
/* ---------- ↕ altura de las áreas (setup_altura_areas.sql) ----------
   AREA.v = {z altura del origen contando el suelo, t arriba de todo de quien la emite, x lo que mide desde su borde, h alto (cilindro, muro; 0 = solo el suelo), i inclinación en radianes}
   Una ficha ocupa un piso de 5 pies cada uno (Grande 2, Enorme 3, Gargantuesco 4) y alcanza con que uno esté adentro, igual que las casillas para los costados.
   Mismas cuentas que conjuro_toca del SQL: si cambia una, cambiar la otra. AREA_AL y AREA_I = altura y grados elegidos a mano (null = solos). AREA_H = alto (null = esfera, cubo o línea) */
var ALZ_OK=false,AREA_AL=null,AREA_I=null,AREA_H=null,ELV={},ALTF=[];
const altOn=()=>ALZ_OK||modo==='local',altCero=h=>{AREA_AL=AREA_I=null;AREA_H=h==null?null:+h};
function elevC(a,b){if(ELV.s!==S.agr||ELV.k!==AGSIG){const m=new Map();S.agr.forEach(g=>{if(g.vis===false)return;const k=g.a+','+g.b;if(g.t==='altura')m.set(k,g.v|0);else if(g.t==='profundidad'&&!m.has(k))m.set(k,-(g.v|0))});ELV={s:S.agr,k:AGSIG,m}}return ELV.m.get(a+','+b)||0}
const nivelF=f=>(f.al|0)+Math.max(...huella(f).map(c=>elevC(c.a,c.b))),pisosF=f=>clamp((f.talla||3)-2,1,4);
const alzDe=(f,x)=>{const n=nivelF(f);return{z:n,t:n+5*(pisosF(f)-1),x:x||0}};
function tocaEf(f,A,LF,WF){const v=A.v,cs=huella(f).map(c=>centroCelda(c.a,c.b));if(v&&v.h===0&&enAire(f))return false;
 if(!v||v.h===0)return cs.some(p=>enEf(A,LF,WF,p.x,p.y));const n=nivelF(f);for(let i=0;i<pisosF(f);i++)if(cs.some(p=>enEf(A,LF,WF,p.x,p.y,n+5*i)))return true;return false}
// la ficha que se ve en esa casilla (primero la que vuela más alto)
const altFi=(c,no)=>S.fichas.filter(f=>f!==no&&!znF(f)&&!fichaTapada(f)&&!esMuerta(f)&&huella(f).some(h=>h.a===c.a&&h.b===c.b)).sort((a,b)=>(b.al|0)-(a.al|0))[0]||null;
// cuánto hay que inclinar para apuntar de p (a la altura z) a lo que hay en w
function altMira(p,z,w,no){const c=celdaEn(w.x,w.y),D=Math.hypot(w.x-p.x,w.y-p.y)/pxFt(),o=altFi(c,no);if(D<2.5)return 0;const n=o?nivelF(o):0,q=o?clamp(z,n,n+5*(pisosF(o)-1)):elevC(c.a,c.b),i=Math.atan2(q-z,D);return Math.abs(i)<.05?0:i}
// al ubicar o apuntar: la altura sale sola de quien lanza, de quien vuela en esa casilla o del suelo
function altAuto(w){if(!AREA)return;const c=celdaEn(AREA.x,AREA.y),F=CJT.x?cjFuente():null,q=F&&F.f,cq=q&&centroFicha(q),dir=AREA.m==='cono'||AREA.m==='linea',
  o=dir&&q&&Math.hypot(cq.x-AREA.x,cq.y-AREA.y)<=anchoFicha(q)/2+S.size*.3?q:altFi(c);AREA.z0=o&&(dir||o.al>0)?nivelF(o):elevC(c.a,c.b);if(dir&&w)AREA.i0=altMira(AREA,AREA.z0,w,o)}
// una emanación mide desde todo el cuerpo de quien la lanza
function altEm(){const f=auAbierta();if(f)return f;if(!AREA||AREA.m!=='radio'||!CJT.x)return null;const F=cjFuente(),x=cjAbierto(F),a=x&&F.f&&cjArea(x.e);if(!a||!a.em)return null;const c=centroFicha(F.f);return Math.hypot(c.x-AREA.x,c.y-AREA.y)<2?F.f:null}
function areaV(){if(!AREA||AREA.m==='medir'||!altOn()||znPideYa())return null;const c=celdaEn(AREA.x,AREA.y),g=elevC(c.a,c.b);if(AREA_H===0&&AREA.m!=='cono')return{z:g,h:0};
 const f=AREA_AL==null&&AREA_H==null?altEm():null;if(f)return alzDe(f,AREA.ex);const dir=AREA.m==='cono'||AREA.m==='linea',v={z:AREA_AL!=null?g+AREA_AL:AREA.z0!=null?AREA.z0:g};
 if(AREA_H!=null&&AREA.m!=='cono')v.h=AREA_H;else if(dir){const i=AREA_I!=null?AREA_I*Math.PI/180:AREA.i0||0;if(i)v.i=+i.toFixed(4)}return v}
const altSobre=(A)=>{if(!A.v||A.v.h===0)return 0;const c=celdaEn(A.x,A.y);return Math.round(A.v.z-elevC(c.a,c.b))},altGr=v=>Math.round((v&&v.i||0)*180/Math.PI);
const altTx=A=>{const n=altSobre(A),i=altGr(A.v);return(n?' ↕ '+valTxt(n):'')+(i?(i>0?' ↗ ':' ↘ ')+Math.abs(i)+'°':'')};
// los botones: en la tira del celular van sin la forma
function altH(tira){if(AREA_M==='medir'||znPideYa())return'';if(!altOn())return tira||modo!=='dm'?'':'<small class="cjnot">Para que las áreas cuenten la altura de quien vuela corré los tres SQL de altura.</small>';
 const v=AREA&&AREA.v,m=AREA_M,dir=m==='cono'||m==='linea',B=(k,t,l)=>'<button type="button" data-alt="'+k+'" title="'+l+'" aria-label="'+l+'">'+t+'</button>';let h='';
 if(tira&&!(v&&(altSobre(AREA)||altGr(v)||AREA_AL!=null||AREA_I!=null||ALTF.length||S.fichas.some(f=>f.al>0&&!fichaTapada(f)))))return'';
 if(v){const e=AREA_AL==null&&AREA_H==null?altEm():null,i=altGr(v);
  h+=v.h===0?'<span>⬇ Solo alcanza a quien está en el suelo</span>':e?'<span>↕ Sale de '+esc(e.nombre)+' para todos lados'+(e.al>0?' (vuela a '+valTxt(e.al)+')':'')+'</span>':
   '<span>↕ '+(dir&&v.h==null?'Sale a':m==='cubo'||v.h!=null?'Base a':'Centro a')+' <b>'+valTxt(altSobre(AREA))+'</b></span>'+B('d','▼','Bajar 5 pies')+B('u','▲','Subir 5 pies')+
   (dir&&v.h==null?'<span>Apunta <b>'+(i?(i>0?'↗ ':'↘ ')+Math.abs(i)+'°':'derecho')+'</b></span>'+B('id','▼','Apuntar más abajo')+B('iu','▲','Apuntar más arriba'):'')+(AREA_AL!=null||AREA_I!=null?B('r','↺','Volver a la altura automática'):'')}
 if(!tira&&m!=='cono'){const k=AREA_H==null?'':AREA_H===0?'0':'h',O=[['',{radio:'Esfera',cubo:'Cubo',linea:'Línea'}[m]]];if(m!=='cubo')O.push(['h',m==='radio'?'Cilindro':'Muro']);O.push(['0','Solo el suelo']);
  h+='<select data-altf aria-label="Forma en altura">'+O.map(o=>'<option value="'+o[0]+'"'+(o[0]===k?' selected':'')+'>'+o[1]+'</option>').join('')+'</select>'+(k==='h'?'<label>Alto <input type="number" data-alth min="5" max="300" step="5" value="'+AREA_H+'"> pies</label>':'')}
 return(h?'<div class="csr altR">'+h+'</div>':'')+(ALTF.length?'<small class="cjnot">↕ Por la altura no llega a: '+ALTF.map(f=>esc(f.nombre)).join(', ')+'</small>':'')}
function altPintar(){['areaAlt','cjAlt'].forEach(i=>{const b=$(i);if(!b)return;const h=i==='areaAlt'&&CJT.x&&CJT.x.area?'':altH();if(b._h!==h&&!(b.contains(document.activeElement)&&document.activeElement.tagName==='INPUT')){b._h=h;b.innerHTML=h}})}
const altCambia=()=>{recalcArea();altPintar()};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-alt]');if(!b||!AREA||!AREA.v)return;const k=b.dataset.alt,d=k.endsWith('u')?1:-1;
 if(k==='r')altCero(AREA_H);else if(k[0]==='i')AREA_I=clamp(Math.round(altGr(AREA.v)/15)*15+15*d,-90,90);else AREA_AL=clamp(Math.round(altSobre(AREA)/5)*5+5*d,-200,500);altCambia()});
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset)return;if(t.dataset.altf!==undefined){AREA_H=t.value===''?null:t.value==='0'?0:AREA_M==='radio'?40:20;t.blur();altCambia()}
 else if(t.dataset.alth!==undefined){AREA_H=clamp(parseInt(t.value)||5,5,300);t.blur();altCambia()}});
function origenEn(w){const c=celdaEn(w.x,w.y);
 if(S.forma==='cuad'&&AREA_O==='esquina'){const s=S.size;return{x:Math.round((w.x-OX())/s)*s+OX(),y:Math.round((w.y-OY())/s)*s+OY()}}
 return centroCelda(c.a,c.b)}
function areaMover(w,ini){{const f=auAbierta();if(f){if(ini)estado('⭕ El área va con '+f.nombre+'. Para ubicarla en otro lado, destildá “Se mueve con”.');return}}
 if(w.x<0||w.y<0||w.x>S.W||w.y>S.H)return;
 {const F=CJT.x&&REG_ON&&zn2()?cjFuente():null,y=F&&cjAbierto(F),R=y&&F.f&&LECTOR.lee(y.e);if(R&&R.re&&R.re.pg&&AREA_M==='linea'){const c=centroFicha(F.f);if(Math.hypot(w.x-c.x,w.y-c.y)<S.size*.4)return;const q=Math.PI/12,an=Math.atan2(w.y-c.y,w.x-c.x),n=Math.round(an/q);AREA={m:'linea',x:c.x,y:c.y,ang:Math.abs(an-n*q)<.087?n*q:an};altAuto(w);recalcArea();return}}   // 💨 sale de quien la lanza: el toque solo la apunta
 if(ini){const c=apSale();
  if(c){const p=AREA&&AREA.mo?AREA:c,an=angIman(w.x-p.x,w.y-p.y),r=p===c?c.r:0;if(Math.hypot(w.x-p.x,w.y-p.y)<S.size*.4)return;AREA={m:AREA_M,x:p.x+Math.cos(an)*r,y:p.y+Math.sin(an)*r,ang:an,mo:p!==c};altAuto(w);recalcArea();return}   // sale de quien lanza: el toque dice hacia dónde
  const o=origenEn(w);AREA={m:AREA_M,x:o.x,y:o.y,ang:AREA?AREA.ang:0};altAuto(w);recalcArea();return}
 if(!AREA)return;
 if(AREA.m==='radio'||AREA.m==='cubo'){const o=origenEn(w);AREA.x=o.x;AREA.y=o.y}
 else{const dx=w.x-AREA.x,dy=w.y-AREA.y;
  if(Math.hypot(dx,dy)>pxFt()*FT*.5){let ang=Math.atan2(dy,dx);const q=Math.PI/12,n=Math.round(ang/q);if(Math.abs(ang-n*q)<.087)ang=n*q;AREA.ang=ang}}   // imán: cada 15° si estás a menos de 5°
 altAuto(w);recalcArea()}
const angIman=(dx,dy)=>{const q=Math.PI/12,an=Math.atan2(dy,dx),n=Math.round(an/q);return Math.abs(an-n*q)<.087?n*q:an};   // cada 15° si estás a menos de 5°
// 🤏 manijas del área: c = correrla, p = girar un cono o una línea. Arrastrar en cualquier otro lado mueve el mapa; un toque la ubica
function apAsas(){if(!AREA||AREA.m==='medir'||auAbierta())return[];const F=CJT.x&&zn2()?cjFuente():null,y=F&&cjAbierto(F),R=y&&F.f&&LECTOR.lee(y.e),fija=AREA.m==='linea'&&!!(R&&R.re&&R.re.pg),L=AREA_L*pxFt(),A=[];   // 💨 la ráfaga sale siempre de quien la lanza
 if(AREA.m==='cono'||AREA.m==='linea')A.push({q:'p',x:AREA.x+Math.cos(AREA.ang)*L,y:AREA.y+Math.sin(AREA.ang)*L});
 if(!fija)A.push({q:'c',x:AREA.x,y:AREA.y});return A}
function apAgarra(e){const w=aMundo(e.clientX,e.clientY),R=e.pointerType==='mouse'?17:30;return apAsas().find(h=>Math.hypot(h.x-w.x,h.y-w.y)*V.k<=R)||null}
function areaCorre(w){if(!AREA||w.x<0||w.y<0||w.x>S.W||w.y>S.H)return;const o=origenEn(w);if(o.x===AREA.x&&o.y===AREA.y)return;AREA.x=o.x;AREA.y=o.y;AREA.mo=true;altAuto();recalcArea()}
// de dónde sale un cono o una línea de alcance personal (o de una criatura): {x, y, r hasta su borde}; null = se ubica a mano
function apSale(){if(AREA_M!=='cono'&&AREA_M!=='linea'||!CJT.x)return null;const F=cjFuente(),x=cjAbierto(F);if(!x||!F.f||!(x.e.acn||/^\s*(personal|self|lanzador|uno mismo|t[uú] mismo)/i.test(x.e.al||'')))return null;
 const c=centroFicha(F.f);return{x:c.x,y:c.y,r:F.f.talla>3?anchoFicha(F.f)/2-S.size*.4:0}}
const znPideYa=()=>{const F=CJT.x&&REG_ON?cjFuente():null,x=F&&cjAbierto(F);return !!x&&znPide(F,x.e)};
function marcarAfec(){document.querySelectorAll('#fichasEl .ficha').forEach(el=>{el.classList.toggle('afec',AFEC.has(el.dataset.id)||!!(CJT&&(CJT.ob.has(el.dataset.id)||CJT.aq.includes(el.dataset.id))));el.classList.toggle('efx',EFSET.has(el.dataset.id))})}
function recalcArea(){
 const info=$('areaInfo'),ub=$('cjUb');setTimeout(apPintar,0);if(ub)setTimeout(()=>{ub.textContent=cjUbTxt();csAlcance();cqAlcance()},0);
 setTimeout(altPintar,0);if(AREA)AREA.v=areaV();ALTF=[];
 if(!AREA){AFEC=new Set();ACELDAS=[];dibujarArea();marcarAfec();pintarDmg();if(info)info.textContent='';return}
 ACELDAS=celdasArea();
 const au=auAbierta(),aul=au?auLado(cjAbierto(cjFuente()).e):'t',va=f=>!znF(f)&&!(au&&(f.id===au.id||!auVa(aul,au,f))),fs=znPideYa()?[]:S.fichas.filter(f=>va(f)&&tocaEf(f,AREA,AREA_L,AREA_W));AFEC=new Set(fs.map(f=>f.id));
 if(AREA.v){const P={...AREA,v:null};ALTF=S.fichas.filter(f=>!AFEC.has(f.id)&&va(f)&&!fichaTapada(f)&&!esMuerta(f)&&tocaEf(f,P,AREA_L,AREA_W))}
 dibujarArea();marcarAfec();pintarDmg();
 if(info)info.textContent=ANOM[AREA.m]+' de '+valTxt(AREA_L)+(AREA.m==='linea'?' × '+valTxt(AREA_W):'')+altTx(AREA)+' · '+ACELDAS.length+' celda'+(ACELDAS.length==1?'':'s')+(AREA.v&&altSobre(AREA)?' en el suelo':'')+' · '+(fs.length?'afecta a '+fs.length+': '+fs.map(f=>(f.vis===false?'🙈 ':'')+f.nombre).join(', '):'no afecta a ninguna ficha')}
function dibujarArea(){const g=$('area');if(!g)return;if(!AREA){g.innerHTML='';return}
 const A=AREA,k=pxFt(),L=AREA_L*k,W=AREA_W*k,ca=Math.cos(A.ang),sa=Math.sin(A.ang),
  P=(u,v)=>(A.x+u*ca-v*sa).toFixed(1)+','+(A.y+u*sa+v*ca).toFixed(1),
  st='fill="rgba(255,87,34,.16)" stroke="#ff5722" stroke-width="3" vector-effect="non-scaling-stroke"';let sh='';
 if(A.m==='radio')sh='<circle cx="'+A.x+'" cy="'+A.y+'" r="'+L+'" '+st+'/>';
 else if(A.m==='cubo')sh='<rect x="'+(A.x-L/2)+'" y="'+(A.y-L/2)+'" width="'+L+'" height="'+L+'" '+st+'/>';
 else if(A.m==='cono')sh='<polygon points="'+[P(0,0),P(L,-L/2),P(L,L/2)].join(' ')+'" '+st+'/>';
 else sh='<polygon points="'+[P(0,-W/2),P(L,-W/2),P(L,W/2),P(0,W/2)].join(' ')+'" '+st+'/>';
 const tip=P(L,0).split(',');
 const dir=(A.m==='cono'||A.m==='linea')?'<line x1="'+A.x+'" y1="'+A.y+'" x2="'+tip[0]+'" y2="'+tip[1]+'" stroke="#ff5722" stroke-width="2" stroke-dasharray="6 6" vector-effect="non-scaling-stroke"/>':'';
 const cel=ACELDAS.length<=1500?'<g transform="translate('+OX()+' '+OY()+')">'+ACELDAS.map(c=>'<polygon points="'+poligono(c.a,c.b)+'" fill="rgba(255,87,34,.28)" stroke="none"/>').join('')+'</g>':'';
 const at=altTx(A).trim(),fz=Math.max(14,S.size*.3);
 g.innerHTML=cel+sh+dir+(at?'<text x="'+A.x+'" y="'+(A.y-S.size*.3)+'" text-anchor="middle" font-size="'+fz+'" font-weight="bold" font-family="Tahoma,Verdana,sans-serif" fill="#fff" stroke="#000" stroke-width="'+(fz*.22)+'" paint-order="stroke" stroke-linejoin="round">'+esc(at)+'</text>':'')+'<circle cx="'+A.x+'" cy="'+A.y+'" r="'+(S.size*.12)+'" fill="#ff5722" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/>'+
  apAsas().map(h=>'<circle class="asa" data-q="'+h.q+'" cx="'+h.x+'" cy="'+h.y+'" r="'+(13/V.k)+'" fill="rgba(255,255,255,.38)" stroke="#ff5722" stroke-width="3" vector-effect="non-scaling-stroke"/>').join('')}
/* ---------- habilidades compartidas (📣): un área lanzada que ven todos ---------- */
// El servidor guarda la posición en "tamaños de celda" desde el origen de la cuadrícula: si cambia el tamaño, el efecto sigue en su lugar.
const claveEf=d=>JSON.stringify(d&&Array.isArray(d.ef)?{...d,pl:0,ef:d.ef.map(x=>({...x,vs:x.vs==null?null:0}))}:d);
const efFi=g=>g.sg&&g.sg.m?ficha(g.sg.m):null;   // ⭕ la ficha que lleva el área
const efGeom=g=>{const f=efFi(g),c=f?centroFicha(f):{x:(+g.xs)*S.size+OX(),y:(+g.ys)*S.size+OY()};return{id:g.id,n:g.n,m:g.m,x:c.x,y:c.y,ang:+g.ang||0,L:+g.L,W:+g.W,v:!g.v?null:!f?g.v:g.m==='radio'?alzDe(f,abEx(f)):{...g.v,z:nivelF(f)}}};
const efCol=x=>(znDe(x)||{}).z==='esp'?'#558b2f':(znDe(x)||{}).z==='nube'?'#5c7cc9':EFCOL[((x.id%8)+8)%8];
// al = a cuánto vuela quien pregunta (sin al: las que alcanza en el suelo)
function celdasEf(E,al){if(E.v&&E.v.h===0&&al!=null)return[];const c0=celdaEn(E.x,E.y),R=Math.ceil((E.m==='cubo'?E.L*.75:Math.max(E.L,E.m==='linea'?E.W:0))/FT*1.25)+3,out=[];
 for(let da=-R;da<=R;da++)for(let db=-R;db<=R;db++){const a=c0.a+da,b=c0.b+db,c=centroCelda(a,b);if(enEf(E,E.L,E.W,c.x,c.y,E.v?elevC(a,b)+(al||0):null))out.push({a,b})}
 return out}
// guarda los efectos que mandó el servidor; el reloj de cada uno arranca la primera vez que lo vemos
function setEf(arr){const ant=new Map(EF.map(x=>[x.id,x])),t=Date.now();
 EF=(Array.isArray(arr)?arr:[]).map(g=>{const o=ant.get(g.id);return{...g,fin:g.vs==null?null:(o&&o.fin?o.fin:t+g.vs*1000)}}).filter(x=>!x.fin||x.fin>t);
 programarEf()}
function programarEf(){clearTimeout(efTm);const f=EF.filter(x=>x.fin).map(x=>x.fin);if(!f.length)return;
 efTm=setTimeout(()=>{const t=Date.now();EF=EF.filter(x=>!x.fin||x.fin>t);recalcEf();programarEf();if(modo!=='local')ver()},Math.max(100,Math.min(...f)-Date.now()+50))}
function recalcEf(){
 EFAF={};const set=new Set();
 EF.forEach(g=>{const E=efGeom(g);const fi=efFi(g);EFAF[g.id]=['nube','arm','rep'].includes((znDe(g)||{}).z)?[]:S.fichas.filter(f=>!znF(f)&&!(fi&&(fi===f||!auVa(g.sg.l,fi,f)))&&tocaEf(f,E,E.L,E.W));EFAF[g.id].forEach(f=>set.add(f.id))});
 EFSET=set;pintarAub();dibujarEf();marcarAfec();pintarEfBox();pintarDmg();pintarHab();pintarVis();pintarLuzF()}
function dibujarEf(){const g=$('efc');if(!g)return;
 g.innerHTML=EF.map(x=>{
  const E=efGeom(x),k=pxFt(),L=E.L*k,W=E.W*k,ca=Math.cos(E.ang),sa=Math.sin(E.ang),col=efCol(x),
   P=(u,v)=>(E.x+u*ca-v*sa).toFixed(1)+','+(E.y+u*sa+v*ca).toFixed(1),
   st='fill="'+col+'" fill-opacity=".22" stroke="'+col+'" stroke-width="3" vector-effect="non-scaling-stroke"';
  let sh='',cx=E.x,cy=E.y;
  if(E.m==='radio')sh='<circle cx="'+E.x+'" cy="'+E.y+'" r="'+L+'" '+st+'/>';
  else if(E.m==='cubo')sh='<rect x="'+(E.x-L/2)+'" y="'+(E.y-L/2)+'" width="'+L+'" height="'+L+'" '+st+'/>';
  else if(E.m==='cono'){sh='<polygon points="'+[P(0,0),P(L,-L/2),P(L,L/2)].join(' ')+'" '+st+'/>';cx=E.x+L*.55*ca;cy=E.y+L*.55*sa}
  else{sh='<polygon points="'+[P(0,-W/2),P(L,-W/2),P(L,W/2),P(0,W/2)].join(' ')+'" '+st+'/>';cx=E.x+L/2*ca;cy=E.y+L/2*sa}
  const cs=celdasEf(E),cel=cs.length<=1500?'<g transform="translate('+OX()+' '+OY()+')">'+cs.map(c=>'<polygon points="'+poligono(c.a,c.b)+'" fill="'+col+'" fill-opacity=".25" stroke="none"/>').join('')+'</g>':'',
   fs=Math.max(14,S.size*.3),
   t=(txt,y,s)=>'<text x="'+cx.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="middle" font-size="'+s+'" font-weight="bold" font-family="Tahoma,Verdana,sans-serif" fill="#fff" stroke="#000" stroke-width="'+(s*.22)+'" paint-order="stroke" stroke-linejoin="round">'+esc(txt)+'</text>';
  if((znDe(x)||{}).z==='nube'){cy=E.y-L+fs*1.4;return znNubeSvg(E.x,E.y,L,t('⛈ '+x.n,cy,fs)+(x.por?t(x.por,cy+fs*.95,fs*.7):''))}
  if(['arm','rep'].includes((znDe(x)||{}).z)){const r=(E.L+2)*k;return '<g class="efz"><circle cx="'+E.x+'" cy="'+E.y+'" r="'+r+'" fill="none" stroke="'+col+'" stroke-width="3" stroke-dasharray="8 6" vector-effect="non-scaling-stroke"/>'+t(efIc(x)+' '+x.n,E.y-r-fs*.3,fs*.8)+'</g>'}
  return '<g class="efz">'+cel+sh+t(efIc(x)+' '+x.n+altTx(E),cy,fs)+(x.por?t(x.por,cy+fs*.95,fs*.7):'')+'</g>'}).join('')}
function pintarEfBox(){const b=$('efBox');if(!b)return;
 if(!EF.length){b.style.display='none';b.innerHTML='';return}
 b.style.display='';
 b.innerHTML='<b>📣 Habilidades en el tablero</b>'+EF.map(x=>{const af=EFAF[x.id]||[];
  return '<div class="hl" style="border-left:6px solid '+efCol(x)+';padding-left:6px">'+efIc(x)+' <b>'+esc(x.n)+'</b>'+(x.por?' · '+esc(x.por):'')+' <small>'+ANOM[x.m]+' de '+valTxt(x.L)+(x.m==='linea'?' × '+valTxt(x.W):'')+altTx(efGeom(x))+(x.dur==='fija'?' · fija':x.vs!=null?' · 15 s':' · hasta que pase el turno')+'</small><br>'+(x.sg?'<small>'+[efAu(x.sg),efCu(x.sg)].filter(Boolean).map(esc).join('<br>')+'</small><br>':'')+
   (z=>z&&znEfTxt(z)?'<small>'+znEfTxt(z)+'</small><br>':'')(znDe(x))+
   (['nube','arm','rep'].includes((znDe(x)||{}).z)?'':af.length?'Alcanza a: '+af.map(f=>(f.vis===false?'🙈 ':f.oc&&f.oc.length?'👁 ':'')+esc(f.nombre)).join(', '):'No alcanza a ninguna ficha')+
   (' '+znEfBtn(x,znDe(x)))+((x.mio||modo==='dm')?' <button data-a="q" data-id="'+x.id+'">✖ Quitar</button>':'')+'</div>'}).join('')+
  (modo==='dm'&&EF.length>1?'<button data-a="todos">🧹 Quitar todas</button>':'')}
$('efBox').onclick=e=>{const b=e.target.closest('button[data-a]');if(!b)return;
 if(b.dataset.a==='todos'){EF=[];recalcEf();op(sb.rpc('tablero_efectos_limpiar')).then(()=>ver());return}
 const id=+b.dataset.id;if(b.dataset.a==='mov'){znAreaMover(id);return}if(b.dataset.a==='rep'){znRepite(id);return}EF=EF.filter(x=>x.id!==id);recalcEf();
 if(modo!=='local'&&id>0)op(sb.rpc('tablero_efecto_quitar',{p_id:id})).then(()=>ver())};
// quién ve el casillero de habilidad
function puedeLanzar(){if(modo==='local'||modo==='dm'||S.deleg)return true;
 return S.fichas.some(f=>f.tipo==='pj'&&f.vis!==false&&f.jugador&&f.jugador===S.yo)}
// habilidad preparada desde el Combate (conjuro de una criatura con área): se carga sola al abrir el Tablero
var HABPEND=null;
function tomarHabPend(){try{const o=JSON.parse(localStorage.getItem('valdoriaHabPend')||'null');localStorage.removeItem('valdoriaHabPend');
 if(o&&o.n&&ANOM[o.m]&&Date.now()-(+o.t||0)<600000)HABPEND=o}catch(e){}}
function aplicarHabPend(){const f=HABPEND;if(!f||!(modo==='local'||modo==='dm'||(EF_OK&&puedeLanzar())))return;HABPEND=null;
 AREA_M=f.m;AREA_L=clamp(+f.L||20,5,300);AREA_W=clamp(+f.W||5,5,300);altCero();RG=null;$('areaL').value=AREA_L;$('areaW').value=AREA_W;$('habNom').value=String(f.n).slice(0,40);
 HAB_ON=true;if(AREA)AREA.m=f.m;pintarAreaUI();recalcArea();estado('📣 «'+f.n+'» preparada desde el combate: ubicá el área en el mapa y tocá 📣 Lanzar.')}
function pintarHab(){const r=$('habRow');if(!r)return;if(HABPEND)setTimeout(aplicarHabPend,0);
 const m=AREA_M!=='medir',vis=m&&(modo==='local'||modo==='dm'||(EF_OK&&puedeLanzar()));
 r.style.display=vis?'':'none';$('habOn').checked=HAB_ON&&vis;$('habOpts').style.display=(vis&&HAB_ON)?'':'none';pintarHabConc()}
$('habOn').onchange=e=>{
 if(modo!=='local'&&!EF_OK&&e.target.checked){e.target.checked=false;aviso('Para compartir habilidades corré setup_tablero9.sql en Supabase.');return}
 HAB_ON=e.target.checked;pintarHab()};
// habilidades recientes de este dispositivo
function cargarHabs(){try{HABS=JSON.parse(localStorage.getItem('valdoriaHabs1')||'[]').filter(x=>x&&x.n&&ANOM[x.m]).slice(0,6)}catch(e){HABS=[]}}
function pintarFavs(){$('habFav').innerHTML=HABS.map((f,i)=>'<button class="arb" data-i="'+i+'" title="Cargar esta habilidad">'+esc(f.n)+' · '+ANOM[f.m].toLowerCase()+' '+f.L+(f.m==='linea'?'×'+f.W:'')+'</button>').join('')}
function guardarHab(n){const o={n,m:AREA.m,L:AREA_L,W:AREA_W,h:AREA_H};
 HABS=[o].concat(HABS.filter(x=>!(x.n===n&&x.m===o.m&&x.L===o.L&&x.W===o.W))).slice(0,6);
 try{localStorage.setItem('valdoriaHabs1',JSON.stringify(HABS))}catch(e){}pintarFavs()}
$('habFav').onclick=e=>{const b=e.target.closest('button[data-i]');if(!b)return;const f=HABS[+b.dataset.i];if(!f)return;
 AREA_M=f.m;AREA_L=f.L;AREA_W=f.W;altCero(f.h);RG=null;$('areaL').value=AREA_L;$('areaW').value=AREA_W;$('habNom').value=f.n;
 if(AREA)AREA.m=f.m;pintarAreaUI();recalcArea();estado('«'+f.n+'» cargada: ubicá el área en el mapa y tocá 📣 Lanzar.')};
async function lanzarHab(){
 {const F=auAbierta()&&cjFuente();if(F)auPon(F,cjAbierto(F).e)}   // ⭕ siempre donde está la ficha ahora
 if(!AREA||AREA.m==='medir'){aviso('Primero ubicá el área en el mapa: tocá donde querés lanzarla.');return}
 const nom=$('habNom').value.trim().slice(0,40);
 if(!nom){aviso('Escribí el nombre de la habilidad.');$('habNom').focus();return}
 if(modo==='jug'&&!S.deleg&&S.cmb&&!(S.cmb.tipo==='pj'&&S.cmb.jugador===S.yo)){aviso('⚔ Todavía no es tu turno.');return}
 if(CJT.lz)return;const cj=cjDeHab(nom),conc=modo!=='local'&&$('habConc').checked&&!$('habConcL').hidden;   // cj = conjuro elegido en la lista ✨
 if(conc){const w=habQuien(cj);if(w&&!concPermiso(nom,w.ya))return}
 const zk=cj?znK(cj.F,cj.e):'',zn=zk==='nube'?znNube(cj.F,cj.e):null;
 if(cj&&znPaso(cj.F,cj.e))return;if(zk==='nube'&&!znBajo(cj.F,cj.e)){avisoMapa('⛈ El rayo tiene que caer debajo de la nube.');return}
 const cs=cj&&modo!=='local'?csArmar(cj.F,cj.e):null;if(cs&&cs.mal){avisoMapa('⚠ '+cs.mal);return}   // 🛡 se arma antes de gastar el espacio y de borrar el área
 const cq=cj&&modo!=='local'&&cqOn(cj.F,cj.e)?cqObj(cj.F,cj.e):[];CJT.at=null;   // ⚔ además lleva ataque: va a quien está en el centro
 const sg=cs?csSg(cj.e):null,au=cj&&auMueve(cj.F,cj.e)?{f:cj.F.f.id,l:auLado(cj.e)}:null,dur=zk==='nube'?'seg':sg||au?'fija':$('habDur').value,c=celdaEn(AREA.x,AREA.y),
  g={m:AREA.m,xs:(AREA.x-OX())/S.size,ys:(AREA.y-OY())/S.size,ang:AREA.ang||0,L:AREA_L,W:AREA_W,...(AREA.v?{v:AREA.v}:{})};
 if(cj&&modo!=='local'&&!zn&&!await contraPaso(cj.F,cj.e))return;
 aviso('',true);if(!zk)guardarHab(nom);
 const R2=zk==='dan'?LECTOR.lee(cj.e):null,zp=zk==='esp'?znArma(cj.F,cj.e,nom,'esp',g,c,conc):R2?(x=>x&&{...x,e:R2.e,i:R2.i,f:R2.f,...(R2.re?{mk:R2.re.k,mv:R2.re.v}:{})})(znArma(cj.F,cj.e,nom,'dan',g,c,conc)):zk==='nube'&&!zn?znArma(cj.F,cj.e,nom,'nube',{m:'radio',xs:CJT.nub.xs,ys:CJT.nub.ys,ang:0,L:LECTOR.lee(cj.e).nube.L,W:5},c,conc):null;
 if((zk==='esp'||zk==='dan'||zk==='nube'&&!zn)&&!zp){avisoMapa('⚠ No entiendo los dados: escribilos como 2d4.');return}
 if(modo==='local'){setEf([{id:--LOCID,n:nom,por:'',mio:true,dur,vs:dur==='fija'?null:15,...g}]);AREA=null;recalcArea();recalcEf();estado('📣 '+nom+' lanzada (en modo local dura 15 segundos).');return}
 pend++;CJT.lz=true;let r;
 try{if(zp)r=await sb.rpc('conjuro_zona',{p:zp});if(zk!=='esp'&&zk!=='dan'&&!(r&&r.error))r=await sb.rpc('tablero_efecto_lanzar',{p_nombre:zk==='nube'?('⚡ '+nom).slice(0,40):nom,p_forma:g.m,p_xs:g.xs,p_ys:g.ys,p_ang:g.ang,p_largo:g.L,p_ancho:g.W,p_dur:dur,p_a:clamp(c.a,-500,500),p_b:clamp(c.b,-500,500),...(g.v?{p_v:g.v}:{})})}
 catch(e){r={error:e}}
 finally{pend--;CJT.lz=false}
 if(r.error){const t=r.error.message||String(r.error);aviso(/tablero_efecto|PGRST202|could not find/i.test(t)?'Para compartir habilidades corré setup_tablero9.sql en Supabase.':t);ver(true);return}
 AREA=null;if(zk){if(zk==='esp'||zk==='dan')r={data:r.data&&r.data.id};if(zk==='dan')znGolpes();await ver(true);if(zk==='nube'){CJT.nub=null;CJT.renub=false;$('habConc').checked=false}}recalcArea();dibujarAlcance();rtPing('tablero');avisoMapa('📣 '+nom+' lanzada.');ver();
 const t=cj?await cjTrasLanzar(cj.F,cj.e):'';if(t)avisoMapa('📣 '+nom+' lanzada.'+t);
 if(cs){cs.area=g;cs.cn=!!conc;const sx=cs.x,mano=[...CJT.sx];if(sg&&zn2()&&LECTOR.lee(cj.e).noi)cs.x=S.fichas.map(f=>f.id).slice(0,60);const va=await csMandar(cs);cs.x=zn2()&&LECTOR.lee(cj.e).cu?mano:sx;if(sg&&va){const z=await sb.rpc('area_sigue',{p_ef:r.data,p_ini:!!sg.i,p_fin:!!sg.f,p_x:cs.x,...(sg.e?{p_ent:true}:{})});if(z.error)avisoMapa('⚠ El área no va a seguir haciendo efecto: '+z.error.message);else{rtPing('tablero');ver()}}}
 if(au){const z=await sb.rpc('area_pegar',{p_ef:r.data,p_ficha:au.f,p_lado:au.l});if(z.error)avisoMapa('⚠ El área quedó fija: '+z.error.message);rtPing('tablero');ver();if(cs)csCargar()}
 if(cj&&!zk)await znExtra(cj.F,cj.e,r.data,g,conc);
 if(conc)await habConcFijar(nom,cj,t);
 if(cq.length&&cjAbierto(cjFuente())){CJT.ocu=true;try{await cqTirar(cj.F,cj.e,cq,cjAc(cj.e))}finally{CJT.ocu=false}cjPintar(true);cjVerRes()}}
$('bHabLanzar').onclick=lanzarHab;
$('habNom').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();lanzarHab()}};
cargarHabs();pintarFavs();tomarHabPend();
/* ---------- 🧠 concentración (setup_concentracion.sql): ventanita de la salvación, 🧠 en 🩹 Estados y áreas 📣 atadas ---------- */
// El servidor anota una salvación pendiente (combatientes.conc_p) cada vez que alguien concentrado recibe daño, venga de donde venga.
// Quien dirige las ve todas (VIDA); el jugador las suyas (conc_mias). Un área 📣 con el mismo nombre que la concentración se borra al perderla.
var CONC_OK=null,CONCMIA=[],CONCM=null,CONCV={},CONCR=null,CONCOC=0,CONCVIB=0,CONCT=null,CONC_ROLL=false,CONCEF=new Set(),CMOD={};
function concDeT(est){return(Array.isArray(est)?est:[]).find(e=>e&&e.k==='conc')||null}
function concMioT(){if(!S.cmb||!Array.isArray(S.cmb.e)||!S.yo)return null;const x=S.cmb.e.find(o=>o.j===S.yo);return x?concDeT(x.s):null}
function concCargar(forzar){if(modo==='local'||TV)return;
 if(!S.cmb){if(CONCMIA.length||CONCR){CONCMIA=[];pintarConcT()}return}
 if(modo==='dm'){vidaCargar(forzar);return}   // vidaCargar ya llama a pintarConcT y concEfMira
 if(CONC_OK===false)return;
 if(CONC_OK&&!concMioT()){if(CONCMIA.length){CONCMIA=[];pintarConcT()}concEfMira();return}
 sb.rpc('conc_mias').then(r=>{if(r.error){CONC_OK=false;CONCMIA=[];return}CONC_OK=true;CONCMIA=Array.isArray(r.data)?r.data:[];pintarConcT();concEfMira()},()=>{})}
function concPendT(){if(!CONC_OK||!S.cmb||TV)return[];
 if(modo==='dm')return VIDA.cb.filter(c=>Array.isArray(c.conc_p)&&c.conc_p.length&&concDeT(c.estados)).flatMap(c=>c.conc_p.map(p=>({c,x:concDeT(c.estados).x,p})));
 return CONCMIA.flatMap(r=>(r.p||[]).filter(p=>p.t==null).map(p=>({c:{id:r.c,tipo:'pj',jugador:S.yo},x:r.x,p})))}
// bonificador de la salvación de Constitución: PJ = fichas.datos.scon (la ficha lo guarda con bonos) o Con + PB; criatura = Con + PB por VD si salva Con
const pbV=v=>{const p=String(v||'0').split('/'),n=p.length>1?p[0]/p[1]:+p[0];return n<5?2:n<9?3:n<13?4:n<17?5:n<21?6:n<25?7:n<29?8:9};
const mdV=s=>Math.floor(((+s||10)-10)/2);
const ajCon=c=>c.aj&&((c.aj.ov||{}).car||{}).con,concModK=c=>c.tipo==='pj'?'p'+c.jugador:'c'+(c.criatura_id||0)+(ajCon(c)?'|'+ajCon(c):'');
function concModCargar(L){L.forEach(({c})=>{const pj=c.tipo==='pj',k=concModK(c);if(k in CMOD)return;CMOD[k]=null;if(!pj&&!c.criatura_id)return;const fs=pj&&FSV[c.jugador];
 (pj?sb.from('fichas').select('scon:datos->scon,con:datos->car->con,scc:datos->salv->con,nv:datos->nivel,cv:datos->concV').eq('user_id',c.jugador)
   :sb.from('criaturas').select('con:datos->car->con,scc:datos->salv->con,vd:datos->>vd').eq('id',c.criatura_id))
  .then(r=>{const d=r&&r.data&&r.data[0];if(!d)return;if(!pj&&ajCon(c))d.con=ajCon(c);
   if(pj&&d.cv)CONCV[k]=true;CMOD[k]=fs?+fs.ov.scon||0:pj?(d.scon!=null&&isFinite(+d.scon)?+d.scon:mdV(d.con)+(d.scc?Math.ceil(clamp(+d.nv||1,1,20)/4)+1:0)):mdV(d.con)+(d.scc?pbV(d.vd):0);pintarConcT()},()=>{})})}
// modo: el que se tocó o, si no, Ventaja si el PJ tiene la dote Lanzador de guerra (fichas.datos.concV, lo lee concModCargar)
function concMET(){if(CONCM)return CONCM;return concPendT().filter(x=>(+x.p.ts||0)>CONCOC).some(x=>x.c.tipo==='pj'&&CONCV[concModK(x.c)])?'v':'n'}
// la ventanita (abajo, encima del mapa)
function pintarConcT(){const ov=$('concOv');if(!ov)return;const a=document.activeElement;if(a&&ov.contains(a)&&a.tagName==='INPUT')return;
 const L=concPendT(),nuevo=L.filter(x=>(+x.p.ts||0)>CONCOC),mx=Math.max(0,...L.map(x=>+x.p.ts||0));
 if(mx>CONCVIB){if(nuevo.length&&navigator.vibrate)try{navigator.vibrate([150,80,150])}catch(e){}CONCVIB=mx}
 if(!CONCR&&!nuevo.length){if(!ov.hidden){ov.hidden=true;ov.innerHTML=''}return}
 concModCargar(nuevo);const dm=modo==='dm';
 let h='<div class="conch"><b>🧠 Concentración</b>'+(nuevo.length?'<button type="button" data-cc="luego" title="Esconderla hasta el próximo daño">Más tarde</button>':'')+'</div>';
 if(CONCR)h+='<div class="concres"><div>'+CONCR+'</div><button type="button" data-cc="ok">OK</button></div>';
 if(nuevo.length){
  {const me=concMET();h+='<div class="concmodo">Tirar: '+[['n','Normal'],['v','Ventaja'],['d','Desventaja']].map(([k,t])=>'<button type="button" data-cm="'+k+'"'+(me===k?' class="on"':'')+'>'+t+'</button>').join('')+suBtn()+(!CONCM&&me==='v'?' <small>✨ Lanzador de guerra</small>':'')+'</div>'}
  nuevo.forEach(({c,x,p})=>{const k=c.id+'_'+p.i,m=CMOD[concModK(c)],at=' data-ct="'+c.id+'" data-ci="'+p.i+'"';
   h+='<div class="concr">'+(dm?'<b>'+esc(nomComb(c.id)||c.alias||c.nombre||'?')+'</b> recibió <b>'+p.dn+'</b> de daño.':'¡Recibiste <b>'+p.dn+'</b> de daño!')+
    ' Salvación de <b>Constitución CD '+p.cd+'</b> para no perder '+(x?'<i>'+esc(x)+'</i>':'la concentración')+'.<br>'+abTxtC(c.id,!dm)+
    'Bonificador <input type="number" id="ccm'+k+'" value="'+(m==null?0:m)+'"> <button type="button"'+at+' data-ck="'+k+'">🎲 Tirar'+(dm&&c.tipo==='pj'?' por él':'')+'</button>'+
    (dm?'<button type="button"'+at+' data-ok="1">✔ Pasó</button><button type="button"'+at+' data-ok="0">✖ Falló</button>':'')+'</div>'})}
 ov.innerHTML=h;ov.hidden=false}
$('concOv').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.cc==='luego'){CONCOC=Math.max(CONCOC,...concPendT().map(x=>+x.p.ts||0));pintarConcT();return}
 if(b.dataset.cc==='ok'){CONCR=null;clearTimeout(CONCT);pintarConcT();return}
 if(b.dataset.cm){CONCM=b.dataset.cm;pintarConcT();return}
 if(!b.dataset.ct||CONC_ROLL)return;
 const c=+b.dataset.ct,ok=b.dataset.ok==null?null:b.dataset.ok==='1',inp=b.dataset.ck?$('ccm'+b.dataset.ck):null;
 CONC_ROLL=true;let r;
 try{r=await sb.rpc('conc_salvar',{p_c:c,p_i:+b.dataset.ci,p_mod:inp?(parseInt(inp.value)||0):0,p_modo:CONCM==='n'?'N':concMET(),p_ok:ok})}catch(x){r={error:x}}
 finally{CONC_ROLL=false}
 if(r.error){aviso(r.error.message||String(r.error));return}
 CONCM=null;const d=r.data||{},dm=modo==='dm';
 if(d.ya)CONCR='Esa salvación ya estaba resuelta.';
 else if(d.esp){CONCR='🎲 <b>'+d.t+'</b> contra CD '+d.cd+'<br>❌ '+(dm?esc(nomComb(c)||'?')+' no llegó, pero tiene una 🎵 Inspiración bárdica: esperá a que decida, o tocá ✖ Falló.':'No llegaste, pero podés sumar tu 🎵 Inspiración: decidilo en el cartel verde.')}
 else{const g=d.d&&d.d[0],nom=esc(nomComb(c)||'?'),xx=d.x?' en <i>'+esc(d.x)+'</i>':'';
  CONCR=(g?'🎲 '+g.v.map((v,j)=>j===g.e?'<b>'+v+'</b>':'<s>'+v+'</s>').join(' / ')+(g.m?(g.m>0?' + ':' − ')+Math.abs(g.m):'')+(g.x?' − '+(-g.x)+' agot.':'')+(g.b?' '+esc(g.b):'')+' = <b>'+d.t+'</b> contra CD '+d.cd+'<br>':'')+
   (d.ok?'✅ '+(dm?nom+' mantiene la concentración'+xx+'.':'¡Mantenés la concentración'+xx+'!'):'❌ '+(dm?nom+' pierde la concentración'+xx+'.':'Perdiste la concentración'+xx+'.'))}
 clearTimeout(CONCT);CONCT=setTimeout(()=>{CONCR=null;pintarConcT()},20000);
 try{rtPing('combate');rtPing('tablero')}catch(x){}
 await ver(true);concCargar(true);pintarConcT()});
// concentrarse o dejarla (x null = dejarla); cid null = el PJ del jugador
async function concFijarT(x,r,cid){const R=await vdO(sb.rpc('conc_fijar',{p_x:x,p_r:r==null?null:r,p_c:cid==null?null:cid}));
 if(R.error){aviso(/conc_fijar|PGRST202|could not find/i.test(R.error.message||'')?'Para la concentración corré setup_concentracion.sql en Supabase.':R.error.message);return false}
 try{rtPing('combate');rtPing('tablero')}catch(e){}
 if(modo==='dm'){await vidaCargar(true);ESTSIG='';pintarEst();estIconos()}await ver(true);concCargar(true);return true}
// fila de 🩹 Estados (quien dirige)
function concFilaT(c){if(!CONC_OK)return '';const e=concDeT(c.estados);
 return '<div class="trow" style="align-items:center">🧠 <b>Concentración</b>'+(e?'<input type="text" data-cx="1" maxlength="40" placeholder="¿En qué? (opcional)" value="'+esc(e.x||'')+'" style="flex:1 1 120px;width:auto;margin:0"><button type="button" data-cc="dejar">✖ Quitar</button>':
  '<input type="text" id="estConcX" maxlength="40" placeholder="¿En qué? (opcional)" style="flex:1 1 120px;width:auto;margin:0"><button type="button" data-cc="poner">🧠 Concentrarse</button>')+'</div>'}
// un área 📣 cuyo nombre coincide con una concentración queda atada: cuando nadie se concentra más en eso, se borra
function concEfMira(){if(TV||modo==='local'||!S.cmb||!EF.length||!CONC_OK)return;let xs,puede;
 if(modo==='dm'){if(!VIDA||!VIDA.t)return;xs=new Set(VIDA.cb.map(c=>concDeT(c.estados)).filter(e=>e&&e.x).map(e=>e.x.toLowerCase()));puede=()=>true}
 else{const e=concMioT();xs=new Set(e&&e.x?[e.x.toLowerCase()]:[]);puede=x=>!!x.mio}
 const fuera=[];EF.forEach(x=>{if(!puede(x))return;const n=String(x.n||'').toLowerCase();if(xs.has(n))CONCEF.add(x.id);else if(CONCEF.has(x.id))fuera.push(x)});
 if(!fuera.length)return;const ids=fuera.map(x=>x.id);ids.forEach(id=>CONCEF.delete(id));EF=EF.filter(x=>!ids.includes(x.id));recalcEf();
 Promise.all(ids.filter(id=>id>0).map(id=>sb.rpc('tablero_efecto_quitar',{p_id:id}))).then(()=>{try{rtPing('tablero')}catch(e){}ver(true)},()=>{});
 estado('🧠 Se perdió la concentración: se borró del mapa '+fuera.map(x=>'📣 '+x.n).join(', ')+'.')}
// casilla "🧠 Pide concentración" al lanzar una habilidad
function pintarHabConc(){const l=$('habConcL');if(!l)return;const vis=!!S.cmb&&CONC_OK===true&&modo!=='local';l.hidden=!vis;if(!vis)return;
 const cj=modo==='dm'?cjDeHab($('habNom').value):null,f=modo==='dm'?(cj?cj.F.f:ficha(sel)):null;$('habConcI').textContent=modo==='dm'?(f?'(se concentra '+f.nombre+')':'(elegí antes la ficha de quien la lanza)'):''}
// quién se concentra al lanzar: {cid (null = el PJ del jugador), ya = lo que mantiene ahora, n}
function habQuien(cj){if(modo!=='dm')return{cid:null,ya:concMioT(),n:''};const f=cj?cj.F.f:ficha(sel),c=f&&combDe(f);return c?{cid:c.id,ya:concDeT(c.estados),n:f.nombre}:null}
async function habConcFijar(nom,cj,ex){const w=habQuien(cj);
 if(!w){aviso('Para la 🧠 elegí la ficha de quien la lanza (tiene que estar en el combate).');return}
 if(await concFijarT(nom,cj?cjRondas(cj.e.du):null,w.cid))avisoMapa('📣 '+nom+' lanzada · 🧠 concentración'+(w.n?' de '+w.n:'')+'. Si se pierde, el área se borra sola.'+(ex||''));cjPintar(true)}
/* ---------- ✨ conjuros en la regla 📏 (jugador: los preparados y trucos de su ficha; quien dirige: los de una criatura del tablero) ---------- */
// Usa de comun.js: cjCarta, cjAcTag, cjStats, cjGrupos, estModoAtq. Sin SQL nuevo.
// Elegir un conjuro con área la deja preparada (como una 📣 Habilidad) y se lanza con lanzarHab(); al lanzar se gasta el espacio o uso y queda la 🧠.
var CJT={F:null,t:0,carg:false,CR:{},who:null,x:null,q:'',cost:null,dmg:null,man:null,res:'',cr:false,arm:null,ocu:false,lz:false,fich:true,otras:false,dev:null,rs:true,ob:new Set(),aq:[],cob:{},cup:{},cuh:false,at:null,sx:new Set(),mi:null,es:null,er:null,rp:null,si:null,sf:null,se:null,mv:null,ld:null,nub:null,renub:false,mp:null};   // rs, ob (objetivos), sx (no afectados), mi, es, er: 🛡 resolver salvaciones
var CJNOM={int:'Inteligencia',sab:'Sabiduría',car:'Carisma',fue:'Fuerza',des:'Destreza',con:'Constitución'};
const cjSg=n=>(n>=0?'+':'−')+Math.abs(n);
// lo que entiende de cada conjuro lo dice conjuros.js (LECTOR), con lo corregido en el catálogo
var CU_OK=null,GEV=[],GEMIN=0,GEMX=0;   // 💚 conjuros que se aplican directo (setup_curar.sql)
const cjArea=e=>{const R=LECTOR.lee(e);return R.ap&&CU_OK===true||efP(e)?null:R.ar},cjNvL=(F,e)=>{const n=znNube(F,e);if(n&&n.z.nv)return n.z.nv;const c=cjCosto(F,e);return c&&c.nv?c.nv:+e.nv||0},cjAreaN=(F,e)=>!cjArea(e)?null:znPide(F,e)?{m:'radio',L:LECTOR.lee(e).nube.L,W:5}:LECTOR.area(e,cjNvL(F,e)),cjDado=(F,e,cual)=>{const z=LECTOR.dado(e,cjNvL(F,e),F.niv,F.mod,cual);if(z&&e.mxd){const p=cjExpr(z.x);return p?{...z,x:String(Object.entries(p.d).reduce((s,[c,n])=>s+c*n,p.m))}:z}return z&&/^(?:tanido (?:por|de) los muertos|toll the dead)$/.test(sinTil(e.n).trim())&&[...CJT.ob].some(i=>herida(ficha(i)))?{...z,x:z.x.replace(/d8\b/g,'d12')}:z};
// ¿ya perdió vida? (Tañido por los muertos pega d12). null = no se sabe: el jugador no ve su vida
const herida=f=>{const h=f&&hpbDe(f);return !h?null:h.p!=null?h.p<100:h.hp!=null?h.hp<h.mx:h.st>0};
const cjDadoP=(F,e)=>cuOn(F,e)?cjDado(F,e,'C'):csOn(F,e)?cjDado(F,e,'S'):cjLlevaAtq(e)?cjDado(F,e,'A')||cjDado(F,e,'S'):cjDado(F,e);   // el del casillero editable
// rondas de la duración (igual que concRondas de combate.html): "1 minuto" = 10, "10 minutos" = 100; más larga o sin número = sin duración
function cjRondas(du){const s=String(du||'').toLowerCase();let m=s.match(/(\d+)\s*(?:rondas?|rounds?)/);if(m)return clamp(+m[1],1,100);
 m=s.match(/(\d+)\s*(?:minutos?|minutes?)/);if(m){const n=+m[1]*10;return n<=100?n:null}
 return /\b(?:un|one|a)\s+(?:minuto|minute)\b/.test(s)?10:null}
/* de qué nivel es una fila de "Usos y espacios" de la ficha (el nombre es libre: "Nivel 1", "Espacios de 3er nivel", "Conjuros 2"…); null = no parece un espacio */
function cjSlotNv(nom){let s=sinTil(nom).replace(/[^a-z0-9°º]+/g,' ').trim(),n=null,m;if(!s)return null;
 const OR=['primer','segundo','tercer','cuarto','quinto','sexto','septimo','octavo','noveno'],RO=['i','ii','iii','iv','v','vi','vii','viii','ix'];
 const toma=(re,f)=>{if(n==null&&(m=s.match(re))){const v=f(m);if(v>=1&&v<=9){n=v;s=s.replace(m[0],' ')}}};
 toma(/\b(?:nivel(?:es)?|nv|niv|lvl|lv|level|n)\s*([1-9])(?!\d)\s*(?:er|ero|do|ro|to|mo|vo|no|°|º)?(?![a-z0-9])/,x=>+x[1]);
 toma(/(?:^|\s)([1-9])\s*(?:er|ero|do|ro|to|mo|vo|no|st|nd|rd|th|°|º)?\s*(?:nivel|nv|niv|lvl|level)\b/,x=>+x[1]);
 toma(new RegExp('\\b('+OR.join('|')+')o?\\s+(?:nivel|level)\\b'),x=>OR.indexOf(x[1])+1);
 toma(/\b(?:nivel|nv)\s+(viii|vii|iii|iv|vi|ix|ii|v|i)\b/,x=>RO.indexOf(x[1])+1);
 toma(/\b(?:espacios?|slots?|ranuras?|conjuros?|hechizos?)\b(?:\s+de)?(?:\s+(?:conjuros?|hechizos?))?\s+([1-9])(?!\d)\s*(?:er|ero|do|ro|to|mo|vo|no|°|º)?(?![a-z0-9])/,x=>+x[1]);
 if(n==null)return null;
 // lo que sobra tiene que ser vocabulario de conjuros ("Furia nivel 3" no es un espacio)
 const ok=/^(?:espacios?|slots?|spells?|ranuras?|conjuros?|hechizos?|magia|magicos?|pacto|lanzador|lanzamiento|de|del|la|el|los|para|por|mago|maga|brujo|bruja|clerigo|druida|bardo|hechicero|hechicera|paladin|explorador|artifice|nivel(?:es)?|usos?|descanso|corto|largo)$/;
 return s.split(/\s+/).filter(Boolean).every(w=>ok.test(w))?n:null}
function cjExpr(s){const d={};let m=0,hay=false,mal=false;
 String(s||'').replace(/[−–]/g,'-').replace(/([+-]?)\s*(?:(\d*)\s*d\s*(\d+)|(\d+))/gi,(_,sg,a,c,f)=>{const neg=sg==='-';
  if(c){c=+c;if(!neg&&[4,6,8,10,12,20,100].includes(c)){const n=a?+a:1;if(n>0){d[c]=(d[c]||0)+n;hay=true}}else mal=true}else if(f)m+=neg?-f:+f;return ''});
 return hay&&!mal?{d,m}:null}
const cjLlevaAtq=e=>LECTOR.lee(e).at&&!efP(e),cjSalva=e=>efP(e)?null:LECTOR.lee(e).sc;

/* datos: la ficha del jugador o las criaturas del tablero */
function cjCargar(forzar){if(TV||modo==='local'||CJT.carg)return;
 if(Date.now()-(CJT.tb||0)>120000){CJT.tb=Date.now();LECTOR.correcciones().then(x=>{if(x)cjPintar()},()=>{})}
 if(modo==='jug'){if(!S.yo||CJT.ocu||(!forzar&&Date.now()-CJT.t<60000))return;CJT.carg=true;CJT.t=Date.now();
  sb.from('fichas').select('datos').eq('user_id',S.yo).limit(1).then(r=>{CJT.carg=false;const f=r&&r.data&&r.data[0];if(f&&!CJT.ocu){const d=f.datos||{};LECTOR.ordena(d.conjuros);if(JSON.stringify(d)!==JSON.stringify(CJT.F))CJT.F=d}cjPintar();if(OPO&&(OPO.l||[]).length)pintarOp()},()=>{CJT.carg=false});return}
 const t=Date.now(),ids=[...new Set(S.fichas.filter(f=>f.tipo==='criatura'&&f.cid).map(f=>f.cid))].filter(i=>forzar||!CJT.CR[i]||t-CJT.CR[i].t>300000);
 if(!ids.length)return;CJT.carg=true;ids.forEach(i=>{if(CJT.CR[i])CJT.CR[i].t=t});
 sb.from('criaturas').select('id,tipo,datos').in('id',ids).then(r=>{CJT.carg=false;ids.forEach(i=>{const c=((r&&r.data)||[]).find(x=>x.id==i),a=CJT.CR[i];if(c&&c.datos)LECTOR.ordena(c.datos.conjuros);
   if(!a||(c&&JSON.stringify(a.d)!==JSON.stringify(c.datos||{})))CJT.CR[i]={t,tp:c&&c.tipo||'',d:c?c.datos||{}:{}}});cjPintar()},()=>{CJT.carg=false})}
const cjDeF=f=>{const c=f&&(f.tipo==='criatura'||ivDe(f))&&crd(f);return c&&(Array.isArray(c.d.conjuros)&&c.d.conjuros.length||ACCN.lista(c.d).length)?c.d:null};
/* 💨 acciones con salvación de una criatura (alientos, miradas…): acciones.js las deja con la forma de un conjuro (e.acn) y van por el mismo camino.
   Lo gastado vive en combatientes.conj_usos: 'r|nombre' = sin recargar · 'rx|nombre' = ronda en que se usó en su turno o en que ya se tiró la recarga · 'd|nombre' = usos del día */
const acL=(f,d)=>{const L=ACCN.lista(d),i=IVD[f.id],m=d.aj&&d.aj.cd|0;return i&&i.cdb?L.map(e=>e.sc?{...e,cd:i.cdb}:e):m?L.map(e=>e.sc&&e.cd?{...e,cd:+e.cd+m}:e):L};   // con la Inversión del Maestro, el familiar usa la CD de su brujo
const acDe=f=>f&&(modo==='dm'&&(f.tipo==='criatura'||ivDe(f))||famDe(f))&&crd(f)?acL(f,crd(f).d):[];
const cjCd=(F,e)=>e.acn?CJT.cdx!=null?CJT.cdx:e.cd:F.cd;
// las que hay que recargar al empezar su turno: [e] de la criatura del turno
function acRec(){const f=modo==='dm'&&S.cmb&&S.cmb.tipo!=='pj'?turnoF():null,c=f&&combDe(f);if(!c||c.id!=S.cmb.id||c.hp<=0)return null;const u=c.conj_usos||{};
 const L=acDe(f).filter(e=>e.rec&&+u['r|'+e.uso]>0&&+u['rx|'+e.uso]!==S.cmb.ronda),ya=new Set();return L.length?{f,c,L:L.filter(e=>!ya.has(e.uso)&&ya.add(e.uso))}:null}
function acRecHtml(){const r=acRec();return raHtml()+(r?'<div class="cmbRec">🎲 ¿Recarga '+esc(r.L.map(e=>'«'+e.uso+'» ('+ACCN.recTxt(e)+')').join(' y '))+'? <button type="button" data-rec="tirar"'+(AC_YA?' disabled':'')+'>🎲 Tirar</button></div>':'')}
var AC_YA=false,MUSIG='';
/* 💥 explotan al morir: una criatura que quedó en 0 y tiene una acción de esas. Lo ya resuelto se anota en conj_usos como 'mu|nombre' */
function muLista(){if(modo!=='dm'||TV||!S.cmb||!VIDA)return[];const L=[];S.fichas.forEach(f=>{if(!ivDe(f)&&(f.tipo!=='criatura'||f.cid==null))return;const c=combDe(f);if(!c||c.tipo==='pj'||c.hp>0||!(c.hp_max>0))return;
  acDe(f).forEach(e=>{if(e.mu&&!(c.conj_usos||{})['mu|'+e.uso])L.push({f,c,e})})});return L.filter(x=>!NOQ.has(x.f.id)&&!['agu','lev'].includes(zmK(x.f)))}   // mientras se pregunta si quedó noqueada, todavía no explota
function muMira(){if(modo!=='dm'||TV||!S.cmb)return;const F=S.fichas.filter(f=>f.tipo==='criatura'&&f.cid!=null&&esMuerta(f)&&!CJT.CR[f.cid]);
 if(F.length)atCargar(F).then(()=>{if(muLista().length)pintarCmb()});const s=muLista().map(x=>x.c.id+x.e.uso).join('|');if(s!==MUSIG){MUSIG=s;pintarCmb()}}
const muHtml=()=>muLista().slice(0,4).map(x=>'<div class="cmbRec">💥 '+esc(x.f.nombre)+' cayó: «'+esc(x.e.n)+'» <button type="button" data-mu="si" data-f="'+esc(x.f.id)+'" data-n="'+esc(x.e.uso)+'"'+(AC_YA?' disabled':'')+'>💥 Explota</button> <button type="button" data-mu="no" data-f="'+esc(x.f.id)+'" data-n="'+esc(x.e.uso)+'"'+(AC_YA?' disabled':'')+'>Ignorar</button></div>').join('');
async function muUsar(id,n,on){const x=muLista().find(z=>z.f.id===id&&z.e.uso===n);if(!x||AC_YA)return;AC_YA=true;pintarCmb();
 try{if(on){const a=x.e.lee.ar,c=centroFicha(x.f),L=clamp((a?a.L:5)+abEx(x.f),5,300),g={m:'radio',xs:(c.x-OX())/S.size,ys:(c.y-OY())/S.size,ang:0,L,W:5,...(ALZ_OK?{v:alzDe(x.f,abEx(x.f))}:{})};
   if(!await acLanzar(x.f,x.e,{area:g,x:[x.f.id]}))return;
   sb.rpc('tablero_efecto_lanzar',{p_nombre:x.e.n,p_forma:'radio',p_xs:g.xs,p_ys:g.ys,p_ang:0,p_largo:L,p_ancho:5,p_dur:'seg',p_a:x.f.a,p_b:x.f.b,...(g.v?{p_v:g.v}:{})}).then(()=>{rtPing('tablero');ver()})}
  await acUsos(x.c,u=>{u['mu|'+n]=1})}finally{AC_YA=false;MUSIG='';pintarCmb()}}
// abre las salvaciones de una acción sin pasar por la carta (al pegar, al morir). d = {area,x} o {obj}
async function acLanzar(f,e,d){const p=(()=>{const z=LECTOR.dado(e,0,1,0,'S');return z&&!z.cura?{...cjExpr(z.x),t:z.tipos||z.tipo||''}:null})(),R=e.lee,seg=SALVA.v2&&R.seg;
 const r=await sb.rpc('conjuro_lanzar',{p:{fa:f.id,n:e.n.slice(0,40),sc:e.sc,cd:e.cd,dd:p?p.d:{},dm:p?p.m:0,dt:p?p.t:'',mi:!!R.mi,es:R.es||null,er:R.er||null,rp:!!R.rp&&SALVA.ok===true,cn:false,...d}});
 if(r.error){avisoMapa('⚠ «'+e.n+'» no se abrió: '+(r.error.message||r.error));return false}
 if(seg&&R.es)await csSegundo(f.id,e.n,seg);if(R.emp&&zn2())await sb.rpc('conjuro_extra',{p:{n:e.n.slice(0,40),fa:f.id,ef:null,emp:R.emp}});{const x=efX(e);if(x)await efAnota(f.id,e.n.slice(0,40),{f:x.f({}),d:x.d||null})}const l=(r.data||{}).l||[];avisoMapa('🛡 «'+e.n+'»: '+(l.length?'salvan '+l.join(', ')+'.':'no alcanza a nadie.'));csPing();csCargar();return true}
async function csSegundo(fa,n,s){const r=await sb.rpc('conjuro_segundo',{p_fa:fa,p_n:n,p_e2:s.k,p_r2:s.r||null,p_p2:!!s.p});if(r.error||r.data!==true)avisoMapa('⚠ El segundo fallo no quedó anotado'+(r.error?': '+r.error.message:'')+'. Ponelo a mano.')}
// la acción de esa criatura que pide salvación al pegar con ese ataque
const acPega=(f,w)=>{const k=s=>sinTil(s).replace(/\s*\(.*$/,'').trim();return w?acDe(f).find(e=>e.atq&&k(e.n)===k(w.n))||null:null};
// cambia los usos guardados de un combatiente releyéndolos antes
async function acUsos(c,fn){const r=await sb.from('combatientes').select('conj_usos').eq('id',c.id).single();if(r.error||!r.data){aviso(r.error?r.error.message:'Ya no está en el combate.');return false}
 const u={...(r.data.conj_usos||{})};fn(u);const w=await sb.from('combatientes').update({conj_usos:u}).eq('id',c.id);if(w.error){aviso(w.error.message);return false}
 const v=VIDA&&VIDA.cb.find(z=>z.id===c.id);if(v)v.conj_usos=u;c.conj_usos=u;try{rtPing('combate')}catch(z){}return true}
async function acTirarRec(){const r=acRec();if(!r||AC_YA)return;AC_YA=true;pintarCmb();const T=r.L.map(e=>({e,v:cjAzar(6)}));
 try{if(await acUsos(r.c,u=>T.forEach(({e,v})=>{if(v>=e.rec){delete u['r|'+e.uso];delete u['rx|'+e.uso]}else u['rx|'+e.uso]=S.cmb.ronda})))
  avisoMapa(T.map(({e,v})=>'🎲 '+v+': '+(v>=e.rec?'✅ '+r.f.nombre+' recargó «'+e.uso+'»':'❌ «'+e.uso+'» sigue sin recargar')).join(' · '))}
 finally{AC_YA=false}pintarCmb();if(REG_ON)cjPintar(true)}
// abre el cuadro ✨ con la criatura elegida (botón 💨)
function acAbrir(id){const f=ficha(id);if(!f)return;if(CJT.x)cjCerrar(true);CJT.who=f.id;MEF=f.id;menuAbrir('reg');if(SBK!=='reg')return;$('cjDet').open=true;cjPintar(true);try{$('sdrwIn').scrollTop=$('cjDet').offsetTop-$('sdrwIn').offsetTop}catch(x){}}
// quién lanza: {pj, id, nom, f ficha, c combatiente, cd, atk, mod, ab, niv, lista:[{k,e}], d, av}
function cjFuente(){if(TV||modo==='local')return null;
 if(modo==='jug'){const d=CJT.F;if(!d)return null;const ls=(Array.isArray(d.conjuros)?d.conjuros:[]).filter(c=>c&&c.n&&(c.prep||+c.nv===0)).sort((a,b)=>a.nv-b.nv||String(a.n).localeCompare(b.n,'es')).map(e=>({k:'p'+e.id,e}));famCj(d,ls);invCj(d,ls);
  const niv=clamp(parseInt(d.nivel)||1,1,20),F={pj:true,id:'pj',nom:d.nombre||'',f:S.fichas.find(x=>x.tipo==='pj'&&x.jugador===S.yo)||null,c:null,d,niv,cad:+d.cad||0,lista:ls,ab:d.conj||'',cd:null,atk:null,mod:0,av:'',hay:(d.conjuros||[]).length>0||ls.length>0};
  if(d.conj){const g=d.cjs;if(g&&g.k===d.conj){F.cd=g.cd;F.atk=g.atk;F.mod=g.m}
   else{const pb=Math.ceil(niv/4)+1,m=mdV((d.car||{})[d.conj]);F.cd=8+pb+m;F.atk=pb+m;F.mod=m;F.av='Números sin los bonos de tus objetos: abrí tu <a href="ficha.html" target="_blank" rel="noopener">Ficha PJ</a> una vez para que se guarden.'}}
  else F.av='Falta tu característica de conjuros: elegila en la <a href="ficha.html" target="_blank" rel="noopener">Ficha PJ</a> para tener CD y ataque.';
  if(CJT.op)F.lista=F.lista.filter(x=>opApto(F,x.e));
  const z=fsDe(F.f);if(z&&niv<18){F.lista=acL(F.f,z.d).map((e,i)=>({k:'z'+z.cid+'_'+i,e}));F.hay=F.lista.length>0;F.av='🐾 Transformada en '+esc(z.n)+' no podés lanzar conjuros (la concentración que tenías sigue).'}
  return F}
 const L=S.fichas.filter(cjDeF);if(!L.length)return null;const t=S.cmb?turnoF():null,es=f=>!!f&&L.includes(f);
 const f=es(ficha(sel))?ficha(sel):es(ficha(CJT.who))?ficha(CJT.who):es(t)?t:L[0],d=cjDeF(f),st=cjStats(d),cj=d.cj||{};CJT.who=f.id;
 return{pj:false,id:f.id,nom:f.nombre,f,c:S.cmb?combDe(f):null,d,niv:Math.max(1,Math.floor(+String(d.vd||1).split('/')[0])||1),ab:st.ab,cd:st.ab||cj.cd?st.cd:null,atk:st.ab||cj.atq?st.atq:null,
  mod:st.ab?mdV((d.car||{})[st.ab]):0,esp:st.esp||{},lista:(d.conjuros||[]).map((e,i)=>({k:'c'+f.cid+'_'+i,e})).filter(x=>x.e&&x.e.n&&!x.e.pend).concat(acL(f,d).map((e,i)=>({k:'a'+f.cid+'_'+i,e}))),av:'',otros:L,hay:true}}
const cjAbierto=F=>F&&CJT.x&&CJT.x.f===F.id?F.lista.find(x=>x.k===CJT.x.k)||null:null;
// con qué se paga: espacios de ese nivel o más (PJ: filas de Usos y espacios; criatura: espacios o usos por día). otro = fila que no parece un espacio
// cs = Compañero salvaje: el familiar también se paga con una Forma salvaje
function cjCostos(F,e){const nv=+e.nv||0;
 if(F.pj){if(!nv||e.cad||e.inv)return[];const cs=rgDe(F.f).dr>=2&&(LECTOR.invDe(e.n)||{}).fam,R=(F.d.cmb||[]).map((c,i)=>({k:'f'+i,i,n:String((c&&c.n)||'').trim(),q:(c&&c.act)|0,mx:(c&&c.max)|0})).filter(c=>c.n&&c.mx>0).map(c=>{const s=cjSlotNv(c.n),pro=s==null&&sinTil(c.n).includes(sinTil(e.n).trim());return cs&&s==null&&/forma salvaje|wild shape/.test(sinTil(c.n).toLowerCase())?{...c,t:'Compañero salvaje (Forma salvaje)',n:c.n,nv,otro:false,pro:true,fs:1}:{...c,t:c.n,nv:pro?nv:s,otro:s==null&&!pro,pro}});   // pro = fila con el nombre del conjuro: el uso gratis de la especie o del Mapa estelar va primero
  return R.filter(c=>!c.otro&&c.nv>=nv).sort((a,b)=>b.pro-a.pro||a.nv-b.nv).concat(R.filter(c=>c.otro))}
 const u=F.c&&F.c.conj_usos,q=(k,mx)=>Math.max(0,mx-(+(u||{})[k]||0)),sin=!u;
 if(e.fr==='r'){const k='r|'+e.uso;return[{k,t:'Recarga '+ACCN.recTxt(e),nv,q:q(k,1),mx:1,sin}]}
 if(e.fr==='d'){const mx=Math.max(1,+e.mx||1),k='d|'+(e.uso||e.n);return[{k,t:'Uso del día',nv,q:q(k,mx),mx,sin}]}
 if(e.fr==='e')return Object.keys(F.esp).map(Number).filter(n=>n>=Math.max(1,nv)&&+F.esp[n]>0).sort((a,b)=>a-b).map(n=>({k:'e|'+n,t:'Nivel '+n,nv:n,q:q('e|'+n,+F.esp[n]),mx:+F.esp[n],sin}));
 return[]}
function cjCosto(F,e){const L=cjCostos(F,e);if(CJT.cost==='no')return null;if(CJT.cost!=null)return L.find(c=>c.k===CJT.cost)||null;return L.find(c=>!c.otro&&!c.sin&&c.q>0)||null}
const cjIgual=(a,b)=>String(a||'').trim().toLowerCase().slice(0,40)===String(b||'').trim().toLowerCase().slice(0,40);
function cjYaConc(F){if(F&&F.pj)return concMioT();return F&&F.c?concDeT(F.c.estados):null}
// confirmar tocando dos veces (confirm() saca de la pantalla completa)
function concPermiso(nom,ya){if(!ya||cjIgual(ya.x,nom))return true;const k='conc|'+nom;
 if(CJT.arm&&CJT.arm.k===k&&Date.now()-CJT.arm.t<6000){CJT.arm=null;return true}
 CJT.arm={k,t:Date.now()};avisoMapa('⚠ Vas a perder la 🧠 concentración'+(ya.x?' en «'+ya.x+'»':' actual')+'. Tocá Lanzar otra vez para confirmar.');cjPintar(true);setTimeout(()=>cjPintar(),6100);return false}
// el conjuro abierto, si es el que está por lanzarse como habilidad
function cjDeHab(nom){const F=cjFuente(),x=cjAbierto(F);return x&&cjArea(x.e)&&cjIgual(x.e.n,nom)?{F,e:x.e}:null}

/* dibujo */
const cjIco=a=>(AMODOS.find(z=>z[0]===a.m)||[0,'⚪'])[1];
function cjFila(F,x){const e=x.e,a=cjArea(e),co=cjYaConc(F),m=[];
 if(a)m.push('<i title="'+ANOM[a.m]+'">'+cjIco(a)+' '+valTxt(a.L)+'</i>');
 if(cjLlevaAtq(e))m.push('<i title="Tirada de ataque">⚔</i>');if(e.acn&&e.sc)m.unshift('<i title="Salvación">🛡 '+CJNOM[e.sc].slice(0,3)+' '+e.cd+'</i>');
 if(e.conc)m.push('<i title="Concentración">🧠</i>');if(e.rit)m.push('<i title="Ritual">🕯</i>');if(e.inv)m.push('<i title="'+esc(e.inv)+': sin gastar espacio">gratis</i>');
 return '<button type="button" class="cjf'+(e.acn?' acn':'')+(co&&cjIgual(co.x,e.n)?' con':'')+'" data-cj="abrir" data-k="'+esc(x.k)+'"><b>'+esc(e.n)+(!F.pj&&+e.nv>0&&e.fr!=='e'?' <small>nv '+(+e.nv)+'</small>':'')+cjAcTag(e)+'</b><span>'+m.join(' ')+'</span></button>'}
function cjCont(k,q,mx){return '<span class="cjct'+(q?'':' cero')+'"><button type="button" data-cj="uso" data-k="'+esc(k)+'" data-d="1" title="Gastar uno">−</button><b>'+q+'/'+mx+'</b><button type="button" data-cj="uso" data-k="'+esc(k)+'" data-d="-1" title="Recuperar uno">+</button></span>'}
function cjLista(F){const q=sinTil(CJT.q).trim(),L=F.lista.filter(x=>!q||sinTil(x.e.n+' '+(x.e.esc||'')).includes(q));
 if(!F.lista.length)return '<i>No tenés conjuros preparados ni trucos: marcá la casilla de cada uno en la <a href="ficha.html" target="_blank" rel="noopener">Ficha PJ</a>.</i>';
 if(!L.length)return '<i>Ningún conjuro con ese nombre.</i>';
 if(F.pj){const us=(F.d.cmb||[]).filter(c=>c&&c.max>0).map(c=>[cjSlotNv(c.n),c]);
  return[...new Set(L.map(x=>+x.e.nv||0))].map(n=>{const s=n?us.filter(u=>u[0]===n).map(u=>u[1]):[];
   return '<div class="cjg"><b>'+(n?'Nivel '+n:L.every(x=>x.e.acn)?'💨 Acciones con salvación':'Trucos')+'</b>'+(s.length?' <small>'+s.map(c=>'🔋 '+(c.act|0)+'/'+c.max).join(' · ')+'</small>':'')+'</div>'+L.filter(x=>(+x.e.nv||0)===n).map(x=>cjFila(F,x)).join('')}).join('')}
 const u=F.c&&F.c.conj_usos;
 // 💨 primero las acciones con salvación, con lo que falta recargar
 const A=L.filter(x=>x.e.acn),hA=['acciones','adicionales','reacciones','legendarias','rasgos'].map(g=>{const l=A.filter(x=>x.e.g===g);return l.length?'<div class="cjg"><b>💨 '+ACCN.TIT[g]+' con salvación</b></div>'+l.map(x=>{const c=cjCostos(F,x.e)[0];
   return !c?cjFila(F,x):'<div class="cjfc'+(c.sin||c.q?'':' gas')+'">'+cjFila(F,x)+(c.sin?'<small class="cjct">'+(x.e.rec?'🎲 '+ACCN.recTxt(x.e):c.mx+'/día')+'</small>':cjCont(c.k,c.q,c.mx))+'</div>'}).join(''):''}).join('');
 return hA+cjGrupos(F.lista.filter(x=>!x.e.acn).map(x=>x.e),F.esp).map(g=>{const l=g.l.map(e=>L.find(x=>x.e===e)).filter(Boolean);if(!l.length)return '';
  const mx=g.k==='e'?+F.esp[g.n]||0:0;
  return '<div class="cjg"><b>'+esc(g.k==='e'?'Nivel '+g.n:g.t)+'</b>'+(g.k==='e'&&mx?u?cjCont('e|'+g.n,Math.max(0,mx-(+u['e|'+g.n]||0)),mx):' <small>'+mx+' espacios</small>':'')+'</div>'+
   l.map(x=>{if(g.k!=='d'||!u)return cjFila(F,x);const k='d|'+x.e.n;return '<div class="cjfc">'+cjFila(F,x)+cjCont(k,Math.max(0,g.m-(+u[k]||0)),g.m)+'</div>'}).join('')}).join('')}
const cjModoAuto=F=>{const est=F.f?estF(F.f):null;try{return estModoAtq(est||[])}catch(x){return 'n'}};
const cjVerbo=()=>{const F=cjFuente(),x=F&&cjAbierto(F);return x&&x.e.acn?'Usar':'Lanzar'};
const cjUbTxt=()=>{const F=cjFuente(),x=F&&cjAbierto(F);return x&&znPide(F,x.e)?AREA&&AREA.m!=='medir'?'✔ Nube ubicada. Tocá ⛈ La nube va acá (o movela).':'👉 Tocá el mapa para ubicar la nube.':cjUbTxt0()};
const cjUbTxt0=()=>auAbierta()?'⭕ Va con '+auAbierta().nombre+'. Tocá '+cjVerbo()+'.':AREA&&AREA.m!=='medir'?'✔ Área ubicada'+(AFEC.size?' · alcanza a '+AFEC.size:'')+'. Tocá '+cjVerbo()+' (o movela).':apSale()?'👉 Tocá en el mapa hacia dónde apunta.':'👉 Tocá el mapa para ubicar el área'+(AREA_M==='cono'||AREA_M==='linea'?' y arrastrá la manija de la punta para apuntar':'')+'.';
function cjCartaT(F,x){const e=x.e,R0=LECTOR.lee(e),R=efP(e)?{...R0,at:false,ap:cuAp(e),nota:[]}:R0,a=cjAreaN(F,e),C=cjCostos(F,e),c=cjCosto(F,e),da=cjDadoP(F,e),dA=cjDado(F,e,'A'),ny=LECTOR.rayos(e,cjNvL(F,e),F.niv),atq=cjLlevaAtq(e),sv=cjSalva(e),cq=cqOn(F,e),cu=cuOn(F,e),md=CJT.man||cjModoAuto(F),dis=CJT.ocu?' disabled':'';
 const ya=e.conc&&S.cmb?cjYaConc(F):null,arm=CJT.arm&&(CJT.arm.k==='conc|'+e.n||CJT.arm.k==='cu|'+e.n)&&Date.now()-CJT.arm.t<6000,bAtq='<button type="button" data-cj="atq"'+dis+'>🎲 Ataque '+cjSg(F.atk)+'</button>';
 let h='<div class="cjcab"><button type="button" data-cj="volver" title="Volver a la lista">‹ Todos</button><b>'+esc(e.n)+'</b>'+(apMovil()&&apNec(F,e)?'<button type="button" data-cj="mapa" title="Achicar la carta para apuntar en el mapa">🗺 Al mapa</button>':'')+'<small>'+(e.acn?esc(ACCN.TIT[e.g]):+e.nv?'Nivel '+e.nv:'Truco')+'</small></div><div class="cjinf">'+
  [a?cjIco(a)+' '+ANOM[a.m]+' de '+valTxt(a.L)+(a.m==='linea'?' × '+valTxt(a.W):'')+(a.H?' × '+valTxt(a.H)+' de alto':a.H===0?' en el suelo':''):'',sv&&!e.acn?'🛡 Salvación de '+CJNOM[sv]+(F.cd!=null?' <b>CD '+F.cd+'</b>':''):'',e.conc?'🧠 Concentración'+(cjRondas(e.du)?' ('+cjRondas(e.du)+' rondas)':''):'',e.rit?'🕯 Ritual':''].filter(Boolean).join(' · ')+(e.acn&&!e.ac?'':cjAcTag(e))+'</div>';
 if(e.acn&&e.sc)h+='<div class="csr">🛡 Salvación de <select data-css="scx" aria-label="Característica">'+['fue','des','con','int','sab','car'].map(k=>'<option value="'+k+'"'+(k===(CJT.scx||e.sc)?' selected':'')+'>'+CJNOM[k]+'</option>').join('')+'</select><label>CD <input type="number" data-css="cdx" min="1" max="40" value="'+cjCd(F,e)+'" aria-label="CD"></label></div>'+R.rev.map(n=>'<small class="cjnot">⚠ '+esc(n)+'.</small>').join('');
 if(S.cmb&&F.pj&&/impacto certero|golpe certero|true strike/.test(sinTil(e.n)))return h+'<button type="button" class="atT cjlz" data-cj="ic">⚔ Atacar con tu arma</button><small>Se tira desde ⚔ Atacar: usa tu característica de conjuros y suma el daño radiante.</small></div>';
 if(C.some(o=>!o.sin))h+='<label class="cjpag">🔋 Gastar <select data-cjs="cost"><option value="no"'+(c?'':' selected')+'>nada'+(e.rit?' (ritual)':'')+'</option>'+C.map(o=>'<option value="'+esc(o.k)+'"'+(c&&c.k===o.k?' selected':'')+(o.q?'':' disabled')+'>'+esc(o.t)+' ('+o.q+'/'+o.mx+')</option>').join('')+'</select></label>';
 if(e.cad)h+='<small class="cjnot">⛓ Pacto de la Cadena: lo lanzás con tu Acción, sin gastar espacio.</small>';
 else if(e.inv)h+='<small class="cjnot">👁 '+esc(e.inv)+': lo lanzás sobre vos cuantas veces quieras, sin gastar espacio'+(e.mxd?' y con el máximo de los dados':'')+'.</small>';
 else if(+e.nv&&F.pj&&!C.some(o=>!o.otro))h+='<small class="cjnot">No encontré un espacio de nivel '+e.nv+' en tus Usos y espacios (por ejemplo «Nivel '+e.nv+'»): podés lanzarlo igual y descontarlo a mano.</small>';
 else if(C.length&&!C.some(o=>!o.otro&&(o.q>0||o.sin)))h+='<small class="cjnot">'+(e.acn&&e.rec?'⚠ Todavía no recargó (podés usarlo igual).':'⚠ No '+(F.pj?'te':'le')+' quedan usos (podés '+(e.acn?'usarlo':'lanzarlo')+' igual).')+'</small>';
 else if(c&&!c.q)h+='<small class="cjnot">⚠ Ya no quedan «'+esc(c.t)+'»: para lanzarlo otra vez elegí otro espacio (si no, no se gasta nada).</small>';
 if(C.some(o=>o.sin))h+='<small class="cjnot">Los usos se cuentan cuando '+esc(F.nom)+' está en el combate.</small>';
 if(ya&&!cjIgual(ya.x,e.n)&&!znNube(F,e))h+='<small class="cjnot">⚠ Al lanzarlo se pierde la 🧠 '+(ya.x?'de «'+esc(ya.x)+'»':'concentración actual')+'.</small>';
 if(a)h+='<small class="cjub" id="cjUb">'+esc(cjUbTxt())+'</small><div id="cjAlt"></div>'+auCaja(F,e);
 h+=znCaja(F,e);const zk=znK(F,e),zp=znPide(F,e),zn=znNube(F,e);
 if(ny>1&&!cq&&!cu)h+='<small class="cjnot">'+(R.ray.w==='dardos'?'🎯 ':'✴ ')+ny+' '+R.ray.w+(atq?': tirá el ataque y el daño una vez por cada uno.':': el daño ya está sumado (si los repartís, corregí los dados).')+'</small>';
 R.nota.forEach(n=>h+='<small class="cjnot">ℹ '+esc(n)+'</small>');
 const rs=csOn(F,e);h+=csCaja(F,e,da)+efCaja(F,e);   // rs = el daño lo tira el servidor al lanzar: no va el botón 🎲 Daño
 if(cq)h+='<div class="csb" id="cqT">'+cqCaja(F,e)+'</div>';
 if(cu)h+='<div class="csb" id="cuT">'+cuCaja(F,e)+'</div>';
 else if(R.ap&&CU_OK===false&&modo==='dm')h+='<small class="cjnot">Para que se aplique solo a quien elijas corré setup_curar.sql.</small>';
 h+=fmCaja(F,e);if(S.cmb)h+=cjNoVe(F,e,cq?cqObj(F,e):cu?cuObj(F,e):[...CJT.ob].map(ficha).filter(Boolean));
 h+='<div class="cjbs">';
 if(a||+e.nv||R.luz||e.conc||C.length||rs||cq||cu||e.acn||zk)h+='<button type="button" class="cjlz'+(arm?' arm':'')+'" data-cj="lanzar"'+dis+'>'+(arm?'⚠ ¿Seguro? Tocá otra vez':e.acn?'💨 Usar':zp?'⛈ La nube va acá':zn?'⚡ Otro rayo (sin gastar)':zk==='man'?R.fic.em+' Lanzar':zk==='inv'?'👻 Invocar':zk==='rep'?'🔥 Lanzar':a?'📣 Lanzar':cq?'⚔ '+(+e.nv?'Lanzar y atacar':'Atacar'):cu?R.ap.k==='ef'?'🌟 Lanzar':R.ap.k==='dano'?'🎯 Lanzar':R.ap.k==='temp'?'🛡 Lanzar':'💚 Lanzar y curar':'✨ Lanzar')+'</button>';
 if(efPasa(F,e))h+='<button type="button" data-efx="pasa"'+dis+' title="Si el objetivo cayó a 0, pasa a otro sin gastar otro espacio">🔁 Pasarlo a otro (sin gastar)</button>';
 if(cq&&!a&&R.ot&&!CJT.op)h+='<button type="button" data-cj="otra" title="Ya lo lanzaste en otro turno: solo el ataque, sin gastar otro espacio"'+dis+'>⚔ Atacar otra vez (sin gastar)</button>';
 if(atq&&F.atk!=null&&!cq)h+=bAtq;
 if((cq||cu)&&da&&!rs){if(!(cu&&R.ap.tot))h+='<label title="Los leí de la descripción: corregilos si hace falta">'+(!cu||R.ap.k==='dano'?'💥 Daño'+(cu&&ny>1?' de cada uno':''):R.ap.k==='temp'?'🛡 Temporal':'💚 Cura')+' <input type="text" data-cjs="dmg" maxlength="24" value="'+esc(CJT.dmg!=null?CJT.dmg:da.x)+'"></label>'+(da.tipo?'<small>'+esc(da.tipo)+'</small>':'')}
 else if(da&&!(rs&&!da.cura)&&zk!=='man'&&zk!=='rep'&&!zp)h+='<button type="button" data-cj="dano"'+dis+'>'+(CJT.cr&&!da.cura?'💥 Daño crítico':da.cura?'💚 Curación':'🎲 Daño')+'</button><input type="text" data-cjs="dmg" maxlength="24" value="'+esc(CJT.dmg!=null?CJT.dmg:da.x)+'" aria-label="Dados" title="Los leí de la descripción: corregilos si hace falta">'+(da.tipo?'<small>'+esc(da.tipo)+'</small>':'');
 if(!cq&&!cu&&zk!=='esp'&&zk!=='rep'&&!(R.cu&&zn2())&&dA&&(rs||da.x!==dA.x))h+='<button type="button" data-cj="danoa"'+dis+'>'+(dA.cura?'💚 Curación ':CJT.cr?'💥 Crítico ':atq?'🎲 Daño del ataque ':'🎲 Daño aparte ')+esc(dA.x)+'</button>'+(dA.tipo?'<small>'+esc(dA.tipo)+'</small>':'');
 h+='</div>';
 if(atq&&F.atk!=null&&!cq)h+='<div class="mdmodo">'+[['n','Normal'],['v','Ventaja'],['d','Desventaja']].map(([k,t])=>'<button type="button" data-cj="modo" data-k="'+k+'" class="'+(md===k?'on':'')+'">'+t+'</button>').join('')+suBtn()+(!CJT.man&&md!=='n'?' <small>por '+(F.pj?'tus':'sus')+' estados</small>':'')+'</div>';
 if(CJT.at)h+=cqRes();
 if(CJT.res)h+='<div class="cjres">'+CJT.res+calHtml()+'</div>';
 if(cq)h+='<details class="cjot" data-cjd="otras"'+(CJT.otras?' open':'')+'><summary>Tirar sin objetivo</summary><div class="cjbs">'+bAtq+(dA?'<button type="button" data-cj="danoa"'+dis+'>'+(CJT.cr?'💥 Daño crítico ':'🎲 Daño ')+esc(dA.x)+'</button>':'')+'</div></details>';
 else if(!e.acn&&!cu&&zk!=='inv'&&((!atq&&F.atk!=null)||(!da&&!rs)))h+='<details class="cjot" data-cjd="otras"'+(CJT.otras?' open':'')+'><summary>Otras tiradas</summary><div class="cjbs">'+(!atq&&F.atk!=null?bAtq:'')+
  (!da&&!rs?'<button type="button" data-cj="dano"'+dis+'>'+(CJT.cr?'💥 Dados (crítico)':'🎲 Dados')+'</button><input type="text" data-cjs="dmg" maxlength="24" placeholder="2d6+3" value="'+esc(CJT.dmg||'')+'" aria-label="Dados">':'')+'</div></details>';
 return h+'<details class="cjtx" data-cjd="fich"'+(CJT.fich?' open':'')+'><summary>📖 '+(e.acn?'Texto de su ficha':'Ficha del conjuro')+'</summary>'+(e.acn?'<div class="sb"><p style="white-space:pre-wrap">'+esc(uni(e.desc))+'</p></div>':cjCarta(e))+'</details>'}
// 🧠 en qué se concentra quien lanza, con ✖ Dejar (dos toques, como en Combate pero sin confirm())
function cjConcH(F){const e=S.cmb?cjYaConc(F):null;if(!e)return '';const arm=CJT.arm&&CJT.arm.k==='dejar|'+(e.x||'')&&Date.now()-CJT.arm.t<6000;
 return '<div class="cjcon"><span>🧠 '+(F.pj?'Concentrado':esc(F.nom)+' se concentra')+(e.x?' en <b>'+esc(e.x)+'</b>':'')+(e.d?' <small>'+esc(durTxtT(e.d,F.pj?F.f?cmbIdDe(F.f):null:F.c.id))+'</small>':'')+'</span><button type="button" data-cj="dejar"'+(arm?' class="arm"':'')+(CJT.ocu?' disabled':'')+'>'+(arm?'¿Seguro? Tocá otra vez':'✖ Dejar')+'</button></div>'}
async function cjDejar(){const F=cjFuente(),e=cjYaConc(F);if(!e||CJT.ocu)return;const k='dejar|'+(e.x||'');
 if(!(CJT.arm&&CJT.arm.k===k&&Date.now()-CJT.arm.t<6000)){CJT.arm={k,t:Date.now()};cjPintar(true);setTimeout(()=>cjPintar(),6100);return}
 CJT.arm=null;CJT.ocu=true;cjPintar(true);let ok=false;try{ok=await concFijarT(null,null,F.pj?null:F.c.id)}finally{CJT.ocu=false}
 cjPintar(true);if(ok)avisoMapa('🧠 '+(F.pj?'Dejaste':F.nom+' dejó')+' la concentración'+(e.x?' en «'+e.x+'»':'')+'.')}
/* ---------- 👉 modo apuntar en el celular: la carta del conjuro se achica a una tira (#apBar) para dejar el mapa libre ----------
   APC = la carta está achicada · APR = último resultado visto (al lanzar, la carta se abre sola). La carta sigue dibujada escondida: la tira toca SU botón de lanzar. */
var APC=false,APR='';
const apMovil=()=>!TV&&matchMedia('(max-width:760px),(max-height:500px)').matches;
// ¿hay que marcar algo en el mapa? 'a' = achicar al abrir, 'm' = primero se elige en la carta (invocar), '' = no
function apNec(F,e){if(!F||!e||!CJT.x||CJT.op)return'';if(CJT.x.area)return auMueve(F,e)?'':'a';const k=znK(F,e);if(k==='inv')return'm';return k==='rep'||znAbi()||tqOn()||csOn(F,e)?'a':''}
function apEst(F,e){const nom=L=>[...new Set(L)].map(f=>f.nombre+(L.filter(z=>z===f).length>1?' ×'+L.filter(z=>z===f).length:'')).join(', ');
 if(CJT.x.area){const hay=AREA&&AREA.m!=='medir';if(znPide(F,e))return hay?'✔ Nube ubicada':'👉 Tocá dónde va la nube';if(!hay)return apSale()?'👉 Tocá hacia dónde apunta':znK(F,e)==='nube'?'👉 Tocá dónde cae el rayo':'👉 Tocá dónde va';
  const L=S.fichas.filter(f=>AFEC.has(f.id)&&!CJT.sx.has(f.id));return L.length?'✔ Alcanza a '+L.length+': '+nom(L):'✔ Ubicado: no alcanza a nadie'}
 if(znAbi())return CJT.mp?'✔ Lugar elegido':'👉 Tocá dónde aparece';
 const cq=cqOn(F,e),cu=!cq&&cuOn(F,e),n=cq?cqN(F,e):cu?cuN(F,e):0,L=cq?cqObj(F,e):cu?cuObj(F,e):[...CJT.ob].map(ficha).filter(Boolean);
 return L.length?'🎯 '+(n>1?L.length+' de '+n+': ':'')+nom(L):'👉 Tocá a quién'+(n>1?' (hasta '+n+')':'')}
function apPintar(){const B=$('apBar');if(!B)return;const F=REG_ON&&!TV&&CJT.x?cjFuente():null,x=F&&cjAbierto(F),res=CJT.res||(CJT.at?'at':'');
 if(APC&&res&&APR!==res)APC=false;APR=res;
 const on=!!(APC&&x&&apMovil()&&apNec(F,x.e)&&(!SBK||SBK==='reg')&&!tlAbierto());
 if(on){const lz=$('cjIn').querySelector('.cjlz'),c=cjCosto(F,x.e),av=[...new Set([...$('cjIn').querySelectorAll('.cjnot,.no')].filter(n=>n.classList.contains('no')||n.textContent.startsWith('⚠')).map(n=>n.textContent.trim()))].join(' · '),
   h='<div class="apF"><div class="apT"><b>'+esc(x.e.n)+'</b><small>'+esc(apEst(F,x.e))+(c&&!c.sin?' · 🔋 '+esc(c.t):'')+'</small></div>'+(lz?'<button type="button" data-ap="lz" class="cjlz'+(lz.classList.contains('arm')?' arm':'')+'"'+(lz.disabled?' disabled':'')+'>'+lz.innerHTML+'</button>':'')+
    '<button type="button" data-ap="ab" title="Ver la carta completa" aria-label="Ver la carta completa">▴</button><button type="button" data-ap="x" title="Dejar este conjuro" aria-label="Dejar este conjuro">✖</button></div>'+(fmPuede(F,x.e)&&(fmOn(F,x.e)||!fmLejos(F.f,fmFam(F)))?'<button type="button" data-ap="fm" class="apFm'+(fmOn(F,x.e)?' on':'')+'" aria-pressed="'+fmOn(F,x.e)+'"'+(CJT.ocu?' disabled':'')+'>'+(fmOn(F,x.e)?'✔ Lo entrega ':'👻 Que lo entregue ')+esc(fmFam(F).nombre)+'</button>':'')+(CJT.x.area?altH(true):'')+(av?'<div class="apA">'+esc(av)+'</div>':'');
  if(B._h!==h){B._h=h;B.innerHTML=h}}
 if(B.hidden===on){B.hidden=!on;vista.classList.toggle('apun',on)}}
$('apBar').addEventListener('click',e=>{const b=e.target.closest('[data-ap]');if(!b||b.disabled)return;const k=b.dataset.ap;
 if(k==='lz'){const z=$('cjIn').querySelector('.cjlz');if(z)z.click();return}
 if(k==='x'){cjCerrar();mtPintar();return}
 if(k==='fm'){const z=$('cjIn').querySelector('[data-fmt]');if(z)z.click();return}
 APC=false;if(MTK!=='mag'&&SBK!=='reg')menuCajon('reg');cjPintar(true);mtPintar();$(MTK==='mag'?'mtCu':'sdrwIn').scrollTop=0});
['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>$('apBar').addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
addEventListener('resize',()=>{if(CJT.x)cjPintar()});
function cjPintar(forzar){cjPintar0(forzar);altPintar();apPintar()}
function cjPintar0(forzar){const b=$('cjDet');if(!b)return;
 if(TV||modo==='local'||!REG_ON||typeof cjCarta!=='function'){b.hidden=true;return}
 cjCargar();const F=cjFuente(),IN=$('cjIn'),q=$('cjQ'),foco=document.activeElement;if(CJT.op&&F)opFija(F);
 if(CJT.x&&F&&!cjAbierto(F))cjCerrar(true);
 if(!F){b.hidden=modo!=='dm';if(modo==='dm'){$('cjRes').textContent='';q.hidden=true;const h='<small>Ninguna criatura del tablero tiene conjuros ni acciones con salvación (se cargan en Criaturas).</small>';if(IN._h!==h){IN._h=h;IN.innerHTML=h}}return}
 b.hidden=!F.hay;if(!F.hay)return;
 const x=cjAbierto(F);q.hidden=!!x||F.lista.length<9;if(q.hidden&&!x)CJT.q='';
 $('cjRes').textContent=(F.cd!=null?'CD '+F.cd+' · Ataque '+cjSg(F.atk):'')+(F.ab&&CJNOM[F.ab]?' · '+CJNOM[F.ab]:'');
 if(!forzar&&foco&&IN.contains(foco)&&(foco.tagName==='INPUT'||foco.tagName==='SELECT'))return;
 const h=(F.otros?x?'<small>🧙 '+esc(F.nom)+'</small>':'<label class="cjpag">🧙 Lanza <select data-cjs="who">'+F.otros.map(f=>'<option value="'+esc(f.id)+'"'+(f.id===F.id?' selected':'')+'>'+esc(f.nombre)+'</option>').join('')+'</select></label>':'')+
  (F.av?'<small class="cjnot">'+F.av+'</small>':'')+(CJT.op?'<div class="cjcon"><span>⚡ Contra <b>'+esc((ficha(CJT.op.m)||{}).nombre||CJT.op.n)+'</b>, que se aleja <small>(gasta tu Reacción)</small></span><button type="button" data-cj="opno"'+(CJT.ocu?' disabled':'')+'>‹ Volver al aviso</button></div>':'')+cjConcH(F)+(x?cjCartaT(F,x):cjLista(F));
 if(IN._h!==h){IN._h=h;IN.innerHTML=h}}
function cjCerrar(callado){const a=CJT.x&&CJT.x.area;if(CJT.x&&CJT.x.dur)$('habDur').value=CJT.x.dur;if(CJT.cas){CJT.cas=false;setHl('hh',null)}CJT.x=null;CJT.res='';CJT.cal=null;CJT.cost=CJT.dmg=CJT.man=CJT.arm=CJT.dev=CJT.mi=CJT.es=CJT.er=CJT.rp=CJT.si=CJT.sf=CJT.se=CJT.mv=CJT.ld=CJT.cdx=CJT.scx=CJT.e2=CJT.r2=CJT.p2=CJT.nub=CJT.mp=CJT.el=CJT.iv=null;CJT.renub=false;if($('alc'))setTimeout(dibujarAlcance,0);CJT.cr=false;CJT.rs=true;CJT.sx.clear();CJT.at=null;CJT.cob={};CJT.cup={};CJT.cuh=false;if(CJT.ob.size||CJT.aq.length){CJT.ob.clear();CJT.aq=[];marcarAfec()}
 if(a){HAB_ON=false;$('habConc').checked=false;$('habNom').value='';if(AREA_M!=='medir'){AREA_M='medir';AREA=null;recalcArea();pintarAreaUI()}}
 dibujarAlcance();if(!callado)cjPintar(true)}
function cjAbrir(k){const F=cjFuente(),x=F&&F.lista.find(z=>z.k===k);if(!x)return;cjCerrar(true);const e=x.e,a=cjAreaN(F,e);CJT.x={f:F.id,k,area:!!a};
 if(a&&F.f&&(a.em||e.acn))CJT.sx.add(F.f.id);   // una emanación no afecta a quien la lanza
 if(e.acn&&e.lee.enem)S.fichas.forEach(g=>{if(g.tipo==='criatura')CJT.sx.add(g.id)});   // "cada enemigo"
 if(a){AREA_M=a.m;AREA_L=clamp(+a.L||20,5,300);AREA_W=clamp(+a.W||5,5,300);altCero(a.H);RG=null;dibujarRegla();$('areaL').value=AREA_L;$('areaW').value=AREA_W;AREA=null;
  $('habNom').value=String(e.n).slice(0,40);HAB_ON=true;$('habConc').checked=!!e.conc;
  CJT.x.dur=$('habDur').value;$('habDur').value=!e.acn&&e.conc||/ronda|minuto|hora|d[ií]a|round|minute|hour|\bday/i.test(String(e.du||''))?'fija':'turno';
  pintarAreaUI();recalcArea();znAbrir(F,e);if(auMueve(F,e))auPon(F,e);else if(e.acn)acPon(F,a);estado(e.acn?'💨 «'+e.n+'»: '+(AREA?'ya está ubicada; tocá el mapa si querés moverla':'ubicala en el mapa')+' y tocá 💨 Usar.':'✨ «'+e.n+'»: '+(auMueve(F,e)?'el área va con '+F.f.nombre+'. Tocá':'ubicá el área en el mapa y tocá')+' 📣 Lanzar.')}
 else if(AREA_M!=='medir'){AREA_M='medir';AREA=null;recalcArea();pintarAreaUI()}
 if(!a&&cqOn(F,e)){const o=cqVe(F,MEF);if(o&&!esMuerta(o))CJT.aq=[o.id];marcarAfec();atCargar([o]).then(()=>cjPintar(true));estado('⚔ «'+e.n+'»: tocá en el mapa a quién atacás.')}
 if(!a&&cuOn(F,e))cuEmpezar(F,e);
 if(znK(F,e)){dibujarAlcance();const k=znK(F,e);if(k==='man')estado('🐾 «'+e.n+'»: tocá en el mapa dónde aparece y después 🐾 Lanzar.');else if(k==='inv')estado('👻 «'+e.n+'»: tocá en el mapa dónde aparece y después 👻 Invocar.');else if(k==='nube')estado(znNube(F,e)?'⚡ Tocá debajo de la nube dónde cae el rayo.':'⛈ Tocá el mapa para ubicar la nube.')}
 APC=apNec(F,e)==='a';cjPintar(true);if(MTK==='mag'){mtPintar();$('mtCu').scrollTop=0;return}
 try{if(SBK==='reg')$('sdrwIn').scrollTop=0;else $('cjDet').scrollIntoView({block:'nearest'})}catch(z){}}

// deja el área puesta: lo que sale de la criatura va centrado en ella; un cono o una línea sale de su borde y apunta al personaje más cercano
function acPon(F,a){const c=centroFicha(F.f);if(a.m==='radio'){if(!a.em)return;AREA_L=clamp(a.L+abEx(F.f),5,300);$('areaL').value=AREA_L;AREA={m:'radio',x:c.x,y:c.y,ang:0,ex:abEx(F.f)};altAuto();recalcArea();return}
 if(a.m!=='cono'&&a.m!=='linea')return;let o=null,m=1e9;S.fichas.forEach(g=>{if(g.tipo!=='pj'||esMuerta(g))return;const p=centroFicha(g),d=Math.hypot(p.x-c.x,p.y-c.y);if(d>0&&d<m){m=d;o=p}});if(!o)return;
 const an=Math.atan2(o.y-c.y,o.x-c.x),r=F.f.talla>3?anchoFicha(F.f)/2-S.size*.4:0;AREA={m:a.m,x:c.x+Math.cos(an)*r,y:c.y+Math.sin(an)*r,ang:an};altAuto(o);recalcArea()}

/* tiradas: el jugador en el servidor; las de una criatura en el dispositivo de quien dirige (no las ven los jugadores, como en Combate) */
const cjAzar=c=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%c+1};
const cjResH=(t,det,tot,ex)=>'<div class="cjr1"><b class="cjtot">'+tot+'</b><span><b>'+esc(t)+'</b><br><small>'+det+'</small>'+(ex||'')+'</span></div>';
async function cjAtq(){const F=cjFuente(),x=cjAbierto(F);if(!x||CJT.ocu||F.atk==null)return;const md=CJT.man||cjModoAuto(F);CJT.ocu=true;cjPintar(true);let g,t,err=null,cmb=false;
 if(F.pj){let r;try{r=await sb.rpc('tirar_prueba',{p_etiqueta:('Ataque: '+x.e.n).slice(0,30),p_mod:clamp(F.atk,-20,30),p_modo:md})}catch(z){r={error:z}}
  if(r.error)err=r.error.message||String(r.error);else{g=r.data.d[0];t=r.data.t;cmb=!!r.data.cmb}}
 else{const v=md==='n'?[cjAzar(20)]:[cjAzar(20),cjAzar(20)],ag=(estF(F.f)||[]).find(z=>z&&z.k==='agotado'),xx=ag?-2*agN(ag):0;
  g={v,e:v.length>1&&(md==='v'?v[1]>v[0]:v[1]<v[0])?1:0,m:F.atk,k:md,x:xx};const E=efTira(F.f,null);g.b=E.b;t=v[g.e]+F.atk+xx+E.n}
 CJT.ocu=false;if(err){aviso(err);cjPintar(true);return}
 const e=g.v.length>1?g.e|0:0,nat=g.v[e],cm=F.pj?+F.d.critMin||20:20;CJT.cr=nat>=cm;CJT.man=null;
 CJT.res=cjResH('Ataque',g.v.map((v,i)=>i===e?'d20: '+v:'<s>'+v+'</s>').join(' / ')+(g.m?' '+cjSg(g.m):'')+(g.x?' − '+(-g.x)+' agot.':'')+(g.b?' '+esc(g.b):'')+(g.k==='v'?' · ventaja':g.k==='d'?' · desventaja':''),t,
  (CJT.cr?'<br><b style="color:#7dffa0">¡CRÍTICO!'+(nat<20?' ('+nat+' natural)':'')+'</b>':nat===1?'<br><b style="color:#ff9c9c">¡Pifia! Falla.</b>':'')+(F.pj?'':'<br><small>🔒 Solo lo ves vos.</small>'));
 if(cmb)try{rtPing('combate')}catch(z){}cjPintar(true);cjVerRes()}
async function cjDano(cual){const F=cjFuente(),x=cjAbierto(F);if(!x||CJT.ocu)return;const da=cual?cjDado(F,x.e,cual):cjDadoP(F,x.e),p=cjExpr(!cual&&CJT.dmg!=null?CJT.dmg:da&&da.x);
 if(!p){aviso('Escribí los dados, por ejemplo 8d6 o 2d8+3.');return}
 const cura=!!(da&&da.cura),cr=CJT.cr&&!cura,tot=Object.values(p.d).reduce((a,n)=>a+n,0),may=Math.max(...Object.values(p.d)),mx=cr?Object.entries(p.d).reduce((a,[k,n])=>a+k*n,0):0;
 if(may>40||tot>60||Math.abs(p.m)>200){aviso('Son demasiados dados: hasta 40 de un tipo.');return}
 const et=((cr?'💥 ':'')+(cura?'Curación: ':da?'Daño: ':'')+x.e.n).slice(0,30);CJT.ocu=true;cjPintar(true);let d=null,t=0,nota='',err=null;
 if(F.pj&&may<=10&&tot<=20&&p.m>=-20&&p.m<=50){let r;try{r=await sb.rpc('tirar_dano',{p_etiqueta:et,p_dados:p.d,p_mod:p.m,p_crit:cr})}catch(z){r={error:z}}
  if(r.error)err=r.error.message||String(r.error);else{d=r.data.d;t=r.data.t;if(r.data.cmb)try{rtPing('combate')}catch(z){}}}
 else if(F.pj&&may<=20&&typeof DMESA!=='undefined'&&DMESA.ok!==false){const r=await DMESA.tirar(p.d,(et+(mx+p.m?' ('+cjSg(mx+p.m)+')':'')).slice(0,40),false);   // más dados de los que acepta tirar_dano
  if(r.error)err=r.error.message;else if(r.data){d=r.data.d;t=Math.max(0,r.data.t+mx+p.m)}}
 if(!d&&!err){d=Object.entries(p.d).map(([k,n])=>({c:+k,v:Array.from({length:n},()=>cjAzar(+k))}));t=Math.max(0,d.reduce((a,g)=>a+g.v.reduce((b,v)=>b+v,0),0)+mx+p.m);nota=F.pj?'📱 Solo en tu pantalla.':'🔒 Solo lo ves vos.'}
 CJT.ocu=false;if(err){aviso(err);cjPintar(true);return}
 CJT.res=cjResH((cura?'Curación':cr?'Daño crítico':'Daño')+(da&&da.tipo?' '+da.tipo:''),(mx?mx+' (máx.) + ':'')+d.map(g=>g.v.length+'d'+g.c+' ('+g.v.join(', ')+')').join(' + ')+(p.m?' '+cjSg(p.m):''),t,(!cura&&!cual&&LECTOR.lee(x.e).mi?'<br><small>Mitad: '+Math.floor(t/2)+'</small>':'')+(nota?'<br><small>'+nota+'</small>':''));
 CJT.cr=false;cjPintar(true);cjVerRes()}
function cjVerRes(){const r=$('cjIn').querySelector('.cjres');if(r)try{r.scrollIntoView({block:'nearest'})}catch(x){}}

/* gastar (d = 1) o devolver (d = −1). Siempre relee lo guardado antes de escribir; devuelve lo que queda o null */
async function cjGastar(F,c,d){
 if(F.pj){const r=await sb.from('fichas').select('datos').eq('user_id',S.yo).single();if(r.error||!r.data){aviso(r.error?r.error.message:'No encontré tu ficha.');return null}
  const dt=r.data.datos||{},L=(dt.cmb||[]).map(z=>({...z})),y=L[c.i]&&String(L[c.i].n||'').trim()===c.n?L[c.i]:L.find(z=>String(z.n||'').trim()===c.n);if(!y){aviso('No encontré «'+c.n+'» en tus Usos y espacios.');return null}
  const i=L.indexOf(y),u=await GF.guardar(S.yo,{c:[{i,d:-d}]});if(u.error){aviso(u.error.message);return null}   // guardar.js: solo el gasto
  LECTOR.ordena(dt.conjuros);CJT.F={...dt,cmb:u.data.cmb};CJT.t=Date.now();return u.data.cmb[i].act|0}
 if(!F.c)return null;const r=await sb.from('combatientes').select('conj_usos').eq('id',F.c.id).single();if(r.error||!r.data){aviso(r.error?r.error.message:'Ya no está en el combate.');return null}
 const u={...(r.data.conj_usos||{})},n=clamp((+u[c.k]||0)+d,0,c.mx);if(n)u[c.k]=n;else delete u[c.k];
 const w=await sb.from('combatientes').update({conj_usos:u}).eq('id',F.c.id);if(w.error){aviso(w.error.message);return null}
 const v=VIDA&&VIDA.cb.find(z=>z.id===F.c.id);if(v)v.conj_usos=u;F.c.conj_usos=u;try{rtPing('combate')}catch(z){}return c.mx-n}
// después de lanzar: gasta lo elegido y deja el resultado en la carta. Devuelve el texto
async function cjTrasLanzar(F,e){APR='';if(CJT.op){const o=CJT.op;CJT.op=null;await opCerrar(o.id,true)}if(mtOn()&&F.pj&&(e.ac||/acci|action/i.test(e.tc||'')))accUsar(mtMio()?cjAc(e):'r');   // ✅ se tacha sola
 CTP={};nivAnota(F,e,cjNvL(F,e));const c=cjCosto(F,e);let t='';CJT.dev=null;CJT.cal=null;if(c&&c.fs&&mtOn()&&mtMio())accUsar('a');   // Compañero salvaje: acción de Magia
 if(e.acn){const cb=F.c,su=cb&&S.cmb&&S.cmb.id==cb.id,ac=e.ac;
  if(c&&!c.sin&&c.q>0){CJT.dev=c;if(await acUsos(cb,u=>{u[c.k]=(+u[c.k]||0)+1;if(e.rec&&su)u['rx|'+e.uso]=S.cmb.ronda})){t=e.rec?' 🎲 Queda sin recargar ('+ACCN.recTxt(e)+').':' 🔋 Le quedan '+(c.q-1)+'/'+c.mx+'.';CJT.cost=c.k}else CJT.dev=null}
  if(cb&&ac&&(su||ac==='r')){const x=INI.d&&INI.d.l.find(z=>z.c===cb.id);if(x&&!(x.acc||{})[ac])accMarcar(cb.id,ac)}
  if(cb&&e.leg&&S.cmb)legMover(cb.id,e.leg);if(cb&&e.mu&&cb.hp<=0)await acUsos(cb,u=>{u['mu|'+e.uso]=1});
  CJT.res='<div>✅ <b>'+esc(e.n)+'</b> usado.'+esc(t)+(CJT.dev?' <button type="button" data-cj="dev">↩ Devolver</button>':'')+'</div>';cjPintar(true);pintarCmb();return t}
 if(c&&!c.sin&&c.q>0){const q=await cjGastar(F,c,1);if(q!=null){t=' 🔋 '+c.t+': '+(q===1?'queda':'quedan')+' '+q+'/'+c.mx+'.';CJT.dev=c;CJT.cost=znNube(F,e)?'no':c.k}}   // queda elegido el mismo espacio: el 🎲 Daño de después usa ese nivel
 {const l=LECTOR.lee(e).luz;if(l&&LUZ_OK&&F.f){let r;try{r=await sb.rpc('tablero_ficha_luz',{p_id:F.f.id,p_b:l[0],p_t:l[1]})}catch(z){r={error:z}}if(!r.error)t+=' 💡 Tu ficha da luz: se apaga en 💡 Luz y altura.'}}
 if(fmOn(F,e)){const g=fmFam(F);CJT.fmt=null;let r;try{r=await sb.rpc('fam_poder',{p:{id:g.id,k:'toque'}})}catch(z){r={error:z}}t+=r.error?' ⚠ '+(r.error.message||r.error):' 👻 Lo entregó '+g.nombre+(S.cmb?' con su Reacción.':'.')}
 CJT.res='<div>✅ <b>'+esc(e.n)+'</b> lanzado.'+esc(t)+(CJT.dev?' <button type="button" data-cj="dev">↩ Devolver</button>':'')+'</div>';cjPintar(true);return t}
async function cjLanzar(otra){const F=cjFuente(),x=cjAbierto(F);if(!x||CJT.ocu)return;const e=x.e;if(CJT.op&&!opVive()){opFuera();return}
 if(otra)CJT.fmt=null;if(fmOn(F,e)&&fmLejos(F.f,fmFam(F))){avisoMapa('⚠ '+fmFam(F).nombre+' está a más de '+valTxt(100)+': no puede entregarlo.');return}
 if(znPaso(F,e))return;if(znK(F,e)==='man'){await znLanzar(F,e);return}if(znK(F,e)==='inv'){await ivLanzar(F,e);return}if(znK(F,e)==='rep'){await znRepLanza(F,e);return}if(znK(F,e)==='tele'){await teLanzar(F,e);return}
 const zar=znK(F,e)==='arm';if(zar&&!otra&&!CJT.mp&&!znArmaF(F,e)){avisoMapa('👉 Primero tocá en el mapa dónde aparece «'+e.n+'».');return}
 if(cjArea(e)){
  if(!AREA||AREA.m==='medir'){avisoMapa('👉 Primero tocá el mapa para ubicar el área de «'+e.n+'».');return}
  if(!cjIgual($('habNom').value,e.n))$('habNom').value=String(e.n).slice(0,40);await lanzarHab();return}
 if(cuOn(F,e)){await cuLanzar(F,e);return}
 const cs=csArmar(F,e);if(cs&&cs.mal){avisoMapa('⚠ '+cs.mal);return}
 if(cs){cs.obj=[...CJT.ob].filter(i=>{const f=ficha(i);return f&&!fichaTapada(f)});if(!cs.obj.length){avisoMapa('🎯 Primero tocá en el mapa a quién le lanzás «'+e.n+'».');return}}
 const cq=cqOn(F,e),T=cq?cqObj(F,e):[],nq=cq?cqN(F,e):0;
 if(cq&&T.length<nq&&!(zar&&!otra)){avisoMapa(T.length?'🎯 Te '+(nq-T.length>1?'faltan repartir '+(nq-T.length):'falta repartir 1')+': tocá otra vez en el mapa.':'🎯 Primero tocá en el mapa a quién atacás con «'+e.n+'».');return}
 const conc=!otra&&e.conc&&S.cmb&&CONC_OK===true&&(F.pj||F.c);
 if(conc&&!concPermiso(e.n,cjYaConc(F)))return;
 if(!otra&&!await contraPaso(F,e))return;
 CJT.ocu=true;CJT.at=null;cjPintar(true);let t='';
 // primero los ataques: si el servidor los rechaza, no se gasta nada
 if(cq&&T.length){let ok=false;try{ok=await cqTirar(F,e,T,otra?LECTOR.lee(e).ot||'a':cjAc(e))}finally{if(!ok||otra)CJT.ocu=false;mtPintar()}if(otra&&ok)CJT.res='';if(!ok||otra){cjPintar(true);cjVerRes();return}}
 try{t=await cjTrasLanzar(F,e);if(cs){cs.cn=!!conc;await csMandar(cs);await casDano(F,e,cs.obj)}t+=await znTras(F,e,T,conc,cs);if(conc&&await concFijarT(String(e.n).slice(0,40),cjRondas(e.du),F.pj?null:F.c.id))t+=' 🧠 '+(F.pj?'Te concentrás':F.nom+' se concentra')+'.'}
 finally{CJT.ocu=false}
 cjPintar(true);if(cq&&T.length)cjVerRes();avisoMapa('✨ '+e.n+' lanzado.'+t)}
/* ---------- ⚔ conjuros de ataque: como Atacar (objetivo, distancia, CA, crítico), con un ataque por cada rayo ----------
   CJT.aq = objetivos elegidos (uno por rayo, se pueden repetir) · CJT.at = lo que salió. Solo con combate en curso; sin combate quedan los botones sueltos.
   El jugador tira en el servidor (ataque_tirar / ataque_dano) y al DM le llega el cartel de siempre; las de criaturas las ve solo quien dirige. */
const cqOn=(F,e)=>!!S.cmb&&!!F&&!!F.f&&F.atk!=null&&cjLlevaAtq(e);
const cqN=(F,e)=>cjArea(e)?1:Math.max(1,LECTOR.rayos(e,cjNvL(F,e),F.niv));
const cqVe=(F,id)=>{const f=id&&ficha(id);return f&&!znF(f)&&f.id!==F.f.id&&!fichaTapada(f)?f:null};
const cqEn=(F,c)=>S.fichas.slice().reverse().find(f=>cqVe(F,f.id)&&!esMuerta(f)&&huella(f).some(h=>h.a===c.a&&h.b===c.b))||null;
function cqObj(F,e){if(cjArea(e)){const f=AREA&&AREA.m!=='medir'?cqEn(F,celdaEn(AREA.x,AREA.y)):null;return f?[f]:[]}
 return CJT.aq.map(i=>cqVe(F,i)).filter(Boolean).slice(0,cqN(F,e))}
const cqW=e=>{const op=CJT.op?{op:1}:{};if(CJT.fmt===e.n)return{cerca:true,...op};const q=LECTOR.lee(e).aq;return q&&q.cerca?{cerca:true,...op}:{al:q,cj:1,...op}};
function cqCaja(F,e){const a=cjArea(e),n=cqN(F,e),T=cqObj(F,e),R=LECTOR.lee(e),dm=modo==='dm',fal=n-T.length,dis=CJT.ocu?' disabled':'';
 if(!a&&modo==='jug')buCargar(F.f);let h='<b>🎯 '+(a?'Objetivo del ataque':n>1&&!CJT.op?'¿A quién va cada '+(R.ray&&R.ray.w==='dardos'?'dardo':'rayo')+'? ('+T.length+' de '+n+')':'Objetivo')+'</b>'+(!a&&modo==='jug'&&BU_OK&&!CJT.op?' <button type="button" data-cq="cas" class="'+(CJT.cas?'on':'')+'"'+dis+'>🎯 A una casilla</button>'+(CJT.cas?'<br><small>Tocá dónde creés que está. Si no hay nadie, falla y se gasta igual.</small>':''):'');
 if(!T.length)return h+'<div class="atO">'+(a?'Centrá el área en el objetivo':'👆 Tocá al objetivo en el mapa')+'</div>'+(a?'<small>Si en el centro no hay nadie, se lanza sin el ataque.</small>':n>1?'<small>Un toque por cada uno: podés repetir.</small>':'');
 [...new Set(T)].forEach(o=>{const M=atMira(F.f,o,cqW(e)),c=T.filter(z=>z===o).length,ca=dm?atCA(o):null,cb=cobDe(F.f,o,cqW(e)),cn=CJT.cob[o.id]??cb.n,cT=cobTxt(cn===cb.n?cb:{n:cn}),md=CJT.man||M.md,q=' data-id="'+esc(o.id)+'"'+dis;
  h+='<div class="csf"><span class="csn"><b>'+esc(o.nombre)+'</b>'+(n>1?' × '+c:'')+' <small>📏 '+valTxt(CJT.op?M.d:atPies(znK(F,e)==='arm'&&!CJT.mp&&znArmaF(F,e)||fmDe(F,e),o))+(dm?' · 🛡 CA '+cobCAt(ca,cn):'')+(md==='v'?' · ⬆ ventaja':md==='d'?' · ⬇ desventaja':'')+(M.cr?' · 💥 si pega es crítico':'')+(M.por&&!CJT.man?'<br>'+esc(M.por):'')+(M.av?'<br><b class="no">'+esc(M.av)+'</b>':'')+(zl=>zl?'<br><b class="no">'+zl+'</b>':'')(znLejos(F,e,o))+(cT?'<br><b class="cobT">'+cT+'</b>':'')+'</small></span>'+
   (a||CJT.op?'':'<button type="button" data-cq="menos"'+q+' title="Sacar">'+(n>1?'−':'🗑')+'</button>'+(n>1?'<button type="button" data-cq="mas" data-id="'+esc(o.id)+'"'+(fal>0?dis:' disabled')+' title="Uno más">+</button>':''))+'</div>'+(dm?cobBtns(cn,'data-cq="cob" data-id="'+esc(o.id)+'"',CJT.ocu):'')});
 if(fal>0)h+='<div class="csr"><small>'+(fal>1?'Faltan '+fal:'Falta 1')+': tocá en el mapa.</small><button type="button" data-cq="todos"'+dis+'>'+(fal>1?'Los '+fal+' que faltan':'El que falta')+' a '+esc(T[T.length-1].nombre)+'</button></div>';
 return h+'<div class="mdmodo">'+[['','Automático'],['n','Normal'],['v','Ventaja'],['d','Desventaja']].map(([k,t])=>'<button type="button" data-cq="modo" data-k="'+k+'" class="'+((CJT.man||'')===k?'on':'')+'">'+t+'</button>').join('')+suBtn()+'</div>'}
function cqAlcance(){const b=$('cqT');if(!b)return;const F=cjFuente(),x=cjAbierto(F);if(!x||!cqOn(F,x.e))return;const h=cqCaja(F,x.e);if(b._h!==h){b._h=h;b.innerHTML=h}
 const T=cqObj(F,x.e);if(T.length&&modo==='dm'&&T.some(o=>o.cid!=null?!CJT.CR[o.cid]:o.jugador&&!ATPJ[o.jugador]))atCargar(T).then(()=>{const y=cjAbierto(cjFuente());if(y===x||y&&y.k===x.k)cjPintar(true)})}
function cqTap(c,F,x){if(!x||cjArea(x.e)||!cqOn(F,x.e))return false;const f=cqEn(F,c)||(CJT.cas&&modo==='jug'&&!huella(F.f).some(h=>h.a===c.a&&h.b===c.b)?casF('@'+c.a+','+c.b):null);if(!f)return false;if(CJT.ocu)return true;if(f.cas)setHl('hh',[c]);
 const n=cqN(F,x.e);CJT.aq=cqObj(F,x.e).map(o=>o.id);if(CJT.at){CJT.at=null;CJT.res='';CJT.aq=[]}
 if(n===1)CJT.aq=CJT.aq[0]===f.id?[]:[f.id];else if(CJT.aq.length<n)CJT.aq.push(f.id);else{avisoMapa('Ya repartiste los '+n+': sacá uno con − para cambiarlo.');return true}
 marcarAfec();cjPintar(true);mtPintar();atCargar([f]).then(()=>cjPintar(true));return true}
$('cjIn').addEventListener('click',ev=>{const b=ev.target.closest('[data-cq]');if(!b||b.disabled)return;const k=b.dataset.cq,F=cjFuente(),x=cjAbierto(F),i=b.dataset.id;if(!x||CJT.ocu)return;
 if(k==='cas'){CJT.cas=!CJT.cas;CJT.aq=CJT.aq.filter(i=>i[0]!=='@');setHl('hh',null)}
 else if(k==='modo')CJT.man=b.dataset.k||null;
 else if(k==='cob'){const n=+b.dataset.c;if(b.dataset.i!=null){const r=CJT.at&&CJT.at.L[+b.dataset.i];if(r){r.cob=n;r.cobq=''}}else CJT.cob[i]=n}
 else if(k==='dano'){cqDano();return}
 else if(k==='q'||k==='h'||k==='e'){cqQuitar(+b.dataset.i,k==='q'?false:k==='h'||k);return}
 else if(k==='qt'){cqQuitar(-1);return}
 else{const A=CJT.aq=cqObj(F,x.e).map(o=>o.id),n=cqN(F,x.e);if(k==='menos'){const p=A.lastIndexOf(i);if(p>=0)A.splice(p,1)}else if(k==='mas'){if(A.length<n)A.push(i)}else while(A.length&&A.length<n)A.push(A[A.length-1]);marcarAfec()}
 cjPintar(true);mtPintar()});
// una tirada por objetivo. ak = con qué se paga (a acción, b adicional, r reacción). true = salió al menos una
async function cqTirar(F,e,T,ak){APR='';const R=LECTOR.lee(e),jug=modo==='jug',f=F.f,x=INI.d&&S.cmb&&INI.d.l.find(z=>z.c===S.cmb.id),mio=!!x&&String(cmbIdDe(f))===String(x.c),a0=!!(x&&x.acc&&x.acc.a),cm=F.pj?+F.d.critMin||20:20,L=[],
  da=cjDado(F,e,'A'),ho=(efX(e)||{}).q==='h',nE=R.ea&&ETK[R.ea]?'🩹 Si pega: '+ETK[R.ea].n+' ('+(R.eu==='ini'?'inicio':R.eu?'fin':'dura')+')':ho?'🌟 Si pega deja su efecto'+(cjNvL(F,e)?' N'+cjNvL(F,e):''):'';let err='';await visYa(f,T);
 for(const o of T){const M=atMira(f,o,cqW(e)),X=efAtaque(f,o,{},true),cb=cobDe(f,o,cqW(e)),cn=CJT.cob[o.id]??cb.n,r=await atRoll(f,o,e.n,F.atk,CJT.man||M.md,cm,M.cr,[nE,znNota(R),CJT.op?'⚡ Ataque de oportunidad':'',R.vam?'🩸 Recupera la mitad del daño':'',fmOn(F,e)?'👻 Lo entrega '+String(fmFam(F).nombre).slice(0,24):cqW(e).cerca?'🎯 Se mide desde otro punto':'',precOn(f,cqW(e))?'🎯 Lanzador preciso':'',M.av].filter(Boolean).join(' · '));if(r.err){err=r.err;break}
  L.push({o:o.id,n:o.nombre,t:r.t,nat:r.nat,det:atDet(r.g),cm,cr:r.nat>=cm||(M.cr&&r.nat!==1),ev:r.ev,ex:X.ex,dano:null,g:r.g,au:!!M.cr,cob:cn,cobq:cn===cb.n?cb.q:''})}
 if(err)aviso(err);if(!L.length)return false;
 CJT.at={n:e.n,f:f.id,L,d:!cjArea(e)&&CJT.dmg!=null?CJT.dmg:da?da.x:'',ti:da&&da.tipo||'',ea:R.ea,eu:R.eu,vam:R.vam,tira:znNota(R),efx:ho,nv:cjNvL(F,e),me:!!(cqW(e).cerca||R.aq&&R.aq.me>0)};CJT.man=null;CJT.cob={};try{navigator.vibrate&&navigator.vibrate(L.some(z=>z.cr)?[80,40,80]:40)}catch(z){}
 if(jug){if(mio&&ak!=='a'&&!a0&&L[0].ev)try{await sb.rpc('acc_marcar',{p_c:x.c,p_k:'a',p_on:false})}catch(z){}   // ataque_tirar marca siempre la Acción
  if(mtOn())await accUsar(mio?ak:'r');atPing()}
 else if(mio&&x.acc&&!x.acc[ak])accMarcar(x.c,ak);
 iniCargar(true);return true}
const cqCA=r=>modo==='dm'?cobCA(atCA(ficha(r.o)),r.cob):null,cqFalla=r=>r.nat===1||modo==='dm'&&atPega(r,cqCA(r))===false;
function cqRes(){const A=CJT.at,dm=modo==='dm',dis=CJT.ocu?' disabled':'',F=A.L.filter(r=>r.dano==null&&!cqFalla(r)),Q=A.L.filter(r=>r.dano!=null&&!r.ap&&hpDe(ficha(r.o)||{})),eN=A.ea&&ETK[A.ea]?' y '+ETK[A.ea].ic+' '+ETK[A.ea].n:'';
 let h='<div class="cjres cqr">'+A.L.map((r,i)=>'<div class="cjr1"><b class="cjtot">'+r.t+'</b><span><b>→ '+esc(r.n)+'</b> '+(r.nat===1?'<b class="no">¡Pifia! Falla.</b>':(dm?atVeo(r,cqCA(r))+' <small>(CA '+cobCAt(atCA(ficha(r.o)),r.cob)+')</small>':'')+(r.cr?' <b class="ok">¡CRÍTICO'+(r.nat>=r.cm?'':' si pega')+'!</b>':''))+'<br><small>'+r.det+'</small>'+(r.cob&&r.nat!==1?'<br><small class="cobT">'+cobTxt({n:r.cob,q:r.cobq})+'</small>':'')+(dm&&r.nat!==1&&!r.ap?cobBtns(r.cob|0,'data-cq="cob" data-i="'+i+'"',CJT.ocu):'')+
   (r.dano!=null?'<br>💥 <b>'+r.dano+'</b> '+esc(A.ti)+' <small>'+esc(r.ddet)+'</small>'+(dm&&!r.ap?cqRd(r).h:''):'')+
   (r.ap?'<br><small>✔ '+esc(r.ap)+'</small>':dm&&r.dano!=null?hpDe(ficha(r.o)||{})?'<br><button type="button" data-cq="q" data-i="'+i+'"'+dis+'>'+rdBot(cqRd(r),eN)+'</button>'+(cqRd(r).h?'<button type="button" data-cq="e" data-i="'+i+'"'+dis+'>Entero ('+r.dano+')</button>':'')+'<button type="button" data-cq="h" data-i="'+i+'"'+dis+'>½ ('+Math.floor(r.dano/2)+')</button>':'<br><small>No está en el combate: descontalo a mano.</small>':'')+'</span></div>').join('');
 if(F.length&&A.d)h+='<button type="button" class="atT" data-cq="dano"'+dis+'>'+(F.every(r=>r.cr)?'💥 Tirar daño crítico':'🎲 Tirar el daño')+(F.length>1?' de los '+F.length:'')+' <small>('+esc(A.d)+(F.length>1?' cada uno':'')+')</small></button>';
 if(dm&&Q.length>1)h+='<button type="button" class="atT" data-cq="qt"'+dis+'>❤ Descontar todo</button>';
 return h+(dm?'<small>🔒 Solo lo ves vos.</small>':A.L.some(r=>r.nat!==1)?'<small>El DM decide cuáles pegan'+(A.ea?' y si queda '+ETK[A.ea].n.toLowerCase():'')+'.</small>':'')+'</div>'}
async function cqDano(){const A=CJT.at;if(!A||CJT.ocu)return;CJT.ocu=true;cjPintar(true);let err='';
 try{for(const r of A.L){if(r.dano!=null||cqFalla(r))continue;const d=await atDados(A.d,{w:{d:A.d,t:A.ti,mg:1}},r.cr,r.ev,A.n,r.ex);if(d.err){err=d.err;break}r.dano=d.t;r.mx=d.mx;r.ddet=d.det;r.tir=d.d;r.ti=d.ti}}finally{CJT.ocu=false}
 if(err)aviso(err);if(modo==='jug')atPing();cjPintar(true);cjVerRes()}
const cqRd=r=>rdDano(ficha(r.o),r.ti,r.dano,r.tir,r.cr,true);
async function cqQuitar(i,mitad){const A=CJT.at;if(!A||CJT.ocu)return;CJT.ocu=true;cjPintar(true);
 try{for(const r of i<0?A.L:[A.L[i]]){const o=r&&ficha(r.o);if(!o||r.dano==null||r.ap||!hpDe(o))continue;const n=mitad==='e'?r.dano:mitad?Math.floor(r.dano/2):cqRd(r).n;if(!mitad)rxUsa(o,r.ti);
  while(VIDA_YA)await new Promise(z=>setTimeout(z,120));const dv=devL(ficha(A.f),o,A.me);if(n>0)await vidaAplicar([{f:o,d:-n,cc:A.me,ti:r.ti,cr:r.cr,g:pkG(ficha(A.f),o,{n:A.n,al:null},r)}]);const v=hpDe(o);r.ap='−'+n+(v&&v.hp!=null?' ('+hpTxt(v)+')':'');if(A.vam)r.ap+=await vampi(ficha(A.f),n);
  if(A.ea&&ETK[A.ea]){await atEstado(o,A.ea,A.eu,ficha(A.f));r.ap+=' · '+ETK[A.ea].ic+' '+ETK[A.ea].n}if(A.tira)await znTira(A.f,o.id,A.n,A.tira);if(A.efx)await efPega(A.f,o.id,A.n,A.nv);if(dv.length)r.ap+=await devPega(ficha(A.f),o,dv)}}
 finally{CJT.ocu=false}cjPintar(true)}
/* ---------- 🌟 efectos que duran sobre alguien (setup_efectos.sql) ----------
   EFV = lo que manda efectos_ver: {id, c|pj de quién, f ficha, n conjuro, na quién lo lanzó, fa su ficha, ef lo que hace (ver setup_efectos.sql), cn, d, mio}. Qué deja cada conjuro lo dice LECTOR (.ef).
   Al jugador los dados se los suma el servidor (tirar_prueba, ataque_tirar, salvaciones); lo del arma y el daño de más va desde acá. CJT.eo opción elegida · CJT.vol el objetivo acepta · CJT.exn no dejar el efecto */
var EX_OK=false,EFV=[],EXK=null,EXN=0,EXSIG='';
function efV(f){if(!f||!EFV||!EFV.length)return [];const c=f.tipo==='pj'?null:cmbIdDe(f);return EFV.filter(z=>z.pj?f.tipo==='pj'&&z.pj===f.jugador:z.f?z.f===f.id:c!=null&&String(z.c)===String(c))}
function efN(f,k){return efV(f).reduce((a,z)=>Math.max(a,+z.ef[k]||0),0)}
const efYo=z=>z.na||'quien lo lanzó';
function efVel(f,v){let x=1;efV(f).forEach(z=>{v+=+z.ef.vel||0;x*=+z.ef.vx||1});return Math.max(0,Math.floor(v*x))}
// fuera del combate la Forma estelar se va por reloj: si ya no está y la ficha sigue iluminada, el servidor le devuelve su luz
var ESTL=0;function estVence(){const f=modo==='jug'?miPJ():null;if(!f||f.lb!==10||f.lt!==10||!rgDe(f).es||estDe(f)||Date.now()-ESTL<600000)return;ESTL=Date.now();sb.rpc('forma_estelar',{p_id:f.id,p_k:null}).then(()=>{rtPing('tablero');ver()},()=>{})}
/* 🐾 Forma salvaje (setup_forma.sql): FSV = {personaje: {n, d perfil de la bestia, ov sus números}}, solo el propio o, quien dirige, todos. La foto, el tamaño y la velocidad ya vienen en la ficha.
   fsDe(f) = la forma de esa ficha: crd, atArmas, atCA, rdF, raD, riDe y rgDe la usan en lugar de lo del personaje */
var FSV={},FSN=0,FSX=false,FSL=0;const fsDe=f=>f&&f.tipo==='pj'&&f.jugador&&FSV[f.jugador]||null;
async function fsCargar(){if(FSX||TV||modo==='local')return;const hay=EFV.some(z=>z.ef.fs);if(!hay&&FSN&&!Object.keys(FSV).length)return;let r;try{r=await sb.from('formas').select('pj,cid,n,d,ov').eq('activa',true)}catch(e){return}
 if(r.error){if(faltaFn(r.error)||/formas/.test(r.error.message||''))FSX=true;return}
 const F={};(r.data||[]).forEach(x=>F[x.pj]=x);FSN=1;const f=modo==='jug'?miPJ():null;
 if(f&&F[f.jugador]&&!EFV.some(z=>z.ef.fs&&z.pj===f.jugador)&&Date.now()-FSL>60000){FSL=Date.now();sb.rpc('forma_salvaje',{p_id:f.id,p_cid:null}).then(()=>{delete FSV[f.jugador];rtPing('tablero');ver(true)},()=>{})}   // venció por reloj: el servidor la devuelve a su cuerpo
 if(JSON.stringify(F)===JSON.stringify(FSV))return;FSV=F;Object.keys(CMOD).forEach(k=>{if(k[0]==='p')delete CMOD[k]});pintarMenu();cjPintar(true);mtPintar();pintarRas();pintarConcT();if(modo==='dm')pintarAtOv()}
async function efCargar(){const k=++EXN;let r;try{r=await sb.rpc('efectos_ver')}catch(e){return}if(k!==EXN)return;if(r.error){EXK=null;return}
 const era=EFV;EFV=Array.isArray(r.data)?r.data:[];estVence();fsCargar();EFV.forEach(z=>{if(z.ef.pre&&z.d&&z.d.ya&&era.some(o=>o.id===z.id&&!(o.d&&o.d.ya)))avisoMapa('⏳ ¡Ahora! '+(z.na||'')+': '+z.ef.pre)});estIconos();pintarEfx();pintarMenu();pintarHl();dibujarAlcance();pintarCmb();cjPintar();if(modo==='dm')pintarAtOv()}
function efMira(){EX_OK=!TV&&modo!=='local'&&!!ZON&&+ZON.v>=3;if(!EX_OK){EFV=[];pintarEfx();return}const k=(ZON.x||'')+'|'+(S.cmb?S.cmb.ronda+'|'+S.cmb.id:'')+'|'+(modo==='jug'?S.fichas.map(f=>f.id).join():'');if(k!==EXK){EXK=k;efCargar()}else pintarEfx();if(MS_OK===null&&EX_OK&&S.cmb&&(modo==='dm'||mtOn()))masInfo(masF())}
const zn4=()=>!!ZON&&+ZON.v>=4;   // setup_habilidades.sql
const efX=e=>{const x=EX_OK&&e?LECTOR.lee(e).ef||null:null;return x&&x.v4&&!zn4()?null:x&&e.inv?{...x,me:1}:x};
const efP=e=>{const x=efX(e);return x&&(x.q==='p'||x.vol&&CJT.vol===e.n)?x:null};   // se pone directo, sin salvación
const efOps=x=>typeof x.ops==='function'?x.ops():null,efOp=(e,x)=>{const L=efOps(x);return L?CJT.eo&&CJT.eo.n===e.n?CJT.eo.v:L[0][0]:null};
const zn6=()=>!!ZON&&+ZON.v>=6;   // setup_furia.sql: resistencias por un rato y Furia
// sin ese SQL las resistencias quedan como antes: un recordatorio (xr)
const efXr=r=>{if(r&&r.xr){if(!zn6()){r.x=r.xr;delete r.rd;delete r.rx}delete r.xr}return r};
const efDa=(F,e,x,k)=>x[k]?efXr(x[k]({nv:Math.max(+e.nv||0,cjNvL(F,e)),niv:F.niv,mod:F.mod||0,atk:F.atk||0,op:efOp(e,x)})):null;
function efCaja(F,e){const x=efX(e);if(!x||x.q==='f'&&!csOn(F,e)&&!efP(e))return '';const L=efOps(x),v=efOp(e,x),dis=CJT.ocu?' disabled':'',p=efP(e);
 return '<div class="csb">'+(x.vol?'<label><input type="checkbox" data-efx="vol"'+(p?' checked':'')+dis+'> Lo acepta: no hace falta que salve</label>':'')+(L?'<div class="csr">'+esc(x.ot)+' <select data-efx="op"'+dis+'>'+L.map(([a,t])=>'<option value="'+esc(a)+'"'+(a===v?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></div>':'')+
  (p||x.q==='h'?'':'<label><input type="checkbox" data-efx="on"'+(CJT.exn===e.n?'':' checked')+dis+'> ')+'🌟 <b>'+(p?'Le queda':x.q==='h'?'Si pega, queda':'Si falla, le queda')+':</b> '+esc(efTxtL(efDa(F,e,x,'f'),F.f))+(p||x.q==='h'?'':'</label>')+(x.s?'<br><small>Si salva: '+esc(efTxtL(efDa(F,e,x,'s'),F.f))+'</small>':'')+'<br><small>Se suma solo y se va cuando termina.</small></div>'}
const efTxtL=(ef,f)=>ef&&ef.pre?ef.pre:LECTOR.efTxt(ef,f&&f.nombre)+(ef&&ef.cam?'+'+ef.cam+' CA contra ataques cuerpo a cuerpo':'')+(ef&&ef.so?', solo para '+((ficha(ef.so)||{}).nombre||'quien lo molestó'):'')+(ef&&ef.ay?', si es de un aliado':'')+(ef&&ef.sg?' · CD '+ef.sg+' para encontrarlo':'');
$('cjIn').addEventListener('change',ev=>{const k=ev.target.dataset&&ev.target.dataset.efx,F=cjFuente(),x=k&&cjAbierto(F);if(!x)return;const e=x.e;
 if(k==='op')CJT.eo={n:e.n,v:ev.target.value};else if(k==='vol'){CJT.vol=ev.target.checked?e.n:null;CJT.aq=[...CJT.ob].slice(0,1);CJT.ob.clear();marcarAfec()}else CJT.exn=ev.target.checked?null:e.n;cjPintar(true)});
$('cjIn').addEventListener('click',ev=>{const b=ev.target.closest('[data-efx="pasa"]');if(!b||b.disabled)return;const F=cjFuente(),x=cjAbierto(F);if(x)efLanzar(F,x.e,true)});
// el mismo conjuro sigue activo: se puede pasar a otro sin gastar (Maleficio, Marca del cazador)
const efPasa=(F,e)=>{const x=efP(e);return !!(x&&x.pasa&&F.f&&EFV.some(z=>z.fa===F.f.id&&cjIgual(z.n,e.n)))};
async function efPone(fa,n,x,ef,obj,cn,cd){let r;try{r=await sb.rpc('efecto_poner',{p:{fa,n:String(n).slice(0,40),ef,obj,cn:!!cn,d:x.d||null,...(x.q==='p'&&typeof x.rp==='string'?{sc:x.rp,cd:cd||10}:{})}})}catch(z){r={error:z}}return r.error?{err:r.error.message||String(r.error)}:r.data||{}}
// 💥 castigos del paladín: el daño extra del golpe también le llega al DM para confirmar
async function casDano(F,e,ids){if(!LECTOR.lee(e).cas||!CU_OK||!S.cmb||!ids.length)return;const d=cjDado(F,e,'A'),P=d&&cjExpr(d.x);if(!P)return;let r;try{r=await sb.rpc('conjuro_dar',{p:{fa:F.f.id,n:String(e.n).slice(0,40),k:'dano',dd:P.d,dm:P.m,dt:d.tipo||'',obj:ids.map(id=>({id})),ok:true}})}catch(z){r={error:z}}
 CJT.res+=r.error?'<div>⚠ El daño extra no se mandó: '+esc(r.error.message||'')+'</div>':'<div>💥 Daño extra: '+(r.data&&r.data.t!=null?'<b>'+r.data.t+'</b> '+esc(d.tipo||'')+'. ':'')+'Lo descuenta el DM.</div>'}
async function efLanzar(F,e,pasa){const x=efP(e),T=cuObj(F,e);if(CJT.cuh&&!x.me&&!pasa){cuNuevo();marcarAfec();cjPintar(true);mtPintar()}
 const O=cuObj(F,e);if(!O.length){avisoMapa('🌟 Primero tocá en el mapa a quién le lanzás «'+e.n+'».');return}
 const conc=!pasa&&e.conc&&S.cmb&&CONC_OK===true&&(F.pj||F.c);if(conc&&!concPermiso(e.n,cjYaConc(F)))return;if(!pasa&&!await contraPaso(F,e))return;CJT.ocu=true;cjPintar(true);let t='';
 try{const ef=efDa(F,e,x,'f'),r=await efPone(F.f.id,e.n,x,ef,[...new Set(O.map(o=>o.id))],e.conc,F.cd);if(r.err){avisoMapa('⚠ '+r.err);return}
  if(pasa){CJT.res='<div>🌟 <b>'+esc(e.n)+'</b> pasa a otro, sin gastar.</div>';if(mtOn())await accUsar(cjAc(e))}else t=await cjTrasLanzar(F,e);
  CJT.cuh=true;if((r.l||[]).length)CJT.res+='<div>🌟 '+esc(r.l.join(', '))+': '+esc(efTxtL(ef,F.f))+'</div>';if((r.s||[]).length)CJT.res+='<div>⚠ '+esc(r.s.join(', '))+': '+(S.cmb?'no está en el combate, anotalo a mano.':'sin combate no se puede guardar.')+'</div>';if(!pasa)await casDano(F,e,[...new Set(O.map(o=>o.id))]);
  if(conc&&await concFijarT(String(e.n).slice(0,40),cjRondas(e.du),F.pj?null:F.c.id))t+=' 🧠'}
 finally{CJT.ocu=false}
 try{navigator.vibrate&&navigator.vibrate(40);rtPing('tablero')}catch(z){}ver(true);iniCargar(true);cjPintar(true);cjVerRes();mtPintar();avisoMapa('🌟 '+e.n+' lanzado.'+t)}
// lo que queda si falla (o si salva): se anota en el lanzamiento y lo pone el servidor cuando quien dirige aplica
function efArma(F,e){const x=efX(e);if(!x||x.q!=='f'||efP(e)||CJT.exn===e.n)return null;const s=efDa(F,e,x,'s');return{f:efDa(F,e,x,'f'),...(s?{s,ds:x.ds}:{}),d:x.d||null,cn:!!e.conc,rp:!!x.rp}}
async function efAnota(fa,n,p){let r;try{r=await sb.rpc('conjuro_efecto',{p_fa:fa,p_n:n,p})}catch(z){r={error:z}}if(r.error||r.data===false)CJT.res+='<div>⚠ El efecto no se guardó: anotalo a mano.</div>'}
// 🌟 al pegar (Saeta guía): lo pone quien dirige al descontar
async function efPega(fa,fo,n,nv){const x=LECTOR.efDe(n);if(!EX_OK||!x||x.q!=='h')return;const r=await efPone(fa,n,x,x.f({nv:nv||0}),[fo],false);if(r.err)avisoAt(r.err);try{rtPing('tablero')}catch(z){}ver(true)}
/* al atacar: ventajas, lo que suma el arma y los dados de más */
/* 🧊🔥 lo que le vuelve a quien le pega cuerpo a cuerpo (Armadura de Agathys, Escudo de fuego). El daño sale del texto del efecto y queda para confirmar
   en #atOv, como los demás que pegan sin tirar. Agathys vale mientras quede vida temporal: devMira la saca cuando se acaba, la gaste lo que la gaste. */
const devDe=z=>{const m=/quien le pega cuerpo a cuerpo recibe (\d+(?:d\d+)?) de ([a-záéíóúñ]+)/i.exec(z.ef.x||'');return m?{d:m[1],t:m[2],tmp:/vida temporal/i.test(z.ef.x)}:null};
const devL=(f,o,me)=>modo==='dm'&&f&&o&&me?efV(o).filter(z=>{const v=devDe(z);return v&&(v.tmp?o.tipo!=='pj'||(hpDe(o)||{}).tmp>0:atPies(f,o)<=5)}):[];   // se mira ANTES de descontar: el golpe que se lleva la última también devuelve
async function devPega(f,o,L){let t='';for(const z of L){const v=devDe(z),p=cjExpr(v.d)||{d:{},m:+v.d};if(esMuerta(f))break;let r;try{r=await sb.rpc('conjuro_dar',{p:{fa:o.id,n:String(z.n).slice(0,40),k:'dano',dd:p.d,dm:p.m,dt:v.t,obj:[{id:f.id}],ok:true}})}catch(e){r={error:e}}
  t+=' · '+z.n+': '+(r.error?'⚠ '+(r.error.message||r.error):(r.data&&r.data.t!=null?r.data.t+' ':'')+v.t+' a '+f.nombre)}
 if(t){CU_OK=true;await geCargar();avisoMapa('↩'+t.slice(2)+'. Confirmalo en el cartel.')}return t}
const DEVX=new Set();
async function devMira(E,pj){for(const z of E){const v=z.pj&&devDe(z),p=v&&v.tmp&&pj[z.pj];if(!p||p.hp_temp>0||DEVX.has(z.id))continue;DEVX.add(z.id);const r=await sb.rpc('efecto_quitar',{p_id:+z.id});if(r.error)continue;EFV=EFV.filter(x=>x.id!==z.id);EXK=null;pintarEfx();try{rtPing('tablero')}catch(e){}}}
const efAy=(z,f)=>z.ef.so?z.ef.so===f.id:!z.ef.ay||z.fa!==f.id&&(f.tipo==='criatura')===(z.ef.ay==='c');   // 🤝 la ayuda solo le sirve a un aliado de quien ayudó
function efMotivos(f,o,v,x){efV(f).forEach(z=>{if(z.ef.am&&!(z.n===PUN&&!enSuTurno(f))&&!(z.ef.vq&&z.fa!==o.id))(z.ef.am==='v'?v:x).push(z.n)});
 efV(o).forEach(z=>{if(!z.ef.vm||!efAy(z,f))return;if(z.ef.vt){const t=sinTil(((crd(f)||{}).tp)||'');if(!z.ef.vt.some(k=>t.includes(k)))return}(z.ef.vm==='v'?v:x).push(z.n+' en '+o.nombre)})}
function efAtaque(f,o,w,conj){const R={a:0,d:null,ex:[]};efV(f).forEach(z=>{const g=z.ef;if(!conj){if(g.sh&&/bast[oó]n|garrote|\bclub\b|staff/i.test(w.n||'')){R.a+=g.sh.a-w.a;R.d=g.sh.d}if(g.wa)R.a+=+g.wa;if(g.wd)R.ex.push({x:g.wd,t:g.wt||'',n:z.n});if(g.wf&&w.fue)R.ex.push({x:String(g.wf),t:'',n:z.n})}if(g.dd)R.ex.push({x:g.dd,t:'',n:z.n})});
 efV(o).forEach(z=>{if(z.ef.dx&&z.fa===f.id)R.ex.push({x:z.ef.dx.d,t:z.ef.dx.t,n:z.n})});return R}
const efExT=L=>(L||[]).map(z=>'🌟 '+String(z.x).replace(/^(?=\d)/,'+').replace('-','−')+(z.t?' '+z.t:'')+' ('+z.n+')').join(' · ');
// dados con signo tirados acá: '1d4' · '-1d4' · '2'
const efDado=x=>{const m=/^([+-]?)(\d+)(?:d(\d+))?$/.exec(x);if(!m)return 0;let n=+m[2];if(m[3]){let t=0;for(let i=0;i<n;i++)t+=cjAzar(+m[3]);n=t}return m[1]==='-'?-n:n};
function efTira(f,o){let n=0,b=[];const su=(x,z)=>{const v=efDado(x);n+=v;b.push((v<0?'− ':'+ ')+Math.abs(v)+' '+z.n)};efV(f).forEach(z=>z.ef.at&&su(z.ef.at,z));if((estF(f)||[]).some(e=>e&&e.k==='nublado')&&!efV(f).some(z=>z.ef.es==='nublado'))su('-1d6',{n:ETK.nublado.n});if(o)efV(o).forEach(z=>z.ef.vs&&su(z.ef.vs,z));return{n,b:b.join(' ')}}
function efGasta(f,o){if(![...efV(f).filter(z=>z.ef.rm||z.ef.una&&(z.ef.am||z.ef.at)),...efV(o).filter(z=>z.ef.una&&(z.ef.vm||z.ef.vs)&&efAy(z,f))].length)return;sb.rpc('efecto_usado',{p_fa:f.id,p_fo:o.id}).then(()=>{try{rtPing('tablero')}catch(z){}ver(true)},()=>{})}
function efCA(f,v,me){const L=efV(f);if(!L.length||v==null)return v;const cab=L.reduce((a,z)=>Math.max(a,+z.ef.cab||0),0);
 if(cab){let b=cab;if(cab<17){const p=f.tipo==='pj'&&!fsDe(f)?ATPJ[f.jugador]||{}:null,des=p?p.des:(((crd(f)||{}).d||{}).car||{}).des;b+=mdV(des||10)+(p&&p.eq&&/escudo/i.test(p.eq.cad||'')?2:0)}v=Math.max(v,b)}
 return v+L.reduce((a,z)=>a+(+z.ef.ca||0)+(me?+z.ef.cam||0:0),0)}
/* cuadro 🌟 (en ⭕ y 🩹 de la barra) y lo que se dice al tocar una ficha */
const efDur=z=>z.d&&z.d.ya?' ✔ ya lo hizo':z.d&&z.d.r?' ⏳ '+(z.d.r>60?'hasta 10 minutos':z.d.r>1?z.d.r+' turnos':'hasta el '+(z.d.t==='ini'?'principio':'final')+' de su turno'):z.cn?' 🧠':'';
const efLin=f=>{const L=efV(f);return L.length?'🌟 '+f.nombre+': '+L.map(z=>z.n+' ('+efTxtL(z.ef,{nombre:efYo(z)})+')'+efDur(z)).join(' · '):''};
function pintarEfx(){const b=$('efxBox');if(!b)return;const G=S.fichas.map(f=>({f,L:efV(f)})).filter(g=>g.L.length&&!fichaTapada(g.f)),n=G.reduce((a,g)=>a+g.L.length,0);b.hidden=!EX_OK||!n;$('efxRes').textContent=n?'('+n+')':'';
 G.sort((a,c)=>(c.f.id===sel)-(a.f.id===sel));const h=G.map(g=>'<div class="csf"><span class="csn"><b>'+esc(g.f.nombre)+'</b>'+g.L.map(z=>'<div>🌟 <b>'+esc(z.n)+'</b> <small>'+(z.na?'de '+esc(z.na)+': ':'')+esc(efTxtL(z.ef,{nombre:efYo(z)}))+esc(efDur(z))+(z.rs?' 🔁 salva al final de su turno':'')+'</small>'+(modo==='dm'||z.mio&&!z.ef.mxv?' <button type="button" data-efq="'+z.id+'" title="Quitar este efecto">✖</button>':'')+'</div>').join('')+'</span></div>').join('');
 if(h!==EXSIG){EXSIG=h;$('efxIn').innerHTML=h}}
$('efxBox').addEventListener('click',async e=>{const b=e.target.closest('[data-efq]');if(!b||b.disabled)return;b.disabled=true;let r;try{r=await sb.rpc('efecto_quitar',{p_id:+b.dataset.efq})}catch(z){r={error:z}}if(r.error)aviso(r.error.message||String(r.error));EXSIG='';EXK=null;try{rtPing('tablero')}catch(z){}ver(true);efMira()});
/* ---------- 💚 conjuros que se aplican directo: curas, vida temporal y dardos (setup_curar.sql) ----------
   Lo que lee LECTOR en .ap. CJT.aq = a quiénes (en los dardos se repiten) · CJT.cup = puntos a mano cuando se reparten · CJT.cuh = ya se lanzó.
   La cura a un PJ sube sola; el daño y lo que toca a criaturas desde un jugador lo confirma quien dirige en #atOv (GEV). */
const cuOn=(F,e)=>!!e&&!!F&&!!F.f&&(!!efP(e)||CU_OK===true&&!!LECTOR.lee(e).ap),cuAp=e=>{const x=efP(e);return x?{k:'ef',me:x.me,al:x.al||0,n:x.n||1,nx:x.nx,tot:0,q:[]}:LECTOR.lee(e).ap};
const tqOn=()=>{const F=cjFuente(),e=(cjAbierto(F)||{}).e;return !!e&&(cqOn(F,e)||cuOn(F,e)&&!cuAp(e).me)};   // el conjuro abierto pide tocar a alguien
const cuN=(F,e)=>{const p=cuAp(e);return p.k==='dano'?Math.max(1,LECTOR.rayos(e,cjNvL(F,e),F.niv)):p.n+(p.nx?Math.max(0,cjNvL(F,e)-(+e.nv||0)):0)};
const cuVe=(F,e,id)=>{const f=ficha(id),d=cuAp(e).k==='dano';return f&&!znF(f)&&(f.id===F.f.id?!d:!fichaTapada(f)&&!(d&&esMuerta(f)))?f:null};
const cuObj=(F,e)=>cuAp(e).me?[F.f]:CJT.aq.map(i=>cuVe(F,e,i)).filter(Boolean).slice(0,cuN(F,e));
function cuEmpezar(F,e){const p=cuAp(e);if(p.me){CJT.aq=[F.f.id];marcarAfec();return}
 const o=MEF!=null&&cuVe(F,e,MEF);if(o&&(p.k!=='dano'||F.f.tipo==='criatura'!==(o.tipo==='criatura')))CJT.aq=[o.id];marcarAfec();
 estado((p.k==='dano'?'🎯':p.k==='ef'?'🌟':'💚')+' «'+e.n+'»: tocá en el mapa a quién.')}
function cuCaja(F,e){const p=cuAp(e),n=cuN(F,e),T=cuObj(F,e),d=p.k==='dano',dis=CJT.ocu?' disabled':'',fal=n-T.length;
 if(p.me)return p.k==='ef'?'<b>🙋 Para '+(F.pj?'vos':esc(F.nom))+'</b>':'<b>'+(p.k==='temp'?'🛡 Vida temporal':'💚 Cura')+' para '+(F.pj?'vos':esc(F.nom))+'</b>'+(p.k==='temp'?'<br><small>No se suma a la que '+(F.pj?'tengas':'tenga')+': queda la más alta.</small>':'');
 let h='<b>'+(d?'🎯 ¿A quién va cada dardo? ('+T.length+' de '+n+')':(p.k==='ef'?'🌟':'💚')+' ¿A quién?'+(p.tot?' (hay '+p.tot+' puntos)':n>1?' (hasta '+n+')':''))+'</b>'+(F.pj&&!d&&!T.includes(F.f)?' <button type="button" data-cu="yo"'+dis+'>🙋 A mí</button>':'');
 if(!T.length)h+='<div class="atO">👆 Tocá en el mapa a quién</div>'+(n>1?'<small>Un toque por cada uno'+(d?': podés repetir.':'.')+'</small>':'');
 [...new Set(T)].forEach(o=>{const c=T.filter(z=>z===o).length,m=o.id===F.f.id?0:CJT.op?5:atPies(fmDe(F,e),o),q=' data-id="'+esc(o.id)+'"'+dis,v=modo==='dm'?hpDe(o):null;
  h+='<div class="csf"><span class="csn"><b>'+esc(o.nombre)+'</b>'+(d&&n>1?' × '+c:'')+' <small>'+(o.id===F.f.id?'':'📏 '+valTxt(m))+(v&&v.hp!=null?' '+hpTxt(v):'')+(p.al&&m>p.al?'<br><b class="no">⚠ Fuera de alcance ('+valTxt(p.al)+')</b>':'')+'</small></span>'+
   (p.tot?'<label><input type="number" data-cup="'+esc(o.id)+'" min="0" max="'+p.tot+'" placeholder="lo que falte" value="'+esc(CJT.cup[o.id]||'')+'" style="width:104px;margin:0"'+dis+'></label>':'')+
   (CJT.op?'':'<button type="button" data-cu="menos"'+q+' title="Sacar">'+(d&&n>1?'−':'🗑')+'</button>')+(d&&n>1&&!CJT.op?'<button type="button" data-cu="mas" data-id="'+esc(o.id)+'"'+(fal>0?dis:' disabled')+' title="Uno más">+</button>':'')+'</div>'});
 if(d&&T.length&&fal>0)h+='<div class="csr"><small>'+(fal>1?'Faltan '+fal:'Falta 1')+': tocá en el mapa.</small><button type="button" data-cu="todos"'+dis+'>'+(fal>1?'Los '+fal+' que faltan':'El que falta')+' a '+esc(T[T.length-1].nombre)+'</button></div>';
 if(p.tot&&T.length)h+='<small>Vacío = lo que le falte para llenarse.</small>';
 if(LECTOR.lee(e).ar&&n>1&&p.k!=='ef')h+='<br><small>Tienen que estar todos a '+valTxt(LECTOR.lee(e).ar.L)+' de un mismo punto.</small>';
 if(p.k==='disipa')h=diCaja(F,T[0],h,dis);
 if(p.q.length)h+='<br><small>'+(p.k==='saca'?'Saca uno: ':'También saca: ')+p.q.map(k=>ETK[k].ic+' '+ETK[k].n).join(', ')+'.</small>';
 return h}
function cuTap(c,F,x){if(!x||!cuOn(F,x.e))return false;const e=x.e,p=cuAp(e);if(p.me)return false;
 const f=S.fichas.slice().reverse().find(f=>cuVe(F,e,f.id)&&huella(f).some(h=>h.a===c.a&&h.b===c.b));if(!f){if(p.k!=='disipa'||CJT.ocu)return false;const w=centroCelda(c.a,c.b),g=diAreas().slice().reverse().find(g=>enEf(efGeom(g),g.L,g.W,w.x,w.y));if(!g)return false;diArea(g.id);return true}if(CJT.ocu)return true;
 if(p.k==='disipa')CJT.diA=null;cuPoner(F,e,f.id);return true}
function cuNuevo(){CJT.arm=null;CJT.diA=null;if(CJT.cuh){CJT.cuh=false;CJT.cal=null;CJT.res='';CJT.aq=[];CJT.cup={}}}   // después de lanzar, el toque siguiente empieza de cero
function cuPoner(F,e,id){const p=cuAp(e),n=cuN(F,e);cuNuevo();const A=CJT.aq=cuObj(F,e).map(o=>o.id),i=A.indexOf(id);
 if(p.k!=='dano'&&i>=0)A.splice(i,1);
 else if(n===1)CJT.aq=i>=0?[]:[id];
 else if(A.length<n)A.push(id);else avisoMapa(p.k==='dano'?'Ya repartiste los '+n+': sacá uno con − para cambiarlo.':'Son hasta '+n+': sacá a alguien para cambiarlo.');
 marcarAfec();cjPintar(true);mtPintar()}
$('cjIn').addEventListener('click',ev=>{const b=ev.target.closest('[data-cu]');if(!b||b.disabled)return;const k=b.dataset.cu,F=cjFuente(),x=cjAbierto(F),i=b.dataset.id;if(!x||CJT.ocu||!cuOn(F,x.e))return;
 if(k==='yo'){CJT.diA=null;cuPoner(F,x.e,F.f.id);return}if(k==='area'){diArea(+i);return}
 if(CJT.cuh)cuNuevo();else{CJT.arm=null;const A=CJT.aq=cuObj(F,x.e).map(o=>o.id),n=cuN(F,x.e);if(k==='menos'){const p=A.lastIndexOf(i);if(p>=0)A.splice(p,1)}else if(k==='mas'){if(A.length<n)A.push(i)}else while(A.length&&A.length<n)A.push(A[A.length-1])}
 marcarAfec();cjPintar(true);mtPintar()});
$('cjIn').addEventListener('input',e=>{const i=e.target.dataset&&e.target.dataset.cup;if(i)CJT.cup[i]=e.target.value});
async function cuLanzar(F,e){if(efP(e))return efLanzar(F,e);if(cuAp(e).k==='saca')return saLanzar(F,e);if(cuAp(e).k==='disipa')return diLanzar(F,e);const p=cuAp(e),n=cuN(F,e),d=p.k==='dano';if(CJT.cuh&&!p.me){cuNuevo();marcarAfec();cjPintar(true);mtPintar()}
 const T=cuObj(F,e),K='cu|'+e.n;
 if(!T.length){avisoMapa((d?'🎯':'💚')+' Primero tocá en el mapa a quién le lanzás «'+e.n+'».');return}
 if(d&&T.length<n){avisoMapa('🎯 Te '+(n-T.length>1?'faltan repartir '+(n-T.length):'falta repartir 1')+': tocá otra vez en el mapa.');return}
 const da=cjDado(F,e,'C'),tx=String(CJT.dmg!=null?CJT.dmg:da?da.x:'').trim(),P=cjExpr(tx)||(/^\d{1,3}$/.test(tx)?{d:{},m:+tx}:null);
 if(!p.tot&&!P){avisoMapa('⚠ No entiendo los dados: escribilos como 2d8+3.');return}
 const conc=e.conc&&S.cmb&&CONC_OK===true&&(F.pj||F.c),si=!!(CJT.arm&&CJT.arm.k===K&&Date.now()-CJT.arm.t<6000);if(conc&&!si&&!concPermiso(e.n,cjYaConc(F)))return;if(!await contraPaso(F,e))return;
 const obj=[...new Set(T)].map(o=>{const c=d?T.filter(z=>z===o).length:p.tot&&String(CJT.cup[o.id]||'').trim()?clamp(parseInt(CJT.cup[o.id])||0,0,9999):null;return c==null?{id:o.id}:{id:o.id,c}});
 CJT.ocu=true;CJT.arm=null;cjPintar(true);let r,h='',t='';
 // primero se aplica: si el servidor lo rechaza no se gasta el espacio
 try{try{r=await sb.rpc('conjuro_dar',{p:{fa:F.f.id,n:String(e.n).slice(0,40),k:p.k,dd:P&&!p.tot?P.d:{},dm:P&&!p.tot?P.m:0,dt:da&&da.tipo||'',tot:p.tot||null,q:p.q,obj,ok:si}})}catch(z){r={error:z}}
  if(r.error){if(faltaFn(r.error))CU_OK=false;avisoMapa('⚠ '+(r.error.message||r.error));return}
  const D=r.data||{};if(D.conf){CJT.arm={k:K,t:Date.now()};CJT.res='<div>⚠ '+D.conf.map(esc).join('<br>⚠ ')+'<br><small>No se gastó nada. Tocá otra vez para lanzarlo igual.</small></div>';setTimeout(()=>cjPintar(),6100);return}
  t=await cjTrasLanzar(F,e);CJT.cuh=true;
  const det=csDet(D.tir,d?0:D.dm);
  h=(D.l||[]).map(o=>'<div>→ <b>'+esc(o.n)+'</b>: '+(d?'💥 <b>'+o.t+'</b> '+esc(da&&da.tipo||'')+(o.c>1?' <small>('+esc(o.det)+')</small>':''):o.pend?'💚 '+(o.t!=null?'<b>'+o.t+'</b> ':'')+'<small>lo aplica el DM</small>':o.sin?'<small>'+(p.k==='temp'?'no tiene dónde guardarla: anotala a mano':'no está en el combate: anotalo a mano')+'</small>':p.k==='temp'?'🛡 '+(o.ya?'ya tenía '+o.cur+': no cambia':'<b>'+o.cur+'</b> temporales'):'💚 <b>+'+(o.cur|0)+'</b> PG'+(o.lev?' · ¡se levanta!':''))+(d&&o.sin?' <small>(sin combate: descontalo a mano)</small>':'')+'</div>').join('');
  CJT.res+=(p.tot?'':cjResH(d?'Daño':p.k==='temp'?'Vida temporal':'Curación',det||'fijo',D.t,''))+h+(d&&(D.l||[]).some(o=>o.pend)?'<small>'+(modo==='dm'?'Confirmalo en el cartel.':'El DM lo descuenta.')+'</small>':'');
  if(conc&&await concFijarT(String(e.n).slice(0,40),cjRondas(e.du),F.pj?null:F.c.id))t+=' 🧠';
  const dv=LECTOR.lee(e).dev;if(dv&&EX_OK){const ef=dv(Math.max(+e.nv||1,cjNvL(F,e))),x=await efPone(F.f.id,e.n,{d:null},ef,[F.f.id]);CJT.res+=x.err||(x.s||[]).length?'<div>⚠ La devolución del daño no se guardó: anotala a mano.</div>':'<div>🌟 '+esc(ef.x)+'.</div>'}
  try{navigator.vibrate&&navigator.vibrate(40)}catch(z){}csPing();atPing();iniCargar(true);ver(true);if(modo==='dm'){vidaCargar(true);geCargar()}}
 finally{CJT.ocu=false;cjPintar(true);mtPintar()}
 cjVerRes();avisoMapa('✨ '+e.n+' lanzado.'+t);if(CJT.dev&&F.pj&&p.k==='cura'&&!CJT.dev.pro&&estDe(F.f)==='cal'){CJT.cal={n:e.n};cjPintar(true);cjVerRes()}}
// 🏆 Cáliz (Forma estelar): después de curar con un espacio, otro a 30 pies recupera 1d8 + Sabiduría
function calHtml(){const c=CJT.cal;if(!c)return'';if(c.ok)return'<div>🏆 '+esc(c.ok)+'</div>';const f=miPJ(),g=rgDe(f).es;if(!f||!g)return'';
 return'<div>🏆 <b>Cáliz:</b> ¿a quién le das '+RASGOS.flecha({es:g})+' más?</div><div class="atM">'+S.fichas.filter(o=>o.tipo!=='criatura'&&!znF(o)&&(o.id===f.id||!fichaTapada(o)&&atPies(f,o)<=30)).map(o=>'<button type="button" data-cj="cal" data-i="'+esc(o.id)+'"'+(CJT.ocu?' disabled':'')+'>'+(o.id===f.id?'🙋 A mí':esc(o.nombre))+'</button>').join('')+'</div>'}
async function calDar(id){const f=miPJ(),g=rgDe(f).es;if(!f||!g||!CJT.cal||CJT.cal.ok||CJT.ocu)return;CJT.ocu=true;cjPintar(true);let r;try{r=await sb.rpc('conjuro_dar',{p:{fa:f.id,n:'Cáliz estelar',k:'cura',dd:{8:g.x},dm:Math.max(0,g.m),obj:[{id}],ok:!!CJT.cal.si}})}catch(e){r={error:e}}CJT.ocu=false;
 if(r.error)avisoMapa('⚠ '+(r.error.message||r.error));else if(r.data.conf){CJT.cal.si=1;avisoMapa('⚠ '+r.data.conf.join(' ')+' Tocá otra vez para dárselo igual.')}
 else{const z=(r.data.l||[])[0]||{};CJT.cal.ok='Cáliz: '+(z.pend?'el DM confirma '+r.data.t+' para '+z.n:'+'+(z.cur??r.data.t)+' de vida a '+z.n)+'.';csPing();atPing();ver(true)}
 cjPintar(true)}
// 💚 Restablecimiento: saca los estados que tenga de la lista
async function saLanzar(F,e){if(CJT.cuh){cuNuevo();marcarAfec();cjPintar(true)}const o=cuObj(F,e)[0];if(!o){avisoMapa('💚 Primero tocá en el mapa a quién le lanzás «'+e.n+'».');return}
 const q=cuAp(e).q,ti=(estF(o)||[]).map(z=>typeof z==='string'?z:z&&z.k).filter(k=>q.includes(k));if(!S.cmb||!ti.length){avisoMapa('💚 '+o.nombre+' no tiene ninguno de esos estados. No se gastó nada.');return}if(!await contraPaso(F,e))return;
 CJT.ocu=true;cjPintar(true);let t='';try{let r;try{r=await sb.rpc('estado_sacar',{p_fa:F.f.id,p_fo:o.id,p_k:[ti[0]],p_n:String(e.n)})}catch(z){r={error:z}}if(r.error){avisoMapa('⚠ '+(faltaFn(r.error)?'Falta correr setup_habilidades.sql.':r.error.message||r.error));return}
  t=await cjTrasLanzar(F,e);CJT.cuh=true;CJT.res+='<div>💚 '+esc(o.nombre)+' ya no está '+esc(ETK[ti[0]].n.toLowerCase())+'.</div>'}finally{CJT.ocu=false}
 csPing();ver(true);cjPintar(true);cjVerRes();mtPintar();avisoMapa('💚 '+e.n+' lanzado.'+t)}
/* 🚫 Contrahechizo (setup_contrahechizo.sql). Todo camino que lanza un conjuro llama antes a contraPaso: si el servidor dice que alguien lo puede cortar, espera (hasta 20 s) y devuelve false si lo cortaron.
   CTE = lo que estoy lanzando y espera · CTP = ya pasó por acá (así un segundo toque del mismo conjuro no vuelve a preguntar) · CTL = lo que me toca decidir a mí */
var CT_OK=null,CTE=null,CTP={},CTL=[],CT_YA=false,CTSIG='',CTVI=0;
async function contraPaso(F,e){if(CTE)return false;if(!S.cmb||modo==='local'||CT_OK===false||e.acn||!F||!F.f||F.f.id.startsWith('iv-'))return true;
 const k=[F.f.id,e.n,S.cmb.ronda,S.cmb.id].join('|');if(CTP.k===k&&Date.now()-CTP.t<60000)return true;
 CTE={n:e.n};const ab=(cjAbierto(F)||{}).k,oc=CJT.ocu;CJT.ocu=true;let r,st='no',d={};
 try{try{r=await sb.rpc('contra_abrir',{p_fa:F.f.id,p_n:String(e.n).slice(0,60),p_nv:clamp(cjNvL(F,e)|0,0,9)})}catch(z){r={error:z}}
  if(r.error){if(faltaFn(r.error))CT_OK=false;return true}   // que una falla acá nunca frene un conjuro
  CT_OK=true;if(!r.data)return true;
  CTE={n:e.n,id:r.data.id,l:r.data.l||null};CTSIG='';cjPintar(true);pintarCt();csPing();if(modo==='dm')ctCargar();
  for(const fin=Date.now()+23000;Date.now()<fin;){await new Promise(z=>setTimeout(z,700));let q;try{q=await sb.rpc('contra_estado',{p_id:CTE.id})}catch(z){continue}if(q.error||!q.data)continue;d=q.data;if(d.st!=='esp'){st=d.st;break}}}
 finally{CTE=null;CJT.ocu=oc;pintarCt();cjPintar(true)}
 const tx=d.sv?' ('+d.sv.v.join(' / ')+' '+cjSg(d.sv.m|0)+(d.sv.b?' '+d.sv.b:'')+' = '+d.sv.t+(d.sv.cd?' contra CD '+d.sv.cd:'')+')':'',q=d.por||'Alguien';
 if(st==='corta'){let t='';if(CJT.op){const o=CJT.op;CJT.op=null;await opCerrar(o.id,true)}
  const c=cmbIdDe(F.f),su=String(S.cmb&&S.cmb.id)===String(c),ac=su?cjAc(e):'r';if(c)try{await sb.rpc('acc_marcar',{p_c:+c,p_k:ac,p_on:true});iniCargar(true);rtPing('combate')}catch(z){}
  CJT.res='<div>🚫 <b>'+esc(q)+'</b> cortó «'+esc(e.n)+'»: no sale.'+esc(tx)+'<br><small>Se pierde '+(ac==='a'?'la acción':ac==='b'?'la acción adicional':'la reacción')+', pero no el espacio.</small></div>';
  cjPintar(true);cjVerRes();mtPintar();avisoMapa('🚫 '+q+' cortó «'+e.n+'». El espacio no se gastó.');csPing();return false}
 CTP={k,t:Date.now()};if(st==='salva')avisoMapa('✨ '+q+' quiso cortarlo, pero «'+e.n+'» sale igual.'+tx);
 const y=cjAbierto(cjFuente());if(ab&&(!y||y.k!==ab)){avisoMapa('✨ Ya podés lanzar «'+e.n+'»: abrilo otra vez.');return false}
 return true}
async function ctCargar(){if(CT_OK===false||!S.cmb){if(CTL.length){CTL=[];pintarCt()}return}let r;try{r=await sb.rpc('contra_ver')}catch(z){return false}
 if(r.error){if(faltaFn(r.error)){CT_OK=false;return}return false}CT_OK=true;CTL=Array.isArray(r.data)?r.data:[];pintarCt();clearTimeout(ctCargar.t);if(CTL.length)ctCargar.t=setTimeout(ctCargar,4000)}   // vence solo a los 20 segundos
function pintarCt(){const o=$('ctOv');if(!o)return;const dm=modo==='dm',dis=CT_YA?' disabled':'',mx=Math.max(0,...CTL.map(x=>+x.id));if(mx>CTVI){CTVI=mx;try{navigator.vibrate&&navigator.vibrate([90,50,90])}catch(e){}}
 const mio=CTE&&CTE.id,L=S.cmb&&!TV?CTL:[];let h=mio&&!dm?'<div class="fmT"><b>✨ Lanzando «'+esc(CTE.n)+'»…</b></div>':'';
 h+=L.map(x=>{const q=' data-id="'+x.id+'"'+dis;if(!dm)return '<div class="opF"><div>✨ <b>'+esc(x.q)+'</b> está lanzando un conjuro.</div><div class="atM"><button type="button" class="atT" data-ct="si" data-f="'+esc(x.f)+'"'+q+'>🚫 Contrahechizo <small>(Reacción y un espacio)</small></button><button type="button" data-ct="no" data-f="'+esc(x.f)+'"'+q+'>Dejarlo</button></div></div>';
  const V=(x.l||[]).filter(z=>!z.no);return '<div class="opF"><div>✨ <b>'+esc(x.q)+'</b> lanza <b>«'+esc(x.c)+'»</b>'+(x.nv?' <small>nivel '+x.nv+'</small>':'')+'</div>'+V.map(z=>z.pj?'<div><small>⏳ <b>'+esc(z.n)+'</b> puede cortarlo: lo decide su jugador.</small></div>':'<div class="atM"><button type="button" data-ct="si" data-f="'+esc(z.f)+'"'+q+'>🚫 '+esc(z.n)+' lo corta <small>(Reacción)</small></button></div>').join('')+'<div class="atM"><button type="button" class="atT" data-ct="nadie"'+q+'>▶ Que siga</button></div></div>'}).join('');
 if(h===CTSIG&&o.hidden===!h)return;CTSIG=h;o.innerHTML=h;o.hidden=!h}
// con qué lo paga: el espacio más bajo de nivel 3 o más, o el uso del día. {F, c} o null
async function ctCosto(f){if(f.tipo==='pj'){const r=await sb.from('fichas').select('datos').eq('user_id',f.jugador).single();if(r.error||!r.data)return null;const d=r.data.datos||{},e=(d.conjuros||[]).find(z=>CTN.test(sinTil(z.n).trim()))||{n:'Contrahechizo',nv:3},F={pj:true,d,f,c:null,esp:{}},L=cjCostos(F,{...e,nv:Math.max(3,+e.nv||3)});
  return{F,c:L.find(c=>!c.otro&&c.q>0)||L.find(c=>c.q>0&&/brujo|pacto/.test(sinTil(c.n)))||null}}
 await Promise.all([vidaCargar(true),atCargar([f])]);const c=combDe(f),d=(crd(f)||{}).d||{},F={pj:false,f,c,esp:(d.cj||{}).esp||{}};let x=null;for(const e of(d.conjuros||[]).filter(z=>CTN.test(sinTil(z.n).trim()))){if(e.fr!=='d'&&e.fr!=='e')return{F,c:null,cd:cjStats(d).cd};x=x||cjCostos(F,{...e,nv:3}).find(c=>c.q>0&&!c.sin)||null}
 return{F,c:x,cd:cjStats(d).cd}}
const CTN=/^(contrahechizo|contraconjuro|counterspell)$/i;
async function ctUsar(id,fi,si){if(CT_YA)return;CT_YA=true;pintarCt();
 try{const f=fi&&ficha(fi);if(si&&!f){avisoMapa('Ya no encuentro esa ficha en el mapa.');return}const P=si?await ctCosto(f):null;let r;
  try{r=await sb.rpc('contra_usar',{p_id:id,p_f:fi||null,p_on:si,...(P&&P.cd?{p_cd:P.cd}:{})})}catch(z){r={error:z}}
  if(r.error){avisoMapa('⚠ '+(r.error.message||r.error));return}const d=r.data||{};CTL=CTL.filter(x=>+x.id!==+id||d.st==='esp');csPing();
  if(d.st==='tarde'){avisoMapa('🚫 Llegó tarde: el conjuro ya salió. No se gastó nada.');return}
  if(!si)return;let t='';if(P&&P.c){const q=await cjGastar(P.F,P.c,1);t=q==null?' ⚠ Descontá el espacio a mano.':' 🔋 '+P.c.t+': '+(q===1?'queda':'quedan')+' '+q+'/'+P.c.mx+'.'}else if(f.tipo==='pj')t=' ⚠ Descontá el espacio a mano.';
  avisoMapa((d.st==='corta'?'🚫 ¡'+f.nombre+' cortó el conjuro!':'✨ '+f.nombre+' no pudo cortarlo: el conjuro sale igual.')+(d.t!=null?' (Constitución '+d.t+' contra CD '+d.cd+')':'')+t);iniCargar(true);try{rtPing('combate')}catch(z){}}
 finally{CT_YA=false;CTSIG='';pintarCt();ctCargar()}}
function ctIniciar(){const o=$('ctOv');if(!o)return;const oye=puOye('cj',ctCargar,{max:()=>CTL.length?6000:150000});ctCargar();rtIniciar('conjuro',oye);setInterval(()=>{if(!puVivo()&&S.cmb&&!document.hidden)ctCargar()},4000);
 o.addEventListener('click',e=>{const b=e.target.closest('[data-ct]');if(b&&!b.disabled)ctUsar(+b.dataset.id,b.dataset.f||null,b.dataset.ct==='si')});
 ['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>o.addEventListener(ev,e=>e.stopPropagation(),{passive:true}))}
/* ✨ Disipar magia (setup_disipar.sql): a una ficha (CJT.aq), a una invocada o a un área (CJT.diA = su id). DIV = lo que tiene encima lo elegido, para mostrarlo antes de lanzar.
   Qué termina, con qué nivel y las tiradas los decide el servidor (disipar); el nivel con que se lanzó cada conjuro lo anota nivAnota al lanzar */
var DIV={};
const diAreas=()=>EF.filter(x=>x.dur!=='seg'),diK=T=>CJT.diA?'a'+CJT.diA:T?T.id:'';
function diArea(id){cuNuevo();CJT.aq=[];CJT.diA=id;marcarAfec();cjPintar(true);mtPintar()}
function diVer(F,o,k){if(!k||DIV.k===k&&Date.now()-DIV.t<8000)return;const viejo=DIV.k===k?DIV.d:null;DIV={k,t:Date.now(),d:viejo};
 sb.rpc('disipar',{p:{fa:F.f.id,ver:true,...(CJT.diA?{ef:String(CJT.diA)}:{to:o.id})}}).then(r=>{if(DIV.k!==k)return;const a=JSON.stringify(DIV.d);DIV.d=r.error?{err:faltaFn(r.error)?'Falta correr el SQL de Disipar magia.':r.error.message||String(r.error)}:r.data;if(JSON.stringify(DIV.d)!==a)cjPintar(true)},()=>{DIV={}})}
function diCaja(F,o,h,dis){const e=(cjAbierto(F)||{}).e,A=diAreas(),g=CJT.diA&&A.find(x=>x.id===CJT.diA),nv=Math.max(3,e?cjNvL(F,e):3),k=g||o?diK(o):'';if(CJT.diA&&!g)CJT.diA=null;
 if(g)h='<b>✨ ¿A quién?</b> <button type="button" data-cu="yo"'+dis+'>🙋 A mí</button><div class="csf"><span class="csn"><b>⭕ '+esc(g.n)+'</b> <small>de '+esc(g.por||'?')+'</small></span></div>';else h=h.replace('💚 ¿A quién?','✨ ¿A quién?');
 if(A.length)h+='<div class="atM">'+A.map(x=>'<button type="button" data-cu="area" data-id="'+x.id+'" class="'+(g===x?'on':'')+'"'+dis+'>⭕ '+esc(x.n)+'</button>').join('')+'</div>';
 if(!k)return h+'<small>También podés tocar un área.</small>';if(CJT.cuh)return h;diVer(F,o,k);const d=DIV.k===k?DIV.d:null;
 return h+(!d?'<small>Mirando qué tiene…</small>':d.err?'<b class="no">⚠ '+esc(d.err)+'</b>':d.l.length?d.l.map(z=>'<div>✨ <b>'+esc(z.n)+'</b> <small>nivel '+z.nv+' · '+(z.nv<=nv?'termina solo':'tira contra '+(10+z.nv))+'</small></div>').join(''):'<b class="no">No tiene ningún conjuro para disipar.</b>')}
async function diLanzar(F,e){if(CJT.cuh){cuNuevo();marcarAfec();cjPintar(true)}const ar=CJT.diA,o=ar?null:cuObj(F,e)[0];if(!ar&&!o){avisoMapa('✨ Primero tocá en el mapa a quién le lanzás «'+e.n+'», o elegí un área.');return}
 const k=diK(o),K='di|'+k,nom=ar?(EF.find(x=>x.id===ar)||{}).n||'el área':o.nombre,si=!!(CJT.arm&&CJT.arm.k===K&&Date.now()-CJT.arm.t<6000);
 if(!si){CJT.ocu=true;let v;try{v=await sb.rpc('disipar',{p:{fa:F.f.id,ver:true,...(ar?{ef:String(ar)}:{to:o.id})}})}catch(z){v={error:z}}CJT.ocu=false;   // se mira de nuevo: lo que se ve en la carta puede ser de hace un rato
  if(!v.error&&v.data){DIV={k,t:Date.now(),d:v.data};cjPintar(true)}}
 if(!si&&DIV.k===k&&DIV.d&&DIV.d.l&&!DIV.d.l.length){CJT.arm={k:K,t:Date.now()};avisoMapa('✨ '+nom+' no tiene conjuros para disipar. Tocá otra vez si lo querés gastar igual.');return}
 if(!await contraPaso(F,e))return;
 CJT.ocu=true;CJT.arm=null;const nv=Math.max(3,cjNvL(F,e));cjPintar(true);let t='';
 try{let r;try{r=await sb.rpc('disipar',{p:{fa:F.f.id,nv:String(nv),...(F.mod!=null?{m:String(F.mod)}:{}),...(ar?{ef:String(ar)}:{to:o.id})}})}catch(z){r={error:z}}
  if(r.error){avisoMapa('⚠ '+(faltaFn(r.error)?'Falta correr el SQL de Disipar magia.':r.error.message||r.error));return}
  DIV={};CJT.cuh=true;t=await cjTrasLanzar(F,e);const L=(r.data||{}).l||[];CJT.res+=L.length?L.map(z=>'<div>'+(z.ok?'✅':'❌')+' <b>'+esc(z.n)+'</b> '+(z.ok?'terminó':'sigue')+(z.g?' <small>('+z.g.v.join(' / ')+' '+cjSg(z.g.m|0)+(z.g.b?' '+esc(z.g.b):'')+' = '+z.t+' contra '+(10+z.nv)+')</small>':'')+'</div>').join(''):'<div>'+esc(nom)+' no tenía conjuros.</div>'}
 finally{CJT.ocu=false}
 EXK=null;EXSIG='';ESTSIG='';csPing();ver(true);efMira();if(modo==='dm')vidaCargar(true);cjPintar(true);cjVerRes();mtPintar();avisoMapa('✨ '+e.n+' lanzado.'+t)}
function nivAnota(F,e,nv){if(e.acn||!F.f||/instant/i.test(String(e.du||'')))return;sb.rpc('conjuro_nivel',{p_fa:F.f.id,p_n:String(e.n).slice(0,60),p_nv:clamp(nv|0,0,9)}).then(()=>{},()=>{})}
// 🩸 Toque vampírico: quien ataca recupera la mitad de lo que se descontó
async function vampi(f,n){const m=Math.floor(n/2);if(!f||m<1||!hpDe(f))return '';while(VIDA_YA)await new Promise(z=>setTimeout(z,120));await vidaAplicar([{f,d:m}]);return ' · 🩸 '+f.nombre+' +'+m}
// lo que falta confirmar. La primera vez sirve además para saber si está el SQL
async function geCargar(){if(CU_OK===false||CU_OK&&modo!=='dm')return;if(CU_OK&&!S.cmb)return false;let r;try{r=await sb.rpc('golpes_ver')}catch(e){return false}
 if(r.error){if(faltaFn(r.error)){CU_OK=false;cjPintar();return}return false}
 const p=CU_OK===null;CU_OK=true;if(p)cjPintar();if(modo==='dm'){GEV=Array.isArray(r.data)?r.data:[];if(GEV.length)await Promise.all([atCargar(GEV.map(e=>ficha(e.fo)).filter(Boolean)),vidaCargar()]).catch(()=>{});pintarAtOv()}}
const geLista=()=>S.cmb?GEV.filter(e=>+e.id>GEMIN):[];
const geRd=e=>e.k==='dano'?rdDano(ficha(e.fo),e.ti,e.n,null,false,true):{n:e.n,h:''};
// la parte que se manda: el servidor hace floor(n·f), así que un cuarto de punto de más evita que el redondeo se coma uno
const geF=(k,e)=>{if(k==='g0')return 0;if(k==='g5')return .5;const n=k==='g3'?e.n:geRd(e).n;return n===e.n?1:n===Math.floor(e.n/2)&&n?.5:(n+.25)/e.n};
function geHtml(L){const D=L.filter(e=>e.k==='dano'),dis=AT_YA?' disabled':'';
 return(D.length>1?'<div class="atM"><button type="button" class="atT" data-ao="gt"'+dis+'>❤ Descontar los '+D.length+' ('+D.reduce((a,e)=>a+geRd(e).n,0)+')</button></div>':'')+L.map(e=>{const o=ficha(e.fo),v=o&&hpDe(o),q=' data-id="'+e.id+'"'+dis,d=e.k==='dano',z=geRd(e);
  return '<div class="trE"><div><b>'+esc(e.na||'?')+'</b> → <b>'+esc(o?o.nombre:e.no||'?')+'</b> <small>'+esc(e.cj||'')+(v&&v.hp!=null?' · '+hpTxt(v):'')+'</small></div>'+
   '<div class="atN">'+(d?'💥':'💚')+' <b>'+e.n+'</b> '+esc(e.ti||'')+(e.det?' <small>('+esc(e.det)+')</small>':'')+(d?' <small>pega sin tirar</small>':'')+'</div>'+z.h+
   '<div class="atM"><button type="button" class="atT" data-ao="g1"'+q+'>'+(d?rdBot(z):'💚 Curar '+e.n)+'</button>'+(z.h?'<button type="button" data-ao="g3"'+q+'>Entero ('+e.n+')</button>':'')+(d?'<button type="button" data-ao="g5"'+q+'>½ ('+Math.floor(e.n/2)+')</button>':'')+'<button type="button" data-ao="g0"'+q+'>Ignorar</button></div></div>'}).join('')}
async function geResolver(k,id){const Q=k==='gt'?geLista().filter(e=>e.k==='dano'):GEV.filter(e=>+e.id===+id);if(!Q.length)return;AT_YA=true;pintarAtOv();const t=[];
 try{for(const e of Q){const r=await vdO(sb.rpc('golpe_listo',{p_id:e.id,p_f:geF(k,e)}));if(r.error){avisoAt(/Datos inv/.test(r.error.message||'')?'Para aplicar eso falta correr setup_resistencias.sql. Mientras tanto: Entero, ½ o Ignorar.':r.error.message||String(r.error));break}
  GEV=GEV.filter(x=>x!==e);const d=r.data;if(e.k==='dano'&&k!=='g0'){await vidaCargar(true);await caeNota([{f:ficha(e.fo),ti:e.ti}])}if(d&&d.t>0)t.push((e.k==='dano'?'🗡 ':'💚 ')+d.n+' '+(e.k==='dano'?'−':'+')+d.t+(d.hp!=null?' (❤ '+d.hp+'/'+d.mx+')':''))}}
 catch(e){avisoAt(String(e.message||e))}finally{AT_YA=false}
 if(t.length)estado(t.join(' · '));pintarAtOv();try{rtPing('combate');rtPing('tablero')}catch(e){}await vidaCargar(true);ver(true);geCargar()}
$('cjIn').addEventListener('click',async ev=>{const b=ev.target.closest('[data-cj]');if(!b||b.disabled)return;const A=b.dataset.cj;aviso('',true);if(A==='mapa'){APC=true;cjPintar(true);mtPintar();return}
 if(A==='abrir')cjAbrir(b.dataset.k);
 else if(A==='cal')calDar(b.dataset.i);
 else if(A==='ic'){const F=cjFuente(),f=F&&F.f,o=ficha(MEF);if(!f)return;if(MTK)mtCerrar();else{cjCerrar(true);if(SBK)sbCerrar();if(REG_ON)$('bReg').click()}menuPlegar(false);atAbrir(f.id,o&&o.id!==f.id&&!fichaTapada(o)?o.id:null).then(()=>{const i=AT?atLista(f).findIndex(w=>w.ic):-1;if(!AT)return;if(i<0)avisoMapa('✨ Poné un arma en la mano (Equipamiento) y abrí tu Ficha una vez.');else AT.i=i;pintarMenu();mtPintar()})}
 else if(A==='volver')cjCerrar();
 else if(A==='opno')mtCerrar();
 else if(A==='lanzar')cjLanzar();
 else if(A==='otra')cjLanzar(true);
 else if(A==='ivn')ivMas(b.dataset.k,+b.dataset.d);
 else if(A==='renub')znRenub();else if(A==='mpno'){CJT.mp=null;dibujarAlcance();cjPintar(true)}
 else if(A==='dejar')cjDejar();
 else if(A==='atq')cjAtq();
 else if(A==='dano')cjDano();
 else if(A==='danoa')cjDano('A');
 else if(A==='modo'){CJT.man=b.dataset.k;cjPintar(true)}
 else if(A==='uso'||A==='dev'){if(CJT.ocu)return;const F=cjFuente();if(!F)return;let c=CJT.dev,d=-1;
  if(A==='uso'){const k=b.dataset.k;d=+b.dataset.d;c={k,mx:k[0]==='r'?1:k[0]==='e'?+F.esp[k.slice(2)]||0:Math.max(1,+(F.lista.find(x=>'d|'+(x.e.uso||x.e.n)===k)||{e:{}}).e.mx||1)}}
  if(!c)return;CJT.ocu=true;let q=null;try{q=await cjGastar(F,c,d)}finally{CJT.ocu=false}
  if(A==='dev'&&q!=null){CJT.dev=null;CJT.res='<div>↩ Devuelto: '+esc(c.t)+' '+q+'/'+c.mx+'.</div>'}cjPintar(true)}});
$('cjIn').addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.cjs;if(!k||k==='dmg')return;
 if(k==='cost'){CJT.cost=e.target.value;CJT.dmg=null;const F=cjFuente(),x=cjAbierto(F),a=x&&cjAreaN(F,x.e);if(a&&AREA_M===a.m){AREA_L=clamp(+a.L||20,5,300);$('areaL').value=AREA_L;if(auMueve(F,x.e))auPon(F,x.e);else recalcArea()}mtPintar()}   // hay áreas que crecen con el espacio
 else if(k==='el')CJT.el=e.target.value;
 else if(k==='ivmv'){FAMV=e.target.value}
 else if(k==='ivk'){CJT.iv={k:e.target.value,q:{}};CJT.mp=null;dibujarAlcance()}
 else if(k==='who'){CJT.who=sel=e.target.value;pintarFichas();pintarHl()}
 e.target.blur();cjPintar(true)});
$('cjIn').addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.cjs==='dmg')CJT.dmg=e.target.value});
$('cjIn').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.cjs==='dmg'){e.preventDefault();e.target.blur();const F=cjFuente(),x=cjAbierto(F);if(x&&(csOn(F,x.e)||cqOn(F,x.e)||cuOn(F,x.e)))cjPintar(true);else cjDano()}});
$('cjIn').addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.cjd;if(k)CJT[k]=e.target.open},true);
$('cjQ').addEventListener('input',e=>{CJT.q=e.target.value;cjPintar(true)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&REG_ON)cjCargar(true)});   // al volver de la Ficha PJ
/* ---------- 🗺 conjuros que dejan algo en el mapa (setup_conjuros_mapa.sql) ----------
   🌵 esp: lastima por cada 5 pies que se recorren adentro · ⛈ nube: queda y deja repetir el rayo debajo · 🐾 man: pone una ficha con su área · 🪝 atraer a quien se le pegó.
   ZON = lo que manda tablero_ver: {e:{id del área: {z, m, d, nv, dd, dt, mio, f ficha, mv pies que le quedan, p se puede mover ahora, g momento}}, em: [atraer por decidir]}
   CJT.nub = dónde va la nube (paso 1 hecho) · CJT.renub = lanzarla de nuevo aunque ya haya una · CJT.mp = casilla elegida para la ficha */
var ZN_OK=false,ZON=null,ZNM=null,ZN_YA=false,ZNNO='',ZNSIG='',ZNVI='';
const znDe=g=>ZON&&g?(ZON.e||{})[g.id]||null:null,znF=f=>!!f&&String(f.id).startsWith('cj-');
const znK=(F,e)=>{if(!ZN_OK||!F||!F.f||!e)return '';const R=LECTOR.lee(e);return R.inv?IV_OK?'inv':'':R.tele&&zn4()?'tele':R.fic&&(!R.fic.un||zn2())?'man':R.nube?'nube':R.esp?'esp':!zn2()?'':R.arm?'arm':R.rep&&R.rep.ya?'rep':R.dan?'dan':''};
// la nube que ya tiene puesta quien lanza
function znNube(F,e){if(CJT.renub||znK(F,e)!=='nube')return null;const g=EF.find(g=>{const z=znDe(g);return z&&z.z==='nube'&&z.fa===F.f.id&&cjIgual(g.n,e.n)});return g?{g,z:znDe(g)}:null}
const znPide=(F,e)=>znK(F,e)==='nube'&&!CJT.nub&&!znNube(F,e);   // paso 1: falta ubicar la nube
const znCentro=(F,e)=>{const n=znNube(F,e);if(n){const E=efGeom(n.g);return{x:E.x,y:E.y,L:E.L}}return CJT.nub?{x:CJT.nub.xs*S.size+OX(),y:CJT.nub.ys*S.size+OY(),L:LECTOR.lee(e).nube.L}:null};
const znDados=(F,e)=>{const d=cjDado(F,e,'A')||cjDado(F,e,'S'),t=String(CJT.dmg!=null?CJT.dmg:d?d.x:'').trim(),p=cjExpr(t)||(/^\d{1,3}$/.test(t)?{d:{},m:+t}:null);return p?{dd:p.d,dm:p.m,dt:d&&d.tipo||'',x:t}:null};
const znDD=z=>(z.dd||[]).map(d=>d[1]+'d'+d[0]).join('+');
function znAvisa(e){const R=LECTOR.lee(e);return !ZN_OK&&modo==='dm'&&(R.fic||R.nube||R.esp||R.tira)?'<small class="cjnot">Para que este conjuro funcione completo en el mapa corré setup_conjuros_mapa.sql.</small>':''}
/* ⛈ y 🌵 dentro de la carta */
function znCaja(F,e){const k=znK(F,e),R=LECTOR.lee(e);if(R.inv)return k==='inv'?ivCaja(F,e):modo==='dm'?'<small class="cjnot">Para que las criaturas invocadas tengan ficha, vida y turno corré setup_invocar.sql.</small>':'';let h=znAvisa(e)+znCaja2(F,e,k);
 if(R.tira&&ZN_OK)h+='<small class="cjnot">🪝 Si pega, elegís si lo atraés hasta '+valTxt(R.tira.n)+(R.tira.t<6?' (tamaño '+TALLAS[R.tira.t-1]+' o menor)':'')+'.</small>';
 if(k==='esp')h+='<div class="csb">🌵 <b>Lastima por cada '+valTxt(5)+' que recorran adentro</b><br><small>Caminando, empujados o arrastrados'+(R.dif?'; además es terreno difícil':'')+'. No lleva salvación: el daño le llega al DM para confirmar.</small></div>';
 if(k==='nube'){const n=znNube(F,e);h+='<div class="csb">⛈ '+(n?'<b>Tu tormenta sigue en el mapa.</b><br><small>Elegí dónde cae el próximo rayo, debajo de la nube. No gasta otro espacio.</small> <button type="button" data-cj="renub">⛈ Lanzarlo de nuevo</button>':
  CJT.nub?'<b>2 de 2: ¿dónde cae el rayo?</b><br><small>Debajo de la nube. Si ya había tormenta al aire libre, sumá 1d10 en los dados.</small> <button type="button" data-cj="renub">↩ Mover la nube</button>':'<b>1 de 2: ¿dónde va la nube?</b><br><small>'+valTxt(R.nube.L)+' de radio. Después elegís dónde cae el rayo.</small>')+'</div>'}
 if(k==='tele')h+='<div class="csb">✨ <b>'+(CJT.mp?'✔ Lugar elegido':'👉 Tocá en el mapa adónde aparecés')+'</b><br><small>Hasta '+valTxt(R.tele.n)+(R.tele.n<=60?', a un lugar que veas':'')+'. No provoca ataques de oportunidad y suelta de un agarre.</small></div>';
 if(k==='man'){const ya=EF.some(g=>{const z=znDe(g);return z&&z.z==='man'&&z.fa===F.f.id&&cjIgual(g.n,e.n)}),d=znDados(F,e);h+='<div class="csb">'+R.fic.em+' <b>'+(CJT.mp?'✔ Lugar elegido':'👉 Tocá en el mapa dónde aparece')+'</b><br><small>Pone una ficha '+TALLAS[R.fic.t-1]+'. '+(R.fic.un?'El enemigo que entre en su espacio o empiece el turno a '+valTxt(5)+' salva: si falla, recibe el daño y queda Apresado. Agarra de a uno; al empezar cada turno suyo repite la salvación (la mitad de los dados si falla; si salva, queda libre).':'Los enemigos que queden a '+valTxt(R.fic.L)+' salvan una vez por turno: '+(R.fic.mv?'cuando se acerca, ':'')+'cuando entran o si '+(R.i?'empiezan':'terminan')+' el turno ahí.'+(R.fic.mv?' Cuando te movés en tu turno te pregunta si la movés (hasta '+valTxt(R.fic.mv)+').':'')+(R.fic.fv?' Al lado tuyo te da ventaja en las salvaciones de Fuerza.':''))+'</small>'+(R.elem?'<div class="csr">Elemento <select data-cjs="el">'+[['frío','💧 Agua'],['relámpago','🌪 Aire'],['fuego','🔥 Fuego'],['trueno','🪨 Tierra']].map(([k,n])=>'<option value="'+k+'"'+(k===(CJT.el||'fuego')?' selected':'')+'>'+n+' ('+k+')</option>').join('')+'</select></div>':'')+
  '<div class="csr">💥 <input type="text" data-cjs="dmg" maxlength="24" value="'+esc(CJT.dmg!=null?CJT.dmg:d?d.x:'')+'" aria-label="Dados de daño">'+(d&&d.dt?'<small>'+esc(d.dt)+'</small>':'')+'</div>'+(ya?'<small>⚠ Ya la tenés en el mapa: si lo lanzás de nuevo, la reemplaza.</small>':'')+'</div>'}
 return h}
// al abrir la carta: con la nube puesta se tira el rayo sin gastar y con los dados de cuando se lanzó
function znAbrir(F,e){const n=znNube(F,e);if(!n)return;CJT.cost='no';CJT.dmg=znDD(n.z)||null;$('habConc').checked=false}
function znRenub(){const F=cjFuente(),x=cjAbierto(F);if(!x)return;CJT.renub=true;CJT.nub=null;CJT.cost=CJT.dmg=null;$('habConc').checked=!!x.e.conc;znRadio(F,x.e)}
function znRadio(F,e){const a=cjAreaN(F,e);AREA=null;AREA_M='radio';altCero(a.H);AREA_L=clamp(a.L,5,300);$('areaL').value=AREA_L;recalcArea();dibujarAlcance();cjPintar(true);mtPintar()}
// paso 1 → paso 2. true = se usó el toque del botón
function znPaso(F,e){if(!znPide(F,e))return false;
 if(!AREA||AREA.m==='medir'){avisoMapa('⛈ Primero tocá el mapa para ubicar la nube.');return true}
 CJT.nub={xs:(AREA.x-OX())/S.size,ys:(AREA.y-OY())/S.size};znRadio(F,e);avisoMapa('⛈ Ahora tocá debajo de la nube dónde cae el rayo.');return true}
const znBajo=(F,e)=>{const c=znCentro(F,e);return !c||!AREA||Math.hypot(AREA.x-c.x,AREA.y-c.y)<=c.L*pxFt()+1};
// lo que se manda para dejar el área en el mapa (el resto lo completa lanzarHab)
function znArma(F,e,nom,k,g,c,conc){const d=znDados(F,e);if(!d)return null;return{fa:F.f.id,n:nom,k,dd:d.dd,dm:d.dm,dt:d.dt,nv:cjNvL(F,e),cn:!!conc,...g,a:clamp(c.a,-500,500),b:clamp(c.b,-500,500)}}

/* 🐾 casillas donde puede ir una ficha de conjuro */
function znLugares(T,centro,cel){if(cel>12&&T.id)cel=-cel;const lej=cel<0;cel=Math.abs(cel);const ok=new Set(),oc=new Set(),VS=!lej&&modo==='jug'&&sombraOn()?visibles():null,R=cel+(T.talla>3?2:0);
 S.fichas.forEach(x=>{if(x.id===T.id||znF(x)||fichaTapada(x))return;huella(x).forEach(h=>oc.add(h.a+','+h.b))});const bl=terrenoMapas().bl;
 for(let da=-R;da<=R;da++)for(let db=-R;db<=R;db++){const a=centro.a+da,b=centro.b+db,k=a+','+b;if(distancia(centro,{a,b})>cel||(T.id&&a===T.a&&b===T.b))continue;
  if(VS&&!VS.has(k)||!enMapa(a,b))continue;if(huella({...T,a,b}).some(h=>{const q=h.a+','+h.b;return oc.has(q)||bl.has(q)}))continue;ok.add(k)}
 return ok}
const znTk=F=>{const e=cjAbierto(F).e;if(znK(F,e)==='tele')return{...F.f};return{talla:znK(F,e)==='inv'?(ivLista(F,e)[0]||{t:3}).t:znFic(e).t,rot:0,a:0,b:0}};
const znToca=(T,ok,c)=>{if(ok.has(c.a+','+c.b))return c;for(const k of ok){const p=k.split(',');if(huella({...T,a:+p[0],b:+p[1]}).some(h=>h.a===c.a&&h.b===c.b))return{a:+p[0],b:+p[1]}}return null};
function znAlc(F,e){const te=LECTOR.lee(e).tele;if(te)return Math.min(100,te.n/5);const m=String(e.al||'').match(/(\d+(?:[.,]\d+)?)\s*(pies|feet|ft|metros|m\b)?/i);return m?Math.max(1,Math.round((/^m/i.test(m[2]||'')?parseFloat(m[1].replace(',','.'))/.3:+m[1].replace(',','.'))/5)):12}
const znAbi=()=>{const F=REG_ON&&CJT.x?cjFuente():null,x=F&&cjAbierto(F);const k=x?znK(F,x.e):'';return k==='man'||k==='inv'||k==='tele'||k==='arm'&&!CJT.mp&&!CJT.at&&!znArmaF(F,x.e)?{F,e:x.e}:null};
function znTap(c,F,x){const k=x?znK(F,x.e):'';
 if(k==='rep'){const f=cqEn(F,c);if(!f)return false;CJT.ob=new Set([f.id]);marcarAfec();cjPintar(true);mtPintar();return true}
 if(k!=='man'&&k!=='inv'&&k!=='tele'&&!(k==='arm'&&znAbi()))return false;if(CJT.ocu)return true;const T=znTk(F),ok=znLugares(T,F.f,znAlc(F,x.e)),en=k==='arm'?cqEn(F,c):null;
 if(en){let m=null,d0=1e9;ok.forEach(s=>{const p=s.split(','),g={...T,a:+p[0],b:+p[1],al:en.al};if(atPies(g,en)>(k==='arm'&&LECTOR.lee(x.e).arm.al||5))return;const d=mnDist(F.f,g);if(d<d0){d0=d;m={a:g.a,b:g.b}}});   // tocó directo al enemigo: aparece al lado de él
  if(m){CJT.mp=m;dibujarAlcance();return false}}
 const q=znToca(T,ok,c);
 if(!q){avisoMapa('Ahí no entra: elegí un lugar libre pintado de verde.');return true}CJT.mp=q;if(k==='arm')estado('👉 Ahora tocá a quién ataca (a '+valTxt(LECTOR.lee(x.e).arm.al||5)+' de la ficha).');dibujarAlcance();cjPintar(true);mtPintar();return true}
// ✨ teletransporte: primero se mueve; si el servidor lo rechaza no se gasta nada
async function teLanzar(F,e){if(!CJT.mp){avisoMapa('✨ Primero tocá en el mapa adónde aparece.');return}if(!await contraPaso(F,e))return;CJT.ocu=true;cjPintar(true);let t='';
 try{let r;try{r=await sb.rpc('conjuro_tele',{p_fa:F.f.id,p_a:CJT.mp.a,p_b:CJT.mp.b,p_pies:LECTOR.lee(e).tele.n,p_n:String(e.n)})}catch(z){r={error:z}}if(r.error){avisoMapa('⚠ '+(r.error.message||r.error));return}
  CJT.mp=null;t=await cjTrasLanzar(F,e)}finally{CJT.ocu=false}
 csPing();if(HIST_OK)cargarLog();await ver(true);dibujarAlcance();cjPintar(true);mtPintar();avisoMapa('✨ '+F.nom+' apareció en otro lugar.'+t)}
async function znLanzar(F,e){if(!CJT.mp){avisoMapa('🐾 Primero tocá en el mapa dónde aparece «'+e.n+'».');return}const R=LECTOR.lee(e),d=znDados(F,e);if(!d){avisoMapa('⚠ No entiendo los dados: escribilos como 3d10.');return}
 const conc=e.conc&&S.cmb&&CONC_OK===true&&(F.pj||F.c);if(conc&&!concPermiso(e.n,cjYaConc(F)))return;if(!await contraPaso(F,e))return;CJT.ocu=true;cjPintar(true);let t='';
 try{let r;try{r=await sb.rpc('conjuro_zona',{p:{fa:F.f.id,n:String(e.n).slice(0,40),k:'man',dd:d.dd,dm:d.dm,dt:d.dt,nv:cjNvL(F,e),cn:!!conc,a:CJT.mp.a,b:CJT.mp.b,t:R.fic.t,em:R.fic.em,nom:((R.fic.nom||'Manada')+' de '+F.nom).slice(0,40),L:R.fic.L+abEx({talla:R.fic.t}),sc:R.sc,cd:F.cd,mi:R.mi,e:!!R.e,f:!R.fic.un&&R.f,i:!!R.i,fv:R.fic.fv,mv:R.fic.mv,l:'e',...(R.fic.un?{i:true,so:true,un:true,es:'apresado',mv:null,dt:CJT.el||'fuego',nom:('Elemental de '+F.nom).slice(0,40)}:{})}})}catch(z){r={error:z}}
  if(r.error){avisoMapa('⚠ '+(r.error.message||r.error));return}
  CJT.mp=null;t=await cjTrasLanzar(F,e);if(conc&&await concFijarT(String(e.n).slice(0,40),cjRondas(e.du),F.pj?null:F.c.id))t+=' 🧠'}
 finally{CJT.ocu=false}
 try{rtPing('tablero')}catch(z){}await ver(true);dibujarAlcance();cjPintar(true);mtPintar();avisoMapa(R.fic.em+' '+e.n+' en el mapa.'+t)}

/* 🐾 moverla en el turno de quien la conjuró */
const znMia=f=>{if(!znF(f))return null;const g=EF.find(g=>{const z=znDe(g);return z&&z.f===f.id});const z=g&&znDe(g);return z&&z.mv!=null&&(z.mio||modo==='dm')?{g,z,f}:null};
function znMover(f){const m=znMia(f);if(!m)return;if(!m.z.p){avisoMapa(m.z.z==='arm'?'⚔ «'+m.g.n+'» se mueve una vez en cada turno tuyo, con la Acción adicional.':'🐾 «'+m.g.n+'» se mueve en tu turno, después de moverte vos.');return}
 if(m.z.mv<5){avisoMapa('🐾 Ya no le queda movimiento en este turno.');return}
 const ok=znLugares(f,f,Math.floor(m.z.mv/5));if(!ok.size){avisoMapa('🐾 No hay un lugar libre a la vista para moverla.');return}
 if(REG_ON)$('bReg').click();if(MTK)mtCerrar();if(SBK)sbCerrar();GIR=null;ZNM={id:f.id,ok};dibujarAlcance();pintarZn()}
const znMiaTap=id=>{const m=modo==='jug'&&!AT&&id&&znMia(ficha(id));if(!m||!m.z.p||m.z.mv<5)return false;znMover(m.f);return true};
function znMovTap(w){if(!ZNM)return false;if(ZNM.pon){ivPonTap(w);return true}if(ZNM.ef){znAreaTap(w);return true}const f=ficha(ZNM.id);if(!f){ZNM=null;pintarZn();return false}
 let c=anclaDeCentro(w.x,w.y,f);if(!ZNM.ok.has(c.a+','+c.b))c=znToca(f,ZNM.ok,celdaEn(w.x,w.y));
 if(!c){ZNM=null;dibujarAlcance();pintarZn();estado('🐾 No se movió.');return true}
 znMovHacer(f,c);return true}
async function znMovHacer(f,c){if(ZN_YA)return;ZNM=null;ZN_YA=true;dibujarAlcance();pintarZn();let r;try{r=await sb.rpc('conjuro_ficha_mover',{p_id:f.id,p_a:c.a,p_b:c.b})}catch(e){r={error:e}}ZN_YA=false;
 if(r.error){avisoMapa('⚠ '+(r.error.message||r.error));pintarZn();return}
 f.a=c.a;f.b=c.b;pintarFichas();estado('🐾 '+f.nombre+' se movió.'+(r.data&&r.data.q!=null?' Le quedan '+valTxt(r.data.q)+'.':''));csPing();{const g=EF.find(g=>(znDe(g)||{}).f===f.id),z=g&&znDe(g);if(z&&z.z==='arm'){znCarta(z,g.n)}}await ver(true);csCargar()}
// lo que se pinta en el mapa mientras se elige un lugar (o la nube del paso 2)
function znDib(){let ok=null,T=null,col='255,152,0',x='';if(ZNM&&ZNM.ef){const g=EF.find(g=>g.id===ZNM.ef);if(!g)return '';const E=efGeom(g);return '<circle cx="'+E.x+'" cy="'+E.y+'" r="'+(ZNM.mv||E.L)*pxFt()+'" fill="rgba(255,152,0,.12)" stroke="rgb(255,152,0)" stroke-width="3" stroke-dasharray="10 6" vector-effect="non-scaling-stroke"/>'}if(ZNM){T=ZNM.pon?ZNM.T:ficha(ZNM.id);ok=ZNM.ok}else{const a=znAbi();if(a){T=znTk(a.F);ok=znLugares(T,a.F.f,znAlc(a.F,a.e));col='76,175,80'}else if(CJT.mp&&CJT.x){const F=cjFuente(),y=F&&cjAbierto(F);if(y&&znK(F,y.e)==='arm'){T=znTk(F);ok=new Set();col='76,175,80'}}
  if(!a&&!T&&CJT.nub&&REG_ON&&CJT.x){const F=cjFuente(),y=F&&cjAbierto(F);if(y&&!znNube(F,y.e)){const c=znCentro(F,y.e);if(c)return znNubeSvg(c.x,c.y,c.L*pxFt(),'')}}}
 if(!T||!ok)return '';let d='';ok.forEach(k=>{const p=k.split(',');d+='M'+poligono(+p[0],+p[1]).split(' ').join('L')+'Z'});
 if(CJT.mp&&!ZNM)huella({...T,a:CJT.mp.a,b:CJT.mp.b}).forEach(h=>x+='M'+poligono(h.a,h.b).split(' ').join('L')+'Z');
 return(d?'<path d="'+d+'" fill="rgba('+col+',.25)" stroke="rgba('+col+',.8)" stroke-width="1.2" vector-effect="non-scaling-stroke"/>':' ')+(x?'<path d="'+x+'" fill="rgba('+col+',.65)" stroke="#fff" stroke-width="2.5" vector-effect="non-scaling-stroke"/>':'')}

/* ⛈ la tormenta: nubes oscuras y relámpagos que se prenden de a uno. El desfase sale del reloj para que no salte al redibujar */
function znNubeSvg(x,y,R,txt){const f=n=>n.toFixed(1),N=[[0,0,.62,.42],[-.5,-.3,.42,.28],[.48,-.34,.44,.3],[-.46,.38,.46,.3],[.5,.36,.42,.28],[0,-.66,.4,.22],[.02,.68,.42,.22]],B=[[-.45,-.42],[.38,-.12],[-.12,.36],[.5,.5],[.05,-.62]],t=-(Date.now()%9000)/1000,s=R*.15;
 return '<g class="znT" pointer-events="none"><circle cx="'+f(x)+'" cy="'+f(y)+'" r="'+f(R)+'" fill="#1a2238" fill-opacity=".34" stroke="#8fb4ff" stroke-width="3" stroke-dasharray="14 8" vector-effect="non-scaling-stroke"/>'+
  N.map(([a,b,w,h])=>'<ellipse cx="'+f(x+a*R)+'" cy="'+f(y+b*R)+'" rx="'+f(w*R*.8)+'" ry="'+f(h*R*.8)+'" fill="#0d1322" fill-opacity=".22"/>').join('')+
  B.map(([a,b],i)=>{const u=x+a*R,v=y+b*R,p=(q,r)=>f(u+q*s)+','+f(v+r*s);return '<polyline class="znR" style="animation-delay:'+(t-i*1.8).toFixed(2)+'s" points="'+[p(.1,-1),p(-.3,-.1),p(.15,-.1),p(-.2,1)].join(' ')+'" fill="none" stroke="#fff59d" stroke-width="'+f(Math.max(2,s*.1))+'" stroke-linejoin="round" stroke-linecap="round"/>'}).join('')+txt+'</g>'}

/* ---------- 👻 criaturas invocadas (setup_invocar.sql) ----------
   Cada una tiene ficha (id 'iv-…', tipo npc: del lado de los personajes), vida y turno; la maneja quien la invocó. Qué sale de cada conjuro: INV en conjuros.js.
   IVF = lo que manda tablero_ver {id: {p dueño, t j junto al dueño|p propio|s sin turno, m quien la monta}} · IVL / IVD = las que manejo (quien dirige: todas), con su perfil en d */
var IV3=false,IV4=false,IV_OK=false,IVF={},IVL=[],IVD={},IVS='',IV_YA=false,IVARM='';
const ivDe=f=>f?IVF[f.id]||null:null,ivMia=f=>modo==='jug'&&!!S.yo&&!!ivDe(f)&&ivDe(f).p===S.yo;
const ivSolo=f=>!!(ivDe(f)&&ivDe(f).nm);   // 👁 familiar por el que ahora no mira su dueño (setup_ojos.sql): de él se ve solo su casilla
const esMia=f=>!!f&&(f.tipo==='pj'&&!!f.jugador&&f.jugador===S.yo||ivMia(f));
const cmbMio=()=>!!S.cmb&&!!S.yo&&(S.cmb.tipo==='pj'?S.cmb.jugador===S.yo:S.cmb.am===S.yo);
// ✏ el ajuste de este combate (ajustar.js) se pone acá encima, así lo usan la CA, los ataques, los conjuros y las resistencias. raw = sin ajuste
function ajDe(f){if(modo!=='dm'||!S.cmb||!VIDA||!f||f.tipo!=='criatura'||IVD[f.id])return null;const c=VIDA.cb.find(c=>c.ficha===f.id);return c&&c.aj||null}
const crd=(f,raw)=>{const c=crd0(f),a=raw||!c?null:ajDe(f);return a?{...c,d:AJU.con(c.d,a)}:c};
const crd0=f=>!f?null:IVD[f.id]?{d:IVD[f.id].d||{},tp:''}:fsDe(f)?{d:fsDe(f).d||{},tp:''}:f.cid!=null&&CJT.CR[f.cid]||null;   // perfil de una criatura: invocada o del bestiario
const ivAta=f=>!((IVD[f.id]||{}).d||{}).na;
const ivJunto=(f,g)=>{const a=ivDe(f),b=ivDe(g);return !!(a&&a.m&&a.m===g.jugador||b&&b.m&&b.m===f.jugador)};   // jinete y montura comparten lugar
function ivAplica(x){IVF=x.f||{};IV3=+x.v>=3;IV4=+x.v>=4;   // 4 = ve por el familiar solo con 👁 Mirar, también explorando (setup_mirar.sql)
 if(x.s!==IVS){IVS=x.s;ivCargar()}}
async function ivCargar(){let r;try{r=await sb.rpc('invocadas_ver')}catch(e){r={error:e}}if(r.error){IVS='';return}
 IVL=Array.isArray(r.data)?r.data:[];IVD={};IVL.forEach(i=>{IVD[i.id]=i});pintarIv();pintarZn();pintarMenu();mtPintar();if(modo==='dm')muMira()}
/* la carta: qué forma, cuántas y dónde */
const ivC=(F,e)=>({nv:Math.max(+e.nv||1,cjNvL(F,e)||0),atk:F.atk||0,cd:F.cd||10,mod:F.mod||0,cad:F.cad||0,mv:FAMV});
function ivQ(F,e){const I=LECTOR.invDe(e.n),c=ivC(F,e),O=I.ops(c),v=CJT.iv||{},q={};
 if(!I.mix){const k=O.some(o=>o[0]===v.k)?v.k:O[0][0],mx=I.cap(c,k);q[k]=clamp((v.q||{})[k]??mx,1,mx);return{I,c,O,q,k,mx}}
 const mx=I.cap(c);let u=0;O.forEach(([k,,w],i)=>{const n=v.q?v.q[k]|0:i?0:Math.floor(mx/w);q[k]=Math.max(0,Math.min(n,Math.floor((mx-u)/w)));u+=q[k]*w});return{I,c,O,q,mx,u}}
const ivLista=(F,e)=>{const X=ivQ(F,e);return LECTOR.invLista(e,X.c,X.q)};
function ivMas(k,d){const F=cjFuente(),x=cjAbierto(F);if(!x)return;const X=ivQ(F,x.e);X.q[k]=Math.max(0,(X.q[k]|0)+d);CJT.iv={k:X.k,q:X.q};cjPintar(true)}
function ivCaja(F,e){const X=ivQ(F,e),L=LECTOR.invLista(e,X.c,X.q),b=(k,d,t,no)=>'<button type="button" data-cj="ivn" data-k="'+k+'" data-d="'+d+'"'+(no?' disabled':'')+' aria-label="'+(d>0?'Uno más':'Uno menos')+'">'+t+'</button>',ya=X.I.una&&IVL.find(i=>i.yo&&cjIgual(i.cj,e.n));
 let h='<div class="csb">';
 if(!X.I.mix){if(X.O.length>1)h+='<div class="csr">👻 Forma <select data-cjs="ivk">'+X.O.map(([k,t])=>'<option value="'+k+'"'+(k===X.k?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></div>';
  if(X.mx>1)h+='<div class="csr">Cuántas '+b(X.k,-1,'−',X.q[X.k]<=1)+' <b>'+X.q[X.k]+'</b> '+b(X.k,1,'+',X.q[X.k]>=X.mx)+' <small>de '+X.mx+'</small></div>'}
 else h+=X.O.map(([k,t,w])=>'<div class="csr">'+esc(t)+(w>1?' <small>(cada uno cuenta '+w+')</small>':'')+' '+b(k,-1,'−',!X.q[k])+' <b>'+X.q[k]+'</b> '+b(k,1,'+',X.u+w>X.mx)+'</div>').join('')+'<small>Usás '+X.u+' de '+X.mx+'.</small>';
 const u=L[0];if(u)h+='<div class="csr"><small>🛡 CA '+(u.d.ca||'?')+' · ❤ '+u.hp+' · 👣 '+esc(uni(u.d.vel||''))+(u.cr?' <i>(si está en el Bestiario del DM, vale ese perfil)</i>':'')+'</small></div>';
 if(X.I.fam&&F.cad===2)h+='<div class="csr">⛓ Además gana 40 pies de <select data-cjs="ivmv" aria-label="Vuelo o nado"><option value="volar"'+(FAMV==='volar'?' selected':'')+'>🪽 vuelo</option><option value="nadar"'+(FAMV==='nadar'?' selected':'')+'>🌊 nado</option></select></div>';
 h+='<b>'+(CJT.mp?'✔ Lugar elegido':'👉 Tocá en el mapa dónde aparece'+(L.length>1?' la primera (las demás van al lado)':''))+'</b><br><small>'+esc(uni((X.I.fam&&F.cad?'Tiene su propia iniciativa. Ataca cuando se lo ordenás en tu turno, desde 👻 Familiar.':'')||X.I.x||'Actúa justo después de tu turno y la manejás vos. Desaparece en 0 PG o si perdés la concentración.'))+'</small>'+(ya?'<br><small>⚠ Ya tenés a '+esc(ya.n)+': si lo lanzás de nuevo, lo reemplaza.</small>':'');
 return h+'</div>'}
async function ivLanzar(F,e){const X=ivQ(F,e),L=LECTOR.invLista(e,X.c,X.q),I=X.I;if(!L.length){avisoMapa('👻 Elegí al menos una.');return}if(!CJT.mp){avisoMapa('👻 Primero tocá en el mapa dónde aparece «'+e.n+'».');return}
 const conc=e.conc&&S.cmb&&CONC_OK===true&&(F.pj||F.c);if(conc&&!concPermiso(e.n,cjYaConc(F)))return;if(!await contraPaso(F,e))return;CJT.ocu=true;cjPintar(true);let t='';
 try{let r;try{r=await sb.rpc('invocar',{p:{fa:F.f.id,cj:String(e.n).slice(0,60),nv:X.c.nv,a:CJT.mp.a,b:CJT.mp.b,al:Math.max(I.al||0,znAlc(F,e)*5),tur:I.tur||'j',fin:!!I.fin&&!(I.nofin&&I.nofin(X.k)),dan:!!I.dan,gu:!!I.gu,una:!!I.una,cn:!!e.conc,u:L}})}catch(z){r={error:z}}
  if(r.error){avisoMapa('⚠ '+(r.error.message||r.error));return}
  CJT.mp=null;t=await cjTrasLanzar(F,e);if(conc&&await concFijarT(String(e.n).slice(0,40),cjRondas(e.du),F.pj?null:F.c.id))t+=' 🧠'}
 finally{CJT.ocu=false}
 try{rtPing('tablero');rtPing('combate')}catch(z){}await ver(true);iniCargar(true);dibujarAlcance();cjPintar(true);mtPintar();
 avisoMapa('👻 '+(L.length>1?L.length+' criaturas':L[0].n)+' en el mapa.'+t+(S.cmb?I.tur==='s'?' Se mueve en tu turno.':I.tur==='p'?' Tiró su propia iniciativa.':' Juega después de tu turno.':''))}
/* ---------- 👁 ver por sus ojos y 🤏 entregar el toque (setup_ojos.sql) ----------
   Cualquier familiar, con o sin Pacto. IVF[id].nm = en este momento su dueño no ve lo que él ve · oj = está mirando por sus ojos.
   CJT.fmt = nombre del conjuro que entrega el familiar: se mide desde él y gasta su Reacción (fam_poder k 'toque') */
const famEs=i=>IV3&&!!i&&!!(i.d||{}).na&&/familiar/i.test(i.cj||''),famHay=p=>p&&p.tipo==='pj'&&p.jugador?S.fichas.find(g=>famEs(IVD[g.id])&&IVD[g.id].pj===p.jugador)||null:null;
const fmFam=F=>F&&F.pj&&F.f?famHay(F.f):null,fmPuede=(F,e)=>!!e&&!e.acn&&!cjArea(e)&&/\btoque\b|\btouch\b/i.test(e.al||'')&&!!fmFam(F);
const fmOn=(F,e)=>!!e&&CJT.fmt===e.n&&fmPuede(F,e),fmDe=(F,e)=>fmOn(F,e)?fmFam(F):F.f,fmLejos=(f,g)=>distancia(f,g)>20;
function fmCaja(F,e){if(!fmPuede(F,e))return'';const g=fmFam(F),on=fmOn(F,e),lj=fmLejos(F.f,g),r=S.cmb&&famAcc(IVD[g.id],'fr');
 const T=!on?[]:cqOn(F,e)?cqObj(F,e):cuOn(F,e)?cuObj(F,e):[...CJT.ob].map(ficha).filter(Boolean),L=[...new Set(T)].filter(o=>o.id!==g.id&&atPies(g,o)>5).map(o=>o.nombre);
 return '<div class="csb"><label><input type="checkbox" data-fmt="1"'+(on?' checked':'')+(CJT.ocu||lj&&!on?' disabled':'')+'> 👻 <b>Que lo entregue '+esc(g.nombre)+'</b></label><br><small>'+(lj?'Está a más de '+valTxt(100)+': no llega.':'El toque sale de él, a '+valTxt(5)+(S.cmb?'. Gasta su Reacción'+(r?' <b>⚠ ya la usó</b>':''):'')+'.')+'</small></div>'+
  (L.length?'<small class="cjnot">⚠ '+esc(g.nombre)+' no llega a '+esc(L.join(', '))+': tiene que estar al lado.</small>':'')}
$('cjIn').addEventListener('change',ev=>{const b=ev.target.closest('[data-fmt]');if(!b||CJT.ocu)return;const x=cjAbierto(cjFuente());if(!x)return;CJT.fmt=b.checked?x.e.n:null;cjPintar(true);mtPintar()});
// ¿mira sin gastar? sin combate, o si su dueño no está peleando
const famLibre=i=>IV4&&(!S.cmb||!!(INI.d&&INI.d.l)&&!INI.d.l.some(z=>z.t==='pj'&&z.j===i.pj));
function famOjos(i){const f=ficha(i.id);if(!famEs(i)||!f||!S.cmb&&!IV4)return'';const v=IVF[i.id]||{},lib=famLibre(i),own=lib||famOwn(i),dis=IV_YA?' disabled':'',B=(k,t,c)=>'<button type="button" data-iv="'+k+'" data-id="'+i.id+'"'+(c?' class="'+c+'"':'')+dis+'>'+t+'</button>';
 return '<div class="msF"><b>👁 Ver por sus ojos</b>'+(v.oj?'<div class="csr">'+B('fn','✖ Dejar de mirar')+'</div><small>'+(v.nm?'⚠ Está a más de '+valTxt(100)+': no llega la imagen.':lib?'Hasta que lo apagues, se aleje más de '+valTxt(100)+' o empiece un combate.':'Hasta que empiece '+(modo==='dm'?'el próximo turno de su dueño.':'tu próximo turno.'))+'</small>':own?'<div class="csr">'+B('fo','👁 Mirar','atT')+'</div><small>'+(lib?'Sin combate no gasta nada. Mientras no mires, de él ves solo dónde está.':'Gasta '+(modo==='dm'?'la Adicional de su dueño':'tu Adicional')+(famAcc(i,'b')?' <b>⚠ ya la usaste</b>':'')+'. Dura hasta '+(modo==='dm'?'su':'tu')+' próximo turno.')+'</small>':'<small>'+(!IV4&&S.cmb.f===i.id?'En su turno ves lo que ve.':'En '+(modo==='dm'?'el turno de su dueño':'tu turno')+', con la Adicional.')+'</small>')+'</div>'}
/* ---------- ⛓ el familiar del Pacto de la Cadena (setup_cadena.sql) ----------
   IVD[id].cad = 1 Pacto | 2 también la Inversión del Maestro (lo guarda la Ficha en datos.cad) · cdb = la CD de su brujo · res = golpe que puede hacerle resistir.
   Ataca en el turno del brujo: AT.fam = 'r' (tu Acción y su Reacción) | 'b' (tu Adicional), AT.dt = tipo de daño cambiado. El servidor pide la orden (fam_orden) y la gasta al tirar. */
var FAMV='volar',FAMC=null,FAMVI='';
const famDe=f=>f&&IVD[f.id]&&IVD[f.id].cad||0,famOwn=i=>!!S.cmb&&S.cmb.tipo==='pj'&&S.cmb.jugador===i.pj;
const famDePJ=p=>p&&p.tipo==='pj'&&p.jugador?S.fichas.find(g=>famDe(g)&&IVD[g.id].pj===p.jugador)||null:null;
const famAcc=(i,k)=>{const L=INI.d&&INI.d.l||[],a=L.find(z=>z.t==='pj'&&z.j===i.pj),b=L.find(z=>z.f===i.id),A=a&&a.acc||{},B=b&&b.acc||{};return k==='fr'?!!B.r:k==='b'?!!A.b:k==='r'?!!A.a||!!B.r:k==='re'?!!A.r:!!B.a};
// Encontrar familiar sin preparar y sin espacio: el de su lista si lo tiene, o uno básico
function famCj(d,ls){if(!(+d.cad>0))return;const es=c=>c&&(LECTOR.invDe(c.n)||{}).fam,o=(d.conjuros||[]).find(es)||null,k=JSON.stringify(o);
 if(!FAMC||FAMC.k!==k)FAMC={k,e:{n:'Encontrar familiar',esc:'Conjuración',al:'10 pies',cm:'V, S, M',du:'Instantáneo',desc:'Obtenés los servicios de un familiar, un espíritu con la forma que elijas.',...(o||{}),id:'cad',nv:1,tc:'Acción',rit:false,conc:false,prep:true,cad:1}};
 for(let i=ls.length;i--;)if(es(ls[i].e))ls.splice(i,1);ls.push({k:'pcad',e:FAMC.e});ls.sort((a,b)=>a.e.nv-b.e.nv||String(a.e.n).localeCompare(b.e.n,'es'))}
// 👁 invocaciones de brujo que dan un conjuro gratis sobre uno mismo: alcanza con que el rasgo esté anotado en la ficha (por el nombre)
const INVG=[[/armadura de (las )?sombras|armor of shadows/,/^armadura (de|del) mago$|^mage armor$/,'Armadura de sombras',{n:'Armadura de mago',esc:'Abjuración',tc:'Acción',cm:'V, S, M',du:'8 horas',desc:'Mientras no lleves armadura, tu CA base pasa a ser 13 + tu modificador por Destreza.'}],
 [/vigor (infernal|demoniaco)|fiendish vigor/,/^falsa vida$|^false life$/,'Vigor infernal',{n:'Falsa vida',esc:'Nigromancia',tc:'Acción',cm:'V, S, M',du:'Instantáneo',desc:'Ganás 2d4 + 4 puntos de golpe temporales.',mxd:1}]];
var INVC={};
function invCj(d,ls){const R=[...(d.rasgosClase||[]),...(d.rasgosSub||[]),...(d.dotes||[])].map(r=>sinTil(r&&r.n||'').toLowerCase());let hay=false;
 INVG.forEach(([re,cj,nom,b],i)=>{if(!R.some(n=>re.test(n)))return;hay=true;const es=c=>c&&cj.test(sinTil(c.n||'').toLowerCase().trim()),o=(d.conjuros||[]).find(es)||null,k=JSON.stringify(o);
  if(!INVC[i]||INVC[i].k!==k)INVC[i]={k,e:{...b,...(o||{}),id:'inv'+i,nv:1,al:'Lanzador',conc:false,rit:false,prep:true,inv:nom,mxd:b.mxd}};   // el mismo objeto mientras no cambie la ficha
  for(let j=ls.length;j--;)if(es(ls[j].e))ls.splice(j,1);ls.push({k:'pinv'+i,e:INVC[i].e})});
 if(hay)ls.sort((a,b)=>a.e.nv-b.e.nv||String(a.e.n).localeCompare(b.e.n,'es'))}
const famBPS=t=>/contundent|cortant|perforant/i.test(String(t||'')),famTi=(w,k)=>!w||!k?w:{...w,t:famBPS(w.t)?tdN(k):w.t,...(w.ps?{ps:w.ps.map(p=>famBPS(p.t)?{...p,t:tdN(k)}:p)}:{})};
const famDts=(w,dis)=>famBPS(w.t)||(w.ps||[]).some(p=>famBPS(p.t))?'<div class="atM" role="group" aria-label="Tipo de daño">'+[['','Daño normal'],['necrotico','💀 Necrótico'],['radiante','✨ Radiante']].map(([k,t])=>'<button type="button" data-at="dt" data-k="'+k+'"'+dis+' class="'+((AT.dt||'')===k?'on':'')+'">'+t+'</button>').join('')+'</div>':'';
const famModos=(i,dis)=>[['r','⚔ En lugar de un ataque tuyo','Gasta tu Acción y su Reacción']].concat(i.cad===2?[['b','⚡ Ataque rápido','Gasta tu Acción adicional']]:[]).map(([k,t,s])=>'<button type="button" data-at="fk" data-k="'+k+'"'+dis+' title="'+s+'" class="'+(AT.fam===k?'on':'')+'">'+t+(famAcc(i,k)?' ⚠':'')+'</button>').join('');
const famKF={diablillo:[['rata','🐀 Rata'],['cuervo','🐦‍⬛ Cuervo'],['araña','🕷️ Araña']],quasit:[['murciélago','🦇 Murciélago'],['ciempiés','🐛 Ciempiés'],['sapo','🐸 Sapo']]};
// a quién le llega una acción con salvación: el alcance sale del texto ("a 5 pies")
const famObj=(f,e)=>{const m=/(\d+) pies/.exec(aPies(String(e.desc||''))),al=m?+m[1]:5;return{al,L:S.fichas.filter(g=>masBando(f,g)&&atPies(f,g)<=al)}};
function famHtml(i){const f=ficha(i.id);if(!i.cad||!f)return'';const dis=IV_YA?' disabled':'',own=famOwn(i),su=!!S.cmb&&S.cmb.f===i.id,B=(k,t,c,x)=>'<button type="button" data-iv="'+k+'" data-id="'+i.id+'"'+(c?' class="'+c+'"':'')+(x||'')+dis+'>'+t+'</button>';
 let h='<div class="msF"><b>⚔ Que ataque</b>'+(S.cmb&&own?'<div class="csr">'+B('fr','⚔ En lugar de un ataque tuyo','atT')+(i.cad===2?B('fb','⚡ Ataque rápido','atT'):'')+'</div><small>El primero gasta tu Acción y su Reacción'+(famAcc(i,'r')?' <b>⚠ ya las usaste</b>':'')+(i.cad===2?'; el rápido, tu Adicional'+(famAcc(i,'b')?' <b>⚠ ya la usaste</b>':''):'')+'.</small>':'<small>'+(S.cmb?'Se lo ordenás en '+(modo==='dm'?'el turno de su brujo':'tu turno')+'.':'Con un combate en curso.')+'</small>')+'</div>';
 const inv=((i.d||{}).acciones||[]).some(a=>/^\s*invisibilidad/i.test(a.n||'')),K=famKF[(i.d||{}).kf]||[],fo=((i.d||{}).fo||{}).k||'',P=S.cmb?acDe(f).filter(e=>e.sc&&!e.atq&&e.g==='acciones'):[],us=(i.d||{}).us||{};
 if(inv||K.length||P.length){const ok=modo==='dm'||su||!S.cmb;h+='<div class="msF"><b>💨 En su turno, con su Acción</b>'+(ok?(su&&famAcc(i,'a')?'<small>⚠ Ya usó su Acción.</small>':'')+'<div class="csr">'+(inv&&S.cmb?B('fi','👻 Invisible'):'')+K.map(([k,t])=>B('ff',t+(fo===k?' ✔':''),fo===k?'on':'',' data-k="'+k+'"')).join('')+(fo?B('ff','↩ Su forma','',' data-k=""'):'')+'</div>'+
   P.map(e=>{const o=famObj(f,e),n=e.uso||e.n;return '<div class="csr"><span>'+esc(e.n)+' <small>('+CJNOM[e.sc]+' CD '+e.cd+(e.fr==='d'?us[n]?', ⚠ ya la usó hoy':', '+(e.mx||1)+' por día':'')+')</small></span>'+(o.L.length?o.L.map(g=>B('fs','a '+esc(g.nombre),'',' data-k="'+esc(e.n)+'" data-q="'+esc(g.id)+'"')).join(''):'<small>No hay enemigos a '+valTxt(o.al)+'.</small>')+(e.fr==='d'&&us[n]?B('fu','↩ Devolver','',' data-k="'+esc(n)+'"'):'')+'</div>'}).join(''):'<small>'+[inv?'Invisibilidad':'',K.length?'cambio de forma':'',...P.map(e=>esc(e.n))].filter(Boolean).join(', ')+': cuando le toque.</small>')+'</div>'}
 return h}
async function famClic(k,b,i){const f=ficha(i.id);if(!f||IV_YA)return;
 if(k==='fr'||k==='fb'){const o=ficha(MEF),ob=o&&o.id!==f.id&&masBando(f,o)?o.id:null;if(mtK())mtCerrar();if(SBK)sbCerrar();if(REG_ON)$('bReg').click();MEPL=false;await atAbrir(f.id,ob,null,k[1]);mtPintar();return}
 if(k==='fo'||k==='fn'){if(await ivHacer('fam_poder',{p:{id:i.id,k:'ojos',on:k==='fo'}},k==='fo'?'👁 Ves por los ojos de '+i.n+(famLibre(i)?'.':' hasta tu próximo turno.'):'👁 Dejaste de mirar.')&&k==='fo'&&ficha(i.id))centrarEn(ficha(i.id));return}
 if(k==='fi'){await ivHacer('fam_poder',{p:{id:i.id,k:'invis'}},'👻 '+i.n+' se volvió invisible hasta que ataque.');EXK=null;ver(true);return}
 if(k==='ff'){await ivHacer('fam_poder',{p:{id:i.id,k:'forma',f:b.dataset.k}},b.dataset.k?'🎭 '+i.n+' tomó forma de '+b.dataset.k+'.':'🎭 '+i.n+' volvió a su forma.');return}
 if(k==='fu'){await ivHacer('fam_poder',{p:{id:i.id,k:'uso',n:b.dataset.k,on:false}},'↩ Devuelto.');return}
 if(k==='fs'){const e=acDe(f).find(z=>z.n===b.dataset.k);if(!e)return;IV_YA=true;pintarIv();let ok=false;try{ok=await acLanzar(f,e,{obj:[b.dataset.q]});if(ok&&e.fr==='d')await sb.rpc('fam_poder',{p:{id:i.id,k:'uso',n:e.uso||e.n}})}finally{IV_YA=false}
  if(ok&&S.cmb&&S.cmb.f===i.id&&!famAcc(i,'a'))await accMarcar(S.cmb.id,'a');IVS='';await ver(true);iniCargar(true);pintarIv()}}
// 🛡 el cartel: recibió daño y el brujo puede gastar la Reacción
function famRes(){const L=TV||!S.cmb?[]:IVL.filter(i=>i.res&&(i.yo||modo==='dm')),dis=IV_YA?' disabled':'',k=L.map(i=>i.id+i.res.ts).join();if(k&&k!==FAMVI)try{navigator.vibrate&&navigator.vibrate([90,50,90])}catch(e){}FAMVI=k;
 return L.map(i=>{const r=i.res,m=Math.floor(r.d/2),q=' data-f="'+esc(i.id)+'"'+dis;return '<div class="opF"><div>🛡 <b>'+esc(i.n)+'</b> recibió <b>'+r.d+'</b> de daño'+(r.a<=0?' y queda en 0':'')+'. ¿'+(modo==='dm'?'Su brujo gasta':'Gastás')+' la Reacción para que lo resista? Recibiría '+m+' y quedaría en <b>'+(r.h-m)+'</b>.'+(r.x?'':' <small>(si el golpe fue mayor, preguntale al DM)</small>')+' <small>No sirve si ya resistía ese tipo de daño.'+(modo==='dm'?' ⏳ Lo decide su jugador.':'')+'</small></div><div class="atM"><button type="button" class="atT" data-zn="fr" data-on="1"'+q+'>🛡 Que lo resista</button><button type="button" data-zn="fr"'+q+'>No</button></div></div>'}).join('')}
/* el cuadro 👻: las que tengo, su perfil y qué hacer con ellas */
function pintarIv(){const b=$('ivBox');if(!b)return;b.hidden=!IVL.length;const f=ficha(sel),L=[...IVL].sort((x,y)=>(y.id===(f&&f.id))-(x.id===(f&&f.id))),dis=IV_YA?' disabled':'',B=(k,i,t,c)=>'<button type="button" data-iv="'+k+'" data-id="'+i.id+'"'+(c?' class="'+c+'"':'')+dis+'>'+t+'</button> ',ab=new Set([...b.querySelectorAll('details[open][data-id]')].map(d=>d.dataset.id));
 const h=L.map(i=>{const g=ficha(i.id),du=S.fichas.find(x=>x.tipo==='pj'&&x.jugador===i.pj),jin=i.mon&&S.fichas.find(x=>x.tipo==='pj'&&x.jugador===i.mon),cerca=i.d&&i.d.mo&&g&&!i.mon?S.fichas.filter(x=>x.tipo==='pj'&&x.jugador&&!fichaTapada(x)&&mnDist(x,g)<=1):[];
  return '<div class="ivF"><div><b>'+esc(i.em+' '+i.n)+'</b> ❤ '+i.hp+'/'+i.mx+' <small>'+esc(i.cj)+(modo==='dm'&&du?' · de '+esc(du.nombre):'')+(jin?' · 🐎 la monta '+esc(jin.nombre):'')+'</small></div><div class="trow">'+
   (g?B('ir',i,'🎯 Ver'):i.ma?'':B('pon',i,'📍 Poner en el mapa','atT'))+(i.mon?B('baja',i,'🐎 Bajarse'):cerca.map(x=>'<button type="button" data-iv="mon" data-id="'+i.id+'" data-q="'+esc(x.id)+'"'+dis+'>🐎 Montar'+(x.jugador===S.yo?'':' a '+esc(x.nombre))+'</button> ').join(''))+
   (i.gu&&i.ma?B('gua',i,'🎒 Guardarlo'):'')+B('fin',i,IVARM===i.id?'¿Seguro? Tocá otra vez':'✖ Despedir',IVARM===i.id?'arm':'')+'</div>'+
   (i.ma?'':'<small>'+(i.gu?'Está en su bolsillo o quedó en otro mapa: vuelve con una Acción, a '+valTxt(30)+' o menos.':'No está en este mapa.')+'</small>')+
   famHtml(i)+famOjos(i)+'<details data-id="'+i.id+'"'+(ab.has(i.id)?' open':'')+'><summary>📖 Perfil</summary>'+bloque({id:i.id,nombre:i.n,tipo:'Invocada',rareza:'comun',imagen:i.img||'',datos:i.d||{},revelado:{}},{})+'</details></div>'}).join('');
 const d=$('ivIn');if(d._h!==h){d._h=h;d.innerHTML=h}}
async function ivHacer(fn,p,ok){if(IV_YA)return;IV_YA=true;pintarIv();pintarZn();let r;try{r=await sb.rpc(fn,p)}catch(e){r={error:e}}IV_YA=false;if(r.error)avisoMapa('⚠ '+(r.error.message||r.error));else{avisoMapa(ok);try{rtPing('tablero');rtPing('combate')}catch(e){}}
 IVS='';await ver(true);iniCargar(true);pintarIv();pintarZn();return !r.error}
$('ivBox').addEventListener('click',e=>{const b=e.target.closest('[data-iv]');if(!b||b.disabled)return;const k=b.dataset.iv,i=IVD[b.dataset.id];if(!i)return;
 if(k[0]==='f'&&k!=='fin'){famClic(k,b,i);return}
 if(k==='ir'){const f=ficha(i.id);if(f){sel=MEF=f.id;pintarFichas();pintarHl();centrarEn(f)}return}
 if(k==='pon'){const c=miPJ()||centroVista(),T={talla:tallaDe((i.d||{}).tamano),rot:0,a:0,b:0},ok=znLugares(T,c,modo==='dm'?25:6);if(!ok.size){avisoMapa('No hay un lugar libre cerca.');return}
  if(REG_ON)$('bReg').click();if(SBK)sbCerrar();if(MTK)mtCerrar();ZNM={pon:i.id,n:i.n,T,ok};dibujarAlcance();pintarZn();return}
 if(k==='gua'){ivHacer('invocada_quitar',{p_id:i.id,p_guardar:true},'🎒 '+i.n+' se fue a su bolsillo. Volver a traerlo es una Acción.');return}
 if(k==='mon'){ivHacer('invocada_montar',{p_id:i.id,p_quien:b.dataset.q},'🐎 Montado: van juntos, a la velocidad de '+i.n+'.');return}
 if(k==='baja'){ivHacer('invocada_montar',{p_id:i.id,p_quien:null},'🐎 Se bajó.');return}
 if(k==='fin'){if(IVARM!==i.id){IVARM=i.id;pintarIv();setTimeout(()=>{if(IVARM===i.id){IVARM='';pintarIv()}},5000);return}IVARM='';ivHacer('invocada_quitar',{p_id:i.id},'👻 '+i.n+' se fue.')}});
async function ivPonTap(w){const z=ZNM;let c=anclaDeCentro(w.x,w.y,z.T);if(!z.ok.has(c.a+','+c.b))c=znToca(z.T,z.ok,celdaEn(w.x,w.y));ZNM=null;dibujarAlcance();pintarZn();if(!c){estado('👻 No se puso.');return}
 await ivHacer('invocada_poner',{p_id:z.pon,p_a:c.a,p_b:c.b},'👻 '+z.n+' está en el mapa.')}

/* cartel: 🐾 ¿la movés? y 🪝 ¿cuánto lo atraés? */
function pintarZn(){const o=$('znOv');if(!o)return;let h='';
 if(!TV&&ZON){const dis=ZN_YA?' disabled':'',nm=(id,n)=>esc((ficha(id)||{}).nombre||n||'?');
  h+=(ZON.em||[]).map(e=>{const mio=modo!=='dm'||!e.j,q=' data-id="'+e.id+'"'+dis,P=[];for(let p=5;p<=e.n;p+=5)P.push(p);
   return '<div class="opF"><div>'+(e.h?'🪝':'🫸')+' <b>'+esc(e.c||'')+'</b>: ¿cuánto '+(modo==='dm'?(e.h?'atrae ':'aleja ')+'<b>'+nm(e.fa,e.na)+'</b>':e.h?'atraés':'alejás')+' a <b>'+nm(e.fo,e.no)+'</b>?'+(mio?'':' <small>⏳ Lo decide su jugador.</small>')+'</div><div class="atM">'+P.map(p=>'<button type="button" class="atT" data-zn="em" data-p="'+p+'"'+q+'>'+valTxt(p)+'</button>').join('')+'<button type="button" data-zn="em" data-p="0"'+q+'>No moverlo</button></div></div>'}).join('');
  if(ZNM&&ZNM.ef){const g=EF.find(g=>g.id===ZNM.ef);h+='<div class="opF"><div>🔁 '+(ZNM.mv?'Tocá adónde va':'Tocá hacia dónde apunta')+' <b>'+esc(g?g.n:'')+'</b>.</div><div class="atM"><button type="button" data-zn="can">Cancelar</button></div></div>'}
  else if(ZNM&&ZNM.pon){h+='<div class="opF"><div>👻 Tocá una casilla naranja para poner a <b>'+esc(ZNM.n)+'</b>.</div><div class="atM"><button type="button" data-zn="can">Cancelar</button></div></div>'}
  else if(ZNM){const f=ficha(ZNM.id);h+='<div class="opF"><div>🐾 Tocá una casilla naranja para mover a <b>'+esc(f?f.nombre:'')+'</b>.</div><div class="atM"><button type="button" data-zn="can">Cancelar</button></div></div>'}
  else if(S.cmb)EF.forEach(g=>{const z=znDe(g);if(!z||!z.mio||!z.p)return;if(z.z!=='man'){h+=znPreg2(g,z,dis);return}if(z.mv<5||!ficha(z.f)||ZNNO===String(z.g).split('|')[0]+z.f)return;
   h+='<div class="opF"><div>🐾 ¿Movés a <b>'+nm(z.f)+'</b>? <small>Hasta '+valTxt(z.mv)+' en este turno.</small></div><div class="atM"><button type="button" class="atT" data-zn="mov" data-f="'+esc(z.f)+'"'+dis+'>🐾 Moverla</button><button type="button" data-zn="no" data-f="'+esc(z.f)+'"'+dis+'>Ahora no</button></div></div>'})}
 {const r=famRes();h=r+h;o.classList.toggle('fr',!!r)}
 const v=!!h&&$('opOv').hidden;o.hidden=!v;if(h===ZNSIG)return;ZNSIG=h;o.innerHTML=h;const k=(ZON&&ZON.em||[]).map(e=>e.id).join();if(k&&k!==ZNVI)try{navigator.vibrate&&navigator.vibrate([70,40,70])}catch(e){}ZNVI=k}
['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>$('znOv').addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
$('znOv').addEventListener('click',async ev=>{const b=ev.target.closest('[data-zn]');if(!b||b.disabled||ZN_YA)return;const k=b.dataset.zn;
 if(k==='can'){ZNM=null;dibujarAlcance();pintarZn();return}
 if(k==='fr'){const i=IVD[b.dataset.f],on=!!b.dataset.on;if(i)ivHacer('fam_resiste',{p_id:i.id,p_on:on},on?'🛡 '+i.n+' resistió el golpe (usaste la Reacción).':'👌 El golpe queda como estaba.');return}
 if(k==='mov'){const f=ficha(b.dataset.f);if(f)znMover(f);return}
 if(k==='ar'){znAreaMover(b.dataset.id);return}if(k==='rep'){znRepite(b.dataset.id);return}
 if(k==='ata'||k==='no2'){const g=EF.find(g=>+g.id===+b.dataset.id),z=g&&znDe(g);if(!z)return;ZNNO=String(z.g).split('|')[0]+'e'+g.id;pintarZn();if(k==='ata')znCarta(z,g.n);return}
 if(k==='no'){const g=EF.find(g=>(znDe(g)||{}).f===b.dataset.f);ZNNO=String((znDe(g)||{}).g).split('|')[0]+b.dataset.f;pintarZn();estado('🐾 Si cambiás de idea en este turno, tocá su ficha.');return}
 if(k==='em'){ZN_YA=true;pintarZn();const id=+b.dataset.id,p=+b.dataset.p,x=(ZON.em||[]).find(e=>+e.id===id);let r;try{r=await sb.rpc('empuje_hacer',{p_id:id,p_pies:p})}catch(e){r={error:e}}ZN_YA=false;
  if(r.error){avisoMapa('⚠ '+(r.error.message||r.error));ver(true);pintarZn();return}
  if(ZON)ZON.em=(ZON.em||[]).filter(e=>+e.id!==id);const d=r.data||{},n=(d.p|0)*5;pintarZn();
  if(p)avisoMapa((x&&!x.h?'🫸 ':'🪝 ')+(d.n||'')+(n?' se movió '+valTxt(n)+'.':' no se pudo mover: hay algo en el medio.')+(n&&n<p?' Se frenó antes.':'')+(d.esp?' '+d.esp:''));
  znGolpes();csPing();if(HIST_OK)cargarLog();ver(true)}});
// avisa que puede haber daño para confirmar
function znGolpes(){atPing();if(modo==='dm')setTimeout(geCargar,250)}
const znHay=()=>EF.some(g=>(znDe(g)||{}).m);
// el DM confirmó que pegó: abre la pregunta de cuánto atraer. La marca viaja en la nota del ataque
const znNota=R=>R.tira&&ZN_OK?'🪝 Si pega: atrae '+R.tira.n+' pies'+(R.tira.t<6?' (hasta '+TALLAS[R.tira.t-1]+')':''):'';
async function znTira(fa,fo,n,nota){const m=/🪝 Si pega: atrae (\d+) pies(?: \(hasta ([^)]+)\))?/.exec(nota||'');if(!m||!ZN_OK||modo!=='dm')return;
 const r=await sb.rpc('empuje_abrir',{p_fa:(g=>g?znDe(g).f:fa)(EF.find(g=>{const z=znDe(g);return z&&z.z==='arm'&&z.fa===fa&&z.f&&cjIgual(g.n,n)})),p_fo:fo,p_n:n||'',p_pies:+m[1],p_hacia:true,p_max:m[2]?Math.max(1,TALLAS.indexOf(m[2])+1):6});if(r.error){avisoAt(r.error.message);return}
 if(r.data==null)avisoAt('🪝 No se lo puede atraer (ya está al lado, es muy grande o cayó).');else{try{rtPing('tablero')}catch(e){}ver(true)}}
/* ---------- 🗺 tanda 2 (setup_conjuros_mapa2.sql): empujar, mover el área o repetir sin gastar, fichas que atacan y espíritus que agarran ----------
   arm: ficha desde la que se ataca · rep: repite el daño al mismo objetivo · dan: área que pega sin salvación. ZNM.ef = área que se está moviendo o apuntando · CJT.el = elemento elegido */
const zn2=()=>!!ZON&&+ZON.v>=2,znFic=e=>{const R=LECTOR.lee(e);return R.fic||(R.arm?{t:R.arm.t||3,L:R.arm.al||5,mv:R.arm.v,em:R.arm.em}:null)};
const znYa=(F,e,k)=>EF.find(g=>{const z=znDe(g);return z&&z.z===k&&z.fa===F.f.id&&cjIgual(g.n,e.n)})||null;
const znArmaF=(F,e)=>{const g=znYa(F,e,'arm'),z=g&&znDe(g);return z&&ficha(z.f)||null};   // la ficha del arma ya puesta
const znDura=e=>!!e.conc||/ronda|asalto|minuto|hora|round|minute|hour/i.test(String(e.du||''));
const znBando=(f,g)=>(f.tipo==='criatura')===(g.tipo==='criatura');
// desde dónde pega: avisa si el objetivo no está a 5 pies del arma
function znLejos(F,e,o){if(znK(F,e)!=='arm')return '';const f=CJT.mp?{...znTk(F),a:CJT.mp.a,b:CJT.mp.b,al:0}:znArmaF(F,e);if(!f)return '';const A=LECTOR.lee(e).arm,d=atPies(f,o),l=A.al||5;return d>l?'⚠ Está a '+valTxt(d)+' de '+({Arma:'el arma',Mano:'la mano',Enredadera:'la enredadera'}[A.n]||'el espíritu')+' (llega a '+valTxt(l)+')':''}
function znCaja2(F,e,k){const R=LECTOR.lee(e);let h='';
 if(!zn2()){if(ZN_OK&&modo==='dm'&&(R.emp||R.re||R.rep||R.arm||R.dan||R.elem||R.dif))h='<small class="cjnot">Para que este conjuro funcione completo en el mapa corré setup_conjuros_mapa2.sql.</small>';return h}
 if(R.emp)h+='<small class="cjnot">'+(R.emp.h?'🪝 A quien falle lo atrae '+valTxt(R.emp.n)+' hacia '+(F.pj?'vos':esc(F.nom)):'🫸 A quien falle lo empuja '+valTxt(R.emp.n))+(R.emp.h?'':R.emp.ln?' en la dirección de la línea':' lejos de '+(F.pj?'vos':esc(F.nom)))+' cuando el DM aplica.</small>';
 if(R.dif&&!R.esp)h+='<small class="cjnot">🌿 El suelo queda como terreno difícil'+(R.dif==='e'?' para los enemigos':'')+'.</small>';
 if(R.cu){const d=grCu(F,e);h+='<small class="cjnot">💚 A los de tu bando que estén adentro, entren o terminen su turno ahí los cura <b>'+esc(cjExprTxt(d))+'</b> en vez de lastimarlos.</small>'}
 if(R.re)h+='<small class="cjnot">🔁 '+(R.re.k==='i'?'Al empezar cada turno tuyo se aleja sola '+valTxt(R.re.v)+'.':'Después '+(R.re.k==='m'?'cuando te movés en tu turno':'en cada turno, con '+(R.re.k==='b'?'la Acción adicional':'la Acción')+',')+' te pregunta si '+(R.re.pg?'la apuntás para otro lado':'la movés hasta '+valTxt(R.re.v))+'. No gasta otro espacio.')+'</small>';
 if(k==='dan')h+='<div class="csb">🔥 <b>Lastima sin salvación</b><br><small>Al aparecer'+[R.e?', al entrar':'',R.i?', al empezar el turno adentro':'',R.f?', al terminar el turno adentro':''].join('')+': una vez por turno a cada uno. El daño le llega al DM para confirmar.</small></div>';
 if(R.rep&&R.at)h+='<small class="cjnot">🔁 En tus turnos siguientes podés repetir '+esc(R.rep.g?R.rep.g.c.map(c=>c.n+'d'+c.c).join('+'):'el daño')+' con la Acción adicional, sin tirar ataque.</small>';
 if(k==='rep'){const o=ficha([...CJT.ob][0]),d=znDados(F,e);h+='<div class="csb">🎯 <b>'+(o?esc(o.nombre)+' <small>📏 '+valTxt(atPies(F.f,o))+'</small>':'👉 Tocá en el mapa a quién le quema')+'</b><br><small>Recibe el daño sin salvación. Después salva: si falla y no suelta el objeto queda con desventaja hasta que pase su turno. En tus turnos siguientes podés repetirlo con la Acción adicional.</small><div class="csr">💥 <input type="text" data-cjs="dmg" maxlength="24" value="'+esc(CJT.dmg!=null?CJT.dmg:d?d.x:'')+'" aria-label="Dados de daño">'+(d&&d.dt?'<small>'+esc(d.dt)+'</small>':'')+'</div></div>'}
 if(k==='arm'){const a=znArmaF(F,e);h+='<div class="csb">'+R.arm.em+' <b>'+(CJT.mp?'✔ Lugar elegido: ahora tocá a quién ataca':a?'Ya está en el mapa: tocá a quién ataca':'👉 Tocá en el mapa dónde aparece')+'</b><br><small>Ataca a quien esté a '+valTxt(R.arm.al||5)+' de la ficha. En tus turnos siguientes '+(R.arm.v?'te pregunta si la movés hasta '+valTxt(R.arm.v)+' y ':'')+'podés volver a atacar con la Acción adicional, sin gastar.</small>'+(CJT.mp?' <button type="button" data-cj="mpno">↩ Otro lugar</button>':'')+(a&&!CJT.mp?'<br><small>Para repetir usá ⚔ Atacar otra vez.</small>':'')+'</div>'}
 return h}
const cjExprTxt=d=>d?Object.entries(d.dd).map(([c,n])=>n+'d'+c).join('+')+(d.dm?'+'+d.dm:''):'';
// la cura de Conjurar celestial al nivel con que se lanza
function grCu(F,e){const g=LECTOR.lee(e).cu;if(!g)return null;const dd={},x=Math.max(0,cjNvL(F,e)-(+e.nv||0)),m=/(\d+)d(\d+)/.exec(LECTOR.lee(e).sup||'');g.c.forEach(c=>dd[c.c]=(dd[c.c]||0)+c.n);if(x&&m)dd[m[2]]=(dd[m[2]]||0)+x*m[1];return{dd,dm:Math.max(0,g.fijo+(g.mod?F.mod||0:0))}}
// lo que le falta saber al servidor de un conjuro recién lanzado. ef = id del área (o null)
async function znExtra(F,e,ef,g,conc){const R=LECTOR.lee(e);if(!zn2()||!(R.emp||ef&&(R.dif&&znDura(e)||R.re||R.cu||R.da)))return;
 const p={n:String(e.n).slice(0,40),fa:F.f.id,ef:ef||null,ang:g?g.ang:0,cn:!!conc,nv:cjNvL(F,e)};if(R.emp)p.emp=R.emp;
 if(ef){if(R.dif)p.d=R.dif;if(R.re){p.mk=R.re.k;p.mv=R.re.v;if(R.re.pg)p.pg=true}if(R.cu){p.cu=grCu(F,e);p.l='e'}if(R.da)p.da={dd:Object.fromEntries(R.da.c.map(c=>[c.c,c.n])),dt:R.da.c[0].t}
  if(!R.re&&!R.dif&&!R.cu&&!R.da)p.ef=null}
 let r;try{r=await sb.rpc('conjuro_extra',{p})}catch(z){r={error:z}}if(r.error)avisoMapa('⚠ '+(r.error.message||r.error));else{try{rtPing('tablero')}catch(z){}ver(true)}}
// después de lanzar uno sin área: pone el arma, deja el rayo atado o anota el empujón
async function znTras(F,e,T,conc,cs){const k=znK(F,e),R=LECTOR.lee(e);if(!zn2()||!F.f)return '';let p=null;const b={fa:F.f.id,n:String(e.n).slice(0,40),nv:cjNvL(F,e),cn:!!conc};
 if(k==='arm'){const a=znArmaF(F,e),q=CJT.mp||a&&{a:a.a,b:a.b};if(q)p={...b,k:'arm',a:q.a,b:q.b,t:R.arm.t||3,em:R.arm.em,nom:(R.arm.n+' de '+F.nom).slice(0,40),L:5,mk:'b',mv:R.arm.v}}
 else if(R.rep&&R.at&&T.length&&R.rep.g)p={...b,k:'rep',to:T[0].id,dd:Object.fromEntries(R.rep.g.c.map(c=>[c.c,c.n])),dm:R.rep.g.fijo||0,dt:R.rep.g.c[0].t,al:R.rep.al||60,mk:'b'};
 else if(cs&&R.emp){await znExtra(F,e,null,null,conc);return ''}
 if(!p)return '';let r;try{r=await sb.rpc('conjuro_zona',{p})}catch(z){r={error:z}}if(r.error)return ' ⚠ '+(r.error.message||r.error);CJT.mp=null;try{rtPing('tablero')}catch(z){}ver(true);dibujarAlcance();return ''}
// 🔥 Calentar metal: el daño va sin salvación y queda para repetir
async function znRepLanza(F,e){const o=ficha([...CJT.ob][0]),d=znDados(F,e),R=LECTOR.lee(e);if(!o){avisoMapa('🎯 Primero tocá en el mapa a quién le lanzás «'+e.n+'».');return}if(!d){avisoMapa('⚠ No entiendo los dados: escribilos como 2d8.');return}
 const conc=e.conc&&S.cmb&&CONC_OK===true&&(F.pj||F.c);if(conc&&!concPermiso(e.n,cjYaConc(F)))return;if(!await contraPaso(F,e))return;CJT.ocu=true;cjPintar(true);let t='';
 try{let r;try{r=await sb.rpc('conjuro_zona',{p:{fa:F.f.id,n:String(e.n).slice(0,40),k:'rep',to:o.id,dd:d.dd,dm:d.dm,dt:d.dt,nv:cjNvL(F,e),cn:!!conc,al:R.rep.al||60,mk:'b',ya:true,...(R.rep.sal?{sc:R.sc,cd:F.cd}:{})}})}catch(z){r={error:z}}
  if(r.error){avisoMapa('⚠ '+(r.error.message||r.error));return}
  CJT.ob.clear();marcarAfec();t=await cjTrasLanzar(F,e);if(conc&&await concFijarT(String(e.n).slice(0,40),cjRondas(e.du),F.pj?null:F.c.id))t+=' 🧠'}
 finally{CJT.ocu=false}
 znGolpes();csPing();csCargar();ver(true);cjPintar(true);avisoMapa('🔁 '+e.n+' sobre '+o.nombre+'.'+(S.cmb?' El DM confirma el daño.':'')+t)}
/* mover o apuntar un área propia */
function znGasta(z){const x=INI.d&&S.cmb&&INI.k===S.cmb.ronda+"|"+S.cmb.id&&INI.d.l.find(q=>q.c===S.cmb.id);return !!x&&(z.mk==='a'||z.mk==='b')&&!!(x.acc&&x.acc[z.mk])}
function znPaga(z){if(z.mk!=='a'&&z.mk!=='b'||!S.cmb)return;const f=ficha(z.fa),c=f&&cmbIdDe(f),x=INI.d&&INI.d.l.find(q=>String(q.c)===String(c));if(x&&String(S.cmb.id)===String(c)&&!(x.acc||{})[z.mk])accMarcar(x.c,z.mk)}
function znAreaMover(id){const g=EF.find(g=>+g.id===+id),z=g&&znDe(g);if(!z||!z.p)return;if(REG_ON)$('bReg').click();if(MTK)mtCerrar();if(SBK)sbCerrar();GIR=null;ZNM={ef:g.id,mv:+z.mv||0};dibujarAlcance();pintarZn()}
async function znAreaTap(w){const g=EF.find(g=>g.id===ZNM.ef),z=g&&znDe(g);if(!z){ZNM=null;pintarZn();return}
 const E=efGeom(g),u=S.size,oc=celdaEn(E.x,E.y),p={p_ef:g.id,p_xs:(E.x-OX())/u,p_ys:(E.y-OY())/u};
 if(ZNM.mv){const o=origenEn(w),nc=celdaEn(o.x,o.y),fl=E.v&&E.v.h==null?altFi(nc):null,z=E.v?fl&&fl.al>0?nivelF(fl):elevC(nc.a,nc.b)+E.v.z-elevC(oc.a,oc.b):0,d=Math.hypot(o.x-E.x,o.y-E.y,(E.v?z-E.v.z:0)*pxFt())/pxFt();if(E.v)p.p_v={...E.v,z};if(d>ZNM.mv+2.5){avisoMapa('🔁 Ahí no llega: son '+valTxt(Math.round(d/5)*5)+' y se mueve hasta '+valTxt(ZNM.mv)+'.');return}p.p_xs=(o.x-OX())/u;p.p_ys=(o.y-OY())/u}
 else{const an=Math.atan2(w.y-E.y,w.x-E.x),q=Math.PI/12,n=Math.round(an/q);p.p_ang=Math.abs(an-n*q)<.087?n*q:an;if(E.v&&E.v.h==null)p.p_v={...E.v,i:+altMira(E,E.v.z,w,ficha(z.fa)).toFixed(4)}}
 if(ZN_YA)return;ZN_YA=true;ZNM=null;dibujarAlcance();pintarZn();let r;try{r=await sb.rpc('conjuro_area_mover',p)}catch(e){r={error:e}}ZN_YA=false;
 if(r.error){avisoMapa('⚠ '+(r.error.message||r.error));pintarZn();return}
 znPaga(z);avisoMapa('🔁 '+g.n+(p.p_ang!=null?' cambió de dirección.':' se movió.'));znGolpes();csPing();await ver(true);csCargar()}
async function znRepite(id){const g=EF.find(g=>+g.id===+id),z=g&&znDe(g);if(!z||ZN_YA)return;ZN_YA=true;pintarZn();let r;try{r=await sb.rpc('conjuro_repite',{p_ef:g.id})}catch(e){r={error:e}}ZN_YA=false;
 if(r.error){avisoMapa('⚠ '+(r.error.message||r.error));pintarZn();return}
 znPaga(z);const d=r.data||{};avisoMapa('🔁 '+g.n+': '+d.t+(z.dt?' de '+z.dt:'')+' a '+d.n+'.'+(modo==='dm'?'':' El DM lo confirma.'));znGolpes();csPing();await ver(true);csCargar()}
// abre la carta del conjuro para atacar con la ficha que ya está puesta
function znCarta(z,n){if(modo==='dm')CJT.who=z.fa;if(modo==='dm')sel=z.fa;if(mtOn()){if(mtK()!=='mag')mtAbrir('mag')}else if(!REG_ON)$('bReg').click();
 const ab=()=>{const F=cjFuente(),x=F&&F.lista.find(x=>cjIgual(x.e.n,n));if(x)cjAbrir(x.k);return !!x};if(!ab())setTimeout(ab,700)}
// preguntas del turno para lo que ya está en el mapa
function znPreg2(g,z,dis){const q=' data-id="'+g.id+'"'+dis,no='<button type="button" data-zn="no2"'+q+'>Ahora no</button>',K=String(z.g).split('|')[0]+'e'+g.id,ac=z.mk==='a'?' <small>(Acción)</small>':z.mk==='b'?' <small>(Acción adicional)</small>':'';if(ZNNO===K||znGasta(z))return '';
 if(z.z==='rep'){const o=ficha(z.f);if(!o||esMuerta(o))return '';return '<div class="opF"><div>🔁 <b>'+esc(g.n)+'</b> sobre <b>'+esc(o.nombre)+'</b>: ¿repetís '+esc(znDD(z))+'?'+ac+'</div><div class="atM"><button type="button" class="atT" data-zn="rep"'+q+'>💥 Repetir</button>'+no+'</div></div>'}
 if(z.z==='arm')return '<div class="opF"><div>⚔ <b>'+esc(g.n)+'</b>: ¿la movés o atacás desde donde está?'+ac+'</div><div class="atM">'+(z.mv>=5?'<button type="button" class="atT" data-zn="mov" data-f="'+esc(z.f)+'"'+dis+'>🔁 Mover '+valTxt(z.mv)+'</button>':'')+'<button type="button" data-zn="ata"'+q+'>⚔ Atacar</button>'+no+'</div></div>';
 if(z.mv||z.mk==='b')return '<div class="opF"><div>🔁 ¿'+(z.mv?'Movés':'Cambiás la dirección de')+' <b>'+esc(g.n)+'</b>?'+(z.mv?' <small>Hasta '+valTxt(z.mv)+'.</small>':'')+ac+'</div><div class="atM"><button type="button" class="atT" data-zn="ar"'+q+'>🔁 '+(z.mv?'Mover':'Apuntar')+'</button>'+no+'</div></div>';
 return ''}
const znEfTxt=z=>({esp:'🌵 Lastima por cada '+valTxt(5)+' que se recorren adentro'+(z.d?' · terreno difícil':''),nube:'⛈ Debajo puede caer un rayo por turno',man:z.es?'🌪 Agarra de a uno':'🐾 Una vez por turno a cada enemigo cerca',arm:'⚔ Se ataca desde esa ficha',rep:'🔁 '+znDD(z)+' por turno al mismo objetivo',dan:'🔥 Lastima sin salvación, una vez por turno'})[z.z]||(z.d?'🌿 Terreno difícil'+(z.d==='e'?' para los enemigos':''):'');
const znEfBtn=(x,z)=>z&&z.p&&!ZN_YA&&S.cmb&&(z.z==='rep'?'<button data-a="rep" data-id="'+x.id+'">💥 Repetir</button>':z.z==='area'||z.z==='dan'?'<button data-a="mov" data-id="'+x.id+'">🔁 '+(+z.mv?'Mover':'Apuntar')+'</button>':'')||'';
// 🫸 después de ✔ Aplicar
async function znEmpuja(id,L){if(!zn2()||!(L||[]).some(x=>x.ok===false))return;const r=await sb.rpc('conjuro_empujar',{p_ev:id});if(r.error){avisoAt('🫸 '+r.error.message);return}
 const M=(r.data||[]);if(!M.length)return;avisoMapa('🫸 '+M.map(m=>m.n+(m.p?' '+valTxt(m.p*5):' no se pudo mover')+(m.esp?' · '+m.esp:'')).join(' · '));znGolpes();if(HIST_OK)cargarLog();csPing()}

/* ---------- visibilidad por ficha: oculta para todos o para ciertos jugadores (solo DM) ---------- */
// f.vis=false -> nadie la ve; f.oc = ids de personajes que NO la ven (aunque sea visible para el resto). Lo oculto no sale del servidor.
function marcaVis(f){return(ajDe(f)?'✏ ':'')+(f.al>0?'🪽'+f.al+' ':f.ra?'🪽 ':'')+marcaVis0(f)}
function marcaVis0(f){if(modo!=='jug'&&f.sg!=null)return(f.vis===false?'🙈':'')+'🥷'+f.sg+' ';
 if(f.vis===false)return '🙈 ';
 if(modo==='dm'&&f.oc&&f.oc.length){const t=PJS.length;return '👁 '+(t?Math.max(0,t-f.oc.length)+'/'+t+' ':'')}
 return ''}
// vista previa del DM ("Ver como un jugador"): también esconde lo que ese jugador no ve
const ocultaPrev=f=>f.vis===false||!!(PREV_J&&f.oc&&f.oc.includes(PREV_J));
// ¿se esconde esta ficha en ESTA pantalla? DM con vista previa: niebla/sombra y ocultas; jugador con sombras: lo que sus PJ no tienen a la vista (el servidor ya filtró; esto acompaña al moverse)
const fichaTapada=f=>f.cas?false:modo==='jug'?(!S.tvg&&sombraOn()&&!(f.jugador&&f.jugador===S.yo&&!TV)&&!fichaALaVista(f)):(NB_PREV&&(fogOcultaFicha(f)||ocultaPrev(f)));
// 📺 en la tele: quién falta descubrirla y el botón para darla por descubierta
var TELE_OK=false,TELK='',TELN=0;
async function telePintar(f,on){const b=$('visTele');if(!b)return;const si=f&&TELE_OK&&!(f.tipo==='pj'&&f.jugador)&&!(ivDe(f)&&ivDe(f).p);b.hidden=!si;if(!si){TELK='';return}
 const n=++TELN,k=f.id;if(TELK!==k){TELK=k;b.innerHTML='<small>📺 Mirando qué muestra la tele…</small>'}
 let r;try{r=await sb.rpc('tablero_tele',on==null?{p_id:k}:{p_id:k,p_on:on})}catch(e){r={error:{message:String(e.message||e)}}}if(n!==TELN||TELK!==k)return;
 if(r.error){b.innerHTML='<small>📺 '+esc(r.error.message)+'</small>';return}if(on!=null){try{rtPing('tablero')}catch(e){}}
 const d=r.data||{},q=d.q||[];b.innerHTML='<span>📺 '+(f.vis===false?'Está oculta: no sale en la tele.':d.f?'La diste por descubierta: sale en la tele cuando alguien la ve.':q.length?'No sale en la tele. Falta que la '+(q.length>1?'vean ':'vea ')+esc(q.join(', '))+'.':'Ya la descubrieron todos: sale en la tele cuando alguien la ve.')+'</span>'+
  (d.f?'<button data-tel="0">↩ Deshacer</button>':q.length&&f.vis!==false?'<button data-tel="1">📺 Mostrar en la tele</button>':'')}
$('visTele').addEventListener('click',e=>{const b=e.target.closest('[data-tel]'),f=ficha(sel);if(!b||!f)return;b.disabled=true;telePintar(f,b.dataset.tel==='1')});
$('visBox').addEventListener('toggle',()=>{if($('visBox').open)telePintar(ficha(sel))});
function pintarVis(){const b=$('visBox');if(!b||modo!=='dm')return;const f=ficha(sel);
 if(!f||!VIS_OK){b.hidden=true;return}
 b.hidden=false;
 const nad=f.vis===false,alg=!nad&&(f.oc.length>0||VISFORCE===f.id),
  lista=PJS.length?PJS:S.fichas.filter(x=>x.tipo==='pj'&&x.jugador).map(x=>({id:x.jugador,nombre:x.nombre})),
  sig=[f.id,f.nombre,nad,alg,f.oc.join(','),lista.map(p=>p.id+p.nombre).join(','),f.sg,MU_OK].join('|');
 if(sig===visSig)return;visSig=sig;if(b.open)setTimeout(()=>telePintar(ficha(sel)),600);   // después de guardar el cambio
 $('visSgR').style.display=MU_OK?'':'none';$('visSg').checked=f.sg!=null;$('visCd').disabled=f.sg==null;if(f.sg!=null)$('visCd').value=f.sg;
 $('visNom').textContent=f.nombre;
 b.querySelectorAll('input[name=visM]').forEach(r=>{r.checked=r.value===(nad?'nadie':alg?'algunos':'todos')});
 $('visJug').innerHTML=alg?(lista.map(p=>'<label><input type="checkbox" style="width:auto;margin:0" data-j="'+esc(p.id)+'"'+(f.oc.includes(p.id)?' checked':'')+'> '+esc(p.nombre)+'</label>').join('')||'<small><i>No hay jugadores.</i></small>')+'<small style="flex-basis:100%">Tildá a los que NO la ven.</small>':''}
$('visBox').onchange=e=>{const f=ficha(sel);if(!f)return;const t=e.target;
 if(t.matches('input[name=visM]')){
  if(t.value==='todos'){f.vis=true;f.oc=[];VISFORCE=null}
  else if(t.value==='nadie'){f.vis=false;VISFORCE=null}
  else{f.vis=true;VISFORCE=f.id}}
 else if(t.matches('input[data-j]')){const j=t.dataset.j;f.oc=t.checked?Array.from(new Set(f.oc.concat(j))):f.oc.filter(x=>x!==j);f.vis=true}
 else if(t.id==='visSg'||t.id==='visCd'){f.sg=$('visSg').checked?clamp(parseInt($('visCd').value)||15,1,40):null;visSig='';pintarVis();pintarFichas();persistirF([f]);
  estado(f.sg!=null?'🥷 '+f.nombre+' está escondida (CD '+f.sg+'): solo la ven los jugadores cuya Percepción pasiva llegue a '+f.sg+(S.som?' y que la tengan a la vista.':'.'):f.nombre+' ya no está escondida.');return}
 else return;
 pintarFichas();persistirF([f]);
 estado(f.vis===false?f.nombre+' quedó oculta para todos los jugadores.':f.oc.length?f.nombre+': la ocultás a '+f.oc.length+' jugador'+(f.oc.length==1?'':'es')+'.':f.nombre+' la ven todos.');
 if(t.matches('input[name=visM]')&&t.value!=='algunos')cmbVisSync([f],t.value==='todos')};
$('bVisRev').onclick=()=>{const f=elegida();if(!f)return;f.vis=true;f.oc=[];f.sg=null;VISFORCE=null;pintarFichas();persistirF([f]);estado(f.nombre+' revelada a todos los jugadores.');cmbVisSync([f],true)};
// regla de medición: se arrastra de una celda a otra y muestra celdas y pies (solo en tu pantalla)
function dibujarRegla(){const g=$('reg');if(!g)return;
 if(!RG){if(g.firstChild)g.innerHTML='';return}
 const p0=centroCelda(RG.a0,RG.b0),p1=centroCelda(RG.a1,RG.b1),d=distancia({a:RG.a0,b:RG.b0},{a:RG.a1,b:RG.b1}),k=V.k||1;
 const t=d+' celda'+(d==1?'':'s')+' · '+fmt(d);
 g.innerHTML='<line x1="'+p0.x+'" y1="'+p0.y+'" x2="'+p1.x+'" y2="'+p1.y+'" stroke="#ffd54a" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"/>'+
  '<circle cx="'+p0.x+'" cy="'+p0.y+'" r="'+(6/k)+'" fill="#ffd54a" stroke="#000" stroke-width="1" vector-effect="non-scaling-stroke"/>'+
  '<circle cx="'+p1.x+'" cy="'+p1.y+'" r="'+(6/k)+'" fill="#ffd54a" stroke="#000" stroke-width="1" vector-effect="non-scaling-stroke"/>'+
  (d>0?'<text x="'+((p0.x+p1.x)/2)+'" y="'+((p0.y+p1.y)/2-10/k)+'" text-anchor="middle" font-size="'+(15/k)+'" font-weight="bold" font-family="Tahoma,Verdana,sans-serif" fill="#fff" stroke="#000" stroke-width="'+(4/k)+'" paint-order="stroke" stroke-linejoin="round">'+t+'</text>':'')}
function vertsCelda(a,b){const s=S.size,c=centroLocal(a,b),p=[];
 if(S.forma==='hex'){const off=S.orient==='punta'?30:0;for(let i=0;i<6;i++){const t=(60*i-off)*Math.PI/180;p.push([c.x+s*Math.cos(t),c.y+s*Math.sin(t)])}}
 else{const h=s/2;p.push([c.x-h,c.y-h],[c.x+h,c.y-h],[c.x+h,c.y+h],[c.x-h,c.y+h])}
 return p}
// contorno exterior de un grupo de celdas: solo las aristas que no comparte con otra celda del grupo
function contorno(cs){const m=new Map(),K=p=>Math.round(p[0]*100)+','+Math.round(p[1]*100);
 cs.forEach(c=>{const v=vertsCelda(c.a,c.b);for(let i=0;i<v.length;i++){const p=v[i],q=v[(i+1)%v.length],k1=K(p),k2=K(q),k=k1<k2?k1+'|'+k2:k2+'|'+k1,e=m.get(k);if(e)e.n++;else m.set(k,{p,q,n:1})}});
 let d='';m.forEach(e=>{if(e.n===1)d+='M'+e.p[0].toFixed(1)+' '+e.p[1].toFixed(1)+'L'+e.q[0].toFixed(1)+' '+e.q[1].toFixed(1)});return d}
function pathCeldas(cs){return cs.map(c=>'M'+poligono(c.a,c.b).split(' ').join('L')+'Z').join('')}
function setHl(id,cs){const f=$(id+'f'),c=$(id+'c');if(!f||!c)return;const ok=cs&&cs.length;f.setAttribute('d',ok?pathCeldas(cs):'');c.setAttribute('d',ok?contorno(cs):'')}
function pintarHl(){pintarSel();if(!$('hsf'))return;const f=ficha(sel);setHl('hs',f?huella(f):null);dibujarAlcance();pintarCmb();if(REG_ON)cjPintar();pintarMenu()}
// c = celda ancla de destino; con la ficha f se muestra toda su huella ahí
function mostrarHh(c,f){setHl('hh',c?(f?huella({...f,a:c.a,b:c.b,talla:f.talla,rot:f.rot}):[c]):null)}
// tamaño del círculo de la ficha, según lo que ocupa
function anchoFicha(f){const s=S.size,t=f.talla,hex=S.forma==='hex';
 if(t<=3)return(hex?R3*s:s)*.9*(t===1?.5:t===2?.85:1);
 if(!hex)return s*(t-2)*.9;
 return s*2*Math.sqrt(huella(f).length*2.598/Math.PI)*.86}
// las fichas grandes muestran las celdas que ocupan (contorno y relleno suave del color de su tipo)
function dibujarHuellas(){const g=$('hue');if(!g)return;let h='';
 S.fichas.forEach(f=>{if(f.talla<4)return;
  if(fichaTapada(f))return;
  const cs=huella(f),col=COL[f.tipo]||'#888';
  h+='<g opacity="'+(esMuerta(f)?.35:f.vis===false?.5:1)+'"><path d="'+pathCeldas(cs)+'" fill="'+col+'" fill-opacity=".16" stroke="none"/><path d="'+contorno(cs)+'" fill="none" stroke="'+col+'" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></g>'});
 g.innerHTML=h}
function tallaDe(t){const a=String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 return /^dimin|^tiny/.test(a)?1:/^peque|^small/.test(a)?2:/^median|^medium/.test(a)?3:/^grande|^large/.test(a)?4:/^enorm|^huge/.test(a)?5:/^gargant|^gigant/.test(a)?6:3}
// distancia desde el borde de la ficha (la celda suya más cercana) hasta una celda
function distFicha(f,c){let m=1e9;huella(f).forEach(h=>{const d=distancia(h,c);if(d<m)m=d});return m}
function choqueTxt(f){const mi=new Set(huella(f).map(c=>c.a+','+c.b)),ot=S.fichas.filter(g=>g.id!==f.id&&!znF(g)&&!znF(f)&&!ivJunto(f,g)&&!(f.talla===1&&g.talla===1)&&!esMuerta(f)&&!esMuerta(g)&&!fichaTapada(g)&&huella(g).some(c=>mi.has(c.a+','+c.b)));
 return ot.length?' ⚠ Comparte espacio con '+ot.map(g=>g.nombre).join(', ')+'.':''}
function syncTam(){const s=$('tamSel');if(!s)return;const f=ficha(sel),hex=S.forma==='hex';
 s.value=f?String(f.talla):'';
 $('tamInfo').textContent=f?TALLAS[f.talla-1]+': ocupa '+(hex?INFO_T.hex:INFO_T.cuad)[f.talla-1]+'.':'Tocá una ficha para cambiarle el tamaño.';
 $('bRot').style.display=(f&&hex&&f.talla===4)?'':'none'}
// combate atado al tablero (setup_tablero19): ficha del turno (también criaturas), criaturas en 0 PG y PJ caídos
function esTurno(f){const c=S.cmb;return !!c&&((!!c.f&&f.id===c.f)||(c.tipo==='pj'&&f.tipo==='pj'&&!!f.jugador&&f.jugador===c.jugador))}
function esMuerta(f){const c=S.cmb;return !!c&&f.tipo!=='pj'&&Array.isArray(c.m)&&c.m.includes(f.id)}
function esCaido(f){const c=S.cmb;return !!c&&f.tipo==='pj'&&Array.isArray(c.k)&&c.k.includes(f.jugador)}
function esSangra(f){const c=S.cmb;if(!c||esMuerta(f)||esCaido(f))return false;return f.tipo==='pj'?Array.isArray(c.sk)&&c.sk.includes(f.jugador):Array.isArray(c.sg)&&c.sg.includes(f.id)}   // setup_tablero21: con la mitad de la vida o menos
// escriben solo si cambió (y no cierran un desplegable abierto)
function poneT(el,t){if(el.textContent!==t)el.textContent=t}
function poneH(el,h){if(el._h!==h){el._h=h;el.innerHTML=h}}
// 💀 un cuerpo nunca tapa a quien está de pie: va siempre atrás y, si alguien lo pisa y lo cubriría entero, asoma chiquito por una esquina
// (así se lo puede seguir tocando). Es solo el dibujo: la ficha no cambia de casilla. Devuelve id -> {x,y,w}
function cuerposBajo(){const R=new Map(),M=S.fichas.filter(f=>esMuerta(f)&&!fichaTapada(f));if(!M.length)return R;
 const V=S.fichas.filter(f=>!esMuerta(f)&&!znF(f)&&!fichaTapada(f)).map(f=>({f,c:posFicha(f),r:anchoFicha(f)/2})),n=new Map(),E=[[-1,-1],[-1,1],[1,1]];
 M.forEach(m=>{const c=posFicha(m),r=anchoFicha(m)/2,v=V.find(v=>Math.hypot(v.c.x-c.x,v.c.y-c.y)+r<=v.r*1.35);if(!v)return;
  const i=n.get(v.f.id)|0,e=E[i%3];n.set(v.f.id,i+1);R.set(m.id,{x:v.c.x+e[0]*v.r*.8,y:v.c.y+e[1]*v.r*.8,w:Math.min(r*2,Math.max(v.r*.9,S.size*.4))})});return R}
function pintarFichas(){
 const box=$('fichasEl'),vivas=new Set(),nb=nbAlDia(),CB=cuerposBajo();   // primero la niebla: el alcance se dibuja solo en lo destapado
 S.fichas.forEach(f=>{vivas.add(f.id);let el=elF(f.id);
  if(!el){el=document.createElement('div');el.className='ficha';el.dataset.id=f.id;
   el.innerHTML='<span class="em"></span><span class="nm"></span>';box.appendChild(el);
   if(!primera&&modo==='jug'){el.classList.add('nuevo');setTimeout(()=>el.classList.remove('nuevo'),2200)}}   // destello al aparecer (revelada o fuera de la niebla)
  const cb=CB.get(f.id),c=cb||posFicha(f),w=cb?cb.w:anchoFicha(f);el.classList.toggle('pisada',!!cb);
  el.style.left=c.x+'px';el.style.top=c.y+'px';el.style.width=w+'px';el.style.height=w+'px';
  el.style.setProperty('--c',COL[f.tipo]||'#888');
  const em=el.firstChild,nm=el.lastChild,si=!!S.sil&&S.sil.includes(f.id);poneT(em,si?'👻':f.em);el.classList.toggle('silu',si);em.style.fontSize=(w*.55)+'px';
  poneT(nm,(esMuerta(f)?levDe(f)?'⏳ ':'💀 ':esCaido(f)?'💔 ':esSangra(f)?'🩸 ':'')+marcaVis(f)+f.nombre);el.classList.toggle('turnoF',esTurno(f));el.classList.toggle('muerta',esMuerta(f));el.classList.toggle('caido',esCaido(f));el.classList.toggle('sangra',esSangra(f));el.style.setProperty('--w',w+'px');nm.style.fontSize=Math.max(9,S.size*.22)+'px';
  el.classList.toggle('sel',f.id===sel);el.style.visibility=fichaTapada(f)?'hidden':'';el.classList.toggle('afec',AFEC.has(f.id));el.classList.toggle('oculta',f.vis===false);el.classList.toggle('parcial',f.vis!==false&&!!(f.oc&&f.oc.length));el.classList.toggle('mia',modo==='jug'&&puedeMover(f));estIcoEl(el,f);hpbEl(el,f);
  // foto del retrato o de la criatura (si no carga, se queda el emoji)
  if(el._img!==f.imagen){el._img=f.imagen;el.classList.remove('conimg');el.style.backgroundImage='';
   if(f.imagen){const im=new Image(),u=f.imagen;im.onload=()=>{if(el._img===u){el.style.backgroundImage="url('"+u.replace(/'/g,'%27')+"')";el.classList.add('conimg')}};im.src=u}}});
 [...box.children].forEach(el=>{if(!vivas.has(el.dataset.id))el.remove()});pintarPrevSel();dibujarHuellas();syncTam();if(CAMINANDO)alcFuera();else dibujarAlcance();pintarCmb();recalcArea();recalcEf();nieblaAlDia(nb);pintarMenu();if(typeof segMira==='function'){segMira();miniLuego()}}
// si se movió un PJ que mira o una ficha con luz, se rehace la sombra al toque (sin esperar al servidor)
let NBVK='';function nieblaAlDia(nb){if(!S.som){if(nb)dibujarNiebla();return}const k=(sombraOn()?obsVista().map(o=>o.a+','+o.b+','+o.vo+','+o.h+(o.s?'s':'')).join(';')+tvK():'')+'|'+luzSig()+'|'+S.fichas.filter(f=>f.al>0).map(f=>f.id+f.al).join();if(k!==NBVK){NBVK=k;dibujarNiebla()}}
function syncUI(){
 $('bForma').textContent=S.forma==='hex'?'⬡ Hexágonos (tocá para cuadrados)':'▦ Cuadrados (tocá para hexágonos)';
 $('bOri').style.display=S.forma==='hex'?'':'none';
 $('bOri').textContent=S.orient==='punta'?'△ Punta arriba (girar)':'▭ Lado plano arriba (girar)';
 $('verC').checked=S.ver;$('colC').value=S.color;$('sizeR').value=S.size;$('alR').value=Math.round(S.alpha*100);
 $('oxR').value=S.ox;$('oyR').value=S.oy;$('sizeL').textContent=S.size+' px = 5 pies';
 $('bAct').textContent=S.activo?'⬛ Ocultar a los jugadores':'📺 Mostrar a los jugadores';
 $('live').textContent=S.activo?'📺 Los jugadores están viendo el tablero.':'⬛ Los jugadores NO ven el tablero todavía.';
 $('jugMueve').checked=!!S.mover;$('xpRow').style.display=XP_OK?'':'none';$('xpOn').checked=S.xp!==false;$('xp1L').style.display=VU_OK&&S.xp!==false?'':'none';$('xp1On').checked=!!S.xp1;$('frRow').hidden=!FR_OK;$('frOn').checked=S.fre!==false;$('opRow').hidden=!OPO;$('opOn').checked=S.oport!==false;$('pasRow').hidden=!PAS_OK;$('pasA').checked=!!(S.pas&&S.pas.a);$('pasP').checked=!!(S.pas&&S.pas.p)}

/* ---------- guardado: local, o en la base si dirige el DM ---------- */
let tmG;function guardarLocal(){clearTimeout(tmG);tmG=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify({forma:S.forma,orient:S.orient,size:S.size,ox:S.ox,oy:S.oy,ver:S.ver,color:S.color,alpha:S.alpha,cw:S.cw,ch:S.ch,ex:S.ex,ey:S.ey,fit:S.fit,bg:S.bg,bgc:(S.bgc||[]).filter(c=>/^https?:/.test(c.u||'')),fichas:S.fichas,agr:S.agr,nb:S.nb.map(c=>({a:c.a,b:c.b,v:c.v})),mu:S.mu,som:!!S.som,luz:S.luz||'dia',vista:S.vista||null,memf:S.memf!==false,vg:!!S.vg,sop:S.sop||100,mem:S.mem!==false,mg:S.mg!==false,exl:[...MEMJ].map(k=>k.split(',').map(Number)),rev:[...MEMR].map(k=>k.split(',').map(Number))}))}catch(e){}},300)}
const ocupado=()=>pend>0||!!tmC;
/* ---------- historial de movimientos ---------- */
// los formatos se arman una sola vez: con toLocale… cada renglón del historial costaba casi 1 ms, y son más de 100 en cada movimiento
const FHH=new Intl.DateTimeFormat('es-AR',{hour:'2-digit',minute:'2-digit'}),FHD=new Intl.DateTimeFormat('es-AR',{day:'2-digit',month:'2-digit'});
function fechaHora(t){const d=new Date(t);if(isNaN(d))return '';const hh=FHH.format(d);
 return d.toDateString()===new Date().toDateString()?hh:FHD.format(d)+' '+hh}
// 🎲 las tiradas de la mesa (dados.js) se mezclan con los movimientos, por hora; casilla #histDad (localStorage valdoriaHistDad)
let HISTDAD=true;try{HISTDAD=localStorage.getItem('valdoriaHistDad')!=='0'}catch(e){}
const histMesa=()=>typeof DMESA!=='undefined'&&DMESA.ok===true;
function pintarHist(){
 const fila=h=>h.ty==='hab'?'<div class="hl">📣 <b>'+esc(h.p)+'</b> lanzó <b>'+esc(h.n)+'</b> ('+valTxt(h.c)+') <small>'+fechaHora(h.t)+'</small></div>':'<div class="hl">'+(ICO[h.ty]||'⚪')+' <b>'+esc(h.n)+'</b> ('+h.a0+','+h.b0+') → ('+h.a1+','+h.b1+') · '+h.c+' celda'+(h.c==1?'':'s')+' · '+fmt(h.c)+(h.p?' · '+esc(h.p):'')+' <small>'+fechaHora(h.t)+'</small></div>';
 const filaD=x=>'<div class="hl hd">🎲 '+DMESA.texto(x)+' <small>'+fechaHora(+x.ts)+'</small></div>';
 const md=histMesa(),D=md&&HISTDAD?(DMESA.l||[]).map(x=>({d:x,ms:+x.ts||0})):[];
 const L=HIST.map(h=>({h,ms:Date.parse(h.t)||0})).concat(D).sort((a,b)=>b.ms-a.ms),R=L.map(o=>o.d?filaD(o.d):fila(o.h));
 const sinSql=modo==='dm'&&!HIST_OK?'<i>Para guardar el historial corré setup_tablero3.sql en Supabase.</i>':'';
 $('histDadL').hidden=!md;$('histDad').checked=HISTDAD;
 $('histUlt').innerHTML=sinSql+(L.length?R.slice(0,5).join(''):sinSql?'':'<i>Todavía no hubo movimientos'+(D.length||!md||!HISTDAD?'':' ni tiradas')+'.</i>');
 {const u=$('histUlt').querySelector('.hl');$('histUlt1').textContent=u?'· '+u.textContent.slice(0,70):''}
 $('histN').textContent=L.length;$('histTodo').innerHTML=R.join('')}
$('histDad').onchange=e=>{HISTDAD=e.target.checked;try{localStorage.setItem('valdoriaHistDad',HISTDAD?'1':'0')}catch(x){}pintarHist()};
function guardarLog(){try{localStorage.setItem(KEYLOG,JSON.stringify(HIST.slice(0,100)))}catch(e){}}
function cargarLog(){if(!TV)cadaTanto('log',5000,bajarLog)}
async function bajarLog(){const r=await sb.rpc('tablero_log');if(r.error||!Array.isArray(r.data))return;HIST=r.data;pintarHist()}
$('bHistBorrar').onclick=()=>{
 if(!HIST.length){aviso('El historial ya está vacío.',true);return}
 if(!confirm('¿Borrar todo el historial de movimientos ('+HIST.length+')?'))return;
 aviso('',true);
 if(modo==='dm')op(sb.from('tablero_log').delete().neq('id',0)).then(()=>{HIST=[];pintarHist()});
 else{HIST=[];guardarLog();pintarHist()}};

// corre una operación contra la base: avisa si falla, pide refrescar y le avisa a los demás que cambió algo
async function op(p,resync){pend++;let rs=!!resync;
 try{const r=await p;if(r&&r.error){aviso(r.error.message);rs=true}}catch(e){aviso(String(e.message||e));rs=true}
 finally{pend--}
 if(rs)ver('todo');else rtPing('tablero')}
// solo viaja lo que cambió respecto de lo último que mandó la base (CFGB): así un ajuste nunca pisa la foto, el tamaño o la
// posición de la cuadrícula con datos viejos, por ejemplo si justo se abrió otro mapa
var CFGB=null;
const cfgFila=()=>({forma:S.forma,orient:S.orient,size:S.size,ox:S.ox,oy:S.oy,ver:S.ver,color:S.color,alpha:S.alpha,bg_tipo:S.bg.tipo||'',bg_url:S.bg.url||'',jug_mueven:!!S.mover,activo:!!S.activo,...(AG_OK?{delegado:S.delegado||null}:{}),...(DIM_OK?{ancho:S.cw,alto:S.ch,ex:S.ex|0,ey:S.ey|0,bg_fit:!!S.fit}:{}),...(TV_OK?{tv_cuenta:S.tvc||null,tv_vista:S.tvv||null}:{}),...(XP_OK?{explora:S.xp!==false}:{}),...(VU_OK?{xp1:!!S.xp1}:{}),...(OPO?{oport:S.oport!==false}:{}),...(PAS_OK&&S.pas?{cam_auto:!!S.pas.a,av_peligro:!!S.pas.p}:{})});
function flushCfg(){tmC=null;const n=cfgFila(),d={};for(const k in n)if(!CFGB||JSON.stringify(n[k])!==JSON.stringify(CFGB[k]))d[k]=n[k];
 CFGB=n;if(Object.keys(d).length)op(sb.from('tablero_estado').update({...d,actualizado:new Date().toISOString()}).eq('id',1))}
function persistirCfg(){if(modo==='local')guardarLocal();else if(modo==='dm'){clearTimeout(tmC);tmC=setTimeout(flushCfg,400)}}
const aFila=f=>({id:f.id,tipo:f.tipo,nombre:f.nombre,em:f.em,imagen:f.imagen||'',tam:f.talla>=4?2:1,a:f.a,b:f.b,jugador:f.jugador||null,criatura_id:f.cid||null,visible:f.vis!==false,vel:velDe(f),...(VIS_OK?{ocultar_a:f.oc||[]}:{}),...(TALLA_OK?{talla:f.talla,rot:f.rot}:{}),...(MU_OK?{sigilo:f.sg==null?null:f.sg}:{}),...(LUZ_OK?{luz_b:f.lb|0,luz_t:f.lt|0,vo:f.vx==null?null:f.vx}:{}),...(ALT_OK?{alt:f.al|0}:{}),...(VU_OK?{vuela:f.vux==null?null:f.vux}:{}),...(RAS_OK?{raso:!!f.ra&&!(f.al>0)}:{})});
function persistirF(lista){if(modo==='local')guardarLocal();else if(modo==='dm'&&lista.length)op(sb.from('tablero_fichas').upsert(lista.map(aFila)))}
function moverRemoto(f,c0,d){
 const h={id:'t'+Date.now(),t:new Date().toISOString(),n:f.nombre,ty:f.tipo,p:modo==='local'?'':'DM',a0:c0.a,b0:c0.b,a1:f.a,b1:f.b,c:d};
 if(modo==='local'){guardarLocal();HIST.unshift(h);HIST=HIST.slice(0,100);guardarLog();pintarHist()}
 else if(modo==='dm'){
  op(sb.rpc('tablero_mover',{p_id:f.id,p_a:f.a,p_b:f.b})).then(()=>{if(HIST_OK)cargarLog();if(znHay())znGolpes()});memDesdeDM(f);
  if(HIST_OK){HIST.unshift(h);pintarHist()}}
 else op(sb.rpc('tablero_mover',{p_id:f.id,p_a:f.a,p_b:f.b})).then(()=>{if(HIST_OK)cargarLog();ver(true);trPaso(f)})}
function todo(g){medidas();const m=$('mundo');m.style.width=S.W+'px';m.style.height=S.H+'px';pintarDim();dibujarGrid();pintarCapas();pintarFichas();syncUI();if(g!==false)persistirCfg()}
// cambia forma u orientación sin que las fichas salten de lugar: pasan de celda vieja a celda nueva según su posición real
function cambiarGrid(fn){
 if((S.agr.length||S.nb.length||S.mu.length)&&!confirm('Cambiar la forma o la orientación reubica los agregados y la niebla, y las coberturas quedan en todos los lados de su celda.'+(S.mu.length?' Las paredes, puertas y ventanas ('+S.mu.length+') se BORRAN: hay que volver a dibujarlas.':'')+' ¿Seguir?'))return;
 if(S.mu.length){setMu([]);dibujarMuros();if(modo==='dm')op(sb.rpc('tablero_muros_limpiar'))}
 if(MEMJ.size||MEMR.size||MEMP.size){MEMJ=new Set();MEMR=new Set();MEMP=new Map();MEMQ=new Set();if(modo==='dm'&&MEM_OK)op(sb.rpc('tablero_memoria_limpiar'))}
 const antes=S.fichas.map(f=>({f,c:centroFicha(f)})),antesAg=S.agr.map(g=>{if(!esObj(g))return{g,c:centroCelda(g.a,g.b)};const cs=huellaObj(g);let x=0,y=0;cs.forEach(h=>{const p=centroCelda(h.a,h.b);x+=p.x;y+=p.y});return{g,c:{x:x/cs.length,y:y/cs.length}}}),antesNb=S.nb.map(c=>({c,p:centroCelda(c.a,c.b)}));
 const W0=S.W,H0=S.H,ex0=(S.ex|0)*colW(),ey0=(S.ey|0)*rowH();
 fn();
 // el mapa conserva su tamaño en píxeles: se recalcula cuántas celdas entran con la forma nueva
 S.ex=clamp(Math.round(ex0/colW()),-EXX,EXX);S.ey=clamp(Math.round(ey0/rowH()),-EXX,EXX);
 if(S.cw!=null){S.cw=clamp(Math.round((W0-padW())/colW()),4,DIMX);S.ch=clamp(Math.round((H0-padH())/rowH()),4,DIMX)}
 antes.forEach(o=>{const c=anclaDeCentro(o.c.x,o.c.y,o.f);o.f.a=c.a;o.f.b=c.b});
 if(antesAg.length){const vistos=new Set();S.agr=[];antesAg.forEach(o=>{const c=esObj(o.g)?anclaDeCentro(o.c.x,o.c.y,{talla:o.g.z||3,rot:o.g.r||0}):celdaEn(o.c.x,o.c.y),k=c.a+','+c.b+','+o.g.t;if(vistos.has(k))return;vistos.add(k);S.agr.push({...o.g,a:c.a,b:c.b,l:esCob(o.g.t)?todosLados():o.g.t==='luz'?o.g.l|0:0})})}
 if(antesNb.length){const m=new Map();antesNb.forEach(o=>{const c=celdaEn(o.p.x,o.p.y),k=c.a+','+c.b;if(!m.has(k))m.set(k,{a:c.a,b:c.b,v:o.c.v,ok:true})});setNb([...m.values()])}
 AG_LADOS=1;undoLimpiar();todo();persistirF(S.fichas);pintarAgr();if(antesNb.length)enviarNb();
 if(antesAg.length){if(modo==='dm')op(sb.rpc('tablero_agr_reemplazar',{p_items:S.agr.map(agFila)}))}}

/* ---------- vista: zoom y arrastre del mapa ---------- */
const rect=()=>$('vista').getBoundingClientRect();
const aMundo=(cx,cy)=>{const r=rect();return{x:(cx-r.left-V.x)/V.k,y:(cy-r.top-V.y)/V.k}};
// la capa de la placa de video (will-change) solo mientras se mueve o se hace zoom: quieta, el navegador dibuja solo lo que se ve
// a su tamaño real (si queda siempre, en el celular un mapa grande con fotos agota la memoria gráfica y la página se rompe)
var MUNT=null,ZOOMT=null,VKA=0;   // ZOOMT = se está haciendo zoom · VKA = escala del último dibujo
function aplicarV(){const m=$('mundo');m.style.transform='translate('+V.x+'px,'+V.y+'px) scale('+V.k+')';
 // Haciendo zoom tampoco: la capa se queda con la escala vieja (al alejar es enorme) y agranda de a pasos, o sea que se redibujaba el mapa entero en cada paso.
 // Por lo mismo mientras dura (ZOOMT) la cuadrícula ajusta su grosor de a saltos y queda justa al terminar: tocarla obliga a repintar todo. La capa queda solo para arrastrar.
 // en mapas gigantes NO: armar la capa de un mapa colosal tarda medio segundo cada vez (el zoom se trababa); como ahí se dibuja solo lo cercano a la pantalla, repintar es barato
 if(V.k!==VKA){VKA=V.k;clearTimeout(ZOOMT);ZOOMT=setTimeout(()=>{ZOOMT=null;gridLuego()},TV?1000:180)}
 if(ZOOMT||celdasTot()>GRANDE_N){m.classList.remove('mov');clearTimeout(MUNT)}else{if(!m.classList.contains('mov'))m.classList.add('mov');clearTimeout(MUNT);MUNT=setTimeout(()=>m.classList.remove('mov'),TV?1300:400)}if(typeof miniLuego==='function')miniLuego();dibujarRegla();if(AREA)document.querySelectorAll('#area .asa').forEach(c=>c.setAttribute('r',13/V.k));if(MOS)mosHandle();gridLuego();if(!TV&&window.TVR)TVR.mira()}
// ---- encuadre ----
// lugar del mapa que no tapa nada: debajo de la tira del turno, arriba de la barra del jugador y al costado de los botones
function libre(){if(TV)return camLibre();const r=rect(),alto=i=>{const e=$(i);return e&&e.offsetHeight?e:null},t=alto('turnoT'),m=alto('mtFi'),b=$('sbar').classList.contains('pleg')?null:$('sbBtns'),z=$('zctl');
 let x=0,w=r.width,y=t?t.getBoundingClientRect().bottom-r.top+4:0,h=r.height-(m?m.offsetHeight+6:alto('apBar')?$('apBar').offsetHeight+6:0);
 if(b&&b.offsetWidth)x=Math.max(0,b.getBoundingClientRect().right-r.left+4);
 if(r.width>600&&z&&z.offsetWidth)w=z.getBoundingClientRect().left-r.left-4;   // en el celular el ancho vale más: ahí los botones quedan encima
 const na=vista.classList.contains('narr')&&!vista.classList.contains('nmin')?$('nrD'):null;   // el narrador: a la derecha, o la mitad de abajo en el celular
 if(na&&na.offsetWidth){if(r.width>600)w=Math.min(w,na.getBoundingClientRect().left-r.left-6);else h=Math.min(h,na.getBoundingClientRect().top-r.top-6)}
 y=Math.min(y,r.height*.4);h=Math.max(h,y+r.height*.3);x=Math.min(x,r.width*.4);w=Math.max(w,x+r.width*.3);
 return{x,y,w:w-x,h:h-y}}
// ENC = {k: cómo quedó la vista, f: quién la encuadró}: mientras nadie la mueva se puede volver a encuadrar sola. VTAM = tamaño del mapa en pantalla para esa vista.
// ENCTO = ya tocó el mapa: desde ahí no se corre solo mientras apunta (salvo el mapa entero cuando aparece o se va la tira del turno).
var ENC=null,VTAM=null,ENCID='',ENCTU='',TIRAT=0,ENCTO=false,ENCB={};
const encK=()=>[V.k,V.x,V.y].map(n=>n.toFixed(4)).join('|'),sinTocar=()=>!!ENC&&ENC.k===encK();
function encHecho(f,pj){const r=rect();VTAM={w:r.width,h:r.height};ENC={k:encK(),f,pj:!!pj}}
// una barra cambió de alto
function encBarra(q,alto){const hay=alto>0,cambio=ENCB[q]!==hay;ENCB[q]=hay;if(G||!sinTocar()||ENCTO&&(ENC.pj||!cambio))return;ENC.f()}
// el mapa entero
function encajar(){const r=rect();if(!r.width)return;const L=libre();V.k=clamp(Math.min(L.w/S.W,L.h/S.H),MIN_K,MAX_K);V.x=L.x+(L.w-S.W*V.k)/2;V.y=L.y+(L.h-S.H*V.k)/2;aplicarV();encHecho(encajar)}
// centra un punto del mapa en el lugar libre; con 'borde' no deja a la vista más vacío del necesario
function centrarP(p,L,borde){V.x=L.x+L.w/2-p.x*V.k;V.y=L.y+L.h/2-p.y*V.k;
 if(borde){const m=14,q=(v,a,l,t)=>t<=l-2*m?a+(l-t)/2:clamp(v,a+l-m-t,a+m);V.x=q(V.x,L.x,L.w,S.W*V.k);V.y=q(V.y,L.y,L.h,S.H*V.k)}
 aplicarV()}
const DEDO=44,encPJ=()=>{const f=modo==='jug'&&!TV?miPJ():null;return f&&!fichaTapada(f)?f:null};
// al entrar o cambiar de mapa: el jugador arranca viendo a su personaje con casillas cómodas para el dedo; los demás (o si el mapa entero ya se ve bien), todo el mapa
function encuadrar(){const f=encPJ(),r=rect();if(!r.width)return;const L=libre(),k=Math.min(L.w/S.W,L.h/S.H);
 if(!f||colW()*k>=34){encajar();if(ENC)ENC.f=encuadrar;return}
 V.k=clamp(DEDO/colW(),MIN_K,MAX_K);centrarP(centroFicha(f),L,true);encHecho(encuadrar,true)}
// cambió el tamaño de la pantalla: si nadie había movido la vista se encuadra de nuevo; si no, queda lo que se estaba mirando
function reencuadrar(){const r=rect();if(!r.width)return;if(!VTAM||sinTocar()&&!(ENC.pj&&ENCTO)){(ENC?ENC.f:encuadrar)();return}
 V.x+=(r.width-VTAM.w)/2;V.y+=(r.height-VTAM.h)/2;VTAM={w:r.width,h:r.height};aplicarV()}
// jugador, dos veces por segundo: si cambió el mapa o recién pusieron a su personaje, encuadra; si empieza su turno y la ficha quedó fuera de la vista, va hasta ella (una sola vez)
function encMira(){if(TV||modo!=='jug'||G||CAMINANDO||vista.style.display==='none')return;const p=miPJ(),id=(S.bg.url||'')+'|'+(p?p.id:'');
 if(id!==ENCID){const a=ENCID;ENCID=id;if(a&&p&&encPJ()){ENCTO=false;encuadrar();return}}
 const t=S.cmb&&cmbMio()&&!S.deleg?S.cmb.ronda+'|'+S.cmb.id:'';if(t===ENCTU)return;ENCTU=t;if(!t)return;
 const f=turnoF();if(!f||fichaTapada(f))return;const L=libre(),c=centroFicha(f),x=c.x*V.k+V.x,y=c.y*V.k+V.y;
 if(x<L.x||y<L.y||x>L.x+L.w||y>L.y+L.h)centrarEn(f,'⚔ Tu turno: '+f.nombre)}
function zoomEn(cx,cy,f){const r=rect(),w=aMundo(cx,cy);V.k=clamp(V.k*f,MIN_K,MAX_K);V.x=cx-r.left-w.x*V.k;V.y=cy-r.top-w.y*V.k;aplicarV()}

/* ---------- mover fichas ---------- */
// renglón de ayuda: va sobre el mapa y se va solo
var ESTMT=null;
function estado(t){const e=$('estado');e.textContent=t;e.classList.toggle('ver',!!t);clearTimeout(ESTMT);ESTMT=setTimeout(()=>e.classList.remove('ver'),7000)}
const ayuda=()=>modo==='jug'?(S.deleg?'El DM te delegó la mesa: movés todas las fichas visibles (borde dorado) y usás Agregados. Tocá una ficha y después la celda, o arrastrala.':!S.fichas.some(f=>f.tipo==='pj'&&f.jugador===S.yo)?'Tu personaje todavía no está en este mapa: lo pone el DM. Dos dedos o la rueda: zoom; arrastrá el fondo para moverte.'
 :S.mover?(S.cmb&&!autoOn()?'Arrastrá tu ficha (borde dorado) por donde querés pasar, o tocá una celda de al lado. Dos dedos: zoom.':'Tocá tu ficha (borde dorado) y después la celda de destino, o arrastrala por donde quieras pasar. Dos dedos: zoom.'):'El DM mueve las fichas. Dos dedos o la rueda: zoom; arrastrá el fondo para moverte.'):'Tocá una ficha para elegirla y después tocá la celda de destino (o arrastrala). Dos dedos o la rueda del mouse: zoom. Arrastrá el fondo para moverte.';
function mover(f,c){
 if(frAlto()){pintarFichas();return}
 const d=distancia(f,c),box=$('fichasEl');
 if(d===0){sel=f.id;pintarFichas();pintarHl();estado(f.nombre+' sigue en su celda.');return}
 {const ob=objBloquea(f,c);if(ob){estado('🚫 Ahí hay '+ob.i+' '+nomObj(ob)+': bloquea el paso.');pintarFichas();return}}
 const c0={a:f.a,b:f.b},kd=c.a+','+c.b,turnoDe=!!(S.cmb&&S.cmb.tipo==='pj'&&f.jugador&&f.jugador===S.cmb.jugador),limita=modo==='jug'&&!S.deleg&&!!S.cmb;
 let gasto=d*FT;
 if(modo==='jug'&&!S.deleg){   // un jugador no atraviesa paredes ni puertas cerradas (con sombras, tampoco va adonde no ve)
  if(sombraOn()&&(visibles(),!VISC.los.has(kd))){estado('🌑 No ves hasta ahí: hay una pared o una puerta cerrada en el medio.');pintarFichas();return}
  if((S.mu.length||S.agr.length)&&!limita&&!alcance(f,600,null,1,null,null,kd).cost.has(kd)){estado('🧱 No hay paso hasta ahí: hay paredes o puertas cerradas en el medio.');pintarFichas();return}}
 // T7 (setup_movimiento): el jugador camina por el servidor (en combate o con 🚶 Exploración); el DM también con la ficha del turno, así queda anotado lo que gastó
 if(modo!=='local'&&XP_OK&&MV_OK){
  if(CAMINANDO){estado('Esperá: la ficha todavía está caminando.');pintarFichas();return}
  const jug=modo==='jug'&&!S.deleg,enCmb=jug&&!!S.cmb,m=mvDe(f);
  if((jug&&(enCmb||S.xp!==false))||(modo==='dm'&&m)){
   if(jug&&!enCmb&&VU_OK&&S.xp1&&d>1){estado('👣 Exploración de a una casilla: tocá una celda vecina.');pintarFichas();return}
   // ✊ si agarra a alguien: ¿lo arrastra? (fuera de pantalla completa pregunta; adentro usa el botón del banner)
   const AG=VU_OK&&S.cmb&&m?agarradas(f):[];if(AG.length&&!esFs())ARR_ON=confirm('¿Arrastrás a '+AG.map(x=>x.nombre).join(', ')+'?\n\nAceptar: va con vos'+(arrMult(f,AG)>1?' y el movimiento cuesta el doble':'')+'.\nCancelar: lo soltás y deja de estar Agarrado.');
   const AR=AG.length&&ARR_ON?AG:[];
   const VE=m?m.v|0:velEf(f).v,R=movResto(f,VE),A=alcance(f,enCmb?Math.max(0,Math.min(600,R.w)):600,VE,arrMult(f,AR),AR,null,kd),cs=A.cost.get(kd);
   if(enCmb){const GE=genteDe(f,AR),o=huella({...f,a:c.a,b:c.b}).map(h=>GE.get(h.a+','+h.b)).find(z=>z&&z.x);if(o){avisoMapa('🚫 Ahí está '+o.x.nombre+': elegí otra casilla.');pintarFichas();return}}   // nadie termina encima de otro
   if(cs==null&&jug){avisoMapa(enCmb?'🚫 No te alcanza el movimiento: te quedan '+valTxt(R.w)+'.'+(R.corre&&VE?' Tocá ✊ y 🏃 Correr para sumar '+valTxt(VE)+'.':'')+(alcance(f,600,VE,arrMult(f,AR),AR,null,kd).cost.has(kd)?'':' O no hay paso: un enemigo, una pared o un objeto lo cierra.'):'🧱 No hay paso hasta ahí: hay paredes, puertas cerradas u objetos en el medio.');pintarFichas();return}
   if(cs!=null){const cam=caminoA(A,kd);
    if(!cam.length||cam.length>120){estado('🧱 Es muy lejos: andá de a tramos.');pintarFichas();return}
    sel=f.id;caminarRemoto(f,c0,cam,cs,AR,AG.length>AR.length);return}}}
 if(turnoDe||limita){const A=alcance(f),cs=A.cost.get(kd);if(cs!=null)gasto=cs;
  if(limita){const resta=Math.max(0,2*A.V-usado(f));if(cs==null||cs>resta){estado('🚫 No te alcanza el movimiento: te quedan '+valTxt(resta)+' (corriendo).');pintarFichas();return}}}
 if(turnoDe)MOV[f.id]=(MOV[f.id]||0)+gasto;
 box.classList.add('mov');clearTimeout(tG);tG=setTimeout(()=>box.classList.remove('mov'),300);
 f.a=c.a;f.b=c.b;sel=f.id;pintarFichas();pintarHl();moverRemoto(f,c0,d);
 estado(f.nombre+' se movió '+d+' celda'+(d==1?'':'s')+' ('+fmt(d)+').'+choqueTxt(f))}
/* ---------- 👣 ver el camino antes de caminar ---------- */
// El jugador lo dibuja arrastrando su ficha; el camino automático y los avisos de peligro los prende el DM en 📺 Mesa (S.pas {a,p}); quien dirige siempre tiene los dos.
// RUT = {f ficha, a,b de dónde sale, cam [[a,b]…], cor por qué se cortó, t turno, auto}; RH = lo mismo, solo al pasar el mouse
var RUT=null,RH=null,RUTC=null,RUTP=false;
const autoOn=()=>modo!=='jug'||!!(S.pas&&S.pas.a),pelOn=()=>modo!=='jug'||!!(S.pas&&S.pas.p),rutPide=()=>modo==='jug'&&!!S.cmb,rutTu=()=>S.cmb?S.cmb.ronda+'|'+S.cmb.id:'';
const camOn=f=>!!f&&modo!=='local'&&!TV&&PAS_OK&&XP_OK&&MV_OK&&!S.deleg&&!znF(f)&&(modo==='jug'?!!S.cmb||S.xp!==false:!!S.cmb&&!!mvDe(f));
const rutNueva=(f,auto)=>({f:f.id,a:f.a,b:f.b,cam:[],cor:'',t:rutTu(),auto:!!auto}),rutPunta=R=>R.cam.length?{a:R.cam[R.cam.length-1][0],b:R.cam[R.cam.length-1][1]}:{a:R.a,b:R.b};
function rutCtx(f){const m=mvDe(f),AG=S.cmb&&m?agarradas(f):[],AR=ARR_ON?AG:[],VE=m?m.v|0:velEf(f).v;return{AG,AR,VE,w:movResto(f,VE).w,mult:arrMult(f,AR),P:pasador(f,arrMult(f,AR),AR)}}
// suma una casilla vecina; devuelve '' o por qué no se puede
function rutPaso(R,f,X,a,b){const t=rutPunta(R),jug=modo==='jug',c=centroCelda(a,b);
 if(R.cam.length>=120)return '👣 Es muy largo: andá de a tramos';if(c.x<0||c.y<0||c.x>S.W||c.y>S.H||Math.abs(a)>500||Math.abs(b)>500)return 'Hasta ahí llega el mapa';
 if(jug&&!S.cmb&&S.xp1&&R.cam.length)return '👣 Exploración de a una casilla';
 if(jug&&sombraOn()&&(visibles(),!VISC.los.has(a+','+b)))return '🌑 No ves hasta ahí';
 if(X.P.paso(t.a,t.b,a-t.a,b-t.b)<0)return X.P.por(t.a,t.b,a-t.a,b-t.b);R.cam.push([a,b]);return ''}
// lleva la punta hasta una casilla: volver por donde vino borra; las salteadas se completan en línea recta; si algo la corta, ahí queda
function rutHasta(R,f,X,c){const t=rutPunta(R);if(t.a===c.a&&t.b===c.b)return;const antes=R.cam.slice(),cor=R.cor,n=distancia(t,c),p=centroCelda(t.a,t.b),q=centroCelda(c.a,c.b);
 for(let i=1;i<=n;i++){const k=i/n,z=i===n?c:celdaEn(p.x+(q.x-p.x)*k+1e-4,p.y+(q.y-p.y)*k+2e-4),u=rutPunta(R);if(z.a===u.a&&z.b===u.b)continue;
  const j=R.cam.findIndex(x=>x[0]===z.a&&x[1]===z.b);if(z.a===R.a&&z.b===R.b){R.cam=[];R.cor='';continue}if(j>=0){R.cam.length=j+1;R.cor='';continue}
  const no=distancia(u,z)!==1?'🚫 No hay paso':rutPaso(R,f,X,z.a,z.b);if(no){if(cor&&R.cam.length>=antes.length)R.cam=antes;R.cor=no;return}}
 R.cor=''}
// cuentas del camino: costo de cada paso, si le alcanza y si puede quedarse donde termina
function rutCuenta(R,f,X){let a=R.a,b=R.b,n=0;const L=[];for(let i=0;i<R.cam.length;i++){const[x,y]=R.cam[i],p=X.P.paso(a,b,x-a,y-b);if(p<0){R.cor=X.P.por(a,b,x-a,y-b);R.cam.length=i;break}
  n+=p;L.push({a:x,b:y,c:n,d:X.P.dob(a,b,x-a,y-b)});a=x;b=y}
 const jc=rutPide(),q=jc&&L.length?X.P.quien(a,b):null;return{L,n,lim:S.cmb?X.w:null,falta:S.cmb?Math.max(0,n-X.w):0,q,mal:!L.length||jc&&(n>X.w||!!q)}}
// ⚠ lo que se ve y puede lastimar: op = quién le puede pegar si da ese paso; cel = en qué entra
function opPuede(f){if(!f||!opOn()||!S.cmb||OPO.r)return [];
 return S.fichas.filter(x=>x.id!==f.id&&(x.tipo==='criatura')!==(f.tipo==='criatura')&&!fichaTapada(x)&&!esMuerta(x)&&!esCaido(x)&&cmbEsta(x)&&!(mnDist(x,f)<=2&&(v=>v&&v[1]&&v[1]!=='s')(visDe(f,x)))&&!(estF(x)||[]).some(e=>e&&ETINC_OP.includes(e.k)))}
function rutPel(f,AR){const O=mvDe(f)?opPuede(f).filter(x=>!AR.includes(x)):[],cer=new Map(),ce=(x,a,b)=>{const k=x.id+'|'+a+','+b;let v=cer.get(k);if(v===undefined)cer.set(k,v=mnDist(x,{...f,a,b})<=1);return v},Z=[],off=offsets(f.talla,f.rot);
 EF.forEach(g=>{const z=znDe(g),s=g.sg||{},fi=efFi(g);if(!(s.e||s.i||s.f||z&&z.m)||fi&&(fi===f||!auVa(s.l,fi,f)))return;Z.push({n:'🔥 '+g.n,s:new Set(celdasEf(efGeom(g),enAire(f)?f.al|0:null).map(c=>c.a+','+c.b))})});
 if(!enAire(f))S.agr.forEach(x=>{if(x.t==='trampa')Z.push({n:'🪤 '+(x.n||'Trampa'),s:new Set([x.a+','+x.b])})});
 const en=(z,a,b)=>off.some(o=>z.s.has((a+o[0])+','+(b+o[1])));
 return{op:(a,b,c,d)=>O.filter(x=>ce(x,a,b)&&!ce(x,c,d)).map(x=>x.nombre),cel:(a,b,c,d)=>Z.filter(z=>en(z,c,d)&&!en(z,a,b)).map(z=>z.n),hay:O.length>0||Z.length>0}}
// el camino que elegiría solo: el más corto; con avisos, primero uno que esquive lo que se ve, si le alcanza
function rutAuto(f,c,X){const k=[f.id,f.a,f.b,rutTu(),X.w,ARR_ON,pelOn(),Math.floor(Date.now()/1500)].join('|'),kd=c.a+','+c.b;
 if(!RUTC||RUTC.k!==k){const A=[],go=(t,m)=>A.push(()=>alcance(f,t,X.VE,X.mult,X.AR,m)),pl=pelOn()?rutPel(f,X.AR):null;
  if(pl&&pl.hay){go(X.w,(a,b,x,y)=>pl.cel(a,b,x,y).length>0||pl.op(a,b,x,y).length>0);go(X.w,(a,b,x,y)=>pl.cel(a,b,x,y).length>0)}go(Math.min(600,Math.max(120,X.w*2)),null);RUTC={k,A}}
 for(let i=0;i<RUTC.A.length;i++){let A=RUTC.A[i];if(typeof A==='function')A=RUTC.A[i]=A();if(A.cost.has(kd)){const R=rutNueva(f,true);R.cam=caminoA(A,kd);if(R.cam.length&&R.cam.length<=120)return R}}return null}
function rutDib(R){const g=$('rut');if(!g)return;const f=R&&ficha(R.f);if(!R||!f){g.innerHTML='';return}
 const X=R.X||(R.X=rutCtx(f)),K=R.K=rutCuenta(R,f,X),pl=pelOn()&&K.L.length?rutPel(f,X.AR):null,pt=(a,b)=>centroFicha({...f,a,b}),N=v=>v.toFixed(1),s=S.size;let p=pt(R.a,R.b),a=R.a,b=R.b,som='',lin='',mar='';const av=new Set();
 K.L.forEach((x,i)=>{const q=pt(x.a,x.b),col=K.lim!=null&&x.c>K.lim?'#ff5252':x.d?'#d08a45':'#69f0ae',ln=(c,w)=>'<line x1="'+N(p.x)+'" y1="'+N(p.y)+'" x2="'+N(q.x)+'" y2="'+N(q.y)+'" stroke="'+c+'" stroke-width="'+N(s*w)+'" stroke-linecap="round"/>';
  som+=ln('#000',.36);lin+=ln(col,.22);if(i<K.L.length-1)mar+='<circle cx="'+N(q.x)+'" cy="'+N(q.y)+'" r="'+N(s*.15)+'" fill="'+col+'" stroke="#000" stroke-width="1.5" vector-effect="non-scaling-stroke"/>';
  if(pl){const o=pl.op(a,b,x.a,x.b),z=pl.cel(a,b,x.a,x.b);o.forEach(n=>av.add('⚡ '+n+' puede pegarte'));z.forEach(n=>av.add(n));const ic=(o.length?'⚡':'')+z.map(t=>t.split(' ')[0]).join('');
   if(ic)mar+='<text x="'+N(q.x)+'" y="'+N(q.y-s*.24)+'" text-anchor="middle" font-size="'+N(s*.6)+'" stroke="#000" stroke-width="'+N(s*.06)+'" paint-order="stroke">'+ic+'</text>'}
  p=q;a=x.a;b=x.b});
 K.av=[...av];if(K.L.length)mar+='<circle cx="'+N(p.x)+'" cy="'+N(p.y)+'" r="'+N(s*.3)+'" fill="'+(K.mal&&rutPide()?'#ff5252':'#fff')+'" fill-opacity=".85" stroke="#000" stroke-width="2.5" vector-effect="non-scaling-stroke"/>';
 g.innerHTML=som+lin+mar}
function rutPinta(){const o=$('rutBox');rutDib(RUT||RH);if(!o)return;const R=RUT,f=R&&ficha(R.f);o.hidden=!f;if(!f)return;const K=R.K,X=R.X,mano=!!(G&&G.t==='ruta'),dm=modo!=='jug';
 let h='<div>👣 <b'+(K.falta?' class="rutN"':'')+'>'+valTxt(K.n)+'</b>'+(K.lim!=null?' de '+valTxt(K.lim):'')+(K.falta?' · <b class="rutN">'+(dm?'se pasa ':'te faltan ')+valTxt(K.falta)+'</b>':'')+'</div>';
 if(gatea(f))h+='<div>🛌 Se arrastra: '+valTxt(5)+' más por casilla</div>';
 if(K.q)h+='<div class="rutN">🚫 Ahí está '+esc(K.q.nombre)+': seguí hasta otra casilla</div>';if(R.cor)h+='<div class="rutN">'+esc(R.cor)+'</div>';
 if(K.av.length)h+='<div class="rutA">'+K.av.map(esc).join(' · ')+'</div>';
 if(!mano){if(X.AG.length)h+='<button type="button" data-rut="arr">'+(ARR_ON?'🔗 Arrastrás a '+esc(X.AG.map(x=>x.nombre).join(', '))+(X.mult>1?' (cuesta el doble)':''):'✋ Soltás a '+esc(X.AG.map(x=>x.nombre).join(', ')))+'</button>';
  h+='<div class="rutB"><button type="button" data-rut="si"'+(K.mal?' disabled':'')+'>✔ Caminar</button><button type="button" data-rut="no">✖ Cancelar</button></div>'}
 if(o._h!==h){o._h=h;o.innerHTML=h}
 // arriba, para que no lo tape la mano; si ahí tapa el camino y abajo hay lugar, se pasa abajo
 const alto=vista.clientHeight,hb=o.offsetHeight+10,ti=$('turnoT'),mt=$('mtFi'),y0=ti&&ti.offsetHeight?ti.getBoundingClientRect().bottom-rect().top:0,y1=alto-(mt&&mt.offsetHeight?mt.offsetHeight+6:0),z=S.size*V.k*.6;let a=1e9,b=-1e9;
 [[R.a,R.b]].concat(R.cam).forEach(c=>{const y=centroFicha({...f,a:c[0],b:c[1]}).y*V.k+V.y;a=Math.min(a,y);b=Math.max(b,y)});
 o.classList.toggle('aba',a-z<y0+hb&&(b+z<y1-hb||y1-hb-b>a-y0-hb))}
function rutFuera(){RUT=null;RH=null;rutPinta()}
// ¿sigue valiendo lo dibujado? (cambió el turno, la movieron, se movió otro…)
function rutMira(){if(G||CAMINANDO||!RUT&&!RH)return;for(const R of[RUT,RH]){if(!R)continue;const f=ficha(R.f);if(!f||f.a!==R.a||f.b!==R.b||R.t!==rutTu()||!puedeMover(f)||!camOn(f)){if(R===RUT)RUT=null;else RH=null}else R.X=null}rutPinta()}
function rutVa(){const R=RUT,f=R&&ficha(R.f);if(!f)return;if(CAMINANDO){estado('Esperá: la ficha todavía está caminando.');return}R.X=null;rutDib(R);const K=R.K,X=R.X;if(K.mal){rutPinta();return}
 const cam=R.cam,c0={a:R.a,b:R.b};RUT=null;RH=null;rutPinta();sel=f.id;caminarRemoto(f,c0,cam,K.n,X.AR,X.AG.length>X.AR.length)}
// tocar una casilla con la ficha elegida
function irA(f,c){if(!camOn(f)||modo==='jug'&&!S.cmb){mover(f,c);return}const d=distancia(f,c);if(d===0){rutFuera();mover(f,c);return}
 if(CAMINANDO){estado('Esperá: la ficha todavía está caminando.');return}
 if(modo!=='jug'){const X=rutCtx(f),R=objBloquea(f,c)?null:rutAuto(f,c,X);RH=null;if(!R){rutFuera();mover(f,c);return}RUT=R;if(X.AG.length)rutPinta();else rutVa();return}
 if(RUT&&RUT.f===f.id){const t=rutPunta(RUT);if(t.a===c.a&&t.b===c.b){rutVa();return}if(!RUT.auto&&distancia(t,c)===1){rutHasta(RUT,f,RUT.X||rutCtx(f),c);rutPinta();return}}
 if(sombraOn()&&(visibles(),!VISC.los.has(c.a+','+c.b))){estado('🌑 No ves hasta ahí: hay una pared o una puerta cerrada en el medio.');return}
 const X=rutCtx(f);
 if(autoOn()){const R=rutAuto(f,c,X);RH=null;if(!R){rutFuera();avisoMapa('🚫 No hay paso hasta ahí, o queda demasiado lejos.');return}RUT=R;rutPinta();return}
 if(d>1){avisoMapa('✍ Dibujá el camino: arrastrá tu ficha por donde querés pasar.');return}
 const R=rutNueva(f);rutHasta(R,f,X,c);if(!R.cam.length){rutFuera();avisoMapa(R.cor+'.');return}RUT=R;rutPinta();if(!R.K.mal&&!X.AG.length)rutVa()}
// el dedo (o el mouse) dibuja. Cerca del borde, el mapa se corre solo
function rutDedo(){const f=ficha(G.id);if(!f||!RUT)return;const w=aMundo(G.cx,G.cy),c=anclaDe(w.x-G.dx,w.y-G.dy,f);G.c=c;const k=c.a+','+c.b;if(k===G.k)return;G.k=k;rutHasta(RUT,f,RUT.X||(RUT.X=rutCtx(f)),c);rutPinta();mostrarHh(rutPunta(RUT),f)}
function rutCorre(){RUTP=false;if(!G||G.t!=='ruta')return;const r=rect(),L=libre(),x=G.cx-r.left,y=G.cy-r.top,M=30,v=7,A=aMundo(r.left+L.x,r.top+L.y),B=aMundo(r.left+L.x+L.w,r.top+L.y+L.h);let dx=0,dy=0;
 if(x<L.x+M&&A.x>0)dx=v;else if(x>L.x+L.w-M&&B.x<S.W)dx=-v;if(y<L.y+M&&A.y>0)dy=v;else if(y>L.y+L.h-M&&B.y<S.H)dy=-v;if(!dx&&!dy)return;
 V.x+=dx;V.y+=dy;aplicarV();rutDedo();RUTP=true;requestAnimationFrame(rutCorre)}
function rutMueve(p){G.cx=p.x;G.cy=p.y;rutDedo();if(!RUTP){RUTP=true;requestAnimationFrame(rutCorre)}}
function rutEmpieza(f,p,dx,dy,sigue){if(!sigue)RUT=rutNueva(f);else{RUT.auto=false;RUT.X=null}RH=null;sel=f.id;MEF=null;G={t:'ruta',id:f.id,dx,dy,cx:p.x,cy:p.y,k:''};if(!sigue){pintarFichas();pintarHl()}rutMueve(p)}
// ¿tocó la punta de un camino ya dibujado? sigue desde ahí
function rutAgarra(e){const f=RUT&&ficha(RUT.f);if(!f||!RUT.cam.length||CAMINANDO)return false;const t=rutPunta(RUT),c=centroFicha({...f,...t}),w=aMundo(e.clientX,e.clientY);if(Math.hypot(w.x-c.x,w.y-c.y)>Math.max(S.size*.75,20/V.k))return false;
 G={t:'rutp',id:f.id,dx:w.x-c.x,dy:w.y-c.y};return true}
function rutSuelta(g,cancel){const f=RUT&&ficha(RUT.f);mostrarHh(null);if(!f)return;
 if(!RUT.cam.length){const t=RUT.cor;rutFuera();if(!t||cancel)estado(f.nombre+' sigue en su celda.');else if(modo==='jug')avisoMapa(t+'.');else if(g.c&&distancia(f,g.c))mover(f,g.c);return}
 if(rutPide()){rutPinta();return}
 if(cancel){rutFuera();return}
 const t=rutPunta(RUT);if(modo!=='jug'){if(g.c&&(g.c.a!==t.a||g.c.b!==t.b)){const c=g.c;rutFuera();mover(f,c);return}if((RUT.X||rutCtx(f)).AG.length){rutPinta();return}}
 const cor=RUT.cor;rutVa();if(cor)estado(cor+'.')}
$('rutBox').addEventListener('click',e=>{const b=e.target.closest('[data-rut]');if(!b||!RUT)return;const k=b.dataset.rut;if(k==='si')rutVa();else if(k==='no'){rutFuera();estado('Camino borrado.')}else{ARR_ON=!ARR_ON;RUT.X=null;rutPinta();pintarCmb()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&RUT&&!(G&&G.t==='ruta')){rutFuera();e.stopImmediatePropagation();e.preventDefault()}},true);
// al pasar el mouse, con el camino automático
function rutHover(f,c){if(RUT||CAMINANDO)return false;if(!c||!S.cmb||!autoOn()||!camOn(f)||REG_ON||AG_TOOL||AT||GIR||distancia(f,c)===0){if(RH){RH=null;rutPinta()}return false}
 const kd=f.id+'|'+c.a+','+c.b;if(!RH||RH.kd!==kd){const X=rutCtx(f),R=rutAuto(f,c,X);RH=R;if(R){R.kd=kd;R.X=X}rutPinta()}
 if(!RH)return false;const K=RH.K;estado('👣 '+valTxt(K.n)+' de '+valTxt(K.lim)+(K.falta?' · '+(modo==='jug'?'te faltan ':'se pasa ')+valTxt(K.falta):'')+(K.q?' · 🚫 Ahí está '+K.q.nombre:'')+(K.av.length?' · '+K.av.join(' · '):''));return true}
// camina casilla por casilla: anima el camino mientras el servidor revisa cada paso; si se frenó antes (pared, puerta secreta, sin movimiento) queda donde dijo el servidor
var CAMINANDO=false;
async function caminarRemoto(f,c0,cam,cs,AR,suelta){if(frAlto()){f.a=c0.a;f.b=c0.b;pintarFichas();pintarHl();return}const box=$('fichasEl');CAMINANDO=true;NPASO++;NBMOV=false;pend++;AR=AR||[];CAMF=[f,...AR];const r0=AR.map(x=>({x,a:x.a,b:x.b}));
 const pr=sb.rpc('tablero_caminar',VU_OK?{p_id:f.id,p_camino:cam,p_arrastra:AR.map(x=>x.id)}:{p_id:f.id,p_camino:cam}).then(r=>r,e=>({error:e}));
 const arrPon=(a,b)=>r0.forEach(o=>{o.x.a=o.a+a-c0.a;o.x.b=o.b+b-c0.b});   // las arrastradas van pegadas
 box.classList.add('mov');clearTimeout(tG);
 const t=Math.max(40,Math.min(110,1400/cam.length));
 try{for(let i=0;i<cam.length;i++){f.a=cam[i][0];f.b=cam[i][1];arrPon(f.a,f.b);pintarFichas();if(i<cam.length-1)await new Promise(r=>setTimeout(r,t))}}catch(e){}
 const r=await pr;pend--;CAMINANDO=false;tG=setTimeout(()=>box.classList.remove('mov'),300);
 if(r.error){aviso(r.error.message||String(r.error));f.a=c0.a;f.b=c0.b;arrPon(c0.a,c0.b);pintarFichas();pintarHl();ver(true);return}
 const x=r.data||{};
 if(x.a!=null&&(x.a!==f.a||x.b!==f.b)){f.a=x.a;f.b=x.b;pintarFichas()}
 if(x.ar===undefined&&AR.length){arrPon(c0.a,c0.b);pintarFichas()}else arrPon(f.a,f.b);   // servidor sin setup_vuelo: no arrastró
 const su=Array.isArray(x.su)?x.su:[],ok=(t)=>/[.!?…]$/.test(t)?t:t+'.';if(x.m&&/^⚠/.test(x.m))try{navigator.vibrate&&navigator.vibrate([120,60,120])}catch(e){}
 const m=mvDe(f);if(m&&x.g!=null)m.g=x.g;
 pintarHl();pintarCmb();dibujarAlcance();
 const p=x.p|0;estado(f.nombre+(enAire(f)?' voló ':' caminó ')+p+' casilla'+(p==1?'':'s')+(x.g!=null?' ('+valTxt(x.c|0)+(m?'; le quedan '+valTxt(movResto(f,m.v|0).w):'')+')':'')+'.'+(m&&x.g!=null&&x.g>(m.v|0)+(m.x|0)?' ⚠ Se pasó '+valTxt(x.g-(m.v|0)-(m.x|0))+' de su movimiento.':'')+(x.m?' '+ok(x.m):'')+(x.av&&x.av.length?' ⚠ Pasó por la casilla de '+x.av.join(', ')+': por las reglas le cierra el paso.':'')+(x.ar?' 🔗 Arrastró a '+AR.map(o=>o.nombre).join(', ')+'.':'')+(su.length?' ✋ Soltó a '+su.join(', ')+' (ya no está Agarrado).':'')+opTxt(x)+choqueTxt(f)+(x.fr?' '+x.fr:''));
 if((x.pa||x.fr)&&modo==="jug"&&!S.pau){S.pau=1;pintarFr()}   // sin esperar al refresco: si el DM contesta enseguida, igual se entera de que puede seguir
 if(x.fr)frVi(x.fr);
 if(x.op&&x.op.length)avisoMapa(f.nombre+':'+opTxt(x));
 if(x.esp){avisoMapa(x.esp);znGolpes();try{navigator.vibrate&&navigator.vibrate([90,50,90])}catch(e){}}
 if(su.length){if(modo==='dm')vidaCargar(true);try{rtPing('combate')}catch(e){}}
 if(modo==='dm')memDesdeDM(f);
 if(!NBL&&HIST_OK)cargarLog();try{rtPing('tablero')}catch(e){}if(NBL&&NBMOV&&AG_OK&&p>0){AGJUN=NPASO;cargarAgr()}ver(true);if(p>0)trPaso(f)}
function textoHover(c){const f=ficha(sel);let t='Celda '+c.a+', '+c.b;
 if(f){const d=distFicha(f,c);t+=' · 📏 '+d+' celda'+(d==1?'':'s')+' desde '+f.nombre+' ('+fmt(d)+')'}
 const o=objEn(c);if(o)t+=' · '+objTxt(o);return t}
function hover(e){if(e.pointerType!=='mouse')return;const w=aMundo(e.clientX,e.clientY),dentro=w.x>=0&&w.y>=0&&w.x<=S.W&&w.y<=S.H;
 if(!dentro){mostrarHh(null);if(RH){RH=null;rutPinta()}return}
 if(AG_TOOL==='objeto'){const pz={talla:OBJ_Z,rot:OBJ_R};mostrarHh(anclaDeCentro(w.x,w.y,pz),pz);estado(textoHover(celdaEn(w.x,w.y)));return}
 const fs=ficha(sel),cc=celdaEn(w.x,w.y,fs),anc=fs&&puedeMover(fs)?anclaDeCentro(w.x,w.y,fs):null;mostrarHh(anc||cc,anc?fs:null);if(rutHover(fs,anc))return;
 const fe=e.target&&e.target.closest&&e.target.closest('.ficha'),fx=fe&&ficha(fe.dataset.id),tx=fx&&!fichaTapada(fx)?estTxt(fx):'';estado(tx||textoHover(cc))}
function muFin(g){const arr=[...g.cells.values()];g.cells=new Map();if(!arr.length)return;VISC.k=null;dibujarNiebla();pintarFichas();pintarSom();muFlush(g,arr)}
function cancelarFicha(){if(G&&G.t==='ruta'){const g=G;G=null;if(rutPide())rutSuelta(g,true);else{mostrarHh(null);rutFuera()}return}if(G&&G.t==='mos'&&G.mv)mosGuardar();if(G&&G.t==='pintar')flushAg(G);if(G&&G.t==='muro')muFin(G);if(G&&G.t==='token'&&G.moved){const el=elF(G.id);if(el)el.classList.remove('drag');mostrarHh(null);pintarFichas()}}

const vista=$('vista');
vista.addEventListener('pointerdown',e=>{
 if(e.target.closest('#zctl,#mini,#tuBox,#avBox,#caeRes,#dmToast,#mpOv,#concOv,#agOv,#mnOv,#fichaOv,#rutBox'))return;   // carteles dentro de la pantalla completa: el toque es para sus botones, no para el mapa
 if(e.pointerType==='mouse'&&e.button!==0)return;
 ENCTO=true;try{vista.setPointerCapture(e.pointerId)}catch(_){}
 P.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});
 if(P.size>2)return;
 if(P.size===2){
  cancelarFicha();tlFormaLimpiar();
  const [p1,p2]=[...P.values()],cx=(p1.x+p2.x)/2,cy=(p1.y+p2.y)/2;
  G={t:'pinch',d0:Math.hypot(p1.x-p2.x,p1.y-p2.y)||1,k0:V.k,wc:aMundo(cx,cy)};return}
 if(MOS&&mosDown(e))return;   // 🧩 acomodando una foto del mosaico
 if(AG_TOOL&&tlFormaDe(AG_TOOL)!=='l'){const w=aMundo(e.clientX,e.clientY);G={t:'tlf',mode:AG_TOOL,f:tlFormaDe(AG_TOOL),w0:w,w1:w};tlFormaDib(G);return}
 if(AG_TOOL&&AG_TOOL.indexOf('mu_')===0){G={t:'muro',mode:AG_TOOL,cells:new Map(),lw:null,vk:null,vp:null};const w=aMundo(e.clientX,e.clientY);if(w.x>=0&&w.y>=0&&w.x<=S.W&&w.y<=S.H)muPintar(w,G);return}
 if(AG_TOOL){G={t:'pintar',mode:AG_TOOL,cells:new Map(),ult:''};pintarEn(e.clientX,e.clientY,G);return}
 if(REG_ON&&(AREA_M!=='medir'||CJT.x||MTK==='mag')){const h=apAgarra(e);G={t:'apunta',q:h&&h.q,moved:false,vx:V.x,vy:V.y};return}   // ✨ apuntando: arrastrar mueve el mapa (o la manija), un toque marca. La regla de medir sigue abajo
 if(REG_ON){const w=aMundo(e.clientX,e.clientY);G={t:'regla'};
  if(w.x>=0&&w.y>=0&&w.x<=S.W&&w.y<=S.H){const c=celdaEn(w.x,w.y);RG={a0:c.a,b0:c.b,a1:c.a,b1:c.b};dibujarRegla()}else{RG=null;dibujarRegla()}
  return}
 if(RUT&&!AT&&rutAgarra(e))return;   // 👣 sigue desde la punta del camino
 const el=e.target.closest('.ficha'),f=el&&ficha(el.dataset.id);
 if(f&&puedeMover(f)&&!(AT&&f.id!==AT.f)){const w=aMundo(e.clientX,e.clientY),c=posFicha(f);   // con ⚔ abierto, tocar otra ficha la elige como objetivo
  G={t:'token',id:f.id,moved:false,dx:w.x-c.x,dy:w.y-c.y,px:c.x,py:c.y}}
 else{if(f&&modo==='jug'&&!S.deleg&&S.cmb&&f.tipo==='pj'&&f.jugador===S.yo)estado('⚔ Todavía no es tu turno.');G={t:'pan',moved:false,vx:V.x,vy:V.y,fid:f?f.id:null}}});
vista.addEventListener('pointermove',e=>{
 const p=P.get(e.pointerId);if(!p){hover(e);return}
 p.x=e.clientX;p.y=e.clientY;if(!G)return;
 if(G.t==='pinch'&&P.size>=2){
  const [p1,p2]=[...P.values()],cx=(p1.x+p2.x)/2,cy=(p1.y+p2.y)/2,r=rect();
  V.k=clamp(G.k0*Math.hypot(p1.x-p2.x,p1.y-p2.y)/G.d0,MIN_K,MAX_K);
  V.x=cx-r.left-G.wc.x*V.k;V.y=cy-r.top-G.wc.y*V.k;aplicarV();return}
 if(G.t==='mos'){mosMove(p);return}
 if(G.t==='tlf'){G.w1=aMundo(p.x,p.y);tlFormaDib(G);return}
 if(G.t==='pintar'){pintarEn(p.x,p.y,G);return}
 if(G.t==='muro'){const w=aMundo(p.x,p.y);if(w.x>=-S.size&&w.y>=-S.size&&w.x<=S.W+S.size&&w.y<=S.H+S.size)muPintar(w,G);return}
 if(G.t==='apunta'){if(!G.moved&&Math.hypot(p.x-p.sx,p.y-p.sy)<=8)return;G.moved=true;
  if(G.q)G.q==='c'?areaCorre(aMundo(p.x,p.y)):areaMover(aMundo(p.x,p.y),false);
  else{if(SEG)segOff();V.x=G.vx+p.x-p.sx;V.y=G.vy+p.y-p.sy;aplicarV()}return}
 if(G.t==='regla'){if(!RG)return;const w=aMundo(p.x,p.y),c=celdaEn(w.x,w.y);
  c.a=clamp(c.a,-500,500);c.b=clamp(c.b,-500,500);RG.a1=c.a;RG.b1=c.b;dibujarRegla();
  const d=distancia({a:RG.a0,b:RG.b0},c);estado('📏 '+d+' celda'+(d==1?'':'s')+' = '+fmt(d)+' (cada celda son '+FT+' pies)');return}
 if(G.t==='ruta'){rutMueve(p);return}
 const mv=Math.hypot(p.x-p.sx,p.y-p.sy);
 if(G.t==='rutp'){if(mv>6){const f=ficha(G.id);if(f&&RUT)rutEmpieza(f,p,G.dx,G.dy,true);else G=null}return}
 if(G.t==='token'&&!G.moved&&mv>6&&!CAMINANDO&&camOn(ficha(G.id))){rutEmpieza(ficha(G.id),p,G.dx,G.dy);pintarMenu();return}
 if(G.t==='pan'){if(mv>6)G.moved=true;if(G.moved){if(SEG)segOff();V.x=G.vx+p.x-p.sx;V.y=G.vy+p.y-p.sy;aplicarV()}return}
 if(G.t==='token'){
  if(!G.moved&&mv>6){G.moved=true;const el=elF(G.id);if(el)el.classList.add('drag');pintarMenu()}
  if(G.moved){const w=aMundo(p.x,p.y),f=ficha(G.id),el=elF(G.id);if(!f||!el)return;
   G.px=w.x-G.dx;G.py=w.y-G.dy;el.style.left=G.px+'px';el.style.top=G.py+'px';
   const c=anclaDe(G.px,G.py,f);mostrarHh(c,f);
   const d=distancia({a:f.a,b:f.b},c);estado(f.nombre+': '+d+' celda'+(d==1?'':'s')+' ('+fmt(d)+')')}}});
function fin(e,cancel){
 if(!P.has(e.pointerId))return;P.delete(e.pointerId);
 if(!G)return;
 if(G.t==='pinch'){if(P.size<2)G=null;return}
 const g=G;G=null;
 if(g.t==='ruta'){rutSuelta(g,cancel);return}
 if(g.t==='rutp'){if(!cancel&&RUT&&rutPide())rutVa();return}
 if(g.t==='mos'){mosFin(g,cancel);return}
 if(g.t==='tlf'){tlFormaFin(g,cancel);return}
 if(g.t==='pintar'){flushAg(g);return}
 if(g.t==='muro'){muFin(g);return}
 if(g.t==='apunta'){if(!g.moved&&!cancel){const w=aMundo(e.clientX,e.clientY);if(AREA_M!=='medir')areaMover(w,true);else csTap(celdaEn(w.x,w.y))}return}
 if(g.t==='regla'){if(RG&&RG.a0===RG.a1&&RG.b0===RG.b1){const c={a:RG.a0,b:RG.b0};RG=null;dibujarRegla();if(!cancel)csTap(c)}return}
 if(g.t==='token'){const f=ficha(g.id),el=elF(g.id);if(!f||!el)return;
  if(g.moved){el.classList.remove('drag');mostrarHh(null);
   if(cancel)pintarFichas();else mover(f,anclaDe(g.px,g.py,f))}
  else if(!cancel){sel=sel===f.id&&MEF===f.id?null:f.id;MEF=sel;pintarFichas();pintarHl();estado(sel?(estTxt(f)||f.nombre+' elegido. Tocá una celda para moverlo.'):ayuda())}}
 else if(g.t==='pan'&&!g.moved&&!cancel){
  const w=aMundo(e.clientX,e.clientY),f=ficha(sel),pu=!TV&&S.mu.length?puertaEn(w):null;
  if(znMovTap(w)||girTap(w)||znMiaTap(g.fid)||atTap(g.fid,w)||crSello(w)||tlMovTap(w));
  else if(modo==='jug'&&g.fid&&g.fid!==sel&&menuDe(ficha(g.fid)).length){const ft=ficha(g.fid);menuPoner(g.fid);estado(estTxt(ft)||ft.nombre)}   // una ficha ajena en combate: su menú (no se mueve encima)
  else if(pu&&puertaPuede(pu))tocarPuerta(pu);
  else if(f&&puedeMover(f)&&w.x>=0&&w.y>=0&&w.x<=S.W&&w.y<=S.H)irA(f,anclaDeCentro(w.x,w.y,f));
  else{const ft=g.fid&&ficha(g.fid),tx=ft&&!fichaTapada(ft)?estTxt(ft):'';if(MEF!=null){MEF=null;pintarMenu()}   // tocar una ficha ajena: el resumen de sus 🩹 estados
   if(sel){sel=null;pintarFichas();pintarHl();estado(tx||ayuda())}
   else if(tx)estado(tx);
   else if(!(tlAbierto()&&tlMenuAbrir(e.clientX,e.clientY,true))){const o=objEn(celdaEn(w.x,w.y));if(o)estado(objTxt(o))}}}}
vista.addEventListener('pointerup',e=>fin(e,false));
vista.addEventListener('pointercancel',e=>fin(e,true));
vista.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!P.size){mostrarHh(null);if(RH){RH=null;rutPinta()}}});
vista.addEventListener('wheel',e=>{e.preventDefault();zoomEn(e.clientX,e.clientY,Math.exp(-e.deltaY*.0015))},{passive:false});

/* ---------- fondo (foto, GIF o video en bucle) ---------- */
function limpiarBg(){$('bgBox').innerHTML='';if(blobUrl){URL.revokeObjectURL(blobUrl);blobUrl=''}}
function despuesDelFondo(guardar){medidas();const m=$('mundo');m.style.width=S.W+'px';m.style.height=S.H+'px';encuadrar();todo(guardar);CAMK='';camTV()}
// o={blob:true si es un archivo local temporal, save:false para no guardar (cuando solo se está mostrando lo que ya hay)}
// Con foto no valen las celdas agregadas a la izquierda y arriba (S.ex, S.ey; ver OX): si la foto se saca o se pone a mano pasan a 0,
// para que nada se corra. Al mostrar lo que ya hay (save:false) la foto cuenta desde el principio: si tarda o no carga, las fichas,
// la niebla y las paredes quedan en su lugar y nunca se guarda "sin fondo".
let BGN=0;
function ponerBg(tipo,url,o){o=o||{};const guardar=o.save!==false,yo=++BGN,habia=conBg(),sinEx=()=>{if(guardar){S.ex=0;S.ey=0}};
 limpiarBg();if(o.blob)blobUrl=url;
 if(!tipo){if(habia)sinEx();S.bg={tipo:'',url:''};S.bgW=0;S.bgH=0;despuesDelFondo(guardar);return}
 if(!guardar&&url){S.bg={tipo,url};S.bgW=0;S.bgH=0;medidas();if(!o.re)despuesDelFondo(false)}
 const el=document.createElement(tipo==='video'?'video':'img');
 const listo=(w,h)=>{if(yo!==BGN)return;sinEx();S.bgW=w||WD;S.bgH=h||HD;S.bg={tipo,url:o.blob?'':url};despuesDelFondo(guardar)};
 el.onerror=()=>{if(yo!==BGN)return;
  if(!guardar){const re=(o.re|0)+1;if(re<4)setTimeout(()=>{if(yo===BGN)ponerBg(tipo,url,{save:false,re})},re*2000);else aviso('No se pudo cargar la foto de fondo (puede ser la conexión). El mapa está bien: probá recargar la página.');return}
  limpiarBg();if(habia)sinEx();S.bg={tipo:'',url:''};S.bgW=0;S.bgH=0;despuesDelFondo(guardar);aviso('No se pudo cargar el fondo. Revisá que el archivo o la URL sean válidos (en videos, mejor mp4 o webm).')};
 if(tipo==='video'){
  el.muted=true;el.defaultMuted=true;el.loop=true;el.autoplay=true;el.playsInline=true;
  el.setAttribute('muted','');el.setAttribute('playsinline','');
  el.onloadedmetadata=()=>{listo(el.videoWidth,el.videoHeight);el.play().catch(()=>{})};el.src=url}
 else{el.draggable=false;el.onload=()=>listo(el.naturalWidth,el.naturalHeight);el.src=url}
 $('bgBox').appendChild(el)}
async function comprimir(file,max){
 let bmp;try{bmp=await createImageBitmap(file,{imageOrientation:'from-image'})}
 catch(e){bmp=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('formato de imagen no válido'));i.src=URL.createObjectURL(file)})}
 const W=bmp.width||bmp.naturalWidth,H=bmp.height||bmp.naturalHeight,r=Math.min(1,max/Math.max(W,H)),w=Math.max(1,Math.round(W*r)),h=Math.max(1,Math.round(H*r));
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,w,h);x.drawImage(bmp,0,0,w,h);
 return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('no se pudo achicar la foto')),'image/jpeg',.85))}
const MB=n=>(n/1048576).toFixed(1).replace('.',',')+' MB';
const bgBorrable=u=>{const m=/\/storage\/v1\/object\/public\/tablero\/([^?#]+)/.exec(u||'');return m?decodeURIComponent(m[1]):''};
async function borrarArchivoBg(u){const n=bgBorrable(u);if(!n)return;
 if(modo==='dm'&&MAPS_OK){const r=await sb.rpc('tablero_bg_usos',{p_url:u});if(!r.error&&r.data>0)return}   // otro mapa lo usa: no se borra
 sb.storage.from('tablero').remove([n]).catch(()=>{})}
// poner una foto en un mapa armado sin foto y agrandado a la izquierda o arriba corre lo que ya está: se avisa antes
function fondoOk(){return conBg()||!((S.ex|0)||(S.ey|0))||!(S.fichas.length||S.agr.length||S.mu.length||S.nb.length||(S.bgc||[]).length)||
 confirm('Este mapa se armó sin foto y se agrandó hacia la izquierda o arriba. Al ponerle una foto de fondo, todo lo que ya está se corre '+Math.abs(S.ex|0)+' columnas y '+Math.abs(S.ey|0)+' filas.\n\nSi no estás seguro, cancelá y tocá antes 💾 Guardar: después podés volver con 🔄 Volver a cargar. ¿Poner la foto igual?')}
async function desdeArchivo(file){
 const esV=file.type.indexOf('video/')===0,esI=file.type.indexOf('image/')===0;
 if(!esV&&!esI){aviso('Elegí una foto, un GIF o un video.');return}
 try{
  if(modo==='dm'){   // se sube al servidor: lo ven los jugadores
   let blob=file,ext,tipo=esV?'video':'image';
   if(esV){if(!/^video\/(mp4|webm)$/.test(file.type)){aviso('Para el tablero usá un video mp4 o webm.');return}ext=file.type==='video/webm'?'webm':'mp4'}
   else if(file.type==='image/gif')ext='gif';
   else{blob=await comprimir(file,2400);ext='jpg'}
   if(blob.size>30e6){aviso('Pesa '+MB(blob.size)+' y el máximo es 30 MB. Probá con uno más corto o más liviano.');return}
   aviso('Subiendo '+MB(blob.size)+'…',true);
   const nom=(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2))+'.'+ext,b=sb.storage.from('tablero');
   const up=await b.upload(nom,blob,{contentType:esV?file.type:(ext==='gif'?'image/gif':'image/jpeg'),cacheControl:'3600'});
   if(up.error)throw up.error;
   const viejo=S.bg.url;ponerBg(tipo,b.getPublicUrl(nom).data.publicUrl,{save:true});if(viejo)borrarArchivoBg(viejo);
   aviso('Fondo subido ('+MB(blob.size)+'). Los jugadores lo ven cuando muestres el tablero.'+(file.type==='image/gif'&&blob.size>8e6?' Ojo: el GIF pesa bastante; un mp4 corto pesa mucho menos.':''),true);return}
  const nota=' Los fondos de archivo no se guardan al recargar la página (con setup_tablero.sql se suben al servidor).';
  if(esV){ponerBg('video',URL.createObjectURL(file),{blob:true});aviso('Video cargado ('+MB(file.size)+').'+nota,true);return}
  if(file.type==='image/gif'){ponerBg('image',URL.createObjectURL(file),{blob:true});aviso('GIF cargado ('+MB(file.size)+').'+nota,true);return}
  const b2=await comprimir(file,2400);ponerBg('image',URL.createObjectURL(b2),{blob:true});aviso('Foto achicada de '+MB(file.size)+' a '+MB(b2.size)+'.'+nota,true)}
 catch(e){aviso('No se pudo usar ese archivo: '+(e.message||e))}}
const tipoUrl=u=>/\.(mp4|webm|ogv|m4v|mov)(\?|#|$)/i.test(u)?'video':'image';
/* ---------- 🧩 fondo en mosaico (setup_mosaico.sql): varias fotos por mapa, pegadas a la cuadrícula ----------
   Cada foto: {i id, u url, n nombre, x,y esquina de arriba a la izquierda y w,h ancho y alto (en tamaños de celda S.size, desde el origen
   de la cuadrícula: si se agranda la celda, la foto se agranda con ella), g giro en grados, o oculta para los jugadores}.
   El servidor no le manda a los jugadores las ocultas. Viajan con los mapas guardados (datos.bgc). */
var BGC_OK=false,MOS=null,MOSP=null,MOS_IM=true,MOSSIG='',MOSUB=false;
const MOS_EL=new Map();
try{MOS_IM=localStorage.getItem('valdoriaMosIman')!=='0'}catch(e){}
const mosR=v=>Math.round(v*1000)/1000;
const mosNorm=c=>{const o={i:String(c.i||'').slice(0,24)||('c'+Math.random().toString(36).slice(2,10)),u:String(c.u||'').slice(0,500),n:String(c.n||'').slice(0,40),
 x:mosR(clamp(+c.x||0,-3000,3000)),y:mosR(clamp(+c.y||0,-3000,3000)),w:mosR(clamp(+c.w||4,.2,800)),h:mosR(clamp(+c.h||4,.2,800)),g:((Math.round(+c.g||0)%360)+360)%360};
 if(c.o)o.o=true;return o};
const mosSel=()=>MOS?(S.bgc||[]).find(c=>c.i===MOS)||null:null;
const mosVis=c=>modo==='jug'||!(NB_PREV&&c.o);
const mosPaso=()=>S.forma==='cuad'?{x:1,y:1}:{x:colW()/2/S.size,y:rowH()/2/S.size};
const mosCen=c=>({x:OX()+(c.x+c.w/2)*S.size,y:OY()+(c.y+c.h/2)*S.size});
const mosCel=c=>c.w*S.size/colW();   // ancho en celdas
function mosRot(c,lx,ly){const C=mosCen(c),a=c.g*Math.PI/180;return{x:C.x+lx*Math.cos(a)-ly*Math.sin(a),y:C.y+lx*Math.sin(a)+ly*Math.cos(a)}}
const mosEsq=c=>mosRot(c,c.w*S.size/2,c.h*S.size/2);   // esquina de abajo a la derecha (girada): el tirador para agrandar
function mosDentro(c,w){const C=mosCen(c),a=-c.g*Math.PI/180,px=w.x-C.x,py=w.y-C.y;
 return Math.abs(px*Math.cos(a)-py*Math.sin(a))<=c.w*S.size/2&&Math.abs(px*Math.sin(a)+py*Math.cos(a))<=c.h*S.size/2}
function pintarCapas(){const box=$('bgCap');if(!box)return;const L=S.bgc||[],k=S.size,ox=OX(),oy=OY(),vivos=new Set();
 L.forEach((c,ix)=>{if(!c.u||!mosVis(c))return;vivos.add(c.i);let el=MOS_EL.get(c.i);
  if(!el||el._u!==c.u){if(el)el.remove();el=document.createElement('img');el.className='bgc';el.draggable=false;el.alt='';el._u=c.u;
   el.onerror=()=>el.classList.add('roto');el.src=c.u;MOS_EL.set(c.i,el)}
  const s=el.style;s.left=(ox+c.x*k)+'px';s.top=(oy+c.y*k)+'px';s.width=(c.w*k)+'px';s.height=(c.h*k)+'px';s.transform=c.g?'rotate('+c.g+'deg)':'';s.zIndex=ix+1;
  el.classList.toggle('oc',!!c.o&&modo!=='jug');
  if(el.parentNode!==box||box.children[box.children.length-1]!==el)box.appendChild(el)});   // en el orden de la lista: la última tapa a las demás
 for(const [i,el] of MOS_EL)if(!vivos.has(i)){el.remove();MOS_EL.delete(i)}
 if(MOS&&!mosSel())MOS=null;
 mosHandle();
 const sig=JSON.stringify(L)+'|'+MOS+'|'+BGC_OK+'|'+modo;if(sig!==MOSSIG){MOSSIG=sig;mosLista()}}
// marco y tirador de la foto que se está acomodando (no reciben toques: el gesto se resuelve por geometría)
function mosHandle(){const u=$('mosUI');if(!u)return;const c=mosSel();
 if(!c||!tlEdita()||!mosVis(c)){if(u.innerHTML)u.innerHTML='';return}
 if(!u.firstChild)u.innerHTML='<div class="mosO"></div><div class="mosH">◢</div>';
 const o=u.firstChild,h=u.lastChild,k=S.size,bw=Math.max(1,2/V.k),hs=Math.max(14,30/V.k),q=mosEsq(c);
 Object.assign(o.style,{left:(OX()+c.x*k)+'px',top:(OY()+c.y*k)+'px',width:(c.w*k)+'px',height:(c.h*k)+'px',transform:c.g?'rotate('+c.g+'deg)':'',borderWidth:bw+'px'});
 Object.assign(h.style,{left:(q.x-hs/2)+'px',top:(q.y-hs/2)+'px',width:hs+'px',height:hs+'px',fontSize:(hs*.55)+'px',lineHeight:hs+'px',borderWidth:bw+'px'})}
function mosGuardar(){pintarCapas();mosEdPintar();
 if(modo==='local'){guardarLocal();return}
 if(modo!=='dm'||!BGC_OK)return;
 const L=(S.bgc||[]).map(mosNorm);
 const p=(async()=>{pend++;try{const r=await sb.from('tablero_estado').update({bg_capas:L}).eq('id',1);if(r.error){aviso(r.error.message);setTimeout(()=>ver(true),50)}else rtPing('tablero')}
  catch(e){aviso(String(e.message||e))}finally{pend--}})();
 MOSP=p;p.finally(()=>{if(MOSP===p)MOSP=null})}
function mosElegir(id){MOS=id||null;
 if(MOS){if(AG_TOOL){AG_TOOL=null;pintarAgr()}if(REG_ON)$('bReg').click();const c=mosSel();if(c)estado('📐 Acomodando «'+(c.n||'Foto')+'»: arrastrala para moverla y el círculo ◢ de la esquina la agranda. Dos dedos: zoom.')}
 else estado(ayuda());
 MOSSIG='';pintarCapas();mosEdPintar();try{tlChip()}catch(e){}}
// gestos sobre el mapa: tocar la foto elegida (o cualquier otra mientras se acomoda) la mueve; el tirador la agranda
function mosDown(e){if(!MOS||!tlEdita()||AG_TOOL||REG_ON)return false;
 const w=aMundo(e.clientX,e.clientY);let c=mosSel();if(!c)return false;
 const q=mosEsq(c);
 if(Math.hypot(w.x-q.x,w.y-q.y)<=Math.max(14,30/V.k)*.75){const T=mosRot(c,-c.w*S.size/2,-c.h*S.size/2);G={t:'mos',k:'esc',c,w0:c.w,h0:c.h,tx:T.x,ty:T.y,d0:Math.max(1,Math.hypot(q.x-T.x,q.y-T.y)),mv:false}}   // la esquina de arriba a la izquierda queda fija
 else{if(!mosDentro(c,w)){const L=S.bgc||[];c=null;for(let i=L.length-1;i>=0;i--)if(mosVis(L[i])&&mosDentro(L[i],w)){c=L[i];break}if(!c)return false}
  G={t:'mos',k:'mov',c,x0:c.x,y0:c.y,w0:w,mv:false};if(c.i!==MOS)mosElegir(c.i)}
 try{if(TLLP){clearTimeout(TLLP.t);TLLP=null}}catch(x){}
 return true}
function mosMove(p){const g=G,c=g.c,w=aMundo(p.x,p.y);
 if(!g.mv){if(Math.hypot(p.x-p.sx,p.y-p.sy)<4)return;g.mv=true}
 if(g.k==='mov'){let x=g.x0+(w.x-g.w0.x)/S.size,y=g.y0+(w.y-g.w0.y)/S.size;if(MOS_IM){const s=mosPaso();x=Math.round(x/s.x)*s.x;y=Math.round(y/s.y)*s.y}c.x=mosR(x);c.y=mosR(y)}
 else{let nw=clamp(g.w0*Math.hypot(w.x-g.tx,w.y-g.ty)/g.d0,.3,800);
  if(MOS_IM){const s=colW()/S.size/2;nw=Math.max(s,Math.round(nw/s)*s)}
  const nh=nw*g.h0/g.w0,a=c.g*Math.PI/180,hx=nw*S.size/2,hy=nh*S.size/2,cx=(g.tx+hx*Math.cos(a)-hy*Math.sin(a)-OX())/S.size,cy=(g.ty+hx*Math.sin(a)+hy*Math.cos(a)-OY())/S.size;c.w=mosR(nw);c.h=mosR(nh);c.x=mosR(cx-nw/2);c.y=mosR(cy-nh/2)}
 pintarCapas();mosEdPintar();
 estado(g.k==='mov'?'📐 Moviendo «'+(c.n||'Foto')+'»':'📐 «'+(c.n||'Foto')+'»: '+mosCel(c).toFixed(1).replace('.',',')+' celdas de ancho')}
function mosFin(g,cancel){if(g.mv&&!cancel)mosGuardar();else if(g.mv){pintarCapas()}}
async function mosDim(blob){try{const b=await createImageBitmap(blob);return{w:b.width,h:b.height}}
 catch(e){return await new Promise(ok=>{const i=new Image();i.onload=()=>ok({w:i.naturalWidth,h:i.naturalHeight});i.onerror=()=>ok({w:4,h:3});i.src=URL.createObjectURL(blob)})}}
async function mosSubir(files){files=[...files].filter(f=>/^image\//.test(f.type));
 if(!files.length){aviso('Elegí fotos (jpg, png, webp o GIF).');return}
 if(modo==='dm'&&!BGC_OK){aviso('Para el mosaico corré setup_mosaico.sql en Supabase.');return}
 if(modo!=='dm'&&modo!=='local')return;
 if(MOSUB){aviso('Esperá: todavía se están subiendo las anteriores.');return}
 if((S.bgc||[]).length+files.length>40){aviso('Máximo 40 fotos por mapa (ya hay '+(S.bgc||[]).length+').');return}
 const q=+$('mosQ').value||2400,oc=$('mosOc').checked,r=rect(),a=aMundo(r.left+r.width*.15,r.top+r.height*.15),b=aMundo(r.left+r.width*.85,r.top+r.height*.85);
 const n=files.length,col=Math.min(n,3),anchoV=Math.max(2,(b.x-a.x)/S.size),w=n>1?anchoV/col:anchoV*.75;
 let x0=(a.x-OX())/S.size,y0=(a.y-OY())/S.size;if(MOS_IM){const s=mosPaso();x0=Math.round(x0/s.x)*s.x;y0=Math.round(y0/s.y)*s.y}
 const nuevas=[];let fila=0,altoFila=0,y=y0,hechas=0,mal=0;MOSUB=true;
 try{for(let ix=0;ix<n;ix++){const file=files[ix];
  try{aviso('Subiendo foto '+(ix+1)+' de '+n+'…',true);
   const gif=file.type==='image/gif',blob=gif?file:await comprimir(file,q);
   if(blob.size>30e6){aviso(file.name+' pesa '+MB(blob.size)+' y el máximo es 30 MB.');mal++;continue}
   const dim=await mosDim(blob);let url;
   if(modo==='dm'){const nom=(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2))+'.'+(gif?'gif':'jpg'),bk=sb.storage.from('tablero');
    const up=await bk.upload(nom,blob,{contentType:gif?'image/gif':'image/jpeg',cacheControl:'3600'});if(up.error)throw up.error;url=bk.getPublicUrl(nom).data.publicUrl}
   else url=URL.createObjectURL(blob);
   const c=hechas%col;if(c===0&&hechas){y+=altoFila;altoFila=0}
   const h=w*(dim.h||3)/(dim.w||4);altoFila=Math.max(altoFila,h);
   nuevas.push(mosNorm({u:url,n:file.name.replace(/\.[^.]+$/,''),x:x0+c*w,y,w,h,g:0,o:oc}));hechas++}
  catch(e){mal++;aviso('No se pudo subir '+file.name+': '+(e.message||e))}}}
 finally{MOSUB=false}
 if(!nuevas.length)return;
 S.bgc=(S.bgc||[]).concat(nuevas);MOS=nuevas[nuevas.length-1].i;mosGuardar();mosElegir(MOS);
 const fuera=mosFuera();
 aviso((hechas===1?'Foto agregada':hechas+' fotos agregadas')+' al mosaico'+(oc?' (🙈 ocultas: los jugadores no las ven hasta que las reveles)':'')+'. Acomodala'+(hechas>1?'s':'')+' arrastrando en el mapa.'+(mal?' '+mal+' no se pudo/pudieron subir.':'')+(fuera?' Parte queda afuera del mapa: tocá 📏 Agrandar el mapa.':'')+(modo==='local'?' En modo local no se guardan al recargar la página.':''),true)}
// esquinas (giradas) de todas las fotos, en píxeles del mapa
function mosCaja(){const L=S.bgc||[];if(!L.length)return null;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 L.forEach(c=>{const W=c.w*S.size/2,H=c.h*S.size/2;[[-W,-H],[W,-H],[W,H],[-W,H]].forEach(([lx,ly])=>{const p=mosRot(c,lx,ly);x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)})});
 return{x0,y0,x1,y1}}
function mosFuera(){const b=mosCaja();return!!b&&(b.x0<-2||b.y0<-2||b.x1>S.W+2||b.y1>S.H+2)}
function mosAgrandar(){const b=mosCaja();if(!b){aviso('Todavía no hay fotos en el mosaico.');return}
 if(!mosFuera()){estado('Todas las fotos ya entran en el mapa.');return}
 if(dimFija()){aviso('Con una foto de fondo principal el mapa mide lo que mide esa foto. Tildá "Estirar la foto" en 📐 Tamaño, o quitá el fondo principal.');return}
 let tope=false;
 cambiarDim(()=>{const cw=colW(),rh=rowH(),bg=conBg();
  let L=bg?0:Math.max(0,Math.ceil((-b.x0)/cw)),T=bg?0:Math.max(0,Math.ceil((-b.y0)/rh));
  L=Math.min(L,DIMX-S.cw,EXX-S.ex);T=Math.min(T,DIMX-S.ch,EXX-S.ey);if(L<0)L=0;if(T<0)T=0;
  S.cw+=L;S.ex+=L;S.ch+=T;S.ey+=T;
  const nw=Math.ceil((b.x1+L*cw-padW())/cw),nh=Math.ceil((b.y1+T*rh-padH())/rh);
  if(nw>S.cw)S.cw=nw;if(nh>S.ch)S.ch=nh;if(S.cw>DIMX||S.ch>DIMX||(bg&&(b.x0<0||b.y0<0)))tope=true});
 encajar();if(tope)aviso('El mapa llegó a su tope de '+DIMX+' × '+DIMX+' celdas (o la foto principal no deja agrandar a la izquierda/arriba): alguna foto queda en parte afuera. Achicala o acercala.')}
function mosLista(){const b=$('mosLst');if(!b)return;const L=S.bgc||[],noc=L.filter(c=>c.o).length;
 $('mosCnt').textContent=L.length?'('+L.length+(noc?' · 🙈 '+noc:'')+')':'';
 $('mosInfo').textContent=modo==='dm'&&!BGC_OK?'⚠ Para el mosaico corré setup_mosaico.sql en Supabase.':modo==='local'?'En modo local las fotos no se guardan al recargar la página.':'';
 let h='';for(let ix=L.length-1;ix>=0;ix--){const c=L[ix];
  h+='<div class="mosr'+(c.i===MOS?' on':'')+(c.o?' oc':'')+'" data-i="'+esc(c.i)+'"><img src="'+esc(c.u)+'" alt="" loading="lazy"><span>'+esc(c.n||'Foto')+'<small>'+mosCel(c).toFixed(1).replace('.',',')+' celdas'+(c.g?' · ↻'+c.g+'°':'')+(c.o?' · 🙈 oculta':'')+'</small></span>'+
   '<button type="button" data-m="aco" title="Acomodarla en el mapa">'+(c.i===MOS?'✔':'📐')+'</button><button type="button" data-m="vis" title="'+(c.o?'Oculta: tocá para revelarla a los jugadores':'La ven los jugadores: tocá para ocultarla')+'">'+(c.o?'🙈':'👁')+'</button>'+
   '<button type="button" data-m="up" title="Ponerla encima de las demás"'+(ix===L.length-1?' disabled':'')+'>⬆</button><button type="button" data-m="dn" title="Ponerla debajo"'+(ix===0?' disabled':'')+'>⬇</button><button type="button" data-m="del" title="Quitarla del mosaico">🗑</button></div>'}
 b.innerHTML=h||'<small>Todavía no hay fotos en el mosaico.</small>';
 $('mosRev').hidden=!noc;$('mosFit').hidden=!L.length;mosEdPintar()}
function mosEdPintar(){const e=$('mosEd');if(!e)return;const c=mosSel();e.hidden=!c;if(!c){e._i=null;return}
 if(e._i!==c.i){e._i=c.i;e.innerHTML='<div class="trow"><b>📐</b><input id="mosNom" maxlength="40" placeholder="Nombre de la foto" style="flex:1 1 120px;width:auto;margin:0"></div>'+
  '<div class="trow">Mover <button type="button" data-e="l">←</button><button type="button" data-e="u">↑</button><button type="button" data-e="d">↓</button><button type="button" data-e="r">→</button> <small>(o arrastrala en el mapa)</small></div>'+
  '<div class="trow">Ancho <button type="button" data-e="w-">−</button><input id="mosW" type="number" step="0.5" min="0.5" max="400" style="width:72px;margin:0"> celdas <button type="button" data-e="w+">＋</button></div>'+
  '<div class="trow">Giro <button type="button" data-e="g-90">↺ 90°</button><button type="button" data-e="g90">↻ 90°</button><button type="button" data-e="g-1">−1°</button><button type="button" data-e="g1">+1°</button> <b id="mosGr"></b></div>'+
  '<div class="trow"><label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="mosIm" style="width:auto;margin:0"> 🧲 Imán: pegada a la cuadrícula</label></div>'+
  '<div class="trow"><button type="button" data-e="dup">📋 Duplicar</button><button type="button" data-e="ok">✔ Listo</button></div>'+
  '<small>En el mapa: arrastrá la foto para moverla y el círculo ◢ de su esquina para agrandarla o achicarla (sin deformarla). Dos dedos: zoom. Sin imán, las flechas la corren de a poquito para alinearla con la grilla dibujada en la foto.</small>'}
 const nm=$('mosNom');if(document.activeElement!==nm)nm.value=c.n||'';
 const iw=$('mosW');if(document.activeElement!==iw)iw.value=(Math.round(mosCel(c)*10)/10);
 $('mosGr').textContent=c.g+'°';$('mosIm').checked=MOS_IM}
function mosAncho(c,cel){cel=clamp(cel,.3,400);const T=mosRot(c,-c.w*S.size/2,-c.h*S.size/2),nw=cel*colW()/S.size,nh=nw*c.h/c.w,a=c.g*Math.PI/180,hx=nw*S.size/2,hy=nh*S.size/2,cx=(T.x+hx*Math.cos(a)-hy*Math.sin(a)-OX())/S.size,cy=(T.y+hx*Math.sin(a)+hy*Math.cos(a)-OY())/S.size;
 c.w=mosR(nw);c.h=mosR(nh);c.x=mosR(cx-nw/2);c.y=mosR(cy-nh/2)}
$('mosFile').onchange=e=>{const f=e.target.files;if(f&&f.length)mosSubir([...f]);e.target.value=''};
$('mosFit').onclick=mosAgrandar;
$('mosRev').onclick=()=>{const L=(S.bgc||[]).filter(c=>c.o);if(!L.length)return;if(!confirm('¿Revelar las '+L.length+' fotos ocultas a los jugadores?'))return;L.forEach(c=>{delete c.o});mosGuardar();estado('✨ Fotos reveladas: los jugadores ya las ven.')};
$('mosLst').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(!b)return;const r=b.closest('.mosr'),L=S.bgc||[],ix=L.findIndex(c=>c.i===r.dataset.i);if(ix<0)return;const c=L[ix],m=b.dataset.m;
 if(m==='aco'){mosElegir(MOS===c.i?null:c.i);if(MOS){const p=mosCen(c),R=rect();if(p.x*V.k+V.x<0||p.y*V.k+V.y<0||p.x*V.k+V.x>R.width||p.y*V.k+V.y>R.height){V.x=R.width/2-p.x*V.k;V.y=R.height/2-p.y*V.k;aplicarV()}}return}
 if(m==='vis'){if(c.o)delete c.o;else c.o=true;mosGuardar();estado(c.o?'🙈 «'+(c.n||'Foto')+'» oculta: los jugadores no la ven.':'👁 «'+(c.n||'Foto')+'» revelada: los jugadores ya la ven.');return}
 if(m==='up'&&ix<L.length-1){L.splice(ix,1);L.splice(ix+1,0,c);mosGuardar();return}
 if(m==='dn'&&ix>0){L.splice(ix,1);L.splice(ix-1,0,c);mosGuardar();return}
 if(m==='del'){if(!confirm('¿Quitar «'+(c.n||'Foto')+'» del mosaico?'))return;L.splice(ix,1);if(MOS===c.i)MOS=null;mosGuardar();try{tlChip()}catch(x){}
  if(modo==='dm'&&!L.some(o=>o.u===c.u)&&c.u!==S.bg.url)borrarArchivoBg(c.u);else if(modo==='local'&&/^blob:/.test(c.u)&&!L.some(o=>o.u===c.u))URL.revokeObjectURL(c.u)}});
$('mosEd').addEventListener('click',e=>{const b=e.target.closest('button[data-e]');if(!b)return;const c=mosSel();if(!c)return;const k=b.dataset.e,L=S.bgc||[];
 if(k==='ok'){mosElegir(null);return}
 if(k==='dup'){if(L.length>=40){aviso('Máximo 40 fotos por mapa.');return}const d=mosNorm({...c,i:'',x:c.x+c.w,n:(c.n||'Foto').slice(0,33)+' (copia)'});L.push(d);MOS=d.i;mosGuardar();mosElegir(d.i);return}
 if('lrud'.includes(k)&&k.length===1){const s=MOS_IM?mosPaso():{x:.05,y:.05},sn=(v,p)=>MOS_IM?Math.round(v/p)*p:v;c.x=mosR(sn(c.x,s.x)+(k==='l'?-s.x:k==='r'?s.x:0));c.y=mosR(sn(c.y,s.y)+(k==='u'?-s.y:k==='d'?s.y:0));mosGuardar();return}
 if(k==='w-'||k==='w+'){const s=MOS_IM?.5:.1;mosAncho(c,Math.round((mosCel(c)+(k==='w+'?s:-s))/s)*s);mosGuardar();return}
 if(k[0]==='g'){c.g=(((c.g+(+k.slice(1)||0))%360)+360)%360;mosGuardar()}});
$('mosEd').addEventListener('change',e=>{const c=mosSel();if(!c)return;
 if(e.target.id==='mosNom'){c.n=e.target.value.trim().slice(0,40);mosGuardar()}
 else if(e.target.id==='mosW'){const v=parseFloat(String(e.target.value).replace(',','.'));if(v>0){mosAncho(c,v);mosGuardar()}}
 else if(e.target.id==='mosIm'){MOS_IM=e.target.checked;try{localStorage.setItem('valdoriaMosIman',MOS_IM?'1':'0')}catch(x){}}});
$('fogPrev').addEventListener('change',()=>{MOSSIG='';pintarCapas()});

/* ---------- ver lo que hay en la base (jugadores y DM) ---------- */
function aplicar(d){
 TV_OK=d.tvyo!==undefined;$('tvAbrir').style.display=!TV&&(modo==='dm'||d.tvyo)?'':'none';
 const mostrar=modo!=='jug'||d.activo;
 $('vista').style.display=mostrar?'':'none';$('estado').style.display=mostrar?'':'none';$('histBox').style.display=mostrar?'':'none';$('cmbBar').style.display=mostrar?'':'none';$('vacio').style.display=mostrar?'none':'block';
 if(!mostrar||!d.cfg){if(modo==='jug')S.activo=false;if(EF.length||AUB.length){EF=[];AUB=[];recalcEf()}return}
 AG_OK=d.ag!==undefined;S.deleg=!!d.deleg;if(d.delegado!==undefined)S.delegado=d.delegado||null;
 S.cmb=d.cmb||null;{const k=S.cmb?S.cmb.ronda+'|'+S.cmb.id+'|'+(d.efe||0):'';if(k!==CSTU){CSTU=k;if(k&&CS_OK===true)setTimeout(csCargar,50)}}if(modo==='dm'&&S.cmb&&S.cmb.m!==undefined)setTimeout(cmbVincular,300);CMB_OK=d.cmb!==undefined;EF_OK=d.ef!==undefined;VIS_OK=d.vf!==undefined;TALLA_OK=d.vt!==undefined;
 XP_OK=d.xp!==undefined;S.xp=d.xp!==false;S.xp1=!!d.xp1;VU_OK=d.vu!==undefined;RAS_OK=d.ras!==undefined;MV_OK='mv' in d;if(!CORRIENDO)MVI=d.mv&&d.mv.f?d.mv:null;
 {const k=S.cmb?S.cmb.ronda+':'+S.cmb.id:'';if(k!==MOVKEY){MOVKEY=k;MOV={};if(k&&modo==='jug'&&!S.deleg&&cmbMio()&&navigator.vibrate)navigator.vibrate([200,100,200])}}
 if(modo==='jug'){document.body.classList.toggle('m-deleg',S.deleg);$('panel').style.display=S.deleg?'block':'none';if(!S.deleg&&AG_TOOL){AG_TOOL=null;pintarAgr()}}
 {const a=S.tvg;S.tvg=TV&&d.tvg&&Array.isArray(d.tvg.g)?d.tvg:null;TELE_OK=!!d.tvg;if(S.tvg&&a&&a.c!==S.tvg.c)setTimeout(()=>iniCargar(true),50)}   // 📺 cambió quién tiene nombre en la iniciativa
 let pideAgr=false;   // una sola vez por refresco, al final
 if(AG_OK&&d.ag!==AGK){AGK=d.ag;pideAgr=true}
 NB_OK=d.nb!==undefined;
 {const k=d.nbv!==undefined&&!(TV&&d.tvg)?d.nbv:d.nb;if(NB_OK&&k!==NBK){NBK=k;cargarNiebla()}}   // con setup_niebla.sql solo se baja si el DM la cambió, no en cada paso
 if(NB_OK&&d.nb!==NBH){NBH=d.nb;if(modo==='jug'&&AGJUN!==VERNP)pideAgr=true}if(AGJUN===VERNP)AGJUN=-1;   // lo que hay adentro de la niebla: si ya se pidió al terminar de caminar, no se repite
 if(modo==='dm'){pintarDeleg();if(d.tvc!==undefined)S.tvc=d.tvc||null;pintarTV()}
 S.tvv=d.tvv||null;
 HIST_OK=d.lg!==undefined;
 if(HIST_OK&&d.lg!==LGK){LGK=d.lg;cargarLog()}else if(!HIST_OK)pintarHist();
 if(d.inv)ivAplica(d.inv);IV_OK=!!d.inv;const c=d.cfg,bgCambio=(c.bg.url||'')!==(S.bg.url||'')||(c.bg.tipo||'')!==(S.bg.tipo||'');
 Object.assign(S,{forma:c.forma,orient:c.orient,size:c.size,ox:c.ox,oy:c.oy,ver:c.ver,color:c.color,alpha:+c.alpha,activo:!!d.activo,mover:!!d.mover,yo:d.yo||null});
 DIM_OK=c.ancho!==undefined;S.cw=c.ancho==null?null:+c.ancho;S.ch=c.alto==null?null:+c.alto;S.ex=c.ex|0;S.ey=c.ey|0;S.fit=!!c.fit;medidas();
 S.fichas=(d.fichas||[]).map(f=>normFicha({id:f.id,tipo:f.tipo,nombre:f.nombre,em:f.em,imagen:f.imagen,tam:f.tam,talla:f.talla,rot:f.rot,a:f.a,b:f.b,jugador:f.jugador,cid:f.cid,vis:f.vis,vel:f.vel,oc:f.oc,sg:f.sg,lb:f.lb,lt:f.lt,vo:f.vo,vx:f.vx,al:f.al,ra:!!f.ra,vu:f.vv|0,vux:f.vux==null?null:f.vux|0}));
 if(CAMINANDO)S.fichas=S.fichas.map(x=>{const f=CAMF.find(y=>y.id===x.id);return f?Object.assign(f,x,{a:f.a,b:f.b}):x});   // la que está caminando no vuelve atrás con un dato de antes del paso
 ALT_OK=d.alt!==undefined;
 MU_OK=d.mu!==undefined;{const s=!!d.som;if(s!==S.som){S.som=s;VISC.k=null}}
 if(MU_OK&&d.mu!==MUK){MUK=d.mu;cargarMuros()}
 LUZ_OK=d.luz!==undefined;if(LUZ_OK){const l=['dia','tenue','oscuro'].includes(d.luz)?d.luz:'dia';if(l!==S.luz){S.luz=l;VISC.k=null}S.lz=Array.isArray(d.lz)?d.lz:[]}
 VG_OK=d.vg!==undefined;if(VG_OK&&!!d.vg!==!!S.vg){S.vg=!!d.vg;VISC.k=null}
 if(d.bgc!==undefined){BGC_OK=true;if(!(G&&G.t==='mos')&&!MOSP)S.bgc=(Array.isArray(d.bgc)?d.bgc:[]).filter(c=>c&&c.u).slice(0,40).map(mosNorm)}   // 🧩 fotos del mosaico (setup_mosaico.sql)
 SOP_OK=d.sop!==undefined;if(SOP_OK){const o=Math.min(100,Math.max(60,+d.sop||100));if(o!==(S.sop||100)){S.sop=o;NIEBC.k=null}}
 VST_OK=d.vista!==undefined;if(VST_OK){const v=d.vista==null?null:+d.vista||null,f=d.memf!==false;if(v!==(S.vista||null)||f!==(S.memf!==false)){S.vista=v;S.memf=f;VISC.k=null;LUZC.k=null}}
 MEM_OK=d.ex!==undefined;if(MEM_OK){S.mem=d.mem!==false;S.mg=d.mg!==false;const q=S.mem+'|'+S.mg;if(q!==MEMQK){MEMQK=q;MEMN=null;MEMK=null}   // cambió qué se recuerda o si se comparte: todo de nuevo
  if(d.ex!==MEMK){MEMK=d.ex;cargarMem()}}
 // con sombras, las trampas le llegan al jugador según lo que ve: si se movió su PJ o cambiaron paredes/puertas, se vuelven a pedir
 if(modo==='jug'&&AG_OK&&d.trv!==undefined){const k='t'+d.trv;if(k!==PJSIG){PJSIG=k;pideAgr=true}}   // la base avisa si cambió qué trampas ve (setup_vision_rapida.sql)
 else if(modo==='jug'&&S.som&&AG_OK){const k=d.mu+'|'+S.luz+'|'+(S.vista||0)+'|'+JSON.stringify(S.lz)+'|'+S.fichas.filter(f=>f.tipo==='pj'&&(TV||S.vg||f.jugador===S.yo)).map(f=>f.a+','+f.b+','+(f.al|0)+','+voDe(f)+','+(f.talla|0)).join(';');if(k!==PJSIG){PJSIG=k;pideAgr=true}}
 if(pideAgr)cargarAgr();
 if(modo==='dm')pintarSom();
 if(sel&&!ficha(sel))sel=null;if(PAS_OK!==(d.pas!==undefined)){PAS_OK=d.pas!==undefined;OBJ_P=pasDef(OBJS[OBJ_I]);pintarObjOpts()}S.pas=d.pas||null;EFS_OK=d.efs!==undefined;EFE_OK=d.efe!==undefined;AUR_OK=d.aur!==undefined;AB_OK=d.aub!==undefined;FR_OK=d.fre!==undefined;S.fre=d.fre!==false;S.inc=d.inc||null;S.sil=Array.isArray(d.sil)?d.sil:[];{const ok=d.osc?JSON.stringify(d.osc):'';if(ok!==(S.oscK||'')){S.osc=d.osc||null;S.oscK=ok;VISC.k=null;LUZC.k=null}}{const p0=S.pau;S.pau=d.pau||null;if(p0&&!S.pau&&modo==="jug"&&!TV&&!primera&&S.activo&&(!S.cmb||cmbMio()))setTimeout(()=>avisoMapa(S.cmb?"▶ Listo: podés seguir con tu turno.":"▶ Listo: ya se pueden mover."),80)}OPO=d.opo||null;if(OPO)S.oport=OPO.on!==false;pintarFr();pintarOp();ZN_OK=d.zon!==undefined;ZON=d.zon||null;efMira();AUB=Array.isArray(d.aub)?d.aub:[];ALZ_OK=d.efv!==undefined;setEf((d.ef||[]).map(x=>({...x,sg:(d.efs||{})[x.id],v:(d.efv||{})[x.id]||null})));if(modo==='jug')concCargar();else concEfMira();if(ZNM&&!(ZNM.pon||(ZNM.ef?EF.some(g=>g.id===ZNM.ef):ficha(ZNM.id))))ZNM=null;pintarZn();
 if(bgCambio&&modo==='dm'&&!primera&&!pend){undoLimpiar();mapaCambio()}   // otra pantalla (o una escena) abrió otro mapa: ↶ no puede traer cosas del anterior
 if(bgCambio)ponerBg(c.bg.tipo,c.bg.url,{save:false});
 else{if(primera){const m=$('mundo');m.style.width=S.W+'px';m.style.height=S.H+'px';encuadrar()}refrescar()}
 if(modo==='dm'){CFGB=cfgFila();CFGB.bg_tipo=c.bg.tipo||'';CFGB.bg_url=c.bg.url||''}
 primera=false;camTV()}
// después de un refresco: si no cambió nada de la cuadrícula ni de la visión, solo se tocan las fichas (rehacer el mapa entero era lo que trababa)
var REFK=null;
function refK(){return [S.W,S.H,OX(),OY(),S.size,S.forma,S.orient,S.ver,S.color,S.alpha,S.som,S.luz,S.vista,S.memf,S.sop,S.mem,S.mg,S.vg,S.yo,S.deleg,NB_PREV,PREV_J,conBg(),S.fit,
 S.nb.length&&NB_PREV?S.fichas.filter(f=>f.tipo==='pj').map(f=>f.id+f.a+','+f.b+f.vis).join():''].join('|')}
function refrescar(){const k=refK(),s=$('svg');
 if(primera||k!==REFK||!$('gridP')||s._k!==k){REFK=k;todo(false);s._k=k;return}
 pintarCapas();pintarSel();const f=ficha(sel);setHl('hs',f?huella(f):null);if(REG_ON)cjPintar();pintarFichas();syncUI()}
var VERU=-1e9,VERD=0,VERF=0,VERT=0;   // cuándo volvió el último refresco, cuánto tardó, cuántos hay en camino y el que está esperando
async function ver(forzar){
 if(modo==='local')return;
 if(!forzar&&(document.hidden||G||ocupado()))return;
 if(!forzar){   // los avisos y la consulta de respaldo dejan aire entre uno y otro: cuanto más tarda la base, más se espera
  const q=VERU+Math.min(8000,Math.max(800,VERD*3))-performance.now();
  if(VERF||q>0){if(!VERT)VERT=setTimeout(()=>{VERT=0;ver()},Math.max(250,q));return}}
 const np=NPASO,t0=performance.now();VERF++;let r;try{r=await sb.rpc(TV?'tablero_ver_tv':'tablero_ver')}finally{VERF--;VERU=performance.now();VERD=VERU-t0}if(r.error||!r.data)return;
 if(np!==NPASO&&!CAMINANDO&&forzar!=='todo')return;   // se pidió antes de una caminata que ya terminó: esa ya pidió uno más nuevo
 VERNP=np;puSabe('tab',r.data.pl);
 const k=claveEf(r.data);if(!forzar&&k===ULT)return;ULT=k;if(forzar==='todo'){AGK=-1;NBK=null;MUK=null;MEMK=null;MEMN=null}   // solo 'todo' (falló algo o cambió el mapa) vuelve a bajar lo que no cambió de versión
 const antes=$('vista').style.display==='none';aplicar(r.data);
 if(antes&&$('vista').style.display!=='none'){encuadrar();CAMK='';camTV(true)}}

/* ---------- controles ---------- */
$('bForma').onclick=()=>cambiarGrid(()=>{S.forma=S.forma==='hex'?'cuad':'hex'});
$('bOri').onclick=()=>cambiarGrid(()=>{S.orient=S.orient==='punta'?'plano':'punta'});
$('verC').onchange=e=>{S.ver=e.target.checked;todo()};
$('colC').oninput=e=>{S.color=e.target.value;todo()};
$('sizeR').oninput=e=>{S.size=+e.target.value;todo()};
$('alR').oninput=e=>{S.alpha=e.target.value/100;todo()};
$('oxR').oninput=e=>{S.ox=+e.target.value;todo()};
$('oyR').oninput=e=>{S.oy=+e.target.value;todo()};
/* ---------- tamaño del mapa (tanda 2) ---------- */
const dimCeldas=()=>({w:clamp(Math.round((S.W-padW())/colW()),1,999),h:clamp(Math.round((S.H-padH())/rowH()),1,999)});
const dimFija=()=>conBg()&&!S.fit;   // con foto (sin estirar) el mapa toma el tamaño de la foto
function pintarDim(){if(!$('dimDet'))return;
 const c=dimCeldas(),pies=n=>fmt(n),t=c.w+' × '+c.h+' celdas';
 $('dimRes').textContent='('+t+(S.cw==null&&!conBg()?', automático':'')+')';
 $('dimTxt').innerHTML='<b>'+c.w+' × '+c.h+'</b><br>'+pies(c.w)+' × '+pies(c.h);
 if(document.activeElement!==$('dimW'))$('dimW').value=c.w;if(document.activeElement!==$('dimH'))$('dimH').value=c.h;
 $('dimFitL').style.display=conBg()?'':'none';$('dimFit').checked=!!S.fit;
 const fija=dimFija();
 document.querySelectorAll('#dimDet .dimlado button,#dimPre button,#dimOk').forEach(b=>{const lt=b.dataset.l==='l'||b.dataset.l==='t';b.disabled=fija||(lt&&conBg())});
 $('dimW').disabled=$('dimH').disabled=fija;
 $('dimInfo').textContent=modo==='dm'&&!DIM_OK?'Para cambiar el tamaño corré setup_tablero13.sql en Supabase.':
  fija?'Con una foto de fondo el mapa mide lo que mide la foto. Tildá "Estirar la foto" para elegir el tamaño en celdas.':
  conBg()?'Con foto de fondo se agrega o saca solo a la derecha y abajo (la foto se estira).':
  'Agregar a la izquierda o arriba no mueve nada: las fichas quedan en su lugar. Cada mapa guardado recuerda su tamaño.'}
function fueraDelMapa(){const W=S.W,H=S.H,f=p=>p.x<0||p.y<0||p.x>W||p.y>H;
 return{f:S.fichas.filter(x=>f(centroFicha(x))).length,g:S.agr.filter(g=>f(centroCelda(g.a,g.b))).length,n:S.nb.filter(c=>f(centroCelda(c.a,c.b))).length}}
// aplica un cambio de tamaño; si deja cosas afuera, pregunta antes (no se borran: vuelven a verse al agrandar)
function cambiarDim(fn){
 if(modo==='dm'&&!DIM_OK){aviso('Para cambiar el tamaño del mapa corré setup_tablero13.sql en Supabase.');pintarDim();return}
 if(dimFija()){pintarDim();return}
 const prev={cw:S.cw,ch:S.ch,ex:S.ex,ey:S.ey},a=fueraDelMapa();
 if(S.cw==null||S.ch==null){const c=dimCeldas();S.cw=clamp(c.w,4,DIMX);S.ch=clamp(c.h,4,DIMX)}
 fn();if(S.cw!=null){S.cw=clamp(S.cw,4,DIMX);S.ch=clamp(S.ch,4,DIMX)}S.ex=clamp(S.ex|0,-EXX,EXX);S.ey=clamp(S.ey|0,-EXX,EXX);medidas();
 const b=fueraDelMapa(),txt=[b.f>a.f?(b.f-a.f)+' ficha'+(b.f-a.f>1?'s':''):'',b.g>a.g?(b.g-a.g)+' agregado'+(b.g-a.g>1?'s':''):'',b.n>a.n?(b.n-a.n)+' celda'+(b.n-a.n>1?'s':'')+' de niebla':''].filter(Boolean);
 if(txt.length&&!confirm('Al achicar quedan afuera del mapa: '+txt.join(', ')+'.\nNo se borran: vuelven a aparecer si lo agrandás de nuevo. ¿Seguir?')){Object.assign(S,prev);medidas();pintarDim();return}
 todo();const c=dimCeldas();estado('Mapa de '+c.w+' × '+c.h+' celdas ('+fmt(c.w)+' × '+fmt(c.h)+').')}
$('dimDet').addEventListener('click',e=>{const b=e.target.closest('.dimlado button');if(!b)return;
 const p=+$('dimPaso').value||5,d=(+b.dataset.d)*p,l=b.dataset.l;
 cambiarDim(()=>{if(l==='r'||l==='l'){const n=clamp(S.cw+d,4,DIMX),real=l==='l'?clamp(n-S.cw,-EXX-S.ex,EXX-S.ex):n-S.cw;S.cw+=real;if(l==='l')S.ex+=real}
  else{const n=clamp(S.ch+d,4,DIMX),real=l==='t'?clamp(n-S.ch,-EXX-S.ey,EXX-S.ey):n-S.ch;S.ch+=real;if(l==='t')S.ey+=real}})});
$('dimPre').onclick=e=>{const b=e.target.closest('[data-w]');if(b)cambiarDim(()=>{S.cw=+b.dataset.w;S.ch=+b.dataset.h})};
$('dimOk').onclick=()=>cambiarDim(()=>{S.cw=parseInt($('dimW').value)||S.cw;S.ch=parseInt($('dimH').value)||S.ch});
$('dimFit').onchange=e=>{if(modo==='dm'&&!DIM_OK){e.target.checked=false;aviso('Para estirar la foto corré setup_tablero13.sql en Supabase.');return}
 S.fit=e.target.checked;if(S.fit&&S.cw==null){const c=dimCeldas();S.cw=clamp(c.w,4,DIMX);S.ch=clamp(c.h,4,DIMX)}
 medidas();encajar();todo()};
$('dimAuto').onclick=()=>{if(S.cw==null&&!S.ex&&!S.ey&&!S.fit){estado('El mapa ya tiene el tamaño automático.');return}
 if(!confirm('¿Volver al tamaño automático ('+(conBg()?'el de la foto':'2800 × 2000 px')+')? Lo agregado a la izquierda o arriba se quita.'))return;
 cambiarDim(()=>{S.cw=null;S.ch=null;S.ex=0;S.ey=0;S.fit=false})};
$('fileIn').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f&&fondoOk())desdeArchivo(f)};
$('bUrl').onclick=()=>{const u=$('urlIn').value.trim();if(!/^https?:\/\//i.test(u)){aviso('Pegá una URL que empiece con http:// o https://');return}if(!fondoOk())return;
 aviso('',true);const viejo=S.bg.url;ponerBg(tipoUrl(u),u,{save:true});if(modo==='dm'&&viejo&&viejo!==u)borrarArchivoBg(viejo)};
$('bQuitarBg').onclick=()=>{aviso('',true);const viejo=S.bg.url;ponerBg('','',{save:true});if(modo==='dm'&&viejo)borrarArchivoBg(viejo)};
$('bAct').onclick=()=>{S.activo=!S.activo;syncUI();persistirCfg();estado(S.activo?'Los jugadores ya ven el tablero.':'Tablero oculto para los jugadores.')};
$('jugMueve').onchange=e=>{S.mover=e.target.checked;persistirCfg();estado(S.mover?'Cada jugador puede mover su propia ficha.':'Solo vos movés las fichas.')};
$('xp1On').onchange=e=>{S.xp1=e.target.checked;persistirCfg();estado(S.xp1?'👣 Exploración de a una casilla: fuera de combate cada jugador toca una celda vecina por vez (útil en niebla o en un campo minado).':'Exploración: los jugadores vuelven a elegir el destino y la ficha camina sola.')};
$('frOn').onchange=e=>{S.fre=e.target.checked;frMandar({op:'auto',on:S.fre});estado(S.fre?'👁 Cuando descubran una criatura se frenan todos y te aviso.':'Freno al descubrir criaturas apagado.')};
$('opOn').onchange=e=>{S.oport=e.target.checked;persistirCfg();pintarOp();pintarAg();estado(S.oport?'⚡ Se avisa cuando alguien se aleja de un enemigo que puede pegarle.':'Aviso de ataque de oportunidad apagado.')};
$('pasA').onchange=e=>{S.pas={...S.pas,a:e.target.checked};persistirCfg();estado(S.pas.a?'🧭 Los jugadores tocan el destino y ven el camino antes de caminar.':'🧭 Apagado: los jugadores dibujan su camino arrastrando la ficha.')};
$('pasP').onchange=e=>{S.pas={...S.pas,p:e.target.checked};persistirCfg();estado(S.pas.p?'⚠ El camino de los jugadores marca ataques, áreas y trampas a la vista.':'⚠ Apagado: los jugadores no reciben avisos de peligro al moverse.')};
$('xpOn').onchange=e=>{S.xp=e.target.checked;$('xp1L').style.display=VU_OK&&S.xp?'':'none';persistirCfg();estado(S.xp?'🚶 Exploración: fuera de combate las fichas de los jugadores caminan casilla por casilla (no atraviesan paredes y se frenan si encuentran algo).':'Exploración apagada: fuera de combate los jugadores mueven su ficha de un salto.')};

function centroVista(){const r=rect(),w=aMundo(r.left+r.width/2,r.top+r.height/2),c=celdaEn(w.x,w.y);return{a:clamp(c.a,-400,400),b:clamp(c.b,-400,400)}}
function celdaLibre(c0,ocup,talla){const off=offsets(talla||3,0);let i=0;while(i<400&&off.some(o=>ocup.has((c0.a+i+o[0])+','+(c0.b+o[1]))))i++;
 const c={a:clamp(c0.a+i,-500,500),b:c0.b};off.forEach(o=>ocup.add((c.a+o[0])+','+(c.b+o[1])));return c}
const ocupadas=()=>{const s=new Set(mapaObj(true).keys());S.fichas.forEach(f=>huella(f).forEach(c=>s.add(c.a+','+c.b)));return s};
function agregar(tipo){
 if(S.fichas.length>=60){aviso('Máximo 60 fichas.');return}
 const n=S.fichas.filter(f=>f.tipo===tipo&&!f.jugador&&!f.cid).length,c=celdaLibre(centroVista(),ocupadas());
 const f=normFicha({id:nuevoId(),tipo,nombre:(tipo==='pj'?'PJ ':'Criatura ')+(n+1),em:EMO[tipo][n%EMO[tipo].length],a:c.a,b:c.b});
 S.fichas.push(f);sel=f.id;aviso('',true);pintarFichas();pintarHl();persistirF([f]);estado(f.nombre+' agregado.');alCmb([f])}
$('bPJ').onclick=()=>agregar('pj');
// agrega "cant" NPC iguales (con número si no se les puso nombre), cada uno en un lugar libre según su tamaño
function agregarNPC(em,nom,auto,talla,cant,cx){cant=clamp(cant|0||1,1,10);talla=talla||3;
 if(S.fichas.length+cant>60){aviso('Máximo 60 fichas (quedan '+Math.max(0,60-S.fichas.length)+' lugares).');return}
 const ocup=ocupadas(),c0=cx||centroVista(),nuevas=[];let n=S.fichas.filter(f=>f.tipo==='npc'&&f.em===em).length;
 for(let i=0;i<cant;i++){const c=celdaLibre(c0,ocup,talla),num=auto&&(n||cant>1)?' '+(n+1):'';n++;
  nuevas.push(normFicha({id:nuevoId()+i,tipo:'npc',nombre:(nom.slice(0,30-num.length)+num),em,talla,a:c.a,b:c.b}))}
 S.fichas.push(...nuevas);sel=nuevas[nuevas.length-1].id;aviso('',true);pintarFichas();pintarHl();persistirF(nuevas);alCmb(nuevas);
 estado(cant>1?'Se agregaron '+cant+' × '+em+' '+nom+'.':nuevas[0].nombre+' agregado.')}
// NPC y animales: grilla con categorías, buscador y recientes (como los objetos). Se elige el icono y se toca ＋ Agregar.
let NPC_I=0,NPC_CAT='',NPC_REC=[];
function cargarNpcRec(){try{NPC_REC=JSON.parse(localStorage.getItem('valdoriaNpcRec1')||'[]').filter(x=>Array.isArray(x)&&NPCS.some(o=>o[0]===x[0]&&o[1]===x[1])).slice(0,8)}catch(e){NPC_REC=[]}}
function npcReciente(i){const o=NPCS[i];if(!o)return;tlRecSumar({k:'npc',e:o[0],n:o[1]});NPC_REC=[[o[0],o[1]]].concat(NPC_REC.filter(x=>!(x[0]===o[0]&&x[1]===o[1]))).slice(0,8);
 try{localStorage.setItem('valdoriaNpcRec1',JSON.stringify(NPC_REC))}catch(e){}pintarNpcRec()}
const npcBtn=i=>{const o=NPCS[i];return '<button class="objic npcic'+(i===NPC_I?' on':'')+'" data-i="'+i+'" title="'+esc(o[1])+' ('+TALLAS[o[3]-1]+')"><span>'+o[0]+'</span><small>'+esc(o[1])+'</small></button>'};
function pintarNpcRec(){const l=NPC_REC.map(x=>NPCS.findIndex(o=>o[0]===x[0]&&o[1]===x[1])).filter(i=>i>=0);
 $('npcRec').innerHTML=l.length?'<small style="flex-basis:100%">Recientes:</small>'+l.map(npcBtn).join(''):''}
function pintarNpcLista(){const q=String($('npcQ').value||'').trim().normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
 $('npcCats').innerHTML=NPCCAT.map(([k,t])=>'<button class="arb'+(k===NPC_CAT?' on':'')+'" data-c="'+k+'">'+t+'</button>').join('');
 const l=NPCS.map((o,i)=>i).filter(i=>(!NPC_CAT||NPCS[i][2]===NPC_CAT)&&(!q||NPCS[i][1].normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().includes(q)));
 $('npcIcons').innerHTML=l.map(npcBtn).join('')||'<small><i>No hay NPC con ese nombre.</i></small>';pintarNpcRec();pintarNpcInfo()}
function pintarNpcInfo(){const o=NPCS[NPC_I];$('npcNom').placeholder='Nombre (si lo dejás vacío: '+o[1]+')';
 $('npcInfo').textContent='Elegido: '+o[0]+' '+o[1]+' · '+TALLAS[o[3]-1]+'. Tocá ＋ Agregar (con Cant. ponés varios juntos, ej. una manada de lobos). Después podés cambiarle el tamaño con 📐.'}
function elegirNpc(i){if(!NPCS[i])return;NPC_I=i;document.querySelectorAll('.npcic').forEach(b=>b.classList.toggle('on',+b.dataset.i===i));pintarNpcInfo()}
$('npcCats').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;NPC_CAT=b.dataset.c;pintarNpcLista()};
$('npcQ').oninput=pintarNpcLista;
$('npcIcons').onclick=$('npcRec').onclick=e=>{const b=e.target.closest('.npcic');if(b)elegirNpc(+b.dataset.i)};
$('npcDet').addEventListener('toggle',()=>{if($('npcDet').open&&!$('npcIcons').innerHTML)pintarNpcLista()});
const addNpc=()=>{const x=NPCS[NPC_I];if(!x)return;const nom=$('npcNom').value.trim();
 agregarNPC(x[0],nom||x[1],!nom,x[3],parseInt($('npcCant').value)||1);npcReciente(NPC_I);$('npcNom').value=''};
$('bNpc').onclick=addNpc;
$('npcNom').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addNpc()}};
cargarNpcRec();
$('bCR').onclick=()=>agregar('criatura');
const elegida=()=>{const f=ficha(sel);if(!f)aviso('Primero tocá una ficha para elegirla.');else aviso('',true);return f};
$('bLimpiar').onclick=()=>{
 if(!S.fichas.length&&!S.bg.tipo){aviso('El tablero ya está vacío.',true);return}
 const n=S.fichas.length;
 if(n&&!confirm('¿Limpiar el tablero? Se quitan TODAS las fichas ('+n+'). Lo podés deshacer con ↶.'))return;
 const sinFondo=S.bg.tipo?confirm('¿Quitar también el fondo?\n\nAceptar = quitar el fondo también\nCancelar = dejar el fondo'):false;
 const todas=S.fichas.slice();aviso('',true);S.fichas=[];sel=null;RG=null;pintarFichas();pintarHl();dibujarRegla();pintarPJs();if(n)cmbSacar(todas);
 if(n){if(modo==='dm')op(sb.from('tablero_fichas').delete().neq('id',''));else guardarLocal()}
 if(sinFondo){const viejo=S.bg.url;ponerBg('','',{save:true});if(modo==='dm'&&viejo)borrarArchivoBg(viejo)}
 estado('Tablero limpio'+(sinFondo?' (sin fondo).':'.'))};
$('bDel').onclick=()=>{const f=elegida();if(f)$('sbDel').click()};
$('bRen').onclick=()=>{const f=elegida();if(!f)return;const n=prompt('Nombre de la ficha',f.nombre);if(n===null||!n.trim())return;f.nombre=n.trim().slice(0,30);pintarFichas();persistirF([f])};
// tamaño de la ficha elegida (D&D 2024): el ancla no se mueve, así la ficha sigue ocupando la celda que ocupaba
$('tamSel').innerHTML='<option value="">(elegí una ficha)</option>'+TALLAS.map((t,i)=>'<option value="'+(i+1)+'">'+t+'</option>').join('');
$('tamSel').onchange=e=>{const f=ficha(sel),t=+e.target.value;
 if(!f){e.target.value='';aviso('Primero tocá una ficha para elegirla.');return}
 if(!(t>=1&&t<=6)){syncTam();return}
 if(modo==='dm'&&!TALLA_OK){syncTam();aviso('Para usar los 6 tamaños corré setup_tablero11.sql en Supabase.');return}
 aviso('',true);f.talla=t;f.tam=t>=4?2:1;pintarFichas();pintarHl();persistirF([f]);
 estado(f.nombre+': tamaño '+TALLAS[t-1]+' ('+(S.forma==='hex'?INFO_T.hex:INFO_T.cuad)[t-1]+').'+choqueTxt(f))};
// gira el triángulo del tamaño Grande en hexágonos (6 posiciones)
$('bRot').onclick=()=>{const f=elegida();if(!f)return;
 if(!(S.forma==='hex'&&f.talla===4)){aviso('Solo el tamaño Grande en hexágonos se puede girar.');return}
 if(modo==='dm'&&!TALLA_OK){aviso('Para girar fichas corré setup_tablero11.sql en Supabase.');return}
 f.rot=(f.rot+1)%6;pintarFichas();pintarHl();persistirF([f]);estado(f.nombre+' girado.'+choqueTxt(f))};
$('bVis').onclick=()=>{const f=elegida();if(!f)return;f.vis=f.vis===false;pintarFichas();persistirF([f]);estado(f.nombre+(f.vis===false?' quedó oculta para los jugadores.':' ahora la ven los jugadores.'))};
// personajes disponibles (el activo de cada jugador), con su retrato y su nombre
const retrato=id=>sb.storage.from('retratos').getPublicUrl(id+'.jpg').data.publicUrl;
const hoySi=id=>!window.HOY||HOY.si(id);   // 👥 quiénes juegan hoy (hoy.js)
async function leerPJs(){
 const[pr,fi]=await Promise.all([sb.from('profiles').select('id,username,nombre,is_dm,es_actual,borrado_en'),sb.from('fichas').select('user_id,nom:datos->>nombre,vel:datos->>vel')]);
 if(pr.error){aviso(pr.error.message);return null}
 const nom={},velm={};(fi.data||[]).forEach(x=>{nom[x.user_id]=(x.nom||'').trim();velm[x.user_id]=leerVel(x.vel)});
 return(pr.data||[]).filter(p=>!p.is_dm&&p.es_actual!==false&&!p.borrado_en).map(p=>({id:p.id,username:p.username,nombre:(nom[p.id]||p.nombre||p.username),vel:velm[p.id]==null?30:velm[p.id]}))
  .sort((a,b)=>hoySi(b.id)-hoySi(a.id)||a.nombre.localeCompare(b.nombre,'es'))}
function pintarPJs(){const ya=new Set(S.fichas.filter(f=>f.jugador).map(f=>f.jugador)),v=$('pjSel').value;
 $('pjSel').innerHTML=PJS.map(p=>'<option value="'+esc(p.id)+'">'+(ya.has(p.id)?'✅ ':'')+esc(p.nombre)+(p.nombre!==p.username?' ('+esc(p.username)+')':'')+(hoySi(p.id)?'':' · hoy no juega')+'</option>').join('')||'<option value="">(no hay personajes)</option>';
 if([...$('pjSel').options].some(o=>o.value===v))$('pjSel').value=v}
async function cargarPJs(){if(Date.now()-ultPJ<4000)return;ultPJ=Date.now();const l=await leerPJs();if(l){PJS=l;pintarPJs()}}
$('pjSel').addEventListener('focus',cargarPJs);$('pjSel').addEventListener('pointerdown',cargarPJs);
$('bPJd').onclick=()=>{const p=PJS.find(x=>x.id===$('pjSel').value);if(!p){aviso('Elegí un personaje de la lista.');return}
 if(S.fichas.some(f=>f.jugador===p.id)){aviso(p.nombre+' ya está en el tablero.');return}
 if(S.fichas.length>=60){aviso('Máximo 60 fichas.');return}
 const c=celdaLibre(centroVista(),ocupadas()),f=normFicha({id:nuevoId(),tipo:'pj',nombre:p.nombre.slice(0,30),em:'🧙',imagen:retrato(p.id),a:c.a,b:c.b,jugador:p.id,vel:p.vel});
 S.fichas.push(f);sel=f.id;aviso('',true);pintarFichas();pintarHl();persistirF([f]);pintarPJs();estado(f.nombre+' agregado.');alCmb([f])};
// una ficha por cada jugador que todavía no está
$('bJugs').onclick=async()=>{
 const lista=await leerPJs();if(!lista)return;PJS=lista;
 const ya=new Set(S.fichas.filter(f=>f.jugador).map(f=>f.jugador)),ocup=ocupadas(),c0=centroVista(),nuevas=[];
 lista.filter(p=>!ya.has(p.id)&&hoySi(p.id)).forEach(p=>{
  const c=celdaLibre(c0,ocup);
  nuevas.push(normFicha({id:nuevoId(),tipo:'pj',nombre:p.nombre.slice(0,30),em:'🧙',imagen:retrato(p.id),a:c.a,b:c.b,jugador:p.id,vel:p.vel}))});
 if(!nuevas.length){aviso('Todos los que juegan hoy ya tienen su ficha en el tablero.',true);return}
 if(S.fichas.length+nuevas.length>60){aviso('Se pasaría de 60 fichas.');return}
 aviso('',true);S.fichas.push(...nuevas);pintarFichas();persistirF(nuevas);pintarPJs();alCmb(nuevas);estado('Se agregaron '+nuevas.length+' ficha'+(nuevas.length==1?'':'s')+' de jugadores.')};
// criatura del bestiario (con su foto)
const crTraer=()=>AJU.traer('id,nombre,tipo,imagen,vel:datos->>vel,tam:datos->>tamano',q=>q.order('nombre'));
const crRecarga=()=>crTraer().then(x=>{if(!x.error){CRS=x.data||[];opcionesCR();pintarCrFav()}});   // recién guardaron una ⭐
function opcionesCR(){const q=sinTil($('crQ').value.trim()),v=$('crSel').value;
 $('crSel').innerHTML=AJU.grupos(CRS.filter(c=>!q||sinTil(c.nombre).includes(q)),c=>'<option value="'+c.id+'">'+esc(c.nombre)+' · '+esc(c.tipo)+'</option>')||'<option value="">(sin resultados)</option>';
 if([...$('crSel').options].some(o=>o.value===v))$('crSel').value=v}
$('crQ').oninput=opcionesCR;
$('bCrB').onclick=()=>{const c=CRS.find(x=>String(x.id)===$('crSel').value);if(!c){aviso('Elegí una criatura de la lista.');return}
 if(S.fichas.length>=60){aviso('Máximo 60 fichas.');return}
 ponerCr(c,null,1)};
// pone "cant" copias de una criatura del bestiario: en la celda c0 (o la más cercana libre) o, sin celda, en el centro de la vista
function ponerCr(c,c0,cant){cant=clamp(cant|0||1,1,10);
 if(S.fichas.length+cant>60){aviso('Máximo 60 fichas (quedan '+Math.max(0,60-S.fichas.length)+' lugares).');return}
 const tl=tallaDe(c.tam),ocup=ocupadas(),base=c0||centroVista(),nuevas=[],v=velCr(c.vel);let n=S.fichas.filter(f=>f.cid===c.id).length;
 for(let i=0;i<cant;i++){const p=celdaLibre(base,ocup,tl);offsets(tl,0).forEach(o=>ocup.add((p.a+o[0])+','+(p.b+o[1])));
  nuevas.push(normFicha({id:nuevoId()+i,tipo:'criatura',nombre:(c.nombre+(n?' '+(n+1):'')).slice(0,30),em:'👹',imagen:c.imagen||'',talla:tl,a:p.a,b:p.b,cid:c.id,vel:v==null?30:v}));n++}
 S.fichas.push(...nuevas);sel=nuevas[nuevas.length-1].id;aviso('',true);pintarFichas();pintarHl();persistirF(nuevas);alCmb(nuevas);crReciente(c.id);
 estado(nuevas.length>1?nuevas.length+' × '+c.nombre+' agregadas.':nuevas[0].nombre+' agregada.')}
// ⭐ criaturas a mano: 10 casilleros (localStorage valdoriaCrFav1) + recientes. Un toque = al centro de la vista; con 📌 = donde tocás el mapa
var CRFAV=[],CRREC=[],CRED=-1,CRCAMBIA=false,CRSM=false,CRSELLO=null;
try{CRFAV=JSON.parse(localStorage.getItem('valdoriaCrFav1')||'[]')}catch(e){}
try{CRREC=JSON.parse(localStorage.getItem('valdoriaCrRec1')||'[]')}catch(e){}
if(!Array.isArray(CRFAV))CRFAV=[];CRFAV=Array.from({length:10},(_,i)=>CRFAV[i]==null?null:CRFAV[i]);if(!Array.isArray(CRREC))CRREC=[];
const crDe=id=>id==null?null:CRS.find(x=>x.id===id)||null;
function crGuardar(){try{localStorage.setItem('valdoriaCrFav1',JSON.stringify(CRFAV));localStorage.setItem('valdoriaCrRec1',JSON.stringify(CRREC))}catch(e){}}
function crReciente(id){tlRecSumar({k:'cr',id});CRREC=[id].concat(CRREC.filter(x=>x!==id)).slice(0,8);crGuardar();pintarCrFav()}
const crCara=c=>(c.imagen?'<img src="'+esc(c.imagen)+'" alt="" loading="lazy">':'<span>👹</span>')+'<small>'+(c.especial?'⭐ ':'')+esc(c.nombre)+'</small>';
function pintarCrFav(){const g=$('crFav');if(!g)return;
 g.innerHTML=CRFAV.map((id,i)=>{const c=crDe(id);return c?'<button type="button" data-cf="'+i+'" class="'+((CRSM&&CRSELLO===c.id)||CRED===i?'on':'')+'" title="'+esc(c.nombre)+' · '+esc(c.tipo||'')+'">'+crCara(c)+'</button>'
  :'<button type="button" data-cf="'+i+'" class="vac'+(CRED===i?' on':'')+'" title="Casillero vacío: tocalo para elegir una criatura"><span>＋</span><small>'+(i+1)+'</small></button>'}).join('');
 const R=CRREC.map(crDe).filter(Boolean);
 $('crRec').innerHTML=R.length?'<small>Recientes:</small> '+R.map(c=>'<button type="button" data-cr="'+c.id+'" style="padding:1px 6px;margin:0'+(CRSM&&CRSELLO===c.id?';outline:3px solid #c9a227':'')+'">'+(c.imagen?'<img src="'+esc(c.imagen)+'" alt="" style="width:18px;height:18px;border-radius:50%;object-fit:cover;vertical-align:middle"> ':'👹 ')+esc(c.nombre)+'</button>').join(' '):'';
 $('crSello').classList.toggle('on',CRSM);$('crFavEd').classList.toggle('on',CRCAMBIA);
 const s=crDe(CRSELLO);
 $('crFavI').textContent=CRCAMBIA?'✏ Tocá el casillero que querés cambiar.':CRSM?(s?'📌 Cada toque en el mapa pone '+(+$('crCant').value>1?$('crCant').value+' × ':'')+s.nombre+'. Tocá 📌 de nuevo para terminar.':'📌 Elegí una criatura (casillero o reciente) y después tocá el mapa.'):'Tocá una criatura para ponerla en el centro de lo que ves. Los casilleros vacíos (＋) se llenan desde el bestiario.'}
function crPkAbrir(i){CRED=i;$('crFavPk').hidden=false;$('crFavPkT').textContent='Casillero '+(i+1)+': elegí una criatura';$('crFavQ').value='';crPkPintar();pintarCrFav();try{$('crFavQ').focus()}catch(e){}}
function crPkCerrar(){CRED=-1;$('crFavPk').hidden=true;pintarCrFav()}
function crPkPintar(){const q=sinTil($('crFavQ').value.trim()),L=CRS.filter(c=>!q||sinTil(c.nombre).includes(q)||sinTil(c.tipo).includes(q)||c.especial&&q==='especial').sort((a,b)=>(b.especial?1:0)-(a.especial?1:0)).slice(0,20);
 $('crFavL').innerHTML=L.map(c=>'<button type="button" data-pk="'+c.id+'" title="'+esc(c.tipo||'')+'">'+crCara(c)+'</button>').join('')||'<small><i>'+(CRS.length?'No hay criaturas con ese nombre.':'El bestiario está vacío (o todavía no cargó).')+'</i></small>'}
function crUsar(c){if(!c)return;if(CRSM){CRSELLO=c.id;pintarCrFav();return}ponerCr(c,null,parseInt($('crCant').value)||1)}
$('crFav').onclick=e=>{const b=e.target.closest('[data-cf]');if(!b)return;const i=+b.dataset.cf,c=crDe(CRFAV[i]);
 if(!c||CRCAMBIA){CRCAMBIA=false;crPkAbrir(i);return}crUsar(c)};
$('crRec').onclick=e=>{const b=e.target.closest('[data-cr]');if(b)crUsar(crDe(+b.dataset.cr))};
$('crFavL').onclick=e=>{const b=e.target.closest('[data-pk]');if(!b||CRED<0)return;CRFAV[CRED]=+b.dataset.pk;crGuardar();crPkCerrar()};
$('crFavQ').oninput=crPkPintar;
$('crFavVac').onclick=()=>{if(CRED<0)return;CRFAV[CRED]=null;crGuardar();crPkCerrar()};
$('crFavX').onclick=crPkCerrar;
$('crFavEd').onclick=()=>{CRCAMBIA=!CRCAMBIA;if(CRCAMBIA){CRSM=false;crPkCerrar()}pintarCrFav()};
$('crSello').onclick=()=>{CRSM=!CRSM;CRCAMBIA=false;if(!CRSM)CRSELLO=null;pintarCrFav();estado(CRSM?$('crFavI').textContent:'📌 Listo: ya no se ponen criaturas tocando el mapa.')};
$('crCant').oninput=pintarCrFav;
// 📌 toque en el mapa con el sello activo: pone la criatura elegida ahí (lo llama el toque de la vista)
function crSello(w){if(!CRSM||modo!=='dm'||TV)return false;const c=crDe(CRSELLO);
 if(!c){estado('📌 Primero elegí qué criatura poner (casillero o reciente).');return true}
 if(w.x<0||w.y<0||w.x>S.W||w.y>S.H)return true;
 ponerCr(c,anclaDeCentro(w.x,w.y,{talla:tallaDe(c.tam),rot:0}),parseInt($('crCant').value)||1);return true}
// ⚔ encuentros guardados: poner sus criaturas donde arrancan y guardar esas posiciones (encuentros.datos.pos = {m: mapa, c: {cid: [[a,b,visible],…]}})
let ENCT=[],ENCTP=null,CRP=null;
let ENCPED=(()=>{const v=+new URLSearchParams(location.search).get('enc');return v>0?v:null})();
function cargarEncT(){ENCTP=sb.from('encuentros').select('id,nombre,datos').order('nombre').then(x=>{ENCT=x.data||[];opcionesEnc()},()=>{});return ENCTP}
function opcionesEnc(){const s=$('encSel'),v=s.value;s.innerHTML=ENCT.length?ENCT.map(e=>'<option value="'+e.id+'">'+esc(e.nombre)+((e.datos||{}).pos?' 📍':'')+'</option>').join(''):'<option value="">(no hay encuentros guardados)</option>';
 if([...s.options].some(o=>o.value===v))s.value=v;pintarEncInfo()}
function pintarEncInfo(){const e=ENCT.find(x=>String(x.id)===$('encSel').value),el=$('encInfo');if(!e){el.textContent='';return}
 const d=e.datos||{},L=d.criaturas||[],p=d.pos,np=p&&p.c?Object.values(p.c).reduce((s,x)=>s+x.length,0):0;
 el.innerHTML=(L.length?L.map(c=>((+c.cant||1)>1?(+c.cant)+'× ':'')+esc(c.alias||c.nombre||'?')).join(', ')+(modo==='dm'?DIFI.html(L):'<br>'):'(sin criaturas)<br>')+
  (np?'📍 '+np+' posici'+(np>1?'ones':'ón')+' guardada'+(np>1?'s':'')+(p.m!=null?' en el mapa «'+esc(nomMapa(p.m)||'borrado')+'»'+(p.m===MAPA?' (el de ahora)':''):''):'Sin posiciones guardadas: aparecen en el centro de la pantalla.')}
$('encSel').onchange=pintarEncInfo;
function libreCerca(c0,ocup,talla){const off=offsets(talla||3,0),ok=c=>!off.some(o=>ocup.has((c.a+o[0])+','+(c.b+o[1])));
 for(let r=0;r<=25;r++)for(let da=-r;da<=r;da++)for(let db=-r;db<=r;db++){if(Math.max(Math.abs(da),Math.abs(db))!==r)continue;
  const c={a:c0.a+da,b:c0.b+db};if(ok(c)){off.forEach(o=>ocup.add((c.a+o[0])+','+(c.b+o[1])));return c}}
 return celdaLibre(c0,ocup,talla)}
async function ponerEnc(id,pedido){const e=ENCT.find(x=>x.id==id);if(!e){aviso('Elegí un encuentro.');return}
 const d=e.datos||{},L=d.criaturas||[],pos=d.pos||null;if(!L.length){aviso('Ese encuentro no tiene criaturas.');return}
 if(pos&&pos.m!=null&&pos.m!==MAPA&&MAPS.some(m=>m.id===pos.m)&&confirm('Las posiciones de «'+e.nombre+'» se guardaron en el mapa «'+nomMapa(pos.m)+'». ¿Abrir ese mapa primero?'))await abrirMapa(pos.m);
 const usar=pos&&(pos.m==null||pos.m===MAPA)?(pos.c||{}):{},ids=new Set(L.map(c=>String(c.cid)));
 const ya=S.fichas.filter(f=>f.cid!=null&&ids.has(String(f.cid))).length;
 if(ya){if(!confirm('Ya hay '+ya+' criatura'+(ya>1?'s':'')+' de «'+e.nombre+'» en el tablero. ¿Agregar otra tanda?'))return}
 else if(pedido&&!confirm('¿Poner las criaturas de «'+e.nombre+'» en el tablero?'))return;
 const tot=L.reduce((s,c)=>s+Math.max(1,+c.cant||1),0);if(S.fichas.length+tot>60){aviso('No entran: el tablero admite 60 fichas (hay '+S.fichas.length+').');return}
 const ocul=$('encOcu').checked,ocup=ocupadas(),cen=centroVista(),cnt={},nv=[],pgE=[];let k0=0;
 L.forEach(c=>{const cr=CRS.find(x=>x.id==c.cid)||{},n=Math.max(1,+c.cant||1),key=String(c.cid),P=usar[key]||[],base=c.alias||c.nombre||cr.nombre||'Criatura',tl=tallaDe(cr.tam),vl=velCr(cr.vel);
  for(let k=0;k<n;k++){const j=cnt[key]=(cnt[key]||0)+1,q=P[j-1],cel=libreCerca(q?{a:+q[0],b:+q[1]}:cen,ocup,tl);
   nv.push(normFicha({id:nuevoId()+'e'+(k0++),tipo:'criatura',nombre:(base+(n>1?' '+(k+1):'')).slice(0,30),em:'👹',imagen:cr.imagen||'',talla:tl,a:cel.a,b:cel.b,cid:c.cid==null?null:c.cid,
    vis:ocul?false:(q&&q.length>2?!!q[2]:true),vel:vl==null?30:vl}));if(['tirar','max'].includes(c.pg))pgE.push([nv[nv.length-1].id,c.pg])}});pgEncPon(pgE);
 S.fichas.push(...nv);sel=null;aviso('',true);pintarFichas();pintarHl();persistirF(nv);pintarEncInfo();alCmb(nv);
 estado('⚔ '+nv.length+' criatura'+(nv.length>1?'s':'')+' de «'+e.nombre+'» en el tablero'+(Object.keys(usar).length?', en sus posiciones':'')+(ocul?' (ocultas: revelalas con 👁 Visibilidad)':'')+'.')}
async function guardarPosEnc(id){const e=ENCT.find(x=>x.id==id);if(!e){aviso('Elegí un encuentro.');return}
 const d=e.datos||{},L=d.criaturas||[],ids=new Set(L.filter(c=>c.cid!=null).map(c=>String(c.cid)));
 const F=S.fichas.filter(f=>f.tipo==='criatura'&&f.cid!=null&&ids.has(String(f.cid)));
 if(!F.length){aviso('No hay en el tablero criaturas de «'+e.nombre+'». Ponelas con 📍 (o desde el bestiario), acomodalas y volvé a tocar 💾.');return}
 if(!confirm('¿Guardar dónde arrancan '+F.length+' criatura'+(F.length>1?'s':'')+' de «'+e.nombre+'»'+(MAPA!=null?' en el mapa «'+nomMapa(MAPA)+'»':' (el tablero no está guardado como mapa)')+'?'))return;
 const c={};F.forEach(f=>{const k=String(f.cid);(c[k]=c[k]||[]).push([f.a,f.b,f.vis===false?0:1])});
 const nd={...d,pos:{m:MAPA,c}},r=await sb.from('encuentros').update({datos:nd}).eq('id',e.id).select('id');
 if(r.error){aviso(r.error.message);return}
 if(Array.isArray(r.data)&&!r.data.length){aviso('No podés cambiar ese encuentro: es de otro DM.');return}
 e.datos=nd;opcionesEnc();estado('📍 Posiciones de «'+e.nombre+'» guardadas.')}
$('encPoner').onclick=()=>ponerEnc(+$('encSel').value);
$('encGuardar').onclick=()=>guardarPosEnc(+$('encSel').value);
// 💾 lo que hay en el tablero como encuentro nuevo: criaturas del bestiario agrupadas (cid + alias + visible) y sus posiciones en este mapa
const baseNom=s=>String(s||'').replace(/\s+\d+$/,'').trim();
function encDeTablero(){const L=[],G={},orden=[],fuera=[];
 S.fichas.forEach(f=>{if(f.tipo==='pj')return;if(f.tipo!=='criatura'||f.cid==null){fuera.push(f.nombre||'NPC');return}
  const cr=CRS.find(x=>x.id==f.cid),b=baseNom(f.nombre),nom=cr?cr.nombre:(b||'Criatura'),alias=cr&&b&&b.toLowerCase()!==cr.nombre.toLowerCase()?b.slice(0,40):'',vis=f.vis!==false,pg=(S.cmb&&combDe(f)||{}).pg_modo||PGENC[f.id]||'prom',k=f.cid+'|'+alias+'|'+vis+'|'+pg;
  if(!G[k]){G[k]={e:{cid:f.cid,nombre:nom,cant:0,alias,visible:vis,vs:vis,vb:vis,vn:false,pg},f:[]};orden.push(k)}
  G[k].e.cant++;G[k].f.push(f)});
 const c={};orden.forEach(k=>{L.push(G[k].e);G[k].f.forEach(f=>{const q=String(f.cid);(c[q]=c[q]||[]).push([f.a,f.b,f.vis===false?0:1])})});
 return{L,c,fuera}}
async function guardarEncNuevo(){const{L,c,fuera}=encDeTablero();
 if(!L.length){aviso('No hay criaturas del bestiario en el tablero.'+(fuera.length?' Los NPC no se guardan en los encuentros.':''));return}
 await ENCTP;
 const res=L.map(e=>(e.cant>1?e.cant+'× ':'')+(e.alias||e.nombre)+(e.visible?'':' 🙈')).join(', ');
 const n=prompt('Nombre del encuentro\n('+res+')'+(fuera.length?'\nNo entran los NPC: '+fuera.join(', '):''));if(!n||!n.trim())return;
 const nom=n.trim().slice(0,80),datos={criaturas:L,pos:{m:MAPA,c}},ya=ENCT.find(e=>String(e.nombre||'').trim().toLowerCase()===nom.toLowerCase());
 let r,id=null;
 if(ya){if(!confirm('Ya existe el encuentro «'+ya.nombre+'». ¿Reemplazarlo con lo que hay en el tablero?'))return;
  r=await sb.from('encuentros').update({datos:{...(ya.datos||{}),...datos}}).eq('id',ya.id).select('id');
  if(!r.error&&Array.isArray(r.data)&&!r.data.length){aviso('«'+ya.nombre+'» es de otro DM y no lo podés cambiar. Usá otro nombre.');return}
  id=ya.id}
 else{r=await sb.from('encuentros').insert({nombre:nom,datos}).select('id');if(!r.error&&r.data&&r.data[0])id=r.data[0].id}
 if(r.error){aviso(r.error.message);return}
 await cargarEncT();if(id!=null&&ENCT.some(e=>e.id===id)){$('encSel').value=String(id);pintarEncInfo()}
 aviso('',true);estado('💾 Encuentro «'+nom+'» '+(ya?'reemplazado':'guardado')+' con '+L.reduce((s,e)=>s+e.cant,0)+' criatura'+(L.reduce((s,e)=>s+e.cant,0)>1?'s':'')+(MAPA!=null?' y sus posiciones en «'+nomMapa(MAPA)+'»':'')+'.'+(fuera.length?' Los NPC no entran en los encuentros.':''))}
$('encNuevo').onclick=guardarEncNuevo;
// ⚔ iniciar combate con lo que hay en el tablero (misma forma de cargar que combate.html: un insert con todas las filas y después arranca la ronda 1)
let CMBF=[],CMBX=null;
// con qué PG pidió el encuentro cada ficha que puso (se recuerda en este dispositivo)
let PGENC={};try{PGENC=JSON.parse(localStorage.getItem('valdoriaPgEnc')||'{}')||{}}catch(e){}
function pgEncPon(L){L.forEach(([i,m])=>{PGENC[i]=m});PGENC=Object.fromEntries(Object.entries(PGENC).slice(-200));try{localStorage.setItem('valdoriaPgEnc',JSON.stringify(PGENC))}catch(e){}}
const d20=()=>Math.floor(Math.random()*20)+1,dmod=s=>Math.floor(((s==null||s===''||isNaN(+s)?10:+s)-10)/2);
function cmbDados(s,max){const r=String(s||'').match(/(\d+)\s*d\s*(\d+)\s*([+\-]\s*\d+)?/i);if(!r)return 0;let t=0;for(let i=0;i<+r[1];i++)t+=max?+r[2]:1+Math.floor(Math.random()*+r[2]);return Math.max(1,t+(r[3]?parseInt(r[3].replace(/\s/g,'')):0))}
function cmbPG(d,m){d=d||{};if(m==='max')return Math.max(1,cmbDados(d.dados,true)||+d.pg||1);if(m==='tirar')return Math.max(1,cmbDados(d.dados,false)||+d.pg||1);return Math.max(1,+d.pg||1)}
const cmbCol=c=>sb.from('combatientes').select(c).limit(1).then(r=>!r.error,()=>false);
async function abrirCmb(pre,fr){   // fr = ⏸ las que acaban de descubrir: van tildadas con los que juegan hoy
 const F=S.fichas.filter(f=>!znF(f)&&((f.tipo==='pj'&&f.jugador)||f.tipo==='criatura'||f.tipo==='npc'));
 if(!F.length){aviso('No hay fichas en el tablero.');return}
 estado('⚔ Preparando el combate…');
 const pjs=[...new Set(F.filter(f=>f.tipo==='pj').map(f=>f.jugador))],cids=[...new Set(F.filter(f=>f.tipo==='criatura'&&f.cid!=null).map(f=>f.cid))];
 const pgG=(()=>{try{return localStorage.getItem('valdoriaCmbPg')||'prom'}catch(e){return'prom'}})();
 const[es,cb,cr,fi,v3,pg,fk,fc,ek,ajk]=await Promise.all([
  sb.from('combate_estado').select('activo,ronda').eq('id',1).maybeSingle(),
  sb.from('combatientes').select('*'),
  cids.length?sb.from('criaturas').select('id,nombre,imagen,datos').in('id',cids):Promise.resolve({data:[]}),
  pjs.length?sb.from('fichas').select('user_id,des:datos->car->>des,inib:datos->inib').in('user_id',pjs):Promise.resolve({data:[]}),
  cmbCol('ver_sangre'),cmbCol('pg_modo'),cmbCol('ver_ficha'),cmbCol('ficha'),cmbCol('escondida'),cmbCol('aj')]);
 const err=es.error||cb.error||cr.error;if(err){aviso(err.message);estado('');return}
 const CB=cb.data||[],CRD=cr.data||[],DX={},IB={};(fi.data||[]).forEach(x=>{DX[x.user_id]=dmod(x.des);IB[x.user_id]=typeof x.inib==='number'?x.inib:DX[x.user_id]});   // DX: Destreza (empates) · IB: bonificador de iniciativa (con Alerta y objetos)
 CMBX={act:!!(es.data&&es.data.activo),ronda:es.data?es.data.ronda:1,cb:CB,v3,pg,fk,fc,ek,ajk,pre:!!pre};
 const ON=(f,ya)=>fr?!ya&&(f.tipo==='pj'?hoySi(f.jugador):fr.has(f.id)):pre?(pre.has(f.id)&&!ya):!ya&&(f.tipo!=='pj'||hoySi(f.jugador));
 const pj=[],crs=[],npc=[];
 F.forEach(f=>{const vis=f.vis!==false;
  if(f.tipo==='pj'){const dex=DX[f.jugador]??0,inb=IB[f.jugador]??dex,ya=CB.some(c=>c.tipo==='pj'&&c.jugador===f.jugador);pj.push({f,k:'pj',dex,inb,ini:d20()+inb,ya,on:ON(f,ya),vis:true});return}
  const c=f.tipo==='criatura'&&f.cid!=null?CRD.find(x=>x.id==f.cid):null;
  if(c){const dex=dmod(((c.datos||{}).car||{}).des),inb=crIni(c.datos),nn=String(f.nombre||'').toLowerCase(),ya=CB.some(x=>x.ficha?x.ficha===f.id:(x.tipo==='criatura'&&x.criatura_id==c.id&&(String(x.nombre||'').toLowerCase()===nn||String(x.alias||'').toLowerCase()===nn)));
   const pm=PGENC[f.id]||pgG;crs.push({f,k:'cr',cr:c,pm,pg:cmbPG(c.datos,pm),aj:null,of:false,dex,inb,ini:d20()+inb,ya,on:ON(f,ya),vis});return}
  {const nn=String(f.nombre||'').toLowerCase(),y=CB.find(x=>x.ficha?x.ficha===f.id:(x.tipo==='criatura'&&x.criatura_id==null&&String(x.nombre||'').toLowerCase()===nn));const iv=IVD[f.id],dx=iv?mdV((iv.d.car||{}).des||10):0;npc.push({f,k:'npc',dex:dx,inb:dx,ini:d20()+dx,ya:!!y,pg0:y?y.hp_max:iv?Math.max(1,iv.hp):null,on:iv?!y&&(!pre||pre.has(f.id)):!!pre&&pre.has(f.id)&&!y,vis,sinBes:f.tipo==='criatura'})}});
 CMBF=[...pj,...crs,...npc];pintarCmbOv();cmbHost();$('cmbOv').hidden=false;estado('')}
function cmbFila(r,i){const f=r.f,ic=r.k==='pj'?'🧙':r.k==='cr'?'👹':(f.em||'🧑');
 return '<div class="cfi'+(r.on?'':' off')+'" id="cr'+i+'"><label><input type="checkbox" id="cf'+i+'"'+(r.on?' checked':'')+' data-i="'+i+'"> '+ic+' '+esc(f.nombre||'?')+
  (r.vis?'':' <small>🙈 oculta</small>')+(r.ya?' <small>(ya está en Combate)</small>':'')+(r.sinBes?' <small>(ya no está en el bestiario)</small>':'')+'</label>'+
  (r.k==='npc'?'<span class="cfk">PG <input type="number" id="cp'+i+'" min="1" max="9999" placeholder="?" data-i="'+i+'"'+(r.pg0?' value="'+r.pg0+'"':'')+'></span>':'')+
  (r.k==='cr'?'<span class="cfk">PG <select data-pm="'+i+'" aria-label="Cómo se calculan sus PG">'+[['prom','promedio'],['tirar','tirados'],['max','máximo'],['mano','a mano']].map(([k,t])=>'<option value="'+k+'"'+(r.pm===k?' selected':'')+'>'+t+'</option>').join('')+'</select><input type="number" id="cp'+i+'" min="1" max="9999" data-i="'+i+'" value="'+r.pg+'">'+(CMBX.ajk?'<button type="button" data-ajf="'+i+'" title="Ajustar vida, CA, ataque, daño y foto solo en este combate">✏</button>':'')+'</span>':'')+
  '<span class="cfk">Ini <input type="number" id="ci'+i+'" value="'+r.ini+'" min="-10" max="60"><button type="button" data-d="'+i+'" title="Volver a tirar (d20 '+(r.inb>=0?'+':'')+r.inb+')">🎲</button></span></div>'}
function pintarCmbOv(){const X=CMBX,g=k=>CMBF.map((r,i)=>r.k===k?cmbFila(r,i):'').join(''),hay=k=>CMBF.some(r=>r.k===k),n=X.cb.length;
 $('cmbBox').innerHTML='<h3>⚔ '+(X.pre?'Sumar al combate':'Iniciar combate')+'</h3>'+(X.pre?'<p style="margin:4px 0">Quedaron tildadas las fichas que acabás de poner.</p>':'')+
  (X.act?'<p class="err" style="margin:4px 0">Ya hay un combate en curso (ronda '+X.ronda+'). Podés sumar lo tildado o reemplazarlo todo.</p>':n?'<p style="margin:4px 0">En Combate ya hay '+n+' combatiente'+(n>1?'s':'')+' preparado'+(n>1?'s':'')+' sin empezar.</p>':'')+
  (hay('cr')?'<div class="trow"><label style="margin:0">PG de todas las criaturas: <select id="cmbPgM" style="width:auto;margin:0"><option value="prom">promedio</option><option value="tirar">tirar los dados</option><option value="max">máximo</option></select></label></div>':'')+
  (hay('pj')?'<div class="cgr">🧙 Personajes <button type="button" data-hoy hidden></button></div>'+(window.TINI?TINI.casillas():'')+g('pj'):'')+
  (hay('cr')?'<div class="cgr">👹 Criaturas</div>'+(X.ajk?'<small>✏ cambia sus números solo en este combate.</small>':'')+g('cr'):'')+
  (hay('npc')?'<div class="cgr">🧑 NPC: ¿los sumás al combate?</div><small>Tildá los que pelean y poneles los PG.</small>'+g('npc'):'')+
  '<div id="cmbDif"></div><div class="trow"><button type="button" id="cmbRe">🎲 Volver a tirar todas</button></div>'+
  '<div class="trow">'+(X.act?'<button type="button" id="cmbSumar">➕ Sumar al combate</button><button type="button" id="cmbReem">🔄 Reemplazar y empezar de nuevo</button>':
   n?'<button type="button" id="cmbGo">⚔ Empezar (con los '+n+' que ya estaban)</button><button type="button" id="cmbReem">🔄 Reemplazar y empezar</button>':'<button type="button" id="cmbGo">⚔ Empezar el combate</button>')+
  '<button type="button" id="cmbNo">Cancelar</button></div><p id="cmbMsg" class="err" style="margin:4px 0"></p>';
 const m=$('cmbPgM');if(m)try{m.value=localStorage.getItem('valdoriaCmbPg')||'prom'}catch(e){}if(window.HOY)HOY.pintar();cmbIniVer();DIFI.cargar();cmbDif()}
$('cmbIni').onclick=()=>abrirCmb();$('botBtn').onclick=()=>abrirBotin(false);
$('cmbOv').addEventListener('click',e=>{const t=e.target;
 if(t.id==='cmbOv'||t.id==='cmbNo'){$('cmbOv').hidden=true;return}
 if(t.dataset&&t.dataset.d!=null){const r=CMBF[+t.dataset.d];$('ci'+t.dataset.d).value=d20()+r.inb;return}
 if(t.dataset&&t.dataset.ajf!=null){cmbAjustar(+t.dataset.ajf);return}
 if(t.id==='cmbRe'){CMBF.forEach((r,i)=>{$('ci'+i).value=d20()+r.inb});return}
 if(t.id==='cmbGo')cmbHacer('empezar');else if(t.id==='cmbSumar')cmbHacer('sumar');else if(t.id==='cmbReem')cmbHacer('reemplazar');
 });
// en pantalla completa de verdad solo se ve lo que está dentro de #vista: la ventanita se muda ahí mientras dura
function cmbHost(){const h=document.fullscreenElement||document.body,o=$('cmbOv');if(o.parentNode!==h)h.appendChild(o)}
document.addEventListener('fullscreenchange',cmbHost);
['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>$('cmbOv').addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
$('cmbOv').addEventListener('change',e=>{const t=e.target;if(t.type==='checkbox'&&t.dataset.i!=null){CMBF[+t.dataset.i].on=t.checked;$('cr'+t.dataset.i).classList.toggle('off',!t.checked);cmbDif()}
 if(t.id==='cmbPgM'){try{localStorage.setItem('valdoriaCmbPg',t.value)}catch(e){}CMBF.forEach((r,i)=>{if(r.k==='cr')cmbPgPon(i,t.value)})}
 if(t.dataset&&t.dataset.pm!=null)cmbPgPon(+t.dataset.pm,t.value)
 if(t.dataset&&t.dataset.ini==='on')cmbIniVer()});
// ⚖ dificultad de lo tildado, más lo que ya está en Combate (dificultad.js). Las invocadas son aliadas: no cuentan
function cmbDif(){const b=$('cmbDif');if(!b||!CMBX)return;const on=CMBF.filter(r=>r.on&&!r.ya),V=CMBX.cb.filter(c=>c.tipo==='pj'||c.hp>0&&!String(c.ficha||'').startsWith('iv-')),
  L=V.filter(c=>c.tipo!=='pj').map(c=>({cid:c.criatura_id,nombre:c.alias||c.nombre})).concat(on.filter(r=>r.k!=='pj'&&!IVD[r.f.id]).map(r=>({cid:r.f.cid,nombre:r.f.nombre}))),P=[...new Set(V.filter(c=>c.tipo==='pj').map(c=>c.jugador).concat(on.filter(r=>r.k==='pj').map(r=>r.f.jugador)))];
 const h=L.length?DIFI.html(L,P)+(V.length?'<small>Cuenta también a los que ya están en Combate.</small>':''):'';if(b._h!==h){b._h=h;b.innerHTML=h}}
// 📱 si la tiran los jugadores (iniciativa.js), su casillero de iniciativa no se usa
function cmbIniVer(){const j=!!(window.TINI&&TINI.on());CMBF.forEach((r,i)=>{if(r.k==='pj'){const c=$('ci'+i);if(c)c.closest('.cfk').hidden=j}})}
// PG de cada criatura: promedio, tirados, máximo o escritos a mano
function cmbPgPon(i,m){const r=CMBF[i],c=$('cp'+i),s=document.querySelector('#cmbBox [data-pm="'+i+'"]');if(!r||!c)return;r.pm=m;if(s)s.value=m;if(m!=='mano'){r.pg=cmbPG(r.cr.datos,m);c.value=r.pg;if(r.aj&&r.aj.mx0!=null){delete r.aj.mx0;if(!Object.keys(r.aj).length)r.aj=null;cmbAjM(i)}}else if(!r.on)c.focus()}
function cmbAjM(i){const b=document.querySelector('#cmbBox [data-ajf="'+i+'"]'),r=CMBF[i];if(b){b.style.background=r.aj?'#c9a227':'';b.title=r.aj?'Ajustada: '+AJU.txt(r.aj,r.cr.datos,r.pg):'Ajustar vida, CA, ataque, daño y foto solo en este combate'}}
function cmbAjustar(i){const r=CMBF[i],f=r.f;if(r.ya&&!r.on){ajAbrir(f.id);return}   // ya está peleando: se ajusta ese combatiente
 const L=CMBF.map((x,j)=>j).filter(j=>CMBF[j].k==='cr'&&CMBF[j].cr.id===r.cr.id),pg=Math.max(1,parseInt($('cp'+i).value)||r.pg);CJT.CR[r.cr.id]=CJT.CR[r.cr.id]||{t:Date.now(),tp:'',d:r.cr.datos||{}};
 AJU.abrir({id:f.id,cid:r.cr.id,esp:crRecarga,n:f.nombre,img:f.imagen||r.cr.imagen,d:r.cr.datos||{},aj:r.aj,hp:pg,mx:pg,vel:velDe(f),cop:L.length,of:r.of||fotoTemp(f),ofFijo:fotoTemp(f),pre:true,arm:a=>atArmas(f,a),foto:ajFoto(f),
  guardar:async(p,tod)=>{(tod?L:[i]).forEach(j=>{const x=CMBF[j],o=(x.aj||{}).mx0??Math.max(1,parseInt($('cp'+j).value)||x.pg);if(p.rs){x.aj=null;x.of=false;x.pg=o}
    else{const a={...(p.aj||{})};if(p.mx!==o)a.mx0=o;x.aj=Object.keys(a).length?a:null;x.pg=p.mx;x.of=!!p.of;if(p.mx!==o){x.pm='mano';const s=document.querySelector('#cmbBox [data-pm="'+j+'"]');if(s)s.value='mano'}}
    $('cp'+j).value=x.pg;cmbAjM(j)});return null}})}
$('cmbOv').addEventListener('input',e=>{const t=e.target;if(t.id&&t.id.startsWith('cp')&&CMBF[+t.dataset.i]&&CMBF[+t.dataset.i].k==='cr'){const r=CMBF[+t.dataset.i],s=document.querySelector('#cmbBox [data-pm="'+t.dataset.i+'"]');r.pm='mano';r.pg=parseInt(t.value)||r.pg;if(s)s.value='mano'}if(t.id&&t.id.startsWith('cp')&&(parseInt(t.value)||0)>0){const i=t.dataset.i,c=$('cf'+i);if(!c.checked){c.checked=true;CMBF[+i].on=true;$('cr'+i).classList.remove('off');cmbDif()}}});
let CMB_HACIENDO=false;
async function cmbHacer(modoC){if(CMB_HACIENDO)return;const X=CMBX,msg=t=>{$('cmbMsg').textContent=t||''};msg('');
 CMBF.forEach((r,i)=>{r.on=$('cf'+i).checked});
 if(modoC==='reemplazar'){const fuera=CMBF.filter(r=>r.ya&&!r.on);
  if(fuera.length&&confirm('Estos ya estaban en Combate y no están tildados: '+fuera.map(r=>r.f.nombre).join(', ')+'.\n¿Incluirlos también en el combate nuevo?'))fuera.forEach(r=>{r.on=true})}
 const sel=CMBF.map((r,i)=>({r,i})).filter(x=>x.r.on);
 if(!sel.length){msg('Tildá al menos un combatiente.');return}
 const sinPg=sel.filter(x=>x.r.k==='npc'&&!((parseInt($('cp'+x.i).value)||0)>0));
 if(sinPg.length){msg('Poneles los PG a: '+sinPg.map(x=>x.r.f.nombre).join(', ')+'.');return}
 if(modoC==='reemplazar'&&!confirm('Se borra el combate que hay ahora en Combate ('+X.cb.length+' combatiente'+(X.cb.length>1?'s':'')+') y empieza uno nuevo con '+sel.length+'. ¿Seguir?'))return;
 const v3k=(s,b,n)=>X.v3?{ver_sangre:s,ver_barra:b,ver_nums:n}:{},pgk=m=>X.pg?{pg_modo:m}:{},fik=v=>X.fk?{ver_ficha:v}:{},fck=f=>X.fc?{ficha:f.id}:{},eck=v=>X.ek?{escondida:!v}:{};
 const filas0=sel.map(({r,i})=>{const f=r.f,ini=Math.max(-10,Math.min(60,parseInt($('ci'+i).value)||0));
  if(r.k==='pj'){const p=PJS.find(x=>x.id===f.jugador);return{tipo:'pj',jugador:f.jugador,criatura_id:null,nombre:(p?p.username:f.nombre||'pj'),alias:'',imagen:'',hp:1,hp_max:1,ini,dex:r.dex,visible:true,...v3k(true,false,false),...pgk('prom'),...fik(true),...fck(f),...eck(true)}}
  if(r.k==='cr'){const c=r.cr,b=baseNom(f.nombre),alias=b&&b.toLowerCase()!==c.nombre.toLowerCase()?String(f.nombre).slice(0,40):'',hp=Math.min(9999,Math.max(1,parseInt($('cp'+i).value)||cmbPG(c.datos,'prom'))),aj=X.ajk&&r.aj&&(r.aj.mx0!==hp||Object.keys(r.aj).length>1)?r.aj:null;
   return{tipo:'criatura',jugador:null,criatura_id:c.id,nombre:alias?c.nombre:(f.nombre||c.nombre),alias,imagen:fotoTemp(f)?f.imagen:c.imagen||f.imagen||'',hp,hp_max:hp,ini,dex:r.dex,visible:r.vis,...v3k(r.vis,false,false),...pgk(r.pm==='mano'?'prom':r.pm),...fik(!alias&&!fotoTemp(f)&&!r.of),...fck(f),...eck(r.vis),...(X.ajk?{aj}:{})}}
  const hp=Math.min(9999,parseInt($('cp'+i).value));
  return{tipo:'criatura',jugador:null,criatura_id:null,nombre:String(f.nombre||'NPC').slice(0,40),alias:'',imagen:f.imagen||'',hp,hp_max:hp,ini,dex:0,visible:r.vis,...v3k(r.vis,false,false),...pgk('prom'),...fik(false),...fck(f),...eck(r.vis)}});
 const filas=X.ajk?filas0.map(x=>({...x,aj:x.aj||null})):filas0;   // las mismas claves en todas
 CMB_HACIENDO=true;msg('');$('cmbMsg').className='ok';$('cmbMsg').textContent='⏳ Cargando el combate…';
 try{
  if(modoC==='reemplazar'){const d=await sb.from('combatientes').delete().gte('id',0);if(d.error)throw d.error;await sb.rpc('tiradas_limpiar')}
  const jug=window.TINI&&TINI.on()?sel.filter(x=>x.r.k==='pj').map(x=>x.r.f.jugador):[];
  if(modoC==='reemplazar'&&(jug.length||window.TINI&&TINI.al)){const p=await sb.from('combate_estado').update({activo:false,ronda:1,turno:null,actualizado:new Date().toISOString()}).eq('id',1);if(p.error)throw p.error}
  const ins=await sb.from('combatientes').insert(filas);if(ins.error)throw ins.error;
  let turnoN='',esp=false;
  if(jug.length){   // 📱 la tiran los jugadores: el combate empieza solo cuando tiró el último (los que ya estaban armados también la tiran)
   let ids=null;if(modoC==='sumar'){const t=await sb.from('combatientes').select('id,jugador').eq('tipo','pj');if(t.error)throw t.error;ids=(t.data||[]).filter(x=>jug.includes(x.jugador)).map(x=>x.id)}
   if(modoC==='empezar')await sb.rpc('tiradas_limpiar');
   const p=await TINI.pedir(ids);if(p.error)throw p.error;esp=true}
  if(modoC!=='sumar'&&!esp){
   const t=await sb.from('combatientes').select('id,tipo,jugador,nombre,alias,ini,dex,hp');if(t.error)throw t.error;
   const vivos=(t.data||[]).filter(x=>!(x.tipo==='criatura'&&x.hp<=0)).sort((a,b)=>(b.ini-a.ini)||((b.dex||0)-(a.dex||0))||((a.tipo==='pj'?0:1)-(b.tipo==='pj'?0:1))||(a.id-b.id));
   if(!vivos.length)throw{message:'No quedó ningún combatiente con vida.'};
   if(modoC==='empezar')await sb.rpc('tiradas_limpiar');
   if(window.TINI&&TINI.al){const r=await TINI.empezar();if(r.error)throw r.error;esp=r.data.n?'al':false;turnoN=r.data.q||''}   // ⚡ si alguien tiene Alerta, primero puede cambiar su iniciativa
   else{const u=await sb.from('combate_estado').update({activo:true,ronda:1,turno:vivos[0].id,actualizado:new Date().toISOString()}).eq('id',1);if(u.error)throw u.error;
   const v=vivos[0],p=v.tipo==='pj'?PJS.find(x=>x.id===v.jugador):null;turnoN=p?p.nombre:(v.alias||v.nombre)}}
  $('cmbOv').hidden=true;if(X.pre)sumCerrar();
  try{rtPing('combate');rtPing('tablero')}catch(e){}
  aviso('',true);estado(esp==='al'?'⚡ Falta que decidan los que tienen Alerta. Después el combate empieza solo.':esp&&modoC!=='sumar'?'🎲 Les llegó el cartel para tirar la iniciativa. Cuando tiren todos, el combate empieza solo.':modoC==='sumar'?(filas.length>1?'➕ Se sumaron '+filas.length+' combatientes':'➕ Se sumó '+filas[0].nombre)+' al combate.':'⚔ ¡Combate iniciado! Ronda 1, turno de '+turnoN+'. La vida, los estados y los turnos los manejás desde acá.');
  ver(true)}
 catch(e){$('cmbMsg').className='err';$('cmbMsg').textContent='No se pudo: '+((e&&e.message)||e)}
 finally{CMB_HACIENDO=false}}
// ⚔ tablero y combate atados (setup_tablero19): cada combatiente recuerda su ficha (combatientes.ficha)
// vincular solos los combatientes sin ficha (combate armado en Combate): PJ por jugador, después mismo nombre, después misma criatura en orden
var VINK='',VINT=0;
async function cmbVincular(){if(modo!=='dm'||!S.cmb||S.cmb.m===undefined)return;
 const k=S.cmb.ronda+':'+S.cmb.id;if(k===VINK&&Date.now()-VINT<20000)return;VINK=k;VINT=Date.now();
 const r=await sb.from('combatientes').select('id,tipo,jugador,criatura_id,nombre,alias,ficha');if(r.error||!Array.isArray(r.data))return;
 const usadas=new Set(r.data.filter(c=>c.ficha).map(c=>c.ficha)),libres=S.fichas.filter(f=>!usadas.has(f.id)),ups=[],lw=s=>String(s||'').trim().toLowerCase();
 const toma=(c,f)=>{libres.splice(libres.indexOf(f),1);ups.push([c.id,f.id]);c._ok=1};
 const sin=r.data.filter(c=>!c.ficha);
 sin.forEach(c=>{let f=null;
  if(c.tipo==='pj')f=libres.find(x=>x.tipo==='pj'&&x.jugador===c.jugador);
  else{const n=[lw(c.alias),lw(c.nombre)].filter(Boolean);f=libres.find(x=>x.tipo!=='pj'&&(c.criatura_id==null?x.cid==null:x.cid==c.criatura_id)&&n.includes(lw(x.nombre)))}
  if(f)toma(c,f)});
 sin.filter(c=>!c._ok&&c.tipo==='criatura'&&c.criatura_id!=null).forEach(c=>{const f=libres.find(x=>x.tipo==='criatura'&&x.cid==c.criatura_id);if(f)toma(c,f)});
 if(!ups.length)return;
 await Promise.all(ups.map(([id,fid])=>sb.from('combatientes').update({ficha:fid}).eq('id',id)));
 ver(true)}
// quitar fichas del tablero con combate en curso → ¿también del combate? (si alguno tiene el turno, primero pasa al siguiente)
async function cmbSacar(fs){if(modo!=='dm'||!S.cmb||!fs||!fs.length)return;
 const r=await sb.from('combatientes').select('id,tipo,jugador,nombre,alias,ficha');if(r.error||!Array.isArray(r.data))return;
 const sid=new Set(fs.map(f=>f.id)),sj=new Set(fs.filter(f=>f.tipo==='pj'&&f.jugador).map(f=>f.jugador));
 const L=r.data.filter(c=>(c.ficha&&sid.has(c.ficha))||(c.tipo==='pj'&&sj.has(c.jugador)));if(!L.length)return;
 const nom=c=>{const f=fs.find(x=>x.id===c.ficha||(c.tipo==='pj'&&x.tipo==='pj'&&x.jugador===c.jugador));return f?f.nombre:(c.alias||c.nombre)};
 if(!confirm('Hay un combate en curso.\n¿Sacar también del combate a '+L.map(nom).join(', ')+'?'))return;
 const fuera=new Set(L.map(c=>c.id));
 if(L.length<r.data.length)for(let i=0;i<=L.length;i++){const e=await sb.from('combate_estado').select('activo,turno').eq('id',1).maybeSingle();
  if(e.error||!e.data||!e.data.activo||!fuera.has(e.data.turno))break;
  const p=await sb.rpc('pasar_turno',{p_turno:e.data.turno});if(p.error){aviso(p.error.message);return}}
 const d=await sb.from('combatientes').delete().in('id',[...fuera]);if(d.error){aviso(d.error.message);return}
 try{rtPing('combate')}catch(e){}
 estado('⚔ '+(L.length>1?L.length+' combatientes salieron':nom(L[0])+' salió')+' del combate.'+(L.length>=r.data.length?' No queda nadie: terminalo con 🏁.':''));ver(true)}
// poner fichas con combate en curso → barra "¿sumar al combate?" (abre la ventanita con esas tildadas)
var SUMP=new Set();
function alCmb(fs){if(modo!=='dm'||!S.cmb||TV||!fs||!fs.length)return;fs.forEach(f=>SUMP.add(f.id));pintarSum()}
function pintarSum(){const b=$('sumBar');if(!b)return;const l=S.fichas.filter(f=>SUMP.has(f.id));
 if(!l.length||!S.cmb||modo!=='dm'){b.hidden=true;if(!S.cmb)SUMP.clear();return}
 b.hidden=false;$('sumTxt').textContent='⚔ Hay un combate en curso: ¿sumar '+(l.length>1?'las '+l.length+' fichas nuevas':'a '+l[0].nombre)+'?'}
function sumCerrar(){SUMP.clear();pintarSum()}
$('sumSi').onclick=()=>abrirCmb(new Set(SUMP));$('sumNo').onclick=sumCerrar;
// 🏁 terminar el combate y 🎁 repartir botín sin salir del tablero: la ventanita es de botin.js (BOTIN); acá va lo que toca el mapa y el combate
function abrirFin(){if(modo==='dm'&&S.cmb)abrirBotin(true)}
async function abrirBotin(fin,esc){   // esc = {e: escena, s: sesión} si se abre desde el narrador
 if(modo!=='dm'||TV)return;if(!window.BOTIN){avisoMapa('Falta botin.js: recargá la página.');return}
 const n=(L,t,ts)=>L.length?L.length+' '+(L.length>1?ts:t):'',ab=L=>L.filter(e=>e.st==='pend'||e.st==='res');
 const pend=[n(CSL,'conjuro','conjuros'),n(ab(ATEV),'ataque','ataques'),n(ab(TEV),'trampa','trampas'),n(ab(MEV),'agarre o empujón','agarres o empujones')].filter(Boolean);
 const m=MAPS.find(x=>x.id===MAPA);
 BOTIN.abrir({hayCmb:!!S.cmb,mapa:esc||(m?{e:m.e,s:m.s}:null),pjs:async()=>(await leerPJs())||PJS,enMapa:new Set(S.fichas.filter(f=>f.tipo==='pj'&&f.jugador).map(f=>f.jugador)),
  comprimir,diario:finDiario,terminar:finHacer,fin:fin?{pend,muertas:S.fichas.filter(f=>esMuerta(f)&&!levDe(f)).map(f=>f.nombre),efectos:EF.length}:null})}
// anota en el diario de la sesión (la del mapa en pantalla; si no tiene, la de la última escena mostrada). Nunca frena nada.
async function finDiario(k,x){try{const m=MAPS.find(z=>z.id===MAPA);let id=m&&m.s!=null?m.s:null;
 if(id==null){const e=await sb.from('escenario_estado').select('escenario_id').eq('id',1).maybeSingle();id=e.data&&e.data.escenario_id}
 if(id==null)return;const r=await sb.from('escenarios').select('id,estado,diario').eq('id',id).maybeSingle();if(r.error||!r.data||r.data.estado==='jugada'||r.data.estado==='arch')return;
 await sb.from('escenarios').update({diario:(r.data.diario||[]).concat({ts:new Date().toISOString(),k,x:String(x).slice(0,300)}).slice(-300)}).eq('id',id);
 try{rtPing('escenario')}catch(e){}}catch(e){}}
// devuelve '' si salió bien o el mensaje del error
async function finHacer(o){if(!S.cmb){estado('El combate ya había terminado.');return ''}
 await vidaCargar(true);const LV=S.fichas.filter(levDe).map(f=>f.nombre),mu=o.muertas?S.fichas.filter(f=>esMuerta(f)&&!levDe(f)).map(f=>f.id):[],cb=(VIDA&&VIDA.cb)||[],ronda=S.cmb.ronda,cu={};
 cb.filter(c=>c.tipo!=='pj'&&c.hp<=0&&((c.conj_usos||{}).cae||{}).k!=='lev').forEach(c=>{const b=baseNom(c.alias||c.nombre)||c.nombre;cu[b]=(cu[b]||0)+1});
 const nq=cb.filter(noqEs).map(c=>c.alias||c.nombre);
 const cai=cb.filter(c=>c.tipo==='pj'&&VIDA.pj[c.jugador]&&VIDA.pj[c.jugador].hp<=0).map(c=>{const p=PJS.find(x=>x.id===c.jugador);return p?p.nombre:c.nombre});
 try{const d=await sb.from('combatientes').delete().gte('id',0);if(d.error)throw d.error;await sb.rpc('tiradas_limpiar');
  const u=await sb.from('combate_estado').update({activo:false,ronda:1,turno:null,actualizado:new Date().toISOString()}).eq('id',1);if(u.error)throw u.error;
  S.cmb=null;sumCerrar();if(mu.length)quitarFichas(mu,'',true);else pintarFichas();
  if(o.efectos&&EF.length){EF=[];recalcEf();op(sb.rpc('tablero_efectos_limpiar'))}
  try{rtPing('combate')}catch(e){}
  const l=Object.entries(cu).map(([n,c])=>n+(c>1?' ×'+c:''));
  finDiario('enc','Terminó el combate (ronda '+ronda+')'+(l.length?'. Cayeron: '+l.join(', '):'')+(nq.length?'. Noqueados: '+nq.join(', '):'')+(cai.length?'. En 0 PG: '+cai.join(', '):''));
  avisoMapa('🏁 Combate terminado.'+(mu.length?' Se quitaron del tablero '+mu.length+' criatura'+(mu.length>1?'s muertas':' muerta')+' (↶ para deshacer).':'')+(LV.length?' Quedó en el mapa porque todavía podía levantarse: '+LV.join(', ')+'.':''));ver(true);return ''}
 catch(e){return (e&&e.message)||String(e)}}
// ⏭ pasar el turno desde el tablero (quien dirige, o el jugador en su turno) — usa pasar_turno, igual que Combate
var PASANDO=false;
var PASARM=null,PASARMT=0;
// ⏭ se confirma tocando dos veces en 5 s: el botón cambia a "✔ ¿Seguro?" (confirm() saca de la pantalla completa)
function pasArm(){return !!(PASARM&&S.cmb&&PASARM.id===S.cmb.id&&Date.now()-PASARM.t<5000)}
async function pasarT(){const c=S.cmb;if(!c||PASANDO)return;
 const mio=modo==='jug'&&!S.deleg&&cmbMio();
 const pq=mio?'¿Terminar tu turno?':'¿Pasar el turno de '+(c.n||'quien lo tiene')+'?';
 clearTimeout(PASARMT);
 if(!pasArm()){PASARM={id:c.id,t:Date.now()};sbAviso((mio&&furFloja()?'😡 No atacaste ni usaste la adicional: la Furia se corta, salvo que hayas obligado a alguien a salvar. ':'')+pq+' Tocá ⏭ de nuevo para confirmar.',true);pintarCmb();sbPintar();PASARMT=setTimeout(()=>{PASARM=null;pintarCmb();sbPintar()},5000);return}
 PASARM=null;sbAviso('');pintarCmb();
 PASANDO=true;const b=$('cmbPasB');if(b)b.disabled=true;
 const r=await sb.rpc('pasar_turno',{p_turno:c.id});PASANDO=false;if(b)b.disabled=false;
 if(r.error){aviso(r.error.message);pintarCmb();return}
 aviso(r.data&&r.data.ya?'El turno ya había pasado: se actualizó.':'',true);try{rtPing('combate');rtPing('tablero')}catch(e){}
 if(typeof tuVer==='function')tuVer();if(modo==='dm')vidaCargar(true);ver(true);SALVA.cargar()}
// ⏮ volver al turno anterior (solo quien dirige; misma regla que ◀ Anterior de Combate: salta criaturas caídas, en el primero de la ronda baja una ronda)
async function atrasT(){if(modo!=='dm'||!S.cmb||PASANDO)return;
 PASANDO=true;const b=$('cmbAtrB');if(b)b.disabled=true;
 try{const[t,e]=await Promise.all([sb.from('combatientes').select('id,tipo,ini,dex,hp,ficha,conj_usos'),sb.from('combate_estado').select('turno,ronda').eq('id',1).single()]);
  if(t.error||e.error){aviso((t.error||e.error).message);return}
  const l=(t.data||[]).sort((a,b)=>((b.ini|0)-(a.ini|0))||((b.dex||0)-(a.dex||0))||((a.tipo==='pj'?0:1)-(b.tipo==='pj'?0:1))||(a.id-b.id));if(!l.length)return;
  let i=l.findIndex(x=>x.id==e.data.turno),ronda=e.data.ronda|0||1,n=0;
  do{i--;if(i<0){i=l.length-1;ronda=Math.max(1,ronda-1)}n++}while(n<=l.length&&l[i].tipo==='criatura'&&(l[i].hp<=0&&((l[i].conj_usos||{}).cae||{}).k!=='lev'||(IVD[l[i].ficha]||{}).tur==='s'));
  await sb.rpc('tiradas_limpiar');
  const r=await sb.from('combate_estado').update({turno:l[i].id,ronda,actualizado:new Date().toISOString()}).eq('id',1);
  if(r.error){aviso(r.error.message);return}
  aviso('',true);estado('⏮ Volviste al turno anterior.');try{rtPing('combate');rtPing('tablero')}catch(x){}
  if(typeof tuVer==='function')tuVer();vidaCargar(true);ver(true)}
 finally{PASANDO=false;if(b)b.disabled=false}}
// 👁 criaturas escondidas en el combate (setup_turno.sql): revelar en el tablero Y en Combate a la vez
function escCol(){return !!(VIDA&&VIDA.cb.length&&('escondida' in VIDA.cb[0]))}
function escondidas(){return escCol()?VIDA.cb.filter(c=>c.escondida):[]}
function pintarRevB(){const s=$('cmbRevS');if(!s)return;const L=escondidas(),h=L.length?'<button type="button" id="cmbRevB" style="padding:1px 8px" title="Los jugadores pasan a verlas en el Tablero y en Combate">👁 Revelar escondidas ('+L.length+')</button>':'';
 if(s._h!==h){s._h=h;s.innerHTML=h}}
// actualiza el combate cuando se revela o se esconde una ficha en el tablero (ver=true revela, false esconde)
async function cmbVisSync(fs,ver){if(modo!=='dm'||!S.cmb||!escCol())return;
 const L=fs.map(f=>combDe(f)).filter(c=>c&&c.tipo!=='pj'&&(ver?c.escondida:!c.escondida));if(!L.length)return;
 const o=ver?Object.assign({escondida:false,visible:true},('ver_sangre' in L[0])?{ver_sangre:true}:{}):{escondida:true};
 const r=await sb.from('combatientes').update(o).in('id',L.map(c=>c.id));if(r.error){aviso(r.error.message);return}
 L.forEach(c=>Object.assign(c,o));pintarRevB();try{rtPing('combate')}catch(e){}
 estado((ver?'👁 También se reveló en Combate: ':'🙈 También quedó escondida en Combate: ')+L.map(c=>c.alias||c.nombre).join(', ')+'.')}
var REVARM=0;
async function revelarEsc(){const L=escondidas();if(!L.length)return;
 if(esFs()){if(!(REVARM&&Date.now()-REVARM<5000)){REVARM=Date.now();sbAviso('¿Revelar '+L.map(c=>c.alias||c.nombre).join(', ')+'? Tocá de nuevo para confirmar.');return}REVARM=0}
 else if(!confirm('¿Revelar a los jugadores en el Tablero y en Combate?\n\n'+L.map(c=>c.alias||c.nombre).join(', ')))return;
 const o=Object.assign({escondida:false,visible:true},('ver_sangre' in L[0])?{ver_sangre:true}:{});
 const r=await sb.from('combatientes').update(o).in('id',L.map(c=>c.id));if(r.error){aviso(r.error.message);return}
 L.forEach(c=>Object.assign(c,o));
 const fs=S.fichas.filter(f=>L.some(c=>c.ficha===f.id)&&(f.vis===false||f.oc.length));
 fs.forEach(f=>{f.vis=true;f.oc=[]});if(fs.length){pintarFichas();persistirF(fs)}
 pintarRevB();try{rtPing('combate');rtPing('tablero')}catch(e){}
 estado('👁 Reveladas: '+L.map(c=>c.alias||c.nombre).join(', ')+'.')}
document.addEventListener('valdoria-turno',()=>ver(true));
document.addEventListener('valdoria-luz',()=>ver(true));   // 🔥 prendió o apagó una luz desde el cinturón (mipj.js)
// botones de ✊ Moverse y agarrar (lo del turno)
$('agTu').addEventListener('click',e=>{const q=s=>e.target.closest&&e.target.closest(s);let b;
 if(b=q('[data-aggir]'))girAbrir(b.dataset.aggir);
 else if(b=q('[data-agsol]'))agSoltar(b.dataset.agsol);
 else if(q('#cmbArrB')){ARR_ON=!ARR_ON;pintarCmb();dibujarAlcance();avisoMapa(ARR_ON?'🔗 Al moverte arrastrás a quien agarrás.':'✋ Al moverte lo soltás: deja de estar Agarrado.')}
 else if(b=q('[data-corm]')){CORM=b.dataset.corm;pintarCmb()}
 else if(b=q('[data-cor]'))correr(b.dataset.cor);
 else if(q('[data-lev]'))levantar();
 else if(b=q('[data-ret]'))opRetirar(b.dataset.ret)});
$('cmbTurno').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.abag)sbMostrar('agr')});
$('cmbTurno').addEventListener('click',e=>{if(e.target&&e.target.closest&&e.target.closest('[data-abag]')){sbMostrar('agr');return}
 if(e.target.dataset&&e.target.dataset.rec){acTirarRec();return}if(e.target.dataset&&e.target.dataset.rt){raHacer(e.target.dataset.n,e.target.dataset.rt==='si',e.target.dataset.rt==='mu');return}if(e.target.dataset&&e.target.dataset.mu){const d=e.target.dataset;muUsar(d.f,d.n,d.mu==='si');return}if(e.target.dataset&&e.target.dataset.acc){const f=turnoF();if(f)acAbrir(f.id);return}
 if(!TV&&(e.target.id==='cmbMinB'||(e.target.closest('.cmbL')&&!e.target.closest('button')))){CMBAB=!CMBAB;TIRAT=Date.now();try{localStorage.setItem('valdoriaCmbAb',CMBAB?'1':'0')}catch(x){}pintarCmb();return}
 if(e.target&&e.target.id==='cmbAtrB')atrasT();
 if(e.target&&e.target.id==='cmbFinB')abrirFin();if(e.target&&e.target.id==='cmbPasB')pasarT();if(e.target&&e.target.id==='cmbRevB')revelarEsc();
 if(e.target&&e.target.id==='vencOk'){const m=Math.max(0,...((S.cmb&&S.cmb.v)||[]).map(v=>+v.ts||0));try{localStorage.setItem('valdoriaVenc',String(m))}catch(x){}pintarCmb()}});
// ❤ vida de la ficha elegida y ⚔ daño a los alcanzados (con combate en curso; solo quien dirige). Sin SQL nuevo: criaturas = combatientes.hp, PJ = dm_hp
var VIDA={t:0,cb:[],pj:{}},VIDAP=null,VIDASIG='',DMGST={},DMGSIG='';
function vidaCargar(forzar){if(modo!=='dm'||!S.cmb||!VIDA)return Promise.resolve();
 if(!forzar&&(Date.now()-VIDA.t<4000||document.hidden))return VIDAP||Promise.resolve();
 VIDA.t=Date.now();const E0=EFV;
 VIDAP=Promise.all([sb.from('combatientes').select('*'),sb.from('fichas').select('user_id,hp,hp_max,hp_temp,muerte:datos->muerte,rd:datos->rd')]).then(([c,f])=>{
  if(c&&!c.error)VIDA.cb=c.data||[];const m={};((f&&f.data)||[]).forEach(x=>m[x.user_id]=x);VIDA.pj=m;if(E0.length&&f&&!f.error)devMira(E0,m).catch(()=>{});legCargar(VIDA.cb.map(c=>c.criatura_id)).then(n=>{if(n){VIDASIG='';pintarCmb()}},()=>{});estIconos();pintarVida();pintarDmg();pintarConcT();concEfMira();pintarRevB();pintarCmb()},()=>{});
 return VIDAP}
// 👑 acciones legendarias (comun.js): recordatorio en el cartel del turno y contador en ❤ Vida
function legAvisoT(){return VIDA&&S.cmb?legAviso(VIDA.cb,S.cmb.id,S.cmb.ronda):''}
function legVida(c){const r=S.cmb?resSt(c):null;return legVida0(c)+(r?'<div class="trow" style="align-items:center">'+resBtns(c,r)+'</div>':'')}
function legVida0(c){const s=S.cmb?legSt(c,VIDA.cb,S.cmb.id,S.cmb.ronda):null;return s?'<div class="trow" style="align-items:center">'+legBtns(c,s)+'<span class="legc">'+legGua(c,s)+'</span>'+'</div>':''}
document.addEventListener('valdoria-salva',()=>{ver(true);if(modo==='dm')vidaCargar(true).then(()=>{ESTSIG='';pintarEst();dibujarAlcance()},()=>{})});
document.addEventListener('valdoria-leg',e=>{if(modo!=='dm')return;if(e.detail)avisoMapa(e.detail);vidaCargar(true)});
function combDe(f){if(!VIDA)return null;return VIDA.cb.find(c=>(c.ficha&&c.ficha===f.id)||(c.tipo==='pj'&&f.tipo==='pj'&&!!f.jugador&&c.jugador===f.jugador))||null}
function hpDe(f){const c=combDe(f);if(!c)return null;
 if(c.tipo==='pj'){const p=VIDA.pj[c.jugador];return p?{hp:p.hp,max:p.hp_max,tmp:p.hp_temp||0,c,mu:p.muerte}:{hp:null,max:null,tmp:0,c}}
 return{hp:c.hp,max:c.hp_max,tmp:0,c}}
const hpTxt=v=>v&&v.hp!=null?(v.hp<=0?'💀 ':'')+'❤ '+v.hp+'/'+v.max+(v.tmp?' +'+v.tmp:'')+(v.hp<=0&&v.mu&&v.mu.fail>0?v.mu.fail>=3?' · ☠ murió':' · fallos '+v.mu.fail+'/3':''):'';
// 💀 salvaciones contra muerte (muerte.js, setup_muerte_hoy.sql): renglón de quien dirige, en la tira del turno y en ❤ Vida
function mueFilaT(f){const v=f&&f.tipo==='pj'&&window.MUERTE?hpDe(f):null;return v&&v.hp!=null&&v.hp<=0?MUERTE.fila(v.c.jugador,f.nombre,v.mu,!!v.mu&&v.mu.k===S.cmb.ronda+':'+v.c.id):''}
document.addEventListener('valdoria-mue',e=>{if(modo!=='dm')return;const d=e.detail||{};if(d.error)avisoMapa('⚠ '+d.error);else if(d.texto)avisoMapa(d.texto);vidaCargar(true);ver(true)});
function pintarVida(){caerMira();muMira();aguMira();if(NOQ.size)pintarAtOv();pintarEst();const b=$('vidaBox');if(!b||!VIDA)return;const f=ficha(sel);
 if(modo!=='dm'||TV||!f||!S.cmb){b.hidden=true;return}
 b.hidden=false;vidaCargar();
 const v=hpDe(f),sig=f.id+'|'+(v?[v.c.id,v.hp,v.max,v.tmp,legVida(v.c),mueFilaT(f),zmK(f)].join(','):'-')+'|'+VIDA.t;
 $('vidaRes').textContent=v?hpTxt(v):VIDA.t?'(no está en el combate)':'';
 const k=sig.slice(0,sig.lastIndexOf('|'));if(k===VIDASIG)return;VIDASIG=k;
 $('vidaIn').innerHTML=!v?'<div class="trow" style="align-items:center"><small style="flex:1 1 160px">'+esc(f.nombre)+' no está en el combate.</small><button type="button" data-v="sumar">⚔ Sumarla al combate</button></div>':
  (x=>x?x+'<small>Recibir daño con 0 PG suma un fallo solo. Si fue un golpe crítico son dos: tocá el que falta.</small>':'')(mueFilaT(f))+legVida(v.c)+'<div class="trow"><input type="number" id="vidaN" min="1" max="999" placeholder="PG" style="width:76px;margin:0"><button type="button" data-v="dano">🗡 Daño</button><button type="button" data-v="cura">💚 Curar</button><button type="button" data-v="mx" title="Bajarle la vida máxima">🩸 Vida máx.</button></div>'+
  '<div class="trow">'+[-1,-5,-10,5].map(n=>'<button type="button" data-q="'+n+'" style="padding:2px 12px">'+(n>0?'+':'−')+Math.abs(n)+'</button>').join('')+'</div>'+
  (v.c.tipo==='pj'?'<small>Gasta primero los PG temporales y queda en el Registro, como en el panel DM.</small>':'<small>Al llegar a 0 aparece 💀 en el tablero. Combate se actualiza solo.</small>'+(zmK(f)==='agu'?'<div class="trow"><button type="button" data-v="agu">🧟 Puede aguantar: resolver su salvación</button></div>':'')+(levDe(f)?'<div class="trow" style="align-items:center"><small style="flex:1 1 160px">⏳ Está caído, pero se levanta en su turno.</small><button type="button" data-v="lev">💀 Muere</button></div>':'')+(v.hp===0&&noqVa(f)&&!levDe(f)?'<div class="trow"><button type="button" data-v="noq">💤 No murió: dejarlo noqueado</button></div>':''))}
$('vidaIn').addEventListener('click',e=>{const t=e.target.closest('button');if(!t||t.closest('.legc,.mueF'))return;const f=ficha(sel);if(!f)return;
 if(t.dataset.v==='sumar'){abrirCmb(new Set([f.id]));return}
 if(t.dataset.v==='noq'){noquear(f);return}if(t.dataset.v==='agu'){ZMX.delete(f.id);aguMira();return}if(t.dataset.v==='lev'){aguCierra(f,false);return}
 let n;if(t.dataset.q)n=+t.dataset.q;else{const x=parseInt($('vidaN').value);if(!(x>0)){aviso('Escribí cuántos PG.');return}if(t.dataset.v==='mx'){mxBaja(f,Math.min(999,x),null).then(z=>{if(z)avisoMapa(f.nombre+': '+z);const i=$('vidaN');if(i)i.value=''});return}n=t.dataset.v==='cura'?x:-x}
 aviso('',true);vidaAplicar([{f,d:n,cc:1}]).then(()=>{const i=$('vidaN');if(i)i.value=''})});
$('vidaIn').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='vidaN'){e.preventDefault();const b=$('vidaIn').querySelector('[data-v="dano"]');if(b)b.click()}});
/* 🧟 no mueren al llegar a 0 PG (setup_aguante.sql). El servidor marca combatientes.conj_usos.cae = {k, h, d}: 'agu' puede aguantar (salvación del zombi) · 'lev' se levanta en su turno (troll) · 'x' cayó de verdad.
   La pantalla de quien dirige le suma lo que sabe del golpe: d daño · ti radiante · cr crítico · cc cuerpo a cuerpo. srg = {t, e} recibió el daño que frena su regeneración, y en qué vuelta.
   Todo golpe nuevo que descuente vida a una criatura pasa ti y cr a vidaAplicar o llama a caeNota. */
var AGS={},ZMX=new Set(),AGON=false;
const caeDe=f=>{const v=f&&f.tipo!=='pj'?hpDe(f):null,k=v&&v.hp!=null&&v.hp<=0&&v.c.conj_usos&&v.c.conj_usos.cae;return k?{...k,c:v.c}:null};
const zmK=f=>(caeDe(f)||{}).k,levDe=f=>zmK(f)==='lev';
function aguLista(){if(modo!=='dm'||TV||!S.cmb||!VIDA)return[];const T=S.fichas.filter(f=>zmK(f)==='agu'),I=new Set(T.map(f=>f.id));Object.keys(AGS).forEach(i=>{if(!I.has(i))delete AGS[i]});ZMX.forEach(i=>{if(!I.has(i))ZMX.delete(i)});return T.filter(f=>!ZMX.has(f.id))}
function aguMira(){const L=aguLista();if(!L.length&&!AGON)return;AGON=L.length>0;const F=L.filter(f=>!crd(f)&&f.cid!=null);if(F.length)atCargar(F).then(()=>pintarAtOv());pintarAtOv()}
// lo que se sabe de esa caída; lo que cambió el DM a mano queda en AGS
function aguSt(f){const k=caeDe(f)||{},s=AGS[f.id]=AGS[f.id]||{},r=raD(f).agu||{n:'No cae tan fácil',x:''},d=((crd(f)||{}).d)||{};
 const o={r,n:s.d??k.d??'',rad:r.rad&&(s.rad??!!k.ti),cri:r.cri&&(s.cri??!!k.cr),h:k.h,v:s.v,mod:mdV((d.car||{}).con)+((d.salv||{}).con?pbV(d.vd):0)};
 o.cd=r.b==null||!(+o.n>0)?null:r.b+(+o.n);o.no=o.rad?'Fue daño radiante':o.cri?'Fue un golpe crítico':'';o.t=o.v==null?null:o.v+o.mod;o.ok=o.no?false:o.t==null||o.cd==null?null:o.t>=o.cd;return o}
const aguHtml=L=>L.map(f=>{const o=aguSt(f),q=' data-id="'+esc(f.id)+'"',dis=q+(AT_YA?' disabled':''),sg=n=>(n<0?'−':'+')+Math.abs(n);
 return '<div class="trE"><div>🧟 <b>'+esc(f.nombre)+'</b> llegó a 0 PG, pero puede aguantar.</div><small'+(o.r.x?' title="'+esc(o.r.x)+'"':'')+'>📖 '+esc(o.r.n)+(o.r.b==null&&o.r.x?': '+esc(o.r.x):'')+'</small>'+
  (o.r.b==null?'':'<div class="atM" style="align-items:center"><label style="margin:0">Daño <input type="number" min="1" max="999" data-agd'+q+' value="'+esc(o.n)+'" placeholder="'+(o.h?o.h+' o más':'?')+'" style="width:76px;margin:0"></label><span>CD <b data-agcd>'+(o.cd??'?')+'</b> · Con <b>'+sg(o.mod)+'</b></span></div>')+
  (o.r.rad||o.r.cri?'<div class="atM">'+[o.r.rad&&['rad','☀ Fue radiante'],o.r.cri&&['cri','💥 Fue crítico']].filter(Boolean).map(([k,t])=>'<button type="button" data-ao="a'+k+'"'+dis+' aria-pressed="'+!!o[k]+'">'+(o[k]?'☑':'☐')+' '+t+'</button>').join('')+'</div>':'')+
  (o.no?'<div class="atN">'+o.no+': <b class="no">no hay salvación</b>.</div>':o.v!=null?'<div class="atN">🎲 '+o.v+' '+sg(o.mod)+' = <b>'+o.t+'</b>'+(o.cd!=null?' contra CD <b>'+o.cd+'</b> '+(o.ok?'✅ aguanta':'<b class="no">❌ cae</b>'):'')+'</div>':'')+
  '<div class="atM">'+(o.no||o.r.b==null?'':'<button type="button" data-ao="at"'+dis+(o.v==null?' class="atT"':'')+'>🎲 '+(o.v==null?'Tirar salvación':'Tirar de nuevo')+'</button>')+'<button type="button" data-ao="as"'+dis+(o.ok?' class="atT"':'')+'>🧟 Queda en 1 PG</button><button type="button" data-ao="an"'+dis+(o.ok===false?' class="atT"':'')+'>💀 Cae</button></div></div>'}).join('');
// si: queda en 1 PG · no: cae de verdad, y si fue cuerpo a cuerpo viene la pregunta de siempre
async function aguCierra(f,si){while(VIDA_YA)await new Promise(z=>setTimeout(z,80));VIDA_YA=true;
 try{await vidaCargar(true);const k=caeDe(f);if(!k||k.k==='x'){delete AGS[f.id];return}
  if(si){const r=await vdO(sb.from('combatientes').update({hp:1}).eq('id',k.c.id));if(r.error){aviso(r.error.message);return}NOQ.delete(f.id);try{rtPing('combate');rtPing('tablero')}catch(e){}}
  else if(!await acUsos(k.c,u=>{u.cae={...(u.cae||{}),k:'x'}}))return;else if(k.cc&&noqVa(f))NOQ.add(f.id);
  delete AGS[f.id];await vidaCargar(true);ver(true);iniCargar(true);avisoMapa(si?'🧟 '+f.nombre+' aguanta: queda en 1 PG.':'💀 '+f.nombre+' cae.')}
 finally{VIDA_YA=false;MUSIG='';VIDASIG='';muMira();pintarVida();pintarAtOv()}}
// anota lo que se sabe del golpe en quien puede aguantar o regenerarse. L = [{f, ti tipo, cr crítico, cc cuerpo a cuerpo, d daño}]
async function caeNota(L){if(modo!=='dm'||!S.cmb||!VIDA)return;L=(L||[]).filter(x=>x&&x.f&&x.f.tipo!=='pj'&&hpDe(x.f));if(!L.length)return;
 try{await atCargar(L.map(x=>x.f));for(const x of L){const R=raD(x.f),c=combDe(x.f),k=c&&c.conj_usos&&c.conj_usos.cae,ts=tdDe(x.ti||''),fr=R.reg?R.reg.no.filter(t=>ts.includes(t)):[],ag=k&&k.k==='agu'&&!k.v&&(x.ti||x.cr||x.cc||x.d&&!k.d);if(!c||!fr.length&&!ag)continue;
  const e=legVta(c,VIDA.cb,S.cmb.id,S.cmb.ronda);await acUsos(c,u=>{if(fr.length)u.srg={t:fr,e};if(ag&&u.cae)u.cae={...u.cae,v:1,...(x.d?{d:x.d}:{}),...(ts.includes('radiante')?{ti:1}:{}),...(x.cr?{cr:1}:{}),...(x.cc?{cc:1}:{})}})}
  aguMira()}catch(e){console.warn('caeNota',e)}}
// lo que frenó su regeneración desde que empezó su último turno
const srgDe=(c,R)=>{const s=c.conj_usos&&c.conj_usos.srg;return s&&R.reg&&+s.e===S.cmb.ronda-1&&Array.isArray(s.t)&&s.t.length?s.t.map(tdN).join(' y ').toLowerCase():''};
// 💤 ¿muerto o noqueado? (regla 2024: solo un golpe cuerpo a cuerpo; queda en 1 PG e Inconsciente). Se le pregunta SOLO a quien dirige, en el cartel #atOv.
// NOQ = fichas que acaban de caer y esperan la respuesta; sin contestar, están muertas. Quien descuenta avisa con cc en vidaAplicar. Despierta al curarse: setup_noquear.sql (marca nq del estado).
var NOQ=new Set();
const noqVa=f=>!!f&&f.tipo!=='pj'&&!f.id.startsWith('iv-')&&!f.id.startsWith('cj-');
const noqMe=(f,o,w)=>!!f&&!!o&&(w&&w.al!==undefined?pkMe(f,o,w):atPies(f,o)<=5);   // un conjuro de ataque de un jugador llega sin alcance: cuenta si está al lado
const noqEs=c=>!!c&&c.hp>0&&Array.isArray(c.estados)&&c.estados.some(e=>e&&e.k==='inconsciente'&&e.nq);
function noqLista(){if(!S.cmb)NOQ.clear();return[...NOQ].map(ficha).filter(f=>{const v=f&&hpDe(f);return!!v&&v.hp<=0&&!['agu','lev'].includes(zmK(f))})}
const noqHtml=L=>L.map(f=>'<div class="trE"><div>💀 <b>'+esc(f.nombre)+'</b> llegó a 0 PG. ¿Cómo queda?</div><div class="atM"><button type="button" class="atT" data-ao="nm" data-id="'+esc(f.id)+'"'+(AT_YA?' disabled':'')+'>💀 Muerto</button><button type="button" class="atT" data-ao="nq" data-id="'+esc(f.id)+'"'+(AT_YA?' disabled':'')+'>💤 Noqueado</button></div></div>').join('');
async function noquear(f){while(VIDA_YA)await new Promise(z=>setTimeout(z,80));VIDA_YA=true;
 try{await vidaCargar(true);const c=combDe(f);if(!c||c.hp>0){NOQ.delete(f.id);return}
  const r=await vdO(sb.from('combatientes').update({hp:1,estados:(Array.isArray(c.estados)?c.estados:[]).filter(e=>e&&e.k!=='inconsciente').concat({k:'inconsciente',nq:1})}).eq('id',c.id));
  if(r.error){aviso(r.error.message);return}NOQ.delete(f.id);try{rtPing('combate');rtPing('tablero')}catch(e){}await vidaCargar(true);ESTSIG='';pintarEst();ver(true);iniCargar(true);
  avisoMapa('💤 '+f.nombre+' queda noqueado: 1 PG e Inconsciente. Si recupera vida, se despierta.')}
 finally{VIDA_YA=false;MUSIG='';muMira();pintarAtOv()}}
let VIDA_YA=false;
async function vidaAplicar(L){while(VIDA_YA)await new Promise(z=>setTimeout(z,80));VIDA_YA=true;   // si hay otro golpe aplicándose, espera: antes se perdía sin avisar
 try{await vidaCargar(true);const res=[];
  for(const x of L){const v=hpDe(x.f);if(!v){res.push(x.f.nombre+': no está en el combate');continue}
   let r;
   if(v.c.tipo==='pj'){if(x.g&&x.d<0&&PK_OK===true){r=await vdO(sb.rpc('pj_golpe',{p:{...x.g,fo:x.f.id,n:-x.d}}));if(!r.error&&r.data&&r.data.id){avisoMapa('🛡 '+x.f.nombre+' puede reaccionar a ese golpe: si lo hace, la vida se corrige sola.');try{rtPing('golpe')}catch(e){}}}
    else r=await vdO(sb.rpc('dm_hp',{p_user:v.c.jugador,p_delta:x.d}))}
   else if(x.d<0&&famDe(x.f)===2){r=await vdO(sb.rpc('fam_golpe',{p_id:x.f.id,p_n:-x.d}));if(!r.error)v.c.hp=r.data|0}
   else{const h0=v.c.hp|0,nh=clamp(h0+x.d,0,v.c.hp_max|0);r=await vdO(sb.from('combatientes').update({hp:nh}).eq('id',v.c.id));if(!r.error){v.c.hp=nh;if(x.cc&&h0>0&&nh===0&&noqVa(x.f))NOQ.add(x.f.id)}}
   if(r&&r.error){res.push(x.f.nombre+': '+r.error.message);continue}
   res.push(x.f.nombre+' '+(x.d<0?'−'+(-x.d):'+'+x.d))}
  try{rtPing('combate');if(L.some(x=>x.f.tipo==='pj'&&x.d<0))rtPing('golpe')}catch(e){}
  await vidaCargar(true);await caeNota(L.filter(x=>x.d<0).map(x=>({...x,d:-x.d})));
  const fin=L.map(x=>{const v=hpDe(x.f);return v&&v.hp!=null?x.f.nombre+' '+hpTxt(v):null}).filter(Boolean);
  estado((L.length>1?'⚔ ':L[0].d<0?'🗡 ':'💚 ')+res.join(' · ')+(fin.length?'  →  '+fin.join(' · '):''));
  ver(true)}
 finally{VIDA_YA=false}}
// ⚔ daño a los alcanzados: los que toca el área de la regla (si hay) o las habilidades 📣 lanzadas
const dmgIds=()=>AREA&&AFEC.size?[...AFEC]:[...EFSET];
function pintarDmg(){const b=$('dmgDet');if(!b||!VIDA||!DMGST)return;
 const ids=dmgIds(),fs=S.fichas.filter(f=>ids.includes(f.id));
 if(modo!=='dm'||TV||!S.cmb||!fs.length){b.hidden=true;DMGSIG='';DMGST={};return}
 b.hidden=false;$('dmgRes').textContent='('+fs.length+')';vidaCargar();
 const sig=fs.map(f=>{const v=hpDe(f);return f.id+':'+(v?v.hp:'-')}).join(',');if(sig===DMGSIG)return;DMGSIG=sig;
 const n=$('dmgN')?$('dmgN').value:'',ev=$('dmgEst')?$('dmgEst').value:'',dv=$('dmgDurT')?$('dmgDurT').value:'',dr=$('dmgDurR')?$('dmgDurR').value:'10',dq=$('dmgDurO')?$('dmgDurO').value:'cada',tn=S.cmb&&(nomComb(S.cmb.id)||S.cmb.n);
 $('dmgIn').innerHTML='<div class="trow"><input type="number" id="dmgN" min="1" max="999" placeholder="Daño" value="'+esc(n)+'" style="width:80px;margin:0"><button type="button" data-g="dano">🗡 Aplicar daño</button><button type="button" data-g="cura">💚 Curar</button></div>'+
  '<div class="trow" style="align-items:center"><label style="margin:0">y además: <select id="dmgEst" style="width:auto;margin:0"><option value="">(ningún estado)</option>'+ETS.filter(s=>s[0]!=='conc').map(s=>'<option value="'+s[0]+'"'+(ev===s[0]?' selected':'')+'>'+s[2]+' '+esc(s[1])+'</option>').join('')+'</select></label><small style="flex:1 1 160px">🩹 a los tildados que NO salvaron (con “🗡 Aplicar daño”; sirve sin daño, por ejemplo una Red).</small></div>'+
  '<div class="trow" style="align-items:center"'+(ev?'':' hidden')+' id="dmgDurRow"><label style="margin:0">⏳ <select id="dmgDurT" style="width:auto;margin:0">'+durOpts(dv)+'</select></label>'+
   '<label style="margin:0"'+(dv==='r'?'':' hidden')+' id="dmgDurRL"><input type="number" id="dmgDurR" min="1" max="100" value="'+esc(dr)+'" style="width:60px;margin:0"> rondas</label>'+
   '<label style="margin:0"'+(dv?'':' hidden')+' id="dmgDurOL">contando el turno de <select id="dmgDurO" style="width:auto;margin:0"><option value="cada"'+(dq==='cada'?' selected':'')+'>cada uno</option><option value="turno"'+(dq==='turno'?' selected':'')+'>'+esc(tn||'quien tiene el turno')+' (tiene el turno)</option></select></label></div>'+
  fs.map(f=>{const v=hpDe(f),s0=DMGST[f.id]||{},st={on:s0.on!=null?s0.on:!!v,m:!!s0.m};
   return '<div class="trow" style="align-items:center;margin:2px 0;border-bottom:1px dotted #bbb"><label style="flex:1 1 150px;margin:0"><input type="checkbox" data-on="'+esc(f.id)+'"'+(st.on?' checked':'')+' style="width:auto;margin:0"> '+esc(f.nombre)+' <small>'+(v?hpTxt(v):'(no está en el combate)')+'</small></label>'+
    '<label style="margin:0;white-space:nowrap"><input type="checkbox" data-m="'+esc(f.id)+'"'+(st.m?' checked':'')+' style="width:auto;margin:0"> ½ salvó</label></div>'}).join('')+
  '<small>Tildá a quién le pega. “½ salvó” recibe la mitad (redondeando hacia abajo).</small>'}
$('dmgIn').addEventListener('change',e=>{const t=e.target,k=t.dataset.on||t.dataset.m;if(!k)return;const st=DMGST[k]=DMGST[k]||{};if(t.dataset.on)st.on=t.checked;else st.m=t.checked});
$('dmgIn').addEventListener('click',async e=>{const t=e.target.closest('button[data-g]');if(!t)return;const x=parseInt($('dmgN').value),ek=t.dataset.g==='dano'&&$('dmgEst')?$('dmgEst').value:'';
 if(!(x>0)&&!ek){aviso('Escribí cuánto daño (o curación).');return}
 const ids=dmgIds(),T=S.fichas.filter(f=>ids.includes(f.id)&&hpDe(f)&&(DMGST[f.id]||{}).on!==false),
  L=x>0?T.map(f=>{const h=(DMGST[f.id]||{}).m?Math.floor(x/2):x;return{f,d:t.dataset.g==='cura'?h:-h}}).filter(o=>o.d!==0):[],
  P=ek?T.filter(f=>!(DMGST[f.id]||{}).m):[];
 if(!L.length&&!P.length){aviso(T.length&&ek?'Todos los tildados salvaron: nadie recibe el estado.':'Tildá al menos una ficha.');return}
 const du=ek&&$('dmgDurT').value?{t:$('dmgDurT').value,r:$('dmgDurR').value,q:$('dmgDurO').value}:null;
 aviso('',true);if(L.length)await vidaAplicar(L);if(P.length)await estPoner(P,ek,L.length?$('estado').textContent:'',du);DMGSIG='';pintarDmg()});
$('dmgIn').addEventListener('change',e=>{const id=e.target&&e.target.id;if(id!=='dmgEst'&&id!=='dmgDurT')return;
 const ev=$('dmgEst').value,dv=$('dmgDurT').value;$('dmgDurRow').hidden=!ev;$('dmgDurRL').hidden=dv!=='r';$('dmgDurOL').hidden=!dv});
/* ---------- 🩹 estados del Combate en el tablero (los mismos de combate.html; setup_tablero20 para que los vean los jugadores) ---------- */
// copia de ESTADOS de comun.js (tablero.html no lo carga): [clave, nombre, ícono, resumen]
var ETS=[['agarrado','Agarrado','✊','Velocidad 0. Desventaja al atacar a quien no lo agarra.'],['apresado','Apresado','⛓','Velocidad 0. Ventaja en ataques contra él; desventaja en sus ataques y salvaciones de Destreza.'],
 ['asustado','Asustado','😱','Desventaja en pruebas y ataques mientras vea la fuente del miedo; no puede acercarse a ella.'],['aturdido','Aturdido','💫','Incapacitado, no habla; falla salvaciones de Fuerza y Destreza; ataques en su contra con ventaja.'],
 ['cegado','Cegado','🙈','No ve. Ataques en su contra con ventaja; los suyos con desventaja.'],['encantado','Encantado','💘','No puede atacar ni dañar a quien lo encantó.'],
 ['ensordecido','Ensordecido','🔇','No oye; falla pruebas que requieran oído.'],['envenenado','Envenenado','🤢','Desventaja en ataques y pruebas de característica.'],
 ['agotado','Agotado','😩',''],['incapacitado','Incapacitado','🚫','Sin acciones ni reacciones; pierde la concentración; desventaja en iniciativa.'],
 ['inconsciente','Inconsciente','💤','Incapacitado y derribado, velocidad 0. Ataques con ventaja; cuerpo a cuerpo a 5 pies o menos son críticos.'],['invisible','Invisible','👻','Ataques en su contra con desventaja; los suyos con ventaja.'],
 ['paralizado','Paralizado','🧊','Incapacitado, velocidad 0. Ataques con ventaja; cuerpo a cuerpo a 5 pies o menos son críticos.'],['petrificado','Petrificado','🗿','Convertido en piedra: incapacitado, inmóvil, resistente a todo daño. Ataques en su contra con ventaja.'],
 ['derribado','Derribado','🛌','Se arrastra al doble de costo; levantarse gasta la mitad de su velocidad. Desventaja al atacar; cuerpo a cuerpo a 5 pies o menos en su contra con ventaja, a más distancia con desventaja.'],
 ['nublado','Mente nublada','🌀','Resta 1d6 a ataques, pruebas y salvaciones para mantener la concentración.'],
 ['ventaja','Ventaja','⬆','Tira 2d20 y se queda con el mayor (ataques, pruebas y salvaciones).'],['desventaja','Desventaja','⬇','Tira 2d20 y se queda con el menor (ataques, pruebas y salvaciones).'],
 ['conc','Concentración','🧠','Si recibe daño, salvación de Constitución (CD 10 o la mitad del daño, hasta 30). La pierde si queda en 0 PG o Incapacitado.']];
var ETK={};ETS.forEach(s=>{ETK[s[0]]={k:s[0],n:s[1],ic:s[2],r:s[3]}});
var ETINC={aturdido:['incapacitado'],inconsciente:['incapacitado','derribado'],paralizado:['incapacitado'],petrificado:['incapacitado']},
 ETQUIETO=['agarrado','apresado','paralizado','petrificado','inconsciente'],agN=e=>clamp(parseInt(e&&e.n)||1,1,6);
// estados de una ficha: quien dirige los lee de combatientes (VIDA); los demás, de lo que manda el servidor (cmb.e, ya filtrado)
function estF(f){const x=estFC(f);return x?x.s:null}
// {s: estados, c: id del combatiente (null si el servidor no lo manda)}
function estFC(f){if(!f||!S.cmb)return null;
 if(modo==='dm'&&!TV&&VIDA&&VIDA.t){const c=combDe(f);return c?{s:Array.isArray(c.estados)?c.estados:[],c:c.id}:null}
 const L=S.cmb.e;if(!Array.isArray(L))return null;
 const x=L.find(o=>(!!o.f&&o.f===f.id)||(f.tipo==='pj'&&!!f.jugador&&o.j===f.jugador));return x&&Array.isArray(x.s)?{s:x.s,c:x.c==null?null:x.c}:null}
// ⏳ duración (setup_estados2): d = {t:'r'|'fin'|'ini', r, o: combatiente cuyo turno cuenta, s:1}
function nomComb(o){if(o==null)return null;
 if(modo==='dm'&&VIDA&&VIDA.t){const c=VIDA.cb.find(x=>x.id==o);if(c){const fp=c.tipo==='pj'?S.fichas.find(f=>f.tipo==='pj'&&f.jugador===c.jugador):null;return fp?fp.nombre:(c.alias||c.nombre||'?')}}
 const e=S.cmb&&Array.isArray(S.cmb.e)?S.cmb.e.find(x=>x.c==o):null,f=e?S.fichas.find(g=>(e.f&&g.id===e.f)||(e.j&&g.tipo==='pj'&&g.jugador===e.j)):null;
 if(f)return f.nombre;if(S.cmb&&S.cmb.id==o&&S.cmb.n)return S.cmb.n;return null}
function durTxtT(d,self){if(!d||!d.t)return '';const o=d.o==null?self:d.o,de=self!=null&&o==self?null:(nomComb(o)||'otro');
 if(d.t==='r'){const r=Math.max(1,parseInt(d.r)||1);return '⏳ '+r+' ronda'+(r>1?'s':'')+(de?' (cuenta el turno de '+de+')':'')}
 return '⏳ hasta el '+(d.t==='ini'?'inicio':'final')+(de?' del próximo turno de '+de:' de su próximo turno')}
// aviso de lo que se venció solo (S.cmb.v, solo a quien dirige; "visto" compartido con Combate)
function vencHtmlT(){const L=(S.cmb&&Array.isArray(S.cmb.v)?S.cmb.v:[]),vis=(()=>{try{return +localStorage.getItem('valdoriaVenc')||0}catch(e){return 0}})(),
  N=L.filter(v=>v&&v.ts>vis&&ETK&&ETK[v.k]);if(!N.length)return '';
 return '<div style="margin-top:4px;background:#e8f4ff;color:#123;border:2px solid #4a90c2;padding:3px 6px;border-radius:4px">⏳ <b>Se terminó:</b> '+N.map(v=>ETK[v.k].ic+' '+esc(ETK[v.k].n)+(v.x?' ('+esc(v.x)+')':'')+' de <b>'+esc(v.n)+'</b>'+(v.m?': '+esc(v.m):'')).join(' · ')+' <button type="button" id="vencOk" style="padding:1px 10px;margin:0 0 0 4px">OK</button></div>'}
function estEf(est){const dir=(est||[]).filter(e=>e&&ETK[e.k]),set=new Set(dir.map(e=>e.k)),der=[];
 dir.forEach(e=>(ETINC[e.k]||[]).forEach(h=>{if(!set.has(h)&&!der.includes(h))der.push(h)}));return{dir,der}}
var estIco=e=>ETK[e.k].ic+(e.k==='agotado'?agN(e):'');
function estTxt(f){const X=estFC(f),E=estEf(X&&X.s);if(!E.dir.length)return efLin(f);const ln=efLin(f);
 const du=e=>e.d&&e.d.t?' '+durTxtT(e.d,X.c):'';
 return '🩹 '+f.nombre+': '+E.dir.map(e=>{const s=ETK[e.k];if(e.k==='agotado'){const n=agN(e);return s.ic+' Agotado '+n+du(e)+' (−'+2*n+' a las tiradas de d20 y −'+5*n+' pies'+(n>=6?', ¡muere!':'')+')'}
  if(e.k==='conc')return s.ic+' Concentración'+(e.x?' en '+e.x:'')+du(e);
  return s.ic+' '+s.n+(e.f?' por '+e.f:'')+du(e)+(SALVA.N[e.rs]?' 🔁 salva '+SALVA.N[e.rs]+' al final de cada turno':'')+' ('+s.r+')'}).join(' · ')+(E.der.length?' · Incluye '+E.der.map(k=>ETK[k].ic+' '+ETK[k].n).join(', ')+'.':'')+(ln?' · '+ln:'')}
// velocidad con los estados (solo guía para el alcance: el movimiento no se frena)
function velEf(f){const V=velBase(f),E=estEf(estF(f)),all=E.dir.map(e=>e.k).concat(E.der),q=ETQUIETO.find(k=>all.includes(k));
 if(q)return{v:0,txt:'🩹 '+ETK[q].n+': velocidad 0'};
 const ag=E.dir.find(e=>e.k==='agotado');if(ag){const n=agN(ag);return{v:Math.max(0,V-5*n),txt:'🩹 Agotado '+n+': −'+valTxt(5*n)}}
 return{v:V,txt:''}}
// hasta 3 íconos en el borde de la ficha (los heredados más tenues) y +N
function estIcoEl(el,f){let s=el.querySelector('.es');if(!s){s=document.createElement('span');s.className='es';el.insertBefore(s,el.lastChild)}
 const E=estEf(estF(f)),L=E.dir.map(e=>esc(estIco(e))).concat(E.der.map(k=>'<i>'+ETK[k].ic+'</i>')),h=(efV(f).length?'🌟':'')+(L.length?L.slice(0,3).join('')+(L.length>3?'+'+(L.length-3):''):'');
 if(s._h!==h){s._h=h;s.innerHTML=h;s.hidden=!h}
 s.style.fontSize=Math.max(10,Math.min(22,anchoFicha(f)*.24))+'px'}
function estIconos(){S.fichas.forEach(f=>{const el=elF(f.id);if(el){estIcoEl(el,f);hpbEl(el,f)}})}
// 🩹 desplegable de la ficha elegida (solo quien dirige, con combate en curso)
// 🛡 resistencia, inmunidad o vulnerabilidad puesta a mano: es un efecto 🌟 de la propia ficha. La de una criatura no les llega a los jugadores (oc)
$('rdmT').innerHTML='<option value="fis">⚔ Contundente, cortante y perforante</option><option value="all">✨ Todo el daño</option>'+TDA.map(x=>'<option value="'+x[0]+'">'+esc(tdN(x[0]))+'</option>').join('');
$('rdmB').addEventListener('click',async()=>{const f=ficha(sel);if(!f)return;const g=$('rdmG').value,t=$('rdmT').value,n=+$('rdmN').value||0,k=t==='fis'?['contundente','cortante','perforante']:t==='all'?TDA.map(x=>x[0]):[t],b=$('rdmB');b.disabled=true;
 const nom=({r:'Resiste ',i:'Inmune a ',v:'Vulnerable a '})[g]+(t==='fis'?'golpes':t==='all'?'todo':tdN(t)),r=await efPone(f.id,nom,{d:n?{t:'fin',r:n,o:'t'}:null},{rd:{[g]:k},...(f.tipo==='pj'?{}:{oc:1})},[f.id],false);b.disabled=false;
 avisoMapa(r.err?'⚠ '+r.err:(r.l||[]).length?'🛡 '+f.nombre+': '+nom.toLowerCase()+(n?' por '+n+(n>1?' turnos':' turno'):'')+'. Se saca con ✖ en 🌟.':'⚠ '+f.nombre+' no está en el combate.');EXK=null;try{rtPing('tablero')}catch(e){}ver(true);efMira()});
var ESTSIG='',ET_YA=false;
function pintarEst(){const b=$('estBox');if(!b)return;const f=ficha(sel);{const c=f&&modo==='dm'&&S.cmb&&zn6()&&combDe(f);$('rdmBox').hidden=!c}
 if(modo!=='dm'||TV||!f||!S.cmb){b.hidden=true;ESTSIG='';return}
 b.hidden=false;const ya=!!(VIDA&&VIDA.t),c=ya?combDe(f):null,est=c&&Array.isArray(c.estados)?c.estados:[],E=estEf(est);
 $('estRes').innerHTML=E.dir.map(e=>esc(estIco(e))).join(' ')+(E.der.length?' <span style="opacity:.5">'+E.der.map(k=>ETK[k].ic).join('')+'</span>':'');
 const sig=f.id+'|'+(c?c.id+JSON.stringify([est,c.salv])+c.ver_est:ya?'-':'?'),ae=document.activeElement;
 if(sig===ESTSIG)return;if(ae&&ae.tagName==='INPUT'&&(ae.type==='text'||ae.type==='number')&&$('estIn').contains(ae))return;ESTSIG=sig;
 if(!c){$('estIn').innerHTML=ya?'<div class="trow" style="align-items:center"><small style="flex:1 1 160px">'+esc(f.nombre)+' no está en el combate (los estados viven ahí).</small><button type="button" data-e="sumar">⚔ Sumarla al combate</button></div>':'<small>Cargando…</small>';return}
 const act=new Set(E.dir.map(e=>e.k)),ag=E.dir.find(e=>e.k==='agotado'),n=ag?agN(ag):0,
  de=k=>Object.keys(ETINC).filter(s=>ETINC[s].includes(k)&&act.has(s)).map(s=>ETK[s].n).join(', ');
 $('estIn').innerHTML='<div class="etg">'+ETS.filter(s=>s[0]!=='agotado'&&s[0]!=='conc').map(s=>{const k=s[0],on=act.has(k),her=!on&&E.der.includes(k);
   return '<button type="button" class="etb'+(on?' on':'')+(her?' her':'')+'" data-k="'+k+'" title="'+esc(s[3])+(her?' · Ya lo trae '+esc(de(k)):'')+'">'+s[2]+' '+esc(s[1])+'</button>'}).join('')+'</div>'+
  '<div class="trow" style="align-items:center">😩 Agotado <button type="button" data-ag="-1" style="padding:2px 12px">−</button><b>'+n+'</b><button type="button" data-ag="1" style="padding:2px 12px">+</button><small style="flex:1 1 150px">'+(n?'−'+2*n+' a las tiradas de d20 y −'+5*n+' pies'+(n>=6?' (¡muere!)':''):'De 1 a 6 niveles.')+'</small></div>'+
  ['asustado','encantado','agarrado'].filter(k=>act.has(k)).map(k=>{const e=E.dir.find(x=>x.k===k);return k==='agarrado'?'<label style="display:block;margin:3px 0">✊ Agarrado por <select data-agc="1" style="width:auto;max-width:100%;margin:0"><option value="">'+(e.f&&e.c==null?esc(e.f)+' (escrito a mano)':'(elegí quién lo agarra)')+'</option>'+VIDA.cb.filter(x=>x.id!==c.id).map(x=>'<option value="'+x.id+'"'+(e.c==x.id?' selected':'')+'>'+esc(nomComb(x.id)||x.alias||x.nombre||'?')+'</option>').join('')+'</select> <small>(al moverse lo puede arrastrar)</small></label>':'<input type="text" data-fu="'+k+'" maxlength="40" placeholder="'+ETK[k].ic+' '+ETK[k].n+' por… (opcional)" value="'+esc(e.f||'')+'">'}).join('')+
  '<label style="margin:4px 0 0;display:block"><input type="checkbox" id="estVer"'+(c.ver_est===false?'':' checked')+' style="width:auto;margin:0"> Mostrar estados a los jugadores</label>'+
  concFilaT(c)+'<small>'+(E.der.length?'En gris: vienen incluidos en otro. ':'')+'Son los mismos de Combate: lo que marques acá se ve allá.</small>'+durEdT(c,E.dir)}
// ⏳ duración de cada estado prendido (se guarda en el estado; la cuenta el servidor al pasar el turno)
var DUR_AB=false;
const durOk=()=>!!S.cmb&&S.cmb.v!==undefined;
function durOpts(t){return [['','Sin duración'],['r','Rondas'],['fin','Hasta el final de su próximo turno'],['ini','Hasta el inicio de su próximo turno']].map(([v,n])=>'<option value="'+v+'"'+(t===v?' selected':'')+'>'+n+'</option>').join('')}
function durEdT(c,dir){if(!dir.length)return '';const nd=dir.filter(e=>e.d&&e.d.t).length;
 const cbs=VIDA.cb.slice().sort((a,b)=>(b.ini-a.ini)||((b.dex||0)-(a.dex||0))||(a.id-b.id));
 return '<details id="estDur"'+(DUR_AB?' open':'')+' style="margin-top:5px;border:1px dotted #888;padding:2px 5px"><summary style="cursor:pointer"><b>⏳ Duración'+(c.salv!==undefined?' y 🔁 salvación':'')+'</b>'+(nd?' ('+nd+')':'')+'</summary>'+
  (durOk()?'':'<small class="err">Para que se descuente sola corré setup_estados2.sql.</small>')+
  dir.map(e=>{const d=e.d||{},t=d.t||'',o=d.o==null?c.id:d.o,k=e.k;
   return '<div style="margin:3px 0;padding-bottom:3px;border-bottom:1px dotted #bbb">'+ETK[k].ic+' <b>'+esc(ETK[k].n)+'</b> '+
    '<select data-dt="'+k+'" style="width:auto;max-width:100%;margin:1px 0">'+durOpts(t)+'</select>'+
    (t==='r'?' <input type="number" data-dr="'+k+'" min="1" max="100" value="'+Math.max(1,parseInt(d.r)||1)+'" style="width:60px;margin:1px 0"> rondas':'')+
    (t?'<br><small>Cuenta el turno de</small> <select data-do="'+k+'" style="width:auto;max-width:100%;margin:1px 0">'+cbs.map(x=>'<option value="'+x.id+'"'+(o==x.id?' selected':'')+'>'+esc(nomComb(x.id)||x.nombre||'?')+(x.id===c.id?' (ella misma)':'')+'</option>').join('')+'</select>':'')+SALVA.ctl(c,k)+'</div>'}).join('')+
  '<small>Se descuenta sola al pasar el turno (1 minuto = 10 rondas) y al terminar se apaga. Volver un turno atrás no la devuelve.</small></details>'}
// arma la duración nueva (s:1 si se pone durante el turno del que cuenta: el final de ESE turno no se descuenta)
function durArmar(d){if(!d||!d.t)return null;const n={t:d.t,o:parseInt(d.o)};if(d.t==='r')n.r=clamp(parseInt(d.r)||1,1,100);
 if(d.t!=='ini'&&S.cmb&&S.cmb.id==n.o)n.s=1;return n}
async function estGuardar(c,o){if(ET_YA)return;ET_YA=true;
 try{const r=await vdO(sb.from('combatientes').update(o).eq('id',c.id));if(r.error){aviso(r.error.message);return}
  Object.assign(c,o);ESTSIG='';pintarEst();estIconos();dibujarAlcance();pintarCmb();try{rtPing('combate');rtPing('tablero')}catch(e){}}
 finally{ET_YA=false}}
$('estIn').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const f=ficha(sel);if(!f)return;
 if(t.dataset.e==='sumar'){abrirCmb(new Set([f.id]));return}
 const c=combDe(f);if(!c)return;
 if(t.dataset.cc==='poner'){const i=$('estConcX'),x=i?i.value.trim():'';concFijarT(x,null,c.id).then(o=>{if(o)estado(f.nombre+': 🧠 se concentra'+(x?' en '+x:'')+'.')});return}
 if(t.dataset.cc==='dejar'){concFijarT(null,null,c.id).then(o=>{if(o)estado(f.nombre+': ya no se concentra.')});return}const a=(Array.isArray(c.estados)?c.estados:[]).map(x=>({...x}));
 if(t.dataset.k){const k=t.dataset.k,i=a.findIndex(x=>x.k===k);if(i>=0)a.splice(i,1);else a.push({k});
  estGuardar(c,{estados:a});estado(f.nombre+(i>=0?': ya no está ':': ')+ETK[k].ic+' '+ETK[k].n+'.');return}
 if(t.dataset.ag){const i=a.findIndex(x=>x.k==='agotado'),n=clamp((i>=0?agN(a[i]):0)+(+t.dataset.ag),0,6);
  if(n===0){if(i>=0)a.splice(i,1)}else if(i>=0)a[i].n=n;else a.push({k:'agotado',n});estGuardar(c,{estados:a})}});
$('estIn').addEventListener('change',e=>{const t=e.target,f=ficha(sel),c=f&&combDe(f);if(!c)return;
 if(t.id==='estVer'){estGuardar(c,{ver_est:t.checked});return}
 if(t.dataset.cx){const a=(Array.isArray(c.estados)?c.estados:[]).map(x=>({...x})),x=a.find(o=>o.k==='conc');if(!x)return;const v=t.value.trim().replace(/\s+/g,' ').slice(0,40);if(v)x.x=v;else delete x.x;estGuardar(c,{estados:a});return}
 if(t.dataset.agc){const a=(Array.isArray(c.estados)?c.estados:[]).map(x=>({...x})),x=a.find(o=>o.k==='agarrado');if(!x)return;const v=parseInt(t.value);
  if(v){x.c=v;const nn=nomComb(v);if(nn)x.f=String(nn).slice(0,40)}else{delete x.c;delete x.f}estGuardar(c,{estados:a});return}
 if(t.dataset.fu){const a=(Array.isArray(c.estados)?c.estados:[]).map(x=>({...x})),x=a.find(o=>o.k===t.dataset.fu);if(!x)return;
  const v=t.value.trim().slice(0,40);if(v)x.f=v;else delete x.f;delete x.c;estGuardar(c,{estados:a})}
 const dk=t.dataset.dt||t.dataset.dr||t.dataset.do;
 if(dk){const a=(Array.isArray(c.estados)?c.estados:[]).map(x=>({...x})),x=a.find(o=>o.k===dk);if(!x)return;
  const d=Object.assign({o:c.id},x.d||{});if(t.dataset.dt)d.t=t.value;else if(t.dataset.dr)d.r=t.value;else d.o=t.value;
  const n=durArmar(d);if(n)x.d=n;else delete x.d;estGuardar(c,{estados:a})}});
$('estIn').addEventListener('toggle',e=>{if(e.target&&e.target.id==='estDur')DUR_AB=e.target.open},true);
// "y además: estado" del daño a los alcanzados (agotado suma un nivel; si ya lo tenía, no cambia)
async function estPoner(fs,k,prev,du,ex){await vidaCargar(true);const ok=[],mal=[];
 for(const f of fs){const c=combDe(f);if(!c)continue;const a=(Array.isArray(c.estados)?c.estados:[]).map(x=>({...x})),i=a.findIndex(x=>x.k===k),
   dn=du?durArmar({t:du.t,r:du.r,o:du.o!=null?du.o:du.q==='turno'&&S.cmb?S.cmb.id:c.id}):null;
  if(k==='agotado'){if(i>=0){a[i].n=Math.min(6,agN(a[i])+1);if(dn)a[i].d=dn}else a.push(dn?{k,n:1,d:dn}:{k,n:1})}
  else if(i>=0){if(!dn&&!ex){ok.push(f.nombre+' (ya estaba)');continue}if(ex)Object.assign(a[i],ex);if(dn)a[i].d=dn}else a.push(dn?{k,...ex,d:dn}:{k,...ex});
  const r=await vdO(sb.from('combatientes').update({estados:a}).eq('id',c.id));if(r.error){mal.push(f.nombre+': '+r.error.message);continue}c.estados=a;ok.push(f.nombre)}
 try{rtPing('combate');rtPing('tablero')}catch(e){}
 ESTSIG='';pintarEst();estIconos();dibujarAlcance();pintarCmb();
 estado((prev?prev+'  ·  ':'')+ETK[k].ic+' '+ETK[k].n+(du&&du.t?' '+durTxtT(durArmar({t:du.t,r:du.r,o:0}),0):'')+': '+ok.concat(mal).join(' · '));ver(true)}
// desplegables que recuerdan si quedaron abiertos (en este dispositivo)
(function(){let M={};try{M=JSON.parse(localStorage.getItem('valdoriaTabAb')||'{}')||{}}catch(e){}
 document.querySelectorAll('details.rec,#panel').forEach(d=>{if(!d.id)return;if(M[d.id]!=null)d.open=!!M[d.id];
  d.addEventListener('toggle',()=>{M[d.id]=d.open;try{localStorage.setItem('valdoriaTabAb',JSON.stringify(M))}catch(e){}})})})();
$('bDelMu').onclick=()=>{const l=S.fichas.filter(f=>esMuerta(f)&&!levDe(f));
 if(!l.length){aviso(S.cmb&&S.cmb.m===undefined?'Corré setup_tablero19.sql para que el tablero sepa quién murió en Combate.':'No hay criaturas muertas en el tablero (se marcan con 💀 cuando llegan a 0 PG en Combate).',true);return}
 if(!confirm('¿Quitar del tablero las '+l.length+' criaturas muertas?\n\n'+l.map(f=>f.nombre).slice(0,12).join(', ')+(l.length>12?'…':'')+'\n\n(Lo podés deshacer con ↶)'))return;
 quitarFichas(l.map(f=>f.id),'💀 '+l.length+' criatura'+(l.length>1?'s muertas quitadas':' muerta quitada')+' del tablero. (↶ para deshacer)')};
// tablero.html?enc=ID (desde Dirigir sesión en Escenarios)
async function encPedidoT(){if(ENCPED==null)return;const id=ENCPED;ENCPED=null;try{const u=new URL(location.href);u.searchParams.delete('enc');history.replaceState(null,'',u)}catch(e){}
 await Promise.all([ENCTP,CRP]);const e=ENCT.find(x=>x.id===id);if(!e){aviso('Ese encuentro no existe o es privado de otro DM.');return}
 tlAbrir('enc');$('encSel').value=String(id);pintarEncInfo();ponerEnc(id,true)}
// aplicar un agregado (o la goma) a la celda bajo el dedo; al soltar se manda todo junto
const agDisponible=()=>modo==='local'||AG_OK;
function itemAg(c){const T=AG_TOOL,cob=esCob(T),v=Math.max(5,Math.min(500,parseInt($('agrVal').value)||10));
 return{a:c.a,b:c.b,t:T,l:cob?AG_LADOS:0,v:(T==='altura'||T==='profundidad')?v:0,vis:(modo==='dm'&&$('agrOculto').checked)?false:true,
  i:T==='trampa'?TRAP_IC:T==='luz'?(LUZPRE[LUZ_I]||LUZPRE[0])[0]:'',n:T==='trampa'?($('trapNom').value.trim().slice(0,30)||trapNombre(TRAP_IC)):T==='luz'?($('luzNom').value.trim().slice(0,30)||(LUZPRE[LUZ_I]||LUZPRE[0])[1]):'',
  ...(T==='luz'?{v:LUZ_B,l:LUZ_T}:{})}}
const agFila=x=>({a:x.a,b:x.b,t:x.t,l:x.l,v:x.v,vis:x.vis,i:x.i,n:x.n,z:x.z||3,r:x.r|0,k:!!x.k,c:x.c|0,...(x.d&&!x.k?{d:true}:{}),...(ALT_OK&&esObj(x)?{h:x.h==null?null:x.h}:{})});
function itemObj(c){const o=OBJS[OBJ_I]||OBJS[0],nom=$('objNom').value.trim().slice(0,30);
 return{a:c.a,b:c.b,t:'objeto',l:0,v:0,vis:(modo==='dm'&&$('agrOculto').checked)?false:true,i:o[0],n:nom||o[1],z:OBJ_Z,r:OBJ_R,k:OBJ_P===1,d:OBJ_P===2,c:OBJ_C,h:OBJ_H}}
// pone un objeto con el centro de su huella bajo el dedo; si se encimaría con otro objeto, no lo pone
function ponerObj(w,g){
 const c=anclaDeCentro(w.x,w.y,{talla:OBJ_Z,rot:OBJ_R});c.a=clamp(c.a,-500,500);c.b=clamp(c.b,-500,500);
 const k=c.a+','+c.b;if(g.ult===k)return;g.ult=k;
 const it=itemObj(c),cs=huellaObj(it),m=mapaObj(false);
 if(cs.some(h=>m.has(h.a+','+h.b))){if(!g.cells.size)estado('Ahí ya hay un objeto: usá la 🧽 goma para sacarlo.');return}
 if(S.agr.length>=AGMAX){aviso('Máximo '+AGMAX+' agregados.');return}
 S.agr.push(it);g.cells.set(k,it);aviso('',true);dibujarAgr();dibujarAlcance();
 const pis=S.fichas.filter(f=>huella(f).some(h=>cs.some(q=>q.a===h.a&&q.b===h.b)));
 estado(g.cells.size+' × '+it.i+' '+it.n+' ('+tamObjTxt(it.z)+(it.k?', bloquea':'')+').'+(pis.length&&it.k?' ⚠ Queda encima de '+pis.map(f=>f.nombre).join(', ')+'.':''))}
function pintarEn(cx,cy,g){
 const w=aMundo(cx,cy);if(w.x<0||w.y<0||w.x>S.W||w.y>S.H)return;
 if(g.mode==='objeto'){ponerObj(w,g);return}
 const c=celdaEn(w.x,w.y);c.a=clamp(c.a,-500,500);c.b=clamp(c.b,-500,500);const k=c.a+','+c.b;if(g.ult===k)return;g.ult=k;
 if(g.mode==='todo_x'){tlBorrarCelda(c,g);return}
 if(g.mode.indexOf('mem_')===0){memPintar(c,g);return}
 if(g.mode==='niebla'){
  if(S.nb.length>=NBMAX&&!NBM.has(k)){aviso('Máximo '+NBMAX+' celdas de niebla.');return}
  const e=NBM.get(k);if(e){e.v=FOG_VIS;e.ok=true}else{const o={a:c.a,b:c.b,v:FOG_VIS,ok:true};S.nb.push(o);NBM.set(k,o)}g.cells.set(k,{a:c.a,b:c.b});
  aviso('',true);redib('n');estado(g.cells.size+' celda'+(g.cells.size==1?'':'s')+' con niebla (se ve '+valTxt(FOG_VIS)+' adentro).');return}
 if(g.mode==='niebla_x'){
  if(!NBM.has(k))return;S.nb=S.nb.filter(x=>!(x.a===c.a&&x.b===c.b));NBM.delete(k);g.cells.set(k,{a:c.a,b:c.b});
  redib('n');estado(g.cells.size+' celda'+(g.cells.size==1?'':'s')+' despejada'+(g.cells.size==1?'':'s')+'.');return}
 if(g.mode==='goma'){
  const borra=x=>(modo!=='jug'||x.vis!==false)&&(esObj(x)?huellaObj(x).some(h=>h.a===c.a&&h.b===c.b):(x.a===c.a&&x.b===c.b));   // un objeto se borra tocando cualquiera de sus celdas
  if(!S.agr.some(borra))return;
  S.agr=S.agr.filter(x=>!borra(x));g.cells.set(k,{a:c.a,b:c.b});redib('al')}
 else{
  if(esCob(g.mode)&&!AG_LADOS){aviso('Elegí al menos un lado de la cobertura.');return}
  if(S.agr.length>=AGMAX&&!S.agr.some(x=>x.a===c.a&&x.b===c.b&&x.t===g.mode)){aviso('Máximo '+AGMAX+' agregados.');return}
  const it=itemAg(c),i=S.agr.findIndex(x=>x.a===c.a&&x.b===c.b&&x.t===g.mode);
  const o={a:it.a,b:it.b,t:it.t,l:it.l,v:it.v,vis:it.vis,i:it.i||'',n:it.n||''};if(i>=0)S.agr[i]=o;else S.agr.push(o);g.cells.set(k,it)}
 aviso('',true);redib('ag');estado(g.cells.size+' celda'+(g.cells.size==1?'':'s')+(g.mode==='goma'?' borrada'+(g.cells.size==1?'':'s'):' con '+(ALLT.find(x=>x[0]===g.mode)||[])[1].toLowerCase())+'.')}
function flushAg(g){
 if(g.mode==='todo_x'){tlBorrarFlush(g);return}
 const arr=[...g.cells.values()];g.cells=new Map();if(!arr.length)return;
 if(g.mode.indexOf('mem_')===0){memFlush(g,arr);pintarSom();return}
 if(g.mode==='niebla'||g.mode==='niebla_x'){
  if(modo==='local'){guardarLocal();return}
  for(let i=0;i<arr.length;i+=500){const parte=arr.slice(i,i+500);op(g.mode==='niebla'?sb.rpc('tablero_niebla_poner',{p_cells:parte,p_vis:FOG_VIS}):sb.rpc('tablero_niebla_borrar',{p_cells:parte}))}
  return}
 if(g.mode==='objeto')objReciente(OBJ_I);if(g.mode==='luz')tlRecSumar({k:'luz',i:LUZ_I});
 if(modo==='local'){guardarLocal();return}
 for(let i=0;i<arr.length;i+=200){const parte=arr.slice(i,i+200);
  op(g.mode==='goma'?sb.rpc('tablero_agr_borrar',{p_cells:parte}):sb.rpc('tablero_agr_poner',{p_items:parte.map(agFila)}))}
 if(g.mode==='trampa'&&modo==='dm'&&TR_OK){const tr=trLeer();trCfgMandar(arr,tr===undefined?null:tr);
  if(tr)estado(arr.length+' trampa'+(arr.length>1?'s':'')+': '+trTxt(tr)+'.')}
 if(modo==='dm')pintarTrLst()}
var AGJ=null;
async function cargarAgr(){CARGAS++;let r;try{r=await sb.rpc(TV?'tablero_agregados_tv':'tablero_agregados')}finally{CARGAS--}if(r.error||!Array.isArray(r.data)){AGK=-1;ULT='';return}
 if(modo==='jug'&&!S.deleg){const j=JSON.stringify(r.data);if(j===AGJ)return;AGJ=j}   // el jugador los pide al moverse su PJ (por las trampas): casi siempre llegan iguales
 S.agr=r.data.map(x=>({a:x.a,b:x.b,t:x.t,l:x.l|0,v:x.v|0,vis:!x.o,i:x.i||'',n:x.n||'',z:x.z||3,r:x.r|0,k:!!x.k,d:!!x.d,c:x.c|0,h:x.h==null?null:x.h|0}));dibujarAgr();pasPinta();dibujarAlcance();if(modo==='dm'){pintarTrLst();trCfgCargar()}}
/* ---------- panel de objetos: categorías, buscador, recientes, tamaño, giro, cobertura y bloqueo ---------- */
const sinTil=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
function cargarObjRec(){try{OBJ_REC=JSON.parse(localStorage.getItem('valdoriaObjRec1')||'[]').filter(x=>Array.isArray(x)&&OBJS.some(o=>o[0]===x[0]&&o[1]===x[1])).slice(0,8)}catch(e){OBJ_REC=[]}}
function objReciente(i){const o=OBJS[i];if(!o)return;tlRecSumar({k:'obj',e:o[0],n:o[1]});OBJ_REC=[[o[0],o[1]]].concat(OBJ_REC.filter(x=>!(x[0]===o[0]&&x[1]===o[1]))).slice(0,8);
 try{localStorage.setItem('valdoriaObjRec1',JSON.stringify(OBJ_REC))}catch(e){}pintarObjRec()}
const objBtn=i=>{const o=OBJS[i];return '<button class="objic'+(i===OBJ_I?' on':'')+'" data-i="'+i+'" title="'+esc(o[1])+'"><span>'+o[0]+'</span><small>'+esc(o[1])+'</small></button>'};
function pintarObjRec(){const l=OBJ_REC.map(x=>OBJS.findIndex(o=>o[0]===x[0]&&o[1]===x[1])).filter(i=>i>=0);
 $('objRec').innerHTML=l.length?'<small style="flex-basis:100%">Recientes:</small>'+l.map(objBtn).join(''):''}
function pintarObjLista(){const q=sinTil($('objQ').value.trim());
 $('objCats').innerHTML=OBJCAT.map(([k,t])=>'<button class="arb'+(k===OBJ_CAT?' on':'')+'" data-c="'+k+'">'+t+'</button>').join('');
 const l=OBJS.map((o,i)=>i).filter(i=>(!OBJ_CAT||OBJS[i][2]===OBJ_CAT)&&(!q||sinTil(OBJS[i][1]).includes(q)));
 $('objIcons').innerHTML=l.map(objBtn).join('')||'<small><i>No hay objetos con ese nombre.</i></small>';pintarObjRec()}
function pintarObjOpts(){const hex=S.forma==='hex',o=OBJS[OBJ_I];
 $('objZ').innerHTML=[3,4,5].map(z=>'<option value="'+z+'">'+tamObjTxt(z)+'</option>').join('');$('objZ').value=OBJ_Z;
 $('objC').value=OBJ_C;$('objK').innerHTML=[0,2,1].filter(i=>i!==2||pasOn()).map(i=>'<option value="'+i+'">'+PASN[i]+'</option>').join('');$('objK').value=OBJ_P;pasPinta();$('objH').value=OBJ_H==null?'':OBJ_H;$('objRot').style.display=(hex&&OBJ_Z===4)?'':'none';
 $('objNom').placeholder='Nombre (si lo dejás vacío: '+o[1]+')';
 $('objInfo').textContent=o[0]+' '+o[1]+' · '+tamObjTxt(OBJ_Z)+' · '+COBN[OBJ_C].toLowerCase()+' · '+PASN[OBJ_P]+(OBJ_C===3?(OBJ_H?' · tapa la vista hasta '+OBJ_H+' pies':' · tapa la vista hasta el techo'):'')+'. Tocá el mapa para ponerlo; arrastrá para poner varios seguidos.'+(pasOn()?'':' ⚠ Para que mesas y barriles cuesten el doble en vez de bloquear, corré setup_paso.sql.')}
function elegirObj(i){const o=OBJS[i];if(!o)return;OBJ_I=i;OBJ_Z=o[3];OBJ_C=o[4];OBJ_P=pasDef(o);OBJ_R=0;OBJ_H=OBJH[o[1]]||null;$('objNom').value='';
 document.querySelectorAll('.objic').forEach(b=>b.classList.toggle('on',+b.dataset.i===i));pintarObjOpts();estado(o[0]+' '+o[1]+': tocá el mapa para ponerlo.')}
$('objCats').onclick=e=>{const b=e.target.closest('[data-c]');if(!b)return;OBJ_CAT=b.dataset.c;pintarObjLista()};
$('objQ').oninput=pintarObjLista;
$('objIcons').onclick=$('objRec').onclick=e=>{const b=e.target.closest('.objic');if(b)elegirObj(+b.dataset.i)};
$('objZ').onchange=e=>{OBJ_Z=clamp(+e.target.value||3,3,5);OBJ_R=0;pintarObjOpts()};
$('objRot').onclick=()=>{OBJ_R=(OBJ_R+1)%6;estado('Giro '+(OBJ_R+1)+' de 6: pasá el mouse o tocá el mapa para ver cómo queda.')};
$('objC').innerHTML=COBN.map((t,i)=>'<option value="'+i+'">'+t+'</option>').join('');
$('objC').onchange=e=>{OBJ_C=clamp(+e.target.value||0,0,3);pintarObjOpts()};
$('objK').onchange=e=>{OBJ_P=clamp(+e.target.value||0,0,2);pintarObjOpts()};
// mapas de antes: las mesas, barriles y muros bajos bloqueaban del todo; un botón los pasa a "cuesta el doble"
const pasViejos=()=>pasOn()?S.agr.filter(x=>{if(!esObj(x)||x.d||(x.c|0)>=3)return false;const o=objDef(x);return !!o&&o[5]===2}):[];
function pasPinta(){const b=$('objPas');if(!b)return;const n=modo==='jug'?0:pasViejos().length;b.hidden=!n;b.textContent='🟤 '+(n===1?'1 mueble u objeto bajo':n+' muebles y objetos bajos')+' de este mapa: que '+(n===1?'cueste':'cuesten')+' el doble'}
$('objPas').onclick=async()=>{const L=pasViejos();if(!L.length)return;L.forEach(x=>{x.k=false;x.d=true});dibujarAgr();dibujarAlcance();pasPinta();
 if(modo==='local')guardarLocal();else for(let i=0;i<L.length;i+=200)await op(sb.rpc('tablero_agr_poner',{p_items:L.slice(i,i+200).map(agFila)}));
 estado('🟤 '+L.length+' objeto'+(L.length===1?'':'s')+' ahora cuesta'+(L.length===1?'':'n')+' el doble en vez de bloquear. ↶ lo deshace.')};
$('objH').onchange=e=>{const v=parseInt(e.target.value);OBJ_H=v>0?clamp(v,1,500):null;pintarObjOpts()};
cargarObjRec();
// panel de Agregados: botones, lados de la cobertura y opciones
function pintarLados(){const box=$('agrLados');
 if(!AG_TOOL||!esCob(AG_TOOL)){box.innerHTML='';return}
 const col=ATOOLS.find(x=>x[0]===AG_TOOL)[2],n=nLados(),e=esquinas(60,60,S.forma==='hex'?48:80);let h='<svg width="130" height="130" viewBox="0 0 120 120" style="display:block;margin:4px auto"><polygon points="'+e.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')+'" fill="#fffdf4" stroke="#999" stroke-width="1"/>';
 for(let i=0;i<n;i++){const p=e[i],q=e[(i+1)%n],on=(AG_LADOS>>i)&1,xy='x1="'+p[0].toFixed(1)+'" y1="'+p[1].toFixed(1)+'" x2="'+q[0].toFixed(1)+'" y2="'+q[1].toFixed(1)+'"';
  h+='<line '+xy+' stroke="'+(on?col:'#bbb')+'" stroke-width="'+(on?9:3)+'" stroke-linecap="round"/><line data-i="'+i+'" '+xy+' stroke="transparent" stroke-width="24" style="cursor:pointer"/>'}
 const cnt=[...Array(n).keys()].filter(i=>(AG_LADOS>>i)&1).length;
 box.innerHTML=h+'</svg><div style="text-align:center"><small>Tocá los lados que cubre ('+cnt+' de '+n+')</small><br><button id="lAll">Todos</button> <button id="lNone">Ninguno</button></div>'}
$('agrLados').onclick=e=>{const l=e.target.closest('[data-i]');
 if(l){AG_LADOS^=1<<(+l.dataset.i);pintarLados();return}
 if(e.target.id==='lAll'){AG_LADOS=todosLados();pintarLados()}else if(e.target.id==='lNone'){AG_LADOS=0;pintarLados()}};
function pintarAgr(){
 dibujarAlcance();document.querySelectorAll('.agt').forEach(b=>b.classList.toggle('on',b.dataset.t===AG_TOOL));
 const T=ALLT.find(x=>x[0]===AG_TOOL);
 $('trapOpts').style.display=AG_TOOL==='trampa'?'':'none';
 $('objOpts').style.display=AG_TOOL==='objeto'?'':'none';if(AG_TOOL==='objeto'){if(!$('objIcons').innerHTML)pintarObjLista();pintarObjOpts()}
 $('agrVal').parentNode.style.display=(AG_TOOL==='altura'||AG_TOOL==='profundidad')?'':'none';
 $('agrVal').parentNode.firstChild.textContent=AG_TOOL==='profundidad'?'Profundidad: ':'Altura: ';
 $('agrAyuda').textContent=T?(T[1]+': '+T[3]+'. Tocá o arrastrá sobre las celdas. Con dos dedos movés el mapa. Tocá el botón de nuevo para dejar de usarlo.'):'Elegí un agregado y después tocá (o arrastrá sobre) las celdas del tablero.';
 $('vista').classList.toggle('reg',!!AG_TOOL||REG_ON);pintarLados();pintarSom();tlChip()}
function elegirAg(t){
 const nuevo=t==='trampa'||t.indexOf('niebla')===0;
 if(t==='objeto'&&modo!=='local'&&!OBJ_OK&&AG_TOOL!=='objeto'){   // se vuelve a probar al tocar (por si el SQL se corrió con la página abierta)
  estado('Revisando si está el SQL de objetos…');
  sb.from('tablero_agregados').select('bloquea').limit(1).then(x=>{OBJ_OK=!x.error;
   if(OBJ_OK)elegirAg('objeto');
   else{const m='⚠ No se pueden usar objetos: '+((x.error&&x.error.message)||'error')+'. Corré setup_tablero12.sql en Supabase.';aviso(m);estado(m)}});
  return}
 const esMu=t.indexOf('mu_')===0||t.indexOf('mem_')===0;
 if(t.indexOf('mu_')===0&&modo!=='local'&&!MU_OK){aviso('Para usar paredes y puertas corré setup_tablero15.sql en Supabase.');return}
 if((t==='luz'||t==='oscuro')&&modo!=='local'&&!LUZ_OK){aviso('Para luces y oscuridad corré setup_tablero17.sql en Supabase.');return}
 if(t.indexOf('mem_')===0&&modo!=='local'&&!MEM_OK){aviso('Para revelar zonas corré setup_tablero16.sql en Supabase.');return}
 if(!esMu&&modo!=='local'&&!(nuevo?NB_OK:AG_OK)){aviso(nuevo?'Para usar trampas y niebla corré setup_tablero5.sql en Supabase.':'Para usar Agregados corré setup_tablero4.sql en Supabase.');return}
 AG_TOOL=AG_TOOL===t?null:t;if(AG_TOOL){REG_ON=false;RG=null;dibujarRegla();pintarReg()}
 if(AG_TOOL&&esCob(AG_TOOL)&&!AG_LADOS)AG_LADOS=1;
 pintarAgr();estado(AG_TOOL?(ALLT.find(x=>x[0]===AG_TOOL)[1])+': tocá o arrastrá sobre las celdas.':ayuda())}
$('agrTools').innerHTML=ATOOLS.map(x=>'<button class="agt" data-t="'+x[0]+'" style="border-left:6px solid '+x[2]+'">'+(AICO[x[0]]?AICO[x[0]]+' ':'')+x[1].replace(/^🧽 /,'🧽 ')+'</button>').join('');
$('agrTools').onclick=e=>{const b=e.target.closest('.agt');if(b)elegirAg(b.dataset.t)};
$('fogTools').innerHTML=FTOOLS.map(x=>'<button class="agt" data-t="'+x[0]+'" style="border-left:6px solid '+x[2]+'">'+x[1]+'</button>').join('');
$('fogTools').onclick=e=>{const b=e.target.closest('.agt');if(b)elegirAg(b.dataset.t)};
// sombras: paredes, ventanas, puertas, borrar, activar y quitar todo
$('muTools').innerHTML=MTOOLS.map(x=>'<button class="agt" data-t="'+x[0]+'" style="border-left:6px solid '+x[2]+'">'+x[1]+'</button>').join('');
$('muTools').onclick=e=>{const b=e.target.closest('.agt');if(b)elegirAg(b.dataset.t)};
$('puOpts').onchange=e=>{const t=e.target;if(t.name==='puT')PU_T=t.value;else if(t.id==='puCd')PU_CD=clamp(parseInt(t.value)||15,1,40);pintarSom()};
$('somOn').onchange=e=>{if(modo==='dm'&&!MU_OK){e.target.checked=false;aviso('Para usar sombras corré setup_tablero15.sql en Supabase.');return}
 S.som=e.target.checked;VISC.k=null;dibujarNiebla();pintarFichas();pintarSom();
 if(modo==='local')guardarLocal();else if(modo==='dm')op(sb.from('tablero_estado').update({sombras:S.som}).eq('id',1));
 estado(S.som?'🌑 Sombras activadas: cada jugador ve solo lo que tienen a la vista sus personajes.':'Sombras apagadas: los jugadores ven todo el mapa (salvo la niebla).')};
$('bMuClr').onclick=()=>{if(!S.mu.length){aviso('No hay paredes ni puertas.',true);return}
 if(!confirm('¿Quitar TODAS las paredes, puertas y ventanas ('+S.mu.length+')?'))return;
 aviso('',true);setMu([]);dibujarMuros();dibujarNiebla();pintarFichas();pintarSom();if(modo==='dm')op(sb.rpc('tablero_muros_limpiar'));else guardarLocal();estado('Paredes y puertas quitadas.')};
// memoria de lo explorado: encender, compartir en grupo, pincel y olvidar todo
$('memTools').innerHTML=MEMTOOLS.map(x=>'<button class="agt" data-t="'+x[0]+'" style="border-left:6px solid '+x[2]+'" title="'+x[3]+'">'+x[1]+'</button>').join('');
$('memTools').onclick=e=>{const b=e.target.closest('.agt');if(b)elegirAg(b.dataset.t)};
function memCfg(k,v){if(modo==='dm'&&!MEM_OK){aviso('Para la memoria de lo explorado corré setup_tablero16.sql en Supabase.');pintarSom();return false}
 S[k]=v;dibujarNiebla();pintarSom();
 if(modo==='local')guardarLocal();else if(modo==='dm')op(sb.from('tablero_estado').update(k==='mem'?{memoria:v}:{mem_grupo:v}).eq('id',1));return true}
$('memOn').onchange=e=>{if(memCfg('mem',e.target.checked))estado(S.mem?'🧠 Lo explorado queda en gris.':'🧠 Memoria apagada: lo que no ven queda en negro.')};
$('memGr').onchange=e=>{if(memCfg('mg',e.target.checked))estado(S.mg?'👥 Todos ven en gris lo que exploró cualquiera del grupo.':'🙋 Cada jugador ve en gris solo lo que exploraron sus personajes.')};
$('bMemClr').onclick=()=>{if(modo==='dm'&&!MEM_OK){aviso('Para la memoria de lo explorado corré setup_tablero16.sql en Supabase.');return}
 if(!confirm('¿Olvidar TODO lo explorado y lo revelado? Para los jugadores vuelve a negro todo lo que no tengan a la vista.'))return;
 MEMJ=new Set();MEMR=new Set();MEMP=new Map();MEMQ=new Set();dibujarNiebla();pintarSom();
 if(modo==='dm')op(sb.rpc('tablero_memoria_limpiar'));else guardarLocal();estado('🕳 Memoria borrada.')};
// luz: la del mapa, las fuentes (pincel) y la de cada ficha
$('luzTools').innerHTML=LTOOLS.map(x=>'<button class="agt" data-t="'+x[0]+'" style="border-left:6px solid '+x[2]+'" title="'+x[3]+'">'+x[1]+'</button>').join('');
$('luzTools').onclick=e=>{const b=e.target.closest('.agt');if(b)elegirAg(b.dataset.t)};
$('luzMapa').onchange=e=>{if(modo==='dm'&&!LUZ_OK){aviso('Para la luz corré setup_tablero17.sql en Supabase.');pintarSom();return}
 S.luz=e.target.value;VISC.k=null;LUZC.k=null;dibujarNiebla();pintarFichas();pintarSom();
 if(modo==='local')guardarLocal();else if(modo==='dm')op(sb.from('tablero_estado').update({luz:S.luz}).eq('id',1));
 estado(S.luz==='dia'?'☀ Mapa de día: todo iluminado.':S.luz==='tenue'?'🌆 Mapa en penumbra.':'🌑 Mapa a oscuras: los jugadores ven solo donde hay luz o con visión en la oscuridad.'+(S.som?'':' (Activá las 🌑 Sombras para que cuente.)'))};
$('luzOpts').onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;LUZ_I=+b.dataset.i;const x=LUZPRE[LUZ_I];LUZ_B=x[2];LUZ_T=x[3];pintarSom()};
// alcance de la vista, ambientes rápidos y lo explorado con o sin foto (setup_tablero24.sql)
function vistaCfg(cambios,msg){
 if(modo==='dm'&&!VST_OK){aviso('Para el alcance de la vista y lo explorado sin foto corré setup_tablero24.sql en Supabase.');pintarSom();return}
 const up={};
 if('luz' in cambios){if(modo==='dm'&&!LUZ_OK){aviso('Para la luz corré setup_tablero17.sql en Supabase.');pintarSom();return}S.luz=cambios.luz;up.luz=S.luz}
 if('vista' in cambios){S.vista=cambios.vista;up.vista=S.vista}
 if('memf' in cambios){S.memf=cambios.memf;up.mem_foto=S.memf}
 if('sop' in cambios){if(modo==='dm'&&!SOP_OK){aviso('Para elegir qué tanto tapa la sombra corré setup_sombra_op.sql en Supabase.');pintarSom();return}S.sop=cambios.sop;up.sombra_op=S.sop}
 if('vg' in cambios){if(modo==='dm'&&!VG_OK){aviso('Para la visión del grupo corré setup_luces.sql en Supabase.');pintarSom();return}S.vg=cambios.vg;up.vis_grupo=S.vg}
 VISC.k=null;LUZC.k=null;NIEBC.k=null;dibujarNiebla();pintarFichas();pintarSom();
 if(modo==='local')guardarLocal();else if(modo==='dm')op(sb.from('tablero_estado').update(up).eq('id',1));
 estado(msg+(S.som?'':' (Activá las 🌑 Sombras para que cuente.)'))}
$('somOp').onchange=e=>{const v=+e.target.value||100;vistaCfg({sop:v},v>=100?'🌑 La sombra tapa del todo: negro.':'🌑 La sombra tapa al '+v+' %: en la oscuridad se adivina el mapa (nunca las fichas).')};
$('vistaMapa').onchange=e=>{const v=e.target.value?+e.target.value:null;vistaCfg({vista:v},v?'🌫 Los jugadores ven hasta '+v+' pies (más lejos, negro). Pueden seguir caminando.':'🌫 Vista sin límite (la cortan las paredes y la luz).')};
$('visGr').onchange=e=>vistaCfg({vg:e.target.checked},e.target.checked?'👥 Visión del grupo: cada jugador ve lo que ve cualquier PJ.':'👤 Cada jugador ve solo lo que ve su personaje.');
$('memF').onchange=e=>vistaCfg({memf:e.target.checked},e.target.checked?'📷 Lo explorado se ve en gris con la foto del mapa.':'📷 Lo explorado queda como un plano oscuro con las paredes, sin la foto.');
$('ambBox').onclick=e=>{const b=e.target.closest('[data-amb]');if(!b)return;const x=AMBS[+b.dataset.amb];
 vistaCfg({luz:x[2],vista:x[3]},x[0]+' '+x[1]+': '+(x[2]==='dia'?'de día':x[2]==='tenue'?'luz tenue':'a oscuras (solo luces y visión en la oscuridad)')+(x[3]?', se ve hasta '+x[3]+' pies.':'.'))};
$('luzOpts').oninput=e=>{if(e.target.id==='luzB')LUZ_B=clamp(parseInt(e.target.value)||0,0,120);else if(e.target.id==='luzT')LUZ_T=clamp(parseInt(e.target.value)||0,0,120)};
$('luzBox').onchange=e=>{const f=ficha(sel);if(!f||!puedeLuz(f))return;const t=e.target;
 if(t.id==='luzF'){const v=+t.value;if(v===-1){f.lb=0;f.lt=0}else if(v>=0){f.lb=LUZPRE[v][2];f.lt=LUZPRE[v][3]}else if(f.lb+f.lt===0){f.lb=20;f.lt=20}}
 else if(t.id==='luzFb'||t.id==='luzFt'){f.lb=clamp(parseInt($('luzFb').value)||0,0,120);f.lt=clamp(parseInt($('luzFt').value)||0,0,120)}
 else if(t.id==='voF'){f.vx=t.value===''?null:clamp(parseInt(t.value)||0,0,300)}
 else if(t.id==='altF'){f.al=clamp(parseInt(t.value)||0,0,500);f.ra=false;LUZFSIG='';pintarLuzF();VISC.k=null;
  if(modo==='local')guardarLocal();else if(modo==='dm')persistirF([f]);else op(sb.rpc('tablero_ficha_alto',{p_id:f.id,p_alt:f.al})).then(()=>ver(true));
  dibujarNiebla();pintarFichas();estado(f.al?'🪽 '+f.nombre+' está a '+f.al+' pies del suelo (vuela, trepa o está arriba de algo).':'🪽 '+f.nombre+' está en el suelo.');return}
 else return;
 LUZFSIG='';pintarLuzF();guardarLuzF(f);
 estado(t.id==='voF'?'🌙 '+f.nombre+(f.vx==null?': visión en la oscuridad automática ('+(f.vo|0)+' pies).':': ve en la oscuridad hasta '+f.vx+' pies.'):
  f.lb+f.lt?'💡 '+f.nombre+' lleva luz: '+f.lb+' pies brillante + '+f.lt+' pies tenue.':'💡 '+f.nombre+' ya no lleva luz.')};
// trampas: icono y nombre
function pintarIconos(){$('trapIcons').innerHTML=TRAMPAS.map(([i,n])=>'<button class="trapic'+(i===TRAP_IC?' on':'')+'" data-i="'+i+'" title="'+n+'">'+i+'</button>').join('');$('trapNom').placeholder='Nombre (si lo dejás vacío: '+trapNombre(TRAP_IC)+')'}
$('trapIcons').onclick=e=>{const b=e.target.closest('.trapic');if(b){TRAP_IC=b.dataset.i;pintarIconos()}};
pintarIconos();
/* ---------- 🪤 trampas con efectos (setup_trampas.sql) ----------
   La trampa sigue siendo el agregado tipo 'trampa' (tablero_caminar frena a quien la pisa). Lo que hace vive en tablero_trampas_cfg
   (TRC: 'a,b' → tr). Después de mover, el jugador llama trampa_paso: dispara y busca ocultas. Los eventos (TEV) se ven en #trpOv:
   el jugador tira su salvación; quien dirige aplica o ignora el daño y el estado. */
var TR_OK=false,TRC=new Map(),TEV=[],TRSIG='',TRM=null,TRMIN=0,TRMX=0,TR_YA=false,TRED=null,TRARM=0;
var TRV=0;try{TRV=+localStorage.getItem('valdoriaTrV')||0}catch(e){}
const TRSV={fue:'Fuerza',des:'Destreza',con:'Constitución',int:'Inteligencia',sab:'Sabiduría',car:'Carisma'};
const TRPL=[   // [icono, nombre, efecto] — números propios, para arrancar y después ajustar
 ['🕳️','Foso oculto',{x:'El suelo cede y caés a un pozo de 3 metros.',cd:12,sc:'des',sd:12,dd:{6:1},dt:'contundente',mi:false,es:'derribado'}],
 ['🗡️','Foso con pinchos',{x:'Caés sobre estacas afiladas.',cd:13,sc:'des',sd:13,dd:{10:2},dt:'perforante',mi:true,es:'derribado'}],
 ['☠️','Dardo envenenado',{x:'Un dardo sale disparado de la pared.',cd:14,sc:'con',sd:12,dd:{4:1},dm:1,dt:'perforante',mi:false,es:'envenenado',er:10}],
 ['🕸️','Red que cae',{x:'Una red pesada cae desde el techo.',cd:10,sc:'des',sd:11,es:'apresado'}],
 ['🪤','Cepo',{x:'Unas mandíbulas de hierro se cierran sobre tu pierna.',cd:12,sc:'des',sd:13,dd:{4:2},dt:'perforante',mi:false,es:'apresado'}],
 ['🪓','Hoja oscilante',{x:'Una hoja enorme baja del techo en péndulo.',cd:15,sc:'des',sd:15,dd:{10:2},dt:'cortante',mi:true}],
 ['🔥','Runa de fuego',{x:'Una runa del suelo estalla en llamas.',cd:15,sc:'des',sd:14,dd:{6:4},dt:'fuego',mi:true,r:10,u:true}],
 ['⚡','Glifo de rayo',{x:'Un glifo chisporrotea y descarga un rayo.',cd:15,sc:'des',sd:14,dd:{8:3},dt:'relámpago',mi:true,r:10,u:true}],
 ['🌫️','Gas somnífero',{x:'Sale un gas dulce de las rendijas.',cd:13,sc:'con',sd:12,es:'inconsciente',er:10,r:10,u:true}],
 ['🪨','Derrumbe',{x:'El techo se viene abajo.',cd:14,sc:'des',sd:13,dd:{10:4},dt:'contundente',mi:true,es:'derribado',r:10,u:true}],
 ['❄️','Hielo resbaladizo',{x:'El piso está congelado y patinás.',cd:10,sc:'des',sd:10,es:'derribado'}],
 ['💧','Chorro de ácido',{x:'Un caño escupe ácido.',cd:13,sc:'des',sd:12,dd:{6:2},dt:'ácido',mi:true}],
 ['🔔','Alarma',{x:'Suena una campana: los de cerca se enteran de que llegaron.',cd:10}]];
const trSg=n=>(n>=0?'+':'−')+Math.abs(n);
const trEst=k=>(ETS.find(e=>e[0]===k)||[k,k,'🩹']);
function trDdTxt(tr){if(!tr||!tr.dd)return '';const t=Object.keys(tr.dd).sort((a,b)=>b-a).map(c=>tr.dd[c]+'d'+c).join('+');return t+(tr.dm?(tr.dm>0?'+':'−')+Math.abs(tr.dm):'')}
// "2d6+1d4+3" → {dd,dm}; vacío → {}; inválido → null
function trExpr(t){const s=String(t||'').toLowerCase().replace(/\s+/g,'').replace(/−/g,'-');if(!s)return {};
 const tk=s.match(/[+-]?[^+-]+/g)||[],dd={};let dm=0,n=0;
 for(const x of tk){let m=x.match(/^([+-]?)(\d*)d(\d+)$/);
  if(m){if(m[1]==='-')return null;const k=+(m[2]||1),c=m[3];if(![4,6,8,10,12,20].includes(+c)||k<1)return null;dd[c]=(dd[c]||0)+k;n+=k;continue}
  m=x.match(/^([+-]?)(\d+)$/);if(m){dm+=(m[1]==='-'?-1:1)*+m[2];continue}return null}
 if(n>20)return null;return Object.assign(n?{dd}:{},dm?{dm}:{})}
// resumen corto de lo que hace una trampa
function trTxt(tr){if(!tr)return '';const L=[];
 if(tr.sc)L.push('Salv. '+tr.sc.toUpperCase()+' CD '+tr.sd);
 const d=trDdTxt(tr);if(d)L.push('💥 '+d+(tr.dt?' '+tr.dt:'')+(tr.sc&&d?(tr.mi!==false?' (½)':' (0 si salva)'):''));
 if(tr.es){const e=trEst(tr.es);L.push(e[2]+' '+e[1]+(tr.er?' '+tr.er+'r':''))}
 if(tr.r)L.push('📐 '+tr.r+' pies');if(tr.cd)L.push('🔍 CD '+tr.cd);if(tr.u)L.push('1 uso');if(tr.au)L.push('⚡ solo');
 return L.join(' · ')}
// formulario ↔ configuración
function trLeer(){const e=trExpr($('trDd').value);if(e===null){aviso('El daño no se entiende: escribilo como 2d6+3 (dados d4 a d20, hasta 20 dados).');return undefined}
 const o=Object.assign({},e),v=id=>$(id).value.trim();
 if(v('trX'))o.x=v('trX').slice(0,300);if(+v('trCd')>0)o.cd=clamp(+v('trCd'),1,40);
 if(v('trSc')){o.sc=v('trSc');o.sd=clamp(+v('trSd')||12,1,40)}
 if(v('trDt'))o.dt=v('trDt').slice(0,20);o.mi=$('trMi').checked;
 if(v('trEs')){o.es=v('trEs');if(+v('trEr')>0)o.er=clamp(+v('trEr'),1,100)}
 if(+v('trR')>0)o.r=+v('trR');if($('trU').checked)o.u=true;if($('trAu').checked)o.au=true;
 return Object.keys(o).length>1?o:null}
function trPoner(tr){tr=tr||{};$('trX').value=tr.x||'';$('trCd').value=tr.cd||'';$('trSc').value=tr.sc||'';$('trSd').value=tr.sd||12;
 $('trDd').value=trDdTxt(tr);$('trDt').value=tr.dt||'';$('trMi').checked=tr.mi!==false;$('trEs').value=tr.es||'';$('trEr').value=tr.er||'';
 $('trR').value=String(tr.r||0);$('trU').checked=!!tr.u;$('trAu').checked=!!tr.au;trResumen()}
function trResumen(){const e=trExpr($('trDd').value);$('trRes').textContent=e===null?'⚠ daño mal escrito':(function(){const t=trLeer0();return t?trTxt(t):'(solo frena y avisa)'})()}
function trLeer0(){const e=trExpr($('trDd').value)||{},o=Object.assign({},e),v=id=>$(id).value.trim();
 if(+v('trCd')>0)o.cd=+v('trCd');if(v('trSc')){o.sc=v('trSc');o.sd=+v('trSd')||12}if(v('trDt'))o.dt=v('trDt');o.mi=$('trMi').checked;
 if(v('trEs')){o.es=v('trEs');if(+v('trEr')>0)o.er=+v('trEr')}if(+v('trR')>0)o.r=+v('trR');if($('trU').checked)o.u=true;if($('trAu').checked)o.au=true;
 return Object.keys(o).length>1?o:null}
function trFormIni(){
 $('trPl').innerHTML='<option value="">— elegí una para cargarla —</option>'+TRPL.map((p,i)=>'<option value="'+i+'">'+p[0]+' '+esc(p[1])+'</option>').join('');
 $('trEs').innerHTML='<option value="">— nada —</option>'+ETS.filter(e=>!['ventaja','desventaja','conc'].includes(e[0])).map(e=>'<option value="'+e[0]+'">'+e[2]+' '+esc(e[1])+'</option>').join('');
 $('trPl').onchange=()=>{const p=TRPL[+$('trPl').value];if(!p)return;TRAP_IC=p[0];$('trapNom').value=p[1];pintarIconos();trPoner(p[2]);$('trDet').open=true;$('trPl').value='';
  estado('🪤 Plantilla cargada: '+p[1]+'. Ajustá lo que quieras y tocá las celdas donde va.')};
 $('trDet').addEventListener('input',trResumen);$('trDet').addEventListener('change',trResumen);
 $('trLstIn').onclick=trLstClick;$('trEdOk').onclick=trEdGuardar;$('trEdNo').onclick=trEdFin;
 $('trpOv').onclick=trOvClick;trResumen()}
function pintarTrAv(){const a=$('trAv');if(!a)return;a.textContent=modo==='local'?'(En modo local las trampas solo frenan: los efectos necesitan Supabase.)':TR_OK?'':'Para que las trampas tengan efecto (cartel, salvación y daño) corré setup_trampas.sql en Supabase.';$('trDet').hidden=!TR_OK&&modo!=='local'}
// configuración de las trampas del mapa (solo quien dirige)
async function trCfgCargar(){if(modo!=='dm'||!TR_OK)return;const r=await sb.rpc('trampas_cfg');if(r.error||!Array.isArray(r.data))return;
 TRC=new Map(r.data.map(x=>[x.a+','+x.b,x.tr]));pintarTrLst();dibujarAgr()}
function trCfgMandar(cells,tr){if(modo!=='dm'||!TR_OK||!cells.length)return;cells.forEach(c=>{if(tr)TRC.set(c.a+','+c.b,tr);else TRC.delete(c.a+','+c.b)});
 op(sb.rpc('trampa_config',{p_l:cells.map(c=>({a:c.a,b:c.b,tr:tr||null}))}));pintarTrLst()}
// 🪤 lista de las trampas del mapa: ✏ editar · 🎯 ir · 🙈/👁 · 💥 disparar
function pintarTrLst(){const el=$('trLstIn');if(!el||modo!=='dm')return;const L=S.agr.filter(x=>x.t==='trampa');$('trLstN').textContent='('+L.length+')';
 el.innerHTML=L.length?L.map(x=>{const k=x.a+','+x.b,tr=TRC.get(k);return '<div class="trrow"><span>'+esc(x.i||'🪤')+' <b>'+esc(x.n||'Trampa')+'</b>'+(x.vis===false?' 🙈':'')+'</span><small style="flex:1 1 150px">'+(tr?esc(trTxt(tr)):'<i>solo frena</i>')+'</small>'+
  '<button type="button" data-tre="'+k+'" title="Editar">✏</button><button type="button" data-trg="'+k+'" title="Ir">🎯</button><button type="button" data-trv="'+k+'" title="'+(x.vis===false?'Mostrar a los jugadores':'Ocultar')+'">'+(x.vis===false?'👁':'🙈')+'</button>'+(TR_OK?'<button type="button" data-trf="'+k+'" title="Dispararla ahora sobre lo que haya ahí">💥</button>':'')+'</div>'}).join(''):'<small><i>No hay trampas en este mapa.</i></small>'}
const trDeK=k=>S.agr.find(x=>x.t==='trampa'&&x.a+','+x.b===k);
async function trLstClick(e){const b=e.target.closest('button');if(!b)return;const k=b.dataset.tre||b.dataset.trg||b.dataset.trv||b.dataset.trf,x=k&&trDeK(k);if(!x)return;
 if(b.dataset.tre){TRED={a:x.a,b:x.b};TRAP_IC=x.i||'🪤';pintarIconos();$('trapNom').value=x.n||'';trPoner(TRC.get(k));$('trDet').open=true;$('trEdB').hidden=false;$('trEdT').textContent='✏ Editando '+(x.n||'la trampa')+':';$('trEdB').scrollIntoView({block:'nearest'});return}
 if(b.dataset.trg){centrarEn({a:x.a,b:x.b,talla:3,rot:0,al:0},'🪤 '+(x.n||'Trampa'));return}
 if(b.dataset.trv){x.vis=x.vis===false;dibujarAgr();pintarTrLst();op(sb.rpc('tablero_agr_poner',{p_items:[agFila(x)]}));estado('🪤 '+(x.n||'Trampa')+(x.vis?': ahora la ven los jugadores.':': quedó oculta.'));return}
 if(b.dataset.trf){if(!esFs()&&!confirm('¿Disparar '+(x.n||'la trampa')+' ahora sobre lo que haya ahí?'))return;
  const r=await sb.rpc('trampa_disparar',{p_a:x.a,p_b:x.b});if(r.error){aviso(r.error.message);return}
  if(!(r.data||[]).length){estado('💥 No había nadie ahí: no pasó nada.');return}
  trAvisar();trEvCargar();ver(true)}}
function trEdGuardar(){if(!TRED)return;const x=S.agr.find(o=>o.t==='trampa'&&o.a===TRED.a&&o.b===TRED.b);if(!x){trEdFin();return}
 const tr=trLeer();if(tr===undefined)return;
 x.i=TRAP_IC;x.n=$('trapNom').value.trim().slice(0,30)||trapNombre(TRAP_IC);dibujarAgr();op(sb.rpc('tablero_agr_poner',{p_items:[agFila(x)]}));
 trCfgMandar([x],tr);estado('💾 Trampa '+x.n+' guardada.');trEdFin()}
function trEdFin(){TRED=null;$('trEdB').hidden=true;$('trapNom').value='';pintarTrLst()}
// después de mover una ficha propia: ¿pisó una trampa? ¿descubrió alguna?
async function trPaso(f){if(!TR_OK||modo!=='jug'||TV||!f)return;
 let r;try{r=await sb.rpc('trampa_paso',{p_id:f.id})}catch(e){return}
 if(r.error){if(faltaFn(r.error))TR_OK=false;return}
 const d=r.data||{},ev=d.ev||[],h=d.h||[];
 if(ev.length){trAvisar();await trEvCargar()}
 if(h.length){const t='🔍 ¡Encontraste '+h.join(', ')+'!';if(!TV)sbAviso(t,true);try{navigator.vibrate&&navigator.vibrate([80,40,80])}catch(e){}}
 if(ev.length||h.length)ver(true)}
function trAvisar(){try{rtPing('trampa');rtPing('dados');rtPing('tablero')}catch(e){}}
async function trEvCargar(){if(!TR_OK||TV||modo==='local')return;let r;try{r=await sb.rpc('trampas_ev')}catch(e){return false}
 if(r.error){if(faltaFn(r.error)){TR_OK=false;pintarTrAv();return}return false}
 TEV=Array.isArray(r.data)?r.data:[];pintarTrp()}
function trVisto(){const m=Math.max(TRV,...TEV.map(e=>+e.id));TRV=m;try{localStorage.setItem('valdoriaTrV',String(m))}catch(e){}}
// cartel: al jugador sus trampas (pendientes y lo nuevo); a quien dirige, todo lo abierto y lo nuevo
function trTir(e){const s=e.sv;if(!s)return '';if(s.man)return e.ok?'✔ Salvó (lo marcó el DM)':'✖ Falló (lo marcó el DM)';if(s.auto)return '✖ Falla sola por su estado';
 const v=Array.isArray(s.v)?s.v:[],u=v[s.e|0];return '🎲 '+(v.length>1?v.join(' / ')+' → '+u:u)+' '+trSg(s.m|0)+(s.b?' '+esc(s.b):'')+' = <b>'+s.t+'</b>'+(s.k==='v'?' ⬆':s.k==='d'?' ⬇':'')}
function trDano(e){if(!e.tir)return e.dd&&e.ok?'💥 Sin daño':'';if(e.ok&&e.mi===false)return '💥 Sin daño (salvó)';const dt=e.dt?' '+esc(e.dt):'';
 const det=e.tir.map(g=>g.c?(g.v||[]).length+'d'+g.c+' ('+(g.v||[]).join(', ')+')':'').filter(Boolean).join(' + ')+(e.dm?' '+trSg(e.dm):'');
 return '💥 <b>'+(e.d|0)+'</b> de daño'+dt+(e.ok&&e.mi!==false?' (la mitad por salvar)':'')+' <small>'+det+'</small>'+(e.r!=null&&e.r!==(e.d|0)?' <b>🛡 → '+e.r+'</b> <small>('+(e.r===0?'inmune':e.r<e.d?'resiste':'vulnerable')+')</small>':'')}
function trEstTxt(e,yo){if(!e.es||e.ok)return '';const s=trEst(e.es);return s[2]+' '+(yo?'Quedás ':'Queda ')+'<b>'+esc(s[1])+'</b>'+(e.er?' ('+e.er+' rondas)':'')}
function trModoH(){return ['n','v','d'].map(m=>'<button type="button" data-trm="'+m+'" class="'+((TRM||'n')===m?'on':'')+'">'+(m==='n'?'Normal':m==='v'?'⬆ Ventaja':'⬇ Desventaja')+'</button>').join('')+suBtn()}
function trCartaJ(e){const sv=e.sc?'Salvación de '+(TRSV[e.sc]||e.sc)+' · CD '+e.sd:'',ries=[trDdTxt(e)?'💥 '+trDdTxt(e)+(e.dt?' '+e.dt:''):'',e.es?trEst(e.es)[2]+' '+trEst(e.es)[1]:''].filter(Boolean).join(' y ');
 let h='<div class="trE"><div class="trH">⚠ ¡Trampa! '+esc(e.i||'🪤')+' '+esc(e.n)+'</div><div>'+esc(e.f)+' la activó.</div>'+(e.x?'<div class="trX">'+esc(e.x)+'</div>':'');
 if(e.st==='pend')h+='<div class="trR">🎲 '+sv+'</div>'+abTxt(e.fi,true)+(ries?'<div><small>Si fallás: '+esc(ries)+(e.mi!==false&&trDdTxt(e)?' (si salvás, la mitad)':'')+'</small></div>':'')+
   '<div>'+trModoH()+'</div><button type="button" data-trs="'+e.id+'" style="font-size:16px;font-weight:bold"'+(TR_YA?' disabled':'')+'>🎲 Tirar salvación</button>';
 else{h+=(e.sv?'<div class="trR">'+trTir(e)+(e.sv.man?'':' → '+(e.ok?'✔ ¡Salvaste!':'✖ Fallaste'))+'</div>':'')+(trDano(e)?'<div>'+trDano(e)+'</div>':'')+(trEstTxt(e,true)?'<div>'+trEstTxt(e,true)+'</div>':'');
  h+='<div><small>'+(e.st==='ok'?(e.ap&&(e.ap.d||e.ap.e)?'✔ Ya se aplicó.'+(e.ap.sinc?' (El estado no: no hay combate.)':''):'')
   :e.st==='no'?'El DM lo dejó pasar.':'El DM lo aplica.')+'</small></div>'}
 return h+'</div>'}
function trCartaD(e){const hecho=e.st==='ok'||e.st==='no',d=trDdTxt(e);
 let h='<div class="trE'+(hecho?' hecho':'')+'"><div style="text-align:left">'+esc(e.i||'🪤')+' <b>'+esc(e.n)+'</b> → <b>'+esc(e.f)+'</b> <small>'+esc(trTxt(e))+'</small></div>';
 if(e.st==='pend')h+='<div>⏳ Falta la salvación de '+(TRSV[e.sc]||e.sc)+' CD '+e.sd+(e.pj?' <small>(la tira el jugador)</small>':'')+'</div>'+abTxt(e.fi)+'<div>'+
   '<button type="button" data-trs="'+e.id+'"'+(TR_YA?' disabled':'')+'>🎲 Tirarla</button><button type="button" data-tro="1" data-id="'+e.id+'">✔ Salvó</button><button type="button" data-tro="0" data-id="'+e.id+'">✖ Falló</button></div>';
 else{h+='<div>'+(e.sv?trTir(e)+(e.sv.man?'':' → '+(e.ok?'✔ salvó':'✖ falló'))+' · ':'')+(trDano(e)||(d?'':'Sin daño'))+(trEstTxt(e)?' · '+trEstTxt(e):'')+'</div>';
  if(e.st==='res')h+='<div><button type="button" data-tra="'+e.id+'" style="font-weight:bold"'+(TR_YA?' disabled':'')+'>❤ Aplicar'+((e.d|0)?' −'+(e.r??e.d)+' PG':'')+(e.es&&!e.ok?' + '+esc(trEst(e.es)[1]):'')+'</button>'+(e.r!=null&&e.r!==(e.d|0)?'<button type="button" data-tra="'+e.id+'" data-ent="1"'+(TR_YA?' disabled':'')+'>Entero (−'+e.d+')</button>':'')+'<button type="button" data-tri="'+e.id+'">Ignorar</button></div>';
  else h+='<div><small>'+(e.st==='ok'?(e.ap&&(e.ap.d||e.ap.e)?'✔ Aplicado'+(e.ap.d?': −'+e.ap.d+' PG':'')+(e.ap.e?' y el estado':'')+(e.ap.sinc?' (el estado no: no está en el combate)':''):'✔ Listo')+'.':'Ignorado.')+'</small></div>'}
 return h+'</div>'}
function pintarTrp(){const ov=$('trpOv');if(!ov)return;const dm=modo==='dm';
 const L=TEV.filter(e=>dm?(e.st==='pend'||e.st==='res'||+e.id>TRV):(e.mio&&(e.st==='pend'||+e.id>TRV))),mx=Math.max(0,...L.map(e=>+e.id));
 const mostrar=L.length&&(mx>TRMIN||(!dm&&L.some(e=>e.st==='pend')));
 if(mx>TRMX){if(TRMX)try{navigator.vibrate&&navigator.vibrate(dm?[100]:[200,80,200])}catch(e){}TRMX=mx}
 const sig=mostrar?JSON.stringify([L,TRM,TR_YA,dm]):'';if(sig===TRSIG)return;TRSIG=sig;
 if(!mostrar){ov.hidden=true;ov.innerHTML='';return}
 const abiertos=L.some(e=>e.st==='pend'||(dm&&e.st==='res'));
 ov.innerHTML=(dm?'<div class="trH">🪤 Trampas</div>'+(L.some(e=>e.st==='pend')?'<div>'+trModoH()+'</div>':'')+L.slice(-6).map(trCartaD).join(''):L.slice(-3).map(trCartaJ).join(''))+
  '<div style="margin-top:6px">'+(dm&&abiertos?'<button type="button" data-trl="1">Más tarde</button>':'')+(!abiertos?'<button type="button" data-trok="1">OK</button>':'')+'</div>';
 ov.hidden=false;
 const p=document.fullscreenElement;if(p&&p!==$('vista')&&!p.contains(ov))p.appendChild(ov)}
async function trOvClick(e){const b=e.target.closest('button');if(!b)return;
 if(b.dataset.trm){TRM=b.dataset.trm;pintarTrp();return}
 if(b.dataset.trok){trVisto();TRMIN=Math.max(TRMIN,...TEV.map(x=>+x.id));pintarTrp();return}
 if(b.dataset.trl){TRMIN=Math.max(TRMIN,...TEV.map(x=>+x.id));pintarTrp();estado('🪤 Las trampas abiertas siguen esperando: vuelven a aparecer con la próxima.');return}
 if(TR_YA)return;
 const id=+(b.dataset.trs||b.dataset.tra||b.dataset.tri||b.dataset.id);if(!id)return;
 TR_YA=true;pintarTrp();let r;
 try{if(b.dataset.trs||b.dataset.tro!=null)r=await sb.rpc('trampa_salvar',Object.assign({p_ev:id,p_modo:TRM==='n'?'N':TRM||'n'},b.dataset.tro!=null?{p_ok:b.dataset.tro==='1'}:{}));
  else r=await vdO(sb.rpc('trampa_aplicar',{p_ev:id,p_on:!!b.dataset.tra,...(b.dataset.ent?{p_ent:true}:{})}))}catch(x){r={error:x}}
 TR_YA=false;
 if(r.error){aviso(r.error.message||String(r.error));TRSIG='';pintarTrp();return}
 TRM=null;trAvisar();try{rtPing('combate')}catch(x){}
 if(modo==='dm'){const v=b.dataset.tra&&TEV.find(x=>+x.id===id),z=v&&S.fichas.find(g=>g.id===v.fi);await vidaCargar(true);if(z)await caeNota([{f:z,ti:v.dt}])}await trEvCargar();ver(true)}
function trIniciar(){if(TV||modo==='local'){pintarTrAv();return}
 sb.rpc('trampas_ev').then(r=>{TR_OK=!r.error||!faltaFn(r.error);if(!r.error){TEV=Array.isArray(r.data)?r.data:[];TRMX=Math.max(0,...TEV.map(e=>+e.id));pintarTrp()}
  pintarTrAv();pintarTrLst();trCfgCargar()},()=>{});
 rtIniciar('trampa',puOye('tr',trEvCargar,{max:()=>TEV.some(e=>e.st==='pend'||e.st==='res')?12000:150000}));
 let n=0;setInterval(()=>{if(puVivo()||!TR_OK||document.hidden)return;n++;
  const hay=S.agr.some(x=>x.t==='trampa')||TEV.some(e=>e.st==='pend'||e.st==='res');
  if(hay?(n%2===0):(n%6===0))trEvCargar()},4000)}
trFormIni();
// niebla: espesor, vista de jugador, cubrir todo y quitar todo
$('fogVis').oninput=e=>{FOG_VIS=clamp(parseInt(e.target.value)||0,0,60);$('fogVisL').textContent=valTxt(FOG_VIS)};
$('fogPrev').onchange=e=>{NB_PREV=e.target.checked;$('fogPrevSel').style.display=NB_PREV?'':'none';dibujarNiebla();pintarFichas();estado(NB_PREV?'Vista de jugador: ves la niebla como la ve el jugador elegido (cada uno ve solo lo que alcanza su propio personaje).':'Vista del DM: ves todo.')};
$('fogPrevSel').onchange=e=>{PREV_J=e.target.value;dibujarNiebla();pintarFichas()};
$('bFogAll').onclick=()=>{
 if(modo!=='local'&&!NB_OK){aviso('Para usar niebla corré setup_tablero5.sql en Supabase.');return}
 const cs=celdasMundo(),m=new Map(NBM);cs.forEach(c=>m.set(c.a+','+c.b,{a:c.a,b:c.b,v:FOG_VIS,ok:true}));
 if(m.size>NBMAX){aviso('Serían '+m.size+' celdas y el máximo es '+NBMAX+'. Agrandá el tamaño de celda o pintá por partes.');return}
 if(!confirm('¿Cubrir todo el mapa con niebla ('+cs.length+' celdas, se ve '+valTxt(FOG_VIS)+' adentro)?'))return;
 aviso('',true);setNb([...m.values()]);dibujarNiebla();pintarFichas();if(modo==='dm')enviarNb();else guardarLocal();estado('Mapa cubierto de niebla.')};
$('bFogClr').onclick=()=>{if(!S.nb.length){aviso('No hay niebla.',true);return}
 if(!confirm('¿Quitar TODA la niebla ('+S.nb.length+' celdas)?'))return;
 aviso('',true);setNb([]);dibujarNiebla();pintarFichas();if(modo==='dm')op(sb.rpc('tablero_niebla_limpiar'));else guardarLocal();estado('Niebla quitada.')};
async function cargarCuentas(){
 const r=await sb.from('profiles').select('cuenta_id,username,is_dm,borrado_en');if(r.error)return;
 const m={};(r.data||[]).filter(p=>!p.is_dm&&!p.borrado_en).forEach(p=>{if(!m[p.cuenta_id])m[p.cuenta_id]=p.username});
 ACUENTAS=Object.entries(m).sort((a,b)=>a[1].localeCompare(b[1],'es'));pintarDeleg();pintarTV()}
function pintarDeleg(){const v=S.delegado||'';
 poneH($("delSel"),'<option value="">(nadie: solo yo)</option>'+ACUENTAS.map(([c,n])=>'<option value="'+esc(c)+'">'+esc(n)+'</option>').join(''));
 $('delSel').value=ACUENTAS.some(([c])=>c===v)?v:''}
$('delSel').onchange=e=>{S.delegado=e.target.value||null;persistirCfg();
 const n=(ACUENTAS.find(([c])=>c===S.delegado)||[])[1];estado(S.delegado?n+' puede mover todas las fichas visibles y usar Agregados mientras el tablero esté activo.':'Solo vos manejás el tablero.')};
$('bAgrRev').onclick=()=>{if(!S.agr.some(x=>x.vis===false)){aviso('No hay agregados ocultos.',true);return}
 S.agr.forEach(x=>x.vis=true);dibujarAgr();op(sb.rpc('tablero_agr_revelar'));estado('Los agregados ocultos ahora los ven los jugadores.')};
$('bAgrLimp').onclick=()=>{if(!S.agr.length){aviso('No hay agregados.',true);return}
 if(!confirm('¿Quitar TODOS los agregados ('+S.agr.length+')? No se puede deshacer.'))return;
 aviso('',true);S.agr=[];dibujarAgr();if(modo==='dm')op(sb.rpc('tablero_agr_limpiar'));else guardarLocal();estado('Agregados quitados.')};
function pintarAreaUI(){document.querySelectorAll('.arb').forEach(b=>b.classList.toggle('on',b.dataset.m===AREA_M));
 const m=AREA_M!=='medir';$('areaMed').style.display=m?'':'none';$('areaWl').style.display=AREA_M==='linea'?'':'none';
 $('areaOriL').style.display=(m&&S.forma==='cuad'&&(AREA_M==='radio'||AREA_M==='cubo'))?'':'none';$('areaAyuda').textContent=AAYUDA[AREA_M]||'';pintarHab();cjPintar();altPintar()}
function elegirArea(m){AREA_M=m;altCero();RG=null;dibujarRegla();
 if(m==='medir')AREA=null;else{AREA_L=ADEF[m];$('areaL').value=AREA_L;if(AREA)AREA.m=m}
 pintarAreaUI();recalcArea();estado(AAYUDA[m])}
$('areaModos').innerHTML=AMODOS.map(([k,i,t])=>'<button class="arb" data-m="'+k+'">'+i+' '+t+'</button>').join('');
$('areaModos').onclick=e=>{const b=e.target.closest('.arb');if(b)elegirArea(b.dataset.m)};
$('areaL').oninput=e=>{AREA_L=clamp(parseInt(e.target.value)||5,5,300);recalcArea()};
$('areaW').oninput=e=>{AREA_W=clamp(parseInt(e.target.value)||5,5,300);recalcArea()};
$('areaOri').onchange=e=>{AREA_O=e.target.value};
$('bAreaX').onclick=()=>{AREA=null;altCero(AREA_H);recalcArea();estado(AAYUDA[AREA_M]||'')};
function pintarReg(){dibujarAlcance();$('bReg').classList.toggle('on',REG_ON);$('vista').classList.toggle('reg',REG_ON||!!AG_TOOL);
 $('areaBar').style.display=REG_ON?'':'none';if(!REG_ON&&AREA){AREA=null;recalcArea()}if(REG_ON)pintarAreaUI();apPintar()}
$('bReg').onclick=()=>{REG_ON=!REG_ON;if(REG_ON){AG_TOOL=null;pintarAgr();if(Date.now()-CJT.t>5000)cjCargar(true)}if(!REG_ON){RG=null;dibujarRegla();if(SBK==='reg')sbCerrar();if(MTK==='mag'){MTK=null;cjCerrar(true);mtDevolver();mtPintar()}}else if(!TV&&SBK!=='reg'&&MTK!=='mag')menuCajon('reg');pintarReg();
 estado(REG_ON?'📏 Regla y áreas: elegí Medir, Radio, Cubo, Cono o Línea (cada celda son '+FT+' pies). Con dos dedos movés el mapa. Tocá de nuevo 📏 para apagarla.':ayuda())};
$('zMas').onclick=()=>{const r=rect();zoomEn(r.left+r.width/2,r.top+r.height/2,1.3)};
$('zMenos').onclick=()=>{const r=rect();zoomEn(r.left+r.width/2,r.top+r.height/2,1/1.3)};
$('zFit').onclick=()=>encajar();
if(vista.requestFullscreen)$('bFs').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else vista.requestFullscreen()};
else $('bFs').style.display='none';
document.addEventListener('fullscreenchange',()=>setTimeout(()=>{if(TV){CAMK='';camTV(true)}else reencuadrar()},120));
window.addEventListener('resize',()=>{if(TV){CAMK='';camTV(true)}else if(!G&&Math.abs(innerWidth-ANCHO0)>2){ANCHO0=innerWidth;reencuadrar()}else if(!esFs()){const r=rect(),s=sinTocar();if(r.width&&VTAM)VTAM={w:r.width,h:r.height};if(s)ENC.k=encK()}});   // si solo cambió el alto (teclado del celular, barra del navegador) la vista no se mueve
var ANCHO0=innerWidth;

/* ---------- modo TV (tablero.html?tv=1) ---------- */
// cámara: lo que mandó el DM; si no, la ficha del turno (PJ); si no, todos los PJ; si no, todas las fichas; si no, todo el mapa
const camMk=()=>[S.W,S.H,S.bg.url||''].join('|');   // de qué mapa es un encuadre: si cambia el mapa, no sirve más
function camVista(){const r=rect();if(!r.width||!V.k)return null;const L=camLibre(),a=aMundo(r.left+L.x,r.top),b=aMundo(r.left+L.x+L.w,r.bottom);return{x:a.x,y:a.y,w:b.x-a.x,h:b.y-a.y,mk:camMk()}}
// lugar libre para el mapa: en la tele, la columna de la iniciativa no tapa nada
function camLibre(){const r=rect(),i=TV&&S.cmb?$('iniTira'):null,x=i&&i.children.length?i.offsetLeft+i.offsetWidth:0;return{x,y:0,w:Math.max(80,r.width-x),h:r.height}}
var CAMR=null;   // último encuadre automático: si todos siguen adentro, la cámara no se mueve (marea menos)
// encuadre automático: todos los que pelean y se ven (sin combate, los PJ). Si no entran sin que las fichas queden chiquitas, los más cercanos al del turno.
function camAuto(L){let fs=[],c=null;
 if(S.cmb){const ids=new Set();((INI.d&&INI.d.l)||[]).forEach(x=>{const f=iniFicha(x);if(f)ids.add(f.id)});
  fs=S.fichas.filter(f=>(ids.has(f.id)||f.tipo==='pj'||esTurno(f))&&!esMuerta(f)&&!fichaTapada(f));c=fs.find(esTurno)}
 if(!fs.length)fs=S.fichas.filter(f=>f.tipo==='pj'&&!fichaTapada(f));if(!fs.length)fs=S.fichas.filter(f=>!fichaTapada(f));if(!fs.length)return null;
 const P=fs.map(f=>({p:centroFicha(f),pj:f.tipo==='pj'})),B=P.some(z=>z.pj)?P.filter(z=>z.pj):P,o=c?centroFicha(c):{x:B.reduce((a,z)=>a+z.p.x,0)/B.length,y:B.reduce((a,z)=>a+z.p.y,0)/B.length};
 P.sort((a,b)=>Math.hypot(a.p.x-o.x,a.p.y-o.y)-Math.hypot(b.p.x-o.x,b.p.y-o.y));
 const m=S.size*2,mw=S.size*13;let x0=1/0,x1=-1/0,y0=1/0,y1=-1/0,R=null;
 for(const{p}of P){const a=Math.min(x0,p.x-m),b=Math.max(x1,p.x+m),d=Math.min(y0,p.y-m),e=Math.max(y1,p.y+m);
  if(R&&S.size*Math.min(L.w/(b-a),L.h/(e-d))<L.h*.055)break;   // casilla más chica que esto: de lejos no se distingue
  x0=a;x1=b;y0=d;y1=e;const w=Math.max(x1-x0,mw),h=Math.max(y1-y0,mw*L.h/L.w);R={x:(x0+x1)/2-w/2,y:(y0+y1)/2-h/2,w,h,q:[x0,y0,x1,y1]}}
 return R}
function camTV(forzar){if(!TV||$('vista').style.display==='none')return;
 if(!forzar&&Date.now()<CAMP)return;
 const r=rect();if(!r.width)return;const L=camLibre();let R=null;const C=window.TVR?TVR.cam():null,v=C?(C.v&&C.v.mk===camMk()?C.v:null):S.tvv;   // C = la maneja el 📺 control de esta compu; si no, lo guardado en la base
 if(C&&C.k==='todo')R={x:0,y:0,w:S.W,h:S.H};
 else if(v&&+v.w>0&&+v.h>0)R={x:+v.x,y:+v.y,w:+v.w,h:+v.h};
 else{R=camAuto(L);const z=CAMR,k=camMk()+'|'+L.w+'|'+L.h;
  if(R){const q=R.q;if(!forzar&&z&&z.k===k&&q[0]>=z.x&&q[1]>=z.y&&q[2]<=z.x+z.w&&q[3]<=z.y+z.h&&Math.max(R.w/z.w,R.h/z.h)>.62)return;R.k=k}
  CAMR=R}
 if(!R)R={x:0,y:0,w:S.W,h:S.H};if(R!==CAMR)CAMR=null;
 const q=S.size/2,k=[R.x,R.y,R.w,R.h].map(n=>Math.round(n/q)).join(',')+'|'+L.x+','+L.w+','+L.h;
 if(!forzar&&k===CAMK)return;CAMK=k;
 V.k=clamp(Math.min(L.w/R.w,L.h/R.h),MIN_K,MAX_K);V.x=L.x+L.w/2-(R.x+R.w/2)*V.k;V.y=L.h/2-(R.y+R.h/2)*V.k;aplicarV()}
if(TV){
 // si alguien toca la TV, la cámara automática espera 30 segundos
 ['pointerdown','wheel'].forEach(ev=>$('vista').addEventListener(ev,()=>{CAMP=Date.now()+30000},{passive:true}));
 setInterval(()=>{if(CAMP&&Date.now()>=CAMP){CAMP=0;CAMK='';camTV(true)}},2000);
 const fsb=$('tvFs');fsb.style.display='block';
 fsb.onclick=()=>{const d=document.documentElement;if(document.fullscreenElement)document.exitFullscreen();else if(d.requestFullscreen)d.requestFullscreen().catch(()=>{});despierto()};
 let tmF;const mostrarFs=()=>{fsb.style.opacity=.6;document.body.style.cursor='';clearTimeout(tmF);tmF=setTimeout(()=>{fsb.style.opacity=0;document.body.style.cursor='none'},3000)};
 document.addEventListener('mousemove',mostrarFs);document.addEventListener('pointerdown',mostrarFs);mostrarFs()}
async function despierto(){try{if(TV&&navigator.wakeLock&&!document.hidden)await navigator.wakeLock.request('screen')}catch(e){}}
// controles del DM: qué cuenta puede abrir el modo TV y qué encuadre ve la TV
function pintarTV(){if(!$('tvSel'))return;const v=S.tvc||'';
 poneH($("tvSel"),'<option value="">(ninguna: solo yo)</option>'+ACUENTAS.map(([c,n])=>'<option value="'+esc(c)+'">'+esc(n)+'</option>').join(''));
 $('tvSel').value=ACUENTAS.some(([c])=>c===v)?v:'';
 const n=(ACUENTAS.find(([c])=>c===S.tvc)||[])[1];
 $('tvInfo').innerHTML=!TV_OK?'Para usar el modo TV corré setup_tablero14.sql en Supabase.':
  (S.tvv?'🎯 La TV muestra <b>la vista que mandaste</b>.':'🤖 La TV usa la <b>cámara automática</b>: sigue al PJ del turno en combate y, si no, encuadra a todos los PJ.')+
  '<br>En la tele entrá '+(n?'con la cuenta <b>'+esc(n)+'</b> (o la tuya)':'con tu cuenta (o elegí una cuenta arriba)')+' y abrí <b>tablero.html?tv=1</b>. Ve lo mismo que un jugador: lo oculto y la niebla no aparecen.';
 $('tvAuto').disabled=!S.tvv}
$('tvSel').onchange=e=>{if(!TV_OK){e.target.value='';aviso('Para usar el modo TV corré setup_tablero14.sql en Supabase.');return}
 S.tvc=e.target.value||null;persistirCfg();pintarTV();
 const n=(ACUENTAS.find(([c])=>c===S.tvc)||[])[1];estado(S.tvc?'📺 '+n+' ya puede abrir el modo TV.':'Solo vos podés abrir el modo TV.')};
$('tvMandar').onclick=()=>{if(!TV_OK){aviso('Para usar el modo TV corré setup_tablero14.sql en Supabase.');return}
 const r=rect(),a=aMundo(r.left,r.top),b=aMundo(r.right,r.bottom);
 S.tvv={x:Math.round(a.x),y:Math.round(a.y),w:Math.max(1,Math.round(b.x-a.x)),h:Math.max(1,Math.round(b.y-a.y))};
 persistirCfg();pintarTV();estado('🎯 La TV ahora muestra lo mismo que ves vos. Tocá 🤖 para volver a la cámara automática.')};
$('tvAuto').onclick=()=>{S.tvv=null;persistirCfg();pintarTV();estado('🤖 La TV volvió a la cámara automática.')};
$('tvAbrirAca').onclick=()=>{if(window.TVR)TVR.abrir()};
/* ---------- deshacer (DM y modo local): fichas, agregados, paredes y niebla ---------- */
// Antes de cada toque, clic, cambio o tecla se guarda cómo estaba el tablero; si después cambió, queda un paso para deshacer.
var UNDO=[],UBASE=null,UTMS=[];
function undoOk(){return modo==='dm'||modo==='local'}
function snapU(){return{f:JSON.stringify(S.fichas.filter(f=>!znF(f))),a:JSON.stringify(S.agr),
 m:JSON.stringify(S.mu.map(m=>[m.a,m.b,m.l,m.t,m.k,m.s,m.cd])),n:JSON.stringify(S.nb.map(c=>[c.a,c.b,c.v])),
 c:JSON.stringify({size:S.size,ox:S.ox,oy:S.oy,cw:S.cw,ch:S.ch,ex:S.ex|0,ey:S.ey|0,fit:!!S.fit}),g:S.bg.tipo+'|'+S.bg.url}}   // c = tamaño y posición de la cuadrícula; g = con qué foto
const difU=(x,y)=>x.f!==y.f||x.a!==y.a||x.m!==y.m||x.n!==y.n||(x.c!==y.c&&x.g===y.g);
const undoTit=()=>{const p=UNDO[UNDO.length-1];return p?'Deshacer'+(p.v?': '+p.t:' ('+UNDO.length+')'):VDT0?'Deshacer lo último':'Deshacer: todavía no hay nada'};
function pintarUndo(){const b=$('bUndo');if(!b)return;b.disabled=!UNDO.length;b.title=undoTit()}
function undoLimpiar(){UNDO=UNDO.filter(p=>p.v);UBASE=null;pintarUndo()}   // la vida y los estados no son de un mapa: esos pasos quedan
// ---- ↶ vida y estados (setup_deshacer.sql) ----
// La base anota sola el antes y el después de lo que cambia quien dirige. Acá, todo lo que toca vida o estados se manda con vdO(pedido);
// cuando termina la seguidilla (un daño a varios, golpe + estado) se pide qué cambió y queda como UN paso: {v:[renglones], t:'−12 a Orco', h: cuándo}.
var VDP=0,VDT0=0,VDT=null,VDU=0,VD_OK=null,VDF=null,VDX=false,VDARM=0,VDARMT=0;
async function vdO(p){if(modo!=='dm'||VD_OK===false)return await p;
 VDP++;clearTimeout(VDT);VDT=null;if(!VDT0){VDT0=Date.now();sbPintar()}   // ↶ se puede tocar ya mismo
 try{return await p}finally{if(!--VDP)VDT=setTimeout(vdCierra,1200)}}
function vdCierra(){clearTimeout(VDT);VDT=null;if(!VDT0)return VDF;const s=(Date.now()-VDT0)/1000+1;VDT0=0;return VDF=(async()=>{await VDF;
 let r;try{r=await sb.rpc('vida_pasos',{p_seg:s,p_desde:VDU})}catch(e){return}
 if(r.error){if(faltaFn(r.error))VD_OK=false;return}
 VD_OK=true;const d=r.data||{};VDU=Math.max(VDU,+d.u||0);if(!(d.l||[]).length)return;
 const T=d.l.map(x=>(x.h?(x.h<0?'−'+-x.h:'+'+x.h)+(x.s?' y 🩹':''):'🩹 estados')+' a '+x.n);
 UNDO.push({v:d.ids,t:T.slice(0,3).join(', ')+(T.length>3?' y '+(T.length-3)+' más':''),h:Date.now()});if(UNDO.length>30)UNDO.shift();pintarUndo();sbPintar()})()}
async function vdUndo(p){VDX=true;let r;try{r=await sb.rpc('vida_deshacer',{p_ids:p.v})}catch(e){r={error:e}}VDX=false;
 if(r.error){UNDO.push(p);pintarUndo();avisoMapa('⚠ No se pudo deshacer: '+(r.error.message||r.error));return}
 const d=r.data||{},no=d.no||[],co=d.conc||[];
 try{rtPing('combate');rtPing('tablero')}catch(e){}
 await vidaCargar(true);ESTSIG='';pintarEst();estIconos();dibujarAlcance();ver(true);
 avisoMapa(((d.ok||[]).length?'↶ Deshecho: '+p.t+'.':'↶ No se deshizo nada.')+(no.length?' ⚠ '+no.join(', ')+': algo cambió después, así que eso no se tocó. Corregilo a mano.':'')+
  (co.length?' 🧠 '+co.join(', ')+' se concentra de nuevo, pero sus áreas, efectos e invocadas no vuelven.':''))}
function undoPre(e){if(!undoOk()||(e&&e.target&&e.target.closest&&e.target.closest('[data-sb="und"]')))return;UTMS.forEach(clearTimeout);UTMS=[];if(!UBASE)UBASE=snapU();if(VDT&&!VDP)vdCierra()}   // otro toque: lo anterior ya es un paso aparte
function undoMira(fin){if(!UBASE)return;if(G)return;const c=snapU();
 if(difU(UBASE,c)){UNDO.push(UBASE);if(UNDO.length>30)UNDO.shift();UBASE=null;pintarUndo()}else if(fin)UBASE=null}
// se mira enseguida y otra vez al rato (algunas cosas se agregan después de pedir datos, como las criaturas)
function undoPost(e){if(!undoOk()||(e&&e.target&&e.target.closest&&e.target.closest('[data-sb="und"]')))return;UTMS.forEach(clearTimeout);
 UTMS=[setTimeout(()=>undoMira(false),80),setTimeout(()=>undoMira(false),1500),setTimeout(()=>undoMira(true),3000)]}
['pointerdown','keydown','click','change'].forEach(t=>document.addEventListener(t,undoPre,true));
['pointerup','pointercancel','keyup','click','change'].forEach(t=>document.addEventListener(t,undoPost,true));
async function deshacer(){if(!undoOk()||VDX)return;UTMS.forEach(clearTimeout);UTMS=[];
 for(let i=0;i<40&&VDP;i++)await new Promise(z=>setTimeout(z,100));   // si el golpe todavía está viajando, lo espera
 await vdCierra();
 if(UBASE){const c=snapU();if(difU(UBASE,c)){UNDO.push(UBASE)}UBASE=null}
 {const v=UNDO[UNDO.length-1];   // un golpe de hace rato: primero dice cuál es
  if(v&&v.v&&Date.now()-v.h>20000&&!(VDARM===v.h&&Date.now()-VDARMT<6000)){VDARM=v.h;VDARMT=Date.now();avisoMapa('↶ Va a deshacer: '+v.t+'. Tocá otra vez para confirmar.');return}VDARM=0}
 const p=UNDO.pop();pintarUndo();if(!p){estado('No hay nada para deshacer.'+(VD_OK===false?' (Para deshacer también la vida y los estados corré setup_deshacer.sql en Supabase.)':''));return}
 if(p.v){await vdUndo(p);return}
 const c=snapU(),que=[];
 if(p.f!==c.f){const prev=JSON.parse(p.f),ids=new Set(prev.map(f=>f.id)),viejo=new Map(S.fichas.map(f=>[f.id,JSON.stringify(f)]));
  const fuera=S.fichas.filter(f=>!ids.has(f.id)),quitar=fuera.map(f=>f.id),cambio=prev.filter(f=>viejo.get(f.id)!==JSON.stringify(f));
  S.fichas=prev;if(sel&&!ids.has(sel))sel=null;
  if(fuera.some(f=>DUPS.has(f.id)))cmbSacar(fuera.filter(f=>DUPS.has(f.id)));   // la copia también había entrado al combate
  if(modo==='dm'){if(quitar.length)op(sb.from('tablero_fichas').delete().in('id',quitar));if(cambio.length)persistirF(cambio)}
  que.push('fichas')}
 if(p.a!==c.a){S.agr=JSON.parse(p.a);if(modo==='dm')op(sb.rpc('tablero_agr_reemplazar',{p_items:S.agr.map(agFila)}));dibujarAgr();que.push('agregados')}
 if(p.m!==c.m){const ab=new Map(S.mu.map(m=>[m.a+','+m.b+','+m.l,m])),arr=JSON.parse(p.m).map(x=>{const o=ab.get(x[0]+','+x[1]+','+x[2]);
   return normMu({a:x[0],b:x[1],l:x[2],t:x[3],k:x[4],s:x[5],cd:x[6],ab:o&&o.t===x[3]?o.ab:false,h:o?o.h:false})});
  setMu(arr);dibujarMuros();
  if(modo==='dm')op((async()=>{let r=await sb.rpc('tablero_muros_limpiar');if(r.error)return r;
   for(let i=0;i<arr.length;i+=500){r=await sb.rpc('tablero_muros_poner',{p_items:arr.slice(i,i+500).map(x=>({a:x.a,b:x.b,l:x.l,t:x.t,k:x.k,s:x.s,cd:x.cd}))});if(r.error)return r}return r})());
  que.push('paredes')}
 if(p.n!==c.n){setNb(JSON.parse(p.n).map(x=>({a:x[0],b:x[1],v:x[2],ok:true})));enviarNb();que.push('niebla')}
 if(p.c!==c.c&&p.g===c.g){Object.assign(S,JSON.parse(p.c));todo();que.push('cuadrícula')}
 if(modo==='local')guardarLocal();
 VISC.k=null;pintarFichas();
pintarHl();pintarPJs();dibujarNiebla();
 estado('↶ Deshecho ('+(que.join(', ')||'nada cambió')+').'+(UNDO.length?' Quedan '+UNDO.length+' pasos.':''))}
$('bUndo').onclick=deshacer;
// la ficha elegida: barra con Renombrar y Quitar a la vista (DM y modo local)
$('agIn').addEventListener('click',e=>{const m=e.target.closest('[data-mn]');if(m){mnPedir(m.dataset.mn,m.dataset.fo);return}
 const s=e.target.closest('[data-agsol],[data-ages]');if(!s)return;if(s.dataset.agsol!=null)agSoltar(s.dataset.agsol);else agAbrir(s.dataset.ages)});
var VMPED=null;
function pintarSel(){if(IVL.length)pintarIv();pintarEfx();pintarAub();pintarVue();pintarAg();const b=$('selBar');if(!b)return;const f=ficha(sel),td=$('ftamDet');
 if(!f||!undoOk()||TV){b.hidden=true;if(td)td.hidden=true;pintarVida();return}
 b.hidden=false;$('selNom').textContent=(f.em&&!f.imagen?f.em+' ':'')+f.nombre;pintarFoto(f);
 if(td){td.hidden=false;$('ftamRes').textContent='('+(TALLAS[f.talla-1]||'')+' · '+valTxt(velDe(f))+')';const vm=$('velMod'),h=velModH(f);if(vm&&vm._h!==h){vm._h=h;vm.innerHTML=h}
  if(modo==='dm'&&velTexto(f)===undefined&&VMPED!==f.id){VMPED=f.id;atCargar([f]).then(()=>{if(sel===f.id){pintarSel();pintarAg()}})}}   // el texto de su velocidad se baja recién al elegirla
 pintarVida()}
function quitarFichas(ids,msg,sinCmb){const s=new Set(ids),quit=S.fichas.filter(x=>s.has(x.id));S.fichas=S.fichas.filter(x=>!s.has(x.id));if(sel&&s.has(sel))sel=null;
 pintarFichas();pintarHl();pintarPJs();
 if(modo==='dm')op(sb.from('tablero_fichas').delete().in('id',ids));else guardarLocal();estado(msg);
 if(!sinCmb)cmbSacar(quit)}
$('sbDel').onclick=()=>{const f=ficha(sel);if(!f)return;quitarFichas([f.id],'🗑 '+f.nombre+' quitado del tablero. (↶ para deshacer)')};
// ✏ renombrar ahí mismo (un cuadro del navegador sacaría de la pantalla completa)
var RENF=null;
function renFin(ok){const i=$('selRen'),f=ficha(RENF),n=i.value.trim().slice(0,30);if(RENF==null)return;RENF=null;i.hidden=true;$('selNom').hidden=false;
 if(ok&&f&&n&&n!==f.nombre){f.nombre=n;pintarFichas();pintarSel();persistirF([f]);estado('✏ Ahora se llama '+n+'.')}}
$('sbRen').onclick=()=>{const f=ficha(sel);if(!f)return;if(RENF!=null){renFin(true);return}RENF=f.id;const i=$('selRen');i.value=f.nombre;i.hidden=false;$('selNom').hidden=true;i.focus();i.select()};
$('selRen').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')renFin(true);else if(e.key==='Escape')renFin(false)};
$('selRen').onblur=()=>setTimeout(()=>{if(document.activeElement!==$('selRen'))renFin(true)},150);
/* ---------- 📷 foto temporal de una ficha (sin SQL): vive en el almacén "items" como ficha-….jpg (Combate solo barre las skin-…) ---------- */
// si está en el combate cambia también su carta y, como en Combate, se tapa su ficha del bestiario. La original nunca se toca.
function fotoTemp(f){return !!f&&/\/items\/(?:ficha|skin)-[^\/?]+|^data:image\//.test(f.imagen||'')}
function fotoOrig(f){if(f.tipo==='pj')return f.jugador?retrato(f.jugador):'';const c=f.cid!=null?CRS.find(x=>String(x.id)===String(f.cid)):null;return c&&c.imagen||''}
const fotoCopias=f=>f.tipo==='criatura'&&f.cid!=null?S.fichas.filter(x=>x.tipo==='criatura'&&String(x.cid)===String(f.cid)):[f];
var FOTO_YA=false;
function pintarFoto(f){$('sbFoto').disabled=FOTO_YA;$('sbFoto').textContent=FOTO_YA?'⏳ Subiendo…':'📷 Cambiar foto';$('sbFotoO').hidden=!fotoTemp(f);
 const n=fotoCopias(f).length;$('sbFotoT').hidden=n<2;$('sbFotoN').textContent='La foto, a las '+n+' copias de esta criatura'}
async function fotoPoner(id,url){const f=ficha(id);if(!f)return;   // url null = la original de cada una
 const L=$('sbFotoTo').checked?fotoCopias(f):[f];undoPre();L.forEach(x=>x.imagen=url==null?fotoOrig(x):url);undoPost();
 pintarFichas();pintarSel();persistirF(L);let cmb=false;
 if(modo==='dm'&&S.cmb){await vidaCargar(true);const cs=L.map(combDe).filter(c=>c&&c.tipo==='criatura');
  if(cs.length){const r=await sb.from('combatientes').update({imagen:L[0].imagen||'',...(url!=null&&await cmbCol('ver_ficha')?{ver_ficha:false}:{})}).in('id',cs.map(c=>c.id));
   if(r.error){aviso('La foto cambió en el tablero, pero no en Combate: '+r.error.message);return}cmb=true;try{rtPing('combate')}catch(e){}iniCargar(true)}}
 aviso((url==null?'↩ Volvió la foto original':'📷 Foto cambiada')+(L.length>1?' en '+L.length+' fichas':'')+(cmb?', acá y en Combate.':'.')+(cmb&&url!=null?' Su ficha del bestiario quedó oculta a los jugadores.':''),true)}
$('sbFoto').onclick=()=>$('sbFotoF').click();
$('sbFotoO').onclick=()=>{if(sel!=null)fotoPoner(sel,null)};
$('sbFotoF').onchange=async e=>{const a=e.target.files[0],id=sel;e.target.value='';if(!a||!ficha(id)||FOTO_YA)return;
 if(a.type&&a.type.indexOf('image/')!==0){aviso('Elegí una foto.');return}
 FOTO_YA=true;pintarFoto(ficha(id));let url=null;
 try{const blob=await comprimir(a,modo==='dm'?500:160);
  if(modo==='dm'){const nom='ficha-'+(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2))+'.jpg',b=sb.storage.from('items');
   const up=await b.upload(nom,blob,{contentType:'image/jpeg'});if(up.error)throw up.error;url=b.getPublicUrl(nom).data.publicUrl}
  else url=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(blob)})}
 catch(x){aviso('No se pudo cambiar la foto: '+(x.message||x))}
 FOTO_YA=false;if(url){await fotoPoner(id,url);AJU.img(id,url)}const g=ficha(sel);if(g)pintarFoto(g)};
$('sbNo').onclick=()=>{sel=null;pintarFichas();pintarHl()};
$('bDelNpc').onclick=()=>{const l=S.fichas.filter(f=>f.tipo==='npc');if(!l.length){aviso('No hay NPC ni animales en el tablero.',true);return}
 if(!confirm('¿Quitar los '+l.length+' NPC y animales del tablero?\n\n'+l.map(f=>f.nombre).slice(0,12).join(', ')+(l.length>12?'…':'')+'\n\n(Lo podés deshacer con ↶)'))return;
 quitarFichas(l.map(f=>f.id),'🧹 '+l.length+' NPC quitados. (↶ para deshacer)')};
// teclado: Supr/Delete quita la ficha elegida; Ctrl+Z deshace
document.addEventListener('keydown',e=>{if(!undoOk()||TV)return;const t=e.target&&e.target.tagName;if(t==='INPUT'||t==='TEXTAREA'||t==='SELECT')return;
 if((e.ctrlKey||e.metaKey)&&(e.key==='z'||e.key==='Z')){e.preventDefault();deshacer()}
 else if((e.key==='Delete'||e.key==='Supr')&&ficha(sel)){e.preventDefault();$('sbDel').click()}});
pintarUndo();
/* ---------- barra lateral (dentro y fuera de pantalla completa): se abre con la flechita ❯ del borde ---------- */
// Los cuadros que ya existen (regla, vida, estados, visibilidad…) se MUDAN al cajón mientras está abierto y vuelven a su lugar al cerrarlo.
// En el iPhone (sin pantalla completa de verdad) el mapa ocupa toda la pantalla con la clase fsx.
const SBI=[['acc','✅','Acción, adicional y reacción','Turno'],['agr','✊','Moverse y agarrar','Turno'],['mas','⋯','Esquivar, ayudar, esconderse y preparar','Turno'],['vue','🪽','Volar y altura','Turno'],
 ['reg','📏','Regla, conjuros, áreas y 📣 Lanzar','Tirar'],['dad','🎲','Mis dados','Tirar'],['fic','👤','Mi ficha','Tirar'],['ins','✦','Usar mi inspiración sagrada','Tirar'],['her','🦸','Usar mi inspiración heroica','Tirar'],
 ['vid','❤','Vida','Ficha'],['est','🩹','Estados','Ficha'],['vis','👁','Visibilidad y revelar','Ficha'],['tam','📐','Tamaño y velocidad','Ficha'],['luz','💡','Luz y altura','Ficha'],['aur','⭕','Efectos de conjuros y auras','Ficha'],['inv','👻','Criaturas invocadas','Ficha'],['fot','📷','Foto temporal y nombre','Ficha'],
 ['esc','📖','Narrar: textos, imágenes y escenas','Mesa'],['bot','🎁','Repartir botín','Mesa'],['not','📝','Notas rápidas (tecla N)','Mesa'],['pis','📨','Entregar una pista o un documento','Mesa'],['agd','🧱','Agregados','Mesa'],['his','📜','Historial','Mesa'],['pau','⏸','Pausa: que los jugadores no se muevan','Mesa'],['tel','📺','La tele: transmitir y manejarla','Mesa'],['und','↶','Deshacer','Mesa']];
const SBOX={fot:['selBar'],vue:['vueBox'],acc:['accBox'],agr:['cmbBar','agBox'],mas:['selBar','masBox'],agd:['agrDet'],tam:['selBar','ftamDet'],luz:['selBar','luzBox'],aur:['selBar','efxBox','auBox'],inv:['ivBox'],his:['histBox'],reg:['areaBar','efBox','dmgDet'],vid:['selBar','vidaBox'],est:['selBar','estBox','efxBox'],vis:['selBar','visBox']};
let SBK=null,SBPH=[],SBTM=null,SBMSG='',SBMT=null;
const esFs=()=>document.fullscreenElement===vista||vista.classList.contains('fsx');
function sbDevolver(){SBPH.forEach(([ph,el])=>{if(ph.parentNode)ph.replaceWith(el)});SBPH=[]}
function sbCerrar(){if(SBK==='dad'||SBK==='fic'){if(window.MPJ)MPJ.cerrar(true)}sbDevolver();SBK=null;$('sdrw').classList.remove('ab');sbPintar();if(SBTMP){SBTMP=false;sbVer(false,true)}}
function sbVisible(el){return !!el&&!el.hidden&&el.style.display!=='none'}
function sbAbrir(k){if(k==='pau'){frBoton();return}if(k==='pis'){PISTAS.abrir();return}if(k==='esc'){TELON.panel();return}if(k==='not'){NOTAS.alternar();sbPintar();return}if(MTK)mtCerrar();if(tlAngosto()&&tlAbierto())tlCerrar();if((k==='vue'||k==='agr'||k==='luz'||k==='aur')&&!ficha(sel)&&S.yo){const mf=S.fichas.find(x=>x.tipo==='pj'&&x.jugador===S.yo);if(mf){sel=mf.id;pintarFichas();pintarHl()}}if(SBK===k&&k!=='dad'&&k!=='fic'){sbCerrar();return}
 if((k==='dad'||k==='fic')&&SBK===k&&window.MPJ&&MPJ.tab()===(k==='dad'?'dados':'ficha')){sbCerrar();return}
 if(SBK&&SBK!==k){const era=SBK;if((era==='dad'||era==='fic')&&(k==='dad'||k==='fic')){}else{if(window.MPJ&&(era==='dad'||era==='fic'))MPJ.cerrar(true);sbDevolver()}}
 SBK=k;const it=SBI.find(x=>x[0]===k);$('sdrwT').textContent=it[1]+' '+it[2];$('sdrw').classList.add('ab');
 const box=$('sdrwBox');
 if(k==='reg'&&!REG_ON)$('bReg').click();
 if(SBOX[k]&&!SBPH.length)SBOX[k].forEach(id=>{const el=$(id);if(!el)return;const ph=document.createComment('sb');el.replaceWith(ph);box.appendChild(el);SBPH.push([ph,el]);if(el.tagName==='DETAILS')el.open=true});
 if(k==='dad'||k==='fic'){if(window.MPJ)MPJ.abrir(k==='dad'?'dados':'ficha',$('sdrwMp'));else $('sdrwMp').innerHTML='<i>Falta mipj.js (recargá la página).</i>'}
 sbPintar()}
// 📖 narrador (telon.js): los botones de la escena que son del Tablero, y el lugar que ocupa a la derecha
function narrKit(s){const e=s.encuentro_id&&ENCT.find(x=>x.id==s.encuentro_id),L=[];
 if(e)L.push({k:'enc',t:'⚔ Encuentro',ti:'Poner «'+e.nombre+'» en el mapa'});if(s.loot_id)L.push({k:'bot',t:'🎁 Botín',ti:'Repartir el botín de la escena'});return L}
function narrHacer(k,s){if(k==='bot')abrirBotin(false,{e:s.id,s:s.escenario_id});else if(k==='enc')Promise.all([ENCTP,CRP]).then(()=>ponerEnc(s.encuentro_id,true))}
function narrPanel(e){if(e==='ab'){if(tlAbierto())tlCerrar();if(innerWidth<=600&&SBK)sbCerrar()}sbPintar();if(sinTocar())ENC.f()}
// abre la barra (si estaba cerrada) y un cuadro
function sbMostrar(k){if($('sbar').classList.contains('pleg'))sbVer(true);if(SBK!==k)sbAbrir(k)}
const sbClave=()=>esFs()?'valdoriaSbPleg':'valdoriaSbPlegN';
function sbVer(ab,noGuardar){$('sbar').classList.toggle('pleg',!ab);vista.classList.toggle('sbab',!!ab);if(!ab&&SBK)sbCerrar();
 if(!noGuardar){try{localStorage.setItem(sbClave(),ab?'0':'1')}catch(x){}sbPintar();if(sinTocar()&&!(ENC.pj&&ENCTO))ENC.f()}}
// abre un cuadro del cajón desde afuera de la barra; si la barra estaba plegada, se vuelve a plegar al cerrarlo
function menuCajon(k){if($('sbar').classList.contains('pleg')){sbVer(true,true);SBTMP=true}if(SBK!==k)sbAbrir(k)}
// como quedó la última vez en este modo (la primera: abierta en pantalla completa o en la compu, cerrada en el celular)
function sbRecordar(){let v=null;try{v=localStorage.getItem(sbClave())}catch(x){}sbVer(v==null?esFs()||innerWidth>=900:v!=='1',true)}
// mensaje que se ve aunque el texto de abajo del mapa esté tapado
function avisoMapa(t){if(TV)estado(t);else sbAviso(t,true)}
function sbCentrar(){let f=null;
 if(S.cmb)f=S.fichas.find(x=>esTurno(x)&&!fichaTapada(x));
 if(!f&&S.yo)f=S.fichas.find(x=>x.tipo==='pj'&&x.jugador===S.yo&&!fichaTapada(x));
 if(!f)f=ficha(sel);
 if(!f){sbAviso(S.cmb?'No veo la ficha del turno en el mapa.':'No hay una ficha tuya ni una elegida para centrar.');return}
 centrarEn(f,'🎯 '+f.nombre)}
function sbAviso(t,ok){const m=$('sMsg');if(!m)return;m.textContent=t||'';m.className=ok?'ok':'';m.style.display=t?'block':'none';clearTimeout(SBMT);if(t)SBMT=setTimeout(()=>{m.style.display='none'},5000)}
function sbPuede(k){const c=S.cmb,mio=!!c&&modo==='jug'&&!S.deleg&&cmbMio();
 // los de la ficha: solo con una elegida (o con su cuadro abierto)
 if(modo!=='jug'&&SBK!==k&&['vid','est','vis','tam','luz'].includes(k)&&!ficha(sel))return {ver:false,ok:true};
 if(k==='ins')return {ver:modo==='jug'&&INSN>0,ok:true};
 if(k==='her')return {ver:modo==='jug'&&!!INSH,ok:true};
 if(k==='mas')return {ver:modo==='dm'&&!TV&&!!S.cmb&&MS_OK!==null,ok:true,tu:masPre()};
 if((k==='acc'||k==='agr'||k==='vue')&&mtOn())return {ver:false,ok:true};   // están en la barra de abajo
 if(k==='acc')return {ver:!!S.cmb&&!TV&&accLista().length>0,ok:true};
 if(k==='agr')return {ver:true,ok:true,tu:!!S.cmb&&modo!=='local'&&AGLUZ};   // también tiene 🏃 Mostrar alcance
 if(k==='agd')return {ver:modo==='jug'&&!!S.deleg,ok:true};
 if(k==='tam')return {ver:modo!=='jug',ok:true};
 if(k==='luz')return {ver:modo!=='jug'||!!S.deleg||S.fichas.some(puedeLuz),ok:true};
 if(k==='inv')return {ver:IV_OK&&!TV&&IVL.length>0,ok:true,tu:IVL.some(i=>i.yo&&!i.ma)};
 if(k==='aur')return {ver:AB_OK&&!TV&&(modo==='dm'||AUB.length>0||S.fichas.some(abEdita)),ok:true};
 if(k==='fic')return {ver:modo==='jug'&&!!(window.MPJ&&MPJ.yo),ok:true};
 if(k==='dad')return {ver:modo!=='local'&&!!window.MPJ,ok:true};
 if(k==='vue'){const f=ficha(sel)||(S.yo?S.fichas.find(x=>x.tipo==='pj'&&x.jugador===S.yo):null);return {ver:modo!=='local'&&!!f&&vuePuede(f),ok:true}}
 if(k==='vid'||k==='est'||k==='vis')return {ver:modo==='dm',ok:true};
 if(k==='esc')return {ver:modo==='dm'&&!TV&&!!(window.TELON&&TELON.panel),ok:true};
 if(k==='bot')return {ver:modo==='dm'&&!TV&&!!window.BOTIN,ok:true};
 if(k==='pis')return {ver:modo==='dm'&&!TV,ok:true};
 if(k==='not')return {ver:modo!=='local'&&!TV&&!!window.NOTAS,ok:true};
 if(k==='pau')return {ver:modo==='dm'&&!TV&&FR_OK&&S.activo,ok:true,tu:!!S.pau};
 if(k==='tel')return {ver:modo==='dm'&&!TV&&!!window.TVR&&esFs()&&innerWidth>760,ok:true};   // con el menú a la vista está en la línea de arriba
 if(k==='fot')return {ver:false,ok:true};   // se abre desde el menú de la ficha
 if(k==='und')return {ver:undoOk(),ok:UNDO.length>0||VDT0>0};
 return {ver:true,ok:true}}
function sbPintar(){pintarMenu();mtPintar();apPintar();const b=$('sbBtns');if(!b)return;let luz=false;
 if(!b.children.length){let g='';b.innerHTML=SBI.map(([k,i,t,gr])=>(gr!==g?'<small class="sbg" data-g="'+(g=gr)+'">'+gr+'</small>':'')+'<button type="button" data-sb="'+k+'" title="'+esc(t)+'">'+i+'</button>').join('')}
 b.querySelectorAll('[data-sb]').forEach(x=>{const k=x.dataset.sb,p=sbPuede(k);if(p.ver&&p.tu)luz=true;x.style.display=p.ver?'':'none';x.disabled=!p.ok;
  const on=k==='reg'?REG_ON:k==='not'?!!window.NOTAS&&NOTAS.abierto():k==='esc'?!!(window.TELON&&TELON.panelAbierto&&TELON.panelAbierto()):(k==='dad'||k==='fic')?SBK===k||(SBK&&(SBK==='dad'||SBK==='fic')&&window.MPJ&&MPJ.tab()===(k==='dad'?'dados':'ficha')):SBK===k;
  x.classList.toggle('on',!!on);x.classList.toggle('tu',!!p.tu);
  if(k==='ins'){const t='✦'+(INSN>1?INSN:'');if(x.textContent!==t)x.textContent=t;x.classList.toggle('arm',INSN>0&&insArm('s'))}
  if(k==='und'){const t=undoTit();if(x.title!==t){x.title=t;x.setAttribute('aria-label',t)}}
  if(k==='her')x.classList.toggle('arm',!!INSH&&insArm('h'))});
 b.querySelectorAll('.sbg').forEach(x=>{x.style.display=SBI.some(y=>y[3]===x.dataset.g&&sbPuede(y[0]).ver)?'':'none'});
 const tg=$('sbTog'),pl=$('sbar').classList.contains('pleg');tg.textContent=pl?'❯':'❮';tg.classList.toggle('av',pl&&luz);
 // aviso dentro del cajón: lo que necesita una ficha elegida
 const no=$('sdrwNo');if(!no)return;let h='';
 if(SBK==='agd'&&!S.deleg){sbCerrar();return}
 if(SBK&&SBOX[SBK]&&!['reg','acc','agd','his','inv'].includes(SBK)&&!(SBK==='agr'&&!S.cmb)){const prin=$(SBOX[SBK][1]||SBOX[SBK][0]);if(!sbVisible(prin))h='<i>Tocá una ficha del mapa para elegirla.</i>'+(SBK==='vid'||SBK==='est'?' <small>(tiene que estar en el combate)</small>':'')}
 if(SBK==='vis'&&modo==='dm'){const L=typeof escondidas==='function'?escondidas():[];if(L.length)h+='<div class="trow"><button type="button" id="sbRevE">👁 Revelar escondidas del combate ('+L.length+')</button></div>'}
 if(no._h!==h){no._h=h;no.innerHTML=h}}
function sbTick(){if(TV||document.hidden)return;sbPintar();encMira();if(REG_ON)cjPintar();
 const m=$('msg'),t=m&&m.textContent||'';if(t!==SBMSG){SBMSG=t;if(t)sbAviso(t,m.className==='ok')}}
function fsCambio(){const fs=esFs();
 document.body.classList.toggle('fsx',vista.classList.contains('fsx'));
 if(fs){SBMSG=$('msg').textContent}
 else sbAviso('')
 if(window.TELON&&TELON.ubicar)TELON.ubicar();sbRecordar();sbPintar();pintarCmb();if(window.MPJ&&MPJ.abierto()&&!SBK)MPJ.refrescar()}
$('sbBtns').addEventListener('click',e=>{const b=e.target.closest('[data-sb]');if(!b||b.disabled)return;const k=b.dataset.sb;if(k==='tel'){TVR.panel();return}
 if(k==='ins'||k==='her'){insUsar(k==='ins'?'s':'h');return}
 if(k==='bot'){abrirBotin(false);return}
 if(k==='und'){deshacer();setTimeout(sbPintar,300);return}
 if(k==='reg'&&REG_ON&&SBK==='reg'){$('bReg').click();return}   // con su cuadro abierto, 📏 la apaga
 sbAbrir(k)});
$('sbTog').onclick=()=>sbVer($('sbar').classList.contains('pleg'));
// lo que antes iba debajo del mapa y hay que ver siempre: el cartel del turno, el renglón de ayuda y “sumar al combate”
if(!TV){turnoT.append($('iniTira'),$('cmbTurno'));vista.append(turnoT);
 const alto=()=>{vista.style.setProperty('--tt',(turnoT.offsetHeight?turnoT.offsetHeight+10:64)+'px');csBajo();
  if(Date.now()-TIRAT>700)encBarra('t',turnoT.offsetHeight)};   // apareció o se fue la tira y nadie había movido la vista: se reacomoda (si solo la desplegaron, no)
 if(window.ResizeObserver)new ResizeObserver(alto).observe(turnoT);   // el cajón, el Taller y los cartelitos arrancan debajo de la tira
 ['estado','sumBar'].forEach(id=>vista.appendChild($(id)))}
sbRecordar();SBTM=setInterval(sbTick,500);
$('sdrwX').onclick=sbCerrar;
$('sdrw').addEventListener('click',e=>{if(e.target&&e.target.id==='sbRevE')revelarEsc()});
// que tocar la barra o el cajón no mueva ni haga zoom en el mapa
['sbar','sdrw','sMsg','cmbTurno','iniTira','trpOv','sumBar'].forEach(id=>['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>$(id).addEventListener(ev,e=>e.stopPropagation(),{passive:true})));
/* ---------- 🛠 Taller (derecha, solo quien edita): las herramientas para ARMAR el mapa sin salir del tablero ----------
   Igual que la barra izquierda: los cuadros del panel de Ajustes se MUDAN al cajón mientras está abierto y vuelven al cerrarlo. */
const TLI=[['fic','🧍','Fichas',['gFichas']],['obj','🪨','Objetos, terreno y trampas',['agrDet']],['mur','🧱','Paredes y puertas',['gSom']],
 ['luz','💡','Luz y visión',['gLuz','gMem','gAlt','gFog','fogPrevR']],['map','🗺','Cuadrícula, tamaño y fondo',['gGrid']],
 ['bib','📚','Mapas guardados',['mapBox']],['enc','⚔','Combate y encuentros',['encDet']],['mes','📺','Mesa',['gMesa']]];
let TLK=null,TLPH=[],TLB={m:undefined,f:'',t:0},TLSUC=false,TLFT=0,TLNOM=false;
try{TLK=localStorage.getItem('valdoriaTlTab')||'fic'}catch(e){TLK='fic'}
const tlEdita=()=>(modo==='dm'||modo==='local')&&!TV;
const tlAbierto=()=>$('tdrw').classList.contains('ab');
const tlAngosto=()=>innerWidth<1000;   // el cajón y el Taller no entran juntos: abrir uno cierra el otro
function tlPuede(k){return k==='bib'||k==='enc'||k==='mes'?modo==='dm':true}
function tlDevolver(){TLPH.forEach(([ph,el,o])=>{if(ph.parentNode){ph.replaceWith(el);if(el.tagName==='DETAILS')el.open=o}});TLPH=[]}
function tlMudar(k){tlDevolver();const it=TLI.find(x=>x[0]===k);if(!it)return;const box=$('tlBox');
 it[3].forEach((id,i)=>{const el=$(id);if(!el)return;const ph=document.createComment('tl');const o=el.tagName==='DETAILS'?el.open:false;el.replaceWith(ph);box.appendChild(el);TLPH.push([ph,el,o]);
  if(el.tagName==='DETAILS'){if(it[3].length===1||i===0)el.open=true}else{const d=el.querySelector('details');if(d)d.open=true}});
 box.classList.toggle('uno',it[3].length===1)}
function tlAbrir(k){if(!tlEdita())return;k=k&&tlPuede(k)?k:(tlPuede(TLK)?TLK:'fic');
 if(tlAngosto()&&SBK)sbCerrar();
 TLK=k;try{localStorage.setItem('valdoriaTlTab',k)}catch(e){}
 tlMudar(k);$('tdrw').classList.add('ab');vista.classList.add('tlab');$('tdrwIn').scrollTop=0;if(window.TELON)TELON.porTaller(true);tlPintar(true)}
function tlCerrar(){tlDevolver();TLNOM=false;if($('tdrw'))$('tdrw').classList.remove('ab');vista.classList.remove('tlab');if(window.TELON)TELON.porTaller(false);tlPintar(true)}
// a qué pestaña lleva cada herramienta (para el ⚙ del cartel)
function tlTabDe(t){if(!t)return 'fic';if(t.indexOf('mu_')===0)return 'mur';if(t.indexOf('mem_')===0||t.indexOf('niebla')===0||t==='luz'||t==='oscuro')return 'luz';return 'obj'}
// firma de lo que se guarda con el mapa (para el punto "sin guardar")
function tlFirma(){const u=snapU();return u.f+u.a+u.m+u.n+JSON.stringify([S.forma,S.orient,S.size,S.ox,S.oy,S.ver,S.color,S.alpha,S.bg,S.bgc,S.cw,S.ch,S.ex,S.ey,S.fit,S.som,S.luz,S.vista,S.memf,S.mem,S.mg,S.vg])}
function tlGuardado(){TLB={m:MAPA,f:tlFirma(),t:0};TLSUC=false;tlPintar(true)}
function tlSucio(){if(modo!=='dm'||!MAPS_OK||MAPA==null)return false;const ah=Date.now();
 if(TLB.m!==MAPA){if(!TLB.t){TLB.t=ah;return false}if(ah-TLB.t<1500||pend||(typeof ocupado==='function'&&ocupado()))return false;TLB={m:MAPA,f:tlFirma(),t:0};TLSUC=false;return false}
 if(ah-TLFT>2000&&!pend&&!(typeof ocupado==='function'&&ocupado())){TLFT=ah;TLSUC=tlFirma()!==TLB.f}
 return TLSUC}
async function tlGuardar(nom){
 if(modo==='local'){avisoMapa('En modo local todo se guarda solo en este dispositivo.');return}
 if(!MAPS_OK){aviso('Para usar mapas corré setup_tablero7.sql en Supabase.');return}
 if(MAPA==null&&!nom){TLNOM=true;tlPintar(true);setTimeout(()=>{const i=$('tlNom');if(i)i.focus()},50);return}
 const b=$('tlSave');if(b)b.disabled=true;
 const r=await mres(sb.rpc('tablero_mapa_guardar',{p_nombre:nom||null,p_nuevo:false}));
 if(b)b.disabled=false;if(!r)return;
 const donde=nom?await aCarpeta(r.data):'';TLNOM=false;await cargarMapas();tlGuardado();miniSubir();const t='💾 Mapa guardado'+donde+'.';estado(t);sbAviso(t,true)}
// cartel de la herramienta que está prendida (arriba del mapa): para saber qué toca el dedo y soltarla sin abrir nada
function tlChip(){const c=$('tlChip');if(!c)return;let h='';
 if(!TV&&TLMOV&&tlEdita())h='<span class="tcn" style="border-left:6px solid #1e66c8">✋ '+esc('Moviendo '+tlNomAg(TLMOV.it)+': tocá dónde va')+'</span><button type="button" data-tc="x" title="Cancelar">✖</button>';
 else if(!TV&&AG_TOOL){const T=ALLT.find(x=>x[0]===AG_TOOL);if(T){let n=(AICO[AG_TOOL]?AICO[AG_TOOL]+' ':'')+T[1];
  if(AG_TOOL==='objeto'&&typeof OBJ_I==='number'&&OBJS[OBJ_I])n=OBJS[OBJ_I][0]+' '+OBJS[OBJ_I][1];
  if(AG_TOOL==='trampa'&&$('trapNom').value)n+=': '+$('trapNom').value;
  const eg=TLGOMAS.includes(AG_TOOL),gp=eg&&TLGP&&TLGP!==AG_TOOL&&ALLT.find(x=>x[0]===TLGP);
  h='<span class="tcn" style="border-left:6px solid '+T[2]+'">'+esc(n)+'</span>'+tlFormaBtns()+(tlEdita()?(gp?'<button type="button" data-tc="g" title="Volver a '+esc(gp[1])+'">↩ '+esc((AICO[TLGP]||'')+' '+gp[1]).trim()+'</button>':eg?'':'<button type="button" data-tc="g" title="Goma de lo mismo (tecla G)">🧽</button>')+'<button type="button" data-tc="cfg" title="Ver sus opciones en el Taller">⚙</button>':'')+'<button type="button" data-tc="x" title="Soltar la herramienta">✖</button>'}}
 else if(!TV&&CRSM&&tlEdita()){const c0=CRSELLO&&crDe(CRSELLO);h='<span class="tcn" style="border-left:6px solid #b71c1c">📌 '+esc(c0?'Poner: '+c0.nombre:'Elegí una criatura ⭐')+'</span><button type="button" data-tc="cfg" title="Ver las criaturas">⚙</button><button type="button" data-tc="x" title="Dejar de poner criaturas">✖</button>'}
 else if(!TV&&MOS&&tlEdita()){const c0=mosSel();h='<span class="tcn" style="border-left:6px solid #00acc1">📐 '+esc('Acomodando: '+((c0&&c0.n)||'foto'))+'</span><button type="button" data-tc="cfg" title="Ver sus opciones en el Taller">⚙</button><button type="button" data-tc="x" title="Terminar de acomodar">✖</button>'}
 else if(!TV&&REG_ON&&SBK!=='reg'&&MTK!=='mag')h='<span class="tcn" style="border-left:6px solid #c9a227">📏 Regla</span><button type="button" data-tc="reg" title="Áreas y conjuros">⚙</button><button type="button" data-tc="regx" title="Apagar la regla">✖</button>';
 if(c._h!==h){c._h=h;c.innerHTML=h;c.hidden=!h}}
function tlPintar(forzar){const bt=$('bTal');if(!bt)return;const ed=tlEdita();
 bt.style.display=ed?'':'none';if(!ed){if(tlAbierto())tlCerrar();tlChip();return}
 const ab=tlAbierto(),su=tlSucio();bt.classList.toggle('on',ab);bt.classList.toggle('sucio',su);
 bt.title=su?'Taller: armar el mapa (● hay cambios sin guardar)':'Taller: armar el mapa';
 tlChip();if(!ab&&!forzar)return;
 const tb=$('tlTabs');if(!tb.children.length)tb.innerHTML=TLI.map(([k,i,t])=>'<button type="button" data-tl="'+k+'" title="'+esc(t)+' (tecla '+(Object.keys(TLKEY).find(x=>TLKEY[x]===k)||'').toUpperCase()+')">'+i+'</button>').join('');
 tb.querySelectorAll('[data-tl]').forEach(x=>{x.style.display=tlPuede(x.dataset.tl)?'':'none';x.classList.toggle('on',x.dataset.tl===TLK)});
 const it=TLI.find(x=>x[0]===TLK)||TLI[0];$('tdrwT').textContent=it[1]+' '+it[2];
 const sv=$('tlSave'),dt=$('tlDot'),loc=modo==='local';sv.style.display=$('tlVer').style.display=loc?'none':'';

 dt.textContent=loc?'💾 se guarda solo':(MAPS_OK&&MAPA!=null?(su?'● sin guardar':'✔ guardado'):(MAPS_OK?'● sin nombre':''));
 dt.className=su||(MAPS_OK&&MAPA==null&&!loc)?'sucio':'';
 const nr=$('tlNomR');if(nr)nr.hidden=!TLNOM;$('tlGoma').classList.toggle('on',AG_TOOL==='todo_x')}
$('bTal').onclick=()=>{if(tlAbierto())tlCerrar();else tlAbrir(TLK)};
$('tdrwX').onclick=tlCerrar;
$('tlTabs').addEventListener('click',e=>{const b=e.target.closest('[data-tl]');if(!b)return;if(b.dataset.tl===TLK&&tlAbierto()){tlCerrar();return}tlAbrir(b.dataset.tl)});
$('tlSave').onclick=()=>tlGuardar();
$('tlGoma').onclick=()=>{if(AG_TOOL==='todo_x'){AG_TOOL=null;TLGP=null;pintarAgr();estado(ayuda())}else{TLGP=null;if(TLMOV)TLMOV=null;if(CRSM)$('crSello').click();elegirAg('todo_x')}tlChip()};
$('tlNomOk').onclick=()=>{const n=($('tlNom').value||'').trim().slice(0,40);if(!n){$('tlNom').focus();return}tlGuardar(n)};
$('tlNom').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('tlNomOk').click()}else if(e.key==='Escape'){TLNOM=false;tlPintar(true)}});
$('tlNomNo').onclick=()=>{TLNOM=false;tlPintar(true)};
$('tlChip').addEventListener('click',e=>{const bf=e.target.closest('[data-tf]');if(bf){tlFormaPoner(bf.dataset.tf);return}const b=e.target.closest('[data-tc]');if(!b)return;if(b.dataset.tc==='reg'){menuCajon('reg');tlChip();return}if(b.dataset.tc==='regx'){$('bReg').click();return}
 
 if(b.dataset.tc==='x'){if(TLMOV){TLMOV=null;estado(ayuda())}else if(AG_TOOL){AG_TOOL=null;TLGP=null;pintarAgr();estado(ayuda())}else if(CRSM)$('crSello').click();else if(MOS)mosElegir(null);tlChip();return}
 if(b.dataset.tc==='g'){tlGomaCtx();return}
 if(b.dataset.tc==='cfg'){if(!AG_TOOL&&!CRSM&&MOS){tlAbrir('map');const d=$('gMos');if(d)d.open=true;return}tlAbrir(AG_TOOL?tlTabDe(AG_TOOL):'fic')}});
['tdrw','tlChip'].forEach(id=>['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>$(id).addEventListener(ev,e=>e.stopPropagation(),{passive:true})));
// Ctrl+S = 💾 guardar el mapa (en la compu)
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&(e.key==='s'||e.key==='S')&&modo==='dm'&&!TV){e.preventDefault();tlGuardar()}});
setInterval(()=>{if(!document.hidden&&!TV)tlPintar()},500);
/* ---------- 🛠 Taller, tanda 2: recientes, 📍 "Poner acá" (mantener apretado o clic derecho) y atajos de teclado ---------- */
// recientes de todo junto (criaturas, NPC, objetos, luces): localStorage valdoriaTlRec1, los 10 últimos
let TLREC=[],TLM=null,TLMT=0,TLLP=null;
try{TLREC=JSON.parse(localStorage.getItem('valdoriaTlRec1')||'[]');if(!Array.isArray(TLREC))TLREC=[]}catch(e){TLREC=[]}
const tlRecK=x=>x.k+':'+(x.k==='cr'?x.id:x.k==='luz'?x.i:x.e+x.n);
function tlRecSumar(x){const k=tlRecK(x);TLREC=[x].concat(TLREC.filter(y=>tlRecK(y)!==k)).slice(0,10);try{localStorage.setItem('valdoriaTlRec1',JSON.stringify(TLREC))}catch(e){}tlRecPintar()}
// lo que se puede usar de un reciente (o null si ya no existe)
function tlRecDe(x){if(!x)return null;
 if(x.k==='cr'){const c=crDe(x.id);return c?{ic:c.imagen?'<img src="'+esc(c.imagen)+'" alt="">':'👹',n:c.nombre,c}:null}
 if(x.k==='npc'){const i=NPCS.findIndex(o=>o[0]===x.e&&o[1]===x.n);return i>=0?{ic:x.e,n:x.n,i}:null}
 if(x.k==='obj'){const i=OBJS.findIndex(o=>o[0]===x.e&&o[1]===x.n);return i>=0?{ic:x.e,n:x.n,i}:null}
 if(x.k==='luz'){const p=LUZPRE[x.i];return p?{ic:p[0],n:p[1],i:x.i}:null}
 return null}
const tlRecBtn=(x,j,a)=>{const d=tlRecDe(x);return d?'<button type="button" class="tlrb" data-'+a+'="'+j+'" title="'+esc(d.n)+'"><span>'+d.ic+'</span><small>'+esc(d.n)+'</small></button>':''};
function tlRecPintar(){const el=$('tlRec');if(!el)return;const h=TLREC.map((x,j)=>tlRecBtn(x,j,'tr')).join('');el.innerHTML=h?'<small>🕘</small>'+h:'';el.hidden=!h}
function tlAgOk(t){if(modo==='local')return true;
 if(t==='objeto'&&!OBJ_OK){aviso('Para objetos corré setup_tablero12.sql en Supabase.');return false}
 if(t==='luz'&&!LUZ_OK){aviso('Para luces corré setup_tablero17.sql en Supabase.');return false}
 if(!AG_OK){aviso('Para usar Agregados corré setup_tablero4.sql en Supabase.');return false}return true}
// poner un agregado (objeto o luz) en un punto del mundo, como si se tocara con su herramienta
function tlPonerAg(t,w){if(!tlAgOk(t))return;const r=rect(),cx=w.x*V.k+V.x+r.left,cy=w.y*V.k+V.y+r.top,prev=AG_TOOL;
 AG_TOOL=t;const g={mode:t,cells:new Map(),ult:''};try{pintarEn(cx,cy,g)}finally{AG_TOOL=prev}flushAg(g)}
// usar un reciente: con w lo pone ahí; sin w, lo de siempre (criatura y NPC al centro de la vista; objeto y luz prenden su herramienta)
function tlRecUsar(x,w){const d=tlRecDe(x);if(!d){avisoMapa('Ese reciente ya no existe.');return}
 if(x.k==='cr'){if(w)ponerCr(d.c,anclaDeCentro(w.x,w.y,{talla:tallaDe(d.c.tam),rot:0}),1);else crUsar(d.c);return}
 if(x.k==='npc'){const o=NPCS[d.i];agregarNPC(o[0],o[1],true,o[3],1,w?anclaDeCentro(w.x,w.y,{talla:o[3],rot:0}):null);npcReciente(d.i);return}
 if(x.k==='obj'){elegirObj(d.i);if(w)tlPonerAg('objeto',w);else if(AG_TOOL!=='objeto'&&tlAgOk('objeto'))elegirAg('objeto');return}
 if(x.k==='luz'){const p=LUZPRE[d.i];LUZ_I=d.i;LUZ_B=p[2];LUZ_T=p[3];$('luzNom').value='';
  if(w)tlPonerAg('luz',w);else if(AG_TOOL!=='luz'&&tlAgOk('luz'))elegirAg('luz');pintarSom()}}
$('tlRec').addEventListener('click',e=>{const b=e.target.closest('[data-tr]');if(b)tlRecUsar(TLREC[+b.dataset.tr])});
// 📍 menú "Poner acá"
function tlMenuCerrar(){TLM=null;const m=$('tlMenu');if(m){m.hidden=true;m.innerHTML=''}}
function tlMenuAbrir(cx,cy,soloEd){if(!tlEdita()||Date.now()-TLMT<700)return false;const w=aMundo(cx,cy);
 if(w.x<0||w.y<0||w.x>S.W||w.y>S.H)return false;const c=celdaEn(w.x,w.y),its=tlAqui(c);if(soloEd&&!its.length)return false;
 TLMT=Date.now();TLM={w,c,its};if(TLMOV){TLMOV=null;tlChip()}
 const m=$('tlMenu'),r=rect(),R=TLREC.map((x,j)=>tlRecBtn(x,j,'mr')).join(''),dm=modo==='dm';
 m.innerHTML='<div class="tlmh"><b>'+(its.length?'🛠 Esta casilla':'📍 Poner acá')+'</b><button type="button" data-mx="1" title="Cerrar">✖</button></div>'+tlEdHtml(its)+(its.length?'<small><b>📍 Poner acá:</b></small>':'')+
  (R?'<div class="tlmr">'+R+'</div>':'<small>Lo que pongas va quedando acá para repetirlo con un toque.</small>')+
  '<div class="tlmb">'+(dm?'<button type="button" data-mo="cr">👹 Criatura…</button>':'')+'<button type="button" data-mo="npc">🧑 NPC…</button><button type="button" data-mo="obj">🏛 Objeto…</button><button type="button" data-mo="luz">💡 '+esc((LUZPRE[LUZ_I]||LUZPRE[0])[1])+'</button><button type="button" data-mo="tr">🪤 Trampa…</button><button type="button" data-mo="mu">🧱 Paredes…</button></div>';
 m.hidden=false;const mw=m.offsetWidth,mh=m.offsetHeight;
 m.style.left=clamp(cx-r.left+8,4,Math.max(4,r.width-mw-4))+'px';m.style.top=clamp(cy-r.top+8,4,Math.max(4,r.height-mh-4))+'px';
 try{navigator.vibrate&&navigator.vibrate(30)}catch(e){}return true}
$('tlMenu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!TLM)return;const w=TLM.w;
 if(b.dataset.mx){tlMenuCerrar();return}
 if(b.dataset.ea){const M=TLM;tlMenuCerrar();tlEdAccion(b.dataset.ea,M.its[+b.dataset.ej],M.c);return}
 if(b.dataset.mr!=null){tlMenuCerrar();tlRecUsar(TLREC[+b.dataset.mr],w);return}
 const o=b.dataset.mo;tlMenuCerrar();
 if(o==='luz'){tlPonerAg('luz',w);return}
 if(o==='cr'){tlAbrir('fic');if(!CRSM)$('crSello').click();avisoMapa('📌 Elegí una criatura ⭐ y tocá el mapa donde va.');return}
 if(o==='npc'){tlAbrir('fic');$('npcDet').open=true;setTimeout(()=>{try{$('npcDet').scrollIntoView({block:'nearest'})}catch(x){}},60);return}
 if(o==='obj'){tlAbrir('obj');if(AG_TOOL!=='objeto'&&tlAgOk('objeto'))elegirAg('objeto');return}
 if(o==='tr'){tlAbrir('obj');if(AG_TOOL!=='trampa'&&tlAgOk('trampa'))elegirAg('trampa');return}
 if(o==='mu')tlAbrir('mur')});
['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick','contextmenu'].forEach(ev=>$('tlMenu').addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
// tocar el mapa con el menú abierto solo lo cierra; mantener apretado medio segundo en un lugar vacío lo abre
vista.addEventListener('pointerdown',e=>{
 if(TLM&&!e.target.closest('#tlMenu')){tlMenuCerrar();e.stopPropagation();return}
 clearTimeout(TLLP&&TLLP.t);TLLP=null;
 if(!tlEdita()||AG_TOOL||REG_ON||CRSM||(e.pointerType==='mouse')||P.size>0||e.target.closest('.ficha,#zctl,#mini,#sbar,#sdrw,#tdrw,#tlChip,#cmbTurno,#iniTira,#ficMenu'))return;
 const x=e.clientX,y=e.clientY,id=e.pointerId;
 TLLP={id,x,y,t:setTimeout(()=>{TLLP=null;if(P.size!==1||!G||G.t!=='pan'||G.moved)return;G=null;tlMenuAbrir(x,y)},550)}},true);
vista.addEventListener('pointermove',e=>{if(TLLP&&e.pointerId===TLLP.id&&Math.hypot(e.clientX-TLLP.x,e.clientY-TLLP.y)>8){clearTimeout(TLLP.t);TLLP=null}},true);
['pointerup','pointercancel'].forEach(ev=>vista.addEventListener(ev,()=>{if(TLLP){clearTimeout(TLLP.t);TLLP=null}},true));
vista.addEventListener('contextmenu',e=>{if(!tlEdita()||e.target.closest('#tdrw,#sdrw,#tlMenu,#ficMenu'))return;e.preventDefault();
 if(TLLP){clearTimeout(TLLP.t);TLLP=null}if(e.target.closest('.ficha'))return;if(G&&G.t==='pan')G=null;tlMenuAbrir(e.clientX,e.clientY)});
/* ---------- 🛠 Taller, mejoras: 🧽 goma a mano y ✋ tocar lo puesto para editarlo ---------- */
// 🧽 la goma de lo mismo que se está usando (paredes → borrar paredes, niebla → quitar niebla, agregados → goma); "todo_x" borra todo lo de la casilla
ALLT.push(['todo_x','🧽 Borrar todo','#444','borra lo que haya en la casilla: objetos, terreno, luces, trampas, niebla y las paredes de sus bordes']);
const TLGOMAS=['goma','mu_x','niebla_x','mem_x','todo_x'];
let TLGP=null,TLMOV=null;
function tlGomaDe(t){if(!t)return 'todo_x';if(t.indexOf('mu_')===0)return 'mu_x';if(t==='niebla')return 'niebla_x';if(t==='mem_rev')return 'mem_x';return 'goma'}
function tlGomaCtx(){if(TLMOV){TLMOV=null;tlChip()}
 if(AG_TOOL&&TLGOMAS.includes(AG_TOOL)){if(TLGP&&TLGP!==AG_TOOL){const p=TLGP;TLGP=null;elegirAg(p)}else{AG_TOOL=null;TLGP=null;pintarAgr();estado(ayuda())}return}
 const g=tlGomaDe(AG_TOOL);TLGP=AG_TOOL;if(CRSM)$('crSello').click();elegirAg(g)}
const tlCubre=(x,c)=>esObj(x)?huellaObj(x).some(h=>h.a===c.a&&h.b===c.b):(x.a===c.a&&x.b===c.b);
// borrar todo en una celda (lo llama pintarEn con la herramienta todo_x); g.cells = agregados, g.nb = niebla, g.mu = bordes
function tlBorrarCelda(c,g){const k=c.a+','+c.b;g.nb=g.nb||new Map();g.mu=g.mu||new Map();let n=0;
 if(S.agr.some(x=>tlCubre(x,c))){S.agr=S.agr.filter(x=>!tlCubre(x,c));g.cells.set(k,{a:c.a,b:c.b});n++}
 if(NBM.has(k)){S.nb=S.nb.filter(x=>!(x.a===c.a&&x.b===c.b));NBM.delete(k);g.nb.set(k,{a:c.a,b:c.b});n++}
 for(let l=0;l<nLados();l++){const q=ladoCanon(c.a,c.b,l),mk=q.a+','+q.b+','+q.l;if(!MUM.has(mk))continue;
  MUM.delete(mk);S.mu=S.mu.filter(z=>!(z.a===q.a&&z.b===q.b&&z.l===q.l));MUV++;g.mu.set(mk,q);n++}
 if(!n)return;VISC.k=null;redib('ag','al','mu','n','f');
 const t=g.cells.size+g.nb.size+g.mu.size;estado('🧽 '+t+' cosa'+(t==1?'':'s')+' borrada'+(t==1?'':'s')+'.')}
function tlBorrarFlush(g){const A=[...g.cells.values()],N=[...(g.nb||new Map()).values()],M=[...(g.mu||new Map()).values()];g.cells=new Map();g.nb=new Map();g.mu=new Map();
 if(!A.length&&!N.length&&!M.length)return;pintarSom();if(modo==='dm')pintarTrLst();
 if(modo==='local'){guardarLocal();return}if(modo!=='dm')return;
 for(let i=0;i<A.length;i+=200)op(sb.rpc('tablero_agr_borrar',{p_cells:A.slice(i,i+200)}));
 if(N.length&&NB_OK)for(let i=0;i<N.length;i+=500)op(sb.rpc('tablero_niebla_borrar',{p_cells:N.slice(i,i+500)}));
 if(M.length&&MU_OK)for(let i=0;i<M.length;i+=500)op(sb.rpc('tablero_muros_borrar',{p_items:M.slice(i,i+500).map(x=>({a:x.a,b:x.b,l:x.l}))}))}
// ✋ lo que hay en una casilla y cómo cambiarlo
function tlAqui(c){return S.agr.filter(x=>tlCubre(x,c)&&(modo!=='jug'||x.vis!==false))}
function tlNomAg(x){if(esObj(x))return x.i+' '+nomObj(x);if(x.t==='trampa')return (x.i||'🪤')+' '+(x.n||'Trampa');if(x.t==='luz')return (x.i||'💡')+' '+(x.n||'Luz');
 const T=ALLT.find(y=>y[0]===x.t);return (AICO[x.t]?AICO[x.t]+' ':'')+(T?T[1]:x.t)+((x.t==='altura'||x.t==='profundidad')&&x.v?' '+x.v+' pies':'')}
// cambia agregados: saca "quitar", agrega "poner". En la base: borra las celdas de lo que se saca y vuelve a poner lo que quedaba ahí (el borrado de la base es por celda)
async function tlAgCambiar(quitar,poner){
 const mismo=(x,p)=>!esObj(p)&&!esObj(x)&&x.a===p.a&&x.b===p.b&&x.t===p.t;
 S.agr=S.agr.filter(x=>!quitar.includes(x)&&!poner.some(p=>mismo(x,p)));S.agr.push(...poner);
 dibujarAgr();dibujarAlcance();VISC.k=null;dibujarNiebla();pintarFichas();if(modo==='dm')pintarTrLst();
 if(modo==='local'){guardarLocal();return}if(modo!=='dm')return;
 const cs=[];quitar.forEach(x=>{if(!cs.some(c=>c.a===x.a&&c.b===x.b))cs.push({a:x.a,b:x.b})});
 const vuelven=S.agr.filter(x=>!poner.includes(x)&&cs.some(c=>tlCubre(x,c)));
 if(cs.length)await op(sb.rpc('tablero_agr_borrar',{p_cells:cs}));
 const L=vuelven.concat(poner);if(L.length)await op(sb.rpc('tablero_agr_poner',{p_items:L.map(agFila)}))}
function tlObjChoca(n,yo){const m=mapaObj(false);return huellaObj(n).some(h=>{const o=m.get(h.a+','+h.b);return o&&o!==yo})}
// tocar un lugar con ✋ "Mover" activo: lo lleva ahí
function tlMovTap(w){if(!TLMOV)return false;const it=TLMOV.it;
 if(!S.agr.includes(it)){TLMOV=null;tlChip();return true}
 if(w.x<0||w.y<0||w.x>S.W||w.y>S.H)return true;
 const c=esObj(it)?anclaDeCentro(w.x,w.y,{talla:it.z||3,rot:it.r|0}):celdaEn(w.x,w.y),n={...it,a:clamp(c.a,-500,500),b:clamp(c.b,-500,500)};
 if(n.a===it.a&&n.b===it.b){TLMOV=null;tlChip();return true}
 if(esObj(n)&&tlObjChoca(n,it)){avisoMapa('Ahí ya hay otro objeto: elegí otro lugar.');return true}
 const ko=it.a+','+it.b,tr=it.t==='trampa'?TRC.get(ko):null;
 TLMOV=null;tlChip();tlAgCambiar([it],[n]).then(()=>{if(tr){trCfgMandar([{a:it.a,b:it.b}],null);trCfgMandar([n],tr)}});
 estado('✋ '+tlNomAg(n)+' movido.');return true}
function tlEdHtml(its){if(!its.length)return '';const dm=modo==='dm',hex=S.forma==='hex';
 return '<div class="tlme"><small>En esta casilla:</small>'+its.map((x,j)=>'<div class="tlmi"><span>'+(x.vis===false?'🙈 ':'')+esc(tlNomAg(x))+'</span>'+
  '<button type="button" data-ea="mov" data-ej="'+j+'" title="Mover: después tocá dónde va">✋</button>'+
  (esObj(x)?'<button type="button" data-ea="tam" data-ej="'+j+'" title="Cambiar el tamaño ('+tamObjTxt(x.z||3)+')">📐</button>'+(hex&&(x.z||3)===4?'<button type="button" data-ea="rot" data-ej="'+j+'" title="Girar">↻</button>':''):'')+
  (esObj(x)&&pasOn()?'<button type="button" data-ea="pas" data-ej="'+j+'" title="Al caminar: '+PASN[pasDe(x)]+'. Tocá para cambiarlo">'+PASN[pasDe(x)].split(' ')[0]+'</button>':'')+
  (dm||modo==='local'?'<button type="button" data-ea="vis" data-ej="'+j+'" title="'+(x.vis===false?'Mostrar a los jugadores':'Ocultar a los jugadores')+'">'+(x.vis===false?'👁':'🙈')+'</button>':'')+
  (x.t==='trampa'&&dm?'<button type="button" data-ea="trp" data-ej="'+j+'" title="Qué hace la trampa">⚙</button>':'')+
  '<button type="button" data-ea="del" data-ej="'+j+'" title="Borrar">🗑</button></div>').join('')+
  '<button type="button" data-ea="todo" class="tlmt">🧽 Borrar todo lo de acá (también paredes y niebla)</button></div>'}
async function tlEdAccion(a,x,c){
 if(a==='todo'){const g={mode:'todo_x',cells:new Map()};tlBorrarCelda(c,g);tlBorrarFlush(g);return}
 if(!x||!S.agr.includes(x))return;
 if(a==='del'){await tlAgCambiar([x],[]);estado('🗑 '+tlNomAg(x)+' borrado.');return}
 if(a==='mov'){TLMOV={it:x};tlChip();estado('✋ Tocá el mapa donde va '+tlNomAg(x)+'.');return}
 if(a==='vis'){const n={...x,vis:x.vis===false};await tlAgCambiar([x],[n]);estado(tlNomAg(n)+(n.vis?': ahora la ven los jugadores.':': quedó oculto.'));return}
 if(a==='pas'){const p=[2,0,1][pasDe(x)],n={...x,k:p===1,d:p===2};await tlAgCambiar([x],[n]);pasPinta();estado(tlNomAg(n)+': '+PASN[p]+'.');return}
 if(a==='tam'||a==='rot'){const n={...x};if(a==='tam'){n.z=(x.z||3)>=5?3:(x.z||3)+1;n.r=0}else n.r=((x.r|0)+1)%6;
  if(tlObjChoca(n,x)){avisoMapa('No entra: se encimaría con otro objeto.');return}
  await tlAgCambiar([x],[n]);estado(tlNomAg(n)+': '+(a==='tam'?tamObjTxt(n.z):'girado')+'.');return}
 if(a==='trp'){tlAbrir('obj');if(AG_TOOL!=='trampa')elegirAg('trampa');const k=x.a+','+x.b;setTimeout(()=>trLstClick({target:{closest:()=>({dataset:{tre:k}})}}),80)}}
/* ---------- 🛠 Taller: ▭ rectángulo y 🪣 rellenar (para pintar de a bloques) ---------- */
// TLFORMA: 'l' libre (como siempre) · 'r' rectángulo · 'f' rellenar hasta las paredes. Se elige en el cartel de la herramienta.
const TLRECT=['cob_media','cob_34','cob_total','dificil','altura','profundidad','oscuro','goma','todo_x','niebla','niebla_x','mem_rev','mem_x','mu_muro','mu_ventana','mu_x'];
const TLFILL=['cob_media','cob_34','cob_total','dificil','altura','profundidad','oscuro','goma','todo_x','niebla','niebla_x','mem_rev','mem_x'];
let TLFORMA='l';try{TLFORMA=localStorage.getItem('valdoriaTlForma')||'l'}catch(e){}
const tlFormaDe=t=>TLFORMA==='r'&&TLRECT.includes(t)?'r':TLFORMA==='f'&&TLFILL.includes(t)?'f':'l';
function tlFormaPoner(f){TLFORMA=f;try{localStorage.setItem('valdoriaTlForma',f)}catch(e){}tlChip();
 estado(f==='r'?'▭ Arrastrá de una esquina a la otra.':f==='f'?'🪣 Tocá adentro de una habitación: se pinta hasta las paredes.':'✏ Tocá o arrastrá sobre las celdas.')}
function tlFormaBtns(){const t=AG_TOOL;if(!TLRECT.includes(t))return '';const f=tlFormaDe(t),b=(k,i,tt)=>'<button type="button" data-tf="'+k+'" class="'+(f===k?'on':'')+'" title="'+tt+'">'+i+'</button>';
 return '<span class="tlfm">'+b('l','✏','A mano')+b('r','▭',t.indexOf('mu_')===0&&t!=='mu_x'?'Rectángulo: una habitación entera':'Rectángulo')+(TLFILL.includes(t)?b('f','🪣','Rellenar hasta las paredes'):'')+'</span>'}
// celdas con el centro dentro del rectángulo entre dos puntos del mundo (máx. 5000)
function tlCeldasRect(p,q){const x0=Math.max(0,Math.min(p.x,q.x)),x1=Math.min(S.W,Math.max(p.x,q.x)),y0=Math.max(0,Math.min(p.y,q.y)),y1=Math.min(S.H,Math.max(p.y,q.y));
 const K=[celdaEn(x0,y0),celdaEn(x1,y0),celdaEn(x0,y1),celdaEn(x1,y1)],A=K.map(c=>c.a),B=K.map(c=>c.b),out=[];
 for(let a=Math.min(...A)-2;a<=Math.max(...A)+2;a++)for(let b=Math.min(...B)-2;b<=Math.max(...B)+2;b++){const c=centroCelda(a,b);
  if(c.x>=x0-.5&&c.x<=x1+.5&&c.y>=y0-.5&&c.y<=y1+.5){out.push({a,b});if(out.length>5000)return out}}
 if(!out.length){const c=celdaEn(p.x,p.y);out.push({a:c.a,b:c.b})}return out}
// vecina de una celda por su lado l, y si ese borde tiene pared, puerta o ventana
function tlVecina(c,l){const q=ladoCanon(c.a,c.b,l),o=otraCelda(q);return{c:(q.a===c.a&&q.b===c.b)?o:{a:q.a,b:q.b},k:q.a+','+q.b+','+q.l,q}}
// 🪣 todas las celdas alcanzables desde c sin cruzar paredes, puertas ni ventanas, dentro del mapa
function tlRelleno(c){const vis=new Set([c.a+','+c.b]),out=[c],q=[c],n=nLados();
 while(q.length){const x=q.shift();for(let l=0;l<n;l++){const v=tlVecina(x,l),k=v.c.a+','+v.c.b;if(vis.has(k)||MUM.has(v.k))continue;
  const p=centroCelda(v.c.a,v.c.b);if(p.x<0||p.y<0||p.x>S.W||p.y>S.H)continue;vis.add(k);out.push(v.c);q.push(v.c);if(out.length>5000)return null}}
 return out}
function tlFormaCeldas(g){if(g.f==='f'){const c=celdaEn(g.w1.x,g.w1.y);return tlRelleno({a:c.a,b:c.b})}return tlCeldasRect(g.w0,g.w1)}
function tlFormaDib(g){if(g.f==='f')return;const cs=tlCeldasRect(g.w0,g.w1);setHl('hh',cs.length<=5000?cs:null);
 const n=cs.length;estado('▭ '+n+' celda'+(n==1?'':'s')+(g.mode.indexOf('mu_')===0&&g.mode!=='mu_x'?' (se cierran sus bordes con '+(g.mode==='mu_muro'?'paredes':'ventanas')+')':''))}
function tlFormaLimpiar(){setHl('hh',null)}
function tlFormaFin(g,cancel){tlFormaLimpiar();if(cancel)return;
 const cs=tlFormaCeldas(g);
 if(!cs){avisoMapa('🪣 No hay paredes que cierren esa zona (más de 5000 casillas): cerrala primero o usá ▭.');return}
 if(cs.length>5000){avisoMapa('▭ Es demasiado grande (más de 5000 casillas).');return}
 const m=g.mode;
 if(m.indexOf('mu_')===0){const h={mode:m,cells:new Map()},set=new Set(cs.map(c=>c.a+','+c.b)),n=nLados();
  cs.forEach(c=>{for(let l=0;l<n;l++){const v=tlVecina(c,l);
   if(m==='mu_x'){if(MUM.has(v.k)){MUM.delete(v.k);S.mu=S.mu.filter(z=>!(z.a===v.q.a&&z.b===v.q.b&&z.l===v.q.l));MUV++;h.cells.set(v.k,{a:v.q.a,b:v.q.b,l:v.q.l})}}
   else if(!set.has(v.c.a+','+v.c.b))muPoner(v.q,m==='mu_muro'?'muro':'ventana',h)}});
  dibujarMuros();estado(h.cells.size?(m==='mu_x'?'🧽 '+h.cells.size+' bordes borrados.':'▭ '+h.cells.size+' × '+(m==='mu_muro'?'🧱 pared':'🪟 ventana')+'.'):'No había nada para cambiar.');muFin(h);return}
 const r=rect(),h={mode:m,cells:new Map(),ult:''};
 cs.forEach(c=>{const p=centroCelda(c.a,c.b);h.ult='';pintarEn(p.x*V.k+V.x+r.left,p.y*V.k+V.y+r.top,h)});
 flushAg(h);if(g.f==='f')estado('🪣 '+cs.length+' celda'+(cs.length==1?'':'s')+' rellenada'+(cs.length==1?'':'s')+'.')}
// ⌨ atajos (compu): letra = pestaña del Taller, R regla, G goma, Esc suelta/cierra
const TLKEY={f:'fic',o:'obj',p:'mur',l:'luz',c:'map',m:'bib',e:'enc',t:'mes'};
document.addEventListener('keydown',e=>{if(!tlEdita()||e.ctrlKey||e.metaKey||e.altKey)return;const tg=e.target&&e.target.tagName;
 if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT'||(e.target&&e.target.isContentEditable))return;
 try{if(FIV)return}catch(x){}
 if(document.querySelector('#finOv:not([hidden]),#cmbOv:not([hidden])'))return;
 if(e.key==='Escape'){
  if(TLM){tlMenuCerrar();e.stopPropagation();e.preventDefault();return}
  if(TLMOV){TLMOV=null;tlChip();e.stopPropagation();e.preventDefault();return}
  if(AG_TOOL){AG_TOOL=null;TLGP=null;pintarAgr();estado(ayuda());e.stopPropagation();e.preventDefault();return}
  if(CRSM){$('crSello').click();e.stopPropagation();e.preventDefault();return}
  if(MOS){mosElegir(null);e.stopPropagation();e.preventDefault();return}
  if(tlAbierto()){tlCerrar();e.stopPropagation();e.preventDefault()}return}
 const k=(e.key||'').toLowerCase();
 if(TLKEY[k]){if(!tlPuede(TLKEY[k]))return;e.preventDefault();if(tlAbierto()&&TLK===TLKEY[k])tlCerrar();else tlAbrir(TLKEY[k]);return}
 if(k==='r'){e.preventDefault();$('bReg').click();return}
 if(k==='g'){e.preventDefault();tlGomaCtx()}},true);
$('tlKeys').hidden=!window.matchMedia('(hover:hover) and (pointer:fine)').matches;
tlRecPintar();
// pantalla completa: la de verdad si el navegador la tiene; si no (iPhone), la "simulada"
$('bFs').style.display='';
$('bFs').onclick=()=>{
 if(vista.classList.contains('fsx')){vista.classList.remove('fsx');fsCambio();setTimeout(reencuadrar,60);return}
 if(document.fullscreenElement){document.exitFullscreen();return}
 if(vista.requestFullscreen)vista.requestFullscreen().catch(()=>{vista.classList.add('fsx');fsCambio();setTimeout(reencuadrar,60)});
 else{vista.classList.add('fsx');fsCambio();setTimeout(reencuadrar,60)}};
document.addEventListener('fullscreenchange',fsCambio);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&vista.classList.contains('fsx')){vista.classList.remove('fsx');fsCambio();setTimeout(reencuadrar,60)}});
/* ---------- 📋 tira de iniciativa y ✅ acción / adicional / reacción (setup_dados.sql) ---------- */
var INI={ok:null,d:null,k:'',t:0,carg:false,otra:false};
const ACCK=[['a','⚔','Acción'],['b','⏩','Adicional'],['r','↩','Reacción']];
const faltaFn=er=>!!er&&(er.code==='PGRST202'||/Could not find the function|does not exist/i.test(er.message||''));
async function iniCargar(forzar){
 if(INI.ok===false||modo==='local')return;
 if(!S.cmb){if(INI.d){INI.d=null;INI.k='';pintarIni()}return}
 const k=S.cmb.ronda+'|'+S.cmb.id;if(!forzar&&k===INI.k&&Date.now()-INI.t<15000)return;
 if(INI.carg){if(forzar||k!==INI.kq)INI.otra=true;return}   // el mismo pedido ya está en camino
 INI.carg=true;INI.kq=k;let r;try{r=await sb.rpc('combate_orden',{p_tv:!!TV})}catch(x){r={error:x}}INI.carg=false;
 if(r.error){if(faltaFn(r.error)){INI.ok=false;INI.d=null;pintarIni()}}
 else{INI.ok=true;INI.k=k;INI.t=Date.now();INI.d=r.data&&r.data.a?r.data:null;pintarIni();pintarZn();pintarIv()}
 if(INI.otra){INI.otra=false;iniCargar(true)}}
function iniFicha(x){if(!x)return null;return (x.f&&S.fichas.find(z=>z.id===x.f))||(x.t==='pj'&&x.j?S.fichas.find(z=>z.tipo==='pj'&&z.jugador===x.j):null)||null}
function iniImg(x){const f=iniFicha(x);if(x.n==='???')return '❔';   // 📺 todavía no la descubrieron todos
 if(f&&f.imagen)return '<img src="'+esc(f.imagen)+'" alt="">';
 if(f&&f.em)return esc(f.em);
 if(x.t==='pj'&&x.j)return '<img src="'+esc(retrato(x.j))+'" alt="" onerror="this.replaceWith(\'🧙\')">';
 if(x.img)return '<img src="'+esc(x.img)+'" alt="">';
 return '👹'}
function pintarIni(){const el=$('iniTira');if(!el)return;const d=INI.d,ver=!!(d&&S.cmb&&d.l&&d.l.length);
 if(TV)vista.classList.toggle('contira',ver);
 if(!ver){if(el._h!==''){el._h='';el.innerHTML='';if(TV)camTV()}pintarAcc();return}
 if(TV){   // en la tele: columna grande a la izquierda, con quién juega y quién sigue (los caídos que se saltean no cuentan)
  const n=d.l.length,i=d.l.findIndex(x=>x.c===d.t);let sg=-1;if(i>=0)for(let j=1;j<n;j++){const x=d.l[(i+j)%n];if(!(x.m&&x.t!=='pj')&&!x.s){sg=(i+j)%n;break}}
  const h='<div class="tvRo">⚔ Ronda <b>'+S.cmb.ronda+'</b></div>'+d.l.map((x,j)=>x.s?'':'<div class="ic'+(j===i?' tu':j===sg?' sig':'')+(x.m?' caido':'')+(x.t==='pj'?'':' cri')+'"><i>'+iniImg(x)+'</i><span><b>'+(x.m?'💀 ':'')+esc(x.n)+'</b>'+(j===i?'<em>Juega ahora</em>':j===sg?'<em>Sigue</em>':'')+'</span></div>').join('');
  if(el._h!==h){el._h=h;el.style.setProperty('--n',Math.max(8,n));el.innerHTML=h;const t=el.querySelector('.tu');if(t&&el.scrollHeight>el.clientHeight)el.scrollTop=t.offsetTop-el.clientHeight/2}
  camTV();return}
 const h=d.l.filter(x=>!x.s).map(x=>{const tu=x.c===d.t,acc=x.acc;
  return '<button type="button" class="ic'+(tu?' tu':'')+(x.m?' caido':'')+(x.x?' esc':'')+(modo==='jug'&&(x.t==='pj'&&x.j===S.yo||x.am&&x.am===S.yo)?' mio':'')+'" data-ic="'+x.c+'" title="'+
   esc(x.n+(x.ini!=null?' · iniciativa '+x.ini:'')+(x.m?' · caído':'')+(x.x?' · escondida (los jugadores no la ven)':'')+' · tocá para centrar')+'"><i>'+iniImg(x)+'</i><b>'+(x.m?'💀':'')+esc(x.n)+'</b>'+
   (acc?'<u>'+ACCK.map(([k,,t])=>'<s class="'+(acc[k]?'us':'')+'" title="'+t+(acc[k]?' usada':' disponible')+'"></s>').join('')+'</u>':'')+'</button>'}).join('');
 if(el._h!==h){el._h=h;el.innerHTML=h;const t=el.querySelector('.tu');if(t)el.scrollLeft=Math.max(0,t.offsetLeft-el.clientWidth/2+t.offsetWidth/2)}
 pintarAcc()}
function accPuede(x){return !!x&&!!x.acc&&(modo==='dm'||(modo==='jug'&&(x.t==='pj'&&x.j===S.yo||x.am&&x.am===S.yo&&!x.s)))}
function accLista(){const d=INI.d;if(!d||!S.cmb||TV)return [];const L=d.l.filter(accPuede);
 if(modo==='dm'){const i=L.findIndex(x=>x.c===d.t);if(i>0)L.unshift(L.splice(i,1)[0])}return L}
function pintarAcc(){const el=$('accBox');if(!el)return;const L=accLista(),d=INI.d;
 el.hidden=!L.length;
 const h=!L.length?'':'<b>✅ Acciones del turno</b> <small>Tocá la que usás; se limpian solas al empezar el turno de cada uno.</small>'+
  L.map(x=>'<div class="accr'+(x.c===d.t?' tu':'')+'"><span>'+(x.c===d.t?'⚔ ':'')+esc(x.n)+'</span>'+ACCK.map(([k,ic,t])=>'<button type="button" data-acc="'+x.c+'" data-k="'+k+'" class="'+(x.acc[k]?'us':'')+'" title="'+
   (x.acc[k]?t+' ya usada: tocá para devolverla':'Tocá cuando uses tu '+t.toLowerCase())+'">'+ic+' '+t+'</button>').join('')+'</div>').join('');
 if(el._h!==h){el._h=h;el.innerHTML=h}}
async function accMarcar(c,k){const x=INI.d&&INI.d.l.find(z=>z.c===c);if(!x||!accPuede(x))return;
 const on=!x.acc[k];x.acc={...x.acc};if(on)x.acc[k]=1;else delete x.acc[k];pintarIni();
 const r=await sb.rpc('acc_marcar',{p_c:c,p_k:k,p_on:on});
 if(r.error){aviso(r.error.message);iniCargar(true);return}
 x.acc=r.data||{};pintarIni();try{rtPing('combate')}catch(e){}}
function centrarEn(f,txt){const r=rect(),p=centroFicha(f);if(!r.width)return;
 if(colW()*V.k<30)V.k=clamp(DEDO/colW(),MIN_K,MAX_K);
 let L=libre();const dw=$('sdrw');   // si el cajón está abierto, centra en lo que queda libre (a su derecha, o arriba en el celular)
 if(dw.classList.contains('ab')){const d=dw.getBoundingClientRect();if(d.width>r.width*.7)L.h=Math.max(r.height*.2,Math.min(L.h,d.top-r.top-L.y));else{const x=d.right-r.left;L.w=Math.max(80,L.x+L.w-x);L.x=x}}
 centrarP(p,L);if(txt)avisoMapa(txt)}
$('iniTira').addEventListener('click',e=>{const b=e.target.closest('[data-ic]');if(!b||!INI.d)return;
 const x=INI.d.l.find(z=>z.c===+b.dataset.ic),f=iniFicha(x);
 if(!f||fichaTapada(f)){const t=(x?x.n:'Esa ficha')+' no está a la vista en este mapa.';sbAviso(t);return}
 centrarEn(f,'🎯 '+f.nombre)});
$('accBox').addEventListener('click',e=>{const b=e.target.closest('[data-acc]');if(b)accMarcar(+b.dataset.acc,b.dataset.k)});

/* ---------- ❤ barrita de vida, ☰ menú de la ficha y ⚔ atacar desde el mapa (setup_tablero22.sql) ---------- */
// la vida llega del servidor ya filtrada (cmb.h): p = porcentaje (barra) · st = etapa 0-4 (solo sangre) · hp/mx/t (números)
function hpbDe(f){const c=S.cmb;if(!c)return null;
 if(Array.isArray(c.h))return c.h.find(x=>(!!x.f&&x.f===f.id)||(f.tipo==='pj'&&!!f.jugador&&x.j===f.jugador))||null;
 if(modo!=='dm'||TV||!VIDA||!VIDA.t)return null;   // sin el SQL 22: quien dirige igual las ve
 const v=hpDe(f);return v&&v.hp!=null?{p:Math.round(100*Math.max(0,v.hp)/Math.max(1,v.max||1)),hp:v.hp,mx:v.max,t:v.tmp||undefined}:null}
function hpbEl(el,f){let b=el.querySelector('.hpb');const h=esMuerta(f)?null:hpbDe(f);
 if(!h){if(b)b.remove();return}
 if(!b){b=document.createElement('span');b.className='hpb';b.innerHTML='<i></i><u></u>';el.insertBefore(b,el.lastChild)}
 const sg=h.p==null,p=sg?100:clamp(h.p,0,100),e=sg?h.st|0:p>75?0:p>50?1:p>25?2:p>0?3:4,n=h.hp!=null;
 const k=[sg,p,e,n?h.hp+'/'+h.mx+'+'+(h.t||0):'',S.size].join('|');if(b._k===k)return;b._k=k;
 b.className='hpb e'+e+(sg?' sg':'')+(n?' num':'');b.firstChild.style.width=p+'%';b.lastChild.textContent=n?h.hp+'/'+h.mx+(h.t?' +'+h.t:''):'';b.style.fontSize=Math.max(9,S.size*.17)+'px'}
function hpbPintar(){S.fichas.forEach(f=>{const el=elF(f.id);if(el)hpbEl(el,f)})}

/* ☰ menú al tocar una ficha: una tira pegada abajo del mapa (no tapa las casillas de alrededor). Abre los cuadros de siempre */
var MEF=null,AT=null,MESIG='';   // MEF = ficha tocada (la elegida o, para un jugador, una ajena) · AT = ataque en curso
// la ficha con la que juego ahora: la invocada si es su turno, si no mi PJ
const miAct=()=>S.cmb&&S.cmb.am&&S.cmb.am===S.yo&&ficha(S.cmb.f)||miPJ();
const miPJ=()=>S.yo?S.fichas.find(x=>x.tipo==='pj'&&x.jugador===S.yo)||null:null;
/* ---------- 🗺 minimapa y 🎯 seguir: solo cuando el mapa no entra cómodo en la pantalla (casillas de menos de 22 px al verlo entero) ---------- */
var MINI_ON=true,SEG=false,SEGK='',MINIB={k:'',c:null},MINIRAF=0,MINIV='';
try{MINI_ON=localStorage.getItem('valdoriaMini')!=='0'}catch(e){}
// tamaño de la vista sin obligar al navegador a medir todo en cada cuadro (esto corre con cada paso, arrastre y zoom)
var TAMV=null;if(window.ResizeObserver)new ResizeObserver(()=>{const r=rect();TAMV={width:r.width,height:r.height}}).observe(vista);
function mapaGrande(){if(TV)return false;const r=TAMV||rect();if(!r.width||!S.W||!S.H)return false;return S.size*Math.min(r.width/S.W,r.height/S.H)<22}
function segFicha(){if(modo==='jug')return miPJ();return S.fichas.find(esTurno)||null}   // jugador: su PJ · DM: quien tiene el turno
function miniLuego(){if(!MINIRAF)MINIRAF=requestAnimationFrame(()=>{MINIRAF=0;miniPintar()})}
function miniTam(){const m=window.innerWidth<=600?110:150,e=Math.max(S.W,S.H),k=m/e;return{w:Math.max(24,Math.round(S.W*k)),h:Math.max(24,Math.round(S.H*k)),k}}
// botones y cuadro: se muestran o esconden según el tamaño del mapa
function miniBtns(){const g=mapaGrande(),sf=g&&!!segFicha(),v=g+'|'+MINI_ON+'|'+sf+'|'+SEG+'|'+modo;if(v===MINIV)return g;MINIV=v;
 $('bMini').style.display=g?'':'none';$('bMini').classList.toggle('on',g&&MINI_ON);
 $('bSeg').style.display='';$('bSeg').classList.toggle('on',sf&&SEG);
 $('bSeg').title=(modo==='jug'?'Centrar en mi personaje':'Centrar en quien tiene el turno (o en la ficha elegida)')+(g?' y seguirlo':'');
 $('mini').hidden=!(g&&MINI_ON);return g}
// fondo del minimapa (fotos, o lo explorado si hay sombras): se rehace solo si cambió algo
function miniBase(T){const sb=sombraOn(),M=sb?memSet():null,V0=sb?(VISC.v||new Set()):null;let car=0;MOS_EL.forEach(el=>{if(el.complete&&el.naturalWidth)car++});
 const bgEl=$('bgBox').querySelector('img,video');
 const k=[T.w,T.h,S.W,S.H,S.size,OX(),OY(),S.forma,S.orient,(S.bg||{}).url,JSON.stringify(S.bgc||[]),car,bgEl&&bgEl.complete,sb,sb?VISC.k:'',M?M.size:0,NBSIG,modo,NB_PREV].join('|');
 if(MINIB.k===k&&MINIB.c)return MINIB.c;
 const c=document.createElement('canvas'),dp=Math.min(2,window.devicePixelRatio||1);c.width=Math.round(T.w*dp);c.height=Math.round(T.h*dp);
 const g=c.getContext('2d');g.scale(T.k*dp,T.k*dp);g.fillStyle='#2a2418';g.fillRect(0,0,S.W,S.H);
 const cel=(L,col)=>{g.fillStyle=col;const z=S.size*1.8;L.forEach(kk=>{const i=kk.indexOf(','),p=centroCelda(+kk.slice(0,i),+kk.slice(i+1));g.fillRect(p.x-z/2,p.y-z/2,z,z)})};
 if(!sb){
  try{if(bgEl&&(bgEl.tagName==='VIDEO'?bgEl.readyState>=2:bgEl.complete&&bgEl.naturalWidth))g.drawImage(bgEl,0,0,S.W,S.H)}catch(e){}
  (S.bgc||[]).forEach(m=>{if(!mosVis(m)||(modo==='jug'&&m.o))return;const el=MOS_EL.get(m.i);if(!el||!el.complete||!el.naturalWidth)return;
   const C=mosCen(m),w=m.w*S.size,h=m.h*S.size;try{g.save();g.translate(C.x,C.y);if(m.g)g.rotate(m.g*Math.PI/180);g.drawImage(el,-w/2,-h/2,w,h);g.restore()}catch(e){g.restore()}});
  if(verComoJug()&&S.nb.length){g.fillStyle='#8d98a5';const z=S.size*1.8;S.nb.forEach(n=>{if(celdaTapada(n)){const p=centroCelda(n.a,n.b);g.fillRect(p.x-z/2,p.y-z/2,z,z)}})}}
 else{if(M)cel(M,'#5b5647');cel(V0,'#b3a77f')}   // con sombras: solo lo explorado (gris) y lo que se ve ahora (claro)
 MINIB={k,c};return c}
function miniPintar(){if(!miniBtns()||!MINI_ON)return;const T=miniTam(),cv=$('miniC'),dp=Math.min(2,window.devicePixelRatio||1);
 if(cv.width!==Math.round(T.w*dp)||cv.height!==Math.round(T.h*dp)){cv.width=Math.round(T.w*dp);cv.height=Math.round(T.h*dp);cv.style.width=T.w+'px';cv.style.height=T.h+'px'}
 const g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.drawImage(miniBase(T),0,0);
 g.setTransform(T.k*dp,0,0,T.k*dp,0,0);const u=1/T.k,yo=modo==='jug'?S.yo:null;
 S.fichas.forEach(f=>{if(modo==='jug'&&f.vis===false)return;if(fichaTapada(f))return;const p=centroFicha(f),r=Math.max(2.6*u,anchoFicha(f)/2);
  g.globalAlpha=f.vis===false?.45:1;g.beginPath();g.arc(p.x,p.y,r,0,7);g.fillStyle=COL[f.tipo]||'#888';g.fill();
  const mio=yo&&f.jugador===yo,tu=esTurno(f);if(mio||tu){g.lineWidth=1.6*u;g.strokeStyle=tu?'#ffd54a':'#fff';g.stroke()}});
 g.globalAlpha=1;const r=TAMV||rect(),mn=8*u;let x=-V.x/V.k,y=-V.y/V.k,w=r.width/V.k,h=r.height/V.k;   // la parte que se está mirando (nunca más chica que 8 px, para que se vea)
 if(w<mn){x-=(mn-w)/2;w=mn}if(h<mn){y-=(mn-h)/2;h=mn}g.lineWidth=1.5*u;g.strokeStyle='#ffd54a';g.strokeRect(x,y,w,h)}
// tocar o arrastrar en el minimapa lleva la vista ahí
function miniIr(e){const cv=$('miniC'),b=cv.getBoundingClientRect(),T=miniTam(),r=rect();
 const x=clamp((e.clientX-b.left)/T.k,0,S.W),y=clamp((e.clientY-b.top)/T.k,0,S.H);if(SEG)segOff();
 V.x=r.width/2-x*V.k;V.y=r.height/2-y*V.k;aplicarV()}
$('miniC').addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();try{$('miniC').setPointerCapture(e.pointerId)}catch(_){}$('miniC')._ar=true;miniIr(e)});
$('miniC').addEventListener('pointermove',e=>{if(!$('miniC')._ar)return;e.stopPropagation();miniIr(e)});
['pointerup','pointercancel'].forEach(t=>$('miniC').addEventListener(t,()=>{$('miniC')._ar=false}));
$('mini').addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
$('miniX').onclick=e=>{e.stopPropagation();MINI_ON=false;try{localStorage.setItem('valdoriaMini','0')}catch(_){}miniPintar();estado('🗺 Minimapa escondido: lo volvés a abrir con el botón 🗺.')};
$('bMini').onclick=()=>{MINI_ON=!MINI_ON;try{localStorage.setItem('valdoriaMini',MINI_ON?'1':'0')}catch(_){}miniPintar()};
// seguir: la vista se queda centrada en la ficha cuando se mueve (si arrastrás el mapa, deja de seguirla)
function segOff(){SEG=false;SEGK='';miniBtns();estado('🎯 Dejaste de seguir.')}
function segMira(){if(!SEG||G)return;const f=segFicha();if(!f||!mapaGrande())return;const k=f.id+'|'+f.a+','+f.b;if(k===SEGK)return;SEGK=k;
 centrarP(centroFicha(f),libre())}
// 🎯 uno solo: centra y, si el mapa es grande, además lo sigue
$('bSeg').onclick=()=>{if(SEG){segOff();return}const f=segFicha();if(!f){sbCentrar();return}if(!mapaGrande()){centrarEn(f,'🎯 '+f.nombre);return}SEG=true;SEGK=f.id+'|'+f.a+','+f.b;centrarEn(f);miniBtns();
 estado('🎯 Siguiendo a '+(f.nombre||'la ficha')+'. Si arrastrás el mapa deja de seguirla.')};
window.addEventListener('resize',()=>{MINIV='';miniLuego()});
function menuDe(f){if(!f||TV||fichaTapada(f)||znF(f)&&modo==='jug')return [];const L=[],dm=modo==='dm',c=!!S.cmb,mio=f.tipo==='pj'&&!!f.jugador&&f.jugador===S.yo;
 if(modo==='jug'){if(ivMia(f)){if(c&&ivAta(f)&&!S.deleg)L.push(['ata','⚔','Atacar']);L.push(['inv','👻','Invocada']);return L}if(!c||!miPJ())return L;
  if(!mio&&esMuerta(f))return L;   // tocar un cuerpo no abre ⚔: así se puede caminar a su casilla
  L.push(mio?['ata','⚔','Atacar']:['atq','⚔','Atacar a '+f.nombre]);if(mio&&!S.deleg)L.push(['agr','✊','Agarrar']);return L}
 if(dm&&c){L.push(['ata','⚔','Atacar']);if(ajVa(f))L.push(['aju','✏','Ajustar']);L.push(['vid','❤','Vida'],['est','🩹','Estados'],['agr','✊','Agarrar']);if(MS_OK!==null)L.push(['mas','⋯','Más'])}
 if(dm&&ivDe(f)){L.push(['inv','👻','Invocada']);if(acDe(f).length)L.push(['acc','💨','Acciones'])}
 if(dm&&f.tipo==='criatura'&&f.cid!=null){if(!CJT.CR[f.cid])atCargar([f]).then(()=>pintarMenu());else if(acDe(f).length)L.push(['acc','💨','Acciones'])}
 L.push(['fot','📷','Foto']);if(dupVa(f))L.push(['dup','⧉','Duplicar']);if(dm)L.push(['vis','👁','Ver']);if(fivTiene(f))L.push(['fiv','📜','Ficha']);return L}
// la flechita pliega la tira abajo de todo (arranca plegada y se recuerda); brilla mientras hay una ficha elegida
var MEPL=true;try{MEPL=localStorage.getItem('valdoriaFmPleg')!=='0'}catch(e){}
// ⧉ otra igual al lado: nombre, foto, tamaño, luces y visibilidad; si está peleando, también entra al combate con sus ajustes, la vida llena y la misma iniciativa
const dupVa=f=>modo!=='jug'&&!TV&&!!f&&f.tipo!=='pj'&&!ivDe(f)&&!znF(f),DUPS=new Set();let DUP_YA=false;
async function dupFicha(id){const f=ficha(id);if(!dupVa(f)||DUP_YA)return;if(S.fichas.length>=60){aviso('Máximo 60 fichas en el tablero.');return}
 DUP_YA=true;try{if(modo==='dm'&&S.cmb)await vidaCargar(true);
  const b=baseNom(f.nombre)||f.nombre,n=Math.max(1,...S.fichas.filter(x=>x.tipo!=='pj'&&baseNom(x.nombre)===b).map(x=>+(/\s(\d+)$/.exec(x.nombre)||[0,1])[1]))+1,nom=b.slice(0,29-String(n).length)+' '+n,p=libreCerca(f,ocupadas(),f.talla);
  undoPre();const g=normFicha({...f,id:nuevoId()+'d',nombre:nom,a:p.a,b:p.b,rot:0});S.fichas.push(g);if(PGENC[f.id])pgEncPon([[g.id,PGENC[f.id]]]);pintarFichas();pintarHl();persistirF([g]);undoPost();
  const c=modo==='dm'&&S.cmb?combDe(f):null;let t='';
  if(c&&c.tipo==='criatura'){const r={ficha:g.id,nombre:c.alias?c.nombre:nom,alias:c.alias?nom:'',hp:c.hp_max};['tipo','criatura_id','imagen','hp_max','ini','dex','visible','ver_sangre','ver_barra','ver_nums','ver_est','pg_modo','ver_ficha','escondida','aj'].forEach(k=>{if(k in c)r[k]=c[k]});
   const e=await sb.from('combatientes').insert(r);if(e.error){aviso(nom+' quedó en el tablero, pero no pudo entrar al combate: '+e.error.message);alCmb([g]);return}
   DUPS.add(g.id);t=' Entró al combate con ❤ '+c.hp_max+(c.aj?' y los mismos ajustes ✏':'')+'.';try{rtPing('combate')}catch(e){}await vidaCargar(true);iniCargar(true);pintarFichas()}
  else alCmb([g]);
  avisoMapa('⧉ '+nom+' lista, al lado de '+f.nombre+'.'+t)}finally{DUP_YA=false}}
// ✏ ajustar una criatura solo en este combate (ajustar.js, setup_ajustar.sql)
const ajVa=f=>modo==='dm'&&!TV&&!!S.cmb&&!!f&&f.tipo!=='pj'&&!ivDe(f)&&!znF(f);
const ajFoto=f=>()=>{sel=f.id;pintarFichas();pintarSel();$('sbFotoF').click()};
async function ajAbrir(id){const f=ficha(id);if(!ajVa(f))return;await Promise.all([vidaCargar(true),f.cid!=null?atCargarCR([f.cid]):null]).catch(()=>{});
 const c=combDe(f);if(!c){aviso(f.nombre+' no está en el combate: sumala y ahí la podés ajustar.');abrirCmb(new Set([f.id]));return}
 const b=crd(f,true),L=VIDA.cb.filter(x=>x.tipo==='criatura'&&c.criatura_id!=null&&x.criatura_id===c.criatura_id&&!String(x.ficha||'').startsWith('iv-'));
 AJU.abrir({id:f.id,cid:f.cid,esp:crRecarga,n:f.nombre,img:f.imagen,d:b&&f.cid!=null?b.d:null,aj:c.aj,hp:c.hp,mx:c.hp_max,vel:velDe(f),cop:L.length,of:c.ver_ficha===false,ofFijo:!!c.alias||fotoTemp(f),arm:a=>b?atArmas(f,a):[],foto:ajFoto(f),
  guardar:async(p,tod)=>{const er=await AJU.mandar(tod?L.map(x=>x.id):[c.id],p);if(er)return er;VIDASIG=MESIG='';await vidaCargar(true);pintarFichas();dibujarAlcance();avisoMapa(p.rs?'↺ '+(tod?'Volvieron a sus números':f.nombre+' volvió a sus números')+' originales.':'✏ Listo'+(tod?': las '+L.length+' copias':': '+f.nombre)+'. Solo por este combate.');ver(true);return null}})}
function menuPlegar(on){MEPL=on;try{localStorage.setItem('valdoriaFmPleg',on?'1':'0')}catch(e){}pintarMenu()}
function menuPoner(id){MEF=id;pintarMenu();mtPintar()}
function pintarMenu(){const m=$('ficMenu');if(!m||TV)return;pintarMas();
 if(AT&&(!ficha(AT.f)||!S.cmb))AT=null;
 if(AT&&AT.o&&!ficha(AT.o))AT.o=null;
 if(modo!=='jug')MEF=sel;
 const f=ficha(MEF),L=AT||mtOn()?[]:menuDe(f),mt=mtOn(),pl=!mt&&MEPL,ver=!REG_ON&&!AG_TOOL&&!SBK&&!(G&&G.t==='token'&&G.moved)&&!GIR&&!CRSELLO&&(AT||L.length);
 $('ficMenu').classList.toggle('at',!!AT);m.classList.toggle('pleg',pl);vista.classList.toggle('conmenu',!!ver&&!pl&&!mt);
 if(!ver){m.hidden=true;MESIG='';return}
 const h=AT?atHtml():'<div class="fmT"><b>'+esc((f.em&&!f.imagen?f.em+' ':'')+f.nombre)+'</b><button type="button" data-fm="x" title="Cerrar">✖</button></div><div class="fmB">'+
  L.map(([k,i,t])=>'<button type="button" data-fm="'+k+'" title="'+esc(t)+'"><span>'+i+'</span><small>'+esc(k==='atq'?'Atacar':t)+'</small></button>').join('')+'</div>'+(modo==='dm'&&S.cmb&&!Array.isArray(S.cmb.h)?'<small class="no">⚠ Los jugadores no ven las barritas ni te llegan sus ataques: corré setup_tablero22.sql</small>':'');
 const tg=$('fmTog'),tx=MEPL?'Mostrar el menú de la ficha':'Esconder el menú';if(tg.title!==tx){tg.title=tx;tg.setAttribute('aria-label',tx);tg.setAttribute('aria-expanded',String(!MEPL));tg.textContent=MEPL?'▲':'▼'}
 if(MESIG!==h||m.hidden){const i=$('fmIn'),s=i.scrollTop;MESIG=h;i.innerHTML=h;m.hidden=false;i.scrollTop=s}}
var SBTMP=false;   // la barra se abrió desde el menú: al cerrar el cuadro se vuelve a plegar
function menuAbrir(k){const f=ficha(MEF);if(!f)return;
 if(sel!==f.id&&puedeMover(f)||modo!=='jug'){sel=f.id;pintarFichas();pintarHl()}
 const pl=$('sbar').classList.contains('pleg');if(pl){SBTMP=true;sbVer(true,true)}
 if(SBK!==k)sbAbrir(k);pintarMenu()}

/* 📜 ficha completa de la criatura o del personaje sin salir del mapa (solo quien dirige). La dibujan bloque/bloquePJ de comun.js, igual que en Combate */
var FIV=null;   // ficha abierta: {f id de la ficha del tablero, c criatura, p ficha del personaje}
const fivTiene=f=>modo==='dm'&&!TV&&!!f&&(f.tipo==='pj'?!!f.jugador:f.cid!=null);
function fivEl(){let o=$('fichaOv');const p=document.fullscreenElement||document.body;
 if(!o){o=document.createElement('div');o.id='fichaOv';['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>o.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
  o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-fiv="x"]'))fivCerrar()})}
 if(o.parentNode!==p)p.appendChild(o);return o}
function fivCerrar(){FIV=null;const o=$('fichaOv');if(o){o.style.display='none';o.innerHTML=''}}
function fivPintar(){const o=fivEl(),f=FIV&&ficha(FIV.f);if(!f){fivCerrar();return}
 const c=FIV.c,p=FIV.p,v=S.cmb?hpDe(f):null,ant=o.querySelector('.fcuerpo'),y=ant?ant.scrollTop:0;
 const nom=c?f.nombre+(sinTil(c.nombre)!==sinTil(baseNom(f.nombre))?' ('+c.nombre+')':''):p?(p.datos||{}).nombre||f.nombre:f.nombre;
 const pg=p?'❤ '+p.hp+'/'+p.hp_max+(p.hp_temp?' +'+p.hp_temp:''):hpTxt(v),es=estTxt(f);
 o.innerHTML='<div class="fcard"><div class="fcab"><b>'+esc(nom)+'</b><span>'+esc(pg)+'</span><button type="button" data-fiv="x" title="Cerrar" aria-label="Cerrar la ficha">✖</button></div><div class="fcuerpo">'+
  (es?'<p class="fivE">'+esc(es)+'</p>':'')+(c?((a=>a?'<p class="fivE">✏ Ajustada en este combate: '+esc(AJU.txt(a,c.datos,v&&v.max))+(a.a||a.d?'<br>(se suma a lo que dicen sus ataques)':'')+'</p>':'')(ajDe(f)))+(AJU.base(c.datos)?'<p class="fivE">'+esc(AJU.base(c.datos))+'</p>':'')+bloque(ajDe(f)?{...c,datos:AJU.con(c.datos||{},ajDe(f))}:c,'revelado' in c?{rev:revSet(c)}:{}):p?bloquePJ(p,{notas:true,img:retrato(f.jugador)}):'<i>'+esc(FIV.m||'Cargando…')+'</i>')+'</div></div>';
 o.style.display='flex';o.querySelector('.fcuerpo').scrollTop=y}
async function fivAbrir(id){const f=ficha(id);if(!fivTiene(f))return;const A=FIV={f:id};fivPintar();const pj=f.tipo==='pj';let r;
 try{r=(await Promise.all([pj?sb.from('fichas').select('*').eq('user_id',f.jugador):sb.from('criaturas').select('*').eq('id',f.cid),S.cmb?vidaCargar(true):null]))[0]}catch(e){r={error:e}}
 if(FIV!==A)return;const x=r.data&&r.data[0];
 if(r.error)A.m='No se pudo cargar: '+(r.error.message||r.error);else if(!x)A.m=pj?'Ese jugador todavía no abrió su ficha.':'Esa criatura ya no está en el bestiario (o es privada de otro DM).';
 else if(pj)A.p=x;else A.c=x;
 fivPintar()}
// los casilleros "que lo vean los jugadores" de comun.js piden estas dos funciones globales
window.revGet=id=>FIV&&FIV.c&&FIV.c.id==id?FIV.c:null;window.revRedraw=()=>{if(FIV)fivPintar()};
document.addEventListener('fullscreenchange',()=>{if(FIV)fivEl()});
// con la ficha abierta el teclado no toca el mapa (Supr quitaría la ficha elegida)
document.addEventListener('keydown',e=>{if(!FIV)return;if(e.key==='Escape'){e.stopPropagation();fivCerrar()}else if(e.key==='Delete'||((e.ctrlKey||e.metaKey)&&/^z$/i.test(e.key)))e.stopPropagation()},true);

/* 🛡 resistencias en lo que confirma quien dirige: el jugador nunca las recibe. Reglas en comun.js (rdPerfil, rdFac); un PJ trae las suyas de la ficha (datos.rd).
   El tipo de un ataque es "cortante", "cortante mágico" o, con más de uno, "1d8 cortante mágico y 1d6 frío y 3 radiante"; lo que no sale de esos dados (el modificador) va con el primero */
function rdF(f){if(!f||modo!=='dm')return null;const P=f.tipo==='pj'&&!fsDe(f)?rdSuma({r:{},i:{},v:{}},((VIDA&&VIDA.pj[f.jugador])||{}).rd):rdPerfil((crd(f)||{}).d);
 if((estF(f)||[]).some(z=>(z&&z.k||z)==='petrificado'))TDA.forEach(x=>P.r[x[0]]=1);efV(f).forEach(z=>z.ef.rd&&rdSuma(P,z.ef.rd));return P}
/* el truco Resistencia: un dado menos de ese daño, una vez por turno. Sale una sola vez por turno y se marca usado al descontar. rxDe → cuánto resta de los tipos ks */
var RXC={};const rxK=()=>S.cmb?S.cmb.ronda+':'+S.cmb.id:'',rxVa=(f,ks)=>efV(f).filter(z=>z.ef.rx&&ks.includes(z.ef.rx.t)&&z.ef.rxu!==rxK());
function rxDe(f,ks){return rxVa(f,ks).slice(0,1).reduce((a,z)=>{const k=z.id+'|'+rxK();return a+(RXC[k]=RXC[k]||-efDado('-'+z.ef.rx.d))},0)}
function rxUsa(f,ti){if(!f||modo!=='dm')return;rxVa(f,tdDe(cjNorm(ti))).slice(0,1).forEach(z=>{z.ef.rxu=rxK();sb.rpc('efecto_resta',{p_id:z.id}).then(()=>{},()=>{})})}
const rdTi=t=>String(t||'').replace(/(^| y )0 (?=\D)/g,'$1').replace(/ m[aá]gico/g,'');   // para mostrar
// {n lo que recibe, h renglón con la cuenta ('' si recibe todo)}
function rdDano(f,ti,tot,tir,cr,mag){tot|=0;const P=rdF(f),s=cjNorm(ti),nada={n:tot,h:''};let PP={};if(!P||!s||tot<1)return nada;mag=mag||/magico/.test(s);
 const fk=k=>rdFac(P,k,mag),W={0:'inmune a ',.5:'resiste ',2:'vulnerable a '},ya=[],pon=(k,x)=>{const t=W[x]&&W[x]+tdN(k);if(t&&!ya.includes(t))ya.push(t)};
 const L=[...s.matchAll(/(\d+)(?:d(\d+))? ([a-z]+)/g)].map(m=>({n:+m[1],c:+m[2]||0,k:tdDe(m[3])[0]})).filter(x=>x.k);let n=0,rx=0;
 if(L.length>1){if(!Array.isArray(tir)||!tir.length&&L.some(x=>x.c)){const u=new Set(L.map(x=>fk(x.k)));if(u.size>1)return{n:tot,h:'<div class="rdT">🛡 '+esc(L.map(x=>[tdN(x.k),fk(x.k)]).filter(z=>W[z[1]]).map(z=>W[z[1]]+z[0]).join(' · '))+': separalo a mano</div>'}}
  const B={};(tir||[]).forEach(g=>B[g.c]=(B[g.c]||[]).concat(g.v||[]));let q=0;L.forEach(x=>{x.t=x.c?(B[x.c]||[]).splice(0,x.n).reduce((a,v)=>a+(+v||0),0)+(cr?x.n*x.c:0):x.n;q+=x.t});L[0].t+=tot-q;
  L.forEach(x=>{const y=fk(x.k),q=rxDe(f,[x.k]);if(q&&x.t>0&&!rx){rx=q;x.t-=q}pon(x.k,y);const v=Math.floor(Math.max(0,x.t)*y);n+=v;PP[x.k]=(PP[x.k]||0)+v});if(!(tir||[]).length&&L.some(x=>x.c))PP=null}
 else{const K=tdDe(s),u=new Set(K.map(fk));if(!K.length||u.size>1)return nada;const y=[...u][0];K.forEach(k=>pon(k,y));rx=rxDe(f,K);n=Math.floor(Math.max(0,tot-rx)*y);PP[K[0]]=n}
 if(rx)ya.unshift('−'+rx+' por Resistencia');
 return ya.length?{n,h:'<div class="rdT">🛡 '+tot+' → <b>'+n+'</b> ('+esc(ya.join(' · '))+')</div>',p:PP}:{n,h:'',p:PP}}
const rdBot=(r,mas)=>r.n?'❤ Descontar '+r.n+(mas||''):'✔ No recibe daño'+(mas||'');
// tipo completo de un ataque, con lo que suma el arma (w.px) y los efectos con tipo propio (ex: {x '1d6', t})
function rdTipo(w,ex){if(!w.t||/\d/.test(w.t))return w.t||'';const b=w.t+(w.mg?' mágico':''),px=(w.px||[]).concat(w.ps||[]).filter(z=>tdDe(z.t).length),E=(ex||[]).filter(z=>!/^-/.test(z.x)&&tdDe(z.t).length&&tdDe(z.t)[0]!==tdDe(w.t)[0]);
 if(!px.some(z=>tdDe(z.t)[0]!==tdDe(w.t)[0])&&!E.length)return b;
 const D={...((cjExpr(w.d)||{}).d||{})};px.forEach(z=>Object.entries((cjExpr(z.d)||{}).d||{}).forEach(([c,n])=>D[c]=(D[c]||0)-n));
 const M=Object.entries(D).filter(([c,n])=>n>0).map(([c,n])=>n+'d'+c+' '+b);
 return(M.length?M:['0 '+b]).concat(px.flatMap(z=>{const x=cjExpr(z.d);return x?Object.entries(x.d).map(([c,n])=>n+'d'+c+' '+z.t).concat(x.m>0&&w.ps?[x.m+' '+z.t]:[]):[]}),E.map(z=>String(z.x).replace(/^\+/,'')+' '+z.t)).join(' y ').slice(0,90)}

/* ⚔ atacar */
// datos para atacar: lo del PJ lo guarda la ficha (cmbEq con los bonos, critMin); las criaturas, su equipo y sus acciones con tirada de ataque
var ATPJ={},ATEV=[],ATMIN=0,ATMX=0,ATSIG='',AT_OK=true,AT_YA=false;
async function atCargarPJ(ids,forzar){ids=[...new Set(ids)].filter(i=>i&&(forzar||!ATPJ[i]||Date.now()-ATPJ[i].t>20000));if(!ids.length)return;
 const r=await sb.from('fichas').select('user_id,eq:datos->cmbEq,ca:datos->>ca,vel:datos->>vel,cm:datos->critMin,des:datos->car->>des,gp:datos->grap').in('user_id',ids);
 if(r&&!r.error)ids.forEach(i=>{const x=(r.data||[]).find(z=>z.user_id===i)||{};ATPJ[i]={t:Date.now(),eq:x.eq||null,ca:x.ca,vel:x.vel||'',des:+x.des||10,cm:+x.cm||20,gp:x.gp===true||x.gp==='true'}})}
async function atCargarCR(cids){cids=[...new Set(cids)].filter(i=>i!=null&&!CJT.CR[i]);if(!cids.length)return;
 const r=await sb.from('criaturas').select('id,tipo,datos').in('id',cids);if(r&&!r.error)cids.forEach(i=>{const c=(r.data||[]).find(x=>String(x.id)===String(i));CJT.CR[i]={t:Date.now(),tp:c&&c.tipo||'',d:c?c.datos||{}:{}}})}
const atCargar=fs=>Promise.all([atCargarPJ(fs.filter(f=>f&&f.tipo==='pj').map(f=>f.jugador)),modo==='dm'?atCargarCR(fs.filter(f=>f&&f.cid!=null).map(f=>f.cid)):null]).catch(()=>{});
// alcance en pies {n normal, l largo, me cuerpo a cuerpo (0 = solo a distancia)}; null = no se sabe
const VAC=ACCN.VAC,atAccion=ACCN.ataque;   // el lector de ataques escritos en la ficha vive en acciones.js
const vaVale=(f,o,x,md)=>x.c==='ven'?md==='v':x.c==='aga'?agarradas(f).some(g=>g.id===o.id):(h=>!!(h&&h.hp!=null&&h.hp*2<=h.max))(hpDe(f));
function atVa(f,o,w,md){if(!w.va||!w.d)return w;let d=w.d,ps=w.ps;w.va.forEach(x=>{if(!vaVale(f,o,x,md))return;if(x.en)d=x.d+d.slice((/^\d*d\d+(?:[+-]\d+(?!\d*d))?/.exec(d)||[''])[0].length);else{d+=' + '+x.d;ps=(ps||[]).concat({d:x.d,t:x.t})}});return d===w.d?w:{...w,d,...(ps?{ps}:{})}}
const vaTxt=(f,o,w,md)=>(w.va||[]).map(x=>'<br><small>'+(vaVale(f,o,x,md)?'✅ ':'')+(x.en?'Hace '+x.d+' en vez del primer dado':'Suma '+x.d)+' si '+VAC.find(z=>z[0]===x.c)[2]+'.</small>').join('');
function atAlc(txt,pr,dist){const m=/(\d+)\s*(?:\/\s*(\d+))?/.exec(aPies(String(txt||''))),me=dist?0:pr.includes('Alcance')?10:5;
 const n=m?+m[1]:0,l=m&&m[2]?+m[2]:n;
 if(dist)return n?{n,l,me:0}:null;
 return pr.includes('Arrojadiza')&&n?{n,l,me}:{n:Math.max(me,/\//.test(m&&m[0]||'')?0:Math.min(n,30)),l:0,me}}
// ✨ Impacto certero: el arma de la mano, con la característica de conjuros y el radiante de más (cmbEq.rg.ic)
const sinMod=w=>{const p=cjExpr(w.d);if(!p)return w.d;const m=p.m-Math.max(0,w.dm|0);return Object.entries(p.d).map(([c,n])=>n+'d'+c).join('+')+(m?cjSg(m):'')};
function icArmas(r,L){const c=r&&r.rg&&r.rg.ic;if(!c)return[];return L.filter(e=>!e.u&&!e.rg&&(e.p===3||e.p===4)&&e.bk&&cjExpr(String(e.d||''))).map(e=>{const p=cjExpr(String(e.d)),m=p.m-(+e.bk.dm||0)+c.m,a=(parseInt(String(e.a).replace(/[−–]/g,'-').replace('+',''))||0)-(+e.bk.m||0)+c.m;
 return{...e,n:('Impacto certero: '+e.n).slice(0,40),ic:1,a:String(a),d:Object.entries(p.d).map(([k,n])=>n+'d'+k).join('+')+(m?cjSg(m):'')+(c.x?'+'+c.x:''),px:(Array.isArray(e.px)?e.px:[]).concat(c.x?{d:c.x,t:'radiante'}:[]),bk:{...e.bk,m:c.m,dm:c.m},sec:''}})}
// ✨ Forma estelar: la flecha del Arquero es un arma más mientras dura
const estDe=f=>{const z=f&&f.tipo==='pj'?efV(f).find(z=>z.ef&&z.ef.est):null;return z?z.ef.est:null};
const esArmas=(f,r)=>{const e=r&&r.rg&&r.rg.es;return!e||estDe(f)!=='arq'?[]:[{n:'Flecha estelar',u:false,rg:'arq',ma:'',gz:0,mcd:null,dm:0,ic:0,gr:0,sec:0,av:'',su:false,fue:false,a:+e.a||0,d:RASGOS.flecha({es:e}),t:'radiante',mg:true,mun:false,al:{n:60,l:60,me:0}}]};
function atArmas(f,raw){if(!f)return [];
 if(f.tipo==='pj'&&!fsDe(f)){const r=(ATPJ[f.jugador]||{}).eq,L0=(r&&Array.isArray(r.l)?r.l:[]).filter(e=>e.a!=null);return L0.concat(icArmas(r,L0)).map(e=>{const ch=e.ch||[],tx=ch.find(c=>/^Alcance \S/.test(c));
   return{n:e.u?'Desarmado':e.n,u:!!e.u,rg:e.rg||'',ma:e.ma||'',gz:e.ma==='graze'&&e.bk?Math.max(0,+e.bk.m||0):0,mcd:e.bk?8+(+e.bk.m||0)+(+e.bk.pb||0):null,dm:e.bk?+e.bk.dm||0:0,ic:e.ic||0,gr:e.bk?+e.bk.gr||0:0,sec:+e.sec||0,av:e.av||'',su:!e.u&&['Sutil','A distancia','Distancia','Munición'].some(k=>ch.includes(k)),fue:e.bk?e.bk.k==='fue':!!e.u||!['A distancia','Distancia','Munición','Sutil'].some(k=>ch.includes(k)),a:parseInt(String(e.a).replace(/[−–]/g,'-').replace('+',''))||0,d:String(e.d||''),t:e.t||'',px:e.px,mg:!!e.mg,mun:!!e.mun,al:e.u?{n:5,l:0,me:5}:atAlc(tx,ch,['A distancia','Distancia','Munición'].some(k=>ch.includes(k)))}})
   .filter((e,i,L)=>!e.u||L.findIndex(x=>x.u)===i).concat(esArmas(f,r))}
 const c0=crd(f,raw!==undefined),d=c0&&(raw?AJU.con(c0.d,raw):c0.d);if(!d||d.na&&!famDe(f))return [];
 const L=crEqCalc(d).armas.map(a=>{const q=(d.equipo[a.i]||{}).d||{},pr=q.props||[],bo=q.bon||{};return{eq:!(+bo.atk||+bo.dmg),n:a.n,a:a.atk,d:a.dmg,t:a.t,al:atAlc(q.alcance,pr,q.tipoArma==='A distancia'||pr.includes('Distancia')||pr.includes('Munición'))}});
 // con el mismo nombre manda lo escrito en la ficha (trae el veneno, los dados de más…), salvo que el objeto sea mágico
 ['acciones','adicionales','reacciones','legendarias','rasgos'].forEach(k=>(d[k]||[]).forEach(e=>{if(!e||cjLz(e.n)||k==='rasgos'&&!/(?:tirada de )?ataque[^.]{0,20}(?:cuerpo a cuerpo|a distancia)[^.]{0,12}[+]\s*\d/i.test(e.t||''))return;
  const x=atAccion(e),sp=x?sinTil(String(x.n).replace(/\s*\([^)]*\)/g,'')):'',i=x?L.findIndex(y=>sinTil(y.n)===sinTil(x.n)||y.eq&&sinTil(y.n)===sp):-1;if(!x)return;if(i<0)L.push(x);else if(L[i].eq&&x.d){const y=L[i].al;if(y&&y.l&&!(x.al&&x.al.l))x.al=y;L[i]=x}}));return d.aj?L.map(w=>AJU.arma(w,d.aj)):L}   // el alcance de tiro del objeto se conserva
const atPies=(f,o)=>Math.max(mnDist(f,o)*FT,Math.abs((f.al|0)-(o.al|0)));
/* ---------- 👁 quién ve a quién (setup_vista.sql) ----------
   La cuenta la hace la base (ve_a): luz, paredes, niebla, estados y sentidos, también los de las criaturas. Acá queda guardada mientras nadie se mueva ni cambie de estado.
   VIS: "quien|a quién" → {s firma, t cuándo, r [lo veo, me ve]} con s sí · i invisible · h escondido · o a oscuras o entre niebla · c no puede ver · t algo lo tapa. null = no se sabe */
var VIS=new Map(),VTA_OK=null,VISQ={},VISH=0;
const visSg=(f,o)=>[f.a,f.b,f.al|0,f.sg,o.a,o.b,o.al|0,o.sg,JSON.stringify(estF(f)||0),JSON.stringify(estF(o)||0),MUV,AGSIG,NBSIG,luzSig()].join('|');
function visDe(f,o){if(VTA_OK===false||modo==='local'||TV||!S.cmb||!f||!o||f===o||f.cas||o.cas)return null;const v=VIS.get(f.id+'|'+o.id),s=visSg(f,o),ok=v&&v.s===s;
 if((!ok||Date.now()-v.t>9000)&&!CAMINANDO){(VISQ[f.id]=VISQ[f.id]||new Set()).add(o.id);if(!VISH)VISH=setTimeout(async()=>{const Q=VISQ;VISQ={};VISH=0;const c=(await Promise.all(Object.keys(Q).map(i=>visTraer(i,[...Q[i]])))).some(Boolean);if(c){pintarMenu();if(cjAbierto(cjFuente()))cjPintar(true)}},40)}
 return ok?v.r:null}
async function visTraer(id,os){const f=ficha(id),L=os.map(ficha).filter(Boolean).slice(0,25),sg=L.map(o=>f&&visSg(f,o));if(!f||!L.length||VTA_OK===false)return false;let r;try{r=await sb.rpc('vistas',{p_fa:id,p_fo:L.map(o=>o.id)})}catch(e){return false}
 if(r.error){if(faltaFn(r.error))VTA_OK=false;return false}VTA_OK=true;let c=false;if(VIS.size>400)VIS.clear();
 L.forEach((o,i)=>{const k=id+'|'+o.id,n=(r.data||{})[o.id]||null,a=VIS.get(k);if(!a||a.s!==sg[i]||JSON.stringify(a.r)!==JSON.stringify(n))c=true;VIS.set(k,{s:sg[i],t:Date.now(),r:n})});return c}
// antes de tirar: que la respuesta sea la de ahora (si la red tarda, sigue con los estados, como siempre)
const visYa=(f,L)=>VTA_OK===false||!S.cmb?Promise.resolve():Promise.race([visTraer(f.id,[...new Set(L.concat(S.fichas.filter(g=>g.id!==f.id&&(g.tipo==='criatura')!==(f.tipo==='criatura')&&!fichaTapada(g)&&atPies(g,f)<=5)))].map(o=>o.id)),new Promise(r=>setTimeout(r,3000))]);
const VISN={i:'es invisible',h:'está escondido',o:'oscuridad o niebla',c:'no ve nada',t:'algo lo tapa'};
// "que puedas ver": a quiénes de los elegidos no ve quien lanza
function cjNoVe(F,e,T){if(!F||!F.f||!/que (?:tu )?(?:puedas?|puedes?|puedan?) ver|que (?:veas|ves)\b|you can see/.test(sinTil(e.desc||'')))return'';if(T.some(o=>o.cas))return '<small class="cjnot">⚠ Este conjuro pide ver al objetivo: no sirve contra una casilla.</small>';const L=[...new Set(T)].filter(o=>{const v=visDe(F.f,o);return v&&v[0]!=='s'});
 return L.length?'<small class="cjnot">⚠ Este conjuro pide ver al objetivo y '+esc(F.nom||'')+' no ve a '+esc(L.map(o=>o.nombre+' ('+VISN[visDe(F.f,o)[0]]+')').join(', '))+'.</small>':''}
// distancia, aviso de alcance y ventaja/desventaja que corresponde: {d, av aviso, md modo, por motivos, cr crítico si pega}
// enemigo que molesta a quien tira o lanza de lejos: cualquiera a 5 pies que lo vea y no esté incapacitado, no solo el objetivo (SRD 2024)
const pegado=(f,o)=>{const inv=(estF(f)||[]).some(e=>(typeof e==='string'?e:e&&e.k)==='invisible'),L=S.fichas.filter(g=>g.id!==f.id&&!znF(g)&&(g.tipo==='criatura')!==(f.tipo==='criatura')&&!fichaTapada(g)&&!esCaido(g)&&raSano(g)&&atPies(g,f)<=5&&(v=>v&&v[1]?v[1]==='s':!inv&&!(estF(g)||[]).some(e=>(typeof e==='string'?e:e&&e.k)==='cegado'))(visDe(f,g)));return L.find(g=>g===o)||L[0]||null};
const precOn=(f,w)=>!!(w&&w.cj&&rgDe(f).prec);   // dote Lanzador preciso: +60 pies, sin desventaja de cerca y sin cobertura media ni 3/4
function atMira(f,o,w){const d=w.cerca||w.op?5:atPies(f,o),v=[],x=[],pr=precOn(f,w),al=pr&&w.al&&!w.al.me&&w.al.n>=10?{...w.al,n:w.al.n+60,l:(w.al.l||w.al.n)+60}:w.al,ks=L=>(L||[]).map(e=>typeof e==='string'?e:e&&e.k),mi=ks(estF(f)),su=ks(estF(o)),N=k=>(ETK[k]||{}).n||k;let av='';
 if(al){const mx=Math.max(al.n,al.l,al.me);if(d>mx)av='⚠ Fuera de alcance: está a '+valTxt(d)+' y llega a '+valTxt(mx);
  else if(d>al.me&&al.l>al.n&&d>al.n)x.push('a distancia larga');
  if((d>al.me||!al.me)&&!pr){const g=w.op&&(z=>!z||!z[1]||z[1]==='s')(visDe(f,o))?o:pegado(f,o);/* de oportunidad: justo antes de irse todavía está al lado */if(g)x.push('a distancia con '+(g===o?'el enemigo':g.nombre)+' pegado')}}
 const EM=(estF(f)||[]).filter(e=>e&&typeof e==='object'),ot=cmbIdDe(o),inc=mi.find(k=>k==='incapacitado'||(ETINC[k]||[]).includes('incapacitado')),en=EM.find(e=>e.k==='encantado'&&(e.c!=null?String(e.c)===String(ot):!!e.f&&sinTil(e.f)===sinTil(o.nombre)));
 av=[av,inc?'⚠ Está '+N(inc)+': no puede actuar':'',en?'⚠ '+o.nombre+' lo encantó: no puede atacarlo':''].filter(Boolean).join(' · ');
 if(o.cas)x.push('no lo ve: adivina el lugar');
 const vi=visDe(f,o),vy=vi&&vi[0],vm=vi&&vi[1];   // si la base contestó, manda sobre los estados Invisible y Cegado
 if(vy&&vy!=='s'&&vy!=='t')x.push('no ve al objetivo ('+VISN[vy]+')');if(vm&&vm!=='s'&&vm!=='t'&&!(vm==='c'&&su.some(k=>['inconsciente','petrificado'].includes(k))))v.push('el objetivo no lo ve ('+(vm==='i'?'es invisible':vm==='h'?'está escondido':VISN[vm])+')');
 mi.forEach(k=>{if(vy&&k==='cegado'||vm&&k==='invisible')return;if(EST_ATQV.includes(k))v.push(N(k));else if(EST_ATQD.includes(k)){const e=k==='asustado'?EM.find(z=>z.k===k):null;x.push(N(k)+(e&&e.f?' (si ve a '+e.f+')':''))}});
 const ag=(estF(f)||[]).find(e=>e&&e.k==='agarrado');if(ag&&String(ag.c)!==String(cmbIdDe(o)))x.push('te agarra otro');
 su.forEach(k=>{if(vy&&k==='invisible'||vm&&k==='cegado')return;if(['aturdido','cegado','paralizado','petrificado','inconsciente','apresado'].includes(k))v.push('objetivo '+N(k).toLowerCase());else if(k==='invisible')x.push('objetivo invisible');
  if(k==='derribado'||k==='inconsciente')(d<=5?v:x).push('objetivo derribado')});
 if(f.tipo==='pj'&&(ATPJ[f.jugador]||{}).gp&&agarradas(f).some(g=>g.id===o.id))v.push('lo tenés agarrado (Agarrador)');
 efMotivos(f,o,v,x);raMotivos(f,o,v,x);
 if(w.fue)efV(f).forEach(z=>{if(z.ef.dd&&(z.ef.cm||{}).fue==='d')x.push(z.n+' (ataque con Fuerza)')});   // rayo y aliento debilitador
 return{d,av,md:v.length&&!x.length?'v':x.length&&!v.length?'d':'n',por:v.map(s=>'⬆ '+s).concat(x.map(s=>'⬇ '+s)).join(' · '),cr:d<=5&&su.some(k=>k==='paralizado'||k==='inconsciente')}}
/* ---------- rasgos y golpes de las criaturas (acciones.js): lo que cambia su ataque y lo que dejan al pegar ---------- */
const raD=f=>{const c=f&&(f.tipo!=='pj'||fsDe(f))&&crd(f);return c?ACCN.rasgos(c.d):{au:[]}};
const raSano=g=>!esMuerta(g)&&!(estF(g)||[]).some(z=>['incapacitado','aturdido','inconsciente','paralizado','petrificado'].includes(typeof z==='string'?z:z&&z.k));
function raMotivos(f,o,v,x){const R=f.tipo==='pj'&&!fsDe(f)?{au:[],man:rgDe(f).man&&'Tácticas de manada'}:raD(f),Q=raD(o),am=g=>g.id!==f.id&&!znF(g)&&(g.tipo==='criatura')===(f.tipo==='criatura')&&raSano(g),hp=modo==='dm'?hpDe(o):null,hf=hpDe(f);
 if(R.man&&S.fichas.some(g=>g.id!==o.id&&am(g)&&atPies(g,o)<=5))v.push(R.man);
 if(R.fre&&hp&&hp.hp!=null&&hp.hp<hp.max)v.push(R.fre);
 if(R.mal&&hf&&hf.hp!=null&&hf.hp*2<=hf.max)v.push(R.mal);
 if(S.fichas.some(g=>(g.id===f.id||am(g))&&raD(g).aut&&raSano(g)&&(g.id===f.id||atPies(g,f)<=10)))v.push('Aura de autoridad');
 if(Q.bor&&raSano(o))x.push(Q.bor+' de '+o.nombre)}
// 🩹 lo que deja al pegar, además del daño: [{k, t texto, on viene marcado, h lo hace}]
const RIC=new Map();
function riDe(f,n){const d=f&&(f.tipo!=='pj'||fsDe(f))&&(crd(f)||{}).d;if(!d||!n)return null;const q=s=>sinTil(s).replace(/\s*\(.*$/,'').trim(),e=['acciones','adicionales','reacciones','legendarias','rasgos'].flatMap(g=>Array.isArray(d[g])?d[g]:[]).find(e=>e&&q(e.n)===q(n));if(!e)return null;
 if(!RIC.has(e.t))RIC.set(e.t,ACCN.golpe(e.t));return RIC.get(e.t)}
const riDur=d=>d?' <small>hasta el '+(d.t==='ini'?'principio':'final')+' de '+(d.o==='q'?'su':'el')+' próximo turno'+(d.o==='q'?'':' del objetivo')+'</small>':'';
function riL(f,o,n){const R=riDe(f,n),L=[];if(!R||!o||!S.cmb)return L;const ta=o.talla||3,du=d=>d&&durOk()?{t:d.t,o:cmbIdDe(d.o==='q'?f:o)}:null,ex=k=>k==='agarrado'||k==='apresado'&&R.es.some(z=>z.k==='agarrado')?{c:cmbIdDe(f),f:f.nombre}:null,po=(k,d)=>estPoner([o],k,null,du(d),ex(k)),inm=k=>{const r=CSRX.find(z=>z[0]===k),d=o.tipo!=='pj'&&(crd(o)||{}).d;return !!(d&&r&&r[1].test(sinTil(d.inmE)))};
 R.es.forEach(z=>{if(ta<=z.t)L.push({k:'e'+z.k,t:ETK[z.k].ic+' '+ETK[z.k].n+riDur(z.d)+(z.si?' <small>('+esc(z.si)+')</small>':'')+(inm(z.k)?' <small>(es inmune)</small>':''),on:!z.si&&!inm(z.k),h:()=>po(z.k,z.d),r:ETK[z.k].ic+' '+ETK[z.k].n})});
 if(R.rnd)L.push({k:'rnd',t:'🎲 Un estado al azar: '+R.rnd.map(k=>ETK[k].n).join(', ')+riDur(R.d),on:true,h:async()=>{const k=R.rnd[cjAzar(R.rnd.length)-1];await po(k,R.d);return '🎲 '+ETK[k].ic+' '+ETK[k].n}});
 if(R.emp&&ta<=R.emp.t&&ZN_OK)L.push({k:'emp',t:(R.emp.h?'🪝 Lo atrae ':'🫸 Lo empuja ')+valTxt(R.emp.n)+(R.emp.dos?' <small>(si preferís alejarlo, movelo a mano)</small>':''),on:!R.emp.si,r:R.emp.h?'🪝':'🫸',h:async()=>{const r=await sb.rpc('empuje_abrir',{p_fa:f.id,p_fo:o.id,p_n:n,p_pies:R.emp.n,p_hacia:!!R.emp.h,p_max:R.emp.t});if(r.error)avisoAt(r.error.message);else if(r.data!=null){try{rtPing('tablero')}catch(z){}ver(true)}}});
 if(R.ef&&zn4())L.push({k:'ef',t:'🌟 '+esc(efTxtL(R.ef,f))+riDur(R.d),on:true,r:'🌟',h:async()=>{const r=await efPone(f.id,n,{d:R.d},R.ef,[o.id],false);if(r.err)avisoAt(r.err);try{rtPing('tablero')}catch(z){}ver(true)}});
 if(R.vam)L.push({k:'vam',t:'🩸 Recupera '+(R.vam===1?'el daño que hizo':'la mitad del daño'),on:true,h:async d=>{const m=Math.floor(d*R.vam);if(m>0)await vidaAplicar([{f,d:m}]);return '🩸 +'+m}});
 if(R.mx)L.push({k:'mx',t:'🩸 Le baja la vida máxima '+(R.mx.k?'lo que reciba de '+tdN(R.mx.k):'lo mismo que el daño'),on:true,h:async(d,i)=>{const m=mxDe(R.mx,o,d,i);return m==null?mxMano(o):m>0?mxBaja(o,m,f.id):''}});
 if(R.tmp)L.push({k:'tmp',t:'🛡 Gana ese daño como PG temporales <small>(anotalos: una criatura no tiene dónde guardarlos)</small>',on:true,h:async d=>'🛡 '+d+' temporales para '+f.nombre});
 return L}
function riH(f,o,n){const L=riL(f,o,n),R=riDe(f,n);if(!L.length&&!(R&&R.nota.length))return'';return L.map(x=>'<label class="atSv"><input type="checkbox" data-atri="'+x.k+'"'+((AT.ri||{})[x.k]??x.on?' checked':'')+'> '+x.t+'</label>').join('')+(R&&R.nota.length?'<small>📖 '+esc(R.nota.join(' '))+'</small>':'')}
async function riPone(f,o,n,d,si,inf){let t='';for(const x of riL(f,o,n)){if(!((si||{})[x.k]??x.on))continue;while(VIDA_YA)await new Promise(z=>setTimeout(z,120));const r=await x.h(d,inf);if(r||x.r)t+=' · '+(r||x.r)}return t}
/* 🩸 vida máxima reducida (setup_vidamax.sql): Consumir vida, Golpe del gólem, Mordisco del engendro. mx = {k tipo que cuenta ('' todo), cur} lo lee acciones.js (golpe().mx, lee.mxv).
   MXV = daño de un ataque que espera su salvación ('quien|acción|objetivo' → cuánto bajaría) · MXM = fichas que se quedaron sin vida máxima y esperan que el DM diga si mueren */
var MXV={},MXM=new Set();try{MXV=JSON.parse(localStorage.getItem('valdoriaMxv')||'{}')||{}}catch(e){}
const mxK=(fa,n,fo)=>[fa,cjNorm(n).slice(0,40),fo].join('|'),mxGuarda=()=>{const K=Object.keys(MXV);K.slice(0,-40).forEach(k=>delete MXV[k]);try{localStorage.setItem('valdoriaMxv',JSON.stringify(MXV))}catch(e){}};
// cuánto baja de un daño ya descontado (n). i = {ti, tot, tir, cr} de la tirada; null = no se puede separar
function mxDe(mx,o,n,i){if(!mx.k)return n;const r=i&&rdDano(o,i.ti,i.tot,i.tir,i.cr);if(!r||!r.p)return null;const q=r.p[mx.k]|0;return r.n>0?Math.min(n,Math.floor(q*n/r.n)):0}
function mxMano(o){avisoMapa('🩸 '+o.nombre+' también pierde vida máxima, pero no sé cuánta: ponela en ❤ Vida › 🩸 Vida máx.');return'🩸 vida máxima a mano'}
async function mxBaja(o,n,fa){while(VIDA_YA)await new Promise(z=>setTimeout(z,120));let r;try{r=await sb.rpc('vida_max_baja',{p_ficha:o.id,p_n:n,p_fa:fa||null})}catch(e){r={error:e}}
 if(r.error){avisoMapa('⚠ La vida máxima no bajó: '+(r.error.code==='PGRST202'?'falta correr el SQL de vida máxima':r.error.message||r.error));return''}
 const d=r.data||{};if(d.mu)MXM.add(o.id);try{rtPing('combate');rtPing('tablero')}catch(e){}EXSIG='';await vidaCargar(true);VIDASIG='';pintarVida();efMira();if(d.mu)pintarAtOv();
 return'🩸 vida máxima −'+n+' (queda en '+(d.mu?0:d.mx)+')'}
// la acción con salvación que abrió ese cartel, si baja la vida máxima
const mxAc=v=>{const f=ficha(v.fa),e=f&&acDe(f).find(e=>e.lee.mxv&&cjNorm(e.n).slice(0,40)===cjNorm(v.n));return e||null};
// después de ✔ Aplicar: L = [{o fila que falló, n lo que se le descontó}]
async function csMx(v,L){const e=mxAc(v);if(!e||!L.length)return;const mx=e.lee.mxv,fa=ficha(v.fa),T=[];let cu=0;
 for(const x of L){const o=ficha(x.o.f);if(!o||esMuerta(o)||!hpDe(o))continue;let m;
  if(e.atq){const k=mxK(v.fa,v.n,o.id);m=MXV[k];delete MXV[k];mxGuarda()}else m=mxDe(mx,o,x.n,{ti:v.dt,tot:v.tot,tir:v.tir});
  if(m==null){mxMano(o);continue}if(m>0){const t=await mxBaja(o,m,v.fa);if(t){T.push(o.nombre+': '+t);cu+=m}}}
 if(mx.cur&&cu&&fa&&hpDe(fa)&&!esMuerta(fa)){while(VIDA_YA)await new Promise(z=>setTimeout(z,120));await vidaAplicar([{f:fa,d:cu}]);T.push('💚 '+fa.nombre+' +'+cu)}
 if(T.length)avisoMapa(T.join(' · '))}
const mxLista=()=>{if(!S.cmb)MXM.clear();return[...MXM].map(ficha).filter(f=>f&&!esMuerta(f))};
const mxHtml=L=>L.map(f=>'<div class="trE"><div>🩸 <b>'+esc(f.nombre)+'</b> se quedó sin vida máxima. ¿Muere?</div><div class="atM"><button type="button" class="atT" data-ao="mm" data-id="'+esc(f.id)+'"'+(AT_YA?' disabled':'')+'>💀 Muere</button><button type="button" data-ao="mn" data-id="'+esc(f.id)+'"'+(AT_YA?' disabled':'')+'>No, queda con 1</button></div></div>').join('');
async function mxMuere(f){await vidaCargar(true);const v=hpDe(f);if(!v)return;const n=(v.hp|0)+(v.tmp|0);if(n>0)await vidaAplicar([{f,d:-n}]);
 if(f.tipo==='pj'){const r=await sb.rpc('muerte_poner',{p_pj:f.jugador,p_ok:0,p_fail:3});if(r.error)avisoMapa('⚠ '+r.error.message);await vidaCargar(true);VIDASIG='';pintarVida()}}
/* ♻ y 🔥 lo que le pasa solo en su turno: se regenera o lastima a los que tiene cerca. Lo hecho se anota en conj_usos 'rt|nombre' = ronda */
function raTurno(){const f=modo==='dm'&&S.cmb&&S.cmb.tipo!=='pj'?turnoF():null,c=f&&combDe(f);if(!c||c.id!=S.cmb.id)return[];const R=raD(f),u=c.conj_usos||{},ya=n=>+u['rt|'+n]===S.cmb.ronda,L=[];
 if(R.reg&&!ya(R.reg.n)&&c.hp<c.hp_max&&(c.hp>0||levDe(f)||!(u.cae||/al menos 1/i.test(R.reg.x)))&&!efV(f).some(z=>z.ef.nc))L.push({f,c,n:R.reg.n,g:R.reg.g,x:R.reg.x,no:srgDe(c,R),lv:levDe(f)});
 if(c.hp>0)R.au.forEach(a=>{if(ya(a.n))return;const T=abAlc({f:f.id,r:a.L,l:'t'}).filter(g=>g!==f&&!znF(g)&&cmbIdDe(g)!=null);if(T.length)L.push({f,c,n:a.n,a,T})});return L}
const raHtml=()=>raTurno().map(x=>x.lv?'<div class="cmbRec">⏳ <b>'+esc(x.f.nombre)+'</b> está en 0 PG. '+(x.no?'🔥 Recibió '+esc(x.no)+': no se regenera y muere.':'«'+esc(x.n)+'»: se levanta con '+x.g+' PG.')+(x.no?'':' <small title="'+esc(x.x)+'">(fijate si algo se lo impide)</small>')+' <button type="button" data-rt="si" data-n="'+esc(x.n)+'"'+(AC_YA?' disabled':'')+'>♻ Se levanta</button> <button type="button" data-rt="mu" data-n="'+esc(x.n)+'"'+(AC_YA?' disabled':'')+'>💀 Muere</button></div>':'<div class="cmbRec">'+(x.a?'🔥 '+esc(x.n)+(x.a.w==='f'?' (al terminar)':'')+': '+esc(x.a.g)+' '+esc(x.a.t)+' a '+esc(x.T.map(g=>g.nombre).join(', ')):'♻ '+esc(x.n)+': recupera '+x.g+' PG'+(x.no?' <b class="no">(recibió '+esc(x.no)+': este turno no)</b>':/fuego|[aá]cido|radiante|necr[oó]tico/i.test(x.x)?' <small title="'+esc(x.x)+'">(fijate si algo se lo impide)</small>':''))+' <button type="button" data-rt="si" data-n="'+esc(x.n)+'"'+(AC_YA?' disabled':'')+'>'+(x.a?'🔥 Lastimar':'♻ Recuperar')+'</button> <button type="button" data-rt="no" data-n="'+esc(x.n)+'"'+(AC_YA?' disabled':'')+'>Ahora no</button></div>').join('');
async function raHacer(n,on,mu){const x=raTurno().find(z=>z.n===n);if(!x||AC_YA)return;AC_YA=true;pintarCmb();
 try{if(on&&x.a){const p=cjExpr(x.a.g),r=await sb.rpc('conjuro_dar',{p:{fa:x.f.id,n:x.n.slice(0,40),k:'dano',dd:p.d,dm:p.m,dt:x.a.t,obj:x.T.slice(0,20).map(g=>({id:g.id})),ok:true}});if(r.error){avisoMapa('⚠ '+r.error.message);return}geCargar()}
  else if(on){while(VIDA_YA)await new Promise(z=>setTimeout(z,120));await vidaAplicar([{f:x.f,d:x.g}])}
  await acUsos(x.c,u=>{u['rt|'+n]=S.cmb.ronda;if(!x.a)delete u.srg;if(mu)u.cae={...(u.cae||{}),k:'x'}});if(x.lv){VIDASIG='';await vidaCargar(true);pintarFichas()}if(mu)avisoMapa('💀 '+x.f.nombre+' muere: pasá el turno.');else if(on)avisoMapa(x.lv?'♻ '+x.f.nombre+' se levanta con '+x.g+' PG.':x.a?'🔥 '+n+': confirmá el daño en el cartel.':'♻ '+x.f.nombre+' recuperó '+x.g+' PG.')}finally{AC_YA=false;pintarCmb()}}
/* ---------- 🗡 rasgos del pícaro y cuchillas psíquicas (sin SQL) ----------
   Qué tiene cada uno lo lee la Ficha y lo guarda en cmbEq.rg (rgLee de ficha.html): fur dados · ga CD (gx efectos) · pun · fg. Las cuchillas vienen como armas (rg 'cu1' y 'cu2').
   El furtivo se decide al tirar el daño: R.fur = {n, ok, por} y R.fsi = se suma. FURT = en qué turno ya se usó (una vez por TURNO, también en los ajenos).
   Lo elegido le llega al DM pegado al tipo de daño: "psíquico [f3 env]" (gaLee lo separa). La salvación de Golpe astuto se abre cuando descuenta. */
const PUN='Puntería firme',GA={env:{n:'Envenenar',ic:'🤢',sc:'con',es:'envenenado',er:10,rp:true,t:'Constitución o Envenenado 1 minuto. Hacen falta útiles de envenenador.'},der:{n:'Derribar',ic:'🦵',sc:'des',es:'derribado',er:null,rp:false,t:'Destreza o queda Derribado. Hasta tamaño Grande.'},atu:{n:'Golpe aturdidor',ic:'💫',sc:'con',es:'aturdido',er:1,rp:false,t:''},maf:{n:'Mano de aflicción',ic:'🖤'},gag:{n:'Golpear y agarrar',ic:'✊'},emj:{n:'Empujón',ic:'🫸'},cue:{n:'Cuernos de embestida',ic:'🐂',sc:'fue'},fld:{n:'Floritura defensiva',ic:'🛡',v:1},flc:{n:'Floritura cortante',ic:'⚔',v:1},flm:{n:'Floritura móvil',ic:'🏃'},ret:{n:'Retirada',ic:'🏃',t:'Si pega, te movés hasta la mitad de tu velocidad sin provocar ataques de oportunidad.'}};
var FURT='';try{FURT=localStorage.getItem('valdoriaFurT')||''}catch(e){}
const enSuTurno=f=>{const t=S.cmb&&turnoF();return !!t&&!!f&&t.id===f.id},rgPJ=f=>f&&f.tipo==='pj'&&((ATPJ[f.jugador]||{}).eq||{}).rg||{},
 rgDe=f=>{const z=fsDe(f),g=rgPJ(f);if(!z)return g;const m=ACCN.rasgos(z.d).mul;return{...(g.dr?{dr:g.dr}:{}),...(g.es?{es:g.es}:{}),...(m&&m.n>1?{at:m.n}:{})}},   // transformada pelea con lo de la bestia
 furK=f=>S.cmb.ronda+'|'+S.cmb.id+'|'+f.id,iniDe=f=>INI.d&&INI.d.l.find(z=>z.f===f.id||f.tipo==='pj'&&z.t==='pj'&&z.j===f.jugador)||null,
 cu2Ok=f=>{const x=enSuTurno(f)&&iniDe(f);return !!(x&&x.acc&&x.acc.a)};
// ¿corresponde el furtivo? md = cómo tira (n, v, d). Por = el motivo, para que se vea
function furDe(f,o,w,md){const n=+rgDe(f).fur||0;if(!n||!o||!w)return null;if(!w.su)return{n,ok:false,por:'pide un arma sutil o a distancia'};
 if(md==='d')return{n,ok:false,por:'tirás con desventaja'};if(md==='v')return{n,ok:true,por:'tenés ventaja'};
 const a=S.fichas.find(g=>g.id!==f.id&&g.id!==o.id&&!znF(g)&&(g.tipo==='criatura')===(f.tipo==='criatura')&&!fichaTapada(g)&&!esCaido(g)&&raSano(g)&&atPies(g,o)<=5);
 return a?{n,ok:true,por:a.nombre+' está al lado'}:{n,ok:false,por:'no tenés ventaja ni un aliado al lado del objetivo'}}
const furPre=(f,o,w,md)=>{const z=furDe(f,o,w,md);return !z?'':'<br><small>🗡 Ataque furtivo '+z.n+'d6: '+(z.ok?FURT===furK(f)?'ya lo usaste en este turno':'<b class="ok">va</b>, '+esc(z.por):esc(z.por))+'</small>'};
const furEx=R=>(R.ex||[]).concat(exDados(R),R.fsi&&R.fur.n>(R.ga||[]).length?[{x:(R.fur.n-(R.ga||[]).length)+'d6',t:'',n:'Ataque furtivo'}]:[]);
function furHtml2(f,o,R){const z=R.fur,rg=rgDe(f);if(!z)return'';const ya=FURT===furK(f);
 return '<label class="atSv"><input type="checkbox" data-atfur="1"'+(R.fsi?' checked':'')+'> 🗡 Ataque furtivo <b>+'+z.n+'d6</b> <small>('+esc(ya?'ya lo usaste en este turno: tildalo si aquel ataque falló':z.por)+')</small></label>'+
  (R.fsi&&rg.ga?'<div class="atM"><small>Golpe astuto, −1d6 cada uno:</small>'+Object.entries(GA).filter(([k])=>k==='env'||k==='der'||k==='ret'&&PK_OK===true&&modo==='jug'&&enSuTurno(f)).map(([k,g])=>'<button type="button" data-at="ga" data-k="'+k+'" title="'+g.t+'" class="'+((R.ga||[]).includes(k)?'on':'')+'"'+(k==='der'&&(o.talla||3)>4?' disabled':'')+'>'+g.ic+' '+g.n+'</button>').join('')+'</div>'+(R.ga||[]).map(k=>'<small>'+GA[k].ic+(GA[k].sc?' CD '+rg.ga:'')+' '+GA[k].t+'</small>').join('<br>'):'')}
const gaMarca=R=>{const K=(R.fsi?R.ga||[]:[]).concat(exK(R).filter(k=>k!=='sal').map(k=>k==='flc'?'flc:'+R.xs.flc:k));return R.fsi||K.length?' [f'+(R.fsi?R.fur.n-(R.ga||[]).length:0)+K.map(k=>' '+k).join('')+']':''};
const gaK=k=>String(k).split(':')[0];
function gaLee(e){const m=/ \[f(\d+)((?: [\w:.-]+)*)\]$/.exec(e.ti||'');if(m){e.fu=+m[1];e.ga=m[2].trim().split(' ').filter(k=>GA[gaK(k)]);e.ti=e.ti.slice(0,m.index)}return e}
const gaTxt=e=>{if(e.fu==null)return'';const A=e.ga.filter(k=>['env','der','ret'].includes(k)),B=e.ga.filter(k=>!A.includes(k)),g=rgDe(ficha(e.fa)),N=exDado(e.tir,g.fl),q={atu:'salva Constitución CD '+(g.atu||'?')+' o queda Aturdido',maf:'daño necrótico de más',gag:'se abre la salvación para agarrarlo',emj:'lo puede empujar 5 pies',cue:'salva Fuerza CD '+(g.cue||'?')+' o lo empuja 10 pies',fld:'+'+N+' a su CA hasta su próximo turno',flm:'lo puede empujar hasta '+valTxt(5+N)+', y con su Reacción moverse al lado (movelo vos)'};
 return(e.fu||A.length?gaTxt0({...e,ga:A}):'')+(B.length?'<div><small>'+B.map(k=>{const z=gaK(k),o=z==='flc'&&ficha(k.slice(4));return GA[z].ic+' '+GA[z].n+': '+(z==='flc'?'también '+N+' a '+esc(o?o.nombre:'otro al lado'):q[z])}).join('<br>')+'</small></div>':'')};
const gaTxt0=e=>'<div><small>🗡 Con Ataque furtivo ('+e.fu+'d6)'+(e.ga.length?' y Golpe astuto: al descontar, '+e.ga.map(k=>GA[k].ic+' '+GA[k].n+(GA[k].sc?' (salva '+CJNOM[GA[k].sc]+')':' (se mueve sin provocar)')).join(' y '):'')+'</small></div>';
async function gaLanza(f,o,L,tir){if(!f||!o)return'';let t='';const mu=esMuerta(o)||(v=>o.tipo!=='pj'&&v&&v.hp<=0)(hpDe(o));for(const x of L||[]){const k=gaK(x),g=GA[k];let r;if(!g||mu&&!g.v)continue;
  if(!g.sc){t+=await exHace(f,o,k,x,tir);continue}
  const pr=k==='atu'||k==='cue';try{r=await sb.rpc('conjuro_lanzar',{p:{fa:f.id,n:pr?g.n:'Golpe astuto: '+g.n,sc:g.sc,cd:+(pr?rgDe(f)[k]:rgDe(f).ga)||null,cdx:1,dd:{},dm:0,dt:'',mi:false,es:g.es,er:g.er,rp:g.rp&&SALVA.ok===true,cn:false,obj:[o.id]}})}catch(e){r={error:e}}
  if(r.error)avisoAt((pr?g.n:'Golpe astuto')+': '+(r.error.message||r.error));else{t+=' · '+g.ic+' salva contra '+g.n;csPing();csCargar()}}return t}
/* 💪 rasgos con botón (rasgos.js): lo que ese archivo necesita del Tablero */
RASGOS.ctx={yo:()=>S.yo,ficha:()=>miPJ(),rg:f=>rgDe(f),turno:()=>S.cmb?furK(miPJ()||{id:''}):'',mio:()=>mtOn()&&mtMio()&&miAct()===miPJ(),enCombate:()=>mtOn(),acc:()=>(mtYo()||{}).acc,falta:e=>faltaFn(e),aviso:t=>avisoMapa(t),pies:n=>valTxt(n),modo:f=>corModo(f),espacio:n=>cjSlotNv(n),
 marcar:async(k,on)=>{const x=mtYo();if(x&&!!(x.acc&&x.acc[k])!==on)await accMarcar(x.c,k)},
 pintar(){pintarRas();if(AT)pintarMenu();mtPintar()},
 refrescar(){pintarRas();pintarMenu();mtPintar();pintarCmb();ver(true)},
 ping(){try{rtPing('combate');rtPing('tablero')}catch(e){}iniCargar(true)},
 cerca:()=>{const f=miPJ();return S.fichas.filter(g=>g.tipo!=='criatura'&&!znF(g)&&(g.id===f.id||!fichaTapada(g)&&atPies(f,g)<=5)).map(g=>({id:g.id,n:g.id===f.id?'🙋 A mí':g.nombre}))},
 corrio:()=>!!(MVI&&MVI.r),est:()=>estDe(miPJ()),efectos:()=>efCargar(),forma:()=>fsDe(miPJ()),texto:t=>uni(t),
 async golpear(rk,rw){const p=miPJ(),o=ficha(AT?AT.o:MEF),ob=o&&o.id!==p.id&&!fichaTapada(o)?o.id:null;if(MTK)mtCerrar();if(!AT){if(SBK)sbCerrar();if(REG_ON)$('bReg').click();await atAbrir(p.id,ob)}if(!AT)return;
  const L=atLista(p),i=rk&&rk!=='puno'?L.findIndex(w=>RASGOS.sirve(rk,rw,w)):L.findIndex(w=>w.u);if(rk==='hen')AT.o=null;AT.res=null;AT.ri=null;AT.man=AT.cob=null;AT.i=i<0?Math.max(0,L.findIndex(RASGOS.puno)):i;pintarMenu();mtPintar()}};
var RASM=0;function rasMira(){const p=ATPJ[S.yo];if(!S.yo||p&&Date.now()-p.t<60000||Date.now()-RASM<6000)return;RASM=Date.now();atCargarPJ([S.yo],true).then(mtPintar).catch(()=>{})}   // la barra necesita saber qué rasgos tiene
function pintarRas(){const b=$('rasBox');if(!b)return;b.hidden=MTK!=='ras';if(MTK!=='ras')return;const h=RASGOS.html();if(b._h!==h){b._h=h;b.innerHTML=h}}
$('rasBox').addEventListener('click',e=>{const b=e.target.closest('[data-ras]');if(b&&!b.disabled)RASGOS.ir(b.dataset.ras)});
/* 💥 extras al pegar: se eligen al tirar el daño (R.xs = {clave: true, o la ficha elegida}); lo que cuestan se gasta recién cuando el DM confirma que pegó.
   Viajan al DM en la marca del tipo de daño (gaMarca/gaLee) y se hacen al descontar (gaLanza/exHace). El límite "una vez por turno" lo lleva RASGOS.us() */
const exK=R=>Object.keys(R.xs||{}).filter(k=>R.xs[k]),exDado=(tir,c)=>{const g=c&&(tir||[]).find(z=>z.c===c);return g?g.v[g.v.length-1]|0:0};   // el dado de más es el último de su tipo
const exDados=R=>{const X=R.xs||{},g=rgDe(ficha(AT&&AT.f)),L=[];if(X.maf)L.push({x:'1d'+(g.md||6)+(g.mm>0?'+'+g.mm:''),t:'necrótico',n:GA.maf.n});['fld','flc','flm'].forEach(k=>{if(X[k])L.push({x:'1d'+g.fl,t:'',n:GA[k].n})});return L};
const exCerca=(f,o)=>S.fichas.filter(g=>g.id!==f.id&&g.id!==o.id&&!znF(g)&&(g.tipo==='criatura')!==(f.tipo==='criatura')&&!fichaTapada(g)&&!esMuerta(g)&&!esCaido(g)&&atPies(f,g)<=5);
const EXC={atu:'ki',maf:'ki',fld:'bi',flc:'bi',flm:'bi',cue:'b'},exG=k=>/^fl/.test(k)?'fl':k;   // qué gasta cada uno · las tres florituras comparten el límite
function exLista(f,o,R){const g=rgDe(f),w=R.w,jug=modo==='jug',mio=jug?RASGOS.ctx.mio():enSuTurno(f),me=!!w.al&&w.al.me>0&&atPies(f,o)<=Math.max(5,w.al.me),pu=RASGOS.puno(w),ta=(o.talla||3)<=(f.talla||3)+1,L=[],b=((iniDe(f)||{}).acc||{}).b,P=(k,t)=>L.push({k,t});
 if(w.ic)return g.sal&&!pu?[{k:'sal',t:'tira dos veces y vale la mejor'}]:[];
 if(g.atu&&(me||pu))P('atu','salva CD '+g.atu+' o queda Aturdido');
 if(g.mm!=null&&pu)P('maf','+1d'+(g.md||6)+' + '+g.mm+' necrótico');
 if(g.ap&&pu&&mio&&!R.rx&&ta&&!(estF(o)||[]).some(z=>z&&z.k==='agarrado'))P('gag','además intentás agarrarlo');
 if(g.mt&&pu&&mio&&!R.rx)P('emj','lo empujás 5 pies');
 if(g.fl&&mio&&!pu&&!R.rx){P('fld','+1d'+g.fl+' de daño y a tu CA');if(exCerca(f,o).length)P('flc','+1d'+g.fl+' y lo mismo a otro a tu lado');P('flm','+1d'+g.fl+' y lo empujás')}
 if(g.cue&&me&&mio&&!R.rx&&ta&&!b)P('cue','salva Fuerza CD '+g.cue+' o lo empujás 10 pies');
 if(g.sal&&!pu)P('sal','tira dos veces y vale la mejor');return L}
function exHtml(f,o,R){const L=exLista(f,o,R);if(!L.length)return'';const jug=modo==='jug',us=jug?RASGOS.us():{},X=R.xs||{},n=q=>jug?RASGOS.tiene(q):99,ki=n('ki'),bi=n('bi');if(jug&&ki===null&&L.some(x=>EXC[x.k]==='ki'||EXC[x.k]==='bi'))RASGOS.cargar(true).then(()=>pintarMenu());
 const gki=['atu','maf'].filter(k=>X[k]).length;
 return L.map(x=>{const c=EXC[x.k],g=GA[x.k]||{ic:'🎲',n:'Atacante salvaje'},ya=us[exG(x.k)],no=ya||c==='ki'&&!X[x.k]&&!((ki|0)>gki)||c==='bi'&&!bi;
  return'<label class="atSv"><input type="checkbox" data-atx="'+x.k+'"'+(X[x.k]?' checked':'')+(no?' disabled':'')+'> '+g.ic+' '+g.n+' <small>('+x.t+(ya?' · ya lo usaste en este turno':no?' · no te quedan '+(c==='bi'?'inspiraciones':'puntos'):!jug?'':c==='ki'?' · 1 punto si pega':c==='bi'?' · 1 inspiración si pega':c==='b'?' · tu adicional si pega':'')+')</small></label>'+
   (x.k==='flc'&&X.flc&&exCerca(f,o).length>1?'<div class="atM">'+exCerca(f,o).map(z=>'<button type="button" data-at="flc" data-k="'+esc(z.id)+'" class="'+(X.flc===z.id?'on':'')+'">'+esc(z.nombre)+'</button>').join('')+'</div>':'')}).join('')}
function exPone(k,on){const R=AT&&AT.res;if(!R)return;const X=R.xs=R.xs||{};if(!on){delete X[k];return}if(exG(k)==='fl')['fld','flc','flm'].forEach(z=>delete X[z]);X[k]=k==='flc'?exCerca(ficha(AT.f),ficha(R.o))[0].id:true}
async function exEmp(f,o,n,pies,mx){let r;try{r=await sb.rpc('empuje_abrir',{p_fa:f.id,p_fo:o.id,p_n:n,p_pies:pies,p_hacia:false,p_max:mx||6})}catch(e){r={error:e}}if(r.error){avisoAt(n+': '+(r.error.message||r.error));return''}if(r.data==null)return'';try{rtPing('tablero')}catch(e){}ver(true);return' · 🫸'}
// lo que hace cada extra cuando quien dirige descuenta el golpe
async function exHace(f,o,k,x,tir){const N=exDado(tir,rgDe(f).fl),g=GA[k];
 if(k==='gag'){const r=await sb.rpc('maniobra_pedir',{p_fa:f.id,p_fo:o.id,p_t:'agarrar'});if(r.error)avisoAt(g.n+': '+r.error.message);else{mnPing();mnCargar(true);return' · ✊ salva o queda agarrado'}}
 if(k==='emj')return exEmp(f,o,'Matón de taberna',5);
 if(k==='flm')return exEmp(f,o,g.n,Math.floor((5+N)/5)*5);
 if(k==='fld'&&N){const r=EX_OK?await efPone(f.id,g.n,{d:{t:'ini',o:'q'}},{ca:N},[f.id]):{err:''};if(r.err)avisoAt(r.err);EXK=null;efCargar();return' · 🛡 +'+N+' CA'}
 if(k==='flc'&&N){const z=ficha(x.slice(4)),w=atArmas(f).find(w=>w.fl!==0&&!w.u)||{};if(!z){avisoAt(g.n+': no encuentro al otro, descontale '+N+' a mano.');return''}while(VIDA_YA)await new Promise(q=>setTimeout(q,120));await vidaAplicar([{f:z,d:-rdDano(z,rdTipo(w),N,null,false).n}]);return' · ⚔ '+N+' a '+z.nombre}
 return''}
// los que fallaron contra Cuernos de embestida: los empuja hasta 10 pies
async function cueCierra(f,L){if(f)for(const o of L){const g=ficha(o.f);if(g&&!o.ok)await exEmp(f,g,GA.cue.n,10)}}
// lo que falta después de aplicar: Aturdido dura hasta el turno del monje; si salvó, queda a media velocidad y el próximo ataque contra él va con ventaja
async function atuCierra(f,L,ev){if(!f)return;for(const o of L){const g=ficha(o.f);if(!g||esMuerta(g))continue;if(o.ok){const r=EX_OK?await efPone(f.id,'Golpe aturdidor',{d:{t:'ini',o:'q'}},{vm:'v',una:1},[g.id]):{};if(r.err)avisoAt(r.err);else if(EX_OK)await efPone(f.id,'Media velocidad (aturdidor)',{d:{t:'ini',o:'q'}},{vel:-Math.min(60,Math.ceil((g.vel||30)/10)*5)},[g.id])}else if(csEstV(o,ev))await atEstado(g,'aturdido','ini',f)}EXK=null;efCargar();try{rtPing('tablero')}catch(e){}}
// 🎯 Puntería firme: ventaja en el próximo ataque del turno y velocidad 0. Son dos efectos: la ventaja se gasta al atacar, la quietud no
const punPuesta=f=>efV(f).some(z=>z.n===PUN||z.n==='Apuntando quieto');
function punHtml(f,dis){if(!rgDe(f).pun||!EX_OK||AT.op||!enSuTurno(f)||punPuesta(f))return'';const mo=usado(f)>0,x=iniDe(f),ya=x&&x.acc&&x.acc.b;
 return '<div class="atM"><button type="button" data-at="pun"'+(mo?' disabled':dis)+' title="Acción adicional: ventaja en tu próximo ataque de este turno. Tu velocidad queda en 0">🎯 '+PUN+'</button><small>'+(mo?'No se puede: ya se movió en este turno.':ya?'⚠ La Acción adicional ya está usada.':'Adicional: ventaja, y no te movés más.')+'</small></div>'}
async function punHacer(){const A=AT,f=A&&ficha(A.f);if(!f||A.ocu)return;A.ocu=true;pintarMenu();const d={d:{t:'ini',o:'t'}},r=await efPone(f.id,PUN,d,{am:'v',una:1},[f.id]);
 if(!r.err)await efPone(f.id,'Apuntando quieto',d,{vel:-60},[f.id]);A.ocu=false;
 if(r.err){avisoAt(r.err);pintarMenu();return}
 const x=iniDe(f);if(x&&x.acc&&!x.acc.b)await accMarcar(x.c,'b');A.man=null;EXK=null;await efCargar();try{rtPing('tablero')}catch(e){}ver(true);pintarMenu();avisoMapa('🎯 '+f.nombre+' apunta: su próximo ataque de este turno va con ventaja.')}
// 🏔 Forma grande del goliat, desde 🎒 Usar o Mi ficha (mipj.js). ir() → true si hay que gastar el uso
const fgEf=()=>{const f=miPJ();return f?efV(f).find(z=>z.n==='Forma grande')||null:null};
if(window.MPJ)MPJ.grande={on:()=>!!fgEf(),async ir(){const f=miPJ(),z=fgEf();if(!f){avisoMapa('🏔 Tu ficha no está en el tablero.');return false}if(!EX_OK)return false;
 let r;if(z)try{r=await sb.rpc('efecto_quitar',{p_id:+z.id})}catch(e){r={error:e}}else{const k=await efPone(f.id,'Forma grande',{d:{t:'fin',o:'t',r:100,mn:10}},{tal:1,vel:10,cm:{fue:'v'}},[f.id]);if(k.err)r={error:k.err}}
 if(r&&r.error){avisoMapa('⚠ '+(r.error.message||r.error));return false}
 if(!z&&mtOn()&&mtMio())await accUsar('b');EXK=null;await efCargar();try{rtPing('tablero')}catch(e){}await ver(true);const cq=z?'':choqueTxt(ficha(f.id)||f);avisoMapa(z?'↩ '+f.nombre+' vuelve a su tamaño.':'🏔 '+f.nombre+' creció: tamaño Grande, +10 pies y ventaja en pruebas de Fuerza.'+cq);return !z}};
/* ---------- 🗡 lo que necesita setup_picaro.sql ----------
   PK_OK: null no se sabe, true está. PKM = ataques de este jugador que el DM todavía no cerró [{ev, f, o, on, fk turno del furtivo}]: mis_ataques dice si pegaron.
   Quien dirige descuenta los golpes a un PJ con pj_golpe (vidaAplicar, x.g) para que pueda reaccionar (app.js, GPJ) y acá se entera de lo que contestó. */
var PK_OK=null,PKM=[],PKX=null,PKO=[];   // PKO = los que ya cerró: con 🎵 Inspiración un fallo puede volver a la pantalla del DM
document.addEventListener('valdoria-insp',e=>{const{k,id,r}=e.detail;ver(true);
 if(k==='at'){const p=PKO.find(x=>+x.ev===+id);if(p){PKO=PKO.filter(x=>x!==p);PKM=PKM.concat(p);if(p.fk){FURT=p.fk;try{localStorage.setItem('valdoriaFurT',FURT)}catch(z){}}if(p.xs)RASGOS.uso(p.xs.map(exG),1)}
  if(AT&&AT.res&&+AT.res.ev===+id){AT.res.pg=null;AT.res.t=r.t}pintarMenu();mtPintar()}
 else if(k==='cj')csCargar();else if(k==='tr')trEvCargar();else if(k==='mn')mnCargar();else if(k==='sv')SALVA.cargar();else if(k==='co')concCargar(true);else if(k==='mu')mueCargar(true)});
// ¿ese ataque es cuerpo a cuerpo? (el +CA de Duelista defensivo es solo contra esos)
const pkMe=(f,o,w)=>!!(f&&o&&w)&&(!!w.op||!!w.al&&w.al.me>0&&atPies(f,o)<=Math.max(5,w.al.me));
const pkG=(f,o,w,R)=>{if(!f||!o||o.tipo!=='pj')return null;const me=pkMe(f,o,w),ca=cobCA(atCA(o,me),R.cob|0);return{fa:f.id,na:f.nombre,ar:String(w.n||'').trim(),t:R.t,nat:R.nat,me,...(R.g?{mo:R.g.k,...(R.g.v&&R.g.v.length===2?{ds:R.g.v}:{})}:{}),...(R.cr&&!R.au&&R.mx?{mx:R.mx,da:R.dano}:{}),...(R.cr?{cr:true}:{}),ti:String(R.ti??rdTipo(w)??'').slice(0,60),ca:ca===Infinity?null:ca}};
async function pkVer(){if(PK_OK===false)return;let r;
 if(modo==='dm'){try{r=await sb.rpc('golpes_mios')}catch(e){return false}if(r.error){if(faltaFn(r.error))PK_OK=false;return PK_OK===false}PK_OK=true;const L=Array.isArray(r.data)?r.data:[],mx=Math.max(0,...L.map(x=>+x.id)),N=PKX===null?[]:L.filter(x=>!PKX.has(+x.id));
  PKX=new Set(L.map(x=>+x.id));if(!N.length)return;await vidaCargar(true);for(const x of N)if(x.k==='cai'&&!x.v)await caeLevanta(ficha(x.fo));ver(true);iniCargar(true);
  avisoMapa(N.map(x=>{const o=ficha(x.fo),n=o?o.nombre:'El personaje';if(x.k==='sue')return'🍀 '+n+' usó su suerte: con desventaja sacó '+x.nu+(x.f?' y el golpe falla ('+x.dn+' de daño devuelto). Si le había dejado algo más, sacáselo.':x.v<x.dn?' y ya no es crítico: '+x.dn+' → '+x.v+' de daño.':' y el golpe igual pega.');const N2={esq:'🛡 '+n+' usó Esquiva asombrosa',des:'🛡 '+n+' usó Desviar ataques',agu:'🪨 '+n+' usó Aguante de la piedra',cai:'🪂 '+n+' usó Caída lenta'}[x.k];return N2?N2+': '+x.dn+' → '+x.v+' de daño.':'🛡 '+n+' usó Duelista defensivo: '+(x.v?'el golpe igual pega.':'el golpe falla. Si le había dejado algo más, sacáselo.')}).join(' '));return}
 if(modo!=='jug')return;if(PK_OK===true&&!PKM.length)return;
 try{r=await sb.rpc('mis_ataques')}catch(e){return false}if(r.error){if(faltaFn(r.error))PK_OK=false;return PK_OK===false}PK_OK=true;
 const M=new Map((r.data||[]).map(x=>[+x.id,x])),L=PKM.filter(x=>M.has(+x.ev));if(!L.length)return;PKM=PKM.filter(x=>!M.has(+x.ev));PKO=L.concat(PKO).slice(0,8);let t='';
 L.forEach(x=>{const ok=M.get(+x.ev).ok;if(x.xs){if(ok)RASGOS.cobrar(x.xs.map(k=>EXC[k]).filter(Boolean));else RASGOS.uso(x.xs.map(exG),0)}if(!ok&&x.fk&&FURT===x.fk){FURT='';try{localStorage.setItem('valdoriaFurT','')}catch(e){}t=' El furtivo no se gastó.'}
  if(AT&&AT.res&&+AT.res.ev===+x.ev)AT.res.pg=ok;avisoMapa((ok?'✅ ¡Le pegaste a '+x.on+'!'+(x.ret?' 🏃 Podés alejarte sin que te peguen.':''):'❌ No le pegaste a '+x.on+'.')+t)});
 try{navigator.vibrate&&navigator.vibrate(L.some(x=>M.get(+x.ev).ok)?[60,40,60]:40)}catch(e){}pintarMenu();if(L.some(x=>x.ret))ver(true)}
// 🔥 Reprensión infernal desde "Te pegaron" (app.js): abre ✨ con el conjuro y quien lo lastimó ya elegido
let REPED=new URLSearchParams(location.search).get('rep');
async function repAbrir(fa){for(let i=0;i<25;i++){const o=ficha(fa);if(modo==='jug'&&S.cmb&&miAct()&&o){if(MTK!=='mag'){if(AT)atCerrar();mtAbrir('mag')}if(!CJT.F)cjCargar(true);
   const F=cjFuente(),x=F&&F.lista.find(z=>/repre(n)?sion infernal|hellish rebuke/.test(sinTil(z.e.n)));
   if(x){cjAbrir(x.k);if(!CJT.ob.has(fa))CJT.ob.add(fa);marcarAfec();cjPintar(true);estado('🔥 «'+x.e.n+'» contra '+o.nombre+': tocá Lanzar.');return}}
  await new Promise(z=>setTimeout(z,300))}avisoMapa('No pude abrir Reprensión infernal: lanzala desde ✨ Magia.')}
document.addEventListener('valdoria-rep',e=>{if(modo!=='jug')return;e.preventDefault();repAbrir(e.detail)});
function pkIniciar(){if(REPED&&modo==='jug'){const q=REPED;REPED=null;history.replaceState(null,'','tablero.html');repAbrir(q)}if(TV||modo==='local')return;const oye=puOye(modo==='dm'?'gp':'at',pkVer,{max:()=>PKM.length?12000:150000});pkVer();rtIniciar(modo==='dm'?'golpe':'ataque',oye);setInterval(()=>{if(!puVivo()&&!document.hidden&&S.cmb&&(modo==='dm'||PKM.length))pkVer()},4000);document.addEventListener('valdoria-golpe',()=>{ver(true);iniCargar(true)})}
// las otras maestrías, al descontar: Debilitar, Ralentizar, Empujar (elige quien atacó) y Derribar (salvación)
async function maePone(f,o,w,n){const pon=async(N,ef)=>{const r=await efPone(f.id,N,{d:{t:'ini',o:'q'}},ef,[o.id]);if(r.err){avisoAt(r.err);return''}EXK=null;efCargar();try{rtPing('tablero')}catch(e){}return' · '+N};
 if(w.ma==='sap')return pon('Debilitar',{am:'d',una:1});if(w.ma==='slow')return pon('Ralentizar',{vel:-10});if(w.ma==='push')return(o.talla||3)<=4?exEmp(f,o,'Maestría Empujar',10,4):'';
 if(w.ma==='topple'){let r;try{r=await sb.rpc('conjuro_lanzar',{p:{fa:f.id,n:'Maestría Derribar',sc:'con',cd:w.mcd,cdx:1,dd:{},dm:0,dt:'',mi:false,es:'derribado',er:null,rp:false,cn:false,obj:[o.id]}})}catch(e){r={error:e}}if(r.error)avisoAt(r.error.message||String(r.error));else{csPing();csCargar();return' · 🦵 salva o cae'}}return''}
// Molestar (vex): si pega y lastima, ventaja en SU próximo ataque contra ese enemigo hasta el final de su próximo turno. Lo pone quien dirige al descontar
async function vexPone(f,o,ar,n){if(PK_OK!==true||!EX_OK||!(n>0)||!f||!o||f.tipo!=='pj'||esMuerta(o))return'';const w=atArmas(f).find(w=>w.n===ar);if(!w)return'';if(w.ma&&w.ma!=='vex')return maePone(f,o,w,n);if(w.ma!=='vex')return'';
 const r=await efPone(f.id,'Molestar de '+f.nombre,{d:{t:'fin'}},{vm:'v',una:1,so:1},[o.id]);if(r.err){avisoAt(r.err);return''}EXK=null;efCargar();try{rtPing('tablero')}catch(e){}return' · 🎯 ventaja para su próximo ataque'}
// el ataque extra con la otra arma ligera: gasta la Adicional, salvo con la maestría Mella (sec 2)
const secYa=(f,w)=>{const x=w&&w.sec&&enSuTurno(f)&&iniDe(f);return !!(x&&x.acc&&x.acc.a)};
// ☁ Excursión de las nubes: se elige una casilla libre a la vista, hasta 30 pies (usa el mismo toque que 🔄 Girar)
if(window.MPJ)MPJ.nubes={ir(){const f=miPJ();if(!f){avisoMapa('☁ Tu ficha no está en el tablero.');return}if(S.cmb&&!cmbMio()){avisoMapa('☁ Es una acción adicional: esperá tu turno.');return}
 const ok=znLugares({...f},{a:f.a,b:f.b},6);if(!ok.size){avisoMapa('☁ No hay un lugar libre a la vista.');return}
 if(MPJ.tab()!=='usar')MPJ.cerrar();if(mtK())mtCerrar();if(SBK)sbCerrar();if(REG_ON)$('bReg').click();ZNM=null;GIR={f:f.id,g:f.id,ok,nub:true};dibujarAlcance();avisoMapa('☁ Tocá una casilla naranja para aparecer ahí. Afuera cancela.')}};
async function nubHacer(f,c){dibujarAlcance();let r;try{r=await sb.rpc('conjuro_tele',{p_fa:f.id,p_a:c.a,p_b:c.b,p_pies:30,p_n:'Excursión de las nubes'})}catch(e){r={error:e}}
 if(r.error){const m=r.error.message||String(r.error);avisoMapa('⚠ '+(/No tenés ese conjuro/.test(m)?'El DM tiene que correr el SQL del pícaro.':m));return}
 MPJ.gastarUso();if(mtOn()&&mtMio())await accUsar('b');try{rtPing('tablero')}catch(e){}if(HIST_OK)cargarLog();await ver(true);dibujarAlcance();mtPintar();avisoMapa('☁ '+f.nombre+' apareció en otro lugar.')}
/* ---------- 🛡 cobertura al atacar (solo propone: la confirma o la cambia quien dirige) ----------
   Regla del manual para cuadrículas: desde la esquina que más le conviene a quien ataca, una línea a cada esquina de una celda del objetivo.
   Tapadas por algo macizo (pared, puerta cerrada, objeto o borde de cobertura total, terreno más alto): alguna = media · más de la mitad = 3/4 · todas = total.
   Los objetos y bordes de cobertura media o 3/4 dan la suya si están delante de la mitad o más. Ventana = media. Las criaturas no cuentan.
   Usa solo lo que se ve (nada oculto): al jugador y al DM les da lo mismo. → {n 0-3, q qué la da} */
const COBB=[0,2,5,0],COBT=['Sin cobertura','Cobertura media','Cobertura 3/4','Cobertura total'];
function cobCalc(f,o){const s=S.size,A=huella(f),B=huella(o),kA=new Set(A.map(c=>c.a+','+c.b)),kB=new Set(B.map(c=>c.a+','+c.b)),V=S.forma==='hex'?HED:VSN;
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;A.concat(B).forEach(c=>{const p=centroLocal(c.a,c.b);x0=Math.min(x0,p.x-s);y0=Math.min(y0,p.y-s);x1=Math.max(x1,p.x+s);y1=Math.max(y1,p.y+s)});
 const cerca=(a,b)=>{const p=centroLocal(a,b);return p.x>=x0-s&&p.x<=x1+s&&p.y>=y0-s&&p.y<=y1+s};
 const SG=[],CE=new Map(),vt=new Set(),vk=p=>Math.round(p[0]*8)+','+Math.round(p[1]*8);let base={n:0,q:''};
 const borde=(a,b,l,n,q)=>{const c=centroLocal(a,b),e=esquinas(c.x,c.y,s),p=e[l],r=e[(l+1)%e.length];SG.push({p,r,n,q,t:1e9});if(n===3){vt.add(vk(p));vt.add(vk(r))}};
 S.mu.forEach(m=>{if(cerca(m.a,m.b)&&!(m.t==='puerta'&&m.ab))borde(m.a,m.b,m.l,m.t==='ventana'?1:3,m.t==='ventana'?'ventana':m.t==='puerta'?'puerta cerrada':'pared')});
 S.agr.forEach(g=>{if(g.vis===false)return;
  if(esCob(g.t)){if(cerca(g.a,g.b))for(let l=0,n=nLados();l<n;l++)if((g.l>>l)&1)borde(g.a,g.b,l,g.t==='cob_total'?3:g.t==='cob_34'?2:1,'cobertura marcada')}
  else if(esObj(g)&&(g.c|0)>0)huellaObj(g).forEach(h=>{const k=h.a+','+h.b,n=g.c|0;if(!cerca(h.a,h.b)||kA.has(k))return;
   if(kB.has(k)){if(Math.min(n,2)>base.n)base={n:Math.min(n,2),q:nomObj(g)};return}
   const v=CE.get(k);if(!v||v.n<n)CE.set(k,{a:h.a,b:h.b,n,q:nomObj(g),t:elevDe(h.a,h.b)+(g.h||[0,5,8,1e9][n])})})});
 // terreno: una celda más alta que la línea también tapa
 const suelo=S.agr.filter(g=>g.vis!==false&&(g.t==='altura'||g.t==='profundidad')),za=elevDe(f.a,f.b)+(f.al|0),zo=elevDe(o.a,o.b)+(o.al|0),ha=za+OJO[f.talla||3],ho=zo+OJO[o.talla||3],TE=new Map();
 if(suelo.length){if(za<0||zo<0||suelo.some(g=>g.t==='altura'))for(let a=Math.min(...A.concat(B).map(c=>c.a))-1,a1=Math.max(...A.concat(B).map(c=>c.a))+1;a<=a1;a++)
   for(let b=Math.min(...A.concat(B).map(c=>c.b))-1,b1=Math.max(...A.concat(B).map(c=>c.b))+1;b<=b1;b++){const k=a+','+b;if(kA.has(k)||kB.has(k))continue;const e=elevDe(a,b);if(e>Math.min(ha,ho))TE.set(k,{a,b,n:3,q:'terreno más alto',t:e})}}
 const PO=[];[CE,TE].forEach(M=>M.forEach((v,k)=>{const c=centroLocal(v.a,v.b),e=esquinas(c.x,c.y,s),pc=[c.x,c.y];PO.push({...v,e:e.map(p=>[c.x+(p[0]-c.x)*.96,c.y+(p[1]-c.y)*.96])});
  // las celdas se achican apenas para que una línea al ras no choque: estos tramos cierran la rendija entre dos vecinas y contra una pared
  V.forEach(d=>{const w=M.get((v.a+d[0])+','+(v.b+d[1]));if(w&&(v.a<w.a||v.a===w.a&&v.b<w.b)){const z=centroLocal(w.a,w.b);SG.push({p:pc,r:[z.x,z.y],n:Math.min(v.n,w.n),q:v.q,t:Math.min(v.t,w.t)})}});
  if(v.n===3)e.forEach(p=>{if(vt.has(vk(p)))SG.push({p:pc,r:p,n:3,q:v.q,t:v.t})})}));
 if(!SG.length&&!PO.length)return base;
 const alto=(x,t)=>x.t>=1e9||(x.q!=='terreno más alto'&&za===zo)||x.t>ha+(ho-ha)*t;   // volando o desde arriba se tira por encima
 const linea=(p,q)=>{const dx=q[0]-p[0],dy=q[1]-p[1];let m=null;
  for(const g of SG){if(m&&g.n<=m.n)continue;const sx=g.r[0]-g.p[0],sy=g.r[1]-g.p[1],den=dx*sy-dy*sx;if(Math.abs(den)<1e-9)continue;const ax=g.p[0]-p[0],ay=g.p[1]-p[1],t=(ax*sy-ay*sx)/den,u=(ax*dy-ay*dx)/den;if(t>0&&t<1&&u>=-1e-6&&u<=1+1e-6&&alto(g,t))m=g}
  for(const g of PO){if(m&&g.n<=m.n)continue;let t0=0,t1=1;for(let i=0;i<g.e.length&&t0<t1;i++){const a=g.e[i],b=g.e[(i+1)%g.e.length],nx=b[1]-a[1],ny=a[0]-b[0],d=(p[0]-a[0])*nx+(p[1]-a[1])*ny,v=dx*nx+dy*ny;   // adentro = d + v·t <= 0
    if(Math.abs(v)<1e-9){if(d>0)t1=-1}else if(v>0)t1=Math.min(t1,-d/v);else t0=Math.max(t0,-d/v)}
   if(t1-t0>1e-6&&alto(g,(t0+t1)/2))m=g}
  return m};
 const pts=C=>{const c=centroLocal(C.a,C.b);return esquinas(c.x,c.y,s).map(p=>[p[0]+(c.x-p[0])*.01,p[1]+(c.y-p[1])*.01])},BP=B.map(pts);let mj=null;
 for(const c of A)for(const p of pts(c))for(const Q of BP){const L=Q.map(q=>linea(p,q)),N=L.length,c3=L.filter(x=>x&&x.n===3).length,c2=L.filter(x=>x&&x.n===2).length,c1=L.filter(Boolean).length,
   n=c3===N?3:Math.max(c3>N/2?2:c3?1:0,c2&&c2+c3>=N/2?2:c2?1:0,c1>=N/2?1:0);
  if(!mj||n<mj.n){const w=n?L.filter(Boolean).sort((a,b)=>b.n-a.n)[0]:null;mj={n,q:w?w.q:''};if(!n)return base}}
 return mj.n>=base.n?mj:base}
const cobDe=(f,o,w)=>{if(!f||!o||f.id===o.id||w&&(w.cerca||w.op))return{n:0,q:''};try{const c=cobCalc(f,o);return c.n<3&&precOn(f,w)?{n:0,q:''}:c}catch(e){console.warn('cobertura',e);return{n:0,q:''}}};
const cobCA=(ca,n)=>ca==null?null:n===3?Infinity:ca+COBB[n|0];
const cobCAt=(ca,n)=>ca==null?'¿?':n===3?ca+' · cobertura total':n?(ca+COBB[n])+' ('+ca+' + '+COBB[n]+')':String(ca);
const cobTxt=c=>!c||!c.n?'':'🛡 '+COBT[c.n]+(c.n===3?': no se le puede apuntar':' (+'+COBB[c.n]+' a su CA)')+(c.q?' · '+esc(c.q):'');
// los cuatro botones de quien dirige; at = atributos de cada botón, con el valor en data-c
const cobBtns=(n,at,dis)=>'<div class="cobB" role="group" aria-label="Cobertura"><span>🛡</span>'+['Sin','+2','+5','Total'].map((t,i)=>'<button type="button" '+at+' data-c="'+i+'" title="'+COBT[i]+'"'+(dis?' disabled':'')+' class="'+(n===i?'on':'')+'">'+t+'</button>').join('')+'</div>';
function atCA(f){const me=arguments[1];if(!f)return null;let v=null;if(fsDe(f))v=fsDe(f).d.ca;else if(f.tipo==='pj'){const p=ATPJ[f.jugador];v=p?(p.eq&&p.eq.ca!=null?p.eq.ca:p.ca):null}else if(crd(f))v=crd(f).d.ca;
 const m=/\d+/.exec(String(v??''));return efCA(f,m?+m[0]:null,me)}
// el jugador anotó en su ficha una CA más alta que la que da el equipo (p. ej. Armadura de mago): quien dirige lo ve
const caNota=o=>{const p=o&&o.tipo==='pj'&&!fsDe(o)?ATPJ[o.jugador]:null,m=p&&/\d+/.exec(String(p.ca??'')),a=m?atCA(o):null;return m&&a!=null&&+m[0]>a?' <small>· en su ficha anotó '+m[0]+'</small>':''};
const sinDano=w=>/^\s*[-−]?0*\s*$|^\s*[-−]\d+\s*$/.test(String(w.d||''))&&!!w.d;   // un golpe desarmado con Fuerza negativa: 0 de daño, no hay nada que tirar
const atPega=(x,ca)=>x.nat===1||ca===Infinity?false:x.nat>=(x.cm||20)?true:ca==null?null:x.t>=ca;
const atVeo=(x,ca)=>{const p=atPega(x,ca);return p==null?'❔ sin CA cargada':p?'<b class="ok">✅ pega</b>':'<b class="no">❌ falla</b>'};
async function atAbrir(fid,oid,op,fam){const f=ficha(fid);if(!f||!S.cmb)return;if(GIR){GIR=null;dibujarAlcance()}
 AT={f:fid,o:oid||null,i:null,man:null,cob:null,op:op||null,fam:famDe(f)&&!op?fam||'r':null,dt:'',res:null,carg:true};if(sel!==fid&&(modo!=='jug'||puedeMover(f))){sel=fid;pintarFichas();pintarHl()}
 pintarMenu();buCargar(f);const o=ficha(oid);await Promise.all([f.tipo==='pj'?atCargarPJ([f.jugador],true):0,atCargar([f,o])]);
 if(!AT||AT.f!==fid)return;AT.carg=false;const L=atLista(f);let u=null;try{u=JSON.parse(localStorage.getItem('valdoriaAtArma')||'{}')[f.tipo==='pj'?f.jugador:f.cid??f.nombre]}catch(e){}
 const k=L.findIndex(x=>x.n===u);AT.i=L.length?(k>=0?k:0):null;pintarMenu()}
function atCerrar(){if(AT&&AT.o&&AT.o[0]==='@')setHl('hh',null);AT=null;opSigue();pintarOp();pintarMenu();mtPintar();estado(ayuda())}
// toque en el mapa con ⚔ abierto: una ficha = objetivo; el piso no mueve nada hasta cerrar (salvo que ya haya tirado)
function atTap(fid,w){if(!AT)return false;const o=fid&&ficha(fid);
 if(AT.cas&&!AT.res&&!AT.ocu&&w&&!(o&&o.id!==AT.f&&!fichaTapada(o)&&!esMuerta(o))){const c=celdaEn(w.x,w.y),f=ficha(AT.f);if(!f||huella(f).some(h=>h.a===c.a&&h.b===c.b)){avisoMapa('🎯 Esa es tu casilla: tocá otra.');return true}
  AT.o='@'+c.a+','+c.b;AT.man=AT.cob=null;setHl('hh',[c]);MEPL=false;pintarMenu();return true}
 if(o&&o.id!==AT.f&&!fichaTapada(o)){if(AT.ocu)return true;AT.o=o.id;AT.cas=false;AT.op=null;AT.res=null;AT.man=AT.cob=null;pintarOp();MEPL=false;pintarMenu();atCargar([o]).then(pintarMenu);return true}
 if(AT.res&&!AT.ocu){AT=null;opSigue();pintarOp();pintarMenu();return false}
 avisoMapa(AT.o?'⚔ Tocá 🎲 Tirar ataque, otro objetivo, o ✖ para cerrar.':'⚔ Tocá la ficha del objetivo, o ✖ para cerrar.');return true}
// "si pega, salva contra…": casilla puesta; al descontar el daño se abre la salvación
function atSvH(f,w){const e=acPega(f,w);if(!e||CS_OK!==true)return'';const R=e.lee;
 return '<label class="atSv"><input type="checkbox" data-atsv="1"'+(AT.sv===false?'':' checked')+'> 🛡 Al descontar, salva: '+CJNOM[e.sc]+' CD '+e.cd+(R.es?' o queda '+csNomE(R.es,R.er):'')+(R.mxv?' o pierde vida máxima 🩸':'')+'</label>'+(e.mal?'<small>📖 '+esc(uni(e.mal).slice(0,420))+'</small>':'')}
$('ficMenu').addEventListener('change',e=>{if(AT&&AT.res&&e.target.dataset&&e.target.dataset.atfur){AT.res.fsi=e.target.checked;AT.res.ga=[];pintarMenu();return}if(AT&&AT.res&&e.target.dataset&&e.target.dataset.atx){exPone(e.target.dataset.atx,e.target.checked);pintarMenu();return}if(AT&&e.target.dataset&&e.target.dataset.atsv)AT.sv=e.target.checked;if(AT&&e.target.dataset&&e.target.dataset.atri)(AT.ri=AT.ri||{})[e.target.dataset.atri]=e.target.checked});
const w0=f=>atArmas(f)[AT.i]||{};   // el arma sin el tipo de daño cambiado
// (la segunda cuchilla se va de la lista al cambiar el turno: el elegido no puede quedar afuera)
// ⚔ Ataque múltiple: cuántos ataques lleva la criatura en su turno (no frena nada)
var MUL={};try{MUL=JSON.parse(localStorage.getItem('valdoriaMul')||'{}')||{}}catch(e){}
const mulK=f=>S.cmb&&f?S.cmb.ronda+'|'+S.cmb.id+'|'+f.id:'',mulN=f=>MUL.k===mulK(f)?MUL.n|0:0;
const mulPon=(f,n)=>{MUL={k:mulK(f),n:Math.max(0,n)};try{localStorage.setItem('valdoriaMul',JSON.stringify(MUL))}catch(e){}};
const mulTurno=f=>!!(modo==='dm'&&S.cmb&&f&&f.tipo!=='pj'&&!(AT&&AT.op)&&String(cmbIdDe(f))===String(S.cmb.id));
function mulHtml(f){if(!mulTurno(f))return'';const d=crd(f),m=d&&d.d&&ACCN.rasgos(d.d).mul,y=mulN(f),t=m?m.n:1;if(!m&&!y)return'';
 return'<div class="mulT">'+(!t?'⚔ Lleva <b>'+y+'</b> ataque'+(y===1?'':'s'):y<t?'⚔ Ataque <b>'+(y+1)+' de '+t+'</b>':'✔ Ya hizo '+(t===1?'su ataque':'sus <b>'+t+'</b> ataques'))+(y?' <button type="button" data-at="mul" title="Descontar uno que no iba">−1</button>':'')+(m?'<br><small>'+esc(m.t.slice(0,260))+'</small>':'')+'</div>'}
function atHtml(){const f=ficha(AT.f),o=ficha(AT.o),L=atLista(f);if(AT.i>=L.length)AT.i=L.length?0:null;const w=L[AT.i],dm=modo==='dm',R=AT.res;
 let h='<div class="fmT"><b>'+(AT.op?'⚡':'⚔')+' '+esc(f.nombre)+(o?' → '+esc(o.nombre):'')+'</b><button type="button" data-at="x" title="Cerrar">✖</button></div>'+(AT.op&&!R?'<small>Ataque de oportunidad: gasta la Reacción.</small>':'');
 if(AT.carg)return h+'<i>Cargando…</i>';
 const fi=AT.fam&&IVD[f.id],fp=!R&&!AT.op&&S.cmb&&famDePJ(f),fd=AT.ocu?' disabled':'';
 if(fi&&!R)h+='<div class="atM">'+famModos(fi,fd)+'</div><small>'+(AT.fam==='b'?'Gasta '+(dm?'la':'tu')+' Acción adicional.':'Gasta '+(dm?'la Acción de su brujo':'tu Acción')+' y su Reacción.')+(famAcc(fi,AT.fam)?' <b>⚠ Ya se usó en esta ronda.</b>':'')+'</small>';
 if(fp&&famOwn(IVD[fp.id]))h+='<div class="atM"><button type="button" data-at="fam"'+fd+'>👻 Que ataque '+esc(fp.nombre)+'</button></div>';
 if(!L.length)return h+'<small>'+(f.tipo==='pj'?(dm?'Ese personaje no tiene ataques guardados: que abra su Ficha PJ una vez.':'Abrí tu <a href="ficha.html" target="_blank" rel="noopener">Ficha PJ</a> una vez para ver acá tus ataques.'):'No tiene ataques cargados: ponele equipo o una acción con tirada de ataque en el bestiario.')+'</small>';
 if(!R)h+='<div class="atL">'+L.map((e,i)=>'<button type="button" data-at="w" data-i="'+i+'" class="'+(i===AT.i?'on':'')+'"><b>'+(e.u?'🖐 ':'')+esc(e.n)+'</b> <small>'+cjSg(e.a)+(e.d?' · '+esc(e.d):'')+(e.al?' · '+(e.al.me>0&&e.al.n>Math.max(10,e.al.me)?valTxt(e.al.me)+' o ':'')+(e.al.l>e.al.n?valTxt(e.al.n)+'/'+valTxt(e.al.l):valTxt(Math.max(e.al.n,e.al.me))):'')+'</small></button>').join('')+'</div>';
 if(fi&&fi.cad===2&&w&&(!R||R.dano==null&&R.nat!==1))h+=famDts(R?R.w0||R.w:w0(f),fd);
 if(!R&&modo==='jug'&&BU_OK&&!AT.op)h+='<div class="atM"><button type="button" data-at="cas" class="'+(AT.cas?'on':'')+'" aria-pressed="'+!!AT.cas+'"'+fd+'>🎯 Atacar una casilla</button></div>'+(AT.cas?'<small>'+(o&&o.cas?'Si no hay nadie ahí, fallás y gastás el ataque igual.':'👆 Tocá dónde creés que está, aunque no lo veas.')+'</small>':'');
 if(!o)return h+(AT.cas?'':'<div class="atO">👆 Tocá al objetivo en el mapa</div>')+(modo==='jug'&&!AT.op&&!R?RASGOS.enAtaque(f):R?'':mulHtml(f));
 const M=atMira(f,o,w),md=AT.man||M.md,ca=dm?atCA(o,pkMe(f,o,R?R.w:w)):null,cb=R?{n:R.cob|0,q:R.cobq}:cobDe(f,o,w),cn=R?cb.n:AT.cob??cb.n,cT=cobTxt(cn===cb.n?cb:{n:cn}),cH=(cT?'<div class="cobT">'+cT+'</div>':'')+(dm?cobBtns(cn,'data-at="c"',AT.ocu):'');
 if(!R)return h+'<div class="atI">📏 '+valTxt(M.d)+(dm?' · 🛡 CA '+cobCAt(ca,cn)+caNota(o):'')+(M.av?' <b class="no">'+M.av+'</b>':'')+(M.por?'<br><small>'+esc(M.por)+'</small>':'')+(z=>(z.a?'<br><small>🌟 '+cjSg(w.a+z.a)+' al ataque'+(z.d?' y '+z.d+' de daño':'')+'</small>':'')+(z.ex.length?'<br><small>'+esc(efExT(z.ex))+'</small>':''))(efAtaque(f,o,w))+(M.cr?'<br><small>💥 Si pega, es crítico (a 5 pies).</small>':'')+furPre(f,o,w,md)+vaTxt(f,o,w,md)+(w.av?'<br><small>⚠ '+esc(w.av)+'</small>':'')+(w.rg==='arq'&&!dm?'<br><small>⚡ '+(RASGOS.tiro()?'Este tiro viene con la transformación: no gasta nada.':((RASGOS.ctx.acc()||{}).b?'Ya usaste la Acción adicional en este turno.':'Gasta la Acción adicional.'))+'</small>':'')+(w.rg==='cu2'?'<br><small>⚡ Gasta la Acción adicional. Vale si ya atacaste con la primera cuchilla.</small>':'')+(secYa(f,w)?'<br><small>'+(w.sec===2?'🗡 Mella: este ataque extra no gasta la Adicional.':'⚡ Ataque extra con la otra arma ligera: gasta la Acción adicional.')+'</small>':'')+'</div>'+cH+punHtml(f,AT.ocu?' disabled':'')+(modo==='jug'&&!AT.op?RASGOS.enAtaque(f):mulHtml(f))+
  '<div class="atM">'+[['n','Normal'],['v','Ventaja'],['d','Desventaja']].map(([k,t])=>'<button type="button" data-at="m" data-k="'+k+'" class="'+(md===k?'on':'')+'">'+t+'</button>').join('')+(f.tipo==='pj'?suBtn():'')+'</div>'+
  '<button type="button" data-at="t" class="atT"'+(AT.ocu?' disabled':'')+'>🎲 Tirar ataque'+(M.av?' igual':'')+'</button>';
 h+='<div class="atR">'+cjResH(R.w.n,R.det,R.t,(R.cr&&R.nat!==1?'<br><b style="color:#7dffa0">¡CRÍTICO'+(R.nat>=R.cm?'':' si pega')+'!</b>':R.nat===1?'<br><b style="color:#ff9c9c">¡Pifia! Falla.</b>':'')+(R.mun?'<br><small>'+esc(R.mun)+'</small>':''))+
  (dm?'<div>contra CA '+cobCAt(ca,cn)+': '+atVeo(R,cobCA(ca,cn))+'</div>':R.nat===1?'':R.pg==null?'<small>El DM decide si pega.</small>':R.pg?'<b class="ok">✅ ¡Pegaste!</b>':'<b class="no">❌ No le pegaste.</b>')+'</div>'+(R.nat===1||R.ap?'':cH);
 if(R.dano!=null)h+='<div class="atR">'+cjResH((R.cr?'Daño crítico':'Daño')+(R.w.t?' '+R.w.t:''),R.ddet,R.dano,'')+'</div>'+
   (dm?(R.ap?'<small>✔ '+esc(R.ap)+'</small>':!hpDe(o)?'<small>'+esc(o.nombre)+' no está en el combate: descontalo a mano.</small>':(z=>z.h+atSvH(f,R.w)+riH(f,o,R.w.n)+'<div class="atM"><button type="button" data-at="q" class="atT"'+(AT.ocu?' disabled':'')+'>'+rdBot(z)+'</button>'+(z.h?'<button type="button" data-at="e"'+(AT.ocu?' disabled':'')+'>Entero ('+R.dano+')</button>':'')+'<button type="button" data-at="h"'+(AT.ocu?' disabled':'')+'>½ ('+Math.floor(R.dano/2)+')</button></div>')(atRd(R,o))):R.pg==null?'<small>⏳ Falta que el DM confirme.</small>':'');
 else if(sinDano(R.w)&&R.nat!==1&&R.pg!==false&&!dm)h+='<small>Este golpe no hace daño: con tu Fuerza queda en 0.</small>';
 else if(R.nat!==1&&R.w.d&&!sinDano(R.w)&&R.pg!==false)h+=furHtml2(f,o,R)+exHtml(f,o,R)+'<button type="button" data-at="d" class="atT"'+(AT.ocu?' disabled':'')+'>'+(R.cr?'💥 Tirar daño crítico':'🎲 Tirar daño')+' <small>('+esc(R.w.d+furEx(R).map(z=>' '+String(z.x).replace(/^(?=\d)/,'+')).join(''))+')</small></button>';
 else if(R.nat!==1&&dm){const x=R.ap?'<small>✔ '+esc(R.ap)+'</small>':hpDe(o)?atSvH(f,R.w)+riH(f,o,R.w.n):'';if(x)h+='<div class="atR">'+x+(R.ap?'':'<div class="atM"><button type="button" data-at="q" class="atT"'+(AT.ocu?' disabled':'')+'>✔ Pegó: aplicar</button></div>')+'</div>'}
 if(modo==='jug'&&R.cr&&R.nat!==1&&R.pg!==false&&RASGOS.critico(f))h+='<div class="atM"><button type="button" data-at="ras" data-k="cr">🏃 Atleta: media velocidad sin que te peguen</button></div>';
 if(modo==='jug'&&R.w.ma==='cleave'&&R.nat!==1&&!R.rx&&R.pg!==false&&RASGOS.ctx.mio()&&!RASGOS.us().hen&&S.fichas.some(g=>g.id!==f.id&&g.id!==o.id&&(g.tipo==='criatura')!==(f.tipo==='criatura')&&!fichaTapada(g)&&!esMuerta(g)&&atPies(g,o)<=5&&atPies(f,g)<=Math.max(5,R.w.al.me)))h+='<div class="atM"><button type="button" data-at="ras" data-k="hen" data-w="'+esc(R.w.n)+'">🪓 Hendir: si pegaste, otro ataque a uno que esté al lado</button></div>';
 return h+'<button type="button" data-at="o"'+(AT.ocu?' disabled':'')+'>⚔ Otro ataque</button>'+(dm?' <small>🔒 Solo lo ves vos.</small>':AT_OK?'':' <small>(Para que al DM le llegue solo, tiene que correr setup_tablero22.sql)</small>')}
const atDet=g=>g.v.map((v,i)=>i===(g.v.length>1?g.e|0:0)?'d20: '+v:'<s>'+v+'</s>').join(' / ')+(g.m?' '+cjSg(g.m):'')+(g.x?' − '+(-g.x)+' agot.':'')+(g.b?' '+esc(g.b):'')+(g.k==='v'?' · ventaja':g.k==='d'?' · desventaja':'');
function atPing(){try{rtPing('ataque');rtPing('dados');rtPing('combate')}catch(e){}}
// la tirada: el jugador en el servidor (con objetivo si está setup_tablero22.sql), quien dirige en su pantalla → {g, t, nat, ev} o {err}
async function atRoll(f,o,nom,mod,md,cm,auto,nota){let g,t,ev=null;
 if(modo==='jug'){let r=null;const m=clamp(mod,-20,30);
  if(AT_OK){try{r=await sb.rpc('ataque_tirar',{p_fa:f.id,p_fo:o.id,p_arma:nom.slice(0,40),p_mod:m,p_modo:md,p_cm:cm,p_auto:auto,p_nota:nota?nota.slice(0,80):null})}catch(e){r={error:e}}
   if(r.error&&faltaFn(r.error)){AT_OK=false;r=null}}
  if(!r)try{r=await sb.rpc('tirar_prueba',{p_etiqueta:('Ataque: '+nom).slice(0,30),p_mod:m,p_modo:md})}catch(e){r={error:e}}
  if(r.error)return{err:r.error.message||String(r.error)};g=r.data.d[0];t=r.data.t;ev=r.data.id||null;if(ev&&PK_OK!==false)PKM=PKM.concat({ev,f:f.id,o:o.id,on:o.nombre}).slice(-12)}
 else{const v=md==='n'?[cjAzar(20)]:[cjAzar(20),cjAzar(20)],ag=(estF(f)||[]).find(z=>z&&z.k==='agotado'),x=ag?-2*agN(ag):0;
  g={v,e:v.length>1&&(md==='v'?v[1]>v[0]:v[1]<v[0])?1:0,m:mod,k:md,x};const E=efTira(f,o);g.b=E.b;t=v[g.e]+mod+x+E.n;efGasta(f,o)}
 return{g,t,ev,nat:g.v[g.v.length>1?g.e|0:0]}}
// el daño → {t, det} o {err}. El servidor acepta hasta 10 dados de un tipo: los que sobran se tiran acá y van sumados
async function atDados(txt,tipo,cr,ev,nom,ex,mk='',opc=''){if(tipo&&tipo.w)tipo=rdTipo(tipo.w,ex);
 if(ex&&ex.length){txt=(txt||'0')+ex.map(z=>/^-/.test(z.x)?'-'+-efDado(z.x):'+'+z.x).join('');const r=await atDados(txt,tipo,cr,ev,nom,null,mk,opc);if(!r.err)r.det+='<br>'+esc(efExT(ex));return r}
 const p=cjExpr(txt),fijo=p?0:Math.max(0,parseInt(txt)||0);if(!p&&!fijo)return{err:'Ese ataque no tiene dados de daño cargados.'};
 const mxDe=D=>cr?Object.entries(D).reduce((a,[k,n])=>a+k*n,0):0,rol=D=>Object.entries(D).map(([k,n])=>({c:+k,v:Array.from({length:Math.min(n,99)},()=>cjAzar(+k))})),su=d=>d.reduce((a,g)=>a+g.v.reduce((b,v)=>b+v,0),0),mx=p?mxDe(p.d):0;let d=[],t=0,otra='';
 if(modo==='jug'&&(p||ev)){const D={},X={};if(p)Object.entries(p.d).forEach(([k,n])=>{D[k]=Math.min(n,10);if(n>10)X[k]=n-10});const x=rol(X),m=(p?p.m:fijo)+su(x)+mxDe(X);let r;
  const Q={p_ev:ev,p_dados:D,p_mod:m,p_tipo:tipo||mk?(tipo||'').slice(0,90-mk.length)+mk:null};
  try{r=ev?await sb.rpc('ataque_dano',opc?{...Q,p_opc:opc}:Q):await sb.rpc('tirar_dano',{p_etiqueta:((cr?'💥 ':'')+'Daño: '+nom).slice(0,30),p_dados:D,p_mod:m,p_crit:!!cr})}catch(e){r={error:e}}
  if(ev&&opc&&r.error&&(faltaFn(r.error)||/Datos inválidos/.test(r.error.message||'')))try{r=await sb.rpc('ataque_dano',Q)}catch(e){r={error:e}}   // sin setup_extras.sql
  if(r.error)return{err:r.error.message||String(r.error)};d=(r.data.d||[]).concat(x);t=r.data.t;if(r.data.otra!=null)otra='<br>🎲 Atacante salvaje: la otra tirada dio '+r.data.otra;else if(r.data.rep)otra='<br>↻ Salió un 1 y se repitió'}
 else{d=p?rol(p.d):[];if(p&&opc==='sal'){const q=rol(p.d),a=su(d),b=su(q);otra='<br>🎲 Atacante salvaje: la otra tirada dio '+Math.max(0,Math.min(a,b)+mx+p.m);if(b>a)d=q}t=Math.max(0,su(d)+mx+(p?p.m:fijo))}
 return{t,d,mx,ti:tipo||'',det:(mx?mx+' (máx.) + ':'')+d.map(g=>g.v.length+'d'+g.c+' ('+g.v.join(', ')+')').join(' + ')+(p&&p.m?' '+cjSg(p.m):p?'':'fijo')+otra}}
// estado que deja un ataque: dura hasta el principio o el final del próximo turno de quien atacó
const atEstado=(o,k,eu,f)=>{const c=f?cmbIdDe(f):null;return estPoner([o],k,null,eu&&c!=null&&durOk()?{t:eu==='ini'?'ini':'fin',o:c}:null,k==='agarrado'&&c!=null?{c,f:f.nombre}:null)};
async function atTirar(){const f=ficha(AT.f),o=ficha(AT.o),w=atLista(f)[AT.i],A=AT;if(!f||!o||!w||A.ocu)return;A.ocu=true;pintarMenu();await visYa(f,[o]);const M=atMira(f,o,w),md=A.man||M.md;
 if(A.fam){let r;try{r=await sb.rpc('fam_orden',{p_id:f.id,p_k:A.fam})}catch(e){r={error:e}}if(r.error){A.ocu=false;avisoAt(faltaFn(r.error)?'Corré setup_cadena.sql.':r.error.message||String(r.error));pintarMenu();return}}
 try{const K=f.tipo==='pj'?f.jugador:f.cid??f.nombre,u=JSON.parse(localStorage.getItem('valdoriaAtArma')||'{}');u[K]=w.n;localStorage.setItem('valdoriaAtArma',JSON.stringify(u))}catch(e){}
 const arq=w.rg==='arq'&&modo==='jug'&&!A.op&&RASGOS.ctx.mio(),rx=modo==='jug'&&!A.op&&RASGOS.extra(f,w),ra0=((iniDe(f)||{}).acc||{}).a;   // golpe de la adicional (Ráfaga): no gasta la Acción
 const secAn=secYa(f,w),cb=cobDe(f,o,w),X=efAtaque(f,o,w),R={w:X.d||X.a?{...w,a:w.a+X.a,d:X.d||w.d}:atVa(f,o,w,md),ex:X.ex,o:o.id,cob:A.cob??cb.n,cobq:A.cob==null||A.cob===cb.n?cb.q:'',cm:f.tipo==='pj'?(ATPJ[f.jugador]||{}).cm||20:20,ev:null,dano:null,mun:''},z=await atRoll(f,o,w.n,w.a+X.a,md,R.cm,M.cr,[A.op?'⚡ Ataque de oportunidad':'',A.fam?'👻 '+(A.fam==='b'?'Ataque rápido':'Con su Reacción'):'',M.av].filter(Boolean).join(' · ')),err=z.err;
 if(!err){if(A.fam)R.w0={...R.w,t:w0(f).t,ps:w0(f).ps};R.t=z.t;R.ev=z.ev;R.g=z.g;R.au=!!M.cr;R.nat=z.nat;R.det=atDet(z.g);R.cr=R.nat>=R.cm||(M.cr&&R.nat!==1);R.rx=!!rx;if(rx&&RASGOS.rk()==='hen')R.w={...R.w,d:sinMod(R.w)};if(rx&&RASGOS.rk()==='av'&&w.gr)R.w={...R.w,d:grSin(R.w.d,w.gr),gr:0};if(modo==='jug'&&rgDe(f).sal&&!w.u&&RASGOS.ctx.mio()&&!RASGOS.us().sal)R.xs={sal:true};R.fur=furDe(f,o,w,md);R.fsi=!!(R.fur&&R.fur.ok)&&FURT!==furK(f);R.ga=[];
  if(modo==='jug'&&!A.op&&!A.fam&&RASGOS.ctx.mio()){if((rx||arq)&&!ra0&&R.ev){const y=iniDe(f);if(y)try{await sb.rpc('acc_marcar',{p_c:y.c,p_k:'a',p_on:false})}catch(e){}}if(rx||!w.ic&&!arq&&w.rg!=='cu2'&&!(w.sec&&secAn))RASGOS.ataque(rx,w);if(!rx&&!w.ic&&rgDe(f).fl)RASGOS.pasos()}
  if(modo==='jug'&&w.mun&&window.MPJ&&MPJ.gastarMun)try{R.mun=await MPJ.gastarMun(w.n)}catch(e){}
  A.res=R;A.man=A.cob=null;if(mulTurno(f))mulPon(f,mulN(f)+1);try{navigator.vibrate&&navigator.vibrate(R.cr?[80,40,80]:40)}catch(e){}
  const x=INI.d&&S.cmb&&INI.d.l.find(z=>z.c===S.cmb.id);if(w.rg==='cu2'||w.sec===1&&secAn||arq&&RASGOS.flechaPaga()){const y=iniDe(f);if(y&&y.acc&&!y.acc.b)await accMarcar(y.c,'b')}else if(modo==='dm'&&x&&x.acc&&!x.acc.a&&String(cmbIdDe(f))===String(x.c))accMarcar(x.c,'a');   // en su turno gasta la Acción (al jugador se la marca el servidor)
  if(A.op){await opCerrar(A.op,true);A.op=null}else if(modo==='jug'&&mtOn()&&!mtMio())await accUsar('r');if(modo==='jug')atPing();iniCargar(true)}   // fuera de su turno, atacar es la reacción
 A.ocu=false;if(err)avisoAt(err);pintarMenu()}
const avisoAt=t=>aviso(t);
async function atDano(){const A=AT,R=A&&A.res;if(!R||R.dano!=null||A.ocu)return;A.ocu=true;pintarMenu();const g0=rgDe(ficha(A.f)),opc=R.xs&&R.xs.sal?'sal':g0.mt&&RASGOS.puno(R.w)&&/d\d/.test(R.w.d)?'uno'+/d(\d+)/.exec(R.w.d)[1]:'',d=await atDados(R.w.d,{w:R.w},R.cr,R.ev,R.w.n,furEx(R),gaMarca(R),opc);
 A.ocu=false;if(d.err)avisoAt(d.err);else{if(R.fsi&&S.cmb){FURT=furK(ficha(A.f));try{localStorage.setItem('valdoriaFurT',FURT)}catch(e){}const p=PKM.find(x=>x.ev===R.ev);if(p){p.fk=FURT;p.ret=(R.ga||[]).includes('ret')}}{const K=exK(R);if(K.length&&modo==='jug'){RASGOS.uso(K.map(exG),1);const p=PKM.find(x=>x.ev===R.ev);if(p)p.xs=K;else RASGOS.cobrar(K.map(k=>EXC[k]).filter(Boolean))}}R.dano=d.t;R.mx=d.mx;R.ddet=d.det;R.tir=d.d;R.ti=d.ti;if(modo==='jug')atPing()}
 pintarMenu()}
const atRd=(R,o)=>rdDano(o,R.ti??rdTipo(R.w),R.dano,R.tir,R.cr);
async function atQuitar(k){const A=AT,R=A&&A.res,o=R&&ficha(R.o);if(!o||R.ap||A.ocu)return;const n=k==='h'?Math.floor(R.dano/2):k==='e'?R.dano|0:atRd(R,o).n;if(k!=='h'&&k!=='e')rxUsa(o,R.ti??rdTipo(R.w));A.ocu=true;pintarMenu();
 while(VIDA_YA)await new Promise(z=>setTimeout(z,120));const dv=devL(ficha(A.f),o,pkMe(ficha(A.f),o,R.w));if(n>0)await vidaAplicar([{f:o,d:-n,cc:noqMe(ficha(A.f),o,R.w),ti:R.ti??rdTipo(R.w),cr:R.cr,g:pkG(ficha(A.f),o,R.w,R)}]);const v=hpDe(o);R.ap=(R.dano==null?'Pegó':'−'+n)+' a '+o.nombre+(v&&v.hp!=null?' ('+hpTxt(v)+')':'');
 const f=ficha(A.f),e=modo==='dm'&&A.sv!==false?acPega(f,R.w):null;const inf={ti:R.ti??rdTipo(R.w),tot:R.dano|0,tir:R.tir,cr:R.cr},mv=e&&e.lee.mxv,mq=mv?mxDe(mv,o,n,inf):0;if(e&&CS_OK===true&&!esMuerta(o)&&!(o.tipo!=='pj'&&v&&v.hp<=0)&&!(mv&&!n&&!e.lee.dS&&!e.lee.es)&&(!mv||(MXV[mxK(f.id,e.n,o.id)]=mq,mxGuarda(),true))&&await acLanzar(f,e,{obj:[o.id]}))R.ap+=' · 🛡 salva contra «'+e.n+'»';
 if(modo==='dm')R.ap+=await vexPone(f,o,R.w.n,R.dano==null?0:n);
 if(modo==='dm'&&!esMuerta(o)){const si=A.ri;R.ap+=await riPone(f,o,R.w.n,n,si,inf);}
 if(modo==='dm'){const z=gaLee({ti:gaMarca(R)});if(z.ga)R.ap+=await gaLanza(f,o,z.ga,R.tir)}
 if(dv.length)R.ap+=await devPega(f,o,dv);
 A.ocu=false;pintarMenu()}
$('ficMenu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='fmTog'){menuPlegar(!MEPL);return}const k=b.dataset.fm,a=b.dataset.at;
 if(k){if(k==='x'){MEF=null;if(sel!=null){sel=null;pintarFichas();pintarHl()}pintarMenu();return}
  if(k==='fiv')fivAbrir(MEF);else if(k==='aju')ajAbrir(MEF);else if(k==='dup')dupFicha(MEF);else if(k==='acc')acAbrir(MEF);else if(k==='ata')atAbrir(MEF);else if(k==='atq'){const p=miAct();if(p)atAbrir(p.id,MEF)}else menuAbrir(k);return}
 if(!AT)return;
 if(a==='mul'){const f=ficha(AT.f);mulPon(f,mulN(f)-1);pintarMenu();return}
 if(a==='cas'){AT.cas=!AT.cas;if(!AT.cas&&AT.o&&AT.o[0]==='@'||AT.cas){AT.o=null;setHl('hh',null)}pintarMenu();return}
 if(a==='fam'){const p=famDePJ(ficha(AT.f));if(p)atAbrir(p.id,AT.o,null,'r')}else if(a==='fk'){AT.fam=b.dataset.k;pintarMenu()}else if(a==='dt'){AT.dt=b.dataset.k;if(AT.res&&AT.res.w0)AT.res.w=famTi(AT.res.w0,AT.dt);pintarMenu()}
 else if(a==='x')atCerrar();else if(a==='w'){AT.i=+b.dataset.i;AT.man=null;pintarMenu()}else if(a==='m'){AT.man=b.dataset.k;pintarMenu()}
 else if(a==='flc'){AT.res.xs.flc=b.dataset.k;pintarMenu()}else if(a==='ras'){if(!b.disabled)RASGOS.ir(b.dataset.k,b.dataset.w||w0(ficha(AT.f)).n)}else if(a==='pun')punHacer();else if(a==='ga'){const R=AT.res,k=b.dataset.k,mx=+rgDe(ficha(AT.f)).gx||1;if(R)R.ga=R.ga.includes(k)?R.ga.filter(z=>z!==k):R.ga.concat(k).slice(-mx);pintarMenu()}
 else if(a==='t')atTirar();else if(a==='d')atDano();else if(a==='q'||a==='h'||a==='e')atQuitar(a);else if(a==='o'){const w=AT.res&&AT.res.w;AT.res=null;AT.ri=null;AT.man=AT.cob=null;if(w&&w.rg==='cu1'){const i=atLista(ficha(AT.f)).findIndex(z=>z.rg==='cu2'),x=iniDe(ficha(AT.f));if(i>=0&&!(x&&x.acc&&x.acc.b))AT.i=i}pintarMenu()}else if(a==='c'){(AT.res||AT).cob=+b.dataset.c;pintarMenu()}});
['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>$('ficMenu').addEventListener(ev,e=>e.stopPropagation(),{passive:true}));

/* ---------- ⚔ barra "mi turno" del jugador: todo su turno abajo, en un solo lugar ----------
   Los cuadros que ya existen (atacar, conjuros, moverse, agarrar) se MUDAN al panel de arriba de la barra mientras está abierto.
   La ve el jugador con su PJ en el combate (no el delegado ni el DM). Fuera de su turno se achica: vida, reacción, atacar y magia. Nunca bloquea: lo gastado se ve apagado. */
var MTK=null,MTPH=[],MTFM=null,MTAB=false;   // MTK = cuadro abierto (mag, usa, mov, aga; atacar es AT) · MTFM = lugar original de #ficMenu
const MTBOX={mag:['areaBar','efBox'],mov:['agTu','vueBox','cmbBar'],aga:['agBox'],mas:['masBox'],fam:['ivBox'],ras:['rasBox']};
const MTT={ras:['💪','Rasgos'],fam:['👻','Familiar'],ata:['⚔','Atacar'],mag:['✨','Magia'],usa:['🎒','Usar'],mov:['🏃','Mover'],aga:['✊','Agarrar'],mas:['⋯','Más'],fur:['😡','Furia']};
const mtYo=()=>INI.d?INI.d.l.find(x=>S.cmb&&S.cmb.am&&S.cmb.am===S.yo?x.c===S.cmb.id:x.t==='pj'&&x.j===S.yo)||null:null;
function mtOn(){return modo==='jug'&&!TV&&!S.deleg&&!!S.cmb&&!!miPJ()&&(!INI.d||!!mtYo())}
const mtMio=()=>cmbMio();
const mtK=()=>AT?'ata':MTK;
function mtDevolver(){MTPH.forEach(([ph,el])=>{if(ph.parentNode)ph.replaceWith(el)});MTPH=[]}
function mtCerrar(){const k=MTK;MTK=null;if(AT)atCerrar();if(CJT.op){CJT.op=null;pintarOp()}
 if(k==='mag'){cjCerrar(true);mtDevolver();if(REG_ON)$('bReg').click()}else mtDevolver();
 if(k==='usa'&&window.MPJ)MPJ.cerrar(true);mtPintar()}
function mtAbrir(k){const p=miAct();if(!p)return;if(mtK()===k){mtCerrar();return}
 const o=ficha(MEF),ob=o&&o.id!==p.id&&!fichaTapada(o)?o.id:null;   // el enemigo que tocó antes de abrir ⚔
 if(mtK())mtCerrar();if(SBK)sbCerrar();if(tlAngosto()&&tlAbierto())tlCerrar();
 if(k==='ata'){if(REG_ON)$('bReg').click();atAbrir(p.id,ob);mtPintar();return}
 MTK=k;if(k!=='mag'&&REG_ON)$('bReg').click();
 (MTBOX[k]||[]).forEach(id=>{const el=$(id);if(!el)return;const ph=document.createComment('mt');el.replaceWith(ph);$('mtBox').appendChild(el);MTPH.push([ph,el]);if(el.tagName==='DETAILS')el.open=true});
 if(k==='mag'){if(!REG_ON)$('bReg').click();else cjPintar(true)}
 else{if(sel!==p.id&&puedeMover(p)){sel=MEF=p.id;pintarFichas();pintarHl()}VUESIG='';AGRSIG='';pintarVue();pintarAg()}
 if(k==='usa'){if(window.MPJ)MPJ.abrir('usar',$('mtMp'))}
 if(k==='mas'){MSSIG='';masInfo(p)}
 if(k==='fam')pintarIv();
 if(k==='ras'){pintarRas();RASGOS.cargar(true).then(pintarRas)}
 mtPintar();$('mtCu').scrollTop=0}
// marca sola la acción que se usó (si todavía no estaba marcada)
async function accUsar(k){const x=mtYo();if(x&&x.acc&&!x.acc[k])await accMarcar(x.c,k)}
// 💀 con 0 PG la barra muestra las salvaciones contra muerte. MUD.otras = el jugador pidió ver las acciones igual (vale por ese turno)
const MUD={m:null,t:0,txt:'',tk:'',otras:'',ya:false};
async function mueCargar(forzar){if(document.hidden||!window.MUERTE||(!forzar&&Date.now()-MUD.t<4000))return;MUD.t=Date.now();
 try{const r=await sb.from('fichas').select('muerte:datos->muerte').eq('user_id',S.yo).maybeSingle();if(!r.error&&r.data){MUD.m=r.data.muerte||{};mtPintar()}}catch(e){}}
async function mueTirar(){if(MUD.ya)return;MUD.ya=true;mtPintar();const r=await MUERTE.tirar(),k=S.cmb&&S.cmb.ronda+'|'+S.cmb.id;MUD.ya=false;
 if(r.error)avisoMapa('⚠ '+r.error.message);else{MUD.m=r.data.m;MUD.txt=MUERTE.texto(r.data);MUD.tk=k;avisoMapa('💀 '+MUD.txt);try{navigator.vibrate&&navigator.vibrate(r.data.nat===20?[60,40,60,40,120]:80)}catch(e){}ver(true)}
 mueCargar(true);mtPintar()}
function mueBarra(mio,v,arm){const m=MUD.m||{},st=MUERTE.estado(m),x=mtYo(),tk=S.cmb.ronda+'|'+S.cmb.id,ya=!!x&&m.k===S.cmb.ronda+':'+x.c;
 return '<div class="mtE"><span title="Tu vida">💀 <b>0</b>/'+v.mx+(v.t?' +'+v.t:'')+'</span>'+MUERTE.casillas(m)+'<span class="mtMu">'+esc(st==='muerto'?'☠ Tres fallos: tu personaje murió.':st==='estable'?'Estás estable, inconsciente.':MUD.txt&&MUD.tk===tk?MUD.txt:!mio?'':ya?'Ya tiraste en esta ronda.':'Tirá tu salvación contra muerte.')+'</span>'+
  (mio?'':'<span class="mtQ">Turno de '+esc(S.cmb.n||(S.cmb.tipo==='pj'?'un jugador':'el DM'))+'</span>')+'</div>'+
  (mio?'<div class="mtB">'+(st==='cae'&&!ya&&MUD.m?'<button type="button" data-mt="mue" class="luz"'+(MUD.ya?' disabled':'')+'><span>🎲</span><small>Salvación</small></button>'+suBtn():'')+'<button type="button" data-mt="otras" title="Si algo te deja actuar igual"><span>⋯</span><small>Acciones</small></button><button type="button" data-mt="fin" class="fin'+(arm?' arm':'')+'" title="Terminar mi turno"><span>'+(arm?'✔':'⏭')+'</span><small>'+(arm?'¿Seguro?':'Fin')+'</small></button></div>':'')}
function mtPintar(){const B=$('mtBar');if(!B)return;const on=mtOn();
 if(on!==!!MTAB){MTAB=on;vista.classList.toggle('mt',on);B.hidden=!on;const m=$('ficMenu');
  if(on){MTFM=document.createComment('fm');m.replaceWith(MTFM);$('mtCu').prepend(m)}
  else{if(MTK)mtCerrar();if(MTFM&&MTFM.parentNode)MTFM.replaceWith(m);MTFM=null;vista.classList.remove('mtp')}
  MESIG='';pintarMenu()}
 if(!on)return;
 const mio=mtMio(),x=mtYo(),ac=x&&x.acc,f=miAct(),inv=f!==miPJ();
 if((!mio||inv)&&MTK==='ras'){mtCerrar();return}
 if(!mio&&(MTK==='mov'||MTK==='usa'||MTK==='fam'||MTK==='mas'&&!masPre())){mtCerrar();return}
 const k=mtK(),v=hpbDe(f),R=mio&&MVI&&MVI.f===f.id?movResto(f,MVI.v|0):null,o=ficha(MEF),ob=!AT&&o&&o.id!==f.id&&!fichaTapada(o)?o:null,arm=pasArm();
 const gas={ata:ac&&(mio?ac.a:ac.r),mag:ac&&(mio?ac.a&&ac.b:ac.r),mov:R&&!(R.w>0),aga:ac&&mio&&ac.a,mas:ac&&mio&&ac.a&&ac.b,fur:ac&&mio&&ac.b&&!enFuria(f)};if(enFuria(f)||!inv&&fsDe(f)&&!acL(f,fsDe(f).d).length)gas.mag=true;rasMira();const rg=rgDe(miPJ()),rH=RASGOS.hay(rg);if(mio&&!inv&&gas.ata&&RASGOS.quedan(f))gas.ata=false;
 const bot=q=>'<button type="button" data-mt="'+q+'" class="'+(k===q?'on':'')+(gas[q]&&k!==q?' gas':'')+((q==='aga'&&AGLUZ)||(q==='ata'&&ob)||(q==='mas'&&masPre())||(q==='fur'&&enFuria(f))?' luz':'')+'" title="'+esc(MTT[q][1]+(q==='ata'&&ob?' a '+ob.nombre:'')+(gas[q]?' (ya lo gastaste, pero lo podés usar igual)':''))+'"><span>'+MTT[q][0]+'</span><small>'+MTT[q][1]+'</small></button>';
 const cai=!inv&&!!window.MUERTE&&!!v&&v.hp!=null&&v.hp<=0;if(cai)mueCargar();else{MUD.m=null;MUD.txt=''}
 const L=(inv?(ivAta(f)?['ata','mov']:['mov']):mio?['ata'].concat(rg.nm?[]:['mag'],rH?['ras']:[],['usa','mov','aga']):['ata'].concat(rg.nm?[]:['mag'],AGLUZ?['aga']:[])).concat(mio&&(inv?famDe(f)||famEs(IVD[f.id]):famDePJ(f)||famHay(f))?['fam']:[],!inv&&mio&&FURI[f.id]?['fur']:[],MS_OK&&mio||masPre()?['mas']:[]);
 const h=cai&&!k&&MUD.otras!==S.cmb.ronda+'|'+S.cmb.id?mueBarra(mio,v,arm):'<div class="mtE">'+(v&&v.hp!=null?'<span title="Tu vida">❤ <b>'+v.hp+'</b>/'+v.mx+(v.t?' +'+v.t:'')+'</span>':'')+(R?'<span class="mtM" title="Movimiento que te queda">👣 '+valTxt(R.w)+'</span>':'')+
  (ac?ACCK.filter(a=>mio||a[0]==='r').map(([q,,t])=>'<button type="button" class="mtA'+(ac[q]?' us':'')+'" data-mta="'+q+'" title="'+t+(ac[q]?' ya usada: tocá para devolverla':': tocá si la usaste')+'">'+t+'</button>').join(''):'')+
  (ob?'<span class="mtO">🎯 '+esc(ob.nombre)+'</span>':'')+(inv?'<span class="mtQ">👻 '+esc(f.nombre)+'</span>':mio?'':'<span class="mtQ">Turno de '+esc(S.cmb.n||(S.cmb.tipo==='pj'?'un jugador':'el DM'))+'</span>')+'</div>'+
  '<div class="mtB">'+L.map(bot).join('')+(mio?'<button type="button" data-mt="fin" class="fin'+(arm?' arm':'')+'" title="Terminar mi turno"><span>'+(arm?'✔':'⏭')+'</span><small>'+(arm?'¿Seguro?':'Fin')+'</small></button>':'')+'</div>';
 const F=$('mtFi');if(F._h!==h){F._h=h;F.innerHTML=h}B.classList.toggle('mio',mio);
 const p=$('mtPan'),ab=!!MTK||(!!AT&&!$('ficMenu').hidden);p.hidden=!ab;p.dataset.k=k||'';vista.classList.toggle('mtp',ab);
 if(!ab)return;if(MTK==='mas')pintarMas();if(MTK==='ras')pintarRas();
 const T=$('mtT');T.parentNode.hidden=k==='ata';if(MTK){const t=MTK==='mag'&&CJT.x&&CJT.x.area?AREA&&AREA.m!=='medir'?'✔ Área ubicada'+(AFEC.size?': alcanza a '+AFEC.size:''):'👉 Tocá el mapa para ubicarlo':MTK==='mag'&&znAbi()?CJT.mp?'✔ Lugar elegido':'👉 Tocá dónde aparece':MTK==='mag'&&CJT.x&&tqOn()&&!CJT.aq.length?'👉 Tocá al objetivo':MTT[MTK][0]+' '+MTT[MTK][1];if(T.textContent!==t)T.textContent=t}
 const vuela=vueDe(f)>0||(f.al|0)>0;p.classList.toggle('novu',!vuela);p.classList.toggle('carta',MTK==='mag'&&!!CJT.x);p.classList.toggle('area',MTK==='mag'&&!!CJT.x&&(CJT.x.area||!!znAbi()||!CJT.at&&!CJT.cuh&&tqOn()));let no='';if(MTK==='mag'&&$('cjDet').hidden&&!(!inv&&fsDe(f)))no=CJT.carg||!CJT.F?'Cargando…':'No tenés conjuros cargados en tu Ficha PJ.';
 else if(MTK==='mag'&&!inv&&fsDe(f)&&(rg.dr|0)<18)no='🐾 Transformada en '+fsDe(f).n+' no podés lanzar conjuros. La concentración que tenías sigue.';
 else if(MTK==='mag'&&enFuria(f))no='😡 En Furia no podés lanzar conjuros ni concentrarte.';
 else if(MTK==='mov'&&!vuela)no='🪽 Si volás, cargá tu velocidad de vuelo en la Ficha PJ.';
 else if(MTK==='aga'&&$('agBox').hidden)no='No hay nadie al lado para agarrar o empujar (tiene que estar a 5 pies).';
 if($('mtNo').textContent!==no)$('mtNo').textContent=no}
$('mtBar').addEventListener('click',e=>{const a=e.target.closest('[data-mta]'),b=e.target.closest('[data-mt]');
 if(a){const x=mtYo();if(x)accMarcar(x.c,a.dataset.mta).then(mtPintar);mtPintar();return}
 if(!b)return;const k=b.dataset.mt;if(k==='x')mtCerrar();else if(k==='fin'){pasarT();mtPintar()}else if(k==='mue')mueTirar();else if(k==='fur'){mtAbrir('mas');masInfo(masF())}else if(k==='otras'){MUD.otras=S.cmb.ronda+'|'+S.cmb.id;mtPintar()}else mtAbrir(k)});
['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>$('mtBar').addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
document.addEventListener('valdoria-usar',()=>{iniCargar(true);ver(true)});   // mipj.js: usó algo del cinturón (una poción gasta acción o adicional)
{const alto=()=>{const n=$('mtFi').offsetHeight||$('apBar').offsetHeight;vista.style.setProperty('--mt',n+'px');encBarra('m',n)};if(window.ResizeObserver){const o=new ResizeObserver(alto);o.observe($('mtFi'));o.observe($('apBar'))}}   // lo que va pegado abajo del mapa se corre con --mt


/* ---------- ⋯ Esquivar, Ayudar, Esconderse y Preparar (setup_acciones.sql) ----------
   Cada una deja un efecto 🌟 (efectos_act): esq · ay (a qué bando ayuda) · sg (total de Sigilo) · pre (lo que preparó). El servidor los corta solo.
   Jugador: en su turno, desde ⋯ Más de la barra; quien dirige, con la ficha elegida (o la del turno). MSA = con qué se paga · MSM ventaja elegida a mano · MSX lo que se está escribiendo */
var FURI={},FUOSO=null,FUCONF=false;   // 😡 {ficha: {i, act, max, b, oso}} (setup_furia.sql)
const enFuria=f=>efV(f).find(z=>z.ef.fu);
function furFloja(){const f=miPJ(),x=f&&enFuria(f)&&mtYo();return !!x&&!(x.acc&&(x.acc.a||x.acc.b))}
function furHtml(f,mio,ac,dis){const u=zn6()&&f.tipo==='pj'&&(MSI&&MSI.f===f.id&&MSI.fu||null),z=enFuria(f);if(z)return '<div class="msL">😡 <b>'+esc(f.nombre)+'</b> está en Furia <small>'+esc(efTxtL(z.ef))+esc(efDur(z))+'. Se mantiene si en tu turno atacás, obligás a alguien a salvar o gastás la adicional.</small> <button type="button" data-ms="furx"'+dis+'>✖ Terminarla</button></div>';
 if(!u||!mio&&modo==='jug')return '';const os=u.oso&&(FUOSO===null||FUOSO);
 return '<div class="msF"><button type="button" class="atT" data-ms="fur"'+dis+'>'+(FUCONF?'✔ No quedan usos: ¿entrar igual?':'😡 Entrar en Furia')+'</button> <small><b>'+u.act+'/'+u.max+'</b> usos'+(mio?' · gasta la Acción adicional'+(ac.b?' <b>⚠ ya la usaste</b>':''):'')+'</small>'+
  (u.oso?'<label><input type="checkbox" style="width:auto" data-ms="oso"'+(os?' checked':'')+dis+'> 🐻 Oso: resiste todo menos fuerza, necrótico, psíquico y radiante</label>':'')+
  '<small>Resiste contundente, cortante y perforante, +'+u.b+' de daño con Fuerza y ventaja en Fuerza. No con armadura pesada; corta la concentración.</small></div>'}
async function furHacer(on){const f=masF();if(!f||MS_YA)return;MS_YA=true;pintarMas();let r;const u=FURI[f.id]||{};try{r=await sb.rpc('furia',{p:{fa:f.id,on,oso:on&&!!u.oso&&(FUOSO===null||FUOSO),ok:FUCONF}})}catch(e){r={error:e}}MS_YA=false;const d=r.data||{};
 if(r.error)avisoMapa('⚠ '+(r.error.message||r.error));else if(d.conf){FUCONF=true;avisoMapa('😡 '+d.conf+'.');MSSIG='';pintarMas();return}else avisoMapa(on?'😡 ¡'+f.nombre+' entra en Furia!'+(d.cn?' Perdió la concentración en '+d.cn+'.':''):'😡 '+f.nombre+' ya no está en Furia.');
 FUCONF=false;concCargar(true);if(on)efFicha();masDone()}
const efFicha=()=>{try{rtPing('combate')}catch(e){}};
/* 🔎 Buscar (setup_buscar.sql): BUI = {f ficha, per, ins, med, sup} los bonos · BUM ventaja elegida a mano. Al jugador nunca le dice si quedó alguien sin encontrar */
var BU_OK=null,BUI=null,BUT=0,BUM='n';
async function buCargar(f){if(!f||BU_OK===false||BUI&&BUI.f===f.id&&Date.now()-BUT<30000)return;BUI={...(BUI&&BUI.f===f.id?BUI:{}),f:f.id};BUT=Date.now();let r;try{r=await sb.rpc('busca_info',{p_fa:f.id})}catch(e){return}
 if(r.error){if(faltaFn(r.error))BU_OK=false;return}BU_OK=true;BUI={f:f.id,...(r.data||{})};pintarMenu();if(cjAbierto(cjFuente()))cjPintar(true)}
function buHtml(f,dis){buCargar(f);if(!BU_OK)return'';const n=k=>BUI&&BUI.f===f.id&&BUI[k]!=null?' '+cjSg(BUI[k]):'';
 return '<div class="msF"><div class="csr"><button type="button" data-ms="bus" data-k="per"'+dis+'>🔎 Buscar <small>Percepción'+n('per')+'</small></button><select data-ms="bum" aria-label="Cómo tira para buscar"'+dis+'>'+[['n','Normal'],['v','Ventaja'],['d','Desventaja']].map(([k,t])=>'<option value="'+k+'"'+(BUM===k?' selected':'')+'>'+t+'</option>').join('')+'</select>'+suBtn()+'</div>'+
  '<small>Encuentra a quien esté escondido si llega a su Sigilo'+(f.tipo==='criatura'?'':', trampas a '+valTxt(10)+' y puertas secretas a '+valTxt(30))+'. En penumbra, buscar con la vista va con desventaja.</small><div class="csr">'+[['ins','Perspicacia','qué trama alguien'],['med','Medicina','qué le pasa a alguien'],['sup','Supervivencia','rastros']].map(([k,t,q])=>'<button type="button" data-ms="bus" data-k="'+k+'" title="Para saber '+q+'"'+dis+'>'+t+n(k)+'</button>').join('')+'</div></div>'}
async function buHacer(h){const f=masF();if(!f||MS_YA)return;const tf=turnoF(),mio=modo==='jug'||!!tf&&tf.id===f.id;MS_YA=true;pintarMas();let r;try{r=await sb.rpc('accion_buscar',{p:{fa:f.id,h,a:mio?MSA:null,m:BUM}})}catch(e){r={error:e}}MS_YA=false;
 if(r.error){avisoMapa('⚠ '+(r.error.message||r.error));MSSIG='';pintarMas();return}
 const d=r.data||{},g=(d.d||[])[0]||{},E=d.e||[],ve=E.filter(z=>z.n),no=E.filter(z=>!z.n),L=[];if(ve.length)L.push('✅ Encontró a '+ve.map(z=>z.n).join(', ')+'.');if(no.length)L.push('👂 Hay algo que no alcanza a ver: la casilla quedó marcada.');if((d.tr||[]).length)L.push('🪤 Encontró: '+d.tr.join(', ')+'.');if(d.pu)L.push('🚪 ¡Hay una puerta secreta!');
 if(h==='per'&&!L.length)L.push('No encontró nada.');if(h!=='per')L.push(modo==='jug'?'El DM te cuenta qué notás.':'Contale qué nota.');
 MSR='🎲 '+esc(d.h||'')+': <b>'+d.t+'</b> <small>('+esc((g.v||[]).join(' y '))+(g.m?(g.m<0?' − ':' + ')+Math.abs(g.m):'')+(g.b?' '+esc(g.b):'')+(g.x?' − '+Math.abs(g.x)+' agotado':'')+')</small> '+esc(L.join(' '));
 if(no.length)setHl('hh',no.map(z=>({a:z.a,b:z.b})));BUM='n';MSA='a';avisoMapa('🔎 '+f.nombre+' busca: '+d.t+'. '+L.join(' '));try{rtPing('dados')}catch(e){}masDone()}
var MS_OK=null,MSI=null,MSN=0,MSA='a',MSM=null,MSX='',MSSIG='',MS_YA=false,MSR=null;
function masF(){return modo==='jug'?miAct():ficha(sel)||turnoF()}
function masPre(){return modo!=='local'&&!TV&&!!S.cmb&&EFV.some(z=>z.ef.pre&&!(z.d&&z.d.ya)&&(z.mio||modo==='dm'))}
async function masInfo(f){const n=++MSN,k=f?f.id:'';let r;try{r=await sb.rpc('accion_info',{p_fa:k})}catch(e){return}
 if(r.error){if(faltaFn(r.error)&&MS_OK!==false){MS_OK=false;sbPintar()}return}const era=MS_OK;MS_OK=true;if(f){if((r.data||{}).fu)FURI[k]=r.data.fu;else delete FURI[k];mtPintar()}if(n===MSN&&f){MSI={f:k,...r.data};MSSIG='';pintarMas()}if(!era)sbPintar()}
const masBando=(f,g)=>g.id!==f.id&&!znF(g)&&(g.tipo==='criatura')!==(f.tipo==='criatura')&&!fichaTapada(g)&&!esMuerta(g)&&!esCaido(g);
// enemigos que lo tienen a la vista: sin cobertura de 3/4 o total entre los dos
const masVen=f=>S.fichas.filter(g=>masBando(f,g)&&raSano(g)&&!(estF(g)||[]).some(e=>e&&e.k==='cegado')).slice(0,20).filter(g=>cobDe(g,f).n<2&&!(v=>v&&v[1]&&v[1]!=='s')(visDe(f,g)));
const masPP=g=>{const d=g.tipo!=='pj'&&(crd(g)||{}).d,m=d&&/percepci[oó]n\s+pasiva\D{0,4}(\d{1,2})/i.exec(d.sentidos||'');return m?+m[1]:null};
function pintarMas(){const b=$('masBox');if(!b)return;const f=S.cmb&&!TV&&modo!=='local'?masF():null;b.hidden=!f;if(!f||SBK!=='mas'&&MTK!=='mas')return;
 if(MS_OK===false){const h='<p>⚠ Para usar esto corré setup_acciones.sql.</p>';if(MSSIG!==h){MSSIG=h;$('masIn').innerHTML=h}return}
 if(!MSI||MSI.f!==f.id){MSI={f:f.id};MSM=null;MSR=null;masInfo(f)}
 const jug=modo==='jug',tf=turnoF(),mio=jug?cmbMio():!!tf&&tf.id===f.id,x=INI.d&&INI.d.l.find(z=>z.f===f.id||f.tipo==='pj'&&z.t==='pj'&&z.j===f.jugador),ac=x&&x.acc||{},dis=MS_YA?' disabled':'',
  P=EFV.filter(z=>z.ef.pre&&(!jug||z.mio)),FU=furHtml(f,mio,ac,dis),A=efV(f).filter(z=>z.ef.esq||z.ef.sg),AL=S.fichas.filter(g=>masBando(f,g)&&mnDist(f,g)<=1),V=mio||!jug?masVen(f):[],md=MSM||MSI.m||'n';
 let h=P.map(z=>'<div class="msL">⏳ <b>'+esc(z.na||'')+'</b> tiene preparado: <b>'+esc(z.ef.pre)+'</b>'+(z.d&&z.d.ya?' <small>✔ Ya lo hizo.</small>':'<div class="csr"><button type="button" class="atT" data-ms="aho" data-id="'+z.id+'"'+dis+'>¡Ahora! <small>(gasta la Reacción)</small></button><button type="button" data-ms="qui" data-id="'+z.id+'"'+dis+'>✖ Dejarlo</button></div>')+'</div>').join('');
 h+=FU+A.map(z=>'<div class="msL">'+(z.ef.esq?'🛡 <b>'+esc(f.nombre)+'</b> está esquivando <small>hasta que empiece su próximo turno</small>':'🥷 <b>'+esc(f.nombre)+'</b> está escondido'+(z.ef.sg?': para encontrarlo hay que sacar <b>'+z.ef.sg+'</b> en Percepción':'')+(!jug&&z.ef.sg?(()=>{const L=S.fichas.filter(g=>masBando(f,g)&&(masPP(g)||0)>=z.ef.sg);return L.length?'<br><small>🔎 Lo nota con su Percepción pasiva: '+esc(L.map(g=>g.nombre).join(', '))+'</small>':''})():''))+' <button type="button" data-ms="qui" data-id="'+z.id+'"'+dis+'>✖</button></div>').join('');
 if(mio||!jug){const ya=ac[MSA],vel=velEf(f);
  h+=(mio?'<div class="csr"><span>Con:</span>'+[['a','⚔ Acción'],['b','⚡ Adicional']].map(([k,t])=>'<button type="button" data-ms="con" data-k="'+k+'" class="'+(MSA===k?'on':'')+'" aria-pressed="'+(MSA===k)+'">'+t+'</button>').join('')+(ya?'<small>⚠ Ya la usaste en este turno.</small>':'')+'</div>':'<small>No es el turno de '+esc(f.nombre)+': no gasta ninguna acción.</small>')+
  (MSR?'<div class="msL">'+MSR+'</div>':'')+
  '<div class="msF"><button type="button" data-ms="esq"'+dis+'>🛡 Esquivar</button><small>Hasta su próximo turno lo atacan con desventaja y salva Destreza con ventaja.'+(vel===0?' <b>⚠ Con velocidad 0 no sirve.</b>':'')+'</small></div>'+
  '<div class="msF"><b>🤝 Ayudar</b><div class="csr">'+(AL.length?AL.map(g=>'<button type="button" data-ms="ayu" data-id="'+esc(g.id)+'"'+dis+'>contra '+esc(g.nombre)+'</button>').join(''):'<small>No hay enemigos a '+valTxt(5)+'.</small>')+'</div><small>El próximo ataque de un aliado contra ese enemigo va con ventaja.</small></div>'+
  '<div class="msF"><div class="csr"><button type="button" data-ms="esc"'+dis+'>🥷 Esconderse</button><select data-ms="mod" aria-label="Cómo tira Sigilo"'+dis+'>'+[['n','Normal'],['v','Ventaja'],['d','Desventaja']].map(([k,t])=>'<option value="'+k+'"'+(md===k?' selected':'')+'>'+t+'</option>').join('')+'</select>'+suBtn()+'<span>Sigilo '+(MSI.s==null?'…':(MSI.s<0?'−':'+')+Math.abs(MSI.s))+' contra 15</span></div>'+(MSI.p?'<small>⬇ '+esc(MSI.p)+'</small>':'')+
   (V.length?'<small><b>⚠ Lo ve'+(V.length>1?'n':'')+': '+esc(V.map(g=>g.nombre).join(', '))+'.</b> Hace falta cobertura de 3/4 o total, o mucha oscuridad. '+(jug?'Preguntale al DM.':'Decidís vos.')+'</small>':'<small>Si pasa queda Invisible hasta que ataque, lance un conjuro o lo encuentren.</small>')+'</div>'+
  buHtml(f,dis)+'<div class="msF"><b>⏳ Preparar</b><div class="csr"><input type="text" id="msX" maxlength="140" placeholder="Si abren la puerta, le tiro una flecha" aria-label="Qué prepara y cuándo"'+dis+'><button type="button" data-ms="pre"'+dis+'>Preparar</button></div><small>Lo ve'+(jug?'n vos y el DM':' solo su dueño y vos')+'. Cuando pase, tocás ¡Ahora! y gasta la Reacción.</small></div>'}
 if(h===MSSIG)return;const act=document.activeElement;if(act&&act.id==='msX'&&MSSIG&&!MS_YA&&$('masIn').dataset.f===f.id&&(mio||!jug))return;
 MSSIG=h;$('masIn').dataset.f=f.id;$('masIn').innerHTML=h;const i=$('msX');if(i)i.value=MSX}
async function masHacer(k,o){const f=masF();if(!f||MS_YA)return;const jug=modo==='jug',tf=turnoF(),mio=jug||!!tf&&tf.id===f.id;
 if(k==='pre'&&!MSX.trim()){avisoMapa('⏳ Escribí qué preparás y cuándo lo hacés.');$('msX').focus();return}
 const md=MSM||null;if(document.activeElement&&document.activeElement.id==='msX')document.activeElement.blur();MS_YA=true;pintarMas();let r;try{r=await sb.rpc('accion_hacer',{p:{fa:f.id,k,a:mio?MSA:null,fo:o||null,m:md,x:k==='pre'?MSX:null}})}catch(e){r={error:e}}MS_YA=false;
 if(r.error){avisoMapa('⚠ '+(faltaFn(r.error)?'Corré setup_acciones.sql.':r.error.message||r.error));MSSIG='';pintarMas();return}
 const d=r.data||{};MSR=null;let t=k==='esq'?'🛡 '+f.nombre+' esquiva hasta su próximo turno.':k==='ayu'?'🤝 El próximo ataque de un aliado contra '+(d.o||'')+' va con ventaja.':k==='pre'?'⏳ '+f.nombre+' dejó algo preparado.':'🥷 Sigilo '+d.t+': '+(d.ok?f.nombre+' queda escondido.':'no alcanza, no se esconde.');
 if(k==='pre')MSX='';if(k==='esc'){MSM=null;const g=(d.d||[])[0]||{};MSR='🎲 Sigilo: <b>'+d.t+'</b> <small>('+esc((g.v||[]).join(' y '))+(g.m?(g.m<0?' − ':' + ')+Math.abs(g.m):'')+(g.b?' '+esc(g.b):'')+(g.x?' − '+Math.abs(g.x)+' agotado':'')+')</small> '+(d.ok?'✅ Se escondió.':'❌ Necesitaba 15.')}
 MSA='a';avisoMapa(t);masDone()}
function masDone(){MSSIG='';EXK=null;try{navigator.vibrate&&navigator.vibrate(40);rtPing('tablero');rtPing('combate')}catch(e){}ver(true);iniCargar(true);masInfo(masF());pintarMas()}
async function masId(fn,id){if(MS_YA)return;MS_YA=true;pintarMas();let r;try{r=await sb.rpc(fn,{p_id:+id})}catch(e){r={error:e}}MS_YA=false;if(r.error)avisoMapa('⚠ '+(r.error.message||r.error));masDone()}
$('masIn').addEventListener('click',e=>{const b=e.target.closest('button[data-ms]');if(!b||b.disabled)return;const k=b.dataset.ms;
 if(k==='con'){MSA=b.dataset.k;pintarMas()}else if(k==='fur')furHacer(true);else if(k==='furx')furHacer(false);else if(k==='oso')return;else if(k==='bus')buHacer(b.dataset.k);else if(k==='aho')masId('accion_ahora',b.dataset.id);else if(k==='qui')masId('efecto_quitar',b.dataset.id);else masHacer(k,b.dataset.id)});
$('masIn').addEventListener('change',e=>{if(e.target.dataset.ms==='mod')MSM=e.target.value;if(e.target.dataset.ms==='bum')BUM=e.target.value;if(e.target.dataset.ms==='oso')FUOSO=e.target.checked});
$('masIn').addEventListener('input',e=>{if(e.target.id==='msX')MSX=e.target.value});
$('masIn').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='msX'){e.preventDefault();masHacer('pre')}});

/* ---------- ⚡ ataques de oportunidad (setup_oportunidad.sql) ----------
   El servidor anota quién puede pegarle a la ficha del turno cuando se aleja (tablero_caminar / tablero_volar) y manda la lista en tablero_ver (opo).
   A cada jugador le llega lo de su PJ; a quien dirige, todo, y decide lo de criaturas y NPC. Pegarle abre ⚔ Atacar con AT.op = el aviso (a 5 pies, sin cobertura, gasta la Reacción). */
var OPO=null,OPOMX=0,OPOSIG='',OP_YA=false;
const opOn=()=>!!OPO&&S.oport!==false;
// enemigos pegados a f que podrían pegarle si se aleja (solo los que se ven; el servidor hace la cuenta fina)
const opCerca=f=>opPuede(f).filter(x=>mnDist(x,f)<=1);
const ETINC_OP=['incapacitado','aturdido','inconsciente','paralizado','petrificado','cegado'];
const cmbEsta=f=>{const L=INI.d&&INI.d.l;if(!Array.isArray(L))return true;const x=L.find(o=>(o.f&&o.f===f.id)||(f.tipo==='pj'&&!!f.jugador&&o.j===f.jugador));return !!x&&!x.m&&!(x.acc&&x.acc.r)};
function retHtml(f){if(!opOn())return '';const r=OPO.r,ds=OP_YA?' disabled':'',L=opCerca(f),b=(k,t)=>!r||r===k?'<button type="button" data-ret="'+k+'"'+(r===k?' class="corOn"':'')+ds+'>'+(r===k?'↩ Deshacer':t)+'</button>':'';
 return '<div class="trow"><b title="En este turno moverse no provoca ataques de oportunidad">🚪 '+(r?'Se retira':'Retirarse')+'</b> '+b('a','⚔ Como Acción')+b('b','⚡ Como Adicional')+'</div>'+
  (r?'<small>En este turno moverse no provoca ataques.</small>':OPO.g&&MVI&&OPO.g>(MVI.g|0)?'<div class="opW">🏃 Retirada: los próximos '+valTxt(OPO.g-(MVI.g|0))+' no provocan ataques.</div>':L.length&&pelOn()?'<div class="opW">⚡ Si se aleja, puede'+(L.length>1?'n':'')+' pegarle: '+esc(L.map(x=>x.nombre).join(', '))+'</div>':'')}
async function opRetirar(k){const f=MVI&&ficha(MVI.f);if(!f||OP_YA)return;const on=!OPO.r;OP_YA=true;pintarAg();let r;
 try{r=await sb.rpc('tablero_retirar',{p_id:f.id,p_k:k,p_on:on})}catch(e){r={error:e}}OP_YA=false;
 if(r.error){aviso(r.error.message||String(r.error));pintarAg();return}
 if(OPO)OPO.r=r.data||null;pintarCmb();pintarAg();avisoMapa(on?'🚪 '+f.nombre+' se retira: en este turno puede alejarse sin que le peguen (usó su '+(k==='a'?'Acción':'Acción adicional')+').':'↩ Se deshizo la retirada.');
 try{rtPing('combate');rtPing('tablero')}catch(e){}iniCargar(true)}
const opTxt=(x,f)=>{const L=x&&Array.isArray(x.op)?x.op:[];return L.length?' ⚡ Al alejarse, '+L.join(', ')+' puede'+(L.length>1?'n':'')+' pegarle.'+(x.pa?' ⏸ Esperá a que el DM decida: después seguís con lo que te queda.':''):''};
/* ---------- ⏸ freno al descubrir una criatura (setup_freno.sql) ----------
   S.pau: a quien dirige le llega {id, man, de quién descubrió, l [{id,n}], c (hay combate: no frena a los demás)}; a los jugadores, solo 1. FRMIN = aviso que ya achicó (vuelve con ⏸ de la barra izquierda) */
var FR_OK=false,FRMIN=0,FRSIG='',FRV=0,FR_YA=false;
function frAlto(){if(modo!=='jug'||TV||!S.pau)return false;avisoMapa('⏸ El DM frenó el movimiento: esperá un momento.');return true}
function frVi(t){avisoMapa(t);try{navigator.vibrate&&navigator.vibrate([120,60,120])}catch(e){}}
async function frMandar(p){if(FR_YA&&p.op!=='auto')return false;FR_YA=true;let r;try{r=await sb.rpc('tablero_freno',{p})}catch(e){r={error:e}}FR_YA=false;if(r.error){aviso(r.error.message||String(r.error));ver(true);return false}try{rtPing('tablero')}catch(e){}ver(true);return true}
function frBoton(){if(!S.pau){FRMIN=0;frMandar({op:'pausa'});return}FRMIN=FRMIN===S.pau.id?0:S.pau.id;pintarFr()}
// ⚡ la pausa por un ataque de oportunidad: mientras hay uno por decidir manda el cartel de abajo (#opOv); después, hasta que se cierra el ataque, este
const opPend=()=>!!OPO&&(OPO.l||[]).some(x=>!x.j);
function opSigue(){if(modo==='dm'&&S.pau&&S.pau.op&&!opPend())frMandar({op:'opo'})}
function pintarFr(){const o=$('frOv');if(!o)return;const dm=modo==='dm',p=TV||dm&&S.pau&&S.pau.op&&!(S.pau.l||[]).length&&!S.pau.man&&opPend()?null:S.pau;let h='';
 if(p&&!dm)h='<b>⏸ El DM frenó el movimiento</b>';
 else if(p&&p.id!==FRMIN){const L=p.l||[],q=L.map(x=>esc(x.n)).join(', '),v=L.length>1;
  h='<div class="frT"><b>'+(L.length?'👁 '+esc(p.de||'Alguien')+' descubrió a: '+q:p.op?'⚡ Todos esperan el ataque de oportunidad':'⏸ Movimiento en pausa')+'</b><button type="button" data-fr="min" title="Achicar">➖</button></div>'+
   '<small>'+(p.op&&!L.length?'Siguen solos cuando cierres el ataque.':p.c?'No '+(v?'están':'está')+' en este combate.':'Los jugadores no se pueden mover hasta que decidas.')+'</small><div class="frB">'+
   (p.c?'<button type="button" class="si" data-fr="sumar">➕ Sumar'+(v?'las':'la')+' al combate</button><button type="button" data-fr="seguir">✔ Dejarla'+(v?'s':'')+' afuera</button>':
    (S.cmb?'':'<button type="button" class="si" data-fr="ini">⚔ Tirar iniciativa</button>')+'<button type="button" data-fr="seguir">▶ Que sigan</button>')+'</div>';
  if(L.length&&FRV!==p.id){FRV=p.id;try{navigator.vibrate&&navigator.vibrate([150,80,150])}catch(e){}}}
 o.hidden=!h;o.classList.toggle('ju',!dm);if(h!==FRSIG){FRSIG=h;o.innerHTML=h}}
$('frOv').addEventListener('click',async e=>{const b=e.target.closest('[data-fr]'),p=S.pau;if(!b||!p||modo!=='dm'||FR_YA)return;const k=b.dataset.fr,ids=new Set((p.l||[]).map(x=>x.id));
 if(k==='min'){FRMIN=p.id;pintarFr();return}
 if(k==='ini'){FRMIN=p.id;pintarFr();abrirCmb(null,ids);avisoMapa('⏸ Siguen frenados hasta que empiece el combate. Para soltarlos: ⏸ en la barra ❯.');return}   // al empezar el combate la base saca la pausa sola
 const sg=p.op?'vio':'seguir';   // con un ataque de oportunidad por decidir, solo se cierra lo del descubrimiento
 if(k==='sumar'){if(await frMandar({op:sg,id:p.id}))abrirCmb(ids);return}
 if(k==='seguir')frMandar({op:(p.l||[]).length?sg:'seguir',id:p.id})});
['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>$('frOv').addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
/* ✨ Lanzador de guerra (fichas.datos.concV): en vez de pegarle, un conjuro. CJT.op = {id del aviso, m ficha que se aleja, n}.
   Mientras está puesto, ✨ Magia muestra solo lo que se lanza con una acción contra esa única criatura, y el objetivo no se cambia. Al lanzar gasta la Reacción y cierra el aviso (cjTrasLanzar). */
const opApto=(F,e)=>{const R=LECTOR.lee(e);return !e.acn&&!e.inv&&!e.cad&&cjAc(e)==='a'&&!/minut|hora|hour/.test(sinTil(String(e.tc||'')).toLowerCase())&&!R.ar&&!efP(e)&&znK(F,e)===''&&!/impacto certero|golpe certero|true strike|mastin|\bmuro\b|cordon de flechas|viento acerado|compulsion|en masa|apariencia/.test(sinTil(e.n).toLowerCase())&&(cqOn(F,e)||csVa(F,e)||cuOn(F,e)&&cuAp(e).k==='dano')};
const opVive=()=>!!OPO&&!!CJT.op&&(OPO.l||[]).some(x=>+x.id===+CJT.op.id);
function opMagia(){if(modo!=='jug'||!mtOn())return false;cjCargar();if(!CJT.F||!CJT.F.concV)return false;const F=cjFuente();return !!F&&!fsDe(F.f)&&F.lista.some(x=>opApto(F,x.e))}
function opFuera(){if(MTK==='mag')mtCerrar();else CJT.op=null;avisoMapa('⚡ Ya pasó el momento de reaccionar: no se gastó nada.')}
// deja puesto al que se aleja: todos los rayos o dardos van contra él
function opFija(F){const x=cjAbierto(F),id=CJT.op.m;if(!x||CJT.ocu||CJT.at)return;const e=x.e;if(csOn(F,e)){if(CJT.ob.size!==1||!CJT.ob.has(id)){CJT.ob.clear();CJT.ob.add(id);marcarAfec()}return}
 const n=cqOn(F,e)?cqN(F,e):cuOn(F,e)?cuN(F,e):0;if(CJT.aq.length!==n||CJT.aq.some(i=>i!==id)){CJT.aq=Array(n).fill(id);marcarAfec()}}
function pintarOp(){const o=$('opOv');if(!o)return;if(CJT.op&&!CJT.ocu&&!opVive()){opFuera();return}const dm=modo==='dm',L=opOn()&&S.cmb&&!TV&&!(AT&&AT.op)&&!CJT.op?OPO.l||[]:[],mio=x=>dm?!x.j:true,mx=Math.max(0,...L.filter(mio).map(x=>+x.id)),dis=OP_YA?' disabled':'',nm=(id,n)=>esc((ficha(id)||{}).nombre||n||'?'),n=L.filter(mio).length,mag=n>0&&opMagia();
 if(mx>OPOMX){OPOMX=mx;try{navigator.vibrate&&navigator.vibrate([90,50,90])}catch(e){}}
 const h=L.length?'<div class="fmT"><b>'+(dm&&S.pau&&S.pau.op?'⏸ ':'')+'⚡ Ataque de oportunidad</b>'+(dm&&n>1?'<button type="button" data-op="nadie"'+dis+'>Dejar ir a todos</button>':'')+'</div>'+L.map(x=>{const q=' data-id="'+x.id+'"'+dis;
   return '<div class="opF"><div>'+(dm?'<b>'+nm(x.f,x.fn)+'</b> puede pegarle a <b>'+nm(x.m,x.mn)+'</b>, que se aleja.'+((ficha(x.f)||{}).vis===false?' <small>🙈 Los jugadores no la ven.</small>':''):'<b>'+nm(x.m,x.mn)+'</b> se aleja de vos.')+(dm&&x.j?' <small>⏳ Lo decide su jugador.</small>':'')+'</div><div class="atM">'+
    (mio(x)?'<button type="button" class="atT" data-op="si"'+q+'>⚔ Pegarle'+(dm?'':' <small>(gasta tu Reacción)</small>')+'</button>':'')+(mag&&mio(x)?'<button type="button" data-op="mag"'+q+'>✨ Lanzarle un conjuro</button>':'')+'<button type="button" data-op="no"'+q+'>Dejarlo ir</button></div></div>'}).join(''):'';
 if(h===OPOSIG)return;OPOSIG=h;o.innerHTML=h;o.hidden=!h}
async function opCerrar(id,usa){let r;try{r=await sb.rpc('oport_cerrar',{p_id:id,p_usa:usa})}catch(e){r={error:e}}
 if(r.error){aviso(r.error.message||String(r.error));return}if(OPO&&Array.isArray(OPO.l))OPO.l=OPO.l.filter(x=>id==null?x.j:+x.id!==+id);try{rtPing('tablero');if(usa)rtPing('combate')}catch(e){}iniCargar(true)}
$('opOv').addEventListener('click',async e=>{const b=e.target.closest('[data-op]');if(!b||OP_YA||!OPO)return;const k=b.dataset.op,x=(OPO.l||[]).find(z=>+z.id===+b.dataset.id);
 if(k==='mag'){const o=x&&ficha(x.m);if(!o||fichaTapada(o)){avisoMapa('Ya no se ve a '+((x&&x.mn)||'quien se alejó')+' en el mapa: pedile al DM que lo resuelva.');return}
  if(MTK!=='mag')mtAbrir('mag');cjCerrar(true);CJT.q='';CJT.op={id:x.id,m:o.id,n:o.nombre};pintarOp();cjPintar(true);mtPintar();return}
 if(k==='si'){if(!x)return;const f=ficha(x.f),o=ficha(x.m);if(!f||!o||fichaTapada(o)){avisoMapa('Ya no se ve a '+(x.mn||'quien se alejó')+' en el mapa: '+(modo==='dm'?'resolvelo a mano.':'pedile al DM que lo resuelva.'));return}
  if(modo==='jug'){if(mtK())mtCerrar();if(SBK)sbCerrar()}if(REG_ON)$('bReg').click();MEPL=false;const p=atAbrir(f.id,o.id,x.id);pintarOp();mtPintar();await p;return}
 OP_YA=true;pintarOp();try{await opCerrar(k==='nadie'?null:+b.dataset.id,false)}finally{OP_YA=false}pintarOp()});
['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>$('opOv').addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
// con un ataque de oportunidad solo sirven los golpes cuerpo a cuerpo, y se mide como si todavía estuviera al lado
function atLista(f){const L=atLista0(f);return f&&f.tipo==='pj'&&S.cmb&&(AT&&AT.op||!enSuTurno(f))?L.map(w=>w.gr?{...w,d:grSin(w.d,w.gr),gr:0}:w):L}   // Maestro en armas pesadas suma solo en la acción de Atacar de su turno
const grSin=(d,g)=>{const m=/^(.*?)([+-]\d+)$/.exec(d);if(!m)return d;const n=+m[2]-g;return m[1]+(n?(n>0?'+':'')+n:'')};
function atLista0(f){const L=(famDe(f)===2&&AT&&AT.dt?atArmas(f).map(w=>famTi(w,AT.dt)):atArmas(f)).filter(w=>w.rg!=='cu2'||!(AT&&AT.op)&&cu2Ok(f));if(!AT||!AT.op)return L;const C=L.filter(w=>!w.al||w.al.me>0);return (C.length?C:L).map(w=>({...w,op:1}))}

/* cartel del DM: los ataques de los jugadores, con la CA y si pega (solo le llegan a quien dirige) */
function atOvEl(){let o=$('atOv');const p=document.fullscreenElement||document.body;
 if(!o){o=document.createElement('div');o.id='atOv';o.hidden=true;['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>o.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));o.addEventListener('click',atOvClick);
  o.addEventListener('input',e=>{const i=e.target,f=i.dataset.agd!==undefined&&ficha(i.dataset.id);if(!f)return;(AGS[f.id]=AGS[f.id]||{}).d=i.value;const c=i.closest('.trE').querySelector('[data-agcd]');if(c)c.textContent=aguSt(f).cd??'?'});o.addEventListener('focusout',e=>{if(e.target.dataset.agd!==undefined)setTimeout(pintarAtOv,250)})}
 if(o.parentNode!==p)p.appendChild(o);return o}
async function atEvCargar(){if(modo!=='dm'||!AT_OK)return;if(!S.cmb)return false;let r;try{r=await sb.rpc('ataques_ev')}catch(e){return false}
 if(r.error){if(faltaFn(r.error)){AT_OK=false;return}return false}ATEV=(Array.isArray(r.data)?r.data:[]).map(gaLee);
 if(ATEV.length)await Promise.all([atCargar(ATEV.flatMap(e=>[ficha(e.fo),ficha(e.fa)]).filter(f=>f&&!f.cas)),vidaCargar()]).catch(()=>{});pintarAtOv()}
// "🩹 Si pega: Envenenado (fin)": el estado que deja un conjuro de ataque viaja en la nota
const atNota=e=>{const m=/^🩹 Si pega: ([^(·]+) \((fin|inicio|dura)\)/.exec(e.nt||''),k=m&&Object.keys(ETK).find(k=>ETK[k].n===m[1]);return k?{k,eu:m[2]==='inicio'?'ini':m[2]==='dura'?'':'fin',r:e.nt.slice(m[0].length).replace(/^ · /,'')}:{r:e.nt||''}};
// cobertura de cada ataque que llega: se calcula una sola vez, con las fichas donde estaban al atacar; el DM la cambia con un toque
var ATCOB=new Map();
function evCob(e){const k=+e.id,h=ATCOB.get(k);if(h)return h;const c=/🎯 Se mide desde otro punto|👻 Lo entrega|⚡ Ataque de oportunidad/.test(e.nt||'')?{n:0,q:''}:(z=>z.n<3&&/🎯 Lanzador preciso/.test(e.nt||'')?{n:0,q:''}:z)(cobDe(ficha(e.fa),ficha(e.fo)));if(!CARGAS&&(!MU_OK||MULISTO)){if(ATCOB.size>80)ATCOB.clear();ATCOB.set(k,c)}return c}
const evRd=e=>e.d==null?{n:0,h:''}:rdDano(ficha(e.fo),e.ti,e.d,e.tir,e.cr);
const evCA=e=>e.fo[0]==='@'?Infinity:cobCA(atCA(ficha(e.fo)),evCob(e).n);
// ⚔ maestría Rozar: si el ataque falla, igual hace el modificador de la característica (setup de la Ficha: ma 'graze')
const gzDe=e=>{const f=ficha(e.fa);return f&&f.tipo==='pj'&&(atArmas(f).find(w=>w.n===e.ar)||{}).gz||0},gzBtn=(e,p,q)=>{const n=p===false?gzDe(e):0,o=n&&ficha(e.fo);return o&&hpDe(o)?'<button type="button" data-ao="r"'+q+' class="atT" title="Maestría Rozar: aunque falle, hace este daño">⚔ Rozar: '+n+'</button>':''};
// 🛡 Parada: la reacción de una criatura que sube su CA contra el golpe que le acaba de pegar → {n, v, x, si alcanza}
function parDe(e,ca){const o=ficha(e.fo),a=ficha(e.fa),d=crd(o),r=d&&d.d&&ACCN.rasgos(d.d).par,h=r&&hpDe(o),c=h&&h.c;if(!c||c.hp<=0||e.nat>=20||c.acc&&c.acc.r||ca==null||atPega(e,ca)!==true||(estF(o)||[]).some(x=>x&&(x.k==='incapacitado'||(ETINC[x.k]||[]).includes('incapacitado'))))return null;
 if(r.m){const w=a&&(atArmas(a)||[]).find(w=>w.n===e.ar),l=w&&w.al;if(!l||!(l.me>0)||atPies(a,o)>Math.max(5,l.me))return null}return{...r,c:c.id,si:atPega(e,ca+r.v)===false}}
const parH=(e,ca,q)=>{const p=parDe(e,ca);return!p?'':p.si?'<div class="atM"><button type="button" data-ao="p"'+q+' class="atT" title="Gasta su Reacción">🛡 '+esc(p.n)+' (+'+p.v+' CA): el golpe falla</button></div>':'<div><small>🛡 '+esc(p.n)+' (+'+p.v+' CA) no le alcanza.</small></div>'};
function pintarAtOv(){if(modo!=='dm'||TV)return;const EA=document.activeElement;if(EA&&EA.dataset&&EA.dataset.agd!==undefined)return;const AL=aguLista(),ML=mxLista(),NL=noqLista(),GL=geLista(),L=S.cmb?ATEV.filter(e=>+e.id>ATMIN):[],mx=Math.max(0,...L.map(e=>+e.id));
 const VI=L.slice(-10),li=VI.filter(e=>e.d!=null&&atPega(e,evCA(e))===true&&hpDe(ficha(e.fo)||{})),h=aguHtml(AL)+mxHtml(ML)+noqHtml(NL)+(li.length>1?'<div class="atM"><button type="button" class="atT" data-ao="t"'+(AT_YA?' disabled':'')+'>❤ Descontar los '+li.length+' que pegaron ('+li.reduce((a,e)=>a+evRd(e).n,0)+')</button></div>':'')+VI.map(e=>{if(e.fo[0]==='@')return '<div class="trE"><div><b>'+esc(e.na||'?')+'</b> → <b>🎯 una casilla vacía</b> <small>'+esc(e.ar||'')+'</small></div><div class="atN">No había nadie: <b class="no">❌ falla</b> <small>(sacó '+e.t+(e.d!=null?', daño '+e.d:'')+')</small></div><small>El jugador solo va a leer que no le pegó.</small><div class="atM"><button type="button" class="atT" data-ao="0" data-id="'+e.id+'"'+(AT_YA?' disabled':'')+'>No le pegó</button></div></div>';
  const nt=atNota(e),o=ficha(e.fo),cb=evCob(e),ca=evCA(e),p=atPega(e,ca),v=o&&hpDe(o),z=evRd(e),q=' data-id="'+e.id+'"'+(AT_YA?' disabled':'');
  return '<div class="trE"><div><b>'+esc(e.na||'?')+'</b> → <b>'+esc(o?o.nombre:e.no||'?')+'</b> <small>'+esc(e.ar||'')+(v&&v.hp!=null?' · '+hpTxt(v):'')+'</small></div>'+
   '<div class="atN">🎲 <b>'+e.t+'</b> contra CA <b>'+cobCAt(atCA(o),cb.n)+'</b> '+atVeo(e,ca)+(e.cr&&e.nat!==1?' 💥':'')+' <small>(d20: '+e.nat+')</small></div>'+(cb.n?'<div class="cobT">'+cobTxt(cb)+'</div>':'')+(e.nat===1?'':cobBtns(cb.n,'data-ao="c" data-id="'+e.id+'"',AT_YA))+parH(e,ca,q)+(e.cas?'<div><small>🎯 <b>Adivinó:</b> atacó esa casilla sin verlo.'+((v=>v&&v[1]&&v[1]!=='s')(visDe(ficha(e.fa),o))?' El otro tampoco lo ve: se anulan y podía tirar un solo dado.':'')+'</small></div>':'')+(/🎵/.test(e.nt||'')?'<div><small>🎵 Le sumó su Inspiración bárdica ('+esc((/🎵(\+\d+)/.exec(e.nt)||[])[1]||'')+').</small></div>':'')+(nt.k?'<div><small>🩹 Si pega queda '+ETK[nt.k].ic+' '+ETK[nt.k].n+(nt.eu?' hasta el '+(nt.eu==='ini'?'principio':'final')+' del próximo turno de '+esc(e.na||'?'):'')+'.</small></div>':'')+(nt.r?'<div><small class="no">'+esc(nt.r)+'</small></div>':'')+
   (e.d!=null?'<div>Daño: <b>'+e.d+'</b> '+esc(rdTi(e.ti))+'</div>'+gaTxt(e)+z.h+'<div class="atM">'+(v?'<button type="button" data-ao="1"'+q+' class="'+(p===false?'':'atT')+'">'+rdBot(z,nt.k?' y '+ETK[nt.k].ic:'')+'</button>'+(z.h?'<button type="button" data-ao="3"'+q+'>Entero ('+e.d+')</button>':'')+'<button type="button" data-ao="2"'+q+'>½ ('+Math.floor(e.d/2)+')</button>':'<small>No está en el combate.</small>')+'<button type="button" data-ao="0"'+q+' class="'+(p===false?'atT':'')+'">Ignorar</button>'+gzBtn(e,p,q)+'</div>':
    '<div class="atM">'+(p===false?'':'<small>⏳ Falta que tire el daño.</small>')+'<button type="button" data-ao="0"'+q+'>'+(p===false?'OK':'Cerrar')+'</button>'+gzBtn(e,p,q)+'</div>')+'</div>'}).join('')+geHtml(GL),gx=Math.max(0,...GL.map(e=>+e.id));
 if(gx>GEMX){try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}GEMX=gx}
 if(mx>ATMX){try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}ATMX=mx}
 if(h===ATSIG&&(!h||$('atOv')&&!$('atOv').hidden))return;ATSIG=h;
 if(!h){const o=$('atOv');if(o)o.hidden=true;return}
 const o=atOvEl();o.innerHTML='<div class="fmT"><b>'+(AL.length?NL.length||L.length||GL.length?'⚔ Para confirmar':'🧟 ¿Aguanta?':ML.length?'🩸 Sin vida máxima':NL.length?L.length||GL.length?'⚔ Para confirmar':'💀 ¿Muerto o noqueado?':GL.length?L.length?'⚔ Para confirmar':'✨ Conjuros para confirmar':'⚔ Ataques de los jugadores')+'</b><button type="button" data-ao="x" title="Más tarde: vuelve con lo próximo que llegue">✖</button></div>'+h;o.hidden=false}
async function atOvClick(ev){const b=ev.target.closest('button[data-ao]');if(!b||AT_YA)return;let k=b.dataset.ao;
 if(k==='p'){const e=ATEV.find(x=>+x.id===+b.dataset.id),p=e&&parDe(e,evCA(e)),o=e&&ficha(e.fo);if(!p)return;AT_YA=true;pintarAtOv();let r;try{r=await sb.rpc('acc_marcar',{p_c:p.c,p_k:'r',p_on:true})}catch(x){r={error:x}}AT_YA=false;if(r.error){avisoAt(r.error.message||String(r.error));pintarAtOv();return}
  const h=hpDe(o);if(h&&h.c)h.c.acc={...(h.c.acc||{}),r:1};iniCargar(true);avisoMapa('🛡 '+o.nombre+' usó '+p.n+': el golpe falla.'+(p.x?' '+p.x:''));k='0'}
 if(k==='mm'||k==='mn'){const f=ficha(b.dataset.id);MXM.delete(b.dataset.id);if(k==='mm'&&f){AT_YA=true;pintarAtOv();try{await mxMuere(f)}finally{AT_YA=false}}pintarAtOv();return}
 if(k==='nm'||k==='nq'){const f=ficha(b.dataset.id);if(k==='nm'||!f){NOQ.delete(b.dataset.id);MUSIG='';muMira();pintarAtOv();return}AT_YA=true;pintarAtOv();try{await noquear(f)}finally{AT_YA=false;pintarAtOv()}return}
 if(['arad','acri','at','as','an'].includes(k)){const f=ficha(b.dataset.id);if(!f)return;const s=AGS[f.id]=AGS[f.id]||{},o=aguSt(f);if(k==='arad')s.rad=!o.rad;else if(k==='acri')s.cri=!o.cri;else if(k==='at'){if(o.cd==null){aviso('Escribí cuánto daño recibió: la CD es '+o.r.b+' más ese daño.');return}s.v=cjAzar(20)}else{AT_YA=true;pintarAtOv();try{await aguCierra(f,k==='as')}finally{AT_YA=false}}pintarAtOv();return}
 if(k==='x'){aguLista().forEach(f=>ZMX.add(f.id));NOQ.clear();MUSIG='';muMira();ATMIN=Math.max(ATMIN,...ATEV.map(e=>+e.id));GEMIN=Math.max(GEMIN,...GEV.map(e=>+e.id));pintarAtOv();return}
 if(k[0]==='g'){geResolver(k,b.dataset.id);return}
 if(k==='c'){const id=+b.dataset.id,n=+b.dataset.c,a=ATCOB.get(id);ATCOB.set(id,a&&a.n===n?a:{n,q:''});pintarAtOv();return}
 const Q=k==='t'?ATEV.filter(e=>+e.id>ATMIN&&e.d!=null&&atPega(e,evCA(e))===true&&hpDe(ficha(e.fo)||{})):ATEV.filter(x=>+x.id===+b.dataset.id);if(!Q.length)return;AT_YA=true;pintarAtOv();
 if(k==='r'){try{const e=Q[0],o=ficha(e.fo),n=gzDe(e),w=atArmas(ficha(e.fa)).find(w=>w.n===e.ar)||{},r=await sb.rpc('ataque_listo',{p_ev:e.id,p_on:false});
   if(r.error)avisoAt(r.error.message||String(r.error));else{if(r.data===true&&o&&n){while(VIDA_YA)await new Promise(z=>setTimeout(z,120));await vidaAplicar([{f:o,d:-rdDano(o,rdTipo(w),n,null,false).n,cc:noqMe(ficha(e.fa),o,w),ti:rdTipo(w)}])}ATEV=ATEV.filter(x=>+x.id!==+e.id)}}finally{AT_YA=false}
  atPing();pintarAtOv();atEvCargar();return}
 try{for(const e of Q){const z=evRd(e),n=k==='2'?Math.floor(e.d/2):k==='3'?e.d|0:z.n,nt=atNota(e),r=await sb.rpc('ataque_listo',{p_ev:e.id,p_on:k!=='0'});if(!r.error&&(k==='1'||k==='t'))rxUsa(ficha(e.fo),e.ti);
  if(r.error){avisoAt(r.error.message||String(r.error));break}
  else{if(r.data===true&&k!=='0'&&(n>0||z.h)){const o=ficha(e.fo);if(o){while(VIDA_YA)await new Promise(z=>setTimeout(z,120));const a0=ficha(e.fa),dv=devL(a0,o,pkMe(a0,o,(atArmas(a0)||[]).find(w=>w.n===e.ar)));if(n>0)await vidaAplicar([{f:o,d:-n,cc:noqMe(a0,o,(atArmas(a0)||[]).find(w=>w.n===e.ar)),ti:e.ti,cr:e.cr,g:pkG(ficha(e.fa),o,(atArmas(ficha(e.fa))||[]).find(w=>w.n===e.ar)||{n:e.ar,al:null},{t:e.t,nat:e.nat,cr:e.cr,cob:evCob(e).n})}]);await vexPone(ficha(e.fa),o,e.ar,n);if(nt.k&&e.d!=null)await atEstado(o,nt.k,nt.eu,ficha(e.fa));if(/🩸 Recupera/.test(e.nt||''))await vampi(ficha(e.fa),n);await znTira(e.fa,e.fo,e.ar,e.nt);{const a=ficha(e.fa);if(a&&(a.tipo!=='pj'||fsDe(a))&&!esMuerta(o))await riPone(a,o,e.ar,n,null,{ti:e.ti,tot:e.d|0,tir:e.tir,cr:e.cr});await gaLanza(a,o,e.ga,e.tir)}if(/🌟 Si pega/.test(e.nt||''))await efPega(e.fa,e.fo,e.ar,+((/deja su efecto N(\d)/.exec(e.nt)||[])[1])||0);if(dv.length)await devPega(a0,o,dv)}else avisoAt('No encuentro esa ficha en este mapa: descontalo a mano.')}
   ATEV=ATEV.filter(x=>+x.id!==+e.id)}}}
 finally{AT_YA=false}atPing();pintarAtOv();atEvCargar()}
function atIniciar(){if(TV||modo==='local')return;hpbPintar();geCargar();pkIniciar();if(modo!=='dm')return;
 const z=()=>{atEvCargar();geCargar()};puOye('at',atEvCargar,{max:()=>ATEV.length?12000:150000});puOye('go',geCargar,{max:()=>GEV.length?12000:150000});atEvCargar();rtIniciar('ataque',()=>puVivo()?puYa():z());let n=0;setInterval(()=>{if(puVivo()||document.hidden||!S.cmb)return;n++;if(ATEV.length||GEV.length||n%2===0)z()},4000)}

/* ---------- 🛡 conjuros que se resuelven solos (setup_tablero23.sql) ---------- */
// Al lanzar un conjuro con salvación desde ✨: el servidor tira el daño una vez, calcula a quién alcanza y abre una salvación por ficha.
// Cada jugador tira la de su PJ; quien dirige, las de criaturas y NPC, y con ✔ Aplicar se descuenta la vida y se ponen los estados.
var CS_OK=null,CSL=[],CSV=new Set(),CSPL=false,CSMX=0,CSSIG='',CS_YA=false,CSM={},CSF={},CSE={},CSFR=null;
try{CSV=new Set(JSON.parse(localStorage.getItem('valdoriaCsV')||'[]'))}catch(e){}
// ¿se puede resolver solo? (si lleva ataque y no tiene área, se resuelve con 🎲 Ataque como siempre)
const csVa=(F,e)=>!['man','rep'].includes(znK(F,e))&&!znPide(F,e)&&CS_OK===true&&!!F.f&&cjCd(F,e)!=null&&!!cjSalva(e)&&!(cjLlevaAtq(e)&&!cjArea(e));
const csOn=(F,e)=>CJT.rs&&csVa(F,e);
// estado que deja al fallar y mitad si salva, leídos de la descripción (se corrigen en la carta)
var CSRX=[['agarrado',/agarrad|grappled/],['apresado',/apresad|restrained/],['asustado',/asustad|frightened/],['aturdido',/aturdid|stunned/],['cegado',/cegad|blinded/],['encantado',/encantad|hechizad|charmed/],
 ['ensordecido',/ensordecid|deafened/],['envenenado',/envenenad|poisoned/],['inconsciente',/inconsciente|unconscious/],['paralizado',/paralizad|paralyzed/],['petrificado',/petrificad|petrified/],['derribado',/derribad|\bprone\b/],['incapacitado',/incapacitad|incapacitated/]];
const csEstado=e=>LECTOR.lee(e).es,csMitad=e=>LECTOR.lee(e).mi,csRepite=e=>LECTOR.lee(e).rp,CSNR=['derribado','agotado'];   // 🔁 csRepite: setup_salvas.sql
// 🔥 ¿el área sigue haciendo efecto al empezar o terminar el turno adentro? (setup_areas.sql)
// ⭕ áreas que se mueven con quien las lanza (setup_auras.sql). CJT.mv = casilla tocada a mano, CJT.ld = a quién afecta elegido a mano
var AUR_OK=false;
const AULD={e:'enemigos',a:'aliados',t:'todos'},auPuede=(F,e)=>{const a=AUR_OK&&F&&F.f&&!znK(F,e)&&!(zn2()&&LECTOR.lee(e).re)&&cjArea(e);return !!a&&a.m==='radio'};
const auMueve=(F,e)=>auPuede(F,e)&&(CJT.mv!=null?CJT.mv:LECTOR.lee(e).mv);
const auLado=e=>CJT.ld||LECTOR.lee(e).ld;
const auVa=(l,f,g)=>l==='t'||((f.tipo==='criatura')===(g.tipo==='criatura'))===(l==='a');   // f lleva el área: ¿le afecta a g? (igual que area_golpe)
const auFuera=(F,e,g)=>auMueve(F,e)&&(g.id===F.f.id||!auVa(auLado(e),F.f,g));
function auAbierta(){const F=cjFuente(),x=F&&cjAbierto(F);return x&&auMueve(F,x.e)?F.f:null}
// deja el área centrada en la ficha (una ficha grande la mide desde su borde) o la devuelve a como era
function auPon(F,e){const a=cjAreaN(F,e);if(!a||a.m!=='radio')return;const on=auMueve(F,e),ex=on?abEx(F.f):0;
 AREA_M='radio';AREA_L=clamp((+a.L||20)+ex,5,300);$('areaL').value=AREA_L;if(on){const c=centroFicha(F.f);AREA={m:'radio',x:c.x,y:c.y,ang:0,ex}}else AREA=null;recalcArea()}
function auCaja(F,e){if(!auPuede(F,e))return'';const on=auMueve(F,e),l=auLado(e);
 return '<div class="csr"><label><input type="checkbox" data-css="mv"'+(on?' checked':'')+'> ⭕ <b>Se mueve con '+esc(F.f.nombre)+'</b></label>'+(on?'<label>Afecta a <select data-css="ld" aria-label="A quién afecta">'+Object.keys(AULD).map(k=>'<option value="'+k+'"'+(k===l?' selected':'')+'>'+AULD[k]+'</option>').join('')+'</select></label>':'')+'</div>'}
const efIc=x=>znDe(x)&&znDe(x).z!=='area'?{esp:'🌵',nube:'⛈',man:znDe(x).es?'🌪':'🐾',arm:'⚔',rep:'🔁',dan:'🔥'}[znDe(x).z]||'📣':x.sg?x.sg.m?'⭕':'🔥':'📣';
const efAu=g=>g&&g.m?'⭕ se mueve con '+((ficha(g.m)||{}).nombre||'su ficha')+' · afecta a '+(AULD[g.l]||'todos'):'';
/* ---------- ⭕ auras que dan un bono (setup_auras2.sql): solo marcan a quién alcanzan; el bono lo suma cada uno ---------- */
// AUB = lo que manda el servidor: {id, f ficha, n, x qué hace, r pies, l bando (e|a|t), on prendida, c cortada (en 0 o incapacitado), m la puedo cambiar}
var AB_OK=false,AUB=[],ABED=null,ABSIG='',ABLST='',ABDIB='',ABPJ={},AB_YA=false,ABARM=0;
const ABCOL={a:'#ffc107',e:'#ff5252',t:'#40c4ff'};
const abEx=f=>f.talla===4?3:f.talla===5?5:f.talla===6?(S.forma==='hex'?10:8):0;   // una ficha grande la mide desde su borde
const abVivas=()=>AUB.filter(u=>u.on&&!u.c&&ficha(u.f));
function abAlc(u){const f=ficha(u.f);if(!f)return[];const c=centroFicha(f),A={m:'radio',x:c.x,y:c.y,ang:0,v:alzDe(f,abEx(f))},L=u.r+abEx(f);
 return S.fichas.filter(g=>auVa(u.l,f,g)&&!esMuerta(g)&&!fichaTapada(g)&&(g===f||tocaEf(g,A,L,5)))}
// auras que le llegan a una ficha: las de acá y las de conjuros que van con alguien y no piden salvación (Aura de pureza…)
function abDe(id){const f=ficha(id);if(!f)return[];const L=[];
 abVivas().forEach(u=>{if(abAlc(u).includes(f))L.push({n:u.n,x:u.x||'',f:ficha(u.f)})});
 EF.forEach(g=>{const q=efFi(g);if(!q||g.sg.i||g.sg.f||g.sg.e)return;if((EFAF[g.id]||[]).includes(f)||(q===f&&g.sg.l!=='e'))L.push({n:g.n,x:'',f:q})});
 EF.forEach(g=>{const z=znDe(g),m=z&&z.fv&&z.fa===id&&ficha(z.f);if(m&&mnDist(m,f)<=1)L.push({n:g.n,x:'ventaja en las salvaciones de Fuerza',f})});
 return L.filter((a,i)=>L.findIndex(b=>b.n.toLowerCase()===a.n.toLowerCase())===i)}
function abTxt(id,tu){const L=abDe(id);return L.length?'<small class="abR">⭕ '+(tu?'Estás en ':'En ')+L.map(a=>'<b>'+esc(a.n)+'</b>'+(a.f.id===id?'':' de '+esc(a.f.nombre))+(a.x?': '+esc(a.x):'')).join(' · ')+'</small>':''}
const abYo=()=>(S.fichas.find(f=>f.tipo==='pj'&&f.jugador===S.yo)||{}).id;
const abFC=c=>S.fichas.find(f=>cmbIdDe(f)==c);   // ficha de un combatiente
const abTxtC=(c,tu)=>{const f=abFC(c);return f?abTxt(f.id,tu):''};
if(window.SALVA)SALVA.aura=(c,tu)=>abTxtC(c,tu);
function abDibujar(){const g=$('aub');if(!g)return;const fs=Math.max(12,S.size*.24);
 const h=abVivas().filter(u=>!fichaTapada(ficha(u.f))).map(u=>{const f=ficha(u.f),c=centroFicha(f),R=(u.r+abEx(f))*pxFt(),k=ABCOL[u.l]||ABCOL.t;
  return '<g class="abz"><circle cx="'+c.x.toFixed(1)+'" cy="'+c.y.toFixed(1)+'" r="'+R.toFixed(1)+'" fill="'+k+'" fill-opacity=".09" stroke="'+k+'" stroke-opacity=".75" stroke-width="2" stroke-dasharray="9 6" vector-effect="non-scaling-stroke"/>'+
   '<text x="'+c.x.toFixed(1)+'" y="'+(c.y-R<0?c.y+R-fs*.4:c.y-R+fs*1.1).toFixed(1)+'" text-anchor="middle" font-size="'+fs+'" font-weight="bold" font-family="Tahoma,Verdana,sans-serif" fill="'+k+'" stroke="#000" stroke-width="'+(fs*.2)+'" paint-order="stroke" stroke-linejoin="round">⭕ '+esc(u.n)+'</text></g>'}).join('');
 if(h!==ABDIB||(h&&!g.firstChild)){ABDIB=h;g.innerHTML=h}}
const abEdita=f=>!!f&&AB_OK&&!TV&&(modo==='dm'||(modo==='jug'&&f.tipo==='pj'&&!!f.jugador&&f.jugador===S.yo));
// 💡 el Aura de protección del Paladín sale de su ficha (nivel 6: 10 pies · nivel 18: 30 pies · + Carisma, mínimo +1)
function abSug(f){if(f.tipo!=='pj'||!f.jugador)return null;const p=ABPJ[f.jugador];
 if(p===undefined){ABPJ[f.jugador]=null;sb.from('fichas').select('clase:datos->>clase,nivel:datos->>nivel,car:datos->car').eq('user_id',f.jugador).maybeSingle().then(r=>{ABPJ[f.jugador]=r.data||false;ABSIG='';pintarAub()},()=>{});return null}
 const nv=p?parseInt(p.nivel)||0:0;if(!p||nv<6||!/palad/i.test(p.clase||''))return null;
 return{n:'Aura de protección',r:nv>=18?30:10,l:'a',x:'+'+Math.max(1,Math.floor(((parseInt((p.car||{}).car)||10)-10)/2))+' a las salvaciones'}}
function abFila(u,f){const al=u.on&&!u.c?abAlc(u):[],q=' data-id="'+u.id+'"'+(AB_YA?' disabled':'');
 return '<div class="abf'+(u.on&&!u.c?'':' off')+'" style="border-left-color:'+(ABCOL[u.l]||ABCOL.t)+'"><div><b>⭕ '+esc(u.n)+'</b> <small>de '+esc(f.nombre)+' · '+valTxt(u.r)+' · '+(AULD[u.l]||'todos')+'</small></div>'+(u.x?'<div>'+esc(u.x)+'</div>':'')+
  '<small>'+(!u.on?'Apagada.':u.c?'⏸ Cortada: '+esc(f.nombre)+' está fuera de combate. Vuelve sola.':al.length?'Alcanza a: '+al.map(g=>(g.vis===false?'🙈 ':'')+esc(g.nombre)).join(', '):'No alcanza a nadie.')+'</small>'+
  (u.m?'<div class="trow"><button type="button" data-ab="'+(u.on?'off':'on')+'"'+q+'>'+(u.on?'🌑 Apagar':'⭕ Prender')+'</button><button type="button" data-ab="ed"'+q+' data-f="'+esc(u.f)+'">✏ Cambiar</button><button type="button" data-ab="del"'+q+'>'+(ABARM===u.id?'¿Seguro? 🗑':'🗑')+'</button></div>':'')+'</div>'}
function pintarAub(){abDibujar();const b=$('auBox');if(!b)return;const f=ficha(sel);b.hidden=!AB_OK;if(!AB_OK)return;
 const L=AUB.filter(u=>ficha(u.f)&&!fichaTapada(ficha(u.f))),ed=abEdita(f);if(ABED&&(!ed||ABED.f!==f.id))ABED=null;
 const lista=L.map(u=>abFila(u,ficha(u.f))).join('')||'<small>No hay auras en el tablero.</small>',s=ed&&!ABED?abSug(f):null,ya=s&&AUB.some(u=>u.f===f.id&&u.n.toLowerCase()===s.n.toLowerCase()),e=ABED;
 if(lista!==ABLST){ABLST=lista;$('auLst').innerHTML=lista}
 const sig=(ed?f.id+f.nombre:'')+'|'+(e?e.k:'')+'|'+(s&&!ya?s.x+s.r:'')+AB_YA;if(sig===ABSIG)return;ABSIG=sig;   // aparte de la lista: no borra lo que se está escribiendo
 $('auNew').innerHTML=!ed?(modo==='dm'?'<small>Elegí una ficha en el mapa para ponerle un aura.</small>':''):e?
  '<b>'+(e.id?'✏ Cambiar el aura de ':'＋ Aura nueva de ')+esc(f.nombre)+'</b><label>Nombre <input type="text" id="abN" maxlength="40" placeholder="Aura de protección" value="'+esc(e.n)+'"></label><label>Qué hace <input type="text" id="abX" maxlength="80" placeholder="+3 a las salvaciones" value="'+esc(e.x)+'"></label>'+
  '<div class="trow"><label>Tamaño <input type="number" id="abR" min="5" max="120" step="5" value="'+e.r+'"> pies</label><label>Afecta a <select id="abL"><option value="a">aliados y '+(f.tipo==='pj'?'quien la lleva':'ella misma')+'</option><option value="e">enemigos</option><option value="t">todos</option></select></label></div>'+
  '<div class="trow"><button type="button" data-ab="ok"'+(AB_YA?' disabled':'')+'>✔ Guardar</button><button type="button" data-ab="no">Cancelar</button></div>':
  '<div class="trow"><button type="button" data-ab="nueva">＋ Aura para '+esc(f.nombre)+'</button>'+(s&&!ya?'<button type="button" data-ab="sug">💡 '+esc(s.n)+' ('+esc(s.x)+')</button>':'')+'</div>';
 if(ed&&e)$('abL').value=e.l}
async function abMandar(fn,p,ok){if(AB_YA)return false;AB_YA=true;ABSIG='';if(fn!=='aura_guardar')pintarAub();let r;try{r=await sb.rpc(fn,p)}catch(x){r={error:x}}AB_YA=false;ABARM=0;ABSIG='';
 if(r.error){avisoMapa('⚠ '+(r.error.message||r.error));if(fn!=='aura_guardar')pintarAub();return false}
 ABED=null;avisoMapa(ok);try{rtPing('tablero')}catch(x){}await ver(true);pintarAub();return true}
$('auBox').addEventListener('click',e=>{const b=e.target.closest('button[data-ab]');if(!b||b.disabled)return;const k=b.dataset.ab,f=ficha(sel),id=+b.dataset.id,u=AUB.find(x=>x.id===id);
 if(k==='nueva'||k==='sug'){const s=k==='sug'&&abSug(f);if(s){abMandar('aura_guardar',{p_ficha:f.id,p_n:s.n,p_r:s.r,p_l:s.l,p_x:s.x},'⭕ '+f.nombre+' lleva «'+s.n+'».');return}
  ABED={k:'n'+Date.now(),f:f.id,id:null,n:'',x:'',r:10,l:'a'};pintarAub();$('abN').focus();return}
 if(k==='no'){ABED=null;pintarAub();return}
 if(k==='ed'&&u){if(sel!==b.dataset.f){sel=b.dataset.f;pintarFichas();pintarHl()}ABED={k:'e'+Date.now(),f:u.f,id:u.id,n:u.n,x:u.x||'',r:u.r,l:u.l};pintarAub();return}
 if(k==='ok'&&f&&ABED){const n=$('abN').value.trim();if(!n){avisoMapa('Ponele un nombre al aura.');$('abN').focus();return}
  abMandar('aura_guardar',{p_ficha:f.id,p_n:n,p_r:clamp(parseInt($('abR').value)||10,5,120),p_l:$('abL').value,p_x:$('abX').value.trim(),p_id:ABED.id},'⭕ «'+n+'» de '+f.nombre+' guardada.');return}
 if((k==='on'||k==='off')&&u){abMandar('aura_cambiar',{p_id:id,p_on:k==='on'},k==='on'?'⭕ «'+u.n+'» prendida.':'🌑 «'+u.n+'» apagada.');return}
 if(k==='del'&&u){if(ABARM!==id){ABARM=id;pintarAub();setTimeout(()=>{if(ABARM===id){ABARM=0;pintarAub()}},5000);return}abMandar('aura_cambiar',{p_id:id,p_on:null},'🗑 «'+u.n+'» borrada.')}});
var EFS_OK=false,EFE_OK=false,CSTU='';   // EFE_OK: setup_areas2.sql (al entrar)
const csSigue=e=>{const r=LECTOR.lee(e);return{e:EFE_OK&&r.e,i:r.i,f:r.f}};
const csSg=e=>{if(!EFS_OK||!cjArea(e))return null;const a=csSigue(e),x={i:CJT.si!=null?CJT.si:a.i,f:CJT.sf!=null?CJT.sf:a.f,e:EFE_OK&&(CJT.se!=null?CJT.se:a.e)};return x.i||x.f||x.e?x:null};
const efCu=g=>g&&(g.e||g.i||g.f)?'🔥 '+[g.e?'al entrar':'',g.i||g.f?'al '+[g.i?'empezar':'',g.f?'terminar':''].filter(Boolean).join(' y al ')+' el turno adentro':''].filter(Boolean).join(' y '):'';
// segundo fallo (setup_fallo2.sql): {k estado, r rondas, p repite} o null
function csSeg(e,es){const s=SALVA.v2&&e.acn&&e.lee.seg;if(!s||!es||CSNR.includes(es)||CJT.e2==='')return null;return{k:CJT.e2||s.k,r:CJT.r2!=null?CJT.r2||null:s.r,p:CJT.p2!=null?CJT.p2:s.p}}
function csDatos(e){const es=CJT.es!=null?CJT.es:csEstado(e);return{rp:!!es&&!csSeg(e,es)&&SALVA.ok===true&&!CSNR.includes(es)&&(CJT.rp!=null?CJT.rp:csRepite(e)),mi:CJT.mi!=null?CJT.mi:csMitad(e),es,s2:csSeg(e,es),er:!es||csSeg(e,es)?null:CJT.er!=null?CJT.er||null:['derribado','agotado'].includes(es)?null:LECTOR.lee(e).er||cjRondas(e.du)}}
// lo que se manda al lanzar: null = no se resuelve solo · {mal} = falta corregir algo
function csArmar(F,e){if(!csOn(F,e))return null;const da=cjDado(F,e,'S'),x=csDatos(e),
  tx=String(CJT.dmg!=null?CJT.dmg:da&&!da.cura?da.x:'').trim(),p=tx?cjExpr(tx):null;
 if(tx&&!p)return{mal:'El daño no se entiende: escribilo como 8d6 o 2d8+3 (o dejalo vacío).'};
 if(p&&(Math.max(...Object.values(p.d))>40||Object.values(p.d).reduce((a,n)=>a+n,0)>60||p.m<-20||p.m>200))return{mal:'Son demasiados dados: hasta 40 de un tipo.'};
 return{fa:F.f.id,n:String(e.n).slice(0,40),sc:e.acn&&CJT.scx||cjSalva(e),cd:cjCd(F,e),...(F.pj&&e.acn?{cdx:1}:{}),dd:p?p.d:{},dm:p?p.m:0,dt:p&&da&&!da.cura?da.tipos||da.tipo||'':'',mi:!!x.mi,es:x.es||null,er:x.er||null,rp:x.rp,s2:x.s2,ex:efArma(F,e),cn:false,x:cjArea(e)?[...new Set([...CJT.sx,...S.fichas.filter(g=>auFuera(F,e,g)||zn2()&&LECTOR.lee(e).cu&&znBando(F.f,g)).map(g=>g.id),...(zn2()&&LECTOR.lee(e).yo?[F.f.id]:[])])]:[]}}
// la caja dentro de la carta del conjuro
function csChips(e){const a=cjArea(e),L=S.fichas.filter(f=>(a?AFEC:CJT.ob).has(f.id)&&!fichaTapada(f)&&!esMuerta(f)&&!(a&&auFuera(cjFuente(),e,f)));
 if(!L.length)return a?'':'<b class="csob">👆 Tocá en el mapa a quién le lanzás (uno o más).</b>';
 return '<small>'+(a?'Salvan (tocá a quien no le afecte):':'Objetivos (tocá para sacar):')+'</small><div class="csch">'+L.map(f=>'<button type="button" data-cst="'+esc(f.id)+'" class="'+(a&&CJT.sx.has(f.id)?'no':'')+'">'+esc((f.em&&!f.imagen?f.em+' ':'')+f.nombre)+'</button>').join('')+'</div>'}
function csCaja(F,e,da){if(!cjSalva(e)||znK(F,e)==='man'||znPide(F,e))return '';if(!csVa(F,e))return CS_OK===false&&modo==='dm'&&F.cd!=null?'<small class="cjnot">Para que las salvaciones se resuelvan solas corré setup_tablero23.sql.</small>':'';
 const x=csDatos(e);let h='<div class="csb"><label><input type="checkbox" data-css="rs"'+(CJT.rs?' checked':'')+'> 🛡 <b>Resolver las salvaciones al '+(e.acn?'usarla':'lanzar')+'</b></label>';
 if(CJT.rs)h+='<div class="csr">Si falla: 💥 <input type="text" data-cjs="dmg" maxlength="24" placeholder="sin daño" value="'+esc(CJT.dmg!=null?CJT.dmg:da&&!da.cura?da.x:'')+'" aria-label="Dados de daño" title="Los leí de la descripción: corregilos si hace falta">'+(da&&da.tipo?'<small>'+esc(da.tipo)+'</small>':'')+
   '<label><input type="checkbox" data-css="mi"'+(x.mi?' checked':'')+'> ½ si salva</label></div>'+
  '<div class="csr">🩹 <select data-css="es" aria-label="Estado si falla"><option value="">ningún estado</option>'+ETS.filter(s=>!['conc','ventaja','desventaja','invisible'].includes(s[0])).map(s=>'<option value="'+s[0]+'"'+(x.es===s[0]?' selected':'')+'>'+s[2]+' '+s[1]+'</option>').join('')+'</select>'+
   (x.es&&!x.s2?'<label>⏳ <input type="number" data-css="er" min="0" max="100" placeholder="—" value="'+(x.er||'')+'" aria-label="Rondas"> rondas</label>':'')+'</div>'+(e.acn&&e.lee.seg&&x.es&&SALVA.v2?'<div class="csr">🔁 Al final de su próximo turno vuelve a tirar. Si falla: <select data-css="e2" aria-label="Estado del segundo fallo"><option value="">nada más</option>'+ETS.filter(s=>!['conc','ventaja','desventaja','invisible'].includes(s[0])).map(s=>'<option value="'+s[0]+'"'+(x.s2&&x.s2.k===s[0]?' selected':'')+'>'+s[2]+' '+s[1]+'</option>').join('')+'</select>'+(x.s2?'<label>⏳ <input type="number" data-css="r2" min="0" max="100" placeholder="—" value="'+(x.s2.r||'')+'" aria-label="Rondas del segundo estado"> rondas</label><label><input type="checkbox" data-css="p2"'+(x.s2.p?' checked':'')+'> y repite cada turno</label>':'')+'</div>':e.acn&&e.lee.seg&&SALVA.ok!==null&&!SALVA.v2?'<small class="cjnot">Para que el segundo fallo salga solo corré setup_fallo2.sql.</small>':'')+(x.es&&!x.s2&&!CSNR.includes(x.es)?SALVA.ok===true?'<label class="csr"><input type="checkbox" data-css="rp"'+(x.rp?' checked':'')+'> 🔁 Repite la salvación al final de cada turno</label>':SALVA.ok===false&&modo==='dm'?'<small class="cjnot">Para que la salvación se repita sola corré setup_salvas.sql.</small>':'':'')+(cjArea(e)&&EFS_OK?'<div class="csr">🔥 <b>Sigue haciendo efecto</b> '+(EFE_OK?'<label><input type="checkbox" data-css="se"'+((csSg(e)||{}).e?' checked':'')+'> al entrar</label>':modo==='dm'?'<small class="cjnot">(para “al entrar” corré setup_areas2.sql)</small>':'')+'<label><input type="checkbox" data-css="si"'+((csSg(e)||{}).i?' checked':'')+'> al empezar el turno adentro</label><label><input type="checkbox" data-css="sf"'+((csSg(e)||{}).f?' checked':'')+'> al terminarlo adentro</label></div>':cjArea(e)&&modo==='dm'&&!EFS_OK?'<small class="cjnot">Para las áreas que siguen haciendo efecto corré setup_areas.sql.</small>':'')+'<div id="csAl">'+csChips(e)+'</div>';
 return h+'</div>'}
function csAlcance(){const b=$('csAl');if(!b)return;const x=cjAbierto(cjFuente());if(x)b.innerHTML=csChips(x.e)}
// toque en el mapa con un conjuro sin área abierto: elige objetivos
function csTap(c){const F=cjFuente(),x=cjAbierto(F);if(CJT.op){avisoMapa('⚡ La Reacción es contra '+CJT.op.n+'.');return true}if(znTap(c,F,x)||cqTap(c,F,x)||cuTap(c,F,x))return true;if(!x||cjArea(x.e)||!csOn(F,x.e))return false;
 const f=S.fichas.slice().reverse().find(f=>!znF(f)&&!fichaTapada(f)&&!esMuerta(f)&&huella(f).some(h=>h.a===c.a&&h.b===c.b));if(!f)return false;
 if(!CJT.ob.delete(f.id))CJT.ob.add(f.id);marcarAfec();cjPintar(true);estado(CJT.ob.size?'🎯 '+[...CJT.ob].map(i=>(ficha(i)||{}).nombre).filter(Boolean).join(', '):'Sin objetivos.');return true}
$('cjIn').addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.css;if(!k)return;
 if(k==='rs'){CJT.rs=e.target.checked;if(!CJT.rs){CJT.ob.clear();marcarAfec()}}else if(k==='mi')CJT.mi=e.target.checked;else if(k==='rp')CJT.rp=e.target.checked;else if(k==='si'||k==='sf'||k==='se')CJT[k]=e.target.checked;else if(k==='ld'){CJT.ld=e.target.value;recalcArea()}else if(k==='mv'){CJT.mv=e.target.checked;const F=cjFuente(),x=cjAbierto(F);if(x)auPon(F,x.e)}else if(k==='es'){CJT.es=e.target.value;CJT.er=CJT.rp=null}else if(k==='e2')CJT.e2=e.target.value;else if(k==='r2')CJT.r2=clamp(parseInt(e.target.value)||0,0,100);else if(k==='p2')CJT.p2=e.target.checked;

 else if(k==='er')CJT.er=clamp(parseInt(e.target.value)||0,0,100);else if(k==='cdx')CJT.cdx=clamp(parseInt(e.target.value)||10,1,40);else if(k==='scx')CJT.scx=e.target.value;
 e.target.blur();cjPintar(true)});
$('cjIn').addEventListener('click',e=>{const b=e.target.closest('[data-cst]');if(!b)return;const x=cjAbierto(cjFuente());if(!x)return;const id=b.dataset.cst;
 if(cjArea(x.e)){if(!CJT.sx.delete(id))CJT.sx.add(id)}else{CJT.ob.delete(id);marcarAfec()}cjPintar(true)});
const csDet=(tir,dm)=>(tir||[]).map(g=>g.v.length+'d'+g.c+' ('+g.v.join(', ')+')').join(' + ')+(dm?' '+cjSg(dm):'');
function csPing(){try{['conjuro','combate','tablero','dados'].forEach(c=>rtPing(c))}catch(e){}}
// manda el conjuro recién lanzado y deja la tirada de daño en la carta
async function csMandar(cs){let r;const s2=cs.s2,ex=cs.ex;delete cs.s2;delete cs.ex;try{r=await sb.rpc('conjuro_lanzar',{p:cs})}catch(e){r={error:e}}
 CJT.ob.clear();marcarAfec();
 if(r.error){if(faltaFn(r.error))CS_OK=false;const m="⚠ Las salvaciones no se abrieron: "+(r.error.message||r.error);avisoMapa(m);CJT.res+="<div>"+esc(m)+"</div>";cjPintar(true);return false}
 if(s2)await csSegundo(cs.fa,cs.n,s2);if(ex)await efAnota(cs.fa,cs.n,ex);
 const d=r.data||{},L=d.l||[],n='<small>'+(L.length?'🛡 Salvan: '+esc(L.join(', '))+'.'+(modo==='dm'?'':' El DM aplica el resultado.'):'No alcanza a nadie'+(modo==='dm'?'.':' que veas.'))+'</small>';
 CJT.res+=d.tir&&d.tir.length?cjResH('Daño'+(cs.dt?' de '+cs.dt:''),csDet(d.tir,d.dm),d.tot,'<br>'+(cs.mi?'<small>Mitad: '+Math.floor(d.tot/2)+'.</small> ':'')+n):'<div>'+n+'</div>';
 cjPintar(true);cjVerRes();csPing();csCargar();return true}

/* cartel: a quien dirige, los conjuros por resolver · al jugador, su salvación y lo que pasó con lo que lanzó */
const csTirT=o=>{const s=o.sv||{};if(s.auto)return '🎲 falla sola por su estado';const v=Array.isArray(s.v)?s.v:[];
 return(v.length?'🎲 '+v.map((n,i)=>i===(s.e|0)?'<b>'+n+'</b>':'<s>'+n+'</s>').join(' / ')+(s.m?' '+cjSg(s.m):'')+(s.b?' '+esc(s.b):'')+(s.cb?' + '+s.cb+' 🧱':'')+' = <b>'+s.t+'</b>'+(s.k==='v'?' ⬆':s.k==='d'?' ⬇':''):'')+(s.man?(v.length?' · ':'')+(modo==='dm'?'a mano':'lo marcó el DM'):'')+(s.rl?' · 👑 Resistencia legendaria':'')};
/* ---------- 🧱 cobertura en las salvaciones de Destreza y 👑 Resistencia legendaria (setup_criaturas3.sql) ----------
   La calcula la pantalla de quien dirige, una vez por objetivo, desde donde sale el efecto: el centro del área, la punta del cono o de la línea, o quien lanza. */
var COBYA=new Set(),COBTO={};
function csOrigen(v){const f=ficha(v.fa),a=v.ar;if(!a)return v.mo||/llama sagrada|sacred flame|^golpe astuto|^maestría/i.test(v.n)?null:f;
 const c=celdaEn(a.x*S.size+OX(),a.y*S.size+OY());if(f&&(a.m==='cono'||a.m==='linea')&&huella(f).some(h=>distancia(h,c)<=1))return f;
 return{id:'·',a:c.a,b:c.b,talla:3,rot:0,al:Math.max(0,(a.z|0)-elevDe(c.a,c.b))}}
async function csCob(){if(modo!=='dm'||CARGAS||MU_OK&&!MULISTO)return false;let hay=false;
 for(const v of CSL){if(!v.cv||v.t!=='dm')continue;const L=v.l.filter(o=>o.cb==null&&!o.ap&&!COBYA.has(o.id));if(!L.length)continue;const de=csOrigen(v),p={};
  L.forEach(o=>{COBYA.add(o.id);const f=ficha(o.f);if(!de||!f||f.id===de.id)return;let c;try{c=cobCalc(de,f)}catch(e){return}if(c.n){p[o.id]=c.n===1?2:5;COBTO[o.id]=c}});
  if(!Object.keys(p).length)continue;try{const r=await sb.rpc('conjuro_cobertura',{p_ev:v.id,p_c:p});if(!r.error)hay=true}catch(e){}}
 if(hay)csPing();return hay}
const csCobH=(o,v,q)=>v.cv?'<button type="button" data-cs="cob"'+q+' title="Cobertura: suma a su salvación de Destreza. Tocá para cambiarla">🧱 '+(o.cb?'+'+o.cb:'0')+'</button>':'';
const csCobT=(o,v)=>{const c=v.cv&&o.cb?COBTO[o.id]:null;return c&&(c.n===3||COBB[c.n]===o.cb)?'<small class="csx cobT">🧱 '+(c.n===3?'<b>Cobertura total</b>'+(c.q?' ('+esc(c.q)+')':'')+(v.ar?': el área no le llega, sacalo con 🗑':''):COBT[c.n]+(c.q?' ('+esc(c.q)+')':''))+'</small>':''};
const csRes=o=>{const f=o.pj?null:ficha(o.f),h=f&&hpDe(f);return h&&h.c?resSt(h.c):null};
const csNomE=(k,er)=>ETK[k]?ETK[k].ic+' '+ETK[k].n+(er?' ('+er+' ronda'+(er>1?'s':'')+')':''):'';
// resistencias, inmunidades y vulnerabilidades del bestiario → 0 · 0.5 · 1 · 2 (se puede cambiar en cada fila)
function csCrD(o){const f=ficha(o.f);return f&&crd(f)?crd(f).d:null}
const csBase=(o,v)=>o.ok?(v.mi?Math.floor(v.tot/2):0):v.tot|0;
function csParte(){if(CSFR===null){CSFR=false;sb.rpc('conjuro_parcial').then(z=>{CSFR=!!z&&!z.error&&z.data===true;if(CSFR)pintarCs(true)},()=>{})}return CSFR}
function csFacAuto(o,v){const x=csFacAu(o,v),b=csBase(o,v),f=ficha(o.f),q=f&&b>0&&x>0?rxDe(f,tdDe(cjNorm(v.dt))):0;return q&&csParte()?(Math.floor(Math.max(0,b-q)*x)+.25)/b:x}
function csFacAu(o,v){if(v.mi&&v.sc==='des'&&raD(ficha(o.f)).eva)return o.ok?0:csFacDe(o,v)>=1?.5*csFacDe(o,v):csFacDe(o,v);return csFacDe(o,v)}
function csFacDe(o,v){const RP=rdF(ficha(o.f)),t=sinTil(v.dt).trim();if(!RP||!t)return 1;
 const f1=t=>{const u=new Set(tdDe(t).map(k=>rdFac(RP,k,true)));return u.size===1?[...u][0]:1};   // no es un ataque con arma: "no mágicas" no cuenta
 // dos tipos ("5d6 fuego y 5d6 radiante"): cada parte con lo suyo, según lo que salió en sus dados
 const P=[...t.matchAll(/(\d+)d(\d+) ([a-z]+)/g)];if(P.length<2)return f1(t);if(!(v.tot>0))return 1;
 const B={};(v.tir||[]).forEach(g=>B[g.c]=(B[g.c]||[]).concat(g.v||[]));
 let s=0,r=0;P.forEach(p=>{const q=(B[p[2]]||[]).splice(0,+p[1]).reduce((a,n)=>a+(+n||0),0);s+=q;r+=q*f1(p[3])});r+=(v.tot-s)*f1(P[0][3]);
 const x=r/v.tot;if([0,.5,1,2].includes(x))return x;
 return csParte()?x:1}
const csFac=(o,v)=>CSF[o.id]!=null?CSF[o.id]:csFacAuto(o,v);
function csEstV(o,v){if(CSE[o.id]!=null)return CSE[o.id];const d=csCrD(o),r=CSRX.find(x=>x[0]===v.es);return!(d&&r&&r[1].test(sinTil(d.inmE)))}
const csPG=(o,v)=>Math.floor((o.ok?(v.mi?Math.floor(v.tot/2):0):v.tot)*csFac(o,v)+1e-6);
function csFila(o,v){const f=ficha(o.f),hp=f&&hpDe(f),dis=CS_YA?' disabled':'',q=' data-id="'+o.id+'"'+dis,nom='<span class="csn"><b>'+(f&&f.vis===false?'🙈 ':'')+esc(o.n)+'</b>'+(hp&&hp.hp!=null?' <small>'+hpTxt(hp)+'</small>':'')+'</span>';
 if(o.ap)return '<div class="csf hecho">'+nom+'<small>✔ '+(o.ap.sinc?'no está en el combate: anotalo a mano':o.ap.d?'−'+o.ap.d+' PG':'sin daño')+(o.ap.e?' · '+csNomE(v.es):'')+'</small></div>';
 const sacar='<button type="button" data-cs="sacar"'+q+' title="Sacarlo: no le afecta">🗑</button>';
 if(o.ok==null)return '<div class="csf">'+nom+'<button type="button" data-cs="tirar"'+q+' title="'+(o.pj?'Tirarla por el jugador':'Tirar su salvación')+'">🎲 '+cjSg(o.m|0)+(o.md==='v'?' ⬆':o.md==='d'?' ⬇':'')+'</button><button type="button" data-cs="ok"'+q+' title="Salvó">✔</button><button type="button" data-cs="mal"'+q+' title="Falló">✖</button>'+csCobH(o,v,q)+sacar+(o.pj?'<small class="csx">⏳ la tira el jugador</small>':'')+csCobT(o,v)+abTxt(o.f)+'</div>';
 const rl=v.cv!==undefined&&!o.ok?csRes(o):null;
 const fx=csFac(o,v);
 return '<div class="csf">'+nom+'<button type="button" data-cs="'+(o.ok?'mal':'ok')+'"'+q+' class="'+(o.ok?'ok':'no')+'" title="Tocá para cambiarlo">'+(o.ok?'✅ salvó':'❌ falló')+'</button>'+
  (v.tot?'<select data-csx="'+o.id+'" aria-label="Cuánto daño recibe"'+dis+'>'+[...([0,.5,1,2].includes(fx)?[]:[[fx,'solo una parte']]),[1,'normal'],[.5,'½ resiste'],[0,'nada'],[2,'×2 vulnerable']].map(([n,t])=>'<option value="'+n+'"'+(n===fx?' selected':'')+'>'+t+'</option>').join('')+'</select><b class="csd">'+(csPG(o,v)?'−'+csPG(o,v):'0')+'</b>':'')+
  (!o.ok&&v.es?'<button type="button" data-cs="est"'+q+' class="'+(csEstV(o,v)?'on':'off')+'" title="'+esc(ETK[v.es].n)+(csEstV(o,v)?': tocá para no ponérselo':': no se le pone')+'">'+ETK[v.es].ic+'</button>':'')+csCobH(o,v,q)+sacar+(rl&&rl.q?'<button type="button" data-cs="res"'+q+' class="on" title="Resistencia legendaria: elige salvar">👑 Resistir ('+rl.q+'/'+rl.mx+')</button>':'')+csCobT(o,v)+(o.in?'<small class="csx">🎵 Todavía puede sumar su Inspiración: dale un momento antes de aplicar.</small>':'')+'<small class="csx">'+csTirT(o)+'</small></div>'}
function csCartaD(v){const P=v.l.filter(o=>o.ok==null&&!o.ap),N=P.filter(o=>!o.pj),J=P.filter(o=>o.pj),R=v.l.filter(o=>o.ok!=null&&!o.ap),q=' data-ev="'+v.id+'"'+(CS_YA?' disabled':'');
 return '<div class="trE"><div>'+(v.mo?'🔥 '+(v.mo==='e'?'Entró en':(v.mo==='i'?'Empezó':'Terminó')+' su turno en'):'✨')+' <b>'+esc(v.n)+'</b> de <b>'+esc(v.q)+'</b> <small>· '+CJNOM[v.sc]+' CD '+v.cd+'</small></div><div>'+
  [v.tot?'💥 <b>'+v.tot+'</b> '+esc(v.dt||'')+(v.mi?' (½ si salva)':'')+' <small>'+csDet(v.tir,v.dm)+'</small>':'',v.es?'si falla: '+csNomE(v.es,v.er)+(SALVA.seg(v.id)?' 🔁 y al segundo fallo '+csNomE(SALVA.seg(v.id).k,SALVA.seg(v.id).r):SALVA.rep(v.id)?' 🔁':''):'',mxAc(v)?'si falla: 🩸 pierde vida máxima':''].filter(Boolean).join(' · ')+'</div>'+
  (N.length?'<div class="atM"><button type="button" data-cs="todas"'+q+' class="atT">🎲 Tirar todas ('+N.length+')</button></div>':'')+v.l.map(o=>csFila(o,v)).join('')+
  (J.length?'<small>⏳ Falta que tire: '+esc(J.map(o=>o.n).join(', '))+'.</small>':'')+
  '<div class="atM"><button type="button" data-cs="aplicar"'+(R.length?q:' disabled')+' class="'+(P.length?'':'atT')+'">✔ Aplicar '+(P.length&&R.length?R.length>1?'a los '+R.length+' que ya tiraron':'al que ya tiró':'a todos')+'</button><button type="button" data-cs="nada"'+q+'>Ignorar</button></div></div>'}
function csCartaJ(e){
 if(e.t==='yo')return '<div class="trE"><div>✨ <b>'+esc(e.n)+'</b>'+(e.tot?' · 💥 '+e.tot:'')+'</div>'+e.l.map(o=>'<div>'+(o.r==='s'?'✅ ':o.r==='f'?'❌ ':'➖ ')+'<b>'+esc(o.n)+'</b> '+(o.r==='s'?'salvó':o.r==='f'?'falló':'no le afectó')+'</div>').join('')+'</div>';
 let h='<div class="trE"><div class="trH">'+(e.mo?'🔥 '+esc(e.n):'✨ ¡'+esc(e.n)+'!')+'</div><div>'+(e.mo?(e.mo==='e'?'Entraste al área. ':(e.mo==='i'?'Empezaste':'Terminaste')+' tu turno adentro. '):'')+(e.q?'La lanzó <b>'+esc(e.q)+'</b>.':'No sabés de dónde vino.')+'</div>';
 if(e.ok==null){const md=CSM[e.id]||e.md||'n';return h+'<div class="atN">🛡 Salvación de <b>'+CJNOM[e.sc]+'</b>'+(e.cd!=null?' · CD <b>'+e.cd+'</b>':'')+'</div>'+(e.cb?'<div class="cobT">🧱 Tenés cobertura: +'+e.cb+' (ya está sumado)</div>':'')+abTxt(e.f||abYo(),true)+'<div class="atM">'+
  [['n','Normal'],['v','⬆ Ventaja'],['d','⬇ Desventaja']].map(([k,t])=>'<button type="button" data-csm="'+k+'" data-id="'+e.id+'" class="'+(md===k?'on':'')+'">'+t+'</button>').join('')+suBtn()+'</div><button type="button" data-cs="tirar" data-id="'+e.id+'" class="atT csg"'+(CS_YA?' disabled':'')+'>🎲 Tirar salvación '+cjSg(e.m|0)+'</button></div>'}
 h+='<div class="atN">'+(e.ok?'✅ <b>¡Salvaste!</b>':'❌ <b>Fallaste</b>')+' <small>'+csTirT(e)+'</small></div>';
 if(e.ap)h+='<div>'+([e.ap.d?'💥 Perdiste <b>'+e.ap.d+'</b> PG':'',e.ap.e?'Quedás '+csNomE(e.es,e.er):''].filter(Boolean).join(' · ')||'No te afectó.')+'</div>';
 else if(e.no)h+='<div>El DM lo dejó pasar.</div>';
 else h+='<div>'+[e.d!=null?(e.d?'💥 <b>'+e.d+'</b> de daño'+(e.dt?' de '+esc(e.dt):'')+(e.ok?' (la mitad)':''):'Sin daño'):'',e.es?csNomE(e.es,e.er):''].filter(Boolean).join(' · ')+'</div><small>⏳ El DM lo aplica.</small>';
 return h+'</div>'}
const csClave=e=>(e.t==='yo'?'y':'s')+e.id;
function csOvEl(){let o=$('csOv');const p=document.fullscreenElement||document.body;
 if(!o){o=document.createElement('div');o.id='csOv';o.hidden=true;['pointerdown','pointermove','pointerup','pointercancel','wheel','dblclick'].forEach(ev=>o.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
  o.addEventListener('click',csClick);o.addEventListener('change',e=>{const id=e.target.dataset.csx;if(id){CSF[id]=+e.target.value;e.target.blur();pintarCs(true)}})}
 if(o.parentNode!==p)p.appendChild(o);csBajo();return o}
// los carteles de conjuros y ataques arrancan debajo de la tira del turno (no tapan ⏭)
function csBajo(){const t=$('turnoT'),b=t&&t.offsetHeight?t.getBoundingClientRect().bottom+6:64;document.documentElement.style.setProperty('--tv',Math.round(Math.min(Math.max(64,b),Math.max(64,innerHeight*.45)))+'px')}
['fullscreenchange','valdoria-turno'].forEach(e=>document.addEventListener(e,()=>setTimeout(csBajo,150)));addEventListener('resize',()=>setTimeout(csBajo,150));
function csLista(){if(modo==='dm')return CSL.filter(v=>v.t==='dm'&&v.l.length);   // mo 'c' = la caída, va en su propio cartel
 return CSL.filter(e=>e.mo==='c'?false:e.t==='sv'?e.ok==null||!CSV.has(csClave(e)):e.t==='yo'&&!CSV.has(csClave(e))&&e.l.length&&e.l.every(o=>o.r))}
function pintarCs(forzar){if(TV||modo==='local')return;const dm=modo==='dm',L=csLista(),pend=dm||L.some(e=>e.t==='sv'&&e.ok==null),mx=Math.max(0,...L.filter(e=>e.t!=='yo').map(e=>+e.id));
 if(mx>CSMX){CSPL=false;CSMX=mx;try{navigator.vibrate&&navigator.vibrate(dm?[80]:[200,80,200])}catch(e){}}
 const o0=$('csOv'),a=document.activeElement;if(!forzar&&o0&&a&&a.tagName==='SELECT'&&o0.contains(a))return;
 if(!L.length){if(o0){o0.hidden=true;o0.innerHTML=''}CSSIG='';return}
 const h='<div class="fmT"><b>'+(dm?'✨ Conjuros por resolver'+(CSPL?' ('+L.length+')':''):pend?'🛡 Salvación':'✨ Resultado')+'</b>'+(pend?'<button type="button" data-cs="plegar" title="'+(CSPL?'Abrir':'Achicar')+'">'+(CSPL?'▢':'➖')+'</button>':'<button type="button" data-cs="visto">OK</button>')+'</div>'+
  (CSPL&&pend?'':L.slice(-4).map(dm?csCartaD:csCartaJ).join(''));
 const o=csOvEl();if(h===CSSIG&&!o.hidden)return;CSSIG=h;const s=o.scrollTop;o.innerHTML=h;o.hidden=false;o.scrollTop=s}
async function csCargar(){if(CS_OK===false||TV||modo==='local')return;let r;try{r=await sb.rpc('conjuros_ev')}catch(e){return false}
 if(r.error){if(faltaFn(r.error)){CS_OK=false;cjPintar();return}return false}
 const prim=CS_OK!==true;CS_OK=true;CSL=Array.isArray(r.data)?r.data:[];
 if(modo==='dm'&&CSL.length)await Promise.all([atCargarCR(CSL.flatMap(v=>v.l).map(o=>ficha(o.f)).filter(f=>f&&f.cid!=null).map(f=>f.cid)),vidaCargar()]).catch(()=>{});
 pintarCs();if(prim)cjPintar();if(modo==='dm'&&CSL.length&&await csCob())return csCargar()}
async function csClick(ev){const b=ev.target.closest('button');if(!b||b.disabled)return;const id=+b.dataset.id,k=b.dataset.cs;
 if(b.dataset.csm){CSM[id]=b.dataset.csm;pintarCs(true);return}
 if(k==='plegar'){CSPL=!CSPL;pintarCs(true);return}
 if(k==='visto'){csLista().forEach(e=>CSV.add(csClave(e)));CSV=new Set([...CSV].slice(-60));try{localStorage.setItem('valdoriaCsV',JSON.stringify([...CSV]))}catch(e){}pintarCs(true);return}
 if(CS_YA||!k)return;
 const v=modo==='dm'?CSL.find(v=>v.id===+b.dataset.ev||v.l.some(o=>o.id===id)):null,o=v&&v.l.find(o=>o.id===id);
 if(k==='cob'&&!o)return;
 if(k==='est'){if(v&&o){CSE[id]=!csEstV(o,v);pintarCs(true)}return}
 let n,p,MXL=null;
 if(k==='tirar'){n='conjuro_salvar';p={p_obj:id};if(modo!=='dm'&&CSM[id])p.p_modo=CSM[id]}
 else if(k==='cob'){n='conjuro_cobertura';p={p_ev:v.id,p_c:{[id]:{0:2,2:5,5:0}[o.cb|0]}}}
 else if(k==='res'||k==='mal'&&o&&o.sv&&o.sv.rl){n='legendaria_resistir';p={p_obj:id,p_on:k==='res'}}
 else if(k==='ok'||k==='mal'){n='conjuro_salvar';p={p_obj:id,p_ok:k==='ok'}}
 else if(k==='sacar'){n='conjuro_sacar';p={p_obj:id}}
 else if(!v)return;
 else if(k==='todas'){n='conjuro_salvar_todas';p={p_ev:v.id}}
 else if(k==='nada'){n='conjuro_aplicar';p={p_ev:v.id,p_on:false}}
 else if(k==='aplicar'){const R=v.l.filter(o=>o.ok!=null&&!o.ap),f={};R.forEach(o=>f[o.id]=csFac(o,v));MXL=R.filter(o=>!o.ok).map(o=>({o,n:Math.floor((v.tot|0)*f[o.id]+.0001)}));R.forEach(o=>{if(CSF[o.id]==null&&csBase(o,v)>0)rxUsa(ficha(o.f),v.dt)});n='conjuro_aplicar';p={p_ev:v.id,p_on:true,p_f:f,p_se:v.es?R.filter(o=>!o.ok&&!csEstV(o,v)).map(o=>o.id):[]}}
 else return;
 CS_YA=true;pintarCs(true);let r;try{r=n==='conjuro_aplicar'?await vdO(sb.rpc(n,p)):await sb.rpc(n,p)}catch(e){r={error:e}}CS_YA=false;
 if(r.error){avisoMapa('⚠ '+(r.error.message||r.error));pintarCs(true);return}
 delete CSM[id];
 if(k==='aplicar'&&r.data&&r.data.l){const sg=r.data.l.map(x=>x.n+(x.d?' −'+x.d:x.sinc?'':' sin daño')+(x.e?' '+ETK[v.es].ic:'')+(x.sinc?' (no está en el combate)':'')+(x.cx?' (ya no se concentra: sin '+ETK[v.es].ic+')':''));avisoMapa('✨ '+v.n+': '+sg.join(' · '))}
 if(n==='legendaria_resistir'){avisoMapa(k==='res'?'👑 '+o.n+' usó una Resistencia legendaria: salvó.':'👑 Resistencia legendaria devuelta.');await vidaCargar(true)}
 csPing();if(modo==='dm'&&k==='aplicar'){await znEmpuja(v.id,r.data&&r.data.l);await vidaCargar(true);await caeNota(v.l.filter(o=>o.ok!=null&&!o.ap&&csFac(o,v)>0&&v.dt).map(o=>({f:ficha(o.f),ti:v.dt})));ESTSIG='';pintarEst();estIconos();dibujarAlcance()}
 if(modo==='dm'&&MXL)await csMx(v,MXL);
 if(k==='aplicar'&&v.n===GA.cue.n)await cueCierra(S.fichas.find(g=>g.tipo==='pj'&&g.nombre===v.q&&rgDe(g).cue),v.l.filter(o=>o.ok!=null&&!o.ap));
 if(k==='aplicar'&&v.n==='Golpe aturdidor')await atuCierra(S.fichas.find(g=>g.tipo==='pj'&&g.nombre===v.q&&rgDe(g).atu),v.l.filter(o=>o.ok!=null&&!o.ap),v);
 await csCargar();pintarCs(true);if(k==='aplicar'||modo==='jug')ver(true)}
function csIniciar(){if(TV||modo==='local')return;ctIniciar();const oye=puOye('cj',csCargar,{max:()=>CSL.length?12000:150000});document.addEventListener('valdoria-salvas',()=>{if(CSL.length)pintarCs()});csCargar();rtIniciar('conjuro',oye);
 let n=0;setInterval(()=>{if(puVivo()||CS_OK===false||document.hidden)return;n++;const hay=modo==='dm'?CSL.length:CSL.some(e=>e.t==='sv'?!e.ap&&!e.no:!e.l.every(o=>o.r));if(hay||n%(S.cmb?2:5)===0)csCargar()},4000);document.addEventListener("fullscreenchange",()=>pintarCs())}

/* ---------- ✦ inspiración sagrada (contador; setup_inspiracion.sql) y 🦸 heroica (una sola; setup_heroica.sql): botones si al jugador le queda ---------- */
var INSN=0,INSH=false,INSA={},INSU=false;
function insArm(k){return Date.now()-(INSA[k]||0)<5000}
function insPintar(){sbPintar()}
async function insCargar(){if(INSU||document.hidden||!YO)return false;const{data}=await sb.from('profiles').select('*').eq('id',YO.id).maybeSingle();if(!data||INSU)return false;const n=data.inspiracion||0,h=!!data.heroica;if(n!==INSN||h!==INSH){INSN=n;INSH=h;insPintar()}}
async function insUsar(k){if(INSU)return;const her=k==='h';
 if(!insArm(k)){INSA={[k]:Date.now()};insPintar();avisoMapa(her?'🦸 ¿Usar tu inspiración heroica? Tocá 🦸 de nuevo para confirmar.':'✦ ¿Usar 1 inspiración sagrada? Tocá ✦ de nuevo para confirmar.');setTimeout(insPintar,5050);return}
 INSA={};INSU=true;const{data,error}=await sb.rpc(her?'heroica_usar':'inspiracion_usar');INSU=false;
 if(error)avisoMapa(/_usar|PGRST202|could not find/i.test(error.message||'')?'Falta correr setup_'+(her?'heroica':'inspiracion')+'.sql en Supabase.':error.message);
 else if(her){INSH=false;avisoMapa('🦸 Usaste tu inspiración heroica: volvé a tirar el dado.')}
 else{INSN=data;avisoMapa('✦ Usaste tu inspiración sagrada.'+(data?' Te quedan '+data+'.':''))}
 insPintar();if(error)insCargar()}
function insIniciar(){if(TV||modo!=='jug')return;const oye=puOye('av',insCargar);insCargar();setInterval(()=>{if(!puVivo())insCargar()},15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)oye()})}

/* ---------- arranque ---------- */

// el menú en una sola línea: ☰ lo despliega encima del mapa
function menuFino(){const b=$('menuB'),t=b&&b.parentNode;if(TV||!t)return;   // el botón ☰ y cómo se abre: mnuIniciar de app.js
 b.nextElementSibling.remove();$('volverE').innerHTML='←<span class="lg"> Escenario</span>';$('tvAbrir').innerHTML='📺<span class="lg"> TV</span>';const th=document.createElement('div');th.id='telHost';b.after($('volverE'),$('tvAbrir'),th);
 t.querySelector('.tbu>.tbs').remove();t.appendChild(t.querySelector('.oroT'))}   // el oro aparte: si el nombre es largo se corta el nombre
(async()=>{
 const PV=sb.rpc(TV?'tablero_ver_tv':'tablero_ver').then(r=>r,e=>({error:e}));   // el mapa se pide ya, a la vez que quién sos: antes esperaba dos vueltas de internet
 const p=await cabecera('Tablero');if(!p)return;menuFino();if(window.MPJ)MPJ.yo=p.id;YO=p;if(typeof DMESA!=='undefined'){if(DMESA.alNuevo)DMESA.alNuevo.push(caerDeMesa);if(DMESA.oyentes)DMESA.oyentes.push(()=>pintarHist());DMESA.iniciar()}
 const r=await PV;
 if(r.error&&TV){aviso(/tablero_ver_tv|PGRST202|could not find/i.test(r.error.message||'')?'El modo TV necesita setup_tablero14.sql en Supabase.':r.error.message);return}
 if(r.error){
  if(/tablero_ver|PGRST202|could not find|does not exist/i.test(r.error.message||'')){modo='local';cargarLocal();setNb(S.nb);aviso('Modo local: para compartir el tablero con los jugadores corré setup_tablero.sql en Supabase.',true)}
  else{aviso(r.error.message);return}}
 else modo=r.data.dir&&!TV?'dm':'jug';
 document.body.classList.add('m-'+modo);$('bCR').hidden=modo!=='local';
 if(modo==='local'||r.data&&r.data.pas!==undefined)OBJ_OK=true;else sb.from('tablero_agregados').select('bloquea').limit(1).then(x=>{OBJ_OK=!x.error},()=>{});   // ¿está corrido setup_tablero12.sql?
 if(modo==='local'||modo==='dm'){
  $('panel').style.display='block';
  if(modo==='dm'){S=DEF();S.fichas=[];if(r.data.zon!==undefined)CONC_OK=true;else sb.from('combatientes').select('conc_p').limit(1).then(x=>{CONC_OK=!x.error},()=>{CONC_OK=false})}}
 else{$('panel').style.display='none';if(MPED!=null||ENCPED!=null){MPED=ENCPED=null;aviso('Solo quien dirige la mesa puede abrir mapas o poner encuentros en el tablero.')}}
 if(modo==='local'){
  estado(ayuda());pintarAgr();
  try{HIST=JSON.parse(localStorage.getItem(KEYLOG)||'[]')||[]}catch(e){HIST=[]}pintarHist();
  if(S.bg.tipo&&S.bg.url)ponerBg(S.bg.tipo,S.bg.url,{save:false});
  else{S.bg={tipo:'',url:''};despuesDelFondo(false)}
  aplicarHabPend();return}
 pintarHist();pintarAgr();ULT=claveEf(r.data);puOye('tab',()=>{if(!(G||ocupado()))ver()},{propia:true,max:()=>60000});puOye('tu',()=>{iniCargar(true);concCargar(true)});puSabe('tab',r.data.pl);aplicar(r.data);estado(ayuda());
 if(modo==='dm'){cargarPJs();cargarCuentas();const mp=cargarMapas();CRP=crTraer().then(x=>{CRS=x.data||[];opcionesCR();pintarCrFav()});cargarEncT();if(ENCPED!=null)Promise.all([mp,CRP,ENCTP]).then(encPedidoT)}   // las listas de preparar van después de lo que se ve en el mapa
 if($('vista').style.display!=='none'){encuadrar();encMira();CAMK='';camTV(true)}
 if(TV){despierto();document.addEventListener('visibilitychange',despierto)}
 rtIniciar('tablero',()=>ver());
 rtIniciar('escenario',()=>{ver(true);mapaCambio()});   // al mostrar una escena puede abrirse su mapa
 insIniciar();trIniciar();mnIniciar();atIniciar();csIniciar();caeIniciar();if(modo!=='local'&&!TV)SALVA.iniciar();
 if(!TV&&window.NOTAS){NOTAS.iniciar({pj:S.yo});document.addEventListener('keydown',e=>{if((e.key||'').toLowerCase()!=='n'||e.ctrlKey||e.metaKey||e.altKey||FIV||/^(INPUT|TEXTAREA|SELECT)$/.test((e.target||{}).tagName||''))return;e.preventDefault();NOTAS.alternar();sbPintar()})}
 if(window.TELON)TELON.iniciar({modo,tv:TV,activo:()=>!!S.activo,refrescar:()=>ver(true),mapa:mapaTelon,mapaId:()=>MAPA,volverMapa,kit:narrKit,hacer:narrHacer,alPanel:narrPanel});
 if(window.TVR){if(TV)TVR.tele({vista:camVista,camara:()=>{CAMK='';camTV(true)},telon:on=>TELON.permitir(on),estado:()=>{const p=TVR.cam()&&document.getElementById('tvPausa'),e=window.TELON&&TELON.abierto();return p&&p.style.display!=='none'?{que:'pausa'}:e?{que:'escena',tit:TELON.titulo()}:{que:$('vista').style.display!=='none'?'mapa':'nada',cmb:!!S.cmb}}});
  else if(modo==='dm')TVR.iniciar({boton:$('tvAbrir'),vista:camVista})}if(modo==='dm'&&window.HOY){HOY.oyentes.push(()=>{ultPJ=0;cargarPJs();if(!$('cmbOv').hidden)CMBF.forEach((r,i)=>{const c=$('cf'+i);if(c&&r.k==='pj'&&!r.ya&&c.checked!==hoySi(r.f.jugador)){c.checked=!c.checked;c.dispatchEvent(new Event('change',{bubbles:true}))}})});HOY.iniciar()}if(modo==='dm'&&!TV&&window.TINI)TINI.iniciar(()=>{ver(true);iniCargar(true)});   // 🎭 la escena del DM tapa el mapa (telon.js)
 rtIniciar('combate',()=>{ver(true);iniCargar(true)});   // cambia el turno del combate (y las casillas de acción)
 setInterval(()=>{if(!puVivo()&&rtTocaPoll(4,'tablero'))ver()},4000);   // respaldo por si se pierde un aviso: cada 16 s con el tiempo real conectado
 setInterval(()=>{if(modo==='jug'&&S.cmb&&CONC_OK&&concMioT()&&rtTocaPoll(4,'conc'))concCargar()},4000);   // 🧠 salvaciones pendientes (el daño desde otra página no cambia tablero_ver)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)ver(true)});
})();
})();
