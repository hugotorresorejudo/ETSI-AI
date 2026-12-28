/* Propósito: dos maneras de usar la IA. Al cambiar de una a otra, cambia el color de la cabecera. */
(function () {
  const giro = document.querySelector('.giro');
  if (!giro) return;
  document.documentElement.classList.add('js');
  const modos = giro.querySelectorAll('button');
  function pon(modo) {
    giro.dataset.modo = modo;
    modos.forEach(b => b.setAttribute('aria-pressed', b.dataset.modo === modo));
  }
  modos.forEach(b => b.addEventListener('click', () => pon(b.dataset.modo)));
  pon('copiar');
})();
