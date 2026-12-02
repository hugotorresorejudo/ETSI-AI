import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { MISIONES, generarReto } from '../engine/misiones.js';
import { rellenar } from '../content.js';
import { fmt } from '../engine/num.js';

const leer = async (r) => JSON.parse(await readFile(new URL(`../content/es/${r}`, import.meta.url), 'utf8'));
const NUM = /\d+(?:[.,]\d+)?/g;

// Todos los números que el motor puede mostrar para unos parámetros (planos, con fmt).
function permitidos(o, out = new Set(['0', '1'])) {
  if (typeof o === 'number') out.add(fmt(o));
  else if (typeof o === 'string') (o.match(NUM) || []).forEach((n) => out.add(n));
  else if (o && typeof o === 'object') Object.values(o).forEach((v) => permitidos(v, out));
  return out;
}

test('enunciado de las 17 misiones: sin huecos sin resolver y solo cifras de los parámetros', async () => {
  const misiones = await leer('misiones.json');
  const bloques = { b1: await leer('ejercicios/b1.json'), b2: await leer('ejercicios/b2.json'), b3: await leer('ejercicios/b3.json') };
  assert.equal(MISIONES.length, 17);
  for (const m of MISIONES) {
    for (const s of ['k1', 'k2', 'k3', 'k4', 'k5']) {
      const { ej } = generarReto(m.id, s);
      const plantilla = (!m.esExamen && misiones[m.id].enunciado) || bloques[m.bloque].enunciados[ej.variante];
      const txt = rellenar(plantilla, { param: ej.params });
      assert.ok(txt.length > 20, `${m.id} sin enunciado`);
      assert.ok(!/[⟨{?]/.test(txt), `${m.id}/${s}: hueco sin resolver en "${txt}"`);
      const ok = permitidos(ej.params);
      for (const n of txt.match(NUM) || []) assert.ok(ok.has(n), `${m.id}/${s}: cifra ${n} no sale de los parámetros`);
    }
  }
});
