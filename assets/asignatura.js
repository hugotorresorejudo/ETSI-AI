/* Página de asignatura: cada sección con id es una fila de la lista que se despliega, de una en una.
   Las filas salen del propio HTML; sin JavaScript se ve la página entera, como lista.
   Va en <head> sin defer para que las secciones no aparezcan un instante antes de plegarse. */
(function () {
  const EXAMEN = ['simulacros', 'modelos-pec2']; // se abren en el Banco de Exámenes
  const banco = '/examenes/?asignatura=' + location.pathname.split('/')[2] + '#banco';
  if (EXAMEN.includes(location.hash.slice(1))) location.replace(banco);
  const ICONO = {
    guia: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2ZM9 4v14M15 6v14',
    apuntes: 'M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2ZM12 6v14',
    formulario: 'M18 5H6l7 7-7 7h12',
    ejercicios: 'M4 20h4L20 8l-4-4L4 16v4ZM13 7l4 4',
    resueltos: 'M4 12l5 5L20 6',
    fichas: 'M8 8h12v12H8ZM4 16V4h12',
    cuestionarios: 'M4 6l1.5 1.5L8 5M4 13l1.5 1.5L8 12M4 20h4M12 6h8M12 13h8M12 20h8',
    trabajos: 'M3 8h18v12H3ZM9 8V4h6v4M3 13h18',
    utiles: 'M6 3h12v18l-6-4-6 4V3Z',
    evaluacion: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
    test: 'M8 5v14l11-7L8 5Z',
    pec2: 'M4 12l5 5L20 6',
    examen: 'M6 3h9l4 4v14H6ZM9 12h7M9 16h7M9 8h3'
  };
  ICONO.sim = ICONO.test;
  document.documentElement.classList.add('js');

  document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('#contenido-asig .chips');
    const secciones = [...document.querySelectorAll('.compacta > .seccion[id]:not(#contenido-asig)')];
    const paneles = secciones.filter(p => !(p.hidden = EXAMEN.includes(p.id)));
    const enlaces = [...nav.querySelectorAll('a:not([href^="#"])')]
      .filter(a => !secciones.some(p => p.querySelector(`.doc[href="${a.getAttribute('href')}"]`)));
    const botones = new Map(), lista = document.createElement('div');
    lista.className = 'secs';

    function fila(el, id, nombre, desc, nota) {
      const caja = document.createElement('div');
      caja.className = 'sec';
      caja.dataset.id = id;
      el.className = 'sec__fila';
      el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONO[id] || ICONO.test}"/></svg><b></b><span></span><small></small>`;
      el.querySelector('b').textContent = nombre;
      el.querySelector('span').textContent = desc;
      el.querySelector('small').textContent = nota;
      caja.append(el);
      return caja;
    }

    const filas = paneles.map(p => {
      const n = p.querySelectorAll('.doc').length, pdf = p.querySelector('.doc[href$=".pdf"]');
      const nota = !n ? '' : !pdf ? 'En el navegador' : n + (n === 1 ? ' documento' : ' documentos');
      const desc = p.querySelector('.cab p:not(.etq)');
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-controls', p.id);
      const caja = fila(b, p.id, p.querySelector('.etq, h2').textContent, desc ? desc.textContent : 'Qué entra y cómo puntúa.', nota);
      b.addEventListener('click', () => { abrir(caja.classList.contains('abierta') ? null : p.id); guardar(); });
      botones.set(p.id, b);
      caja.append(p);
      return caja;
    });
    enlaces.forEach(a => {
      const n = a.querySelector('b'), nota = n ? n.textContent + ' preguntas' : 'En el navegador';
      if (n) n.remove();
      filas.push(fila(a, 'test', a.textContent.trim(), 'Con corrección y explicación de cada respuesta.', nota));
    });

    if (secciones.length > paneles.length) {
      const a = document.createElement('a');
      a.href = banco;
      filas.push(fila(a, 'examen', 'Exámenes', 'Modelos y simulacros con solución, con filtros.', 'Banco de Exámenes'));
    }

    const esExamen = f => f.dataset.id === 'examen';
    [['Apuntes y material', filas.filter(f => !esExamen(f))], ['Exámenes', filas.filter(esExamen)]].forEach(([t, g]) => {
      if (!g.length) return;
      const h = document.createElement('h2');
      h.textContent = t;
      lista.append(h, ...g);
    });
    nav.replaceWith(lista);

    function abrir(id) {
      botones.forEach((b, k) => {
        b.parentElement.classList.toggle('abierta', k === id);
        b.setAttribute('aria-expanded', k === id);
      });
    }
    // Al plegar la sección de encima cambia el alto: la fila pulsada tiene que seguir a la vista, y con sitio para sus documentos
    function ver(b) {
      const caja = b.parentElement, y = caja.getBoundingClientRect().top;
      if (y < 72) caja.scrollIntoView();
      else if (caja.classList.contains('abierta') && y > innerHeight * .6) scrollBy(0, y - innerHeight * .35);
    }
    lista.addEventListener('click', e => { const b = e.target.closest('button'); if (b) ver(b); });
    function guardar() {
      const a = lista.querySelector('.abierta');
      history.replaceState(null, '', location.pathname + location.search + (a ? '#' + a.dataset.id : ''));
    }
    function desdeHash() {
      const b = botones.get(location.hash.slice(1));
      abrir(b ? location.hash.slice(1) : null);
      if (b) b.parentElement.scrollIntoView();
    }
    addEventListener('hashchange', desdeHash);
    desdeHash();
  });
})();
