import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const raiz = new URL('../', import.meta.url);
const lee = f => readFileSync(new URL(f, raiz), 'utf8');
const { asignaturas } = JSON.parse(lee('asignaturas/catalogo.json'));
const { examenes } = JSON.parse(lee('examenes/examenes.json'));
const html = lee('index.html');

test('las cifras de la portada coinciden con los datos', () => {
  const docs = asignaturas.reduce((n, a) => n + a.docs.length, 0);
  assert.ok(html.includes(`${asignaturas.length} asignaturas | ${docs} documentos`));
  assert.ok(html.includes(`${new Set(examenes.map(x => x.asignatura)).size} asignaturas | ${examenes.length} modelos`));
});

const paginas = ['tests', 'quienes-somos', 'metodologia', 'participa', 'proposito'].map(p => lee(`${p}/index.html`)).join('');

test('los enlaces internos de la portada y las páginas del proyecto existen', () => {
  for (const [, r] of (html + paginas).matchAll(/(?:href|src)="\/([^"?#]*)/g))
    assert.ok(existsSync(new URL(r.endsWith('/') || !r ? r + 'index.html' : r, raiz)), `/${r}`);
});

test('la estantería de /recursos/ coincide con el catálogo', () => {
  const rec = lee('recursos/index.html');
  const docs = asignaturas.flatMap(a => a.docs);
  for (const a of asignaturas)
    assert.ok(rec.includes(`<li style="--docs:${a.docs.length}"><a href="/asignaturas/${a.slug}/"`), a.slug);
  for (const n of [asignaturas.length, docs.length, docs.reduce((s, d) => s + d.paginas, 0)])
    assert.ok(rec.includes(`<div><b>${n}</b>`), String(n));
});
