import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { rellenar, cargarContenido, cargarNiveles, tituloNivel, NIVELES, VARIANTES, bloqueDeNivel } from '../content.js';
import { MISIONES } from '../engine/misiones.js';

const FIX = fileURLToPath(new URL('./fixtures/', import.meta.url));
const fetchFix = async (ruta) => {
  try {
    const txt = await readFile(FIX + String(ruta).replace(/^.*content\/es\//, ''), 'utf8');
    return { ok: true, json: async () => JSON.parse(txt) };
  } catch { return { ok: false, status: 404, json: async () => { throw new Error('404'); } }; }
};

test('rellenar sustituye huecos de param con coma decimal', () => {
  assert.equal(rellenar('{param.Vbat} V', { param: { Vbat: 4 } }), '4 V');
  assert.equal(rellenar('{param.celda.V} V', { param: { celda: { V: 3.6 } } }), '3,6 V');
});

test('rellenar sustituye huecos de paso', () => {
  assert.equal(rellenar('P = {paso.Pmed} W', { paso: { Pmed: 0.0125 } }), 'P = 0,0125 W');
});

test('un hueco desconocido queda visible como ⟨?⟩', () => {
  assert.equal(rellenar('{param.nada} V', { param: {} }), '⟨?⟩ V');
  assert.equal(rellenar('{paso.X}', {}), '⟨?⟩');
  assert.equal(rellenar('{param.a.b}', { param: { a: 3 } }), '⟨?⟩');
});

test('rellenar admite cadenas, fasores y deja intacto lo que no es hueco', () => {
  assert.equal(rellenar('{param.modos}', { param: { modos: 'A y B' } }), 'A y B');
  assert.equal(rellenar('{paso.I1}', { paso: { I1: { mag: 2.5, deg: -30 } } }), '2,5 ∠ -30°');
  assert.equal(rellenar('x {y} z', {}), 'x {y} z');
  assert.equal(rellenar(undefined, {}), '');
});

test('cargarContenido devuelve null si el archivo falta o falla', async () => {
  assert.equal(await cargarContenido('niveles/b9.json', { fetchFn: fetchFix, cache: new Map() }), null);
  const roto = async () => { throw new Error('red'); };
  assert.equal(await cargarContenido('x.json', { fetchFn: roto, cache: new Map() }), null);
});

test('cargarNiveles lee el JSON y tituloNivel cae al ID si falta', async () => {
  const cache = new Map();
  const b1 = await cargarNiveles('b1', { fetchFn: fetchFix, cache });
  assert.equal(tituloNivel({ b1 }, '1.1'), 'Potencia media del ciclo');
  assert.equal(tituloNivel({ b1 }, '1.2'), '1.2');
  const b2 = await cargarNiveles('b2', { fetchFn: fetchFix, cache });
  assert.equal(b2, null);
  assert.equal(tituloNivel({ b1, b2 }, '2.1'), '2.1');
});

test('lista de niveles y variantes del contrato', () => {
  assert.deepEqual(NIVELES.b1, ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6']);
  assert.deepEqual(NIVELES.b2, ['2.1', '2.2', '2.3', '2.4', '2.5', '2.6']);
  assert.deepEqual(NIVELES.b3, ['3.1', '3.2', '3.3', '3.4', '3.5']);
  assert.deepEqual(VARIANTES.b1.map((v) => v.id), ['directo', 'inverso']);
  assert.deepEqual(VARIANTES.b2.map((v) => v.id), ['convertidor', 'bateria', 'carga_corriente', 'resistencia']);
  assert.deepEqual(VARIANTES.b3.map((v) => v.id), ['cuadrada', 'cuasicuadrada', 'inverso_phi']);
  assert.equal(bloqueDeNivel('2.4'), 'b2');
});

// --- Mentora y misiones ---
const leerJson = async (ruta) => JSON.parse(await readFile(fileURLToPath(new URL(ruta, import.meta.url)), 'utf8'));
const textos = (obj) => typeof obj === 'string' ? [obj]
  : Array.isArray(obj) ? obj.flatMap(textos)
    : obj && typeof obj === 'object' ? Object.values(obj).flatMap(textos) : [];
const sinHuecos = (t) => t.replace(/\{[^{}]*\}/g, '');
const huecos = (t) => [...t.matchAll(/\{((?:param|paso)\.[A-Za-z0-9_.]+)\}/g)].map((m) => m[1]);

test('mentora: cada errorId del motor tiene su frase', async () => {
  const motor = await readFile(fileURLToPath(new URL('../engine/ejercicios.js', import.meta.url)), 'utf8');
  const ids = [...new Set([...motor.matchAll(/id: '(b[123]\.[A-Za-z0-9_]+)'/g)].map((m) => m[1]))];
  assert.ok(ids.length >= 14, `solo ${ids.length} errorId en el motor`);
  const mentora = await leerJson('../content/es/mentora.json');
  for (const id of ids) assert.equal(typeof mentora.frases.porError[id], 'string', `falta frase para ${id}`);
});

test('misiones: las 17 del contrato tienen todos sus campos y 3 pistas', async () => {
  const m = await leerJson('../content/es/misiones.json');
  const ids = [...NIVELES.b1, ...NIVELES.b2, ...NIVELES.b3];
  assert.equal(ids.length, 17);
  assert.deepEqual(Object.keys(m).sort(), [...ids].sort());
  for (const id of ids) {
    const x = m[id];
    assert.equal(typeof x.briefing.objetivo, 'string', `${id} briefing.objetivo`);
    assert.ok(Array.isArray(x.briefing.previos) && x.briefing.previos.length > 0, `${id} briefing.previos`);
    assert.equal(typeof x.briefing.duracion, 'string', `${id} briefing.duracion`);
    for (const c of ['concepto', 'resumen']) assert.equal(typeof x[c], 'string', `${id}.${c}`);
    if ('enunciado' in x) assert.equal(typeof x.enunciado, 'string', `${id}.enunciado`);
    if (x.laboratorio) assert.equal(typeof x.laboratorio.titulo, 'string', `${id} laboratorio.titulo`);
    assert.equal(!!x.laboratorio, !!MISIONES.find((m) => m.id === id).lab, `${id} laboratorio solo si la misión tiene lab`);
    if (x.laboratorio) assert.equal(typeof x.laboratorio.que, 'string', `${id} laboratorio.que`);
    assert.equal(x.pistas.length, 3, `${id} debe tener 3 pistas`);
  }
});

test('mentora y misiones: ningún texto contiene cifras fuera de huecos', async () => {
  for (const f of ['../content/es/mentora.json', '../content/es/misiones.json']) {
    for (const t of textos(await leerJson(f))) {
      assert.doesNotMatch(sinHuecos(t), /[0-9²³¹⁰-⁹¼-¾₀-₉]/, t);
    }
  }
});

test('misiones: los huecos existen en los enunciados de su bloque', async () => {
  const m = await leerJson('../content/es/misiones.json');
  for (const b of ['b1', 'b2', 'b3']) {
    const ej = await leerJson(`../content/es/ejercicios/${b}.json`);
    const validos = new Set(textos(ej.enunciados).flatMap(huecos));
    for (const id of NIVELES[b]) {
      for (const h of huecos(textos(m[id]).join(' '))) assert.ok(validos.has(h), `${id}: hueco ${h} no existe en ${b}`);
    }
  }
});
