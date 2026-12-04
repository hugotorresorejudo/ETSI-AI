// Anfitrión de misión (#/mision/<id>?fase=lab|reto|correccion&s=<semilla>&modo=): laboratorio, reto sin señal en vivo y corrección.
import { h, estrellas as pintarEstrellas } from './screens/comun.js';
import { rellenar, cargarEjercicios, datosNivel } from './content.js';
import { nuevaSemilla } from './engine/rng.js';
import { fmt } from './engine/num.js';
import { corregirSub } from './engine/ejercicios.js';
import { MISIONES, misionPorId, generarReto } from './engine/misiones.js';
import { CIRCUITOS } from './engine/circuitos.js';
import { circuitoASvg } from './ui/CircuitSVG.js';
import { registrarIntento } from './state.js';
import { estrellasEjercicio, renderTex } from './exam-view.js';
import { montarMarco } from './ui/Marco.js';
import { mentora } from './ui/Mentora.js';
import { montarRespuestas } from './ui/Respuestas.js';
import { pintarCorreccion } from './ui/Correccion.js';
import { abrirVistaImprimible, urlPdfReto } from './ui/PrintView.js';
import * as rng from './engine/rng.js';
import * as num from './engine/num.js';
import * as complex from './engine/complex.js';
import * as almacenamiento from './engine/almacenamiento.js';
import * as panel from './engine/panel.js';
import * as armonicos from './engine/armonicos.js';
import * as inversor from './engine/inversor.js';
import * as ejercicios from './engine/ejercicios.js';

export const motor = { rng, num, complex, almacenamiento, panel, armonicos, inversor, ejercicios };

const T = {
  inicio: 'Mapa', mision: 'Misión', semilla: 'Semilla', pistas: 'Pistas', guia: 'Guía de teoría',
  guiaNota: 'Estas guías están fuera de la ventana: léelas antes, no te corrigen.',
  pistaCab: 'Pistas', pistaTit: ['Orientación', 'Fórmula', 'Primer paso'], pista: 'Pista', cuesta: 'Cuesta estrellas',
  valoracion: 'Valoración', val: ['Sin pistas: 3 estrellas', '1 pista: 2 estrellas', 'Más: 1 estrella'],
  lab: 'Laboratorio', irReto: 'Ir al reto', enviar: 'Enviar respuestas', enviarNota: 'Sin corrección en vivo: revisa el esquema y envía cuando estés seguro.',
  circuito: 'Circuito', perfil: 'Perfil de potencia', pasos: 'respuestas', correccion: 'Corrección',
  otra: 'Otra variante', mapa: 'Volver al mapa', siguiente: 'Siguiente misión', noExiste: 'No encontramos esta misión.',
  verPapel: 'Ver este reto en papel (PDF)', descargar: 'Descargar mi variante en PDF',
  xp: 'XP ganada', rango: 'Rango', insignia: 'Insignia nueva', modo: 'Modo: 0 = corriente, 1 = tensión', intento: 'Intento ya contado para esta semilla.',
};

export const estrellasMision = ({ pistas, resolucion = false, nota }) => estrellasEjercicio({ nota, puntos: 1, pistas, resolucion });

// Corrige el envío (cajas vacías incluidas: nota 0) y resume lo que hay que registrar.
export const envioVacio = (dados) => !dados || Object.keys(dados).length === 0;

export function corregirEnvio(ej, ids, respuestas, pistas) {
  const resultado = corregirSub(ej, ids, respuestas || {});
  const erroresIds = [...new Set(Object.values(resultado.pasos).map((p) => p.errorId).filter(Boolean))];
  return { resultado, nota: resultado.nota, estrellas: estrellasMision({ pistas, nota: resultado.nota }), erroresIds };
}

// Un intento por semilla en el diario: reenviar la misma semilla no suma intentos ni XP.
const CLAVE_ENVIOS = 'etsiai.geee-pec2.v2.envios';
let enviados = null;
function cargarEnvios() {
  if (enviados) return enviados;
  try { enviados = new Set(JSON.parse(globalThis.localStorage.getItem(CLAVE_ENVIOS)) || []); } catch { enviados = new Set(); }
  return enviados;
}
export function registrarEnvio({ id, seed, estrellas, nota, erroresIds }) {
  const s = cargarEnvios(), k = `${id}:${seed}`;
  if (s.has(k)) return null;
  s.add(k);
  try { globalThis.localStorage.setItem(CLAVE_ENVIOS, JSON.stringify([...s].slice(-500))); } catch { /* solo memoria */ }
  return registrarIntento({ id, estrellas, nota, erroresIds });
}

