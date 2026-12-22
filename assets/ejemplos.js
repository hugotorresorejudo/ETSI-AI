/* "Qué vas a encontrar": reproduce los clips mudos de uno en uno entre los que se ven en pantalla.
   Al pasar el ratón o enfocar una tarjeta se reproduce la suya. Con movimiento reducido no arrancan solos. */
(function () {
  const caja = document.getElementById('ejemplos'), boton = document.getElementById('ejemplos-pausa');
  if (!caja || !boton || !('IntersectionObserver' in window)) return;
  const videos = [...caja.querySelectorAll('video')], vistos = new Set();
  let activo = null, fijo = null, encendido = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  function poner(v) {
    if (activo && activo !== v) { activo.pause(); activo.closest('.ej').classList.remove('ej--on'); }
    activo = v;
    if (!v) return;
    v.closest('.ej').classList.add('ej--on');
    v.play().catch(() => {}); // el navegador puede bloquearlo (ahorro de batería): queda la imagen fija
  }
  function siguiente() {
    if (!encendido || document.hidden) return poner(null);
    if (fijo) return poner(fijo);
    const lista = videos.filter(v => vistos.has(v));
    poner(lista.length ? lista[(lista.indexOf(activo) + 1) % lista.length] : null);
  }
  function rotulo() { boton.textContent = encendido ? 'Pausar vídeos' : 'Reproducir vídeos'; }

  const io = new IntersectionObserver(es => {
    es.forEach(e => vistos[e.isIntersecting ? 'add' : 'delete'](e.target));
    if (!activo || (!vistos.has(activo) && activo !== fijo)) siguiente();
  }, { threshold: .8 });
  videos.forEach(v => {
    const t = v.closest('.ej');
    io.observe(v);
    v.addEventListener('ended', siguiente);
    const entra = () => { fijo = v; if (encendido) poner(v); }, sale = () => { if (fijo === v) fijo = null; };
    t.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') entra(); });
    t.addEventListener('pointerleave', sale);
    t.addEventListener('focusin', entra);
    t.addEventListener('focusout', sale);
  });
  document.addEventListener('visibilitychange', siguiente);
  boton.addEventListener('click', () => { encendido = !encendido; rotulo(); siguiente(); });
  rotulo(); boton.hidden = false;
})();
