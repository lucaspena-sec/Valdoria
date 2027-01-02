// clases.js — clases y subclases de D&D 2024: números por nivel y NOMBRES de los rasgos (los textos van en el catálogo 📗 Dotes y rasgos).
// Lo usa nivel.js (subir de nivel). Un solo nombre global: CLASES.
const CLASES = (() => {
  const nr = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const pasos = o => n => { let v = 0; for (const k in o) if (n >= +k) v = o[k]; return v; };   // {1:2,5:3} = 2 desde el nivel 1, 3 desde el 5
  const lista = a => n => a[n - 1] || 0;
  const FULL = [[2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1],
    [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1]];
  const PC = lista([4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22]), PM = lista([2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15]);
  const F = 'Heroes of Faerûn', E = 'Forge of the Artificer', R = 'Ravenloft: The Horrors Within', A = 'Arcana Unleashed', D = 'Shadowfell Secrets (D&D Beyond)', W = 'World of Warcraft', V = '😈 Villanos (Unearthed Arcana, de prueba)', P = 'Manual del Jugador 2024';
  const sub = (p, ...o) => [...p.map(n => [n, P]), ...o];
  /* re: cómo reconocerla en el campo Clase · d: dado · tipo: espacios (full, half, pact) · tr/pre: trucos y conjuros preparados
     f: rasgos por nivel · ns: niveles con rasgo de subclase · av: cosas para elegir o anotar a mano
     m: manual de donde sale la clase (sin nada = Manual del Jugador 2024); en subs, el manual va al lado de cada nombre
     u: usos [nombre, cómo reconocer la fila, máximo(nivel, mod), recarga] · es: valores que crecen [nombre, valor(nivel)] */
  const L = [
    { n: 'Bárbaro', re: /barbar/, d: 12, ns: [3, 6, 10, 14], subs: sub(['Senda del Berserker', 'Senda del Corazón Salvaje', 'Senda del Árbol del Mundo', 'Senda del Fanático'], ['Senda de los Elementos', W], ['Senda del Guardián Espiritual', W]),
      u: [['Furia', /^(furias?|rage)$/, pasos({ 1: 2, 3: 3, 6: 4, 12: 5, 17: 6 }), 'l']], es: [['Daño de Furia', n => '+' + pasos({ 1: 2, 9: 3, 16: 4 })(n)], ['Maestrías con armas', pasos({ 1: 2, 4: 3, 10: 4 })]],
      f: { 1: ['Furia', 'Defensa sin armadura', 'Maestría con armas'], 2: ['Sentido del peligro', 'Ataque temerario'], 3: ['Conocimiento primordial'], 5: ['Ataque adicional', 'Movimiento rápido'], 7: ['Instinto salvaje', 'Salto instintivo'], 9: ['Golpe brutal'], 11: ['Furia implacable'], 13: ['Golpe brutal mejorado'], 15: ['Furia persistente'], 18: ['Poder indómito'], 20: ['Campeón primordial'] },
      av: { 3: 'Conocimiento primordial: marcá una habilidad nueva de tu clase en Pruebas.', 5: 'Movimiento rápido: +10 pies de velocidad sin armadura pesada. Sumalo en Datos.', 17: 'Tu Golpe brutal vuelve a mejorar.', 20: 'Campeón primordial: Fuerza y Constitución suben 4 (hasta 25). Cambialas a mano en Pruebas.' } },
    { n: 'Bardo', re: /\bbard/, d: 8, tipo: 'full', conj: 'car', ns: [3, 6, 14], subs: sub(['Colegio de la Danza', 'Colegio del Glamour', 'Colegio del Saber', 'Colegio del Valor'], ['Colegio de la Luna', F], ['Colegio de los Espíritus', R], ['Colegio de las Espadas', 'Xanathar (2014)']),
      tr: pasos({ 1: 2, 4: 3, 10: 4 }), pre: PC, u: [['Inspiración bárdica', /inspiracion (bardica|de bardo)|bardic/, (n, m) => Math.max(1, m('car')), n => n >= 5 ? 'c' : 'l']], es: [['Dado de Inspiración bárdica', n => 'd' + pasos({ 1: 6, 5: 8, 10: 10, 15: 12 })(n)]],
      f: { 1: ['Inspiración bárdica', 'Lanzamiento de conjuros'], 2: ['Pericia', 'Aprendiz de mucho'], 5: ['Fuente de inspiración'], 7: ['Contraencantamiento'], 10: ['Secretos mágicos'], 18: ['Inspiración superior'], 20: ['Palabras de creación'] },
      av: { 2: 'Pericia: elegí 2 habilidades y ponelas en ◆ maestría en Pruebas.', 9: 'Pericia: elegí otras 2 habilidades y ponelas en ◆ maestría en Pruebas.', 10: 'Secretos mágicos: desde ahora podés elegir también conjuros de clérigo, druida y mago.' } },
    { n: 'Clérigo', re: /cleri[gc]/, d: 8, tipo: 'full', conj: 'sab', ns: [3, 6, 17], subs: sub(['Dominio de la Vida', 'Dominio de la Luz', 'Dominio del Engaño', 'Dominio de la Guerra'], ['Dominio del Conocimiento', F], ['Dominio de la Tumba', R], ['Dominio Arcano', A], ['Dominio de la Disciplina', W], ['Dominio de la Sombra', W], ['Dominio de la Pestilencia', V]),
      tr: pasos({ 1: 3, 4: 4, 10: 5 }), pre: PC, u: [['Canalizar divinidad', /canalizar|channel/, pasos({ 2: 2, 6: 3, 18: 4 }), 'l']],
      f: { 1: ['Lanzamiento de conjuros', 'Orden divina'], 2: ['Canalizar divinidad'], 5: ['Abrasar muertos vivientes'], 7: ['Golpes benditos'], 10: ['Intervención divina'], 14: ['Golpes benditos mejorados'], 20: ['Intervención divina mayor'] }, av: {} },
    { n: 'Druida', re: /druid/, d: 8, tipo: 'full', conj: 'sab', ns: [3, 6, 10, 14], subs: sub(['Círculo de la Tierra', 'Círculo de la Luna', 'Círculo del Mar', 'Círculo de las Estrellas'], ['Círculo del Titán', V]),
      tr: pasos({ 1: 2, 4: 3, 10: 4 }), pre: PC, u: [['Forma salvaje', /forma salvaje|wild shape/, pasos({ 2: 2, 6: 3, 17: 4 }), 'l']],
      f: { 1: ['Lanzamiento de conjuros', 'Druídico', 'Orden primordial'], 2: ['Forma salvaje', 'Compañero salvaje'], 5: ['Resurgir salvaje'], 7: ['Furia elemental'], 15: ['Furia elemental mejorada'], 18: ['Conjuros de bestia'], 20: ['Archidruida'] }, av: {} },
    { n: 'Guerrero', re: /guerrer|fighter/, d: 10, ns: [3, 7, 10, 15, 18], subs: sub(['Campeón', 'Maestro de Batalla', 'Caballero Arcano', 'Guerrero Psiónico'], ['Portaestandarte', F], ['Arquero Arcano', A], ['Caballero del Pesar', D], ['Caballero del Infierno', V]),
      u: [['Segundo aliento', /segundo aliento|second wind|(?:tomar|recuperar) aliento|nuevas energias/, pasos({ 1: 2, 4: 3, 10: 4 }), 'l'], ['Oleada de acción', /oleada|action surge|accion subita|impetu/, pasos({ 2: 1, 17: 2 }), 'c'], ['Indomable', /indomable|indomitable/, pasos({ 9: 1, 13: 2, 17: 3 }), 'l']], es: [['Maestrías con armas', pasos({ 1: 3, 4: 4, 10: 5, 16: 6 })]],
      f: { 1: ['Estilo de combate', 'Segundo aliento', 'Maestría con armas'], 2: ['Oleada de acción', 'Mente táctica'], 5: ['Ataque adicional', 'Cambio táctico'], 9: ['Indomable', 'Maestro táctico'], 11: ['Dos ataques adicionales'], 13: ['Ataques estudiados'], 20: ['Tres ataques adicionales'] }, av: {} },
    { n: 'Monje', re: /monje|monk/, d: 8, ns: [3, 6, 11, 17], subs: sub(['Guerrero de la Mano Abierta', 'Guerrero de la Misericordia', 'Guerrero de la Sombra', 'Guerrero de los Elementos'], ['Guerrero de las Artes Místicas', A], ['Guerrero de los Brebajes Místicos', W]),
      u: [['Puntos de concentración', /^(puntos? de (concentracion|ki|chi|enfoque|foco)|ki|chi|focus.*)$/, n => n >= 2 ? n : 0, 'c'], ['Metabolismo asombroso', /metabolismo/, n => n >= 2 ? 1 : 0, 'l']], es: [['Dado de Artes marciales', n => 'd' + pasos({ 1: 6, 5: 8, 11: 10, 17: 12 })(n)], ['Movimiento sin armadura (pies)', n => '+' + pasos({ 1: 0, 2: 10, 6: 15, 10: 20, 14: 25, 18: 30 })(n)]],
      f: { 1: ['Artes marciales', 'Defensa sin armadura'], 2: ['Concentración del monje', 'Movimiento sin armadura', 'Metabolismo asombroso'], 3: ['Desviar ataques'], 4: ['Caída lenta'], 5: ['Ataque adicional', 'Golpe aturdidor'], 6: ['Golpes potenciados'], 7: ['Evasión'], 9: ['Movimiento acrobático'], 10: ['Concentración elevada', 'Autorrestauración'], 13: ['Desviar energía'], 14: ['Superviviente disciplinado'], 15: ['Concentración perfecta'], 18: ['Defensa superior'], 20: ['Cuerpo y mente'] },
      av: { 14: 'Superviviente disciplinado: tildá las seis salvaciones en Pruebas.', 20: 'Cuerpo y mente: Destreza y Sabiduría suben 4 (hasta 25). Cambialas a mano en Pruebas.' } },
    { n: 'Paladín', re: /paladin/, d: 10, tipo: 'half', conj: 'car', ns: [3, 7, 15, 20], subs: sub(['Juramento de Entrega', 'Juramento de Gloria', 'Juramento de los Antiguos', 'Juramento de Venganza'], ['Juramento de los Genios Nobles', F], ['Juramento de la Hoja de Ébano', W], ['Juramento de lo Sagrado', W]),
      pre: PM, u: [['Imposición de manos', /imposicion|lay on hands/, n => n * 5, 'l'], ['Canalizar divinidad', /canalizar|channel/, pasos({ 3: 2, 11: 3 }), 'l']],
      f: { 1: ['Imposición de manos', 'Lanzamiento de conjuros', 'Maestría con armas'], 2: ['Estilo de combate', 'Castigo del paladín'], 3: ['Canalizar divinidad'], 5: ['Ataque adicional', 'Corcel fiel'], 6: ['Aura de protección'], 9: ['Abjurar enemigos'], 10: ['Aura de valor'], 11: ['Golpes radiantes'], 14: ['Toque restaurador'], 18: ['Expansión del aura'] },
      av: { 2: 'Estilo de combate: elegí uno en Rasgos › Dotes › 📗 Del catálogo (tipo ⚔ Estilo de combate).' } },
    { n: 'Explorador', re: /explorador|ranger|guardabosque/, d: 10, tipo: 'half', conj: 'sab', ns: [3, 7, 11, 15], subs: sub(['Señor de las Bestias', 'Errante Feérico', 'Acechador en la Penumbra', 'Cazador'], ['Caminante Invernal', F], ['Guardián Hueco', R], ['Cazador de Demonios', W]),
      pre: PM, u: [['Enemigo predilecto', /enemigo predilecto|favored enemy/, pasos({ 1: 2, 5: 3, 9: 4, 13: 5, 17: 6 }), 'l']],
      f: { 1: ['Lanzamiento de conjuros', 'Enemigo predilecto', 'Maestría con armas'], 2: ['Explorador diestro', 'Estilo de combate'], 5: ['Ataque adicional'], 6: ['Errante'], 9: ['Pericia'], 10: ['Incansable'], 13: ['Cazador implacable'], 14: ['Velo de la naturaleza'], 17: ['Cazador preciso'], 18: ['Sentidos salvajes'], 20: ['Matador de enemigos'] },
      av: { 2: 'Elegí un estilo de combate (Rasgos › Dotes › 📗 Del catálogo) y una habilidad para poner en ◆ maestría en Pruebas.', 6: 'Errante: +10 pies de velocidad sin armadura pesada. Sumalo en Datos.', 9: 'Pericia: elegí 2 habilidades y ponelas en ◆ maestría en Pruebas.' } },
    { n: 'Pícaro', re: /picar|rogue/, d: 8, ns: [3, 9, 13, 17], subs: sub(['Ladrón', 'Asesino', 'Embaucador Arcano', 'Cuchilla del Alma'], ['Vástago de los Tres', F], ['Fantasma', R], ['Espadachín', W]),
      u: [['Golpe de suerte', /golpe de suerte|stroke of luck/, n => n >= 20 ? 1 : 0, 'c']], es: [['Ataque furtivo', n => Math.ceil(n / 2) + 'd6']],
      f: { 1: ['Pericia', 'Ataque furtivo', 'Jerga de ladrones', 'Maestría con armas'], 2: ['Acción astuta'], 3: ['Puntería firme'], 5: ['Golpe astuto', 'Esquiva asombrosa'], 7: ['Evasión', 'Talento confiable'], 11: ['Golpe astuto mejorado'], 14: ['Golpes arteros'], 15: ['Mente escurridiza'], 18: ['Elusivo'], 20: ['Golpe de suerte'] },
      av: { 6: 'Pericia: elegí otras 2 habilidades y ponelas en ◆ maestría en Pruebas.', 15: 'Mente escurridiza: tildá las salvaciones de Sabiduría y Carisma en Pruebas.' } },
    { n: 'Hechicero', re: /hechicer|sorcer/, d: 6, tipo: 'full', conj: 'car', ns: [3, 6, 14, 18], subs: sub(['Hechicería Aberrante', 'Hechicería Mecánica', 'Hechicería Dracónica', 'Hechicería de Magia Salvaje'], ['Hechicería de Fuego Mágico', F], ['Hechicería de la Sombra', R], ['Hechicería Demoníaca', V]),
      tr: pasos({ 1: 4, 4: 5, 10: 6 }), pre: lista([2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22]), u: [['Puntos de hechicería', /puntos? de hechiceria|sorcery points?/, n => n >= 2 ? n : 0, 'l'], ['Hechicería innata', /hechiceria innata|innate sorcery/, () => 2, 'l']], es: [['Opciones de Metamagia', pasos({ 2: 2, 10: 4, 17: 6 })]],
      f: { 1: ['Lanzamiento de conjuros', 'Hechicería innata'], 2: ['Fuente de magia', 'Metamagia'], 5: ['Restauración hechicera'], 7: ['Hechicería encarnada'], 20: ['Apoteosis arcana'] }, av: { 2: 'Metamagia: elegí 2 opciones y anotalas en el rasgo.', 10: 'Metamagia: elegí 2 opciones más.', 17: 'Metamagia: elegí 2 opciones más.' } },
    { n: 'Brujo', re: /bruj|warlock/, d: 8, tipo: 'pact', conj: 'car', ns: [3, 6, 10, 14], subs: sub(['Patrón Archihada', 'Patrón Celestial', 'Patrón Infernal', 'Patrón Gran Antiguo'], ['Patrón No Muerto', R], ['Patrón Vestigio', A]),
      tr: pasos({ 1: 2, 4: 3, 10: 4 }), pre: lista([2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15]), u: [['Astucia mágica', /astucia magica|magical cunning/, n => n >= 2 ? 1 : 0, 'l'], ...[[6, 11], [7, 13], [8, 15], [9, 17]].map(([c, l]) => ['Arcano místico (nivel ' + c + ')', new RegExp('arcano mistico.*' + c), n => n >= l ? 1 : 0, 'l'])],
      es: [['Invocaciones sobrenaturales', pasos({ 1: 1, 2: 3, 5: 5, 7: 6, 9: 7, 12: 8, 15: 9, 18: 10 })]],
      f: { 1: ['Invocaciones sobrenaturales', 'Magia de pacto'], 2: ['Astucia mágica'], 9: ['Contactar al patrón'], 11: ['Arcano místico'], 20: ['Maestro sobrenatural'] },
      av: { 11: 'Arcano místico: elegí un conjuro de brujo de nivel 6.', 13: 'Arcano místico: elegí un conjuro de brujo de nivel 7.', 15: 'Arcano místico: elegí un conjuro de brujo de nivel 8.', 17: 'Arcano místico: elegí un conjuro de brujo de nivel 9.' } },
    { n: 'Mago', re: /\bmag[oa]\b|wizard/, d: 6, tipo: 'full', conj: 'int', libro: true, ns: [3, 6, 10, 14], subs: sub(['Abjurador', 'Adivino', 'Evocador', 'Ilusionista'], ['Cantor de la Hoja', F], ['Conjurador', A], ['Encantador', A], ['Nigromante', A], ['Transmutador', A]),
      tr: pasos({ 1: 3, 4: 4, 10: 5 }), pre: lista([4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25]), u: [['Recuperación arcana', /recuperacion arcana|arcane recovery/, () => 1, 'l']],
      f: { 1: ['Lanzamiento de conjuros', 'Adepto en rituales', 'Recuperación arcana'], 2: ['Erudito'], 5: ['Memorizar conjuro'], 18: ['Maestría en conjuros'], 20: ['Conjuros característicos'] }, av: { 2: 'Erudito: elegí una habilidad de saber y ponela en ◆ maestría en Pruebas.' } },
    { n: 'Artífice', m: E, re: /artific/, d: 8, tipo: 'half', conj: 'int', ns: [3, 5, 9, 15], subs: [['Alquimista', E], ['Armero', E], ['Artillero', E], ['Herrero de Batalla', E], ['Cartógrafo', E], ['Reanimador', R]],
      tr: pasos({ 1: 2, 10: 3, 14: 4 }), pre: PM, u: [['Destello de genialidad', /destello|flash of genius/, (n, m) => n >= 7 ? Math.max(1, m('int')) : 0, 'l']],
      f: { 1: ['Lanzamiento de conjuros', 'Magia de artesano'], 2: ['Replicar objeto mágico'], 6: ['Ajustar objetos mágicos'], 7: ['Destello de genialidad'], 10: ['Adepto de los objetos mágicos'], 11: ['Objeto almacenaconjuros'], 14: ['Artífice avanzado'], 18: ['Maestro de los objetos mágicos'], 20: ['Alma de artífice'] }, av: {} }];
  L.forEach(c => { c.m = c.m || P; });
  // cómo se llama en el Manual del Jugador en español lo que acá tiene otro nombre (el de acá no se cambia: está guardado en fichas y catálogo)
  const ENMANUAL = { 'Colegio del Saber': 'Colegio del conocimiento', 'Maestro de Batalla': 'Maestro del combate', 'Cuchilla del Alma': 'Rebanaalmas', 'Patrón Archihada': 'Patrón feérico', 'Patrón Gran Antiguo': 'Patrón primigenio', 'Tiflin': 'Tiefling' };
  // [[manual, [cosas]]]: el Manual del Jugador siempre primero
  const porManual = (l, f) => [...new Set([P, ...l.map(f)])].map(m => [m, l.filter(x => f(x) == m)]).filter(x => x[1].length);
  const TERC = /caballero arcano|eldritch knight|embaucador arcano|arcane trickster/;   // subclases con un tercio de los espacios (lista de mago, Inteligencia)
  const de = t => { const s = nr(t), l = L.filter(c => c.re.test(s)); return l.length == 1 ? l[0] : null; };
  const lanza = (c, s) => !c ? null : c.tipo ? { tipo: c.tipo, conj: c.conj, re: c.re, tr: c.tr || (() => 0), pre: c.pre, libro: c.libro } :
    (c.n == 'Guerrero' || c.n == 'Pícaro') && TERC.test(nr(s)) ? { tipo: 'third', conj: 'int', re: /\bmag[oa]\b|wizard/, tr: pasos(c.n == 'Guerrero' ? { 3: 2, 10: 3 } : { 3: 3, 10: 4 }), pre: pasos({ 3: 3, 4: 4, 7: 5, 8: 6, 10: 7, 11: 8, 13: 9, 14: 10, 16: 11, 19: 12, 20: 13 }) } : null;
  // espacios por nivel de conjuro: [nivel 1, nivel 2, …]; en brujo, solo el nivel de sus espacios de pacto
  function espacios(z, n) {
    if (!z || n < 1) return [];
    if (z.tipo == 'full') return FULL[n - 1];
    if (z.tipo == 'half') return FULL[Math.ceil(n / 2) - 1];
    if (z.tipo == 'third') return n < 3 ? [] : FULL[Math.ceil(n / 3) - 1];
    const a = Array(Math.min(5, Math.ceil(n / 2))).fill(0); a[a.length - 1] = pasos({ 1: 1, 2: 2, 11: 3, 17: 4 })(n); return a;
  }
  // ---- subclase escrita a mano → nombre de la lista ----
  const ALIAS = { 'Dominio de la Pestilencia': 'pestilen|peste|plague', 'Círculo del Titán': 'titan', 'Caballero del Infierno': 'caballero infernal|hell ?knight', 'Hechicería Demoníaca': 'demoni|demonic|abis', 'Juramento de Entrega': 'devocion|devotion', 'Juramento de los Antiguos': 'ancients', 'Juramento de Venganza': 'vengeance', 'Juramento de Gloria': 'glory', 'Abjurador': 'abjur', 'Adivino': 'adivin|divin', 'Evocador': 'evoca|evoker', 'Ilusionista': 'ilusion|illusion',
    'Conjurador': 'conjura', 'Encantador': 'encanta|enchant', 'Nigromante': 'nigroman|necroman', 'Transmutador': 'transmut', 'Cantor de la Hoja': 'cantor de (la )?hoja|cantahoja|bladesing', 'Campeón': 'champion', 'Maestro de Batalla': 'maestro de(l)? (batalla|combate)|battle ?master', 'Caballero Arcano': 'eldritch knight|caballero sobrenatural', 'Guerrero Psiónico': 'psi warrior|psionic',
    'Portaestandarte': 'banneret|caballero dragon purpura', 'Arquero Arcano': 'arcane archer', 'Senda del Fanático': 'fanatic|zelote|zealot', 'Senda del Corazón Salvaje': 'corazon salvaje|totem|wild heart', 'Senda del Árbol del Mundo': 'arbol|world tree', 'Senda del Guardián Espiritual': 'guardian (espiritual|ancestral)',
    'Colegio del Saber': 'conocimiento|lore', 'Colegio del Valor': 'valor', 'Colegio de las Espadas': 'espada|swords', 'Colegio de la Danza': 'danza|dance', 'Dominio de la Vida': 'vida|life', 'Dominio de la Luz': 'luz|light', 'Dominio del Engaño': 'engano|trickery', 'Dominio de la Guerra': 'guerra|war', 'Dominio de la Tumba': 'tumba|sepulcro|grave',
    'Círculo de la Luna': 'luna|moon', 'Círculo de la Tierra': 'tierra|land', 'Círculo del Mar': 'mar|sea', 'Círculo de las Estrellas': 'estrella|stars', 'Guerrero de la Mano Abierta': 'mano abierta|open hand', 'Guerrero de la Sombra': 'sombra|shadow', 'Guerrero de los Elementos': 'element', 'Guerrero de la Misericordia': 'misericordia|mercy',
    'Señor de las Bestias': 'bestia|beast', 'Acechador en la Penumbra': 'penumbra|gloom', 'Errante Feérico': 'feeric|fey', 'Cazador': 'cazador|hunter', 'Ladrón': 'ladron|thief', 'Asesino': 'asesin|assassin', 'Embaucador Arcano': 'embaucador|arcane trickster', 'Cuchilla del Alma': 'alma|soulknife|re[bv]ana ?almas', 'Fantasma': 'fantasma|phantom', 'Espadachín': 'espadachin|swashbuckler',
    'Hechicería Dracónica': 'dragon|draconi', 'Hechicería Aberrante': 'aberra', 'Hechicería Mecánica': 'mecanic|relojer|clockwork', 'Hechicería de Magia Salvaje': 'salvaje|wild', 'Patrón Archihada': 'archihada|archfey|feeric', 'Patrón Infernal': 'infernal|fiend|demonio|diablo', 'Patrón Gran Antiguo': 'antiguo|primigenio|old one', 'Patrón No Muerto': 'no muerto|undead', 'Armero': 'armorer', 'Artillero': 'artillerist', 'Alquimista': 'alchemist', 'Herrero de Batalla': 'herrero|battle ?smith', 'Cartógrafo': 'cartographer', 'Reanimador': 'reanimator' };
  const VACIAS = /^(de|del|la|las|el|los|en|senda|colegio|dominio|circulo|juramento|patron|hechiceria|guerrero|maestro|senor)$/;
  // la más precisa gana: "Cazador de Demonios" antes que "Cazador"
  const subDe = (c, t) => {
    if (!c) return ''; const s = nr(t); let m = '', p = 0;
    c.subs.forEach(([n]) => {
      const w = nr(n).split(' ').filter(x => !VACIAS.test(x)), a = ALIAS[n] && s.match(new RegExp('\\b(?:' + ALIAS[n] + ')'));
      const q = s.includes(nr(n)) ? 100 + n.length : w.length && w.every(x => new RegExp('\\b' + x).test(s)) ? w.join('').length : a ? 1 : 0;
      if (q > p) { p = q; m = n; }
    }); return m;
  };
  // ¿un rasgo del catálogo (tipo clase/subclase, cl = de quién es) le toca a un PJ con esa clase y subclase?
  const DUE = {}; L.forEach(c => { DUE[nr(c.n)] = [c, '']; c.subs.forEach(([n]) => DUE[nr(n)] = [c, n]); });
  // de qué manual es un rasgo del catálogo según su clase o subclase ('' = propio de la mesa)
  const manualDe = cl => { const d = DUE[nr(cl)]; return !d ? '' : d[1] ? d[0].subs.find(x => x[0] == d[1])[1] : d[0].m; };
  const toca = (cl, clase, sub) => {
    const x = nr(cl), c = de(clase), todo = nr((clase || '') + ' ' + (sub || '')); if (!x) return false;
    if (!c) return todo.includes(x);
    const d = DUE[x]; if (d) return d[0] === c && (!d[1] || d[1] === subDe(c, todo));
    const o = de(x); if (o) return o === c; const y = subDe(c, x); return y ? y === subDe(c, todo) : todo.includes(x);
  };
  // el mismo rasgo con otro nombre (otras traducciones): se comparan sin artículos y con esta lista
  const OTROS = { 'concentracion': 'concentracion monje', 'enfoque monje': 'concentracion monje', 'ki': 'concentracion monje', 'mano afliccion': 'mano dano', 'mano dolor': 'mano dano', 'mano curacion': 'mano sanacion', 'mano curativa': 'mano sanacion', 'implementos misericordia': 'instrumentos misericordia', 'toque medico': 'toque medico',
    'ataque extra': 'ataque adicional', 'recuperar aliento': 'segundo aliento', 'nuevas energias': 'segundo aliento', 'tomar aliento': 'segundo aliento', 'accion subita': 'oleada accion', 'impetu accion': 'oleada accion', 'ataque sneak': 'ataque furtivo', 'argot ladrones': 'jerga ladrones', 'maestria armas': 'maestria armas', 'dominio armas': 'maestria armas', 'expertise': 'pericia', 'experticia': 'pericia',
    'invocaciones sobrenaturales': 'invocaciones sobrenaturales', 'invocaciones misticas': 'invocaciones sobrenaturales', 'invocaciones arcanas': 'invocaciones sobrenaturales', 'bendicion senor oscuro': 'bendicion oscuro', 'bendicion ser oscuro': 'bendicion oscuro', 'lamentos ultratumba': 'lamentos tumba', 'florituras hoja': 'floritura hoja', 'floreo espada': 'floritura hoja', 'floreo hoja': 'floritura hoja', 'floritura espada': 'floritura hoja', 'aprendiz todo': 'aprendiz mucho', 'punteria certera': 'punteria firme', 'ademan cuchilla': 'floritura hoja', 'atleta sobresaliente': 'atleta extraordinario', 'desplazamiento tactico': 'cambio tactico', 'cuchillas psionicas': 'cuchillas psiquicas', 'forma estelar': 'forma estrellada', 'fuente inspiracion': 'fuente inspiracion' };
  // nombre sin lo que se le agrega a mano: "NIVEL 3: CRÍTICO MEJORADO.-", "Alerta (criminal)", "Druídico (lv1)"
  const limpio = t => String(t || '').replace(/\([^)]*\)/g, ' ').replace(/^\s*(?:nivel|nv|lv)\.?\s*\d+\s*[:.\-–—]*/i, '').replace(/^[\s:.\-–—]+|[\s:.\-–—!]+$/g, '') || String(t || '');
  const alt = t => { const s = nr(limpio(t)).split(' ').filter(w => !/^(de|del|la|las|el|los|al|con)$/.test(w)).join(' '); return OTROS[s] || s; };
  // de qué nivel de espacios es una fila de "Usos y espacios": MISMA regla que cjSlotNv de tablero.js (si se cambia una, cambiar la otra)
  function slotNv(nom) {
    let s = nr(nom).replace(/[^a-z0-9°º]+/g, ' ').trim(), n = null, m; if (!s) return null;
    const OR = ['primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'septimo', 'octavo', 'noveno'], ROM = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix'];
    const toma = (re, f) => { if (n == null && (m = s.match(re))) { const v = f(m); if (v >= 1 && v <= 9) { n = v; s = s.replace(m[0], ' '); } } };
    toma(/\b(?:nivel(?:es)?|nv|niv|lvl|lv|level|n)\s*([1-9])(?!\d)\s*(?:er|ero|do|ro|to|mo|vo|no|°|º)?(?![a-z0-9])/, x => +x[1]);
    toma(/(?:^|\s)([1-9])\s*(?:er|ero|do|ro|to|mo|vo|no|st|nd|rd|th|°|º)?\s*(?:nivel|nv|niv|lvl|level)\b/, x => +x[1]);
    toma(new RegExp('\\b(' + OR.join('|') + ')o?\\s+(?:nivel|level)\\b'), x => OR.indexOf(x[1]) + 1);
    toma(/\b(?:nivel|nv)\s+(viii|vii|iii|iv|vi|ix|ii|v|i)\b/, x => ROM.indexOf(x[1]) + 1);
    toma(/\b(?:espacios?|slots?|ranuras?|conjuros?|hechizos?)\b(?:\s+de)?(?:\s+(?:conjuros?|hechizos?))?\s+([1-9])(?!\d)\s*(?:er|ero|do|ro|to|mo|vo|no|°|º)?(?![a-z0-9])/, x => +x[1]);
    if (n == null) return null;
    const ok = /^(?:espacios?|slots?|spells?|ranuras?|conjuros?|hechizos?|magia|magicos?|pacto|lanzador|lanzamiento|de|del|la|el|los|para|por|mago|maga|brujo|bruja|clerigo|druida|bardo|hechicero|hechicera|paladin|explorador|artifice|nivel(?:es)?|usos?|descanso|corto|largo)$/;
    return s.split(/\s+/).filter(Boolean).every(w => ok.test(w)) ? n : null;
  }
  return { L, nr, de, lanza, espacios, slotNv, subDe, toca, alt, limpio, PJ: P, ENMANUAL, porManual, manualDe };
})();
