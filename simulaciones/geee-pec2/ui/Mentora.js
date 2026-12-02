// Avatar de la mentora (cuadrado cielo, hombros marino, cabeza blanca) y su globo de texto.
import { h } from '../screens/comun.js';

const AVATAR = '<svg viewBox="0 0 96 96" width="52" height="52" aria-hidden="true" focusable="false"><rect width="96" height="96" fill="#00A8E8"/><path d="M14 96c0-22 15-34 34-34s34 12 34 34z" fill="#0B2545"/><circle cx="48" cy="40" r="17" fill="#fff"/><path d="M29 38c0-15 8-24 19-24s19 9 19 24c-5-9-11-13-19-13s-14 4-19 13z" fill="#0B2545"/></svg>';

export function mentora(estado, texto) {
  const av = h('span', { class: 'mentora-av' });
  av.innerHTML = AVATAR; // constante, sin datos de usuario
  return h('div', { class: `mentora mentora--${estado}`, 'data-estado': estado, 'aria-live': 'polite' }, av, h('div', { class: 'mentora-globo' }, texto));
}