let cacheUi = null;
function cargarComponentes() {
  cacheUi ||= Promise.all(['CurvePlot', 'CellGrid', 'Timeline', 'Phasor', 'Spectrum', 'Waveform', 'ProximityMeter']
    .map((n) => import(`./ui/${n}.js`).then((m) => [n, m[n]]))).then(async (l) => ({ ...Object.fromEntries(l), svg: await import('./ui/svg.js') }));
  return cacheUi;
}

// Los exámenes sin banco propio reutilizan el de su zona.
const ARCHIVO_LAB = { '1.6': '1.5', '2.6': '2.5', '3.5': '3.4' };

function perfilPotencia(modos) {
  const tot = modos.reduce((s, m) => s + m.t, 0), pmax = Math.max(...modos.map((m) => m.P)) || 1;
  let x = 44, barras = '', marcas = '';
  for (const m of modos) {
    const w = 236 * m.t / tot, alto = 102 * m.P / pmax;
    barras += `<rect x="${x.toFixed(1)}" y="${(132 - alto).toFixed(1)}" width="${w.toFixed(1)}" height="${alto.toFixed(1)}" fill="${m === modos[0] ? '#00A8E8' : '#0B2545'}" stroke="#fff"/>`;
    marcas += `<text x="${(x + w / 2).toFixed(1)}" y="${(126 - alto).toFixed(1)}" font-size="11" text-anchor="middle" fill="#4F6279">${fmt(m.P)}</text>`;
    x += w;
  }
  return `<svg viewBox="0 0 300 170" role="img" aria-label="Perfil de potencia P(t) en un ciclo de ${fmt(tot)} s"><path d="M44 14v118h236" stroke="#0B2545" stroke-width="1.5" fill="none"/>${barras}${marcas}<g fill="#4F6279" font-size="11"><text x="6" y="18">P (W)</text><text x="40" y="148">0</text><text x="${x - 8}" y="148">${fmt(tot)}</text><text x="244" y="164">t (s)</text></g></svg>`;
}

