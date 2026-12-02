import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { MISIONES } from '../engine/misiones.js';
import { urlPdfReto, urlPdfSimulacro } from '../ui/PrintView.js';
import { PDF_SIMULACRO } from '../screens/simulacro.js';
import { nombrePdf } from '../../../tools/pdf/generar.js';

const RAIZ = new URL('../../../', import.meta.url);
const enDisco = (url) => existsSync(new URL(url.slice(1), RAIZ));

test('cada misión tiene su PDF en disco y el enlace del juego apunta a él', () => {
  for (const m of MISIONES) {
    const u = urlPdfReto(m.id);
    assert.ok(u.endsWith(nombrePdf(m.id)), `nombre ${m.id}`);
    assert.ok(enDisco(u), `falta ${u}`);
  }
  assert.equal(PDF_SIMULACRO, urlPdfSimulacro());
  assert.ok(enDisco(PDF_SIMULACRO));
});

test('la página de la asignatura enlaza los 18 PDFs de la PEC2', () => {
  const html = readFileSync(new URL('asignaturas/gestion-electronica-energia-electrica/index.html', RAIZ), 'utf8');
  for (const u of [...MISIONES.map((m) => urlPdfReto(m.id)), urlPdfSimulacro()]) assert.ok(html.includes(`href="${u}"`), u);
});
