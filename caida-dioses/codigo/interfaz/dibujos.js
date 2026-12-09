// ─────────────────────────────────────────────────────────────
// DIBUJOS (sin DOM)
// Avatares, iconos de objetos y logo como árboles de SVG:
//   ['etiqueta', { atributos }, ...hijos]
// Son funciones puras: se pueden probar en Node y convertir a SVG
// en el navegador (interfaz/graficos.js). Los colores salen de
// datos/graficos.json, así que se retocan sin tocar el código.
// ─────────────────────────────────────────────────────────────

const TINTA = '#1f140c';
const ORO = '#d6a640';
const METAL = '#c9ccd1';
const METAL_OSCURO = '#8a8f96';
const MADERA = '#8a5a2c';
const CUERO = '#6b4426';

const n = (v) => Math.round(v * 10) / 10;

/** Hijos de un nodo: quita los vacíos y aplana listas que no son nodos. */
export function hijosDe(lista) {
  const fuera = [];
  for (const x of lista) {
    if (x === null || x === undefined || x === false) continue;
    if (Array.isArray(x) && typeof x[0] !== 'string') fuera.push(...hijosDe(x));
    else fuera.push(x);
  }
  return fuera;
}

/** Convierte un árbol en texto SVG (para pruebas y vistas previas). */
export function aTexto(nodo) {
  if (typeof nodo === 'string') return nodo.replace(/[<&>]/g, (x) => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;' })[x]);
  const [tag, attrs = {}, ...hijos] = nodo;
  const a = Object.entries(attrs).filter(([, v]) => v !== null && v !== undefined && v !== false)
    .map(([k, v]) => ` ${k}="${String(v).replace(/"/g, '&quot;')}"`).join('');
  const dentro = hijosDe(hijos).map(aTexto).join('');
  return `<${tag}${a}${tag === 'svg' && !attrs.xmlns ? ' xmlns="http://www.w3.org/2000/svg"' : ''}>${dentro}</${tag}>`;
}

// ── AVATARES ─────────────────────────────────────────────────

/**
 * Retrato en medallón de un personaje (100 × 100).
 * `raza` y `clase` son las entradas de datos/graficos.json.
 */
export function dibujoAvatar(raza, clase, uid = 'a') {
  const R = raza;
  const K = clase;
  const cx = 50;
  const [rx, ry] = R.cabeza;
  const cy = 44;
  const capucha = K.tocado === 'capucha';
  const ojos = K.ojosBrillan ?? R.ojos;
  const recorte = `recorte-${uid}`;
  const luz = `luz-${uid}`;

  const capas = [];
  // Fondo y símbolo de la clase.
  capas.push(['circle', { cx: 50, cy: 50, r: 48, fill: K.fondo }]);
  capas.push(['circle', { cx: 50, cy: 50, r: 48, fill: `url(#${luz})` }]);
  capas.push(simboloFondo(K.simbolo, K));

  // Pelo de atrás (melena) si nada lo tapa.
  if (R.peinado === 'largo' && !capucha) {
    capas.push(['path', { d: `M${cx - rx - 3} ${cy - 4} Q${cx - rx - 6} ${cy + 22} ${cx - rx - 1} ${cy + 30} L${cx + rx + 1} ${cy + 30} Q${cx + rx + 6} ${cy + 22} ${cx + rx + 3} ${cy - 4} Z`, fill: R.pelo, stroke: TINTA, 'stroke-width': 1 }]);
  }
  // Capucha (parte de atrás).
  if (capucha) capas.push(['path', { d: capuchaContorno(cx, cy, rx, ry), fill: K.tela, stroke: TINTA, 'stroke-width': 1.2 }]);

  // Cuerpo.
  capas.push(['path', { d: 'M8 100 C10 80 27 70 50 70 C73 70 90 80 92 100 Z', fill: K.ropa, stroke: TINTA, 'stroke-width': 1.2 }]);
  capas.push(pecho(K));
  if (K.tocado === 'yelmo' || K.simbolo === 'halo') {
    for (const x of [24, 76]) capas.push(['ellipse', { cx: x, cy: 80, rx: 14, ry: 8, fill: METAL, stroke: TINTA, 'stroke-width': 1.2 }]);
  }
  // Cuello.
  capas.push(['rect', { x: cx - 6, y: cy + ry - 6, width: 12, height: 14, fill: R.sombra }]);

  // Orejas.
  if (!capucha) capas.push(orejas(R, cx, cy, rx));
  // Cabeza.
  capas.push(['ellipse', { cx, cy, rx, ry, fill: R.piel, stroke: TINTA, 'stroke-width': 1.2 }]);
  if (R.grietas) {
    capas.push(['path', { d: `M${cx - rx + 3} ${cy - 6} l4 3 l-1 4 M${cx + rx - 4} ${cy + 4} l-3 3 l2 4`, fill: 'none', stroke: '#ff8a3d', 'stroke-width': 1, 'stroke-linecap': 'round' }]);
  }
  if (R.mofletes) for (const d of [-1, 1]) capas.push(['circle', { cx: cx + d * (rx - 5), cy: cy + 7, r: 3, fill: '#e58a7a', opacity: 0.55 }]);

  // Cara.
  capas.push(cara(R, K, cx, cy, ojos));
  if (R.barba) capas.push(barba(R, cx, cy, rx, ry));
  if (K.embozo) {
    capas.push(['path', { d: `M${cx - rx + 0.5} ${cy + 4} Q${cx} ${cy + 1} ${cx + rx - 0.5} ${cy + 4} Q${cx + rx - 2} ${cy + ry + 2} ${cx} ${cy + ry + 4} Q${cx - rx + 2} ${cy + ry + 2} ${cx - rx + 0.5} ${cy + 4} Z`, fill: K.tela, stroke: TINTA, 'stroke-width': 1 }]);
  }

  // Pelo de delante.
  if (!capucha && K.tocado !== 'yelmo') capas.push(pelo(R, cx, cy, rx, ry));
  // Cuernos (encima del pelo, debajo del tocado).
  if (R.cuernos) {
    for (const d of [-1, 1]) {
      capas.push(['path', { d: `M${cx + d * (rx - 5)} ${cy - ry + 5} Q${cx + d * (rx + 4)} ${cy - ry - 6} ${cx + d * (rx + 7)} ${cy - ry - 2} Q${cx + d * (rx + 1)} ${cy - ry + 1} ${cx + d * (rx - 1)} ${cy - ry + 8} Z`, fill: '#3a302c', stroke: TINTA, 'stroke-width': 1 }]);
    }
  }
  capas.push(tocado(K, R, cx, cy, rx, ry));
  if (R.brillo) capas.push(['ellipse', { cx, cy: cy + 2, rx: rx + 7, ry: ry + 8, fill: 'none', stroke: '#bff3ff', 'stroke-width': 1.5, opacity: 0.45 }]);

  return ['svg', { viewBox: '0 0 100 100', class: 'avatar', role: 'img' },
    ['defs', {},
      ['clipPath', { id: recorte }, ['circle', { cx: 50, cy: 50, r: 47 }]],
      ['radialGradient', { id: luz, cx: '50%', cy: '30%', r: '70%' },
        ['stop', { offset: '0', 'stop-color': '#ffffff', 'stop-opacity': 0.22 }],
        ['stop', { offset: '1', 'stop-color': '#000000', 'stop-opacity': 0.25 }]]],
    ['g', { 'clip-path': `url(#${recorte})` }, ...capas],
    ['circle', { cx: 50, cy: 50, r: 47, fill: 'none', stroke: TINTA, 'stroke-width': 2.5 }],
    ['circle', { cx: 50, cy: 50, r: 48.5, fill: 'none', stroke: ORO, 'stroke-width': 2 }],
  ];
}

function capuchaContorno(cx, cy, rx, ry) {
  return `M${cx - rx - 8} ${cy + ry + 14} Q${cx - rx - 10} ${cy - ry + 2} ${cx} ${cy - ry - 9} Q${cx + rx + 10} ${cy - ry + 2} ${cx + rx + 8} ${cy + ry + 14} Z`;
}

function simboloFondo(tipo, K) {
  const tenue = { opacity: 0.5 };
  switch (tipo) {
    case 'espadas':
      return ['g', { ...tenue, transform: 'translate(0 14)' }, espadaFondo(-50), espadaFondo(50)];
    case 'dagas':
      return ['g', { opacity: 0.45 }, ['g', { transform: 'translate(-24 -6)' }, espadaFondo(-40, 0.55)], ['g', { transform: 'translate(24 -6)' }, espadaFondo(40, 0.55)]];
    case 'estrellas':
      return ['g', { fill: ORO }, ...[[18, 22, 3], [80, 18, 2.5], [86, 44, 2], [14, 50, 2], [70, 8, 1.6], [28, 10, 1.6]].map(([x, y, r]) => estrella(x, y, r))];
    case 'rayos':
      return ['g', { stroke: ORO, 'stroke-width': 2, opacity: 0.6, 'stroke-linecap': 'round' },
        ...Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return ['line', { x1: n(50 + Math.cos(a) * 28), y1: n(42 + Math.sin(a) * 28), x2: n(50 + Math.cos(a) * 40), y2: n(42 + Math.sin(a) * 40) }];
        })];
    case 'halo':
      return ['circle', { cx: 50, cy: 34, r: 24, fill: 'none', stroke: ORO, 'stroke-width': 2.5, opacity: 0.8 }];
    case 'arco':
      return ['g', { opacity: 0.75 },
        ['path', { d: 'M80 10 Q100 46 80 86', fill: 'none', stroke: MADERA, 'stroke-width': 3.5, 'stroke-linecap': 'round' }],
        ['line', { x1: 80, y1: 10, x2: 80, y2: 86, stroke: '#e6dcc4', 'stroke-width': 0.8 }],
        ...[16, 21, 26].map((x) => ['line', { x1: x, y1: 70, x2: x + 6, y2: 14, stroke: MADERA, 'stroke-width': 1.6 }]),
        ...[16, 21, 26].map((x) => ['path', { d: `M${x + 6} 14 l-2.5 3 l4 -0.5 Z`, fill: METAL }])];
    case 'laud':
      return ['g', { opacity: 0.8 },
        ['line', { x1: 68, y1: 78, x2: 92, y2: 30, stroke: MADERA, 'stroke-width': 4, 'stroke-linecap': 'round' }],
        ['ellipse', { cx: 66, cy: 84, rx: 12, ry: 15, transform: 'rotate(27 66 84)', fill: '#b07a3c', stroke: TINTA, 'stroke-width': 1 }],
        ['circle', { cx: 66, cy: 84, r: 3.5, fill: '#3a2414' }]];
    case 'llamas':
      return ['g', { fill: K.adorno, opacity: 0.55 },
        ...[[16, 92, 1], [84, 90, 1.2], [8, 70, 0.8], [92, 66, 0.9]].map(([x, y, e]) => ['path', { d: `M${x} ${y} q${-6 * e} ${-10 * e} ${0} ${-22 * e} q${2 * e} ${8 * e} ${6 * e} ${10 * e} q${2 * e} ${6 * e} ${-6 * e} ${12 * e} Z` }])];
    default:
      return null;
  }
}

