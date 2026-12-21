import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const { generateSeededExam } = require('../assets/examen-imprimible.js');

function extractBank(relPath) {
  const html = readFileSync(new URL(`../${relPath}`, import.meta.url), 'utf8');
  const blocks = JSON.parse(html.match(/const BLOCKS = (\[.*?\]);\r?\n/)[1]);
  const exams = JSON.parse(html.match(/const EXAMS = (\[.*?\]);\r?\n/)[1]);
  const questions = JSON.parse(html.match(/const QS = (\[.*?\]);\r?\n/)[1]);
  const diagMatch = html.match(/const DIAG = (\{.*?\});\r?\n/);
  const diagrams = diagMatch ? JSON.parse(diagMatch[1]) : {};
  return { blocks, exams, questions, diagrams };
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

test('Auto-inicialización en navegador: pasa root al wrapper UMD y gestiona panel y clase de impresión', () => {
  const { blocks, exams, questions, diagrams } = extractBank('tests/impactos-medioambientales/index.html');
  const scriptSrc = readFileSync(new URL('../assets/examen-imprimible.js', import.meta.url), 'utf8');

  function makeClassList() {
    const classes = new Set();
    return {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c)
    };
  }

  function makeElement(tagName) {
    const attrs = {};
    const listeners = {};
    const subNodes = {};
    let html = '';

    const el = {
      tagName: tagName.toUpperCase(),
      id: '',
      type: '',
      className: '',
      hidden: false,
      disabled: false,
      value: '',
      checked: false,
      textContent: '',
      children: [],
      parentNode: null,
      nextSibling: null,
      classList: makeClassList(),
      setAttribute: (k, v) => { attrs[k] = String(v); },
      getAttribute: (k) => (k in attrs ? attrs[k] : null),
      scrollIntoView: () => {},
      addEventListener: (ev, fn) => {
        if (!listeners[ev]) listeners[ev] = [];
        listeners[ev].push(fn);
      },
      click: () => {
        for (const fn of listeners.click || []) fn();
      },
      appendChild: (child) => {
        child.parentNode = el;
        el.children.push(child);
        if (child.id) nodesById.set(child.id, child);
        return child;
      },
      insertBefore: (newNode, refNode) => {
        newNode.parentNode = el;
        const idx = refNode ? el.children.indexOf(refNode) : -1;
        if (idx === -1) el.children.push(newNode);
        else el.children.splice(idx, 0, newNode);
        if (newNode.id) nodesById.set(newNode.id, newNode);
        return newNode;
      },
      querySelector: (selector) => {
        if (selector.startsWith('#')) return subNodes[selector.slice(1)] || null;
        if (selector.startsWith('.')) {
          return html.includes(selector.slice(1)) ? { className: selector.slice(1) } : null;
        }
        return null;
      }
    };

    Object.defineProperty(el, 'innerHTML', {
      get: () => html,
      set: (val) => {
        html = String(val);
        if (html.includes('id="epSeed"')) {
          const seedValMatch = html.match(/id="epSeed" value="([^"]*)"/);
          const ids = [
            'epSeed', 'epScope', 'epCount', 'epPenalty', 'epShuffleOpts',
            'epGenerate', 'epPrint', 'epCopySeed', 'epNewSeed', 'epClose',
            'epStatus', 'examPrintOutput'
          ];
          for (const id of ids) {
            if (!subNodes[id]) subNodes[id] = makeElement('div');
            subNodes[id].id = id;
          }
          subNodes.epSeed.value = seedValMatch ? seedValMatch[1] : 'ETSIAI-2026-1001';
          subNodes.epScope.options = [{ textContent: 'Todo el banco activo' }];
          subNodes.epScope.selectedIndex = 0;
          subNodes.epScope.value = 'all';
          subNodes.epCount.value = '30';
          subNodes.epPenalty.value = 'third';
          subNodes.epShuffleOpts.checked = true;
        }
      }
    });

    return el;
  }

  const nodesById = new Map();
  const wrapper = makeElement('div');
  const controls = makeElement('div');
  controls.id = 'controls';
  const setup = makeElement('div');
  setup.id = 'setup';
  wrapper.appendChild(controls);
  wrapper.appendChild(setup);

  const body = makeElement('body');
  let printCalls = 0;

  const sandbox = {
    Math,
    Date,
    Array,
    Number,
    String,
    Object,
    RegExp,
    navigator: {},
    ETSIAI_EXAM_PRINT_CONFIG: {
      title: 'Impactos Medioambientales',
      blocks,
      exams,
      questions,
      diagrams
    },
    document: {
      readyState: 'complete',
      body,
      getElementById: (id) => nodesById.get(id) || null,
      createElement: (tag) => makeElement(tag),
      addEventListener: () => {}
    },
    print: () => {
      printCalls += 1;
    }
  };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;

  vm.runInNewContext(scriptSrc, sandbox);

  assert.ok(sandbox.ETSIAIExamPrint, 'Debe registrar ETSIAIExamPrint en el contexto global');
  const openBtn = nodesById.get('bExamPrintOpen');
  const panel = nodesById.get('examPrintPanel');
  assert.ok(openBtn, 'Debe insertar el botón #bExamPrintOpen dentro de #controls');
  assert.equal(openBtn.textContent, 'Examen imprimible (semilla)');
  assert.ok(panel, 'Debe insertar #examPrintPanel tras #setup');
  assert.equal(panel.hidden, true);

  openBtn.click();
  assert.equal(panel.hidden, false);
  assert.equal(openBtn.getAttribute('aria-expanded'), 'true');
  assert.equal(body.classList.contains('has-exam-print-sheet'), true);

  const output = panel.querySelector('#examPrintOutput');
  const printBtn = panel.querySelector('#epPrint');
  const closeBtn = panel.querySelector('#epClose');
  assert.ok(output.innerHTML.includes('exam-print-sheet'), 'Debe renderizar la hoja del examen');
  assert.ok(output.innerHTML.includes('exam-print-answers'), 'Debe renderizar la hoja de soluciones');
  assert.equal((output.innerHTML.match(/class="exam-print-q"/g) || []).length, 30);
  assert.equal((output.innerHTML.match(/class="ep-key-cell"/g) || []).length, 30);
  assert.equal((output.innerHTML.match(/class="exam-print-sol"/g) || []).length, 0, "La hoja de soluciones solo lleva las letras");
  assert.equal(printBtn.disabled, false);

  printBtn.click();
  assert.equal(printCalls, 1, 'Al pulsar imprimir debe invocar root.print() sin error');

  closeBtn.click();
  assert.equal(panel.hidden, true);
  assert.equal(openBtn.getAttribute('aria-expanded'), 'false');
  assert.equal(body.classList.contains('has-exam-print-sheet'), false);

  openBtn.click();
  assert.equal(panel.hidden, false);
  assert.equal(body.classList.contains('has-exam-print-sheet'), true);
});

test('CSP: banco válido y generador imprimible con semilla', () => {
  const { blocks, exams, questions } = extractBank('tests/csp/index.html');
  const ids = new Set(blocks.map((b) => b.id));
  const exIds = new Set(exams.map((e) => e.id));
  for (const q of questions) {
    assert.ok(ids.has(q.b), `bloque desconocido: ${q.b}`);
    assert.equal(q.o.length, 4);
    assert.ok(Number.isInteger(q.a) && q.a >= 0 && q.a < 4);
    assert.ok(q.x.length > 0 && q.x.every((x) => exIds.has(x)));
  }
  assert.ok(questions.filter((q) => q.x.includes('sim')).length >= 60);
  assert.ok(questions.filter((q) => q.x.includes('ecu')).length >= 60);
  assert.ok(questions.filter((q) => q.x.includes('cmp')).length >= 60);
  const ex = generateSeededExam({ questions, blocks, seed: 'CSP-2026', count: 30 });
  assert.equal(ex.count, 30);
});
