/* Quiénes somos: quién hace qué (crece el círculo que tocas) y las cuatro reglas, que no se pueden apagar. */
(function () {
  const trio = document.querySelector('.trio');
  if (!trio) return;
  document.documentElement.classList.add('js');
  const fichas = trio.querySelectorAll('article');
  function elige(ficha) {
    fichas.forEach(f => {
      f.classList.toggle('activa', f === ficha);
      f.querySelector('button').setAttribute('aria-expanded', f === ficha);
    });
  }
  fichas.forEach(f => f.querySelector('button').addEventListener('click', () => elige(f)));
  elige(fichas[0]);

  const msg = document.getElementById('reg-msg');
  msg.textContent = 'Intenta apagar alguna.';
  document.querySelectorAll('.ajustes li').forEach(li => {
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
