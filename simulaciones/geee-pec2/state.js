// Forma de ultimoResultado (r), que escriben mision-host, exam-view y simulacro con guardarResultado(r)
// y que lee #/resultados:
//   { tipo: 'nivel' | 'ejercicio' | 'simulacro', id?: '1.2', bloque?: 'b1', variante?: string, modo?: 'campana' | 'bloques',
//     estrellas?: 0..3, nota?: number, puntos?: number,
//     pasos?: { [pasoId]: 'ok' | 'fallo' | 'vacio' }, errores?: string[] /* IDs tipo 'b1.sin_vmin' */ }
// Estado persistente v2. Único punto de acceso a localStorage, siempre con try/catch y respaldo en memoria.
// Forma: { v:2, xp, misiones:{[id]:{estrellas,intentos,mejorNota}}, errores:{[errorId]:n}, insignias:{b1,b2,b3},
//          simulacros, ajustes, simulacroEnCurso, ultimoResultado } y, solo de lectura, niveles (vista de misiones para pantallas v1).
import { MISIONES } from './engine/misiones.js';

export const CLAVE = 'etsiai.geee-pec2.v1'; // clave heredada: solo se lee para migrar, nunca se borra
export const CLAVE_V2 = 'etsiai.geee-pec2.v2';

const PESO_ZONA = { 1: 300, 2: 300, 3: 400 };
const RANGOS = [[1000, 'Jefa de estación'], [600, 'Ingeniera sénior'], [250, 'Ingeniera'], [0, 'Ingeniera junior']];

export const UMBRALES = [250, 600, 1000]; // XP de los rangos 2, 3 y 4
export const rangoDe = (xp) => RANGOS.find(([u]) => xp >= u)[1];
export const xpMision = (estrellas, zona) =>
  (PESO_ZONA[zona] * estrellas) / 3 / MISIONES.filter((m) => m.zona === zona).length;

const calcXp = (misiones) =>
  Math.round(MISIONES.reduce((s, m) => s + xpMision(misiones[m.id]?.estrellas || 0, m.zona), 0));
const calcInsignias = (misiones) => Object.fromEntries(
  [1, 2, 3].map((z) => [`b${z}`, MISIONES.filter((m) => m.zona === z).every((m) => (misiones[m.id]?.estrellas || 0) >= 2)]));

const porDefecto = () => ({
  v: 2,
  xp: 0,
  misiones: {},
  errores: {},
  insignias: { b1: false, b2: false, b3: false },
  simulacros: [],         // { seeds, respuestas, nota, fecha }[]
  ajustes: { narrativa: true, cronometro: true },
  simulacroEnCurso: null, // { seeds, respuestas, finEpochMs } | null
  ultimoResultado: null,  // lo escriben las pantallas de nivel y simulacro; lo lee #/resultados
});

let memoria = null;

const clonar = (o) => JSON.parse(JSON.stringify(o));
const objeto = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : null);

// raw puede ser v2 o v1 (con niveles); un id v1 como '1.3' es el id de misión.
function completar(raw) {
  const base = porDefecto();
  if (!objeto(raw)) return base;
  const misiones = {};
  const origen = objeto(raw.misiones) || objeto(raw.niveles) || {};
  for (const m of MISIONES) {
    const x = objeto(origen[m.id]);
    if (x) misiones[m.id] = { estrellas: Math.min(3, Math.max(0, Math.round(Number(x.estrellas)) || 0)), intentos: Number(x.intentos) || 0, mejorNota: Number(x.mejorNota) || 0 };
  }
  return {
    ...base,
    v: 2,
    xp: calcXp(misiones),
    misiones,
    errores: objeto(raw.errores) || base.errores,
    insignias: calcInsignias(misiones),
    simulacros: Array.isArray(raw.simulacros) ? raw.simulacros : base.simulacros,
    ajustes: { ...base.ajustes, ...(objeto(raw.ajustes) || {}) },
    simulacroEnCurso: raw.simulacroEnCurso ?? null,
    ultimoResultado: raw.ultimoResultado ?? null,
  };
}

const leer = (clave) => {
  try {
    const txt = globalThis.localStorage.getItem(clave);
    return txt === null || txt === undefined ? null : completar(JSON.parse(txt));
  } catch { return null; } // almacén no disponible o JSON corrupto
};

const vista = (e) => ({ ...clonar(e), niveles: clonar(e.misiones) });

export function cargar() {
  // v2 si existe; si no, migra v1 (que se conserva); si no, la memoria o el estado por defecto.
  // El almacén solo se lee mientras no hay memoria: si la escritura falla, la memoria es la fuente de verdad.
  if (!memoria) memoria = leer(CLAVE_V2) || leer(CLAVE) || porDefecto();
  return vista(memoria);
}

export function guardar(e) {
  memoria = completar(clonar(e));
  try { globalThis.localStorage.setItem(CLAVE_V2, JSON.stringify(memoria)); } catch { /* solo memoria */ }
  return vista(memoria);
}

export function registrarIntento({ id, estrellas, nota, erroresIds }) {
  const e = cargar();
  const antes = { xp: e.xp, insignias: e.insignias };
  const p = e.misiones[id] || { estrellas: 0, intentos: 0, mejorNota: 0 };
  e.misiones[id] = { estrellas: Math.max(p.estrellas, estrellas || 0), intentos: p.intentos + 1, mejorNota: Math.max(p.mejorNota, nota || 0) };
  for (const k of erroresIds || []) e.errores[k] = (e.errores[k] || 0) + 1;
  const d = guardar(e);
  const nueva = ['b1', 'b2', 'b3'].find((b) => d.insignias[b] && !antes.insignias[b]);
  return { xpGanado: d.xp - antes.xp, rango: rangoDe(d.xp), insigniaNueva: nueva || null };
}

export const erroresFrecuentes = (n) =>
  Object.entries(cargar().errores).map(([id, veces]) => ({ id, veces })).sort((a, b) => b.veces - a.veces).slice(0, n);

// Compatibilidad v1: un nivel es una misión con el mismo id.
export function marcarNivel(id, estrellas) {
  registrarIntento({ id, estrellas, nota: 0, erroresIds: [] });
  return cargar();
}

export function registrarSimulacro({ seeds, respuestas, nota, fecha }) {
  const e = cargar();
  e.simulacros.push({ seeds, respuestas, nota, fecha });
  e.simulacroEnCurso = null;
  return guardar(e);
}

export function guardarResultado(r) {
  const e = cargar();
  e.ultimoResultado = r;
  return guardar(e);
}

// Borra misiones, xp, errores, insignias y simulacros; conserva los ajustes.
export function reiniciar() {
  const e = cargar();
  return guardar({ ...porDefecto(), ajustes: e.ajustes });
}

// Solo para tests: olvida la copia en memoria.
export function _olvidarMemoria() { memoria = null; }
