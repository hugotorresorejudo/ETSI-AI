/* Metodología: compara borrador y versión publicada; después, el visitante hace de revisor y decide si cada recurso de ejemplo se publica. */
(function () {
  const caja = document.querySelector('.compara__caja');
  if (caja) {
    const asa = caja.querySelector('input');
    asa.hidden = false;
    asa.addEventListener('input', () => caja.style.setProperty('--x', asa.value + '%'));
  }

  const pie = document.querySelector('.juego__pie');
  if (!pie) return;
  /* falla: control que no pasa, o null si se puede publicar */
  const CASOS = [
    { tit: 'Consumo de una bomba', txt: 'Una bomba de 2 kW funciona 3 horas. ¿Qué energía consume?', res: '2 kW × 3 h = 6 kW', fuente: 'Tema 1, potencia y energía', propia: 'Propia', ia: 'Hecho con IA y revisado', falla: 'cifras', msg: 'La energía se mide en kWh: son 6 kWh, no 6 kW.' },
    { tit: 'Energía de un aerogenerador', txt: 'Un aerogenerador de 2 MW trabaja 3 horas a plena potencia. ¿Cuánta energía produce?', res: '2 MW × 3 h = 6 MWh', fuente: 'Tema 4, energía eólica', propia: 'Propia', ia: 'Hecho con IA y revisado', falla: null, msg: 'Pasa los cuatro controles.' },
    { tit: 'Coste de la electricidad', txt: '¿Cuánto cuestan 100 kWh en una vivienda?', res: '100 kWh × 0,15 €/kWh = 15 €', fuente: 'Sin indicar', propia: 'Propia', ia: 'Hecho con IA y revisado', falla: 'fuente', msg: 'La cuenta está bien, pero no sabemos de dónde sale el precio.' },
    { tit: 'Qué es el factor de potencia', txt: 'Relación entre la potencia activa y la aparente.', res: 'fp = P / S', fuente: 'Tema 2, corriente alterna', propia: 'Copiada de una diapositiva', ia: 'No se ha usado', falla: 'propia', msg: 'Está copiado. Hay que escribirlo de nuevo.' },
    { tit: 'Audio de repaso', txt: 'Resumen del tema de baterías con voz sintética.', res: '6 minutos', fuente: 'Tema 3, baterías', propia: 'Propia', ia: 'Sin indicar', falla: 'ia', msg: 'La voz es de una IA y no lo dice.' }
  ];
  const $ = id => document.getElementById(id);
  const sig = $('j-sig'), sello = $('j-sello'), hoja = document.querySelector('.juego .hoja');
  const decide = pie.querySelectorAll('[data-v]'), controles = document.querySelectorAll('.controles li');
  let n, aciertos;

  function marca(falla, visto) {
    controles.forEach(c => {
      c.classList.toggle('mal', visto && c.dataset.c === falla);
      c.classList.toggle('bien', visto && c.dataset.c !== falla);
    });
  }
  function muestra(i) {
    n = i;
    const c = CASOS[i];
    for (const k of ['tit', 'txt', 'res', 'fuente', 'propia', 'ia']) $('j-' + k).textContent = c[k];
    sello.textContent = 'Ejemplo';
    hoja.dataset.v = '';
    $('j-msg').textContent = '¿Se publica o se devuelve?';
    $('j-n').textContent = `${i + 1} de ${CASOS.length}`;
    decide.forEach(b => { b.hidden = false; });
    sig.hidden = true;
    marca(null, false);
  }
  function empieza() { aciertos = 0; muestra(0); }

  decide.forEach(b => b.addEventListener('click', () => {
    const c = CASOS[n], bien = (b.dataset.v === 'si') === !c.falla, fin = n === CASOS.length - 1;
    if (bien) aciertos++;
    sello.textContent = c.falla ? 'Devuelto' : 'Publicado';
    hoja.dataset.v = c.falla ? 'no' : 'si';
    $('j-msg').textContent = `${bien ? 'Eso es.' : 'No.'} ${c.msg}${fin ? ` Has acertado ${aciertos} de ${CASOS.length}.` : ''}`;
    marca(c.falla, true);
    decide.forEach(x => { x.hidden = true; });
    sig.hidden = false;
    sig.textContent = fin ? 'Repetir' : 'Siguiente';
    sig.focus({ preventScroll: true });
  }));
  sig.addEventListener('click', () => {
    if (n === CASOS.length - 1) empieza(); else muestra(n + 1);
    decide[0].focus({ preventScroll: true });
  });
  pie.hidden = false;
  empieza();
})();
