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

const tipos = (c) => c.elementos.map((e) => e.t);
test('celda_sc: lazo cerrado fuente + Rs + C', () => {
  const t = tipos(CIRCUITOS.celda_sc(EJ));
  for (const k of ['V', 'R', 'C']) assert.ok(t.includes(k), k);
});
test('armonicos: fuente ac + L + flecha i(t) + v(t) = Σ v_k', () => {
  const c = CIRCUITOS.armonicos(EJ), t = tipos(c);
  for (const k of ['ac', 'L', 'flecha']) assert.ok(t.includes(k), k);
  assert.ok(JSON.stringify(c).includes('Σ v_k'));
});
test('panel_tres_cargas dibuja solo la carga pedida', () => {
  for (const [carga, t] of [[undefined, 'battery'], ['bateria', 'battery'], ['corriente', 'I'], ['resistencia', 'R']]) {
    const ts = tipos(CIRCUITOS.panel_tres_cargas({ ...EJ, carga })).filter((x) => ['battery', 'I', 'R'].includes(x));
    assert.deepEqual(ts, [t]);
  }
});
test('pack: rejilla 2x2 genérica o min(n,3) con pie exacto', () => {
  const cuenta = (c) => c.elementos.filter((e) => e.t === 'battery').length;
  const g = CIRCUITOS.pack({});
  assert.equal(cuenta(g), 4);
  assert.ok(JSON.stringify(g).includes('n_s x n_p'));
  assert.ok(!JSON.stringify(g).includes('Nodo'));
  const c = CIRCUITOS.pack({ ns: 5, np: 2 });
  assert.equal(cuenta(c), 6);
  assert.ok(JSON.stringify(c).includes('n_s = 5, n_p = 2'));
});
test('equivalentes tiene bornes abiertos', () => {
  assert.equal(tipos(CIRCUITOS.equivalentes({})).filter((x) => x === 'borne').length, 4);
});

test('esquemas de las misiones: relación de aspecto como máximo 2:1', () => {
  for (const m of MISIONES) { const c = CIRCUITOS[m.circuito](EJ); assert.ok(c.w / c.h <= 2, `${m.circuito} ${c.w}x${c.h}`); }
});
