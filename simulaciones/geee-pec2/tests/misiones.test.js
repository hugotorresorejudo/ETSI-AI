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
