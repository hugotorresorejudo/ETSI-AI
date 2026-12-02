import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { cargar, guardar, marcarNivel, registrarSimulacro, reiniciar, guardarResultado, _olvidarMemoria, CLAVE, CLAVE_V2, registrarIntento, rangoDe, xpMision, erroresFrecuentes } from '../state.js';

function almacenFalso() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m };
}
function almacenRoto() {
  const f = () => { throw new Error('SecurityError'); };
  return { getItem: f, setItem: f, removeItem: f };
}
beforeEach(() => { globalThis.localStorage = almacenFalso(); _olvidarMemoria(); });

test('clave de almacenamiento del contrato', () => {
  assert.equal(CLAVE, 'etsiai.geee-pec2.v1');
});

test('cargar sin datos devuelve el estado por defecto', () => {
  const e = cargar();
  assert.deepEqual(e.ajustes, { narrativa: true, cronometro: true });
  assert.equal(e.simulacroEnCurso, null);
  assert.deepEqual(e.niveles, {});
  assert.deepEqual(e.simulacros, []);
});

test('guardar y cargar hacen un viaje de ida y vuelta por el almacén', () => {
  const e = cargar();
  e.ajustes.narrativa = false;
  guardar(e);
  assert.ok(globalThis.localStorage._m.has(CLAVE_V2));
  _olvidarMemoria();
  assert.equal(cargar().ajustes.narrativa, false);
});

test('con localStorage que lanza excepción se sigue funcionando en memoria', () => {
  globalThis.localStorage = almacenRoto();
  _olvidarMemoria();
  const e = cargar();
  e.ajustes.cronometro = false;
  assert.doesNotThrow(() => guardar(e));
  assert.equal(cargar().ajustes.cronometro, false);
  assert.doesNotThrow(() => marcarNivel('1.1', 2));
  assert.equal(cargar().niveles['1.1'].estrellas, 2);
});

test('sin localStorage definido tampoco falla', () => {
  delete globalThis.localStorage;
  _olvidarMemoria();
  assert.doesNotThrow(() => marcarNivel('2.1', 1));
  assert.equal(cargar().niveles['2.1'].estrellas, 1);
});

test('JSON corrupto en el almacén cae al estado por defecto', () => {
  globalThis.localStorage.setItem(CLAVE_V2, '{no es json');
  _olvidarMemoria();
  assert.deepEqual(cargar().niveles, {});
});

test('marcarNivel conserva el máximo de estrellas y cuenta intentos', () => {
  marcarNivel('1.2', 3);
  marcarNivel('1.2', 1);
  const n = cargar().niveles['1.2'];
  assert.equal(n.estrellas, 3);
  assert.equal(n.intentos, 2);
  marcarNivel('1.2', 3);
  assert.equal(cargar().niveles['1.2'].intentos, 3);
});

test('simulacroEnCurso sobrevive a un cargar() nuevo', () => {
  const e = cargar();
  e.simulacroEnCurso = { seeds: ['a', 'b', 'c'], respuestas: { x: 1 }, finEpochMs: 123456 };
  guardar(e);
  _olvidarMemoria();
  assert.deepEqual(cargar().simulacroEnCurso, { seeds: ['a', 'b', 'c'], respuestas: { x: 1 }, finEpochMs: 123456 });
});

test('registrarSimulacro añade la entrada y limpia el simulacro en curso', () => {
  const e = cargar();
  e.simulacroEnCurso = { seeds: ['a'], respuestas: {}, finEpochMs: 1 };
  guardar(e);
  registrarSimulacro({ seeds: ['a', 'b', 'c'], respuestas: {}, nota: 7.5, fecha: '2026-11-27' });
  const s = cargar();
  assert.equal(s.simulacros.length, 1);
  assert.equal(s.simulacros[0].nota, 7.5);
  assert.equal(s.simulacroEnCurso, null);
});

test('reiniciar borra progreso pero conserva los ajustes', () => {
  const e = cargar();
  e.ajustes.narrativa = false;
  guardar(e);
  marcarNivel('3.1', 2);
  reiniciar();
  const s = cargar();
  assert.deepEqual(s.niveles, {});
  assert.equal(s.ajustes.narrativa, false);
});

test('guardarResultado deja el último resultado disponible', () => {
  guardarResultado({ tipo: 'nivel', id: '1.1', estrellas: 2 });
  assert.equal(cargar().ultimoResultado.id, '1.1');
});