function espadaFondo(grados, escala = 1) {
  return ['g', { transform: `rotate(${grados} 50 50) translate(50 50) scale(${escala}) translate(-50 -50)` },
    ['path', { d: 'M50 4 L54 10 L54 70 L46 70 L46 10 Z', fill: METAL, stroke: TINTA, 'stroke-width': 1 }],
    ['rect', { x: 38, y: 70, width: 24, height: 4, fill: ORO }],
    ['rect', { x: 47.5, y: 74, width: 5, height: 12, fill: CUERO }]];
}

function estrella(x, y, r) {
  return ['path', { d: `M${x} ${n(y - r * 2)} L${n(x + r * 0.5)} ${n(y - r * 0.5)} L${n(x + r * 2)} ${y} L${n(x + r * 0.5)} ${n(y + r * 0.5)} L${x} ${n(y + r * 2)} L${n(x - r * 0.5)} ${n(y + r * 0.5)} L${n(x - r * 2)} ${y} L${n(x - r * 0.5)} ${n(y - r * 0.5)} Z` }];
}

function pecho(K) {
  switch (K.pecho) {
    case 'malla':
      return ['g', { stroke: TINTA, 'stroke-width': 0.6, opacity: 0.45, fill: 'none' },
        ...[80, 86, 92, 98].map((y) => ['path', { d: `M18 ${y} Q50 ${y - 4} 82 ${y}` }])];
    case 'correa':
      return ['path', { d: 'M30 74 L70 100 L62 100 L26 78 Z', fill: K.adorno, stroke: TINTA, 'stroke-width': 0.8 }];
    case 'cuello':
      return ['path', { d: 'M38 71 L50 90 L62 71', fill: 'none', stroke: K.adorno, 'stroke-width': 2.5 }];
    case 'sol':
      return ['g', {}, ['circle', { cx: 50, cy: 87, r: 5, fill: K.adorno, stroke: TINTA, 'stroke-width': 0.8 }],
        ...Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return ['line', { x1: n(50 + Math.cos(a) * 6.5), y1: n(87 + Math.sin(a) * 6.5), x2: n(50 + Math.cos(a) * 9), y2: n(87 + Math.sin(a) * 9), stroke: K.adorno, 'stroke-width': 1.5 }];
        })];
    case 'cruz':
      return ['g', {}, ['path', { d: 'M38 72 L62 72 L60 100 L40 100 Z', fill: '#f1ead8', stroke: TINTA, 'stroke-width': 0.8 }],
        ['path', { d: 'M48 76 h4 v6 h6 v4 h-6 v12 h-4 v-12 h-6 v-4 h6 Z', fill: '#9e2a22' }]];
    case 'botones':
      return ['g', { fill: K.adorno }, ...[78, 85, 92].map((y) => ['circle', { cx: 50, cy: y, r: 1.6 }]),
        ['path', { d: 'M40 71 L50 76 L60 71', fill: 'none', stroke: '#f1ead8', 'stroke-width': 2.5 }]];
    case 'ojo':
      return ['g', {}, ['path', { d: 'M41 87 Q50 80 59 87 Q50 94 41 87 Z', fill: 'none', stroke: K.adorno, 'stroke-width': 1.5 }],
        ['circle', { cx: 50, cy: 87, r: 2, fill: K.adorno }]];
    default:
      return null;
  }
}

