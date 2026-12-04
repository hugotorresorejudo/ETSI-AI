import test from 'node:test';
import assert from 'node:assert/strict';
import { MISIONES, misionPorId, generarReto } from '../engine/misiones.js';
import { corregirSub } from '../engine/ejercicios.js';

const seeds = Array.from({ length: 50 }, (_, i) => `m${i}`);

test('17 misiones con ids únicos', () => {
  assert.equal(MISIONES.length, 17);
  assert.equal(new Set(MISIONES.map((m) => m.id)).size, 17);
  assert.equal(misionPorId('3.5').esExamen, true);
});

for (const m of MISIONES) {
  test(`misión ${m.id}`, () => {
    for (const s of seeds) {
      const { ej, pasos } = generarReto(m.id, s);
      for (const id of pasos) assert.ok(ej.pasos.some((p) => p.id === id), `${s} falta ${id}`);
      const bien = Object.fromEntries(ej.pasos.map((p) => [p.id, p.valor]));
      assert.equal(corregirSub(ej, pasos, bien).nota, 1, `${s} nota`);
      const mal = { ...bien, [pasos[0]]: '' };
      assert.ok(corregirSub(ej, pasos, mal).nota < 1, `${s} vacío`);
      for (const id of pasos) {
        const e = ej.pasos.find((p) => p.id === id).errores[0];
        if (!e || Math.abs(e.valor - ej.pasos.find((p) => p.id === id).valor) < 1e-9) continue;
        const r = corregirSub(ej, pasos, { [id]: e.valor });
        assert.equal(r.pasos[id].errorId, e.id, `${s} ${id}`);
      }
    }
  });
}

import { readFileSync } from 'node:fs';
import { misionAbierta } from '../engine/misiones.js';
import { parsearHash } from '../screens/comun.js';

test('misionAbierta: campaña encadena por zona, otros modos abren todo', () => {
  const e = { misiones: { '1.1': { estrellas: 1 } } };
  assert.equal(misionAbierta('1.1', {}), true);
  assert.equal(misionAbierta('1.2', e), true);
  assert.equal(misionAbierta('1.3', e), false);
  assert.equal(misionAbierta('2.1', {}), true);
  assert.equal(misionAbierta('3.5', {}, 'bloques'), true);
  assert.equal(misionAbierta('9.9', {}, 'suelto'), true);
  assert.equal(misionAbierta('9.9', {}), false);
});

test('parsearHash: rutas nuevas y antiguas', () => {
  const r = parsearHash('#/mision/1.2?fase=briefing&s=48213');
  assert.equal(r.nombre, 'mision'); assert.equal(r.arg, '1.2');
  assert.equal(r.query.get('fase'), 'briefing'); assert.equal(r.query.get('s'), '48213');
  assert.equal(parsearHash('#/mapa?modo=bloques').query.get('modo'), 'bloques');
  assert.equal(parsearHash('').nombre, 'titulo');
  assert.equal(parsearHash('#/mision/1.3?fase=reto').arg, '1.3');
});

import { redireccion } from '../screens/comun.js';

test('misionAbierta: id desconocido y modo raro', () => {
  assert.equal(misionAbierta('x', {}, 'campana'), false);
  assert.equal(misionAbierta('1.2', undefined), false);
  assert.equal(misionAbierta('1.2', {}, 'raro'), true);
});

test('parsearHash: parámetros defectuosos', () => {
  assert.equal(parsearHash(undefined).nombre, 'titulo');
  assert.equal(parsearHash('#/mapa?').query.get('modo'), null);
  assert.equal(parsearHash('#/mision/1.2?fase').query.get('fase'), '');
});

test('redirecciones de rutas retiradas', () => {
  const q = (s) => parsearHash('#/x?' + s).query;
  assert.equal(redireccion('menu', q('')), '#/mapa');
  assert.equal(redireccion('progreso', q('')), '#/diario');
  assert.equal(redireccion('carga', q('to=' + encodeURIComponent('/mision/1.3?fase=reto&s=5'))), '#/mision/1.3?fase=reto&s=5');
  assert.equal(redireccion('carga', q('')), '#/mapa');
  assert.equal(redireccion('mapa', q('')), null);
});

test('Las 17 misiones tienen laboratorio interactivo y su archivo de nivel existe en disco', () => {
  const alias = { '1.6': '1.5', '2.6': '2.5', '3.5': '3.4' };
  for (const m of MISIONES) {
    assert.ok(m.lab, `La misión ${m.id} debe tener lab activo`);
    const fileId = alias[m.id] || m.id;
    const src = readFileSync(new URL(`../levels/${fileId}.js`, import.meta.url), 'utf8');
    assert.match(src, /export const montarLab\b/, `${fileId}.js debe exportar montarLab`);
  }
});
