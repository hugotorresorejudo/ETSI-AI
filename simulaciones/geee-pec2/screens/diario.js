// Diario de la mentora: avance por zona, errores frecuentes con barra, simulacros y plan del día.
import { h } from './comun.js';
import { MISIONES, misionAbierta } from '../engine/misiones.js';
import { cargar } from '../state.js';
import { fmt } from '../engine/num.js';
import { mentora } from '../ui/Mentora.js';
import { nuevaSemilla } from '../engine/rng.js';
import { porcentajeZona } from './mapa.js';

export function montar(cont, ctx) {
  const u = ctx.ui.diario, estado = cargar();
  const nombres = ctx.ui.diario.errores_ids;
  const errores = Object.entries(estado.errores).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxE = errores[0]?.[1] || 1;
  const sig = MISIONES.find((m) => misionAbierta(m.id, estado) && !(estado.misiones[m.id]?.estrellas > 0));
  const partes = [];
  if (errores[0]) partes.push(u.planError.replace('{error}', nombres[errores[0][0]] || errores[0][0]));
  if (sig) partes.push(u.planMision.replace('{id}', sig.id).replace('{titulo}', ctx.textos.misiones?.[sig.id]?.titulo || sig.titulo));
  const plan = partes.length ? `${u.plan}: ${partes.map((p, i) => `${i + 1}) ${p}`).join(', ')}.` : u.planFin;
  const zona = (z) => { const p = porcentajeZona(estado, z); return h('div', { class: 'diario__zona' },
    h('div', { class: 'etq-mini' }, ctx.textos.mentora?.titulo?.[`b${z}`] || `${z}`),
    h('div', { class: 'diario__pct' }, `${p} %`),
    h('div', { class: 'meter', role: 'img', 'aria-label': `${p} %` }, h('i', { style: `width:${p}%` }))); };
  const sims = estado.simulacros.slice(-2).map((s, i) => h('div', { class: 'sim-ficha' }, `${i + 1}.º ${u.intento} `, h('b', null, fmt(s.nota))));
  while (sims.length < 2) sims.push(h('div', { class: 'sim-ficha sim-ficha--no' }, `${sims.length + 1}.º ${u.intento} ${u.sinHacer}`));

  cont.append(h('section', { class: 'pantalla pantalla--clara pantalla--diario' },
    h('div', { class: 'mapa__top' }, h('span', { class: 'mapa__marca' }, u.cabecera), h('a', { class: 'enlace', href: '#/mapa' }, u.volver)),
    h('div', { class: 'diario__cuerpo' },
      h('div', { class: 'diario__main' },
        h('h1', { class: 'titular titular--claro diario__h1' }, u.titulo),
        h('div', { class: 'diario__zonas' }, [1, 2, 3].map(zona)),
        h('div', { class: 'etq-mini' }, u.errores),
        errores.length
          ? h('div', { class: 'errbarras' }, errores.map(([id, n]) => h('div', { class: 'errbarra' },
            h('span', { class: 'errbarra__t' }, nombres[id] || id),
            h('span', { class: 'meter meter--err', role: 'img', 'aria-label': String(n) }, h('i', { style: `width:${Math.round((n / maxE) * 100)}%` })),
            h('b', null, String(n)))))
          : h('p', { class: 'nota' }, u.sinErrores),
        h('div', { class: 'etq-mini' }, u.simulacros),
        h('div', { class: 'sim-fichas' }, sims)),
      h('aside', { class: 'diario__lado' },
        h('div', { class: 'mapa__nombre' }, h('b', null, ctx.textos.mentora?.nombre || '')),
        mentora('explica', plan),
        sig ? h('a', { class: 'btn btn--cta', href: `#/mision/${sig.id}?fase=briefing&s=${nuevaSemilla()}` }, u.empezarPlan) : null))));
  return { destruir() {} };
}
