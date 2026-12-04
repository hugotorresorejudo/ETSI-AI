import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const trainer = require('../simulaciones/bode/bode-trainer.js');

function solucionExactaDesdeFactores(ej) {
  let pendIni = 0;
  let kVal = 1;
  let faseIni = 0;
  const x0 = Math.pow(10, ej.lo);
  let nivelIni = 0;
  const singularidades = [];
  for (const f of ej.factores) {
    if (f.t === 'k') {
      kVal *= f.k;
      if (f.k < 0) faseIni -= 180;
    } else if (f.t === 'int') {
      pendIni -= 20;
      faseIni -= 90;
    } else if (f.t === 'der') {
      pendIni += 20;
      faseIni += 90;
    } else {
      singularidades.push({ tipo: f.t, w: f.w });
    }
    if (f.t === 'k' || f.t === 'int' || f.t === 'der') {
      nivelIni += trainer.evaluarTermino(f, x0).asymDb;
    }
  }
  return {
    nivelInicialDb: Number(nivelIni.toFixed(2)),
    pendienteInicial: pendIni,
    faseInicialDeg: faseIni,
    singularidades
  };
}

test('Reproducibilidad por semilla en niveles 1, 2 y 3', () => {
  for (const nivel of [1, 2, 3]) {
    const e1 = trainer.generarEjercicioBode('ETSIAI-BODE-2027', nivel, 'rad/s');
    const e2 = trainer.generarEjercicioBode('ETSIAI-BODE-2027', nivel, 'rad/s');
    const e3 = trainer.generarEjercicioBode('ETSIAI-BODE-9999', nivel, 'rad/s');
    assert.deepEqual(e1.factores, e2.factores);
    assert.equal(e1.lo, e2.lo);
    assert.equal(e1.hi, e2.hi);
    assert.notDeepEqual(e1.factores, e3.factores);
  }
});

test('Solución perfecta del alumno obtiene nota 10 y 0 diagnósticos fallidos en los 3 niveles', () => {
  const seeds = ['SEED-A', 'SEED-B', 'SEED-C', 'SEED-D', 'SEED-E'];
  for (const nivel of [1, 2, 3]) {
    for (const seed of seeds) {
      const ej = trainer.generarEjercicioBode(seed, nivel, 'rad/s');
      const dibujo = solucionExactaDesdeFactores(ej);
      const res = trainer.evaluarEjercicioBode(ej, dibujo);
      assert.equal(res.nota10, 10, `Esperado 10 en nivel ${nivel} (${seed}), obtenido ${res.nota10}`);
      assert.ok(res.diagnosticos.every((d) => d.ok), `Falló diagnóstico en nivel ${nivel} (${seed})`);
      assert.ok(res.rmsDb < 0.1, `RMS asintótico esperado ~0, fue ${res.rmsDb}`);
    }
  }
});

test('Omitir un polo o equivocar frecuencia penaliza y genera diagnóstico específico', () => {
  const ej = {
    seed: 'MANUAL-1',
    nivel: 1,
    unidad: 'rad/s',
    factores: [{ t: 'k', k: 50 }, { t: 'polo', w: 20 }, { t: 'cero', w: 400 }, { t: 'polo', w: 8000 }],
    lo: -1,
    hi: 6
  };
  const dibujo = {
    nivelInicialDb: 33.98,
    pendienteInicial: 0,
    faseInicialDeg: 0,
    singularidades: [
      { tipo: 'polo', w: 20 },
      { tipo: 'cero', w: 400 }
    ]
  };
  const res = trainer.evaluarEjercicioBode(ej, dibujo);
  assert.ok(res.nota10 < 8, `La nota debe bajar al omitir un polo (fue ${res.nota10})`);
  assert.ok(res.diagnosticos.some((d) => !d.ok && d.titulo.includes('Falta Polo real en 8k')));
});

test('Confundir un cero en SPD con un cero real detecta el error de fase aunque el módulo coincida', () => {
  const ej = {
    seed: 'MANUAL-RHP',
    nivel: 3,
    unidad: 'rad/s',
    factores: [{ t: 'k', k: 1 }, { t: 'int', w: 1000 }, { t: 'rhp', w: 10000 }, { t: 'polo', w: 50000 }],
    lo: 1,
    hi: 7
  };
  const exacto = solucionExactaDesdeFactores(ej);
  const confundido = {
    ...exacto,
    singularidades: [
      { tipo: 'cero', w: 10000 },
      { tipo: 'polo', w: 50000 }
    ]
  };
  const res = trainer.evaluarEjercicioBode(ej, confundido);
  assert.ok(res.nota10 < 9, `Debe penalizar la confusión SPD vs cero real (nota ${res.nota10})`);
  assert.ok(res.diagnosticos.some((d) => !d.ok && d.titulo.includes('Cero en SPD confundido')));
  assert.ok(res.diagnosticos.some((d) => !d.ok && d.titulo.includes('Fase inicial y final')));
});

test('Valores físicos exactos: -3.01 dB y -45° en polo simple y pico resonante en polos complejos', () => {
  const tPolo = trainer.evaluarTermino({ t: 'polo', w: 1000 }, 1000);
  const dbPolo = 20 * Math.log10(tPolo.mag);
  const degPolo = (tPolo.phaseRad * 180) / Math.PI;
  assert.ok(Math.abs(dbPolo - (-3.0103)) < 1e-3);
  assert.ok(Math.abs(degPolo - (-45)) < 1e-6);

  const z = 0.1;
  const tLC = trainer.evaluarTermino({ t: 'polo2', w: 1592, z }, 1592);
  const dbLC = 20 * Math.log10(tLC.mag);
  const expectedPeak = -20 * Math.log10(2 * z);
  assert.ok(Math.abs(dbLC - expectedPeak) < 1e-6);
});

test('Carga UMD en contexto navegador (vm) sin module.exports registra ETSIAIBodeTrainer sin errores', () => {
  const src = readFileSync(new URL('../simulaciones/bode/bode-trainer.js', import.meta.url), 'utf8');
  const sandbox = { Math, Number, String, Array, Object };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  vm.runInNewContext(src, sandbox);
  assert.ok(sandbox.ETSIAIBodeTrainer, 'Debe registrar ETSIAIBodeTrainer en globalThis');
  assert.equal(typeof sandbox.ETSIAIBodeTrainer.generarEjercicioBode, 'function');
  assert.equal(typeof sandbox.ETSIAIBodeTrainer.evaluarEjercicioBode, 'function');
});
