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
        h('a', { class: 'btn btn--sky', href: '#/mapa?modo=bloques' }, 'Entrar a jugar (17 retos abiertos)'),
        h('a', { class: 'btn btn--neg', href: '#/mapa?modo=campana' }, hayProgreso ? 'Continuar campaña' : 'Modo campaña')),
      h('div', { class: 'titulo__atajos', 'aria-label': 'Acceso directo a simuladores interactivos' },
        h('a', { class: 'titulo__atajo', href: '#/mision/1.1?fase=lab&modo=bloques' }, h('small', null, 'Bloque 1 | Almacenamiento'), h('span', null, 'Ciclo de carga y supercondensadores ->')),
        h('a', { class: 'titulo__atajo', href: '#/mision/2.1?fase=lab&modo=bloques' }, h('small', null, 'Bloque 2 | Fotovoltaica'), h('span', null, 'Curvas I-V, P-V y punto de trabajo ->')),
        h('a', { class: 'titulo__atajo', href: '#/mision/3.1?fase=lab&modo=bloques' }, h('small', null, 'Bloque 3 | Potencia y red'), h('span', null, 'Inversor, armónicos y fasores ->'))),
      h('div', { class: 'titulo__mentora' }, mentora('explica', u.saludo)),
      h('p', { class: 'titulo__aviso' }, u.aviso))));
  return { destruir() {} };
}
