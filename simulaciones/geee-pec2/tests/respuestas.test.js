import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerRespuestas } from '../ui/Respuestas.js';
import { tarjetaCorreccion } from '../ui/Correccion.js';

const pasos = [{ id: 'a', tipo: 'num' }, { id: 'n', tipo: 'int' }, { id: 'I', tipo: 'fasor' }, { id: 'm', tipo: 'modo' }];

test('coma o punto, vacío ausente, fasor y enteros', () => {
  const r = leerRespuestas({ a: '1,5', n: ' 12 ', I: { mag: '2.5', deg: '-30' }, m: '1' }, pasos);
  assert.deepEqual(r, { a: 1.5, n: 12, I: { mag: 2.5, deg: -30 }, m: 1 });
  assert.deepEqual(leerRespuestas({ a: '', n: 'x', I: { mag: '1', deg: '' } }, pasos), {});
  assert.deepEqual(leerRespuestas(undefined, pasos), {});
  assert.equal(leerRespuestas({ a: '1e3' }, pasos).a, 1000);
});

test('tarjetaCorreccion: marcas, arrastre y sello', () => {
  const p = { id: 'a', etiqueta: 'a) P', unidad: 'W' };
  const t = { resolucion: { a: 'res' }, errores: { e1: 'media sin ponderar' } };
  const f = tarjetaCorreccion(p, { estado: 'fallo', esperado: 0.5, errorId: 'e1', arrastre: false }, 1.0625, t);
  assert.equal(f.marca, 'fallo'); assert.equal(f.sello, 'media sin ponderar'); assert.equal(f.esperado, '0,5 W'); assert.equal(f.respuesta, '1,06 W');
  assert.equal(tarjetaCorreccion(p, { estado: 'ok', esperado: 8, errorId: null, arrastre: true }, 17, t).marca, 'arrastre');
  const v = tarjetaCorreccion(p, { estado: 'vacio', esperado: 1, errorId: null, arrastre: false }, undefined, t);
  assert.equal(v.marca, 'vacio'); assert.equal(v.respuesta, 'sin respuesta');
});

test('int no redondea', () => {
  assert.equal(leerRespuestas({ n: '3,4' }, pasos).n, 3.4);
});
