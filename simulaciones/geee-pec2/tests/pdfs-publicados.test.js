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

// Guarda contra deriva: los "Resultado" de cada PDF deben ser los del motor para la semilla canónica.
import { execFileSync } from 'node:child_process';
import { generarReto } from '../engine/misiones.js';
import { fmt } from '../engine/num.js';
import { GENERADORES } from '../engine/ejercicios.js';
import { SEMILLAS_SIM } from '../screens/simulacro.js';

let hayPdftotext = true;
try { execFileSync('pdftotext', ['-v'], { stdio: 'pipe' }); } catch { hayPdftotext = false; }
const resultados = (url) => [...execFileSync('pdftotext', ['-layout', new URL(url.slice(1), RAIZ).pathname, '-'], { encoding: 'utf8' }).matchAll(/Resultado:\s*(\S+)/g)].map((x) => x[1]);
const esperado = (ej, ids) => ids.map((id) => ej.pasos.find((p) => p.id === id)).filter((p) => p.tipo !== 'fasor').map((p) => fmt(p.valor));

test('los PDFs de los retos coinciden con el motor', { skip: !hayPdftotext && 'pdftotext no está instalado: no se puede comprobar la deriva' }, () => {
  for (const m of MISIONES) {
    const { ej, pasos } = generarReto(m.id, `pec2-${m.id}`);
    const got = resultados(urlPdfReto(m.id)).filter((v) => v !== '');
    for (const v of esperado(ej, pasos)) assert.ok(got.includes(v), `${m.id}: ${v} no está en el PDF`);
  }
});

test('el PDF del simulacro coincide con el motor', { skip: !hayPdftotext && 'pdftotext no está instalado' }, () => {
  const got = resultados(urlPdfSimulacro());
  for (const b of Object.keys(SEMILLAS_SIM)) {
    const ej = GENERADORES[b](SEMILLAS_SIM[b]);
    for (const v of esperado(ej, ej.pasos.map((p) => p.id))) assert.ok(got.includes(v), `${b}: ${v}`);
  }
});