function orejas(R, cx, cy, rx) {
  if (R.orejas === 'puntiagudas') {
    return ['g', { fill: R.piel, stroke: TINTA, 'stroke-width': 1 },
      ['path', { d: `M${cx - rx + 1} ${cy - 1} L${cx - rx - 11} ${cy - 10} L${cx - rx + 1} ${cy + 7} Z` }],
      ['path', { d: `M${cx + rx - 1} ${cy - 1} L${cx + rx + 11} ${cy - 10} L${cx + rx - 1} ${cy + 7} Z` }]];
  }
  return ['g', { fill: R.piel, stroke: TINTA, 'stroke-width': 1 },
    ['ellipse', { cx: cx - rx, cy: cy + 2, rx: 3, ry: 4.5 }], ['ellipse', { cx: cx + rx, cy: cy + 2, rx: 3, ry: 4.5 }]];
}

function cara(R, K, cx, cy, ojos) {
  const brillan = R.brillo || K.ojosBrillan || R.ojos === '#ff8a3d';
  const g = ['g', {}];
  for (const d of [-1, 1]) {
    const x = cx + d * 5.8;
    if (brillan) {
      g.push(['ellipse', { cx: x, cy: cy + 1, rx: 2.4, ry: 1.6, fill: ojos }]);
      g.push(['ellipse', { cx: x, cy: cy + 1, rx: 3.6, ry: 2.6, fill: ojos, opacity: 0.3 }]);
    } else {
      g.push(['ellipse', { cx: x, cy: cy + 1, rx: 2.2, ry: 1.8, fill: '#fbf6ea' }]);
      g.push(['circle', { cx: x, cy: cy + 1.1, r: 1.3, fill: ojos }]);
    }
    g.push(['path', { d: `M${x - 3} ${cy - 3.5} Q${x} ${cy - 5} ${x + 3} ${cy - 3.2}`, fill: 'none', stroke: R.pelo === '#f3f7fb' ? '#a9c0ce' : R.pelo, 'stroke-width': 1.4, 'stroke-linecap': 'round' }]);
  }
  if (!K.embozo) {
    g.push(['path', { d: `M${cx} ${cy + 2} L${cx - 1.6} ${cy + 7} L${cx + 0.8} ${cy + 7.4}`, fill: 'none', stroke: R.sombra, 'stroke-width': 1.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }]);
    if (!R.barba) g.push(['path', { d: `M${cx - 3.5} ${cy + 11} Q${cx} ${cy + 12.8} ${cx + 3.5} ${cy + 11}`, fill: 'none', stroke: '#7a3a2c', 'stroke-width': 1.2, 'stroke-linecap': 'round' }]);
  }
  return g;
}

