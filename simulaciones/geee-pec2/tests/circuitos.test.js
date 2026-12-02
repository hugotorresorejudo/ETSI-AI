import test from 'node:test';
import assert from 'node:assert/strict';
import { CIRCUITOS, cajasDe } from '../engine/circuitos.js';
import { circuitoASvg } from '../ui/CircuitSVG.js';
import { MISIONES } from '../engine/misiones.js';
import { GENERADORES } from '../engine/ejercicios.js';

const EJ = { Vbat: 27, Vmax: 8.1, C_T: 5, E_J: 40, horas: 36, ns: 2, np: 3, Isc: 21, I1: 19, V1: 17, Voc: 20, RL: 3.1, IL: 3.5, Iout: 6.2, eta: 85, VDC: 200, Vred: 220, f: 50, L_mH: 3, k: 3, R: 3,
  celda: { V: 2.7, C: 5, Imax: 2, m_g: 3 } };
const EXT = { ...EJ, Vbat: 48, C_T: 3072, I1: 100, Vmax: 1000, E_J: 123456, Isc: 100, Voc: 1000, VDC: 1000, Vred: 1000, Iout: 100, RL: 1000, IL: 100 };

test('CIRCUITOS cubre los circuitos de las misiones', () => {
  for (const m of MISIONES) assert.ok(CIRCUITOS[m.circuito], m.circuito);
  assert.equal(Object.keys(CIRCUITOS).length, 12);
});

for (const [nombre, p] of [['ejemplo', EJ], ['extremo', EXT], ['reales', null]]) {
  test(`circuitos dentro de [0,w]x[0,h] y sin NaN (${nombre})`, () => {
    for (const id of Object.keys(CIRCUITOS)) {
      const c = CIRCUITOS[id](p || GENERADORES.b2(3, { variante: 'bateria' }).params);
      const svg = circuitoASvg(c);
      assert.ok(svg.startsWith('<svg') && svg.includes('viewBox') && !svg.includes('NaN'), id);
      for (const e of c.elementos) for (const b of cajasDe(e)) {
        assert.ok(b.x0 >= 0 && b.y0 >= 0 && b.x1 <= c.w && b.y1 <= c.h, `${id}/${e.id} ${JSON.stringify(b)}`);
      }
    }
  });
}

test('sin parámetros no lanza', () => { for (const f of Object.values(CIRCUITOS)) assert.ok(circuitoASvg(f()).includes('<svg')); });

test('destacar usa el cielo con trazo 2,5 pt', () => {
  const c = CIRCUITOS.nodo(EJ);
  assert.ok(!circuitoASvg(c).includes('#00A8E8'));
  assert.ok(circuitoASvg(c, { destacar: ['box1'] }).includes('#00A8E8'));
});

test('los pasos apuntan a elementos existentes', () => {
  for (const id of Object.keys(CIRCUITOS)) {
    const c = CIRCUITOS[id](EJ), ids = new Set(c.elementos.map((e) => e.id));
    for (const [paso, els] of Object.entries(c.pasos)) for (const e of els) assert.ok(ids.has(e), `${id}.${paso}.${e}`);
  }
});
