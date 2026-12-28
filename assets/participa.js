/* Participa: monta el mensaje según el perfil y lo abre en el correo. No envía ni guarda nada. */
(function () {
  const form = document.getElementById('monta');
  if (!form) return;
  document.documentElement.classList.add('js');
  const $ = id => document.getElementById(id);
  const grupos = form.querySelectorAll('[data-de]'), nota = $('c-nota'), avisoNota = nota.textContent;
  const QUIERO = {
    'Apuntes y ejercicios': 'hacer apuntes y ejercicios', 'Simulaciones': 'programar simulaciones',
    'Prompts y skills de IA': 'crear prompts y skills de IA', 'Comunicación y eventos': 'ayudar con comunicación y eventos',
    'Probar una idea en clase': 'probar una idea con IA en clase', 'Revisar material de mi asignatura': 'revisar material de mi asignatura',
    'Dar una charla': 'dar una charla'
  };

  function pinta() {
    const d = new FormData(form), perfil = d.get('perfil'), que = d.get(perfil);
    const nombre = d.get('nombre').trim(), donde = d.get('donde').trim();
    grupos.forEach(g => { g.hidden = g.dataset.de !== perfil; });
    const quien = perfil === 'profesor' ? `Doy clase${donde ? ` de ${donde}` : ''}` : `Estudio${donde ? ` ${donde}` : ' ingeniería'}`;
    const asunto = `${perfil === 'profesor' ? 'Profesor' : 'Estudiante'} | ${que}`;
    const texto = `Hola, Hugo:\n\n${nombre ? `Soy ${nombre}. ` : ''}${quien} y me gustaría ${QUIERO[que]} en ETSI-AI Open Lab.\n\n¿Por dónde empiezo?${nombre ? `\n\n${nombre}` : ''}`;
    $('c-asunto').textContent = asunto;
    $('c-texto').textContent = texto;
    $('c-mail').href = `mailto:htorresorejudo@gmail.com?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(texto.replace(/\n/g, '\r\n'))}`;
    $('d-nombre').textContent = nombre || 'Tu nombre';
    $('d-que').textContent = que;
    nota.textContent = avisoNota;
  }
  function perfil(p) { form.elements.perfil.value = p; pinta(); }

  form.addEventListener('input', pinta);
  form.addEventListener('submit', e => e.preventDefault());
  document.querySelectorAll('a[data-perfil]').forEach(a => a.addEventListener('click', () => perfil(a.dataset.perfil)));
  $('c-copia').hidden = false;
  $('c-copia').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('c-texto').textContent);
      nota.textContent = 'Copiado. Pégalo donde quieras.';
    } catch { nota.textContent = 'No se ha podido copiar. Selecciona el texto a mano.'; }
  });
  if (location.hash === '#profesores') perfil('profesor'); else pinta();
})();
