// ─────────────────────────────────────────────────────────────
// INTERFAZ: EL DADO QUE RUEDA
// Cuando el juego tira un d20 fuera o dentro del combate, aquí se
// enseña: el dado rueda un momento y se para en el número que ya
// sacó el juego. La animación es solo para la vista: el resultado
// lo decidió antes el azar con semilla (nunca cambia al mirarlo).
//
// Mientras rueda, el documento lleva la clase `rodando-<grupo>`
// (aventura, charla o combate). La hoja de estilos la usa para no
// destripar el resultado (el texto aparece cuando el dado se para).
// ─────────────────────────────────────────────────────────────

import { h } from './dom.js';

const SVG = 'http://www.w3.org/2000/svg';
const DURACION = 1100;
const vivos = new Map(); // clave → { el, rodando, intervalo }
const rodandoPorGrupo = new Map();

const s = (tag, attrs = {}, ...hijos) => {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  el.append(...hijos);
  return el;
};

const sinMovimiento = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Dibujo de un d20 (hexágono con sus caras) con un número en la cara central. */
function dibujoD20(valor) {
  const numero = s('text', { x: 50, y: 60, 'text-anchor': 'middle', class: 'dado20-numero' }, String(valor));
  const svg = s('svg', { viewBox: '0 0 100 100', class: 'dado20', 'aria-hidden': 'true' },
    s('polygon', { points: '50,3 91,26 91,74 50,97 9,74 9,26', class: 'dado20-cuerpo' }),
    s('polygon', { points: '50,3 91,26 50,24', class: 'dado20-cara clara' }),
    s('polygon', { points: '50,3 9,26 50,24', class: 'dado20-cara' }),
    s('polygon', { points: '9,26 50,24 20,70 9,74', class: 'dado20-cara oscura' }),
    s('polygon', { points: '91,26 50,24 80,70 91,74', class: 'dado20-cara' }),
    s('polygon', { points: '9,74 20,70 80,70 91,74 50,97', class: 'dado20-cara oscura' }),
    s('polygon', { points: '50,24 80,70 20,70', class: 'dado20-frente' }),
    s('polygon', { points: '50,3 91,26 91,74 50,97 9,74 9,26', class: 'dado20-borde' }),
    numero);
  return { svg, numero };
}

function marcarGrupo(grupo, delta) {
  const n = Math.max(0, (rodandoPorGrupo.get(grupo) ?? 0) + delta);
  rodandoPorGrupo.set(grupo, n);
  document.documentElement.classList.toggle(`rodando-${grupo}`, n > 0);
}

/** ¿Sigue rodando el dado con esta clave? */
export function estaRodando(clave) {
  return Boolean(vivos.get(clave)?.rodando);
}

/**
 * Un d20 que rueda hasta el valor `v`. Con la misma `clave` devuelve el
 * mismo elemento (así redibujar la pantalla no corta la animación).
 */
export function dadoRodante(v, { clave, animar = true, grupo = 'aventura', tam = 72, alParar = null, clase = '' } = {}) {
  const previo = clave ? vivos.get(clave) : null;
  if (previo) return previo.el;

  const { svg, numero } = dibujoD20(v);
  const el = h('button', {
    type: 'button', class: `dado-rodante ${clase}${v === 20 ? ' critico' : ''}${v === 1 ? ' pifia' : ''}`,
    style: `--tam:${tam}px`, title: 'Ver la tirada otra vez', 'aria-label': `Dado de 20 caras: sacaste ${v}`,
  }, svg);
  const vivo = { el, rodando: false, intervalo: null };
  if (clave) {
    vivos.set(clave, vivo);
    if (vivos.size > 40) vivos.delete(vivos.keys().next().value);
  }

  function rodar() {
    if (vivo.rodando) return;
    if (sinMovimiento()) { alParar?.(); return; }
    vivo.rodando = true;
    el.classList.add('rodando');
    marcarGrupo(grupo, 1);
    const inicio = performance.now();
    let siguiente = 0;
    const paso = () => {
      const t = (performance.now() - inicio) / DURACION;
      if (t >= 1) {
        numero.textContent = String(v);
        svg.style.transform = '';
        el.classList.remove('rodando');
        el.classList.add('parado');
        vivo.rodando = false;
        marcarGrupo(grupo, -1);
        alParar?.();
        return;
      }
      // Cada vez más lento, como un dado que se frena.
      if (performance.now() >= siguiente) {
        numero.textContent = String(1 + Math.floor(Math.random() * 20));
        const giro = (1 - t) * (Math.random() * 300 - 150);
        const salto = Math.sin(t * Math.PI * 3) * (1 - t) * -10;
        svg.style.transform = `translateY(${salto.toFixed(1)}px) rotate(${giro.toFixed(0)}deg) scale(${(1 + (1 - t) * 0.12).toFixed(3)})`;
        siguiente = performance.now() + 50 + t * t * 220;
      }
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  el.addEventListener('click', rodar);
  if (animar) rodar();
  return el;
}

/**
 * Tarjeta de una tirada de atributo: el dado y la cuenta
 * (`t` = { atributo, v, mod, total, cd, exito }).
 */
export function tarjetaTirada(t, { clave, animar = true, grupo = 'aventura', tam = 64, alParar = null } = {}) {
  const previo = clave ? vivos.get(`tarjeta:${clave}`) : null;
  if (previo) return previo.el;
  const signo = t.mod >= 0 ? '+' : '−';
  const veredicto = t.v === 20 ? '¡Crítico! Éxito' : t.v === 1 ? '¡Pifia! Fallo' : t.exito ? 'Éxito' : 'Fallo';
  const info = h('div', { class: 'tirada-info' },
    h('p', { class: 'tirada-titulo' }, `Tirada de ${t.atributo}`),
    h('p', { class: 'tirada-cuenta' }, h('b', {}, String(t.v)), ` ${signo} ${Math.abs(t.mod)} = `, h('b', {}, String(t.total)), h('span', { class: 'tirada-cd' }, ` · necesitas ${t.cd}`)),
    h('p', { class: `tirada-veredicto ${t.exito ? 'bien' : 'mal'}` }, veredicto));
  const tarjeta = h('div', { class: `tirada-viva ${t.exito ? 'exito' : 'fallo'}`, dataset: { tirada: clave ?? '' }, role: 'group', 'aria-label': `Tirada de ${t.atributo}: ${t.total} contra ${t.cd}, ${t.exito ? 'éxito' : 'fallo'}` });
  const parar = () => { tarjeta.classList.remove('esperando'); alParar?.(); };
  if (animar && !sinMovimiento()) tarjeta.classList.add('esperando');
  // Al volver a ver la tirada, la cuenta se esconde mientras rueda.
  const dado = dadoRodante(t.v, { animar, grupo, tam, alParar: parar });
  dado.addEventListener('click', () => { if (!sinMovimiento()) tarjeta.classList.add('esperando'); }, { capture: true });
  tarjeta.append(dado, info);
  if (clave) vivos.set(`tarjeta:${clave}`, { el: tarjeta, rodando: false });
  return tarjeta;
}