function barba(R, cx, cy, rx, ry) {
  return ['g', { fill: R.pelo, stroke: TINTA, 'stroke-width': 1 },
    ['path', { d: `M${cx - rx + 0.5} ${cy + 2} Q${cx - rx - 1} ${cy + ry + 14} ${cx} ${cy + ry + 20} Q${cx + rx + 1} ${cy + ry + 14} ${cx + rx - 0.5} ${cy + 2} Q${cx + rx - 4} ${cy + 12} ${cx} ${cy + 10} Q${cx - rx + 4} ${cy + 12} ${cx - rx + 0.5} ${cy + 2} Z` }],
    ['path', { d: `M${cx - 8} ${cy + 10} Q${cx} ${cy + 5} ${cx + 8} ${cy + 10} Q${cx} ${cy + 8.5} ${cx - 8} ${cy + 10} Z` }],
    ['path', { d: `M${cx - 4} ${cy + 20} l2 6 M${cx + 3} ${cy + 21} l-1.5 6`, stroke: TINTA, 'stroke-width': 0.6, opacity: 0.5 }]];
}

function pelo(R, cx, cy, rx, ry) {
  const top = cy - ry;
  if (R.peinado === 'rizado') {
    return ['g', { fill: R.pelo, stroke: TINTA, 'stroke-width': 0.9 },
      ...[[-rx + 1, 4], [-rx + 6, -1], [-3, -3], [4, -3], [rx - 6, -1], [rx - 1, 4]].map(([dx, dy]) => ['circle', { cx: cx + dx, cy: top + 4 + dy, r: 5 }])];
  }
  // Corto o largo: casquete con flequillo.
  return ['path', { d: `M${cx - rx - 1} ${cy - 1} Q${cx - rx - 2} ${top - 4} ${cx} ${top - 3} Q${cx + rx + 2} ${top - 4} ${cx + rx + 1} ${cy - 1} Q${cx + rx - 1} ${top + 6} ${cx + 3} ${top + 6} Q${cx - 2} ${top + 9} ${cx - rx + 2} ${top + 8} Q${cx - rx} ${cy - 6} ${cx - rx - 1} ${cy - 1} Z`, fill: R.pelo, stroke: TINTA, 'stroke-width': 1 }];
}

function tocado(K, R, cx, cy, rx, ry) {
  const top = cy - ry;
  switch (K.tocado) {
    case 'yelmo':
      return ['g', { stroke: TINTA, 'stroke-width': 1.2 },
        ['path', { d: `M${cx - rx - 2} ${cy + 2} Q${cx - rx - 3} ${top - 6} ${cx} ${top - 7} Q${cx + rx + 3} ${top - 6} ${cx + rx + 2} ${cy + 2} L${cx + rx - 2} ${cy + 3} L${cx + rx - 2} ${cy - 3} L${cx - rx + 2} ${cy - 3} L${cx - rx + 2} ${cy + 3} Z`, fill: METAL }],
        ['rect', { x: cx - rx - 2, y: cy - 6, width: 2 * rx + 4, height: 4, fill: METAL_OSCURO }],
        ['rect', { x: cx - 1.5, y: cy - 4, width: 3, height: 11, fill: METAL_OSCURO }],
        ['path', { d: `M${cx - 4} ${top - 5} Q${cx - 6} ${top + 2} ${cx - rx + 2} ${cy - 7}`, fill: 'none', stroke: '#eef0f2', 'stroke-width': 1.5, opacity: 0.8 }]];
    case 'capucha': {
      // Borde delantero de la capucha: enmarca la cara.
      const borde = `${capuchaContorno(cx, cy, rx, ry)} M${cx - rx + 1} ${cy + 4} Q${cx - rx} ${top + 1} ${cx} ${top + 1} Q${cx + rx} ${top + 1} ${cx + rx - 1} ${cy + 4} Q${cx + rx - 1} ${cy + ry} ${cx} ${cy + ry + 2} Q${cx - rx + 1} ${cy + ry} ${cx - rx + 1} ${cy + 4} Z`;
      return ['g', {},
        ['path', { d: borde, fill: K.tela, 'fill-rule': 'evenodd', stroke: TINTA, 'stroke-width': 1.2 }],
        ['path', { d: `M${cx - rx + 1} ${cy + 4} Q${cx - rx} ${top + 1} ${cx} ${top + 1} Q${cx + rx} ${top + 1} ${cx + rx - 1} ${cy + 4}`, fill: 'none', stroke: K.adorno, 'stroke-width': 1.4 }]];
    }
    case 'sombrero':
      return ['g', { stroke: TINTA, 'stroke-width': 1.2 },
        ['path', { d: `M${cx - 12} ${top + 2} Q${cx - 2} ${top - 18} ${cx + 10} ${top - 30} Q${cx + 9} ${top - 18} ${cx + 13} ${top + 2} Z`, fill: K.tela }],
        ['ellipse', { cx, cy: top + 3, rx: rx + 12, ry: 5, fill: K.tela }],
        ['path', { d: `M${cx - 11} ${top - 1} Q${cx} ${top - 4} ${cx + 12} ${top - 1}`, fill: 'none', stroke: K.adorno, 'stroke-width': 2 }],
        ['g', { fill: K.adorno, stroke: 'none' }, estrella(cx + 2, top - 12, 1.4), estrella(cx + 7, top - 21, 1)]];
    case 'diadema':
      return ['g', { stroke: TINTA, 'stroke-width': 0.8 },
        ['path', { d: `M${cx - rx + 1} ${top + 8} Q${cx} ${top + 4} ${cx + rx - 1} ${top + 8} L${cx + rx - 1} ${top + 11} Q${cx} ${top + 7} ${cx - rx + 1} ${top + 11} Z`, fill: K.adorno }],
        ['path', { d: `M${cx} ${top + 1} L${cx + 3} ${top + 6} L${cx} ${top + 9} L${cx - 3} ${top + 6} Z`, fill: '#5fa8f0' }]];
    case 'gorro':
      return ['g', { stroke: TINTA, 'stroke-width': 1.1 },
        ['path', { d: `M${cx + 4} ${top - 2} Q${cx + 24} ${top - 22} ${cx + 30} ${top - 12} Q${cx + 20} ${top - 12} ${cx + 8} ${top + 1} Z`, fill: '#f1ead8' }],
        ['ellipse', { cx: cx - 2, cy: top + 1, rx: rx + 6, ry: 7, transform: `rotate(-10 ${cx - 2} ${top + 1})`, fill: K.tela }],
        ['path', { d: `M${cx - rx - 3} ${top + 6} Q${cx} ${top + 1} ${cx + rx + 3} ${top + 2}`, fill: 'none', stroke: K.adorno, 'stroke-width': 1.6 }]];
    default:
      return null;
  }
}

