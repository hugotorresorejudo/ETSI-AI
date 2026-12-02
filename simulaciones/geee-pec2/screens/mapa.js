// Mapa de la estación: zonas con estado por misión, rango y XP, modos, insignias y plan de la mentora.
import { h, estrellas, svg } from './comun.js';
import { MISIONES, misionAbierta } from '../engine/misiones.js';
import { cargar, rangoDe, UMBRALES, xpMision } from '../state.js';
import { nuevaSemilla } from '../engine/rng.js';
import { mentora } from '../ui/Mentora.js';
import { panelSuelto } from './menu.js';

const MODOS = ['campana', 'bloques', 'suelto'];
const ICONOS = {
  1: ['rect|x:6,y:12,width:26,height:18', 'rect|x:32,y:18,width:4,height:6', 'path|d:M13 21h12M19 17v8'],
  2: ['path|d:M6 30L12 10h22l-6 20z', 'path|d:M9 20h22M17 10l-3 20M25 10l-3 20'],
  3: ['path|d:M4 20c4-10 8-10 12 0s8 10 12 0 6-6 8-4', 'path|d:M4 32h32'],
};
const icono = (z) => svg('svg', { width: 40, height: 40, viewBox: '0 0 40 40', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.5, 'aria-hidden': 'true' },
  ICONOS[z].map((d) => { const [tag, a] = d.split('|'); return svg(tag, Object.fromEntries(a.split(',').map((kv) => kv.split(/:(.*)/s).slice(0, 2)))); }));

export const porcentajeZona = (estado, zona) => {
  const l = MISIONES.filter((m) => m.zona === zona);
  return Math.round((l.reduce((s, m) => s + (estado.misiones[m.id]?.estrellas || 0), 0) / (3 * l.length)) * 100);
};

export function montar(cont, ctx) {
  const u = ctx.ui.mapa;
  const estado = cargar();
  let modo = MODOS.includes(ctx.query.get('modo')) ? ctx.query.get('modo') : 'campana';
  const semilla = nuevaSemilla();
  const ruta = (id) => `#/mision/${id}?fase=briefing&s=${semilla}&modo=${modo}`;
  const titulo = (m) => ctx.textos.misiones?.[m.id]?.titulo || m.titulo;
  const zonaNombre = (z) => ctx.textos.mentora?.titulo?.[`b${z}`] || ctx.narrativa.campana?.zonas?.[`b${z}`]?.nombre || `${u.zona} ${z}`;

  const sig = MISIONES.find((m) => misionAbierta(m.id, estado, 'campana') && !(estado.misiones[m.id]?.estrellas > 0));
  const raiz = h('section', { class: 'pantalla pantalla--clara pantalla--mapa' });
  cont.append(raiz);

  function fila(m) {
    const e = estado.misiones[m.id]?.estrellas || 0;
    const abierta = misionAbierta(m.id, estado, modo);
    const dentro = [h('span', { class: 'mfila__pt', 'aria-hidden': 'true' }, abierta ? '●' : '○'), h('span', { class: 'mfila__t' }, `${m.id} ${titulo(m)}`), e ? estrellas(e) : null];
    return abierta
      ? h('a', { class: 'mfila', href: ruta(m.id) }, ...dentro)
      : h('span', { class: 'mfila mfila--bloq', 'aria-disabled': 'true' }, ...dentro, h('span', { class: 'sr-only' }, u.bloqueada));
  }

  function tarjeta(z) {
    const pct = porcentajeZona(estado, z);
    return h('div', { class: `zona-t zona-t--${z}` },
      icono(z),
      h('div', { class: 'zona-t__n' }, `${u.zona} ${z}`),
      h('h2', { class: 'zona-t__h' }, zonaNombre(z)),
      h('p', { class: 'zona-t__s' }, u.zonas[`b${z}`]),
      h('div', { class: 'mlista' }, MISIONES.filter((m) => m.zona === z).map(fila)),
      h('div', { class: 'meter', role: 'img', 'aria-label': `${pct} %` }, h('i', { style: `width:${pct}%` })));
  }

  function pintar() {
    raiz.replaceChildren();
    const xp = estado.xp;
    const tope = UMBRALES.find((x) => xp < x);
    const pctXp = tope ? Math.round((xp / tope) * 100) : 100;
    const botones = MODOS.map((m) => {
      const b = h('button', { type: 'button', class: 'seg', 'aria-pressed': String(m === modo) }, u.modos[m]);
      b.addEventListener('click', () => { modo = m; history.replaceState(null, '', `#/mapa?modo=${m}`); pintar(); raiz.querySelector('.seg[aria-pressed="true"]')?.focus(); });
      return b;
    });
    const err = Object.entries(estado.errores).sort((a, b) => b[1] - a[1])[0];
    const frases = ctx.textos.mentora?.frases || {};
    const plan = err && frases.porError?.[err[0]] ? frases.porError[err[0]] : frases.planHoy || '';
    const debil = err ? `${ctx.ui.diario.errores_ids[err[0]] || err[0]} (${err[1]} ${u.veces})` : u.sinDebil;
    raiz.append(
      h('div', { class: 'mapa__top' },
        h('span', { class: 'mapa__marca' }, u.cabecera),
        h('div', { class: 'mapa__rango' },
          h('span', null, h('b', null, `${u.rango}: `), rangoDe(xp)),
          h('span', { class: 'meter meter--xp', role: 'img', 'aria-label': `${pctXp} %` }, h('i', { style: `width:${pctXp}%` })),
          h('span', { class: 'mapa__xp' }, `${xp} / ${tope || xp} ${u.xp}`))),
      h('div', { class: 'mapa__cuerpo' },
        h('div', { class: 'mapa__main' },
          h('div', { class: 'mapa__modos' },
            h('span', { class: 'etq-mini' }, u.modo),
            h('div', { class: 'segs', role: 'group', 'aria-label': u.modo }, botones),
            h('a', { class: 'btn btn--ghost btn--chico', href: '#/simulacro' }, u.simulacro)),
          modo === 'suelto' ? panelSuelto(ctx) : h('div', { class: 'zonas-t' }, [1, 2, 3].map(tarjeta)),
          modo !== 'suelto' && sig ? h('a', { class: 'btn btn--cta', href: ruta(sig.id) }, `${u.iniciar} ${sig.id}`) : null),
        h('aside', { class: 'mapa__lado' },
          h('div', { class: 'mapa__nombre' }, h('b', null, ctx.textos.mentora?.nombre || '')),
          mentora(err ? 'avisa' : 'explica', plan),
          h('div', { class: 'etq-mini' }, u.insignias),
          h('div', { class: 'insignias' }, [1, 2, 3].map((z) => {
            const ok = estado.insignias[`b${z}`];
            return h('div', { class: `insignia${ok ? '' : ' insignia--no'}`, role: 'img', 'aria-label': `${u.insignia} ${z}${ok ? '' : ' (' + u.bloqueada.toLowerCase() + ')'}` }, String(z));
          })),
          h('div', { class: 'etq-mini' }, u.puntoDebil),
          h('p', { class: 'mapa__debil' }, debil),
          h('a', { class: 'enlace', href: '#/diario' }, u.diario))));
  }
  pintar();
  return { destruir() {} };
}
