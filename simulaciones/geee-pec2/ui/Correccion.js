// Corrección paso a paso sobre el esquema: tarjetas con marca, resolución y sello de error típico.
import { h } from '../screens/comun.js';
import { circuitoASvg } from './CircuitSVG.js';
import { fmt } from '../engine/num.js';
import { mentora } from './Mentora.js';

const MARCAS = { ok: '✓', arrastre: '✓', fallo: '✗', vacio: '✗' };

const VEREDICTOS = { ok: 'Correcto', arrastre: 'Válido con arrastre', fallo: 'Incorrecto', vacio: 'Sin respuesta' };

// Datos puros de una tarjeta. textos: {resolucion:{id:string}, errores:{errorId:string}, arrastre:string, vacio:string}.
export function tarjetaCorreccion(paso, res, dado, textos = {}) {
  const marca = res.estado === 'ok' ? (res.arrastre ? 'arrastre' : 'ok') : (res.estado === 'vacio' ? 'vacio' : 'fallo');
  const f = (v) => (v && typeof v === 'object' ? `${fmt(v.mag)} ∠ ${fmt(v.deg)}°` : fmt(v));
  const u = paso.unidad ? ` ${paso.unidad}` : '';
  const resol = (textos.resolucion || {})[paso.id] || '';
  return {
    veredicto: VEREDICTOS[marca],
    id: paso.id, etiqueta: paso.etiqueta, marca,
    respuesta: dado === undefined ? 'sin respuesta' : f(dado) + u,
    esperado: f(res.esperado) + u,
    texto: marca === 'vacio' ? (textos.vacio || resol) : resol,
    sello: res.errorId ? ((textos.errores || {})[res.errorId] || res.errorId) : null,
  };
}

export function pintarCorreccion(cont, { pasos, resultado, respuestas = {}, textos = {}, circuito, grafica, mentora: m }) {
  const destacar = [...new Set(pasos.filter((p) => resultado.pasos[p.id] && resultado.pasos[p.id].estado !== 'ok')
    .flatMap((p) => (circuito && circuito.pasos[p.id]) || []))];
  const fig = h('div', { class: 'corr-fig' });
  if (circuito) fig.innerHTML = circuitoASvg(circuito, { destacar }); // SVG generado solo con números
  const figuras = h('div', { class: 'corr-figuras' }, h('div', { class: 'corr-tarjeta-fig' }, h('div', { class: 'corr-tit' }, 'Circuito'), fig), grafica ? h('div', { class: 'corr-tarjeta-fig' }, h('div', { class: 'corr-tit' }, 'Gráfica'), grafica) : null);
  const tarjetas = h('div', { class: 'corr-rejilla' });
  for (const p of pasos) {
    const t = tarjetaCorreccion(p, resultado.pasos[p.id], respuestas[p.id], textos);
    tarjetas.append(h('div', { class: `corr-tarjeta corr-tarjeta--${t.marca}`, 'data-paso': t.id },
      h('div', { class: 'corr-marca', 'aria-hidden': 'true' }, MARCAS[t.marca]),
      h('div', { class: 'corr-cuerpo' },
        h('b', null, t.etiqueta), h('span', { class: 'sr-only' }, ` (${t.veredicto})`), h('br'),
        h('span', { class: 'corr-vs' }, 'Tu respuesta ', h('b', null, t.respuesta), ' | correcto ', h('b', null, t.esperado)),
        t.marca === 'arrastre' ? h('div', { class: 'corr-nota' }, 'Válido con arrastre: ', t.texto) : (t.texto ? h('div', { class: 'corr-nota' }, t.texto) : null),
        t.sello ? h('div', { class: 'corr-sello' }, 'Error típico: ', t.sello) : null)));
  }
  cont.append(m ? mentora(m.estado, m.texto) : null, figuras, tarjetas);
}