// ── ICONOS DE OBJETOS (32 × 32) ──────────────────────────────

const T = { stroke: TINTA, 'stroke-width': 1.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };

function espadaVertical({ desde = 3, hasta = 20, ancho = 5, guarda = 14 } = {}) {
  const a = ancho / 2;
  return [
    ['path', { d: `M16 ${desde} L${16 + a} ${desde + 4} L${16 + a} ${hasta} L${16 - a} ${hasta} L${16 - a} ${desde + 4} Z`, fill: METAL, ...T }],
    ['line', { x1: 16, y1: desde + 4, x2: 16, y2: hasta - 1, stroke: '#eef0f2', 'stroke-width': 0.9 }],
    ['rect', { x: 16 - guarda / 2, y: hasta, width: guarda, height: 2.6, rx: 1, fill: ORO, ...T }],
    ['rect', { x: 14.6, y: hasta + 2.6, width: 2.8, height: 5, fill: CUERO, ...T }],
    ['circle', { cx: 16, cy: hasta + 9, r: 1.8, fill: ORO, ...T }],
  ];
}
const girar = (grados, ...hijos) => ['g', { transform: `rotate(${grados} 16 16)` }, ...hijos];
const mango = (y1 = 6, y2 = 30) => ['rect', { x: 14.8, y: y1, width: 2.6, height: y2 - y1, rx: 1, fill: MADERA, ...T }];

