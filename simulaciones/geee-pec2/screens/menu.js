// Selector de ejercicio suelto (bloque + variante), que el mapa muestra en ese modo.
import { h, rutaCarga } from './comun.js';
import { BLOQUES, VARIANTES } from '../content.js';
import { nuevaSemilla } from '../engine/rng.js';

export function panelSuelto(ctx) {
  const u = ctx.ui.menu;
  let bloque = 'b1', variante = VARIANTES.b1[0].id;
  const selB = h('select', { id: 'sel-bloque' }, Object.values(BLOQUES).map((b) => h('option', { value: b.id }, b.nombre)));
  const selV = h('select', { id: 'sel-variante' });
  const opciones = () => selV.replaceChildren(...VARIANTES[bloque].map((v) => h('option', { value: v.id }, v.nombre)));
  opciones();
  selB.addEventListener('change', () => { bloque = selB.value; opciones(); variante = selV.value; });
  selV.addEventListener('change', () => { variante = selV.value; });
  const ir = h('a', { class: 'btn', href: '#' }, u.generar);
  ir.addEventListener('click', (e) => { e.preventDefault(); location.hash = rutaCarga(`/ejercicio/${bloque}?v=${variante}&s=${nuevaSemilla()}`); });
  return h('div', { class: 'suelto' },
    h('div', { class: 'campos' },
      h('div', { class: 'campo' }, h('label', { for: 'sel-bloque' }, u.bloque), selB),
      h('div', { class: 'campo' }, h('label', { for: 'sel-variante' }, u.variante), selV)),
    h('div', { class: 'acciones' }, ir));
}
