/* Banco de Exámenes. Datos: /examenes/examenes.json (exámenes) + /asignaturas/planes.json (nombres).
   Los filtros viven en la URL: /examenes/?asignatura=<slug>&tipo=final */
(function () {
  const form = document.getElementById('exa');
  if (!form) return;
  const lista = document.getElementById('exa-lista');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mayus = s => s[0].toUpperCase() + s.slice(1);
  const DONDE = ['universidad', 'escuela', 'titulacion', 'asignatura'];
  const FILTROS = ['anio', 'convocatoria', 'tipo', 'origen', 'solucion'];
  const TODO = { universidad: 'Todas', escuela: 'Todas', titulacion: 'Todas', asignatura: 'Todas', anio: 'Todos', convocatoria: 'Todas', tipo: 'Todos', origen: 'Todos', solucion: 'Todas' };
  const NOMBRE = {
    tipo: { final: 'Final', parcial: 'Parcial', practica: 'Práctica' },
    origen: { oficial: 'Oficial', modelo: 'Modelo ETSI-AI' },
    solucion: { si: 'Con solución', no: 'Sin solución' }
  };
  const st = {};
  let examenes;

  function leerUrl() {
    const q = new URLSearchParams(location.search);
    [...DONDE, ...FILTROS].forEach(k => { st[k] = q.get(k) || ''; });
  }

  Promise.all(['/examenes/examenes.json', '/asignaturas/planes.json'].map(u => fetch(u).then(r => r.json())))
    .then(([b, p]) => {
      const tits = {};
      b.universidades.forEach(u => u.escuelas.forEach(e => e.titulaciones.forEach(id => {
        const plan = p.titulaciones.find(t => t.id === id);
        tits[id] = { u, e, plan };
      })));
      examenes = b.examenes.map(x => {
        const { u, e, plan } = tits[x.titulacion];
        const a = plan.asignaturas.find(y => y.slug === x.asignatura);
        return {
          ...x, universidad: u.id, escuela: e.id, solucion: x.solucion ? 'si' : 'no',
          nombre: { universidad: u.nombre, escuela: e.nombre, titulacion: plan.nombre, asignatura: a.nombre }
        };
      });
      leerUrl();
      pintar();
      document.getElementById('exa-mas').open = FILTROS.some(k => st[k]);
    })
    .catch(() => { lista.innerHTML = '<p class="bib__vacio">No se ha podido cargar el listado. Recarga la página.</p>'; });

  const etiqueta = (k, x) => x.nombre[k] || (NOMBRE[k] && NOMBRE[k][x[k]]) || mayus(String(x[k]));
  const pasa = (x, claves) => claves.every(k => !st[k] || String(x[k]) === st[k]);

  function pintar() {
    // Cada nivel de «dónde» solo ofrece lo que cuelga del anterior; un valor que ya no existe se descarta.
    DONDE.forEach((k, i) => opciones(k, examenes.filter(x => pasa(x, DONDE.slice(0, i)))));
    FILTROS.forEach(k => opciones(k, examenes.filter(x => pasa(x, DONDE))));

    const p = new URLSearchParams([...DONDE, ...FILTROS].filter(k => st[k]).map(k => [k, st[k]]));
    history.replaceState(null, '', location.pathname + (p.size ? '?' + p : '') + location.hash);

    const res = examenes.filter(x => pasa(x, [...DONDE, ...FILTROS]));
    document.getElementById('exa-cuenta').textContent = `${res.length} ${res.length === 1 ? 'examen' : 'exámenes'}`;
    document.getElementById('exa-titulo').textContent = st.asignatura ? examenes.find(x => pasa(x, DONDE)).nombre.asignatura : 'Asignaturas';
    if (!res.length) lista.innerHTML = '<p class="bib__vacio">Ningún examen coincide con los filtros.</p>';
    else lista.innerHTML = st.asignatura ? filas(res) : asignaturas(res);
  }

  function opciones(k, xs) {
    const m = new Map(xs.filter(x => x[k] != null).map(x => [String(x[k]), etiqueta(k, x)]));
    if (!m.has(st[k])) st[k] = '';
    const ord = [...m].sort((a, b) => k === 'anio' ? b[0] - a[0] : a[1].localeCompare(b[1], 'es'));
    form.elements[k].innerHTML = [['', TODO[k]], ...ord].map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
    form.elements[k].value = st[k];
  }

  function asignaturas(xs) {
    const g = new Map();
    xs.forEach(x => { const id = x.titulacion + '/' + x.asignatura; g.set(id, [...(g.get(id) || []), x]); });
    const orden = [...g.values()].sort((a, b) => a[0].nombre.asignatura.localeCompare(b[0].nombre.asignatura, 'es'));
    return `<div class="secs">${orden.map(([x, ...r]) => {
      const p = new URLSearchParams(location.search);
      p.set('titulacion', x.titulacion);
      p.set('asignatura', x.asignatura);
      return `<div class="sec"><a class="sec__fila exa__asig" href="?${esc(p)}" data-tit="${esc(x.titulacion)}" data-asig="${esc(x.asignatura)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6ZM9 12h7M9 16h7M9 8h3"/></svg><b>${esc(x.nombre.asignatura)}</b><small>${r.length + 1} ${r.length ? 'exámenes' : 'examen'}</small></a></div>`;
    }).join('')}</div>`;
  }

  function filas(xs) {
    return xs.map(x => {
      const tags = [NOMBRE.tipo[x.tipo], x.convocatoria ? `${mayus(x.convocatoria)} ${x.anio}` : x.anio, x.nivel && `Nivel ${x.nivel}`, NOMBRE.solucion[x.solucion]].filter(Boolean);
      return `<a class="bib__fila exa__fila" href="/${esc(x.ruta)}" target="_blank" rel="noopener"><span class="bib__nom"><b>${esc(x.titulo)}</b><span class="bib__tags"><span class="tag exa__${esc(x.origen)}">${esc(NOMBRE.origen[x.origen])}</span>${tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</span></span><span class="bib__n">PDF, ${esc(x.paginas)} págs.</span></a>`;
    }).join('');
  }

  form.addEventListener('change', e => { st[e.target.name] = e.target.value; pintar(); });
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('reset', e => { e.preventDefault(); Object.keys(st).forEach(k => { st[k] = ''; }); pintar(); });
  lista.addEventListener('click', e => {
    const c = e.target.closest('.exa__asig');
    if (!c || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    history.pushState(null, '', location.href);
    st.titulacion = c.dataset.tit;
    st.asignatura = c.dataset.asig;
    pintar();
    form.elements.asignatura.focus({ preventScroll: true });
  });
  addEventListener('popstate', () => { if (examenes) { leerUrl(); pintar(); } });
})();