export const ICONOS = {
  espada: () => girar(45, ...espadaVertical()),
  daga: () => girar(45, ...espadaVertical({ desde: 9, hasta: 20, ancho: 4.4, guarda: 10 })),
  mandoble: () => girar(45, ...espadaVertical({ desde: 1, hasta: 21, ancho: 6.4, guarda: 17 })),
  hacha: () => girar(35, mango(4, 30), ['path', { d: 'M17 5 Q27 3 27.5 12 Q27 20 17 17 Z', fill: METAL, ...T }]),
  gran_hacha: () => girar(35, mango(2, 30), ['path', { d: 'M17 4 Q28 2 28.5 11 Q28 19 17 16 Z M15 4 Q4 2 3.5 11 Q4 19 15 16 Z', fill: METAL, ...T }]),
  martillo: () => girar(35, mango(8, 30), ['rect', { x: 8, y: 3, width: 16, height: 8, rx: 1.5, fill: METAL_OSCURO, ...T }]),
  maza: () => girar(35, mango(10, 30), ['path', { d: 'M16 1 L18 5 L22 4 L21 8 L24 10 L21 12 L22 16 L18 15 L16 18 L14 15 L10 16 L11 12 L8 10 L11 8 L10 4 L14 5 Z', fill: METAL_OSCURO, ...T }], ['circle', { cx: 16, cy: 10, r: 3.6, fill: METAL, ...T }]),
  garrote: () => girar(35, ['path', { d: 'M14.5 30 L13 12 Q12 3 16 3 Q21 3 20 12 L17.5 30 Z', fill: MADERA, ...T }], ['circle', { cx: 15, cy: 9, r: 0.9, fill: TINTA }], ['circle', { cx: 18, cy: 13, r: 0.9, fill: TINTA }]),
  hoz: () => girar(20, mango(14, 31), ['path', { d: 'M16 15 Q4 13 7 3 Q9 10 17 11 Z', fill: METAL, ...T }]),
  lanza: () => girar(45, mango(9, 31), ['path', { d: 'M16 1 Q19.5 6 17.4 10 L14.6 10 Q12.5 6 16 1 Z', fill: METAL, ...T }]),
  tridente: () => girar(45, mango(11, 31), ['path', { d: 'M9 3 L9 10 Q9 12 16 12 Q23 12 23 10 L23 3 M16 1 L16 12', fill: 'none', ...T, stroke: METAL, 'stroke-width': 2.4 }], ['path', { d: 'M9 3 L9 10 Q9 12 16 12 Q23 12 23 10 L23 3 M16 1 L16 12', fill: 'none', stroke: TINTA, 'stroke-width': 0.6 }]),
  alabarda: () => girar(40, mango(5, 31), ['path', { d: 'M16 1 L17.5 6 L14.5 6 Z', fill: METAL, ...T }], ['path', { d: 'M17 7 Q26 6 26 13 Q24 18 17 16 Z', fill: METAL, ...T }], ['path', { d: 'M15 10 L9 12 L15 13 Z', fill: METAL, ...T }]),
  baston: () => girar(30, mango(7, 31), ['circle', { cx: 16, cy: 6, r: 4, fill: '#7a5230', ...T }], ['circle', { cx: 16, cy: 5.5, r: 2, fill: '#5fa8f0', stroke: 'none' }]),
  arco: () => ['g', {},
    ['path', { d: 'M9 3 Q27 16 9 29', fill: 'none', stroke: TINTA, 'stroke-width': 4.2, 'stroke-linecap': 'round' }],
    ['path', { d: 'M9 3 Q27 16 9 29', fill: 'none', stroke: MADERA, 'stroke-width': 2.4, 'stroke-linecap': 'round' }],
    ['line', { x1: 9, y1: 3, x2: 9, y2: 29, stroke: '#efe3c6', 'stroke-width': 0.9 }],
    ['line', { x1: 6, y1: 16, x2: 27, y2: 16, stroke: CUERO, 'stroke-width': 1.4 }],
    ['path', { d: 'M28.5 16 L25 13.8 L25 18.2 Z', fill: METAL, ...T, 'stroke-width': 0.8 }]],
  ballesta: () => ['g', {},
    ['path', { d: 'M4 13 Q16 5 28 13', fill: 'none', stroke: TINTA, 'stroke-width': 3.6, 'stroke-linecap': 'round' }],
    ['path', { d: 'M4 13 Q16 5 28 13', fill: 'none', stroke: METAL_OSCURO, 'stroke-width': 2 }],
    ['line', { x1: 4, y1: 13, x2: 28, y2: 13, stroke: '#efe3c6', 'stroke-width': 0.8 }],
    ['rect', { x: 14.3, y: 7, width: 3.4, height: 23, rx: 1, fill: MADERA, ...T }]],
  honda: () => ['g', {},
    ['path', { d: 'M5 4 Q10 18 14 22 M27 4 Q22 18 18 22', fill: 'none', stroke: CUERO, 'stroke-width': 1.6 }],
    ['ellipse', { cx: 16, cy: 23, rx: 6, ry: 3.5, fill: CUERO, ...T }],
    ['circle', { cx: 16, cy: 20.5, r: 3, fill: '#9a948c', ...T }]],
  latigo: () => ['g', {},
    ['path', { d: 'M8 28 Q4 16 14 12 Q26 8 24 18 Q22 25 15 22 Q10 19 16 16', fill: 'none', stroke: TINTA, 'stroke-width': 3.4, 'stroke-linecap': 'round' }],
    ['path', { d: 'M8 28 Q4 16 14 12 Q26 8 24 18 Q22 25 15 22 Q10 19 16 16', fill: 'none', stroke: CUERO, 'stroke-width': 1.8, 'stroke-linecap': 'round' }],
    ['rect', { x: 5.5, y: 25, width: 4, height: 6, rx: 1, fill: '#3a2414', ...T }]],
  ropa_ligera: () => ['path', { d: 'M11 4 L16 7 L21 4 L28 8 L25 14 L23 13 L23 28 L9 28 L9 13 L7 14 L4 8 Z', fill: CUERO, ...T }],
  malla: () => ['g', {}, ['path', { d: 'M11 4 L16 7 L21 4 L28 8 L25 14 L23 13 L23 28 L9 28 L9 13 L7 14 L4 8 Z', fill: METAL_OSCURO, ...T }],
    ['path', { d: 'M10 14 H22 M10 18 H22 M10 22 H22', stroke: TINTA, 'stroke-width': 0.6, 'stroke-dasharray': '1 1.4' }]],
  coraza: () => ['g', {}, ['path', { d: 'M8 5 Q16 9 24 5 L27 11 L24 14 Q25 22 21 28 L11 28 Q7 22 8 14 L5 11 Z', fill: METAL, ...T }],
    ['path', { d: 'M16 9 L16 27', stroke: METAL_OSCURO, 'stroke-width': 1.2 }],
    ['path', { d: 'M12 12 Q12 20 14 25', fill: 'none', stroke: '#f4f5f7', 'stroke-width': 1 }]],
  escudo: () => ['g', {}, ['path', { d: 'M5 4 H27 V14 Q27 25 16 30 Q5 25 5 14 Z', fill: '#9e2a22', ...T }],
    ['path', { d: 'M16 4 V29 M5 12 H27', stroke: ORO, 'stroke-width': 2.2 }],
    ['path', { d: 'M5 4 H27 V14 Q27 25 16 30 Q5 25 5 14 Z', fill: 'none', ...T }]],
  escudo_torre: () => ['g', {}, ['rect', { x: 7, y: 2, width: 18, height: 28, rx: 3, fill: '#2c4f8c', ...T }],
    ['rect', { x: 10, y: 5, width: 12, height: 22, rx: 2, fill: 'none', stroke: ORO, 'stroke-width': 1.4 }],
    ['circle', { cx: 16, cy: 16, r: 2.4, fill: ORO, ...T }]],
  amuleto: () => ['g', {}, ['path', { d: 'M7 3 Q16 18 25 3', fill: 'none', stroke: ORO, 'stroke-width': 1.4, 'stroke-dasharray': '1.6 1' }],
    ['path', { d: 'M16 14 L22 21 L16 30 L10 21 Z', fill: ORO, ...T }], ['path', { d: 'M16 18 L19 21.5 L16 26 L13 21.5 Z', fill: '#c8323a' }]],
  anillo: () => ['g', {}, ['circle', { cx: 16, cy: 19, r: 8.5, fill: 'none', stroke: TINTA, 'stroke-width': 4.6 }],
    ['circle', { cx: 16, cy: 19, r: 8.5, fill: 'none', stroke: ORO, 'stroke-width': 2.8 }],
    ['path', { d: 'M16 4 L20.5 9 L16 13 L11.5 9 Z', fill: '#5fa8f0', ...T }]],
  pocion: (liquido = '#c8323a') => ['g', {},
    ['rect', { x: 13, y: 2.5, width: 6, height: 4, rx: 1, fill: '#9a6a3a', ...T }],
    ['path', { d: 'M13.5 6 H18.5 V11 Q26 14 26 21 Q26 29.5 16 29.5 Q6 29.5 6 21 Q6 14 13.5 11 Z', fill: '#e8eef0', ...T }],
    ['path', { d: 'M7.2 19 Q16 16.5 24.8 19 Q25.6 28 16 28 Q6.4 28 7.2 19 Z', fill: liquido }],
    ['path', { d: 'M10 15.5 Q9 19 10 22', fill: 'none', stroke: '#ffffff', 'stroke-width': 1.4, opacity: 0.8 }],
    ['path', { d: 'M13.5 6 H18.5 V11 Q26 14 26 21 Q26 29.5 16 29.5 Q6 29.5 6 21 Q6 14 13.5 11 Z', fill: 'none', ...T }]],
  antidoto: () => ICONOS.pocion('#5fbf5a'),
  raciones: () => ['g', {}, ['path', { d: 'M4 20 Q4 10 16 10 Q28 10 28 20 Q28 25 16 25 Q4 25 4 20 Z', fill: '#c8873e', ...T }],
    ['path', { d: 'M10 13 l2 4 M16 12 l2 4 M22 13 l2 4', stroke: '#7a4a1c', 'stroke-width': 1.4 }]],
  antorcha: () => girar(20, ['rect', { x: 14.5, y: 13, width: 3, height: 17, rx: 1, fill: MADERA, ...T }], ['rect', { x: 13.5, y: 12, width: 5, height: 3, fill: CUERO, ...T }],
    ['path', { d: 'M16 1 Q22 6 20 10 Q19 13 16 13 Q12 13 12 9.5 Q12 6 16 1 Z', fill: '#f09a2c', ...T }], ['path', { d: 'M16 6 Q18.5 9 16.5 11.5 Q14 11 16 6 Z', fill: '#ffe08a' }]),
  cuerda: () => ['g', { fill: 'none', stroke: '#b08a52', 'stroke-width': 2.6 },
    ['circle', { cx: 16, cy: 16, r: 11 }], ['circle', { cx: 16, cy: 16, r: 7 }], ['circle', { cx: 16, cy: 16, r: 3 }],
    ['path', { d: 'M27 16 Q30 24 25 29', 'stroke-linecap': 'round' }]],
  ganzuas: () => ['g', {}, ['circle', { cx: 9, cy: 23, r: 5, fill: 'none', stroke: METAL_OSCURO, 'stroke-width': 2 }],
    ['path', { d: 'M12 20 L26 6 L27 8 M13 22 L27 12 L27 15', fill: 'none', stroke: METAL, 'stroke-width': 1.8, 'stroke-linecap': 'round' }]],
  simbolo: () => ['g', {}, ...Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return ['line', { x1: n(16 + Math.cos(a) * 8), y1: n(16 + Math.sin(a) * 8), x2: n(16 + Math.cos(a) * 13), y2: n(16 + Math.sin(a) * 13), stroke: ORO, 'stroke-width': 2, 'stroke-linecap': 'round' }];
  }), ['circle', { cx: 16, cy: 16, r: 7, fill: ORO, ...T }], ['circle', { cx: 16, cy: 16, r: 3, fill: '#f3dca0' }]],
  saco: () => ['g', {}, ['path', { d: 'M11 9 Q6 14 6 21 Q6 29 16 29 Q26 29 26 21 Q26 14 21 9 Z', fill: CUERO, ...T }],
    ['path', { d: 'M11 9 L13 4 L19 4 L21 9', fill: CUERO, ...T }], ['line', { x1: 10, y1: 9, x2: 22, y2: 9, stroke: ORO, 'stroke-width': 1.6 }]],
};
// `estrella` dentro de los iconos lleva relleno de oro.
const estrellaOro = (x, y, r) => ['g', { fill: ORO }, estrella(x, y, r)];
ICONOS.lagrima = () => ['g', {}, ['path', { d: 'M16 2 Q26 16 25 21 Q24 29.5 16 29.5 Q8 29.5 7 21 Q6 16 16 2 Z', fill: '#9fe3ff', ...T }],
  ['path', { d: 'M12 18 Q11 22 13 25', fill: 'none', stroke: '#ffffff', 'stroke-width': 1.6 }], estrellaOro(20, 22, 1.2)];