export function montarMision(cont, { id, fase, semilla, modo = 'campana', textos = {}, niveles = {}, ir }) {
  const m = misionPorId(id);
  if (!m) {
    cont.append(h('section', { class: 'pantalla pantalla--clara' }, h('div', { class: 'pantalla__in' },
      h('h1', { class: 'titular titular--claro' }, T.noExiste), h('div', { class: 'acciones' }, h('a', { class: 'btn', href: '#/mapa' }, T.mapa)))));
    return { destruir() {} };
  }
  let vivo = true, lab = null, meter = null, pistasVistas = 0, enviado = false;
  const seed = semilla;
  const d = textos.misiones?.[id] || {}, mt = textos.mentora || { frases: {} }, fr = mt.frases || {};
  const { ej, pasos: ids } = generarReto(id, seed);
  const params = { param: ej.params };
  const ejTextos = { current: null };
  const zona = mt.titulo?.[m.bloque] || '';
  const enlace = (f, s = seed) => `#/mision/${id}?fase=${f}&s=${s}&modo=${modo}`;

  const pasoDef = ids.map((pid, i) => {
    const p = ej.pasos.find((x) => x.id === pid);
    const base = ejTextos.current?.pasos?.[pid]?.etiqueta || pid;
    return { id: pid, etiqueta: `${String.fromCharCode(97 + i)}) ${base}${pid === 'modo' ? ` (${T.modo})` : ''}`, unidad: p.unidad, tipo: p.tipo === 'fasor' ? 'fasor' : p.tipo === 'int' ? 'int' : 'num' };
  });

  // Guía de teoría desplegable sobre la ventana de juego para liberar ancho útil al simulador.
  const guiaCuerpo = h('div', { class: 'mision-guia-cuerpo' }, h('div', { class: 'mision-concepto' }, d.concepto || ''));
  const ficha = datosNivel(niveles, id)?.ficha;
  for (const f of ficha?.formulas || []) { const e = h('div', { class: 'teoria__formula' }); try { renderTex(e, f, true); } catch { e.textContent = f; } guiaCuerpo.append(e); }
  guiaCuerpo.append(h('p', { class: 'nota' }, T.guiaNota));
  const guiaToggle = h('details', { class: 'mision-guia-toggle' },
    h('summary', null, `${T.guia} y fórmulas de la misión ${id}`),
    guiaCuerpo);

  const lateral = h('div', { class: 'mision-lateral' });
  const juego = h('div', { class: 'mision-juego' });
  const semillaLbl = h('span', { class: 'nota' }, `${T.semilla} ${seed}`);
  const tabsNav = h('nav', { class: 'mision-tabs', 'aria-label': 'Fases de la misión' },
    h('a', { class: `mision-tab${fase === 'lab' ? ' mision-tab--on' : ''}`, href: enlace('lab') }, '1. Laboratorio interactivo'),
    h('a', { class: `mision-tab${fase !== 'lab' ? ' mision-tab--on' : ''}`, href: enlace('reto') }, '2. Reto de examen'));
  const top = h('div', { class: 'mision-top' },
    h('div', { class: 'mision-top__izq' },
      h('a', { class: 'btn btn--ghost btn--chico', href: `#/mapa?modo=${modo}` }, T.mapa),
      h('span', { class: 'mapa__marca' }, `${zona} | ${T.mision} ${id}`)),
    tabsNav,
    semillaLbl);
  const marco = montarMarco(h('div'), { titulo: d.titulo || m.titulo, paso: '', guia: null, lateral, juego });
  const raiz = h('section', { class: 'pantalla pantalla--clara pantalla--mision' }, top);
  // montarMarco añade al contenedor que se le da: movemos el marco y ponemos la guía desplegable encima de la ventana.
  const contMarco = marco.juego.closest('.marco');
  const ventanaEl = contMarco.querySelector('.marco-ventana');
  ventanaEl.before(guiaToggle);
  raiz.append(contMarco);
  cont.append(raiz);

  const svgEn = (html) => { const f = h('div', { class: 'corr-fig' }); f.innerHTML = html; return f; }; // html: SVG generado solo con números
  const figura = (titulo, html) => h('div', { class: 'corr-tarjeta-fig' }, h('div', { class: 'corr-tit' }, titulo), svgEn(html));
  const circuito = () => (CIRCUITOS[m.circuito] ? CIRCUITOS[m.circuito](ej.params) : null);
  const grafica = () => (ej.params.modosLista ? perfilPotencia(ej.params.modosLista) : null);

  // ---------- Laboratorio ----------
  function pintarLab() {
    marco.setPaso(T.lab);
    lateral.replaceChildren(
      h('div', { class: 'etq-mini' }, d.laboratorio?.titulo || T.lab),
      h('p', null, d.laboratorio?.que || ''),
      h('div', { class: 'acciones' },
        h('a', { class: 'btn btn--sky', href: enlace('reto') }, T.irReto),
        h('a', { class: 'btn btn--ghost', href: enlace('lab', nuevaSemilla()) }, 'Nueva variante')));

    const badge = h('span', { class: 'lab-hud__badge' }, 'Ajusta los controles para acercarte al objetivo');
    const meterEl = h('div', { class: 'medidor' });
    const btnRetoHud = h('a', { class: 'btn btn--sky', href: enlace('reto') }, 'Ir al reto con esta semilla ->');
    const hud = h('div', { class: 'lab-hud' },
      h('div', { class: 'lab-hud__head' }, h('span', { class: 'etq-mini' }, 'Medidor de objetivo en vivo'), badge),
      meterEl,
      h('div', { class: 'acciones lab-hud__acciones' },
        btnRetoHud,
        h('a', { class: 'btn btn--ghost', href: enlace('lab', nuevaSemilla()) }, 'Otra variante')));

    const zonaLab = h('div', { class: 'mision-lab' });
    juego.replaceChildren(hud, zonaLab);
    if (!m.lab) { zonaLab.append(h('p', { class: 'nota' }, d.laboratorio?.que || '')); return; }
    cargarComponentes().then(async (ui) => {
      if (!vivo) return;
      if (ui.ProximityMeter) meter = ui.ProximityMeter(meterEl, { dist01: 1 });
      const mod = await import(`./levels/${ARCHIVO_LAB[id] || id}.js`);
      if (!vivo) return;
      const actualizarObjetivo = (dist) => {
        const val = Number.isFinite(dist) ? Math.max(0, Math.min(1, dist)) : 1;
        meter?.actualizar({ dist01: val });
        const conseguido = val <= 0.02;
        const cerca = !conseguido && val <= 0.35;
        hud.classList.toggle('lab-hud--ok', conseguido);
        hud.classList.toggle('lab-hud--near', cerca);
        badge.textContent = conseguido
          ? 'Objetivo físico conseguido: pasa al reto cuando quieras'
          : cerca
            ? 'Cerca del objetivo: afina el ajuste'
            : 'Ajusta los controles para acercarte al objetivo';
      };
      const inst = await mod.montarLab(zonaLab, {
        seed,
        motor,
        ui,
        textos: datosNivel(niveles, id) || {},
        onObjetivo: actualizarObjetivo,
        onCompletar() { actualizarObjetivo(0); },
        setParams() {}
      });
      if (vivo) lab = inst; else inst?.destruir?.();
    }).catch((err) => { console.warn('[geee-pec2] laboratorio no disponible:', err && err.message); zonaLab.replaceChildren(h('p', { class: 'nota' }, d.laboratorio?.que || '')); });
  }

  // ---------- Reto ----------
  const botonesPdf = () => h('div', { class: 'acciones' },
    h('a', { class: 'btn btn--ghost', href: urlPdfReto(id), target: '_blank', rel: 'noopener' }, T.verPapel),
    h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => abrirVistaImprimible({ id, semilla: seed }) }, T.descargar));

  function pintarPistas(bloqueado) {
    const lista = d.pistas || [];
    lateral.replaceChildren(
      h('a', { class: 'btn btn--ghost', href: enlace('lab') }, 'Abrir simulador de apoyo'),
      h('div', { class: 'etq-mini' }, T.pistaCab), ...lista.map((txt, i) => {
      const abierta = i < pistasVistas;
      if (abierta) return h('div', { class: 'mision-pista mision-pista--abierta' }, h('b', null, `${T.pista} ${i + 1} | ${T.pistaTit[i]}`), h('br'), rellenar(txt, params));
      const puede = !bloqueado && i === pistasVistas;
      return h('button', { type: 'button', class: 'mision-pista', disabled: !puede, onclick: () => { pistasVistas++; pintarPistas(false); semillaLbl.textContent = `${T.semilla} ${seed} | ${T.pistas} ${pistasVistas}/3`; } },
        `${T.pista} ${i + 1} | ${T.pistaTit[i]}`);
    }), h('div', { class: 'etq-mini' }, T.valoracion), h('div', { class: 'nota' }, T.val.join('. ') + '.'));
  }

  function pintarReto() {
    marco.setPaso(`${ids.length} ${T.pasos}`);
    pintarPistas(false);
    const enun = (!m.esExamen && d.enunciado) || textos.ejercicios?.enunciados?.[ej.variante];
    const cir = circuito(), gra = grafica();
    const figuras = h('div', { class: 'corr-figuras' }, cir ? figura(T.circuito, circuitoASvg(cir)) : null, gra ? figura(T.perfil, gra) : null);
    const zonaResp = h('div');
    const resp = montarRespuestas(zonaResp, pasoDef);
    const enviar = h('button', { type: 'button', class: 'btn', onclick: () => enviarRespuestas(resp, enviar) }, T.enviar);
    juego.append(mentora('explica', rellenar(enun || '', params)), figuras, zonaResp,
      h('div', { class: 'mision-enviar' }, h('span', { class: 'nota' }, T.enviarNota), enviar), botonesPdf());
  }

  function enviarRespuestas(resp, boton) {
    if (enviado) return;
    const dados = resp.leer();
    if (envioVacio(dados)) { // sin cajas rellenas no hay intento: ni semilla gastada ni solución
      let av = juego.querySelector('.mision-vacio');
      if (!av) { av = h('div', { class: 'mentora-globo mision-vacio', role: 'alert' }); boton.parentElement.before(av); }
      av.textContent = fr.alEnviarVacio || '';
      return;
    }
    enviado = true; boton.disabled = true; resp.bloquear();
    const r = corregirEnvio(ej, ids, dados, pistasVistas);
    const reg = registrarEnvio({ id, seed, estrellas: r.estrellas, nota: r.nota, erroresIds: r.erroresIds });
    history.replaceState(null, '', enlace('correccion'));
    juego.replaceChildren(); marco.setPaso(T.correccion); pintarPistas(true);
    const ex = textos.ejercicios || {};
    const vals = Object.fromEntries(ej.pasos.map((p) => [p.id, p.valor]));
    const resolucion = Object.fromEntries(ids.map((pid) => [pid, rellenar(ex.pasos?.[pid]?.explicacion, { param: ej.params, paso: vals })]));
    const nombres = textos.ui?.diario?.errores_ids || {};
    const estados = Object.values(r.resultado.pasos);
    const fallos = estados.filter((p) => p.estado !== 'ok');
    const conArrastre = estados.some((p) => p.arrastre);
    let msg;
    if (!fallos.length) msg = conArrastre ? fr.tras?.soloArrastre : fr.tras?.todoOk;
    else msg = (r.erroresIds[0] && fr.porError?.[r.erroresIds[0]]) || fr.tras?.conFallos;
    pintarCorreccion(juego, {
      pasos: pasoDef, resultado: r.resultado, respuestas: dados, circuito: circuito(), grafica: grafica() && svgEn(grafica()),
      textos: { resolucion, errores: Object.fromEntries(r.erroresIds.map((e) => [e, nombres[e] || e])) },
      mentora: { estado: r.nota >= 1 ? 'celebra' : 'avisa', texto: msg || '' },
    });
    const i = MISIONES.indexOf(m), sig = MISIONES[i + 1];
    const datos = [h('div', { class: 'cierre__estrellas' }, pintarEstrellas(r.estrellas))];
    if (reg) datos.push(h('span', null, `${T.xp}: ${reg.xpGanado} | ${T.rango}: ${reg.rango}`), reg.insigniaNueva ? h('b', null, `${T.insignia}: ${reg.insigniaNueva}`) : null);
    else datos.push(h('span', { class: 'nota' }, T.intento));
    juego.append(h('div', { class: 'mision-cierre', role: 'status' }, ...datos),
      h('div', { class: 'acciones' },
        h('a', { class: 'btn btn--sky', href: enlace('reto', nuevaSemilla()) }, T.otra),
        sig ? h('a', { class: 'btn', href: `#/mision/${sig.id}?fase=briefing&modo=${modo}` }, T.siguiente) : null,
        h('a', { class: 'btn btn--ghost', href: '#/mapa' }, T.mapa)), botonesPdf());
    juego.scrollIntoView?.({ block: 'start' });
  }

  (async () => {
    const ex = await cargarEjercicios(m.bloque);
    if (!vivo) return;
    textos = { ...textos, ejercicios: ex };
    ejTextos.current = ex;
    pasoDef.forEach((p, i) => { p.etiqueta = `${String.fromCharCode(97 + i)}) ${ex?.pasos?.[p.id]?.etiqueta || p.id}${p.id === 'modo' ? ` (${T.modo})` : ''}`; });
    if (fase === 'lab') pintarLab(); else pintarReto();
  })();
  return { destruir() { vivo = false; try { meter?.destruir?.(); lab?.destruir?.(); } catch { /* ignorar */ } } };
}

export function montar(cont, ctx) {
  let s = ctx.query.get('s');
  if (!s) { s = nuevaSemilla(); history.replaceState(null, '', `#/mision/${ctx.arg}?fase=${ctx.query.get('fase') || 'reto'}&s=${s}`); }
  const f = ctx.query.get('fase');
  // Sin respuestas en memoria no hay corrección que mostrar: la URL pasa a fase=reto.
  if (f === 'correccion') history.replaceState(null, '', `#/mision/${ctx.arg}?fase=reto&s=${s}&modo=${ctx.query.get('modo') || 'campana'}`);
  return montarMision(cont, { id: ctx.arg, fase: f === 'lab' ? 'lab' : 'reto', semilla: s, modo: ctx.query.get('modo') || 'campana', textos: ctx.textos, niveles: ctx.niveles, ir: ctx.ir });
}

export default { montar, montarMision };
