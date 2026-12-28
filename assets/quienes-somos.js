/* Quiénes somos: diagrama de quién hace qué y las cuatro reglas, que no se pueden apagar. */
(function () {
  const red = document.querySelector('.red');
  if (!red) return;
  document.documentElement.classList.add('js');
  const nodos = red.querySelectorAll('.nodo'), fichas = document.querySelectorAll('.actores article');
  function elige(a) {
    red.dataset.activo = a;
    nodos.forEach(n => n.setAttribute('aria-pressed', n.dataset.actor === a));
    fichas.forEach(f => f.classList.toggle('activa', f.dataset.actor === a));
  }
  nodos.forEach(n => n.addEventListener('click', () => elige(n.dataset.actor)));
  elige('est');

  const msg = document.getElementById('reg-msg');
  msg.textContent = 'Intenta apagar alguna.';
  document.querySelectorAll('.reglas__lista li').forEach(li => {
    const regla = li.querySelector('h3').textContent, b = document.createElement('button');
    b.type = 'button';
    b.className = 'interruptor';
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-checked', 'true');
    b.setAttribute('aria-label', regla);
    b.addEventListener('click', () => {
      b.setAttribute('aria-checked', 'false');
      setTimeout(() => {
        b.setAttribute('aria-checked', 'true');
        msg.textContent = `«${regla}» no se puede apagar.`;
      }, 450);
    });
    li.append(b);
  });
})();
