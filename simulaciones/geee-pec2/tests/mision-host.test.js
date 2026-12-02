import test from 'node:test';
import assert from 'node:assert/strict';
import { estrellasMision, corregirEnvio, registrarEnvio } from '../mision-host.js';
import { generarReto, MISIONES } from '../engine/misiones.js';
import { cargar, _olvidarMemoria } from '../state.js';

test('estrellasMision: pistas y nota', () => {
  assert.equal(estrellasMision({ pistas: 0, nota: 1 }), 3);
  assert.equal(estrellasMision({ pistas: 1, nota: 1 }), 2);
  assert.equal(estrellasMision({ pistas: 3, nota: 1 }), 1);
  assert.equal(estrellasMision({ pistas: 0, nota: 0.7 }), 2);
  assert.equal(estrellasMision({ pistas: 0, nota: 0 }), 0);
});

test('Enviar vacío: nota 0 sin lanzar y un intento por semilla', () => {
  _olvidarMemoria();
  for (const m of MISIONES) {
    const { ej, pasos } = generarReto(m.id, 's1');
    const r = corregirEnvio(ej, pasos, {}, 0);
    assert.equal(r.nota, 0); assert.equal(r.estrellas, 0);
  }
  const { ej, pasos } = generarReto('1.1', 's1');
  const r = corregirEnvio(ej, pasos, {}, 0);
  assert.ok(registrarEnvio({ id: '1.1', seed: 's1', ...r }));
  assert.equal(registrarEnvio({ id: '1.1', seed: 's1', ...r }), null);
  assert.equal(cargar().misiones['1.1'].intentos, 1);
  assert.ok(registrarEnvio({ id: '1.1', seed: 's2', ...r }));
  assert.equal(cargar().misiones['1.1'].intentos, 2);
});

import { readFileSync } from 'node:fs';
test('sin referencias muertas a level-host ni #/nivel', () => {
  for (const f of ['app.js', 'state.js', 'exam-view.js', 'screens/resultados.js', 'screens/briefing.js']) {
    const s = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.ok(!/level-host|\/nivel\//.test(s), f);
  }
});
