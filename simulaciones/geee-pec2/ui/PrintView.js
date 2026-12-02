// Vista imprimible de un reto (enunciado, esquema, resolución con KaTeX) y enlaces a los PDFs canónicos.
import { h } from '../screens/comun.js';
import { fmt } from '../engine/num.js';
import { rellenar, cargarEjercicios } from '../content.js';
import { misionPorId, generarReto } from '../engine/misiones.js';
import { CIRCUITOS } from '../engine/circuitos.js';
import { circuitoASvg } from './CircuitSVG.js';
import { renderTex } from '../exam-view.js';

const BASE = '/asignaturas/gestion-electronica-energia-electrica/resueltos/pec2/';
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const urlPdfReto = (id) => `${BASE}geee-pec2-${id}-${slug(misionPorId(id).titulo)}.pdf`;
export const urlPdfSimulacro = () => `${BASE}geee-pec2-simulacro.pdf`;

export async function abrirVistaImprimible({ id, semilla }) {
  const m = misionPorId(id);
  if (!m) return null;
  const { ej, pasos: ids } = generarReto(id, semilla);
  const T = await cargarEjercicios(m.bloque);
  const vals = Object.fromEntries(ej.pasos.map((p) => [p.id, p.valor]));
  const cir = CIRCUITOS[m.circuito]?.({ ...ej.params, ...vals });
  const fig = h('div', { class: 'imp-fig' });
  if (cir) fig.innerHTML = circuitoASvg(cir); // SVG generado solo con números
  const pasos = ej.pasos.filter((p) => ids.includes(p.id)).map((p, i) => {
    const t = T?.pasos?.[p.id] || {}, tex = h('div', { class: 'imp-tex' });
    renderTex(tex, p.tex, true);
    const v = p.tipo === 'fasor' ? `${fmt(p.valor.mag)} ∠ ${fmt(p.valor.deg)}°` : fmt(p.valor);
    return h('div', { class: 'imp-paso' }, h('b', null, `${String.fromCharCode(97 + i)}) ${t.etiqueta || p.id}`), tex,
      p.sustitucion ? h('div', null, `Sustitución: ${p.sustitucion}`) : null, h('div', null, 'Resultado: ', h('b', null, `${v} ${p.unidad || ''}`)),
      t.explicacion ? h('div', { class: 'imp-nota' }, rellenar(t.explicacion, { param: ej.params, paso: vals })) : null);
  });
  const vista = h('div', { class: 'vista-imprimible' },
    h('div', { class: 'imp-cab' }, `GEEE | PEC2 | Reto ${id} | Semilla ${semilla}`),
    h('h1', null, `Reto ${id}. ${m.titulo}`), h('p', null, rellenar(T?.enunciados?.[ej.variante] || '', { param: ej.params })),
    fig, h('h2', null, 'Resolución'), ...pasos);
  const limpiar = () => { vista.remove(); document.body.classList.remove('imprimiendo'); window.removeEventListener('afterprint', limpiar); };
  document.body.append(vista);
  document.body.classList.add('imprimiendo');
  window.addEventListener('afterprint', limpiar);
  window.print();
  return vista;
}
