/* Biblioteca Virtual: listado de asignaturas por titulación, curso y semestre, y todos los documentos por tipo.
   Datos: /asignaturas/planes.json (planes de estudio) + /asignaturas/catalogo.json (material publicado). */
(function () {
  const raiz = document.getElementById('biblio');
  if (!raiz) return;
  const $ = (s, el = raiz) => el.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const q = new URLSearchParams(location.search);
  const st = { tit: q.get('t'), curso: q.get('c') || 'todo', sem: q.get('s') || 'todo', orden: q.get('o') || 'nombre', busca: '', tipo: q.get('m'), asig: 'todas' };
  const cajas = [...document.querySelectorAll('#ejemplos .ej')], panel = document.getElementById('tipo-docs');
  let planes, docs, catalogo;

  Promise.all(['/asignaturas/planes.json', '/asignaturas/catalogo.json'].map(u => fetch(u).then(r => r.json())))
    .then(([p, c]) => {
      planes = p.titulaciones;
      catalogo = c;
      docs = Object.fromEntries(c.asignaturas.map(a => [a.slug, a.docs.length]));
      if (!planes.some(t => t.id === st.tit)) st.tit = planes[0].id;
      pintar();
      prepararTipos();
    })
    .catch(() => { $('.bib__lista').innerHTML = '<p class="bib__vacio">No se ha podido cargar el listado. Recarga la página.</p>'; });

  function guardar(ancla) {
    const p = new URLSearchParams();
    p.set('t', st.tit);
    if (st.curso !== 'todo') p.set('c', st.curso);
    if (st.sem !== 'todo') p.set('s', st.sem);
    if (st.orden !== 'nombre') p.set('o', st.orden);
    if (st.tipo) p.set('m', st.tipo);
    history.replaceState(null, '', '?' + p + ancla);
  }

  function pintar() {
    const t = planes.find(x => x.id === st.tit);
    const cursos = [...new Set(t.asignaturas.map(a => a.curso))].sort();
    if (st.curso !== 'todo' && !cursos.includes(+st.curso)) st.curso = 'todo';

    $('.bib__tits').innerHTML = planes.map(x => {
      const n = x.asignaturas.filter(a => docs[a.slug]).length;
      return `<button type="button" role="tab" aria-selected="${x.id === st.tit}" data-tit="${x.id}"><b>${esc(x.nombre)}</b><small>${esc(x.centro)} | ${n} con material</small></button>`;
    }).join('');
    $('.bib__cursos').innerHTML = ['todo', ...cursos].map(c =>
      `<button type="button" role="tab" aria-selected="${String(c) === String(st.curso)}" data-curso="${c}">${c === 'todo' ? 'Todo' : c + 'º'}</button>`).join('');
    $('.bib__sems').innerHTML = [['todo', 'Todos'], ['1', '1er semestre'], ['2', '2º semestre']].map(([v, l]) =>
      `<button type="button" class="chip" aria-pressed="${v === st.sem}" data-sem="${v}">${l}</button>`).join('');
    $('#bib-orden').value = st.orden;

    const b = norm(st.busca.trim());
    let filas = t.asignaturas
      .filter(a => st.curso === 'todo' || a.curso === +st.curso)
      .filter(a => st.sem === 'todo' || a.semestre === +st.sem)
      .filter(a => !b || norm(a.nombre + ' ' + (a.corto || '')).includes(b))
      .map(a => ({ ...a, n: docs[a.slug] || 0 }));
    const cmp = {
      nombre: (x, y) => x.nombre.localeCompare(y.nombre, 'es'),
      docs: (x, y) => y.n - x.n || x.nombre.localeCompare(y.nombre, 'es'),
      curso: (x, y) => x.curso - y.curso || x.semestre - y.semestre || x.nombre.localeCompare(y.nombre, 'es')
    }[st.orden];
    filas.sort(cmp);

    $('.bib__cuenta').textContent = `${filas.length} asignatura${filas.length === 1 ? '' : 's'}`;
    $('.bib__lista').innerHTML = filas.length ? filas.map(a => {
      const tags = [`${a.curso}º curso`, `${a.semestre === 1 ? '1er' : '2º'} sem.`, a.itinerario, a.tipo, a.ects && `${String(a.ects).replace('.', ',')} ECTS`].filter(Boolean);
      const inner = `<span class="bib__ic" aria-hidden="true">${esc((a.corto || a.nombre).slice(0, 4))}</span>
        <span class="bib__nom"><b>${esc(a.nombre)}</b><span class="bib__tags">${tags.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</span></span>
        <span class="bib__n">${a.n ? `<b>${a.n}</b> docs` : 'Próximamente'}</span>`;
      return a.n ? `<a class="bib__fila" href="/asignaturas/${a.slug}/">${inner}</a>` : `<div class="bib__fila bib__fila--off">${inner}</div>`;
    }).join('') : '<p class="bib__vacio">Ninguna asignatura coincide con los filtros.</p>';
  }

  raiz.addEventListener('click', e => {
    const k = e.target.closest('button');
    if (!k) return;
    if (k.dataset.tit) { st.tit = k.dataset.tit; st.curso = 'todo'; }
    else if (k.dataset.curso) st.curso = k.dataset.curso;
    else if (k.dataset.sem) st.sem = k.dataset.sem;
    else return;
    pintar();
    guardar('#asignaturas');
  });
  $('#bib-orden').addEventListener('change', e => { st.orden = e.target.value; pintar(); guardar('#asignaturas'); });
  $('#bib-busca').addEventListener('input', e => { st.busca = e.target.value; pintar(); });

  /* ---------- Documentos por tipo de material ---------- */
  function prepararTipos() {
    cajas.forEach(c => {
      c.href = '?m=' + c.dataset.tipo + '#material'; // sin JavaScript, el enlace abre el ejemplo
      c.removeAttribute('target');
      c.setAttribute('role', 'button');
      c.setAttribute('aria-controls', panel.id);
      const abrir = () => {
        st.tipo = st.tipo === c.dataset.tipo ? null : c.dataset.tipo;
        st.asig = 'todas';
        pintarTipo();
        guardar('#material');
        const y = st.tipo ? panel.getBoundingClientRect().top : 0;
        if (y > innerHeight * .6) scrollBy({ top: y - innerHeight * .35 }); // deja a la vista las tarjetas
      };
      c.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); abrir(); });
      c.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); abrir(); } });
    });
    panel.addEventListener('click', e => {
      const k = e.target.closest('button');
      if (!k) return;
      if (k.dataset.asig) {
        st.asig = k.dataset.asig;
        pintarTipo();
        panel.querySelector(`[data-asig="${st.asig}"]`).focus();
      } else {
        const c = cajas.find(x => x.dataset.tipo === st.tipo);
        st.tipo = null;
        pintarTipo();
        guardar('#material');
        c.focus();
      }
    });
    if (!cajas.some(c => c.dataset.tipo === st.tipo)) st.tipo = null;
    pintarTipo();
    if (st.tipo) panel.scrollIntoView(); // el listado de arriba acaba de cambiar de alto
  }

  function pintarTipo() {
    cajas.forEach(c => c.setAttribute('aria-expanded', c.dataset.tipo === st.tipo));
    panel.hidden = !st.tipo;
    if (!st.tipo) return;
    const cat = catalogo.categorias.find(c => c.id === st.tipo);
    const nombre = cat ? cat.nombre : cajas.find(c => c.dataset.tipo === st.tipo).querySelector('h3').textContent;
    const grupos = catalogo.asignaturas.map(a => ({
      ...a,
      docs: cat ? a.docs.filter(d => d.cat === st.tipo).map(d => ({ titulo: d.titulo, url: '/' + d.ruta, desc: `PDF, ${d.paginas} página${d.paginas === 1 ? '' : 's'}, ${d.kb} KB`, pdf: true }))
        : catalogo.interactivos.filter(d => d.tipo === st.tipo && d.clave === a.clave)
    })).filter(a => a.docs.length).sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'));
    const total = grupos.reduce((n, a) => n + a.docs.length, 0);
    const chip = (v, l, n) => `<button type="button" class="chip" aria-pressed="${v === st.asig}" data-asig="${v}">${esc(l)} <b>${n}</b></button>`;
    panel.innerHTML = `<div class="tipo__cab"><h3>${esc(nombre)}</h3>${cat ? `<p>${esc(cat.desc)}</p>` : ''}<button type="button" class="btn cerrar" aria-label="Cerrar y volver a los tipos de material">Cerrar</button></div>
      ${grupos.length > 1 ? `<div class="tipo__filtro" role="group" aria-label="Asignatura">${chip('todas', 'Todas', total)}${grupos.map(a => chip(a.clave, a.corto || a.nombre, a.docs.length)).join('')}</div>` : ''}
      ${grupos.filter(a => st.asig === 'todas' || a.clave === st.asig).map(a => `<h4>${esc(a.nombre)}</h4><div class="docs">${a.docs.map(d =>
        `<a class="doc" href="${esc(d.url)}"${d.pdf ? ' target="_blank" rel="noopener"' : ''}><div><h3>${esc(d.titulo)}</h3><p>${esc(d.desc)}</p></div></a>`).join('')}</div>`).join('')}`;
  }
})();
