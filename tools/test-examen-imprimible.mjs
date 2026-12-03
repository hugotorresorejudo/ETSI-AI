import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { generateSeededExam } = require('../assets/examen-imprimible.js');

function extractBank(relPath) {
  const html = readFileSync(new URL(`../${relPath}`, import.meta.url), 'utf8');
  const blocks = JSON.parse(html.match(/const BLOCKS = (\[.*?\]);\r?\n/)[1]);
  const questions = JSON.parse(html.match(/const QS = (\[.*?\]);\r?\n/)[1]);
  return { blocks, questions };
}

test('Energy Storage: misma semilla produce exactamente el mismo examen y respuestas', () => {
  const { blocks, questions } = extractBank('tests/energy-storage/index.html');
  const ex1 = generateSeededExam({ questions, blocks, seed: 'ETSIAI-2026-4242', count: 30 });
  const ex2 = generateSeededExam({ questions, blocks, seed: 'ETSIAI-2026-4242', count: 30 });

  assert.equal(ex1.count, 30);
  assert.equal(ex1.available, 92, 'Debe excluir las 203 preguntas ocultas (h=1)');
  assert.deepEqual(ex1.items.map((x) => x.origIndex), ex2.items.map((x) => x.origIndex));
  assert.deepEqual(ex1.items.map((x) => x.o), ex2.items.map((x) => x.o));
  assert.deepEqual(ex1.items.map((x) => x.a), ex2.items.map((x) => x.a));
});

test('Semillas distintas producen exámenes diferentes y mantienen la respuesta correcta intacta', () => {
  const { blocks, questions } = extractBank('tests/impactos-medioambientales/index.html');
  const exA = generateSeededExam({ questions, blocks, seed: 'SEMILLA-A', count: 30 });
  const exB = generateSeededExam({ questions, blocks, seed: 'SEMILLA-B', count: 30 });

  assert.equal(exA.count, 30);
  assert.equal(exB.count, 30);
  assert.notDeepEqual(exA.items.map((x) => x.origIndex), exB.items.map((x) => x.origIndex));

  for (const item of [...exA.items, ...exB.items]) {
    const orig = questions[item.origIndex];
    assert.equal(item.o[item.a], orig.o[orig.a], `Respuesta remapeada fiel en Q#${item.origIndex}`);
  }
});

test('Filtrado por bloque: tope en bloques >= 30 y entrega completa en bloques < 30', () => {
  const { blocks, questions } = extractBank('tests/impactos-medioambientales/index.html');
  const exComb = generateSeededExam({ questions, blocks, seed: 'BLOQUE-COMB', count: 30, blockIds: ['comb'] });
  assert.equal(exComb.count, 30);
  assert.equal(exComb.available, 37);
  assert.ok(exComb.items.every((item) => item.block === 'comb'));

  const exRec = generateSeededExam({ questions, blocks, seed: 'BLOQUE-REC', count: 30, blockIds: ['rec'] });
  assert.equal(exRec.count, 10);
  assert.equal(exRec.available, 10);
  assert.ok(exRec.items.every((item) => item.block === 'rec'));
});

test('Filtrado por examen específico en Impactos Medioambientales', () => {
  const { blocks, questions } = extractBank('tests/impactos-medioambientales/index.html');
  const exE2 = generateSeededExam({ questions, blocks, seed: 'EXAM-E2', examId: 'e2', count: 30 });
  assert.ok(exE2.count > 0 && exE2.count <= 30);
  for (const item of exE2.items) {
    assert.ok(questions[item.origIndex].x.includes('e2'));
  }
});
