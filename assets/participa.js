/* Participa: la frase con huecos se convierte en un mensaje y se abre en el correo. No envía ni guarda nada. */
(function () {
  const form = document.getElementById('monta');
  if (!form) return;
  const $ = id => document.getElementById(id);
  const campo = form.elements, nota = $('c-nota'), avisoNota = nota.textContent;
  let texto;

  function pinta() {
    const profe = campo.perfil.value === 'profesor', que = campo[campo.perfil.value].value;
    const nombre = campo.nombre.value.trim(), donde = campo.donde.value.trim();
    form.querySelectorAll('[data-de]').forEach(s => { s.hidden = s.dataset.de !== campo.perfil.value; });
    $('m-verbo').textContent = profe ? 'Doy clase de' : 'Estudio';
    campo.donde.placeholder = profe ? 'tu asignatura' : 'tu titulación';
    texto = `Hola, Hugo:\n\nSoy ${campo.perfil.value}${nombre ? `, me llamo ${nombre}` : ''} y me gustaría ${que} en ETSI-AI Open Lab.${donde ? ` ${$('m-verbo').textContent} ${donde}.` : ''}\n\n¿Por dónde empiezo?`;
    $('c-mail').href = `mailto:htorresorejudo@gmail.com?subject=${encodeURIComponent('Quiero participar en el Lab')}&body=${encodeURIComponent(texto.replace(/\n/g, '\r\n'))}`;
    $('d-nombre').textContent = nombre || 'Tu nombre';
    $('d-que').textContent = que[0].toUpperCase() + que.slice(1);
    nota.textContent = avisoNota;
  }

  form.addEventListener('input', pinta);
  form.addEventListener('submit', e => e.preventDefault());
  $('c-copia').hidden = false;
  $('c-copia').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(texto);
      nota.textContent = 'Copiado. Pégalo donde quieras.';
    } catch { nota.textContent = 'No se ha podido copiar. Usa el botón de correo.'; }
  });
  if (location.hash === '#profesores') campo.perfil.value = 'profesor';
  pinta();
})();
