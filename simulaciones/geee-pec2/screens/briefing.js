// Briefing de misión en negativo: la barra avanza con las cargas reales (contenido del bloque y módulo del laboratorio).
import { h, redNodos } from './comun.js';
import { misionPorId } from '../engine/misiones.js';
import { cargarEjercicios } from '../content.js';
import { nuevaSemilla } from '../engine/rng.js';
import { mentora } from '../ui/Mentora.js';

const LAB = { banco: '../ui/CellGrid.js', panel: '../ui/CurvePlot.js', inversor: '../ui/Waveform.js' };
const MINIMO_MS = 350;

export function montar(cont, ctx) {
  const u = ctx.ui.briefing;
  const m = misionPorId(ctx.arg);
  if (!m) {
    cont.append(h('section', { class: 'pantalla pantalla--clara' }, h('div', { class: 'pantalla__in' },
      h('h1', { class: 'titular titular--claro' }, u.noExiste), h('div', { class: 'acciones' }, h('a', { class: 'btn', href: '#/mapa' }, ctx.ui.errores.volver)))));
    return { destruir() {} };
  }
  const semilla = ctx.query.get('s') || nuevaSemilla();
  if (!ctx.query.get('s')) history.replaceState(null, '', `#/mision/${m.id}?fase=briefing&s=${semilla}`);
  const d = ctx.textos.misiones?.[m.id] || {};
  const b = d.briefing || {};
  const zona = ctx.textos.mentora?.titulo?.[m.bloque] || '';
  const [l1, ...l2] = (d.titulo || m.titulo).split(' ');
  const fila = (k, v) => h('div', { class: 'brief__fila' }, h('b', null, k), h('span', null, v));
  const extra = [b.duracion, m.pasos.length ? `${m.pasos.length} ${u.pasos}` : null, d.pistas?.length ? `${d.pistas.length} ${u.pistas}` : null].filter(Boolean).join(' | ');
  const concepto = (d.concepto || '').split(/(?<=\.)\s/)[0];
  const modo = ctx.query.get('modo') || 'campana';
  const destino = (fase) => `#/mision/${m.id}?fase=${fase}&s=${semilla}&modo=${modo}`;

  const relleno = h('i', { style: 'width:0%' });
  const barra = h('div', { class: 'barra barra--brief', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0, 'aria-label': u.cargando }, relleno);
  const acciones = h('div', { class: 'acciones brief__acciones' });

  cont.append(h('section', { class: 'pantalla pantalla--neg pantalla--brief' }, redNodos(),
    h('div', { class: 'pantalla__in' },
      h('p', { class: 'etq etq--neg' }, `${u.eyebrow} ${m.id} | ${zona}`),
      h('div', { class: 'brief__cuerpo' },
        h('div', { class: 'brief__izq' },
          h('h1', { class: 'titular brief__h1' }, l1, l2.length ? h('br') : null, l2.join(' ')),
          h('div', { class: 'brief__filas' },
            b.objetivo ? fila(u.objetivo, b.objetivo) : null,
            b.previos?.length ? fila(u.previos, b.previos.join('. ') + '.') : null,
            extra ? fila(u.duracion, extra) : null)),
        h('div', { class: 'brief__mentora' }, mentora('explica', ctx.textos.mentora?.frases?.bienvenida?.[2] || ''))),
      h('div', { class: 'brief__carga' },
        h('p', { class: 'brief__lbl' }, `${u.cargando} | ${u.semilla} ${semilla}`),
        barra,
        concepto ? h('p', { class: 'brief__concepto' }, `${u.concepto}: ${concepto}`) : null),
      acciones)));

  const seguro = (p) => Promise.resolve(p).catch(() => null); // un fallo no bloquea: el host lo avisará
  const tareas = [seguro(import('../mision-host.js')), seguro(cargarEjercicios(m.bloque))];
  if (m.lab && LAB[m.lab]) tareas.push(seguro(import(LAB[m.lab])));
  let vivo = true, hechas = 0;
  const pintar = (f) => { const p = Math.round(f * 100); relleno.style.width = p + '%'; barra.setAttribute('aria-valuenow', p); };
  const t0 = performance.now();
  tareas.forEach((t) => t.then(() => { hechas++; if (vivo) pintar(hechas / tareas.length); }));
  Promise.all(tareas).then(async () => {
    const resta = MINIMO_MS - (performance.now() - t0);
    if (resta > 0) await new Promise((r) => setTimeout(r, resta));
    if (!vivo) return;
    pintar(1);
    if (m.lab) acciones.append(h('a', { class: 'btn btn--neg', href: destino('lab') }, u.laboratorio), h('a', { class: 'btn btn--sky', href: destino('reto') }, u.irReto));
    else acciones.append(h('a', { class: 'btn btn--sky', href: destino('reto') }, u.entrar));
  });
  return { destruir() { vivo = false; } };
}
