// Router por hash. Rutas: #/titulo, #/mapa?modo=, #/mision/<id>?fase=&s=, #/diario, #/nivel/<id>, #/ejercicio/<b>, #/simulacro, #/resultados, #/ajustes
import { cargarTextos } from './content.js';
import { cargar } from './state.js';
import { h, enfocarTitulo, parsearHash } from './screens/comun.js';

export { parsearHash };

// Hasta que existan las pantallas de laboratorio, reto y corrección, esas fases de #/mision/<id> usan el host v1 (level-host).
const esBriefing = (q) => (q.get('fase') || 'briefing') === 'briefing';
const RUTAS = {
  titulo: { mod: './screens/titulo.js', neg: true },
  mapa: { mod: './screens/mapa.js' },
  diario: { mod: './screens/diario.js' },
  mision: { mod: (q) => (esBriefing(q) ? './screens/briefing.js' : './level-host.js'), neg: esBriefing },
  menu: { redir: '#/mapa' },
  progreso: { redir: '#/diario' },
  resultados: { mod: './screens/resultados.js', neg: true },
  ajustes: { mod: './screens/ajustes.js' },
  nivel: { mod: './level-host.js', pendiente: true },
  ejercicio: { mod: './exam-view.js', pendiente: true },
  simulacro: { mod: './screens/simulacro.js', pendiente: true },
};

const raiz = document.getElementById('app');
let textos = null;
let actual = null;   // { destruir }
let pase = 0;        // descarta renders obsoletos si se navega rápido

export function ir(destino, { replace = false } = {}) {
  const url = destino.startsWith('#') ? destino : '#' + destino;
  if (replace) location.replace(url); else location.hash = url;
}

function enConstruccion(ui, pendiente) {
  const t = ui.errores;
  return h('section', { class: 'pantalla pantalla--clara' }, h('div', { class: 'pantalla__in pantalla__in--estrecha' },
    h('p', { class: 'etq' }, 'GEEE PEC2'),
    h('h1', { class: 'titular titular--claro' }, pendiente ? t.enConstruccion : t.rutaDesconocida),
    pendiente ? h('p', { class: 'resumen' }, t.enConstruccionTexto) : null,
    h('div', { class: 'acciones' }, h('a', { class: 'btn', href: '#/mapa' }, t.volver))));
}

async function pintar() {
  const mio = ++pase;
  const { nombre, arg, query } = parsearHash(location.hash);
  const def = RUTAS[nombre];
  if (def?.redir) { ir(def.redir, { replace: true }); return; }
  if (actual) { try { actual.destruir?.(); } catch { /* ignorar */ } actual = null; }
  raiz.replaceChildren();
  raiz.classList.toggle('app--neg', typeof def?.neg === 'function' ? def.neg(query) : !!def?.neg);
  if (!textos) textos = await cargarTextos();
  if (mio !== pase) return;

  const ctx = { ui: textos.ui, narrativa: textos.narrativa, niveles: textos.niveles, estado: cargar, ir, query, arg, nombre, id: arg, textos };
  if (!def) { raiz.append(enConstruccion(textos.ui, false)); return; }
  try {
    const ruta = typeof def.mod === 'function' ? def.mod(query) : def.mod;
    const mod = await import(ruta);
    if (mio !== pase) return;
    const montar = mod.montar || mod.default?.montar;
    if (typeof montar !== 'function') throw new Error('sin montar()');
    actual = montar(raiz, ctx) || null;
    if (actual?.then) actual = await actual;
    if (mio !== pase) { actual?.destruir?.(); actual = null; return; }
  } catch (err) {
    if (mio !== pase) return;
    console.warn(`[geee-pec2] no se pudo abrir ${nombre}:`, err);
    raiz.replaceChildren(enConstruccion(textos.ui, true));
  }
  window.scrollTo(0, 0);
  enfocarTitulo(raiz);
}

addEventListener('hashchange', pintar);
if (!location.hash) location.replace('#/titulo'); else pintar();
