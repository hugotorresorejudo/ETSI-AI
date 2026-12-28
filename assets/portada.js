/* Portada: recorre un ejercicio por los cuatro pasos del Lab. En la revisión, el visitante busca el error. */
(function () {
  const mesa = document.querySelector('.mesa');
  if (!mesa) return;
  document.documentElement.classList.add('js');
  const lista = document.querySelector('.pasos'), pasos = [...lista.children];
  const lineas = [...mesa.querySelectorAll('.linea')];
  const sello = mesa.querySelector('.hoja__sello'), ahorro = document.getElementById('ahorro');
  const msg = document.getElementById('mesa-msg'), sig = document.getElementById('mesa-sig');
  const PASOS = [
    ['Temario', 'Estos son los temas de clase de los que sale el ejercicio.'],
    ['Borrador', 'La IA propone el enunciado y la solución. Todavía no se publica.'],
    ['En revisión', 'Hay un resultado mal. ¿Cuál es? Tócalo.'],
    ['Publicado', 'Corregido y en la web, abierto a todos.']
  ];
  let paso;

  function resolver(si) {
    mesa.classList.toggle('resuelto', si);
    ahorro.textContent = si ? '9 €' : '90 €';
    lineas.forEach(l => {
      l.disabled = si || paso !== 3;
      l.classList.toggle('bien', si && paso === 3 && 'error' in l.dataset);
    });
  }

  function ir(n) {
    paso = n;
    mesa.dataset.paso = n;
    pasos.forEach((li, i) => {
      li.classList.toggle('hecho', i < n - 1);
      if (i === n - 1) li.firstElementChild.setAttribute('aria-current', 'step');
      else li.firstElementChild.removeAttribute('aria-current');
    });
    lista.classList.toggle('vuelta', n === 4);
    [sello.textContent, msg.textContent] = PASOS[n - 1];
    sig.textContent = n === 4 ? 'Repetir' : 'Siguiente';
    resolver(n === 4);
  }

  pasos.forEach((li, i) => li.firstElementChild.addEventListener('click', () => ir(i + 1)));
  sig.addEventListener('click', () => ir(paso % 4 + 1));
  lineas.forEach(l => l.addEventListener('click', () => {
    if (!('error' in l.dataset)) { msg.textContent = 'Esa cuenta está bien. Prueba con otra.'; return; }
    resolver(true);
    sello.textContent = 'Corregido';
    msg.textContent = 'Eso es: 60 × 0,15 son 9 €, no 90 €. Por eso revisamos todo lo que hace la IA.';
    sig.focus({ preventScroll: true });
  }));
  sig.hidden = false;
  ir(1);
})();
