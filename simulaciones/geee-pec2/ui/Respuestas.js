// Cajas de respuesta del reto: sin validación ni color mientras se escribe.
import { h } from '../screens/comun.js';
import { parseNum } from '../engine/num.js';

// crudo: {id: string | {mag, deg}}. Vacío o ilegible => ausente. 'int' y 'modo' se dejan tal cual
// (un 3,4 en un entero no se redondea: el motor lo marca como fallo).
export function leerRespuestas(crudo, pasos) {
  const out = {};
  for (const p of pasos) {
    const c = crudo ? crudo[p.id] : undefined;
    if (p.tipo === 'fasor') {
      const mag = parseNum(c && c.mag), deg = parseNum(c && c.deg);
      if (!Number.isNaN(mag) && !Number.isNaN(deg)) out[p.id] = { mag, deg };
    } else {
      const v = parseNum(c);
      if (!Number.isNaN(v)) out[p.id] = v;
    }
  }
  return out;
}

function caja(etiqueta, unidad, ph, onCambio) {
  return h('div', { class: 'resp-caja' },
    h('input', { class: 'resp-in', 'aria-label': etiqueta, inputmode: 'decimal', autocomplete: 'off', placeholder: ph, onInput: onCambio }),
    unidad ? h('span', { class: 'resp-unidad' }, unidad) : null);
}

export function montarRespuestas(cont, pasos, { onCambio } = {}) {
  const cambio = () => { if (onCambio) onCambio(); };
  const refs = {};
  const rejilla = h('div', { class: 'resp-rejilla' });
  for (const p of pasos) {
    const campo = h('div', { class: 'resp-campo' }, h('span', { class: 'resp-etiqueta' }, p.etiqueta));
    if (p.tipo === 'fasor') {
      const m = caja(`${p.etiqueta} (módulo)`, p.unidad, '?', cambio);
      const d = caja(`${p.etiqueta} (ángulo)`, '°', '?', cambio);
      refs[p.id] = { mag: m.firstChild, deg: d.firstChild };
      campo.append(m, d);
    } else {
      const c = caja(p.etiqueta, p.unidad, '?', cambio);
      refs[p.id] = c.firstChild;
      campo.append(c);
    }
    rejilla.append(campo);
  }
  cont.append(rejilla);
  const leer = () => leerRespuestas(Object.fromEntries(pasos.map((p) => [p.id,
    p.tipo === 'fasor' ? { mag: refs[p.id].mag.value, deg: refs[p.id].deg.value } : refs[p.id].value])), pasos);
  const bloquear = () => {
    for (const r of Object.values(refs)) for (const i of (r.nodeType ? [r] : [r.mag, r.deg])) i.disabled = true;
  };
  return { leer, bloquear };
}
