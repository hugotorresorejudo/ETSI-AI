import { h, redNodos } from './comun.js';
import { mentora } from '../ui/Mentora.js';
import { cargar } from '../state.js';

export function montar(cont, ctx) {
  const t = ctx.narrativa.titulo, u = ctx.ui.titulo;
  const [antes, ultima] = [t.titulo.replace(/\s*\S+$/, ''), t.titulo.split(' ').pop()];
  const hayProgreso = Object.keys(cargar().misiones).length > 0;
  cont.append(h('section', { class: 'pantalla pantalla--neg pantalla--titulo' },
    redNodos(),
    h('div', { class: 'pantalla__in' },
      h('p', { class: 'etq etq--neg titulo__eyebrow' }, u.eyebrow),
      h('h1', { class: 'titular' }, antes, ' ', h('span', { class: 'acento' }, ultima)),
      h('p', { class: 'subtitulo' }, u.texto),
      h('div', { class: 'acciones' },
        h('a', { class: 'btn btn--sky', href: '#/mapa?modo=campana' }, u.empezar),
        hayProgreso ? h('a', { class: 'btn btn--neg', href: '#/mapa' }, u.continuar) : null),
      h('div', { class: 'titulo__mentora' }, mentora('explica', u.saludo)),
      h('p', { class: 'titulo__aviso' }, u.aviso))));
  return { destruir() {} };
}
