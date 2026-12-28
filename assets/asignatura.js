/* Página de asignatura: cada sección con id se abre desde su cajita, de una en una.
   Las cajitas salen del propio HTML; sin JavaScript se ve la página entera, como lista.
   Va en <head> sin defer para que las secciones no aparezcan un instante antes de plegarse. */
(function () {
  const EXAMEN = ['simulacros', 'modelos-pec2']; // se abren en el Banco de Exámenes
  const banco = '/examenes/?asignatura=' + location.pathname.split('/')[2];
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
    const paneles = secciones.filter(p => !EXAMEN.includes(p.id));
    const cajas = new Map(), material = document.createElement('div'), examenes = document.createElement('div');

    function caja(el, id, nombre, nota) {
      el.className = 'caja';
      el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONO[id] || ICONO.test}"/></svg><b></b><small></small>`;
      el.querySelector('b').textContent = nombre;
      el.querySelector('small').textContent = nota;
      (id === 'examen' ? examenes : material).append(el);
      return el;
    }
    const enlaces = [...nav.querySelectorAll('a:not([href^="#"])')]
      .filter(a => !secciones.some(p => p.querySelector(`.doc[href="${a.getAttribute('href')}"]`)));

    paneles.forEach(p => {
      const docs = p.querySelectorAll('.doc'), pdf = p.querySelector('.doc[href$=".pdf"]');
      const nota = !docs.length ? 'Qué entra y cómo puntúa' : !pdf ? 'En el navegador' : docs.length + (docs.length === 1 ? ' documento' : ' documentos');
      const b = caja(document.createElement('button'), p.id, p.querySelector('.etq, h2').textContent, nota);
      b.type = 'button';
      b.setAttribute('aria-controls', p.id);
      b.addEventListener('click', () => { abrir(p.classList.contains('abierto') ? null : p.id); guardar(); });
      cajas.set(p.id, b);

      const x = document.createElement('button');
      x.type = 'button'; x.className = 'btn cerrar'; x.textContent = 'Cerrar';
      x.setAttribute('aria-label', 'Cerrar y volver a las secciones');
      x.addEventListener('click', () => { abrir(null); guardar(); b.focus(); });
      p.prepend(x);
    });
    enlaces.forEach(a => {
      const n = a.querySelector('b');
      const nota = n ? n.textContent + ' preguntas' : 'En el navegador';
      if (n) n.remove();
      caja(a, 'test', a.textContent.trim(), nota);
    });
    if (secciones.length > paneles.length) {
      const a = document.createElement('a');
      a.href = banco;
      caja(a, 'examen', 'Exámenes', 'En el Banco de Exámenes');
    }

    nav.className = 'cajas';
    nav.replaceChildren(...[['Apuntes y material', material], ['Exámenes', examenes]].filter(([, g]) => g.children.length).flatMap(([t, g]) => {
      const h = document.createElement('h2');
      h.textContent = t;
      g.className = 'cajas__rejilla';
      return [h, g];
    }));

    function abrir(id) {
      paneles.forEach(p => {
        p.classList.toggle('abierto', p.id === id);
        cajas.get(p.id).setAttribute('aria-expanded', p.id === id);
      });
      const p = id && document.getElementById(id);
      const y = p ? p.getBoundingClientRect().top : 0;
      if (y > innerHeight * .6) scrollBy({ top: y - innerHeight * .35 }); // deja a la vista las últimas cajitas
    }
    function guardar() {
      const p = paneles.find(x => x.classList.contains('abierto'));
      history.replaceState(null, '', location.pathname + location.search + (p ? '#' + p.id : ''));
    }
    function desdeHash() { const id = location.hash.slice(1); abrir(cajas.has(id) ? id : null); }
    addEventListener('hashchange', desdeHash);
    desdeHash();
  });
})();