ICONOS.libro = () => ['g', {}, ['rect', { x: 6, y: 4, width: 20, height: 25, rx: 1.5, fill: '#5a2a6e', ...T }],
  ['rect', { x: 6, y: 25, width: 20, height: 4, fill: '#efe3c6', ...T }],
  ['rect', { x: 9, y: 4, width: 2, height: 21, fill: ORO }], estrellaOro(18, 14, 2.2)];

/** Clave de icono para un objeto base (por id; si no, por tipo). */
export function claveIcono(baseId, base, g) {
  if (g.iconos[baseId]) return g.iconos[baseId];
  return { arma: 'espada', armadura: 'ropa_ligera', escudo: 'escudo', accesorio: 'amuleto', consumible: 'pocion' }[base?.tipo] ?? 'saco';
}

/** Árbol SVG de un icono (32 × 32). */
export function dibujoIcono(clave, { liquido = null } = {}) {
  const f = ICONOS[clave] ?? ICONOS.saco;
  return ['svg', { viewBox: '0 0 32 32', class: 'icono', 'aria-hidden': 'true' }, clave === 'pocion' ? f(liquido ?? undefined) : f()];
}

// ── LOGO ─────────────────────────────────────────────────────

/** El sello del juego: una corona divina partida en dos y una espada que la atraviesa. */
export function dibujoLogo(uid = 'logo') {
  const halo = `halo-${uid}`;
  const coronaMitad = (lado) => {
    // Media corona con el borde roto en zigzag por donde pasa la espada.
    const izq = lado < 0;
    const m = (x) => (izq ? x : 120 - x);
    const contorno = [[28, 78], [28, 48], [36, 58], [44, 40], [51, 56], [55, 50], [57, 57], [54, 63], [57, 70], [55, 78]];
    const d = `M${contorno.map(([x, y]) => `${m(x)} ${y}`).join(' L')} Z`;
    const banda = `M${m(28)} 69 L${m(56.5)} 69 L${m(55)} 78 L${m(28)} 78 Z`;
    return ['g', { class: izq ? 'logo-mitad-izq' : 'logo-mitad-der', transform: izq ? 'rotate(-10 40 70) translate(-4 2)' : 'rotate(12 80 70) translate(4 6)' },
      ['path', { d, fill: ORO, stroke: TINTA, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }],
      ['path', { d: banda, fill: '#b8862c', stroke: TINTA, 'stroke-width': 1.2 }],
      ['circle', { cx: m(28), cy: 47, r: 2.6, fill: '#f3dca0', stroke: TINTA, 'stroke-width': 1 }],
      ['circle', { cx: m(44), cy: 39, r: 2.8, fill: '#f3dca0', stroke: TINTA, 'stroke-width': 1 }],
      ['circle', { cx: m(41), cy: 73.5, r: 2.6, fill: izq ? '#c8323a' : '#5fa8f0', stroke: TINTA, 'stroke-width': 1 }]];
  };
  return ['svg', { viewBox: '0 0 120 120', class: 'logo', role: 'img', 'aria-label': 'Sello de La caída de los dioses' },
    ['defs', {},
      ['radialGradient', { id: halo, cx: '50%', cy: '45%', r: '55%' },
        ['stop', { offset: '0', 'stop-color': '#f3dca0', 'stop-opacity': 0.55 }],
        ['stop', { offset: '1', 'stop-color': '#f3dca0', 'stop-opacity': 0 }]]],
    ['circle', { cx: 60, cy: 60, r: 57, fill: '#3e100c', stroke: ORO, 'stroke-width': 3 }],
    ['circle', { cx: 60, cy: 60, r: 50, fill: '#5e1712', stroke: ORO, 'stroke-width': 1, 'stroke-dasharray': '2 3' }],
    ['circle', { cx: 60, cy: 56, r: 40, fill: `url(#${halo})` }],
    // Estrellas que caen.
    ['g', { fill: '#f3dca0', class: 'logo-estrellas' }, estrella(30, 28, 1.5), estrella(92, 30, 1.2), estrella(86, 92, 1), estrella(24, 88, 1.1)],
    ['g', { stroke: '#f3dca0', 'stroke-width': 1, opacity: 0.6, 'stroke-linecap': 'round' },
      ['line', { x1: 30, y1: 28, x2: 24, y2: 18 }], ['line', { x1: 92, y1: 30, x2: 97, y2: 21 }]],
    // Espada que atraviesa la corona, punta abajo.
    ['g', { class: 'logo-espada' },
      ['path', { d: 'M56 26 L64 26 L64 92 L60 104 L56 92 Z', fill: METAL, stroke: TINTA, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }],
      ['line', { x1: 60, y1: 28, x2: 60, y2: 98, stroke: '#f4f5f7', 'stroke-width': 1.2 }],
      ['path', { d: 'M42 22 Q60 27 78 22 L78 27 Q60 32 42 27 Z', fill: ORO, stroke: TINTA, 'stroke-width': 1.4 }],
      ['rect', { x: 57, y: 9, width: 6, height: 14, rx: 1.5, fill: CUERO, stroke: TINTA, 'stroke-width': 1.4 }],
      ['circle', { cx: 60, cy: 8, r: 4, fill: ORO, stroke: TINTA, 'stroke-width': 1.4 }]],
    coronaMitad(-1), coronaMitad(1),
    // Esquirlas de oro.
    ['g', { fill: ORO, stroke: TINTA, 'stroke-width': 0.8, class: 'logo-esquirlas' },
      ['path', { d: 'M53 84 l3 2 l-2 3 Z' }], ['path', { d: 'M66 88 l3 -1 l0 4 Z' }], ['path', { d: 'M58 96 l2 2 l-3 1 Z' }]],
  ];
}

/** El sello como <symbol id="sello"> para index.html (lo usa la cabecera con <use>). */
export function selloParaHtml() {
  const [, attrs, ...hijos] = dibujoLogo('sello');
  const dentro = hijosDe(hijos).map(aTexto).join('');
  return `<svg class="sprite" width="0" height="0" aria-hidden="true" focusable="false"><symbol id="sello" viewBox="${attrs.viewBox}">${dentro}</symbol></svg>`;
}