test('cargar rellena los campos que falten en datos antiguos', () => {
  globalThis.localStorage.setItem(CLAVE, JSON.stringify({ niveles: { '1.1': { estrellas: 1, intentos: 1 } } }));
  _olvidarMemoria();
  const e = cargar();
  assert.deepEqual(e.ajustes, { narrativa: true, cronometro: true });
  assert.equal(e.niveles['1.1'].estrellas, 1);
});

const v1 = { niveles: { '1.1': { estrellas: 3, intentos: 2 }, '9.9': { estrellas: 3, intentos: 1 } },
  simulacros: [{ seeds: ['a'], respuestas: {}, nota: 6, fecha: '2026-11-01' }], ajustes: { narrativa: false, cronometro: true } };

test('migra v1 a v2 sin borrar la clave v1', () => {
  const txt = JSON.stringify(v1);
  globalThis.localStorage.setItem(CLAVE, txt);
  const e = cargar();
  assert.equal(e.v, 2);
  assert.equal(e.misiones['1.1'].estrellas, 3);
  assert.equal(e.misiones['9.9'], undefined);
  assert.equal(e.simulacros.length, 1);
  assert.equal(e.ajustes.narrativa, false);
  assert.equal(e.xp, 50);
  guardar(e);
  assert.equal(globalThis.localStorage.getItem(CLAVE), txt);
});

test('migra el fixture v1 real', async () => {
  const { readFileSync } = await import('node:fs');
  const dir = new URL('./fixtures/state-v1.json', import.meta.url);
  globalThis.localStorage.setItem(CLAVE, readFileSync(dir, 'utf8'));
  assert.equal(cargar().misiones['2.1'].estrellas, 2);
});

test('v2 corrupto cae a v1', () => {
  globalThis.localStorage.setItem(CLAVE_V2, '{roto');
  globalThis.localStorage.setItem(CLAVE, JSON.stringify(v1));
  assert.equal(cargar().misiones['1.1'].estrellas, 3);
});

test('rangos y xp', () => {
  assert.equal(rangoDe(0), 'Ingeniera junior');
  assert.equal(rangoDe(250), 'Ingeniera');
  assert.equal(rangoDe(600), 'Ingeniera sénior');
  assert.equal(rangoDe(999), 'Ingeniera sénior');
  assert.equal(rangoDe(1000), 'Jefa de estación');
  assert.equal(xpMision(3, 1), 50);
  assert.equal(xpMision(3, 3), 80);
});

test('registrarIntento da XP, insignia al completar zona y cuenta errores', () => {
  const ids = ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6'];
  let r;
  ids.forEach((id, i) => { r = registrarIntento({ id, estrellas: 2, nota: 0.7, erroresIds: i ? [] : ['b1.sin_vmin'] }); });
  assert.equal(r.insigniaNueva, 'b1');
  assert.equal(r.xpGanado, 33);
  assert.equal(cargar().xp, 200);
  assert.equal(registrarIntento({ id: '1.1', estrellas: 3, nota: 1, erroresIds: ['b1.sin_vmin'] }).insigniaNueva, null);
  assert.deepEqual(erroresFrecuentes(1), [{ id: 'b1.sin_vmin', veces: 2 }]);
});

test('registrarIntento funciona con localStorage roto', () => {
  globalThis.localStorage = almacenRoto();
  _olvidarMemoria();
  assert.equal(registrarIntento({ id: '3.1', estrellas: 3, nota: 1, erroresIds: [] }).xpGanado, 80);
});

test('lectura que funciona y escritura que falla: el progreso se acumula', () => {
  globalThis.localStorage = { getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); }, removeItem() {} };
  _olvidarMemoria();
  registrarIntento({ id: '1.1', estrellas: 3, nota: 1, erroresIds: [] });
  registrarIntento({ id: '1.2', estrellas: 3, nota: 1, erroresIds: [] });
  assert.equal(cargar().xp, 100);
});

test('las 17 misiones a 3 estrellas suman 1000 de XP', () => {
  const ids = ['1.1','1.2','1.3','1.4','1.5','1.6','2.1','2.2','2.3','2.4','2.5','2.6','3.1','3.2','3.3','3.4','3.5'];
  const total = ids.reduce((s, id) => s + registrarIntento({ id, estrellas: 3, nota: 1, erroresIds: [] }).xpGanado, 0);
  assert.equal(total, 1000);
});
