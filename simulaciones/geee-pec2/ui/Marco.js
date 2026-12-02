// Ventana de juego: guía a la izquierda, juego en el centro, pistas a la derecha (apiladas por debajo de 1000 px).
import { h } from '../screens/comun.js';

export function montarMarco(cont, { titulo, paso, guia, lateral, juego }) {
  const pasoEl = h('span', { class: 'marco-paso' }, paso);
  const dentro = h('div', { class: 'marco-juego' }, juego);
  const ventana = h('div', { class: 'marco-ventana' },
    h('div', { class: 'marco-barra' }, h('span', null, 'Ventana de juego | ', titulo), pasoEl), dentro);
  cont.append(h('div', { class: 'marco' },
    h('aside', { class: 'marco-col marco-guia' }, guia),
    h('div', { class: 'marco-centro' }, ventana),
    h('aside', { class: 'marco-col marco-lateral' }, lateral)));
  return { juego: dentro, setPaso(s) { pasoEl.textContent = s; } };
}
