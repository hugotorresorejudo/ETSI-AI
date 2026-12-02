import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CIRCUITOS } from '../engine/circuitos.js';
import { MISIONES, generarReto } from '../engine/misiones.js';
import { fmt } from '../engine/num.js';
import { circuitoATikz, tx } from '../../../tools/pdf/circuitikz.js';
import { reto2tex, simulacro2tex, generarPdf, nombrePdf } from '../../../tools/pdf/generar.js';

const tienePdflatex = (() => { try { execFileSync('pdflatex', ['--version'], { stdio: 'ignore' }); return true; } catch { return false; } })();

test('circuitoATikz: empieza en \\draw o \\node, sin NaN y con llaves balanceadas', () => {
  for (const [id, fn] of Object.entries(CIRCUITOS)) {
    const t = circuitoATikz(fn({}));
    assert.match(t, /^\\(draw|node)/, id);
    assert.ok(!t.includes('NaN'), id);
    const n = (c) => t.split(c).length - 1;
    assert.equal(n('{'), n('}'), id);
  }
});

test('tx escapa caracteres especiales y no genera $$', () => {
  assert.equal(tx('50 % & 3_x'), '50 \\% \\& 3\\_x');
  assert.ok(!tx('(π√2) V_bat = 4·2').includes('$$'));
});

test('reto2tex: valores del motor y portada de la Biblioteca Virtual', () => {
  const { ej } = generarReto('1.2', 'pec2-1.2');
  const tex = reto2tex('1.2', 'pec2-1.2');
  assert.ok(tex.includes(fmt(ej.pasos.find((p) => p.id === 'Pmed').valor)));
  assert.ok(tex.includes('Biblioteca Virtual MUIEN'));
});

test('cada valor de cada paso de cada misión aparece en su .tex', () => {
  for (const m of MISIONES) {
    const { ej, pasos } = generarReto(m.id, `pec2-${m.id}`);
    const tex = reto2tex(m.id, `pec2-${m.id}`);
    for (const p of ej.pasos.filter((q) => pasos.includes(q.id))) {
      const v = p.tipo === 'fasor' ? fmt(p.valor.mag) : fmt(p.valor);
      assert.ok(tex.includes(v), `${m.id} ${p.id} ${v}`);
    }
  }
});

test('simulacro2tex: tres ejercicios con puntos 3, 3 y 4', () => {
  const tex = simulacro2tex();
  for (const p of ['Ejercicio 1 (3 puntos)', 'Ejercicio 2 (3 puntos)', 'Ejercicio 3 (4 puntos)']) assert.ok(tex.includes(p), p);
});

test('compila 1.2 a un PDF A4', { skip: !tienePdflatex }, () => {
  const pdf = generarPdf({ id: '1.2', out: mkdtempSync(join(tmpdir(), 'pdftest-')) });
  assert.ok(pdf.endsWith(nombrePdf('1.2')) && existsSync(pdf));
  try { assert.match(execFileSync('pdfinfo', [pdf], { encoding: 'utf8' }), /A4/); } catch (e) { if (e.code !== 'ENOENT') throw e; }
});
