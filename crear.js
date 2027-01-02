// crear.js — ✨ Armar mi personaje (setup_crear.sql), dentro de ficha.html: clase, especie, trasfondo, características, habilidades y resumen.
// Necesita clases.js, guardar.js y nivel.js (usa los estilos de su ventana y su forma de guardar). Un solo nombre global: CREA.
// Las elecciones se guardan en fichas.datos.crea: se puede dejar por la mitad y seguir en otro dispositivo.
// Los textos de los rasgos son resúmenes propios.
const CREA = (() => {
  const $ = id => document.getElementById(id), sg = n => (n < 0 ? '−' : '+') + Math.abs(n), CAR = AB.map(a => a[0]), modi = v => Math.floor((v - 10) / 2);
  const CN = k => (AB.find(a => a[0] == k) || [0, k])[1], HN = i => HAB[i][0], TODAS = HAB.map((_, i) => i);
  let CFG = null, G = null, OCUP = false, avi = '', SIG = null;   // CFG = opciones del DM (null = falta el SQL) · G = elecciones

  /* clases: i ícono · d cómo se juega · s salvaciones · n/h cuántas habilidades y de cuáles (índices de HAB; null = cualquiera)
     v valores sugeridos fue des con int sab car · a armas y armaduras · per pericias · p lo que queda por elegir a mano */
  const C = {
    'Bárbaro': { i: '🪓', d: 'Pega fuerte y aguanta todo. Entra en Furia y va al frente.', s: ['fue', 'con'], n: 2, h: [17, 2, 6, 10, 11, 16], v: [15, 13, 14, 10, 12, 8], a: 'Armaduras ligeras y medias, escudos. Armas simples y marciales.', p: ['Maestría con armas: elegí 2 tipos de armas.'] },
    'Bardo': { i: '🎵', d: 'Inspira al grupo, lanza conjuros y sabe un poco de todo.', s: ['des', 'car'], n: 3, h: null, v: [8, 14, 12, 13, 10, 15], a: 'Armaduras ligeras. Armas simples. Tres instrumentos musicales.', p: [] },
    'Clérigo': { i: '☀', d: 'Magia divina: cura, protege y también castiga.', s: ['sab', 'car'], n: 2, h: [4, 12, 9, 13, 14], v: [14, 8, 13, 10, 15, 12], a: 'Armaduras ligeras y medias, escudos. Armas simples.', p: ['Orden divina: elegí Protector o Taumaturgo y anotalo en el rasgo.'] },
    'Druida': { i: '🌿', d: 'Magia de la naturaleza. Desde el nivel 2 se transforma en animales.', s: ['int', 'sab'], n: 2, h: [1, 17, 12, 9, 10, 11, 14, 16], v: [8, 12, 14, 13, 15, 10], a: 'Armaduras ligeras, escudos. Armas simples. Útiles de herboristería.', p: ['Orden primordial: elegí Guardián o Mago y anotalo en el rasgo.'] },
    'Guerrero': { i: '⚔', d: 'El que mejor maneja armas y armaduras. Simple y muy firme.', s: ['fue', 'con'], n: 2, h: [0, 17, 2, 4, 12, 6, 13, 11, 16], v: [15, 14, 13, 8, 10, 12], a: 'Todas las armaduras y escudos. Armas simples y marciales.', p: ['Estilo de combate: elegí uno en 📘 Rasgos › Dotes › 📗 Del catálogo (tipo ⚔ Estilo de combate).', 'Maestría con armas: elegí 3 tipos de armas.'] },
    'Monje': { i: '👊', d: 'Rápido y sin armadura: golpea varias veces con el cuerpo.', s: ['fue', 'des'], n: 2, h: [0, 2, 4, 12, 14, 15], v: [12, 15, 13, 10, 14, 8], a: 'Sin armaduras. Armas simples y marciales ligeras. Una herramienta de artesano o un instrumento.', p: [] },
    'Paladín': { i: '🛡', d: 'Guerrero sagrado: armadura pesada, cura con las manos y castiga.', s: ['sab', 'car'], n: 2, h: [2, 12, 6, 9, 13, 14], v: [15, 10, 13, 8, 12, 14], a: 'Todas las armaduras y escudos. Armas simples y marciales.', p: ['Maestría con armas: elegí 2 tipos de armas.'] },
    'Explorador': { i: '🏹', d: 'Cazador y rastreador, con arco o dos armas y algo de magia.', s: ['fue', 'des'], n: 3, h: [17, 2, 12, 7, 10, 11, 15, 16], v: [12, 15, 13, 8, 14, 10], a: 'Armaduras ligeras y medias, escudos. Armas simples y marciales.', p: ['Maestría con armas: elegí 2 tipos de armas.'] },
    'Pícaro': { i: '🗡', d: 'Sigilo, trampas y un golpe certero que duele mucho.', s: ['des', 'int'], n: 4, h: [0, 2, 3, 12, 6, 7, 11, 13, 8, 15], v: [12, 15, 13, 14, 10, 8], a: 'Armaduras ligeras. Armas simples y marciales sutiles o ligeras. Herramientas de ladrón.', per: 2, p: ['Maestría con armas: elegí 2 tipos de armas.', 'Jerga de ladrones: te da un idioma más.'] },
    'Hechicero': { i: '🔥', d: 'La magia le sale sola: pocos conjuros, muy potentes.', s: ['con', 'car'], n: 2, h: [1, 3, 12, 6, 13, 14], v: [10, 13, 14, 8, 12, 15], a: 'Sin armaduras. Armas simples.', p: [] },
    'Brujo': { i: '👁', d: 'Pactó con algo poderoso. Pocos espacios, que vuelven rápido.', s: ['sab', 'car'], n: 2, h: [1, 3, 4, 6, 7, 10, 14], v: [8, 14, 13, 12, 10, 15], a: 'Armaduras ligeras. Armas simples.', p: ['Invocaciones sobrenaturales: elegí 1 y anotala en el rasgo.'] },
    'Mago': { i: '📖', d: 'El que más conjuros conoce. Frágil, pero tiene respuesta para todo.', s: ['int', 'sab'], n: 2, h: [1, 4, 12, 7, 9, 10, 14], v: [8, 12, 13, 15, 14, 10], a: 'Sin armaduras. Armas simples.', p: [] },
    'Artífice': { i: '⚙', d: 'Inventor: mezcla magia con herramientas y objetos.', s: ['con', 'int'], n: 2, h: [1, 4, 7, 9, 10, 11, 8], v: [8, 14, 13, 15, 12, 10], a: 'Armaduras ligeras y medias, escudos. Armas simples. Herramientas de ladrón, de hojalatero y una de artesano a elección.', p: [] }
  };
  const VO = 'Con poca luz ves como si hubiera luz plena; a oscuras, como con luz tenue y en grises.';
  const LEG = ' Lanzás esos conjuros con Inteligencia, Sabiduría o Carisma (elegís). Los de nivel 3 y 5 salen gratis una vez por descanso largo, y también con tus espacios.';
  const PB = ' Tantas veces como tu competencia por descanso largo.';
  /* especies: m manual (sin nada = Manual del Jugador 2024) · t tamaño · ve velocidad · vo visión en la oscuridad (pies) · r rasgos [nombre, texto] · l elección [título, [[opción, texto, {ve, vo, u}]]]
     h habilidad a elegir (null = cualquiera) · u usos [nombre, 'pb' o cantidad, recarga] · pv vida extra por nivel */
  const E = [
    { n: 'Humano', i: '🧑', d: 'Versátil y con iniciativa: sirve para cualquier clase.', t: 'Mediano o Pequeño', ve: 30, h: null, r: [['Ingenioso', 'Al terminar un descanso largo ganás Inspiración heroica.'], ['Hábil', 'Sos competente en una habilidad más, la que quieras.'], ['Versátil', 'Ganás una dote de origen.']] },
    { n: 'Elfo', i: '🧝', d: 'Ágil y longevo, con sentidos finos y algo de magia.', t: 'Mediano', ve: 30, vo: 60, h: [12, 11, 16], r: [['Linaje feérico', 'Ventaja en las salvaciones para evitar o terminar Encantado.'], ['Sentidos agudos', 'Sos competente en Perspicacia, Percepción o Supervivencia.'], ['Trance', 'No necesitás dormir: hacés un descanso largo en 4 horas de meditación, consciente.']],
      l: ['Linaje élfico', [['Alto elfo', 'Truco Prestidigitación (podés cambiarlo por otro de mago tras cada descanso largo). Nivel 3: Detectar magia. Nivel 5: Paso brumoso.' + LEG], ['Elfo del bosque', 'Tu velocidad es 35 pies. Truco Saber druídico. Nivel 3: Zancada prodigiosa. Nivel 5: Pasar sin rastro.' + LEG, { ve: 35 }], ['Drow', 'Tu visión en la oscuridad llega más lejos. Truco Luces danzantes. Nivel 3: Fuego feérico. Nivel 5: Oscuridad.' + LEG, { vo: 120 }]]] },
    { n: 'Enano', i: '⛏', d: 'Duro como la piedra: más vida y resistencia al veneno.', t: 'Mediano', ve: 30, vo: 120, pv: 1, r: [['Resistencia enana', 'Resistencia al daño de veneno y ventaja en las salvaciones para evitar o terminar Envenenado.'], ['Dureza enana', '+1 a tu vida máxima por cada nivel.'], ['Afinidad con la piedra', 'Acción adicional, tocando piedra: durante 10 minutos sentís las vibraciones a 60 pies.' + PB]], u: [['Afinidad con la piedra', 'pb', 'l']] },
    { n: 'Mediano', i: '🍀', d: 'Chico, valiente y con una suerte increíble.', t: 'Pequeño', ve: 30, r: [['Valiente', 'Ventaja en las salvaciones para evitar o terminar Asustado.'], ['Agilidad de mediano', 'Podés pasar por el espacio de criaturas más grandes que vos, sin quedarte ahí.'], ['Suerte', 'Cuando sacás un 1 en un d20 de una prueba, ataque o salvación, lo volvés a tirar y vale lo nuevo.'], ['Sigilo natural', 'Podés esconderte aunque solo te tape una criatura más grande que vos.']] },
    { n: 'Gnomo', i: '🔧', d: 'Curioso e ingenioso, difícil de engañar con magia.', t: 'Pequeño', ve: 30, vo: 60, r: [['Astucia gnoma', 'Ventaja en las salvaciones de Inteligencia, Sabiduría y Carisma.']],
      l: ['Linaje gnomo', [['Gnomo del bosque', 'Truco Ilusión menor. Siempre tenés preparado Hablar con los animales y lo podés lanzar gratis.' + PB, { u: [['Hablar con los animales', 'pb', 'l']] }], ['Gnomo de las rocas', 'Trucos Remendar y Prestidigitación. En 10 minutos armás un aparatito mecánico diminuto (juguete, encendedor o caja de música); podés tener tres y duran 8 horas.']]] },
    { n: 'Dracónido', i: '🐲', d: 'Sangre de dragón: escupe su elemento y lo resiste.', t: 'Mediano', ve: 30, vo: 60, r: [['Aliento', 'Al Atacar, cambiás un ataque por un cono de 15 pies o una línea de 30 pies por 5 de ancho. Salvación de Destreza CD 8 + Constitución + competencia; 1d10 de tu elemento, mitad si la pasan (2d10 en nivel 5, 3d10 en 11, 4d10 en 17).' + PB], ['Vuelo dracónico', 'Desde el nivel 5: acción adicional, te salen alas espectrales por 10 minutos y volás a tu velocidad. Una vez por descanso largo.']], u: [['Aliento de dragón', 'pb', 'l']],
      l: ['Antepasado', [['Rojo', 'fuego'], ['Dorado', 'fuego'], ['Oropel', 'fuego'], ['Azul', 'relámpago'], ['Bronce', 'relámpago'], ['Negro', 'ácido'], ['Cobre', 'ácido'], ['Blanco', 'frío'], ['Plateado', 'frío'], ['Verde', 'veneno']].map(([n, e]) => [n, 'Tu aliento hace daño de ' + e + ' y tenés resistencia a ese daño.'])] },
    { n: 'Goliat', i: '🏔', d: 'Desciende de gigantes: enorme, fuerte y veloz.', t: 'Mediano', ve: 35, r: [['Complexión poderosa', 'Ventaja en las pruebas para terminar Agarrado, y contás como un tamaño más para cargar peso.'], ['Forma grande', 'Desde el nivel 5: acción adicional, pasás a tamaño Grande 10 minutos, con ventaja en pruebas de Fuerza y +10 pies de velocidad. Una vez por descanso largo.']],
      l: ['Herencia gigante', [['Nubes', 'Acción adicional: te teletransportás hasta 30 pies a un lugar que veas.', 'Salto de las nubes'], ['Fuego', 'Al pegar y dañar con un ataque, sumás 1d10 de fuego.', 'Quemadura del fuego'], ['Escarcha', 'Al pegar y dañar con un ataque, sumás 1d6 de frío y le bajás 10 pies de velocidad hasta tu próximo turno.', 'Frío de la escarcha'], ['Colinas', 'Al pegar y dañar a una criatura Grande o menor, la dejás Derribada.', 'Derribo de las colinas'], ['Piedra', 'Reacción al recibir daño: lo bajás 1d12 + Constitución.', 'Aguante de la piedra'], ['Tormentas', 'Reacción cuando te daña alguien a 60 pies: recibe 1d8 de trueno.', 'Trueno de las tormentas']].map(([n, t, u]) => [n, t + PB, { u: [[u, 'pb', 'l']] }])] },
    { n: 'Orco', i: '💪', d: 'Imparable: corre, aguanta y se levanta de nuevo.', t: 'Mediano', ve: 30, vo: 120, r: [['Oleada de adrenalina', 'Corrés como acción adicional y ganás PG temporales iguales a tu competencia. Tantas veces como tu competencia por descanso corto o largo.'], ['Aguante incansable', 'Cuando caés a 0 PG sin morir en el acto, quedás en 1. Una vez por descanso largo.']], u: [['Oleada de adrenalina', 'pb', 'c'], ['Aguante incansable', 1, 'l']] },
    { n: 'Tiflin', i: '😈', d: 'Herencia de los planos inferiores, con magia propia.', t: 'Mediano o Pequeño', ve: 30, vo: 60, r: [['Presencia de otro mundo', 'Conocés el truco Taumaturgia.']],
      l: ['Legado', [['Infernal', 'Resistencia al fuego. Truco Descarga de fuego. Nivel 3: Reprensión infernal. Nivel 5: Oscuridad.' + LEG], ['Abisal', 'Resistencia al veneno. Truco Rociada venenosa. Nivel 3: Rayo de enfermedad. Nivel 5: Inmovilizar persona.' + LEG], ['Ctónico', 'Resistencia al daño necrótico. Truco Toque helado. Nivel 3: Falsa vida. Nivel 5: Rayo de debilitamiento.' + LEG]]] },
    { n: 'Aasimar', i: '😇', d: 'Lleva una chispa celestial: cura y brilla.', t: 'Mediano o Pequeño', ve: 30, vo: 60, r: [['Resistencia celestial', 'Resistencia al daño necrótico y radiante.'], ['Manos sanadoras', 'Acción: tocás a alguien y tirás tantos d4 como tu competencia; recupera ese total. Una vez por descanso largo.'], ['Portador de luz', 'Conocés el truco Luz (Carisma).'], ['Revelación celestial', 'Desde el nivel 3: acción adicional, 1 minuto. Elegís alas (volás), resplandor (luz y daño radiante alrededor) o mortaja (asustás a los que estén cerca), y una vez por turno sumás tu competencia al daño. Una vez por descanso largo.']], u: [['Manos sanadoras', 1, 'l']] }
  ];
  E.forEach(e => { e.m = e.m || CLASES.PJ; });
  // trasfondos: c las tres características que puede subir · h dos habilidades · o herramienta · f dote de origen
  const T = [
    ['Acólito', ['int', 'sab', 'car'], [12, 14], 'Útiles de calígrafo', 'Iniciado en la magia'], ['Artesano', ['fue', 'des', 'int'], [7, 13], 'Una herramienta de artesano', 'Artesano'],
    ['Animador', ['fue', 'des', 'car'], [0, 5], 'Un instrumento musical', 'Músico'], ['Campesino', ['fue', 'con', 'sab'], [17, 10], 'Herramientas de carpintero', 'Duro'],
    ['Charlatán', ['des', 'con', 'car'], [3, 8], 'Útiles de falsificación', 'Habilidoso'], ['Criminal', ['des', 'con', 'int'], [8, 15], 'Herramientas de ladrón', 'Alerta'],
    ['Erudito', ['con', 'int', 'sab'], [1, 4], 'Útiles de calígrafo', 'Iniciado en la magia'], ['Ermitaño', ['con', 'sab', 'car'], [9, 14], 'Útiles de herboristería', 'Curandero'],
    ['Escriba', ['des', 'int', 'sab'], [7, 11], 'Útiles de calígrafo', 'Habilidoso'], ['Guardia', ['fue', 'int', 'sab'], [2, 11], 'Un juego de mesa', 'Alerta'],
    ['Guía', ['des', 'con', 'sab'], [15, 16], 'Herramientas de cartógrafo', 'Iniciado en la magia'], ['Marinero', ['fue', 'des', 'sab'], [0, 11], 'Herramientas de navegante', 'Pendenciero'],
    ['Mercader', ['con', 'int', 'car'], [17, 13], 'Herramientas de navegante', 'Afortunado'], ['Noble', ['fue', 'int', 'car'], [4, 13], 'Un juego de mesa', 'Habilidoso'],
    ['Soldado', ['fue', 'des', 'con'], [2, 6], 'Un juego de mesa', 'Atacante salvaje'], ['Vagabundo', ['des', 'sab', 'car'], [12, 15], 'Herramientas de ladrón', 'Afortunado']
  ].map(([n, c, h, o, f]) => ({ n, c, h, o, f }));
  const DP = { 'Iniciado en la magia': 'Iniciado en la magia: elegí la lista, dos trucos y un conjuro de nivel 1.', 'Habilidoso': 'Habilidoso: elegí tres habilidades o herramientas más y marcalas en 🎲 Pruebas.', 'Artesano': 'Artesano: elegí tres herramientas de artesano.', 'Músico': 'Músico: elegí tres instrumentos.' };
  const FIJOS = [15, 14, 13, 12, 10, 8], COSTO = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 }, MET = { fijos: 'Valores fijos', puntos: 'Compra por puntos', tirar: 'Tirar 4d6' };
  const P = () => ['clase', 'esp', 'tras', 'car', 'hab', ...(cl() && zl() && BIB && BIB.length ? ['cj'] : []), ...(kits().length && !CFG.e ? ['eq'] : []), 'fin'];
  let CQ = '', TOD = false;   // buscador de conjuros

  // ---- lo elegido ----
  const lleno = x => x != null && x !== '', cl = () => CLASES.L.find(c => c.n == G.clase), cd = () => C[G.clase];
  const otra = () => G.esp == '-', esp = () => E.find(e => e.n == (otra() ? G.eb : G.esp)), lin = () => { const e = esp(); return e && e.l ? e.l[1].find(x => x[0] == G.el) : null; };
  const linX = () => (lin() || [])[2] || {}, num = (v, a, b, x) => { const n = parseInt(v); return isNaN(n) ? x : Math.max(a, Math.min(b, n)); };
  const vel = () => esp() ? linX().ve || esp().ve : num(G.ev, 0, 120, 30), vo = () => esp() ? linX().vo || esp().vo || 0 : num(G.eo, 0, 300, 0);
  // "Troll (rasgos de goliat: Colinas)": lleva el nombre de la especie base para que la visión y la vida del enano se sigan reconociendo
  const espTxt = () => { const e = esp(), x = lin() ? lin()[0] : ''; return otra() ? (G.en || '').trim() + (e ? ' (rasgos de ' + e.n.toLowerCase() + (x ? ': ' + x : '') + ')' : '') : e.n + (x ? ' (' + x + ')' : ''); };
  const orden = () => { const v = (cd() || { v: FIJOS }).v; return CAR.slice().sort((a, b) => v[CAR.indexOf(b)] - v[CAR.indexOf(a)]); };   // de la más importante a la menos
  const propio = () => G.tras == '-', tras = () => T.find(t => t.n == G.tras), trasTxt = () => propio() ? (G.tn || '').trim() : G.tras;
  function tc() {   // las tres características que sube el trasfondo
    if (!propio()) return (tras() || { c: [] }).c; const g = G.tc || [], a = [];
    for (let i = 0; i < 3; i++) a.push(g[i] && !a.includes(g[i]) ? g[i] : orden().find(x => !a.includes(x) && !g.includes(x))); return a;
  }
  const th = () => propio() ? [...new Set((G.th || []).filter(lleno).map(Number))] : (tras() || { h: [] }).h;
  function bono() {   // {fue: 2, des: 1}
    const c = tc(), o = orden().filter(k => c.includes(k)), r = {}; if (G.b3) c.forEach(k => r[k] = 1);
    else if (c.length) { const a = c.includes(G.b2) ? G.b2 : o[0]; r[a] = 2; r[c.includes(G.b1) && G.b1 != a ? G.b1 : o.find(k => k != a)] = 1; } return r;
  }
  const met = () => CFG.met.includes(G.met) ? G.met : CFG.met[0], vals = () => met() == 'tirar' ? (CFG.t || []).map(x => x.t).sort((a, b) => b - a) : FIJOS;
  const gasto = v => CAR.reduce((a, k) => a + (COSTO[v[k]] || 0), 0);
  function sugerir() { const v = vals(); G.v = {}; orden().forEach((k, i) => G.v[k] = v[i] || 8); G.vt = 0; }
  function base() {   // los valores tienen que ser los del método (pudo cambiar el DM, la clase o el método); si no, los sugeridos
    const v = G.v || {}, l = CAR.map(k => v[k]);
    const ok = met() == 'puntos' ? l.every(x => x in COSTO) && gasto(v) <= 27 : GF.igual(l.slice().sort((a, b) => b - a), vals());
    if (!ok || !G.vt) sugerir(); return G.v;
  }
  const total = () => { const v = base(), b = bono(), r = {}; CAR.forEach(k => r[k] = v[k] + (b[k] || 0)); return r; };
  // habilidades: primero las del trasfondo, después las de la clase y al final la de la especie, sin repetir
  const lista = () => (cd() || {}).h || TODAS, hCl = () => (G.hab || []).filter(i => lista().includes(i) && !th().includes(i)).slice(0, (cd() || {}).n || 0);
  const opEsp = () => { const e = esp(), y = [...th(), ...hCl()]; return e && e.h !== undefined ? (e.h || TODAS).filter(i => !y.includes(i)) : []; };   // vacío = no elige (o ya las tiene todas)
  const hEsp = () => lleno(G.eh) && opEsp().includes(+G.eh) ? [+G.eh] : [];
  const comp = () => [...new Set([...th(), ...hCl(), ...hEsp()])], peri = () => (G.per || []).filter(i => comp().includes(i)).slice(0, (cd() || {}).per || 0);
  const dotes = () => { const o = []; if (CFG.dote == 'todos') o.push(propio() ? G.td : (tras() || {}).f); if (CFG.dote != 'no' && esp() && esp().n == 'Humano') o.push(G.ed); return o.filter(Boolean); };
  const catO = () => (DCAT || []).filter(c => c.tipo == 'origen'), deCat = n => catO().find(c => dtNorm(c.nombre) == dtNorm(n));
  const copia = c => { const o = { n: c.nombre, t: c.texto, did: c.id, dv: c.ver }; if ((c.ef || {}).k) o.ef = { k: c.ef.k }; return o; };

  // conjuros de nivel 1: G.ct = trucos, G.cc = conjuros (ids de la biblioteca, en el orden en que los eligió)
  const zl = () => CLASES.lanza(cl(), ''), topeCj = () => { const z = zl(); return z ? { t: z.tr(1), c: z.libro ? 6 : z.pre(1), p: z.pre(1), libro: !!z.libro } : { t: 0, c: 0, p: 0 }; };
  const nvB = b => +(b.datos || {}).nv || 0, deBib = k => (G[k] || []).map(i => (BIB || []).find(b => b.id == i)).filter(Boolean);
  const kits = () => CFG && CFG.k && CFG.eq != 'no' ? CFG.k[G.clase] || [] : [], kit = () => kits().find(x => x.k == G.eq);
  const kitTxt = x => [...x.it.map(([n, q]) => (q > 1 ? q + '× ' : '') + n), x.oro + ' po'].join(', ');

  // si ya lo había armado y lo rehace, primero se saca lo que puso el creador la vez anterior
  function limpia(d) {
    const h = d.crea || {}; if (!h.ok) return d;
    (h.fe || []).forEach(([L, n]) => { const i = d[L].map(e => dtNorm(e.n)).lastIndexOf(dtNorm(n)); if (i >= 0) d[L].splice(i, 1); });
    (h.us || []).forEach(n => { const i = d.cmb.findIndex(x => dtNorm(x.n) == dtNorm(n)); if (i >= 0) d.cmb[i] = { n: '', max: 0, act: 0, r: 'l' }; });
    if (h.cp) d.conjuros = d.conjuros.filter(c => !h.cp.includes(c.id));
    if (h.tx) d.idiomas = String(d.idiomas || '').replace(h.tx, '').trim();
    if (h.pg) { d.pgObj = (+d.pgObj || 0) - h.pg; if (!d.pgObj) delete d.pgObj; } return d;
  }
  function nueva() {   // → {d: ficha armada, hp, m, du, fe, us, falta}
    const d = limpia(GF.clon(S.datos)), c = cl(), k = cd(), e = esp(), l = lin(), fe = [], us = [], falta = [];
    const pon = (L, x) => { d[L].push(x); fe.push([L, x.n]); };
    Object.assign(d, { nombre: (G.nom || '').trim(), clase: c.n, sub: '', nivel: 1, esp: espTxt(), tras: trasTxt(), vel: vel() + ' pies', vuelo: otra() ? (G.evu || '').trim() : '', car: total(), salv: {}, hab: Array(18).fill(0), dg: { d: null, g: 0 } });
    k.s.forEach(x => d.salv[x] = true); comp().forEach(i => d.hab[i] = 1); peri().forEach(i => d.hab[i] = 2);
    if (e) pon('rasgosEsp', { n: 'Tamaño', t: e.t + '.' });
    if (vo()) pon('rasgosEsp', { n: 'Visión en la oscuridad', t: 'Hasta ' + vo() + ' pies. ' + VO });   // el número va enseguida: lo lee voCalc
    if (e) e.r.forEach(([n, t]) => pon('rasgosEsp', { n, t: n == 'Versátil' && CFG.dote == 'no' ? t + ' (En esta mesa las dotes las da el DM.)' : t }));
    if (l) pon('rasgosEsp', { n: e.l[0] + ': ' + l[0], t: l[1] });
    if (!e && (G.er || '').trim()) pon('rasgosEsp', { n: 'Rasgos de ' + (G.en || '').trim(), t: G.er.trim() });
    dotes().forEach(n => { const x = deCat(n); pon('dotes', x ? copia(x) : { n, t: '' }); if (dtNorm(n) == 'afortunado' && !us.includes('Afortunado')) us.push('Afortunado'); });   // esa fila la agrega dtSuerte
    const ya = new Set(d.rasgosClase.map(x => CLASES.alt(x.n))), R = NIV.con(d, rcSugs).map(copia); R.forEach(x => ya.add(CLASES.alt(x.n)));
    (c.f[1] || []).forEach(n => { if (!ya.has(CLASES.alt(n))) R.push({ n, t: '' }); }); R.forEach(x => pon('rasgosClase', x));
    const pb = NIV.con(d, pbf), z = CLASES.lanza(c, '');
    const uso = (n, m, r) => { if (!m) return; const i = d.cmb.findIndex(x => !(x.n || '').trim() && !x.max); if (i < 0) return falta.push(n); d.cmb[i] = { n, max: m, act: m, r }; us.push(n); };
    CLASES.espacios(z, 1).forEach((m, i) => uso(z.tipo == 'pact' ? 'Espacios de pacto nivel 1' : 'Nivel ' + (i + 1), m, z.tipo == 'pact' ? 'c' : 'l'));
    c.u.forEach(([n, , f, r]) => uso(n, NIV.con(d, () => f(1, mc)), typeof r == 'function' ? r(1) : r));
    [...((e || {}).u || []), ...(linX().u || [])].forEach(([n, m, r]) => uso(n, m == 'pb' ? pb : m, r));
    d.conj = z ? z.conj : '';
    const tp = topeCj(), cp = [], mas = (b, prep) => { const x = bibNueva(b, nuevoCid(), prep); d.conjuros.push(x); cp.push(x.id); };
    if (z) { deBib('ct').slice(0, tp.t).forEach(b => mas(b, true)); deBib('cc').slice(0, tp.c).forEach((b, i) => mas(b, i < tp.p)); }
    const du = NIV.con(d, () => dtTiene('duro')) ? 2 : 0, m = NIV.con(d, () => mc('con')), hp = Math.max(1, c.d + m) + ((e || {}).pv || 0) + du; if (du) d.pgObj = (+d.pgObj || 0) + du;
    const he = propio() ? (G.to || '').trim() : tras().o, tx = 'Idiomas: ' + ((G.idi || '').trim() || 'Común') + '.\n' + k.a + (he ? '\nPor tu trasfondo: ' + he + '.' : '');
    d.idiomas = [String(d.idiomas || '').trim(), tx].filter(Boolean).join('\n');
    d.crea = { ...GF.clon(G), p: 'fin', ok: new Date().toISOString().slice(0, 10), fe, us, tx, cp, pe: pendientes(1), pg: du };
    return { d, hp, m, du, fe, us, falta, cp };
  }
  function pendientes(ya) {   // lo que todavía se elige a mano (ya = queda guardado en la ficha al confirmar)
    const o = [], tp = topeCj(), t = tp.t - Math.min(tp.t, (G.ct || []).length), c = tp.c - Math.min(tp.c, (G.cc || []).length);
    if (t || c) o.push('Conjuros: en ✨ Conjuros › 📚 Biblioteca común agregá ' + [t ? t + (t > 1 ? ' trucos' : ' truco') : '', c ? c + (c > 1 ? ' conjuros' : ' conjuro') + ' de nivel 1' : ''].filter(Boolean).join(' y ') + '.');
    o.push(...cd().p); dotes().forEach(n => { if (DP[n]) o.push(DP[n]); });
    if (CFG.e || kit()) { const x = CFG.e ? (CFG.k[CFG.e.c] || []).find(y => y.k == CFG.e.k) : kit(); o.push(x && !x.it.length ? 'Equipo: empezás con ' + x.oro + ' po. Compralo en la Tienda.' : 'Equipo: ponete las armas y la armadura en 🎒 Equipamiento.'); }
    else o.push('Equipo: acordalo con el DM o compralo en la Tienda.'); return o;
  }
  const pend = L => '<ul style="margin:4px 0;padding-left:20px">' + (L || pendientes()).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';

  // ---- pantallas ----
  const op = (n, v, t) => '<label class="nvo' + (G[n] == v ? ' on' : '') + '"><input type="radio" name="cr_' + n + '" data-r="' + n + '" value="' + esc(v) + '"' + (G[n] == v ? ' checked' : '') + '>' + t + '</label>';
  const sel = (at, v, L, vacio) => '<select ' + at + ' style="width:auto">' + (vacio ? '<option value="">' + vacio + '</option>' : '') + L.map(([k, t]) => '<option value="' + esc(String(k)) + '"' + (lleno(v) && String(v) == String(k) ? ' selected' : '') + '>' + esc(String(t)) + '</option>').join('') + '</select>';
  const txt = (n, ph, x) => '<input data-t="' + n + '" placeholder="' + ph + '" value="' + esc(String(G[n] ?? '')) + '"' + (x || '') + '>';
  const nro = (n, v, m, p) => '<input type="number" data-t="' + n + '" min="0" max="' + m + '" step="' + p + '" value="' + esc(String(G[n] ?? v)) + '" style="width:70px"> pies';
  const chk = (at, i, on, no) => '<label class="nvo' + (on ? ' on' : '') + '"' + (no ? ' style="opacity:.5"' : '') + '><input type="checkbox" ' + at + ' value="' + i + '"' + (on ? ' checked' : '') + (no ? ' disabled' : '') + '>' + HN(i) + ' <small>(' + CN(HAB[i][1]) + ')</small></label>';
  const rasgo = ([n, t]) => '<p style="margin:4px 0"><b>' + esc(n) + '.</b> ' + esc(uni(t)) + '</p>';
  const selDote = (n, v) => { const L = catO(); return L.length ? sel('data-s="' + n + '"', v, L.map(c => [c.nombre, c.nombre]), '— elegí —') + (deCat(v) ? '<br><small>' + esc(uni(deCat(v).texto)) + '</small>' : '') : '<small>El catálogo de dotes no está disponible.</small>'; };
  function lisCj() {   // solo trucos y nivel 1; lo que ya tiene anotado en la ficha no se repite
    const z = zl(), q = bibNorm(CQ), tp = topeCj(), ya = new Set(limpia(GF.clon(S.datos)).conjuros.map(c => bibNorm(c.n))), el = b => (G[nvB(b) ? 'cc' : 'ct'] || []).includes(b.id);
    const l = BIB.filter(b => nvB(b) <= 1 && (nvB(b) || tp.t) && !ya.has(bibNorm(b.nombre)) && (el(b) || TOD || z.re.test(CLASES.nr((b.datos || {}).cl))) && (!q || bibNorm(b.nombre).includes(q))).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    const fila = b => { const on = el(b), no = !on && (G[nvB(b) ? 'cc' : 'ct'] || []).length >= (nvB(b) ? tp.c : tp.t), d = b.datos || {}; return '<div class="nvo' + (on ? ' on' : '') + '"' + (no ? ' style="opacity:.5"' : '') + '><label><input type="checkbox" data-cj="' + (nvB(b) ? 'cc' : 'ct') + '" value="' + b.id + '"' + (on ? ' checked' : '') + (no ? ' disabled' : '') + '><b>' + esc(b.nombre) + '</b></label> <small>' + esc([d.esc, d.conc ? 'concentración' : '', d.rit ? 'ritual' : ''].filter(Boolean).join(' · ')) + '</small><details><summary><small>Leer</small></summary>' + cartaCj(d) + '</details></div>'; };
    const sec = (t, n) => { const x = l.filter(b => !!nvB(b) == !!n); return '<h4>' + t + '</h4>' + (x.slice(0, 80).map(fila).join('') || '<small>No hay' + (q ? ' con ese nombre' : ' en la biblioteca para tu clase') + '.</small>') + (x.length > 80 ? '<small>Hay ' + (x.length - 80) + ' más: usá el buscador.</small>' : ''); };
    return (tp.t ? sec('Trucos (' + (G.ct || []).length + ' de ' + tp.t + ')', 0) : '') + sec('Nivel 1 (' + (G.cc || []).length + ' de ' + tp.c + ')', 1);
  }
  const enMan = n => CLASES.ENMANUAL[n] ? ' <small>(en el manual: ' + CLASES.ENMANUAL[n] + ')</small>' : '';
  const porMan = (l, f) => CLASES.porManual(l, x => x.m).map(([m, x]) => '<h4>📕 ' + esc(m) + '</h4>' + x.map(f).join('')).join('');
  const H = {
    cj: () => { const tp = topeCj(); return '<h3>✨ Conjuros</h3><p>Elegí ' + (tp.t ? '<b>' + tp.t + ' trucos</b> (se lanzan siempre, sin gastar nada) y ' : '') + '<b>' + tp.c + ' conjuros de nivel 1</b>' + (tp.libro ? ' para tu libro. Los primeros ' + tp.p + ' que marques quedan preparados.' : '.') + '</p>' +
      '<label><input type="checkbox" data-tod="1"' + (TOD ? ' checked' : '') + '> Ver también los de otras clases</label><input data-q="1" placeholder="Buscar conjuro" value="' + esc(CQ) + '"><div id="crLis">' + lisCj() + '</div><p><small>Si no te decidís podés seguir y elegirlos después en tu ficha.</small></p>'; },
    eq: () => '<h3>🎒 ¿Con qué empezás?</h3><p><small>Te llega a la mochila, y lo que no entre al cofre. Se elige una sola vez, aunque después rehagas el personaje.</small></p>' + kits().map(x => op('eq', x.k, x.it.length ? '<b>Equipo de ' + G.clase.toLowerCase() + '</b><br>' + x.it.map(([n, q]) => '• ' + (q > 1 ? q + '× ' : '') + esc(n)).join('<br>') + '<br>• 💰 ' + x.oro + ' po' : '<b>💰 ' + x.oro + ' po</b><br><small>Comprás lo que quieras en la Tienda.</small>')).join(''),
    clase: () => '<h3>🧙 ¿Qué clase vas a jugar?</h3><p><small>Es lo que más define tu forma de jugar.</small></p>' + porMan(CLASES.L, c => op('clase', c.n, '<b>' + C[c.n].i + ' ' + c.n + '</b> <small>· d' + c.d + ' de vida' + (c.tipo ? ' · ✨ conjuros' : '') + '</small><br><small>' + C[c.n].d + '</small>')),
    esp: () => {
      const e = esp(), l = e && e.l;
      return '<h3>🧬 ¿De qué especie es?</h3>' + porMan(E, x => op('esp', x.n, '<b>' + x.i + ' ' + x.n + '</b>' + enMan(x.n) + '<br><small>' + x.d + '</small>')) + '<h4>✏ Fuera de los manuales</h4>' + op('esp', '-', '<b>✏ Otra</b><br><small>Minotauro, aarakocra, troll… con los rasgos que acuerdes con el DM.</small>') + '<div id="crDet">' +
        (otra() ? '<div class="nvo on"><p>Nombre de la especie:</p>' + txt('en', 'Por ejemplo: Minotauro', ' maxlength="30"') + '<p>Usar los rasgos de: ' + sel('data-s="eb"', G.eb, E.map(x => [x.n, x.n]), 'ninguna (los escribo)') + '</p>' +
          (e ? '' : '<p>Velocidad: ' + nro('ev', 30, 120, 5) + '<br>Visión en la oscuridad: ' + nro('eo', 0, 300, 10) + '</p><textarea data-t="er" rows="4" maxlength="3000" style="width:100%" placeholder="Rasgos de la especie">' + esc(G.er || '') + '</textarea>') +
          '<p>Vuelo (vacío = no vuela): ' + txt('evu', '50 pies', ' maxlength="20" style="width:110px"') + '</p></div>' : '') +
        (e ? '<div class="nvo on"><b>' + e.i + ' ' + e.n + '</b> <small>· ' + e.t + ' · velocidad ' + uni(vel() + ' pies') + (vo() ? ' · ve en la oscuridad ' + uni(vo() + ' pies') : '') + '</small>' + e.r.map(rasgo).join('') + '</div>' + (l ? '<h4>Elegí: ' + l[0].toLowerCase() + '</h4>' + l[1].map(x => op('el', x[0], '<b>' + x[0] + '</b><br><small>' + esc(uni(x[1])) + '</small>')).join('') : '') +
          (e.n == 'Humano' && CFG.dote != 'no' ? '<h4>Dote de origen (Versátil)</h4>' + selDote('ed', G.ed) : '') : '') + '</div>';
    },
    tras: () => '<h3>🎒 ¿Qué hacía antes?</h3><p><small>El trasfondo sube características y da dos habilidades.</small></p>' + T.map(t => op('tras', t.n, '<b>' + t.n + '</b><br><small>' + t.h.map(HN).join(' y ') + ' · sube ' + t.c.map(CN).join(', ') + (CFG.dote == 'todos' ? ' · dote ' + t.f : '') + '</small>')).join('') + op('tras', '-', '<b>✏ Propio</b><br><small>Lo inventás vos y elegís qué te da.</small>') +
      (propio() ? '<div class="nvo on" id="crDet">' + txt('tn', 'Nombre: mecánico, comerciante de hierbas…', ' maxlength="60"') + '<p>Habilidades: ' + [0, 1].map(j => sel('data-th="' + j + '"', (G.th || [])[j], TODAS.map(i => [i, HN(i)]), '— elegí —')).join(' ') + '</p><p>Características que sube: ' + tc().map((k, j) => sel('data-tc="' + j + '"', k, AB)).join(' ') + '</p>' + txt('to', 'Herramienta que sabe usar (opcional)', ' maxlength="60"') + (CFG.dote == 'todos' ? '<p>Dote de origen: ' + selDote('td', G.td) + '</p>' : '') + '</div>' : ''),
    car: () => {
      const M = met(), or = orden(); let h = '<h3>💪 Características</h3>' + (CFG.met.length > 1 ? '<p>' + CFG.met.map(m => '<button data-b="met" data-k="' + m + '"' + (m == M ? ' style="background:#ffe9a0;font-weight:bold"' : '') + '>' + MET[m] + '</button>').join(' ') + '</p>' : '');
      if (M == 'tirar' && !CFG.t) return h + '<p>Tirás 4d6 seis veces y se descarta el dado más bajo de cada una. <b>Es una sola vez</b> y lo ve la mesa.</p><button data-b="tirar"' + (OCUP ? ' disabled' : '') + '>🎲 Tirar las seis</button>';
      const c = tc(), b = bono(), v = base(), t = total(), q = 27 - gasto(v), b2 = CAR.find(k => b[k] == 2), b1 = CAR.find(k => b[k] == 1), bt = (a, k, s, no) => '<button data-b="' + a + '" data-k="' + k + '"' + (no ? ' disabled' : '') + ' style="min-width:36px;margin:0">' + s + '</button>';
      h += '<p><small>' + (M == 'puntos' ? 'Tenés 27 puntos, de 8 a 15. Pasar a 14 y a 15 cuesta 2 cada vez.' : (M == 'tirar' ? 'Tus tiradas: ' : 'Repartí ') + '<b>' + vals().join(', ') + '</b>. Si elegís un valor que ya usa otra, se intercambian.') + '</small></p>' + (M == 'puntos' ? '<p>Te quedan <b class="nvd">' + q + '</b> puntos</p>' : '');
      h += '<table><tr><td></td><td>Base</td><td>Trasf.</td><td>Total</td></tr>' + CAR.map(k => '<tr><td>' + CN(k) + (or.indexOf(k) < 2 ? ' ⭐' : '') + '</td><td style="white-space:nowrap">' + (M == 'puntos' ? bt('menos', k, '−', v[k] <= 8) + ' <b>' + v[k] + '</b> ' + bt('mas', k, '+', v[k] >= 15 || COSTO[v[k] + 1] - COSTO[v[k]] > q) : sel('data-v="' + k + '"', v[k], [...new Set(vals())].map(x => [x, x]))) + '</td><td>' + (b[k] ? '+' + b[k] : '') + '</td><td>' + t[k] + ' (' + sg(modi(t[k])) + ')</td></tr>').join('') + '</table>' +
        '<p><small>⭐ Las más importantes para ' + G.clase.toLowerCase() + '.</small> ' + (G.vt ? '<button data-b="sug">↺ Volver a lo sugerido</button>' : '') + '</p>';
      const r3 = (v3, t3) => '<label class="nvo' + (!!G.b3 == !!v3 ? ' on' : '') + '"><input type="radio" name="cr_b3" data-b3="' + v3 + '"' + (!!G.b3 == !!v3 ? ' checked' : '') + '>' + t3 + '</label>';
      return h + '<h4>Lo que suma tu trasfondo</h4>' + r3(0, '<b>+2 y +1</b>') + r3(1, '<b>+1 a las tres</b> <small>(' + c.map(CN).join(', ') + ')</small>') +
        (G.b3 ? '' : '<p>+2 a ' + sel('data-s="b2"', b2, c.map(k => [k, CN(k)])) + ' · +1 a ' + sel('data-s="b1"', b1, c.filter(k => k != b2).map(k => [k, CN(k)])) + '</p>');
    },
    hab: () => {
      const k = cd(), y = hCl(), f = th(), e = hEsp(), p = peri(), oe = opEsp();
      return '<h3>🎯 Habilidades e idiomas</h3><p>Por tu trasfondo: <b>' + f.map(HN).join(' y ') + '</b></p><h4>Por ser ' + G.clase.toLowerCase() + ': elegí ' + k.n + ' <small>(' + y.length + ' de ' + k.n + ')</small></h4>' +
        lista().filter(i => !f.includes(i)).map(i => chk('data-h="1"', i, y.includes(i), !y.includes(i) && (y.length >= k.n || e.includes(i)))).join('') +
        (oe.length ? '<h4>Por ser ' + esp().n.toLowerCase() + '</h4>' + sel('data-s="eh"', e[0], oe.map(i => [i, HN(i)]), '— elegí una más —') : '') +
        (k.per ? '<h4>◆ Pericia: elegí ' + k.per + ' en las que sos muy bueno <small>(' + p.length + ' de ' + k.per + ')</small></h4>' + comp().map(i => chk('data-e="1"', i, p.includes(i), !p.includes(i) && p.length >= k.per)).join('') : '') +
        '<h4>Idiomas</h4>' + txt('idi', 'Común y dos más', ' maxlength="120"') + '<small>Lo habitual es Común y otros dos.</small>';
    },
    fin: () => {
      const N = nueva(), d = N.d, f = (a, b) => '<tr><td>' + esc(a) + '</td><td>' + esc(String(b)) + '</td></tr>';
      return '<h3>✅ Así queda tu personaje</h3><p>Nombre:</p>' + txt('nom', 'Nombre del personaje', ' maxlength="40"') + '<table>' + f('Clase', d.clase + ' · nivel 1 · 📕 ' + cl().m) + f('Especie', d.esp + (esp() && !otra() ? ' · 📕 ' + esp().m : '')) + f('Trasfondo', d.tras) +
        f('❤ Vida', N.hp + ' (' + cl().d + ' ' + sg(N.m) + ' Con' + ((esp() || {}).pv ? ' +1 enano' : '') + (N.du ? ' +2 Duro' : '') + ')') + CAR.map(k => f(CN(k), d.car[k] + ' (' + sg(modi(d.car[k])) + ')')).join('') + f('Velocidad', uni(d.vel) + (d.vuelo ? ' · vuela ' + uni(d.vuelo) : '')) + f('Salvaciones', cd().s.map(CN).join(', ')) + f('Habilidades', comp().map(i => HN(i) + (d.hab[i] == 2 ? ' ◆' : '')).join(', ')) +
        (d.conj ? f('Lanza conjuros con', CN(d.conj)) : '') + d.cmb.filter(x => N.us.includes(x.n)).map(x => f('🔋 ' + x.n, x.max)).join('') + (N.cp.length ? f('✨ Conjuros', d.conjuros.filter(c => N.cp.includes(c.id)).map(c => c.n).join(', ')) : '') + (CFG.e ? f('🎒 Equipo', 'ya lo recibiste') : kit() ? f('🎒 Equipo', kitTxt(kit())) : '') + '</table><p><b>Rasgos:</b> ' + N.fe.map(x => esc(x[1])).join(', ') + '</p>' + (N.falta.length ? '<p class="nvm">No hay filas libres en Usos y espacios para: ' + N.falta.map(esc).join(', ') + '.</p>' : '') +
        '<h4>Te va a quedar por elegir a mano</h4>' + pend() + '<p><small>' + (G.ok ? 'Se reemplaza lo que puso el creador la vez anterior; lo que agregaste aparte queda. Las características, habilidades y la vida vuelven a lo de acá.' : 'Nada cambia en tu ficha hasta que confirmes. Mientras sea nivel 1, después lo podés rehacer.') + (CFG.nv > 1 ? ' Al confirmar seguís subiendo, un nivel por vez, hasta el <b>nivel ' + CFG.nv + '</b> del grupo.' : '') + '</small></p>';
    },
    listo: () => '<h3>🎉 ¡' + esc(S.datos.nombre || 'Tu personaje') + ' está listo!</h3><p>Te queda por elegir a mano:</p>' + pend() + '<p><small>Esta lista queda arriba en tu ficha.</small></p>' + (NIV.meta() > 1 ? '<div class="nvo on"><b>⬆ Falta llegar al nivel ' + NIV.meta() + '</b><br>Es el nivel del grupo. Vas de a uno y podés cortar y seguir otro día.</div>' : '<p><small>Empezás en nivel 1.</small></p>')
  };
  function valida(p) {   // '' = se puede seguir
    if (p == 'clase') return cd() ? '' : 'Elegí una clase.';
    if (p == 'esp') {
      const e = esp(); if (!otra() && !e) return 'Elegí una especie.'; if (otra() && !(G.en || '').trim()) return 'Escribí el nombre de la especie.';
      if (e && e.l && !lin()) return 'Falta elegir: ' + e.l[0].toLowerCase() + '.'; if (e && e.n == 'Humano' && CFG.dote != 'no' && catO().length && !deCat(G.ed)) return 'Elegí la dote de origen.';
    }
    if (p == 'tras') { if (!propio() && !tras()) return 'Elegí un trasfondo.'; if (propio()) { if (!trasTxt()) return 'Ponele un nombre a tu trasfondo.'; if (th().length < 2) return 'Elegí dos habilidades distintas.'; if (CFG.dote == 'todos' && catO().length && !deCat(G.td)) return 'Elegí la dote de origen.'; }
      const f = CFG.dote == 'todos' && esp() && esp().n == 'Humano' ? (propio() ? G.td : tras().f) : '';   // Iniciado en la magia se puede tener dos veces
      if (f && f == G.ed && f != 'Iniciado en la magia') return 'La dote ' + f + ' ya la elegiste por ser humano: cambiá el trasfondo o volvé un paso y elegí otra.'; }
    if (p == 'car') { if (met() == 'tirar' && !CFG.t) return 'Tirá los dados primero.'; const q = met() == 'puntos' ? 27 - gasto(base()) : 0; if (q) return 'Te queda' + (q > 1 ? 'n ' + q + ' puntos' : ' 1 punto') + ' por gastar.'; }
    if (p == 'hab') { const k = cd(); if (hCl().length < k.n) return 'Elegí ' + k.n + ' habilidades de tu clase.'; if (opEsp().length && !hEsp().length) return 'Elegí la habilidad que te da tu especie.'; if (k.per && peri().length < k.per) return 'Elegí ' + k.per + ' habilidades para la pericia.'; }
    if (p == 'eq' && !kit()) return 'Elegí tu equipo o el oro.';
    if (p == 'fin' && !(G.nom || '').trim()) return 'Ponele un nombre.';
    return '';
  }
  function pinta(arriba) {
    const o = $('crOv'); if (!G || !o) return; const PASOS = P(), L = G.p == 'listo', y = o.scrollTop; if (!L && !PASOS.includes(G.p)) G.p = 'fin'; const i = PASOS.indexOf(G.p);
    o.innerHTML = '<div class="nvw"><div class="nvh"><span>✨ Armar mi personaje</span><button data-b="cerrar" aria-label="Cerrar">✖</button></div><div class="nvc"><div class="nvp">' + PASOS.map((x, j) => '<i class="' + (L || j <= i ? 'on' : '') + '"></i>').join('') + '</div>' + H[G.p]() + '</div>' +
      '<div class="nvf" style="flex-wrap:wrap">' + (avi ? '<div class="nvm" style="flex-basis:100%">' + esc(avi) + '</div>' : '') + (L ? '<button data-b="cerrar">Ver mi ficha</button>' + (NIV.meta() > 1 ? '<button data-b="subir" style="background:linear-gradient(#ffe9a0,#d9a520);font-weight:bold">⬆ Seguir: nivel 2</button>' : '') : (i ? '<button data-b="atras">◀ Atrás</button>' : G.ok ? '<span></span>' : '<button data-b="no">Prefiero llenarla a mano</button>') +
      (G.p == 'fin' ? '<button data-b="ok"' + (OCUP ? ' disabled' : '') + ' style="background:linear-gradient(#ffe9a0,#d9a520);font-weight:bold">' + (OCUP ? 'Guardando…' : '✨ ¡Crear personaje!') + '</button>' : '<button data-b="sig">Siguiente ▶</button>')) + '</div></div>';
    o.scrollTop = arriba ? 0 : y;
  }
  const guardaG = () => { if (!G || G.p == 'listo' || OCUP) return; S.datos.crea = GF.clon(G); guardarD(); boton(); };
  const armable = () => { const d = S.datos; return !RO && (parseInt(d.nivel) || 1) <= 1 && !(Array.isArray(d.nvh) && d.nvh.length) && (!String(d.clase || '').trim() || !!(d.crea && d.crea.ok)); };   // MISMA regla que crear_puede
  function abrir() {
    if (!CFG || !armable()) return; const c = S.datos.crea; G = c && typeof c == 'object' && !Array.isArray(c) ? GF.clon(c) : {}; delete G.no; delete G.fin; delete G.pe; avi = ''; CQ = ''; const PASOS = P();
    if (!PASOS.includes(G.p) || G.ok) G.p = 'clase'; if (G.idi == null) G.idi = 'Común'; if (!G.nom) G.nom = S.datos.nombre || (YOU && (YOU.nombre || YOU.username)) || '';
    const f = PASOS.slice(0, PASOS.indexOf(G.p)).find(valida); if (f) G.p = f;   // si cambiaron las opciones del DM, vuelve al primer paso que falte
    let o = $('crOv'); if (!o) { o = document.createElement('div'); o.id = 'crOv'; o.className = 'nvov'; document.body.appendChild(o); o.addEventListener('click', clic); o.addEventListener('change', cambio); o.addEventListener('input', e => { const k = e.target.dataset.t; if (k) G[k] = e.target.value; if (e.target.dataset.q) { CQ = e.target.value; $('crLis').innerHTML = lisCj(); } }); }
    o.style.display = ''; document.body.style.overflow = 'hidden'; pinta(1);
  }
  function cerrar() { guardaG(); const o = $('crOv'); if (o) o.style.display = 'none'; document.body.style.overflow = ''; }
  function clic(e) {
    const b = e.target.closest('[data-b]'); if (!b || OCUP) return; const PASOS = P(), i = PASOS.indexOf(G.p), k = b.dataset.k; avi = '';
    switch (b.dataset.b) {
      case 'cerrar': return cerrar();
      case 'subir': cerrar(); return NIV.seguir(1);
      case 'no': G.no = 1; return cerrar();
      case 'atras': G.p = PASOS[i - 1]; guardaG(); return pinta(1);
      case 'sig': avi = valida(G.p); if (!avi) { G.p = PASOS[i + 1]; guardaG(); } return pinta(!avi);
      case 'met': G.met = k; G.vt = 0; return pinta();
      case 'sug': sugerir(); return pinta();
      case 'mas': case 'menos': G.v[k] += b.dataset.b == 'mas' ? 1 : -1; G.vt = 1; return pinta();
      case 'tirar': return tirar();
      case 'ok': return crear();
    }
  }
  function cambio(e) {
    const x = e.target, D = x.dataset; avi = '';
    const tog = (n, l) => { G[n] = x.checked ? [...l, +x.value] : l.filter(z => z != +x.value); };
    if (D.r) { G[D.r] = x.value; if (D.r == 'clase') { G.hab = []; G.per = []; G.ct = []; G.cc = []; G.eq = ''; G.vt = 0; G.b2 = G.b1 = ''; } if (D.r == 'esp') G.el = G.eh = ''; if (D.r == 'tras') G.b2 = G.b1 = ''; }
    else if (D.v) { const a = G.v[D.v], n = +x.value, o = CAR.find(k => k != D.v && G.v[k] == n); if (n == a) return; if (o) G.v[o] = a; G.v[D.v] = n; G.vt = 1; }   // intercambia con la que lo tenía
    else if (D.tod) TOD = x.checked; else if (D.cj) tog(D.cj, G[D.cj] || []);
    else if (D.b3) G.b3 = +D.b3; else if (D.h) tog('hab', hCl()); else if (D.e) tog('per', peri());
    else if (D.th) { G.th = [...(G.th || ['', ''])]; G.th[+D.th] = x.value === '' ? '' : +x.value; }
    else if (D.tc) { const l = tc(), j = +D.tc, o = l.indexOf(x.value); if (o >= 0) l[o] = l[j]; l[j] = x.value; G.tc = l; G.b2 = G.b1 = ''; }
    else if (D.s) { G[D.s] = x.value; if (D.s == 'eb') G.el = G.eh = ''; } else return;
    pinta(); if (D.r == 'esp' || D.r == 'tras') { const d = $('crDet'); if (d) d.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  }
  const mal = e => /PGRST202|could not find/i.test((e.code || '') + (e.message || '')) ? 'Falta correr setup_crear.sql en Supabase.' : e.message;
  async function tirar() {
    OCUP = true; pinta(); let r; try { await dFlush(); r = await sb.rpc('crear_tirar'); } catch (e) { r = { error: { message: 'No se pudo tirar: revisá la conexión.' } }; } OCUP = false;
    if (r.error) avi = mal(r.error); else { CFG.t = r.data; G.vt = 0; try { rtPing('dados'); if (navigator.vibrate) navigator.vibrate(60); } catch (e) {} } pinta();
  }
  async function crear() {
    const f = P().find(valida); if (f) { avi = valida(f); G.p = f; return pinta(1); }
    if (G.ok && !confirm('¿Rehacer el personaje? Las características, habilidades y la vida vuelven a lo que elegiste acá.')) return;
    guardaG(); OCUP = true; pinta(); let r; try { r = await NIV.aplicar('pj_crear', () => { const N = nueva(); return { d: N.d, arg: { p_hp: N.hp, ...(kit() && !CFG.e ? { p_eq: G.eq } : {}) } }; }); } catch (e) { console.warn(e); r = { error: { message: 'No se pudo guardar: revisá la conexión y probá de nuevo.' } }; }
    OCUP = false; if (r.error) { avi = mal(r.error); return pinta(); }
    if (r.data.e) CFG.e = r.data.e; if (r.data.oro != null && $('oro')) $('oro').textContent = r.data.oro;
    NIV.poner({ sube: r.data.sube, crea_n: r.data.crea_n }); NIV.mostrar(r.x.d, r.data); document.querySelectorAll('#sal input').forEach((e, i) => e.checked = !!S.datos.salv[CAR[i]]); pintarTxt('idiomas'); sincNombre();
    G.p = 'listo'; pinta(1); try { if (navigator.vibrate) navigator.vibrate([60, 50, 60, 50, 160]); } catch (e) {}
  }
  function boton() {   // lo llama calc(): solo repinta si cambió algo
    const b = $('crB'); if (!b) return; const p = !!CFG && armable(), c = S.datos.crea || {}, s = [p, NIV.meta(), c.ok, c.no, c.fin, !!c.clase, c.clase, c.tras, c.esp].join(); if (s === SIG) return; SIG = s;
    if (RO || (c.ok ? c.fin || (!p && !c.pe) : !p)) b.innerHTML = '';
    else if (c.ok) {   // la lista sigue a la vista aunque ya haya subido de nivel; rehacer, solo en nivel 1
      const o = G; let l = ''; try { if (c.pe) l = pend(c.pe); else { G = GF.clon(c); l = pend(); } } catch (e) {} G = o;
      b.innerHTML = '<details class="box"><summary><b>📝 Te queda por elegir a mano</b></summary>' + l + (p ? '<button onclick="CREA.abrir()">↺ Rehacer el personaje</button> ' : '') + '<button onclick="CREA.fin()">✔ Ya está, no mostrar más</button></details>';
    } else b.innerHTML = c.no ? '<button onclick="CREA.abrir()">✨ Armar mi personaje paso a paso</button>' : '<button class="nvgo" onclick="CREA.abrir()">✨ ' + (c.clase ? 'Seguir armando mi personaje' : 'Armar mi personaje') + '</button>';
  }
  function fin() { if (!confirm('¿Ocultar la lista? Después ya no se puede rehacer el personaje desde acá.')) return; S.datos.crea.fin = 1; guardarD(); boton(); }
  async function iniciar() {   // las opciones se piden solo si la ficha está sin armar
    if (!armable()) return; try { const r = await sb.rpc('crear_cfg'); if (!r.error && r.data) CFG = r.data; } catch (e) {} boton();
  }
  // usos de la especie que valen "tantas veces como tu competencia": nivel.js los hace crecer
  const usosPB = new Set(E.flatMap(e => [...(e.u || []), ...(e.l ? e.l[1].flatMap(x => (x[2] || {}).u || []) : [])]).filter(u => u[1] == 'pb').map(u => CLASES.nr(u[0])));
  return { abrir, boton, iniciar, fin, usosPB };
})();
