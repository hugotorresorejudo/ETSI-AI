import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const raiz = new URL('../', import.meta.url);
const json = f => JSON.parse(readFileSync(new URL(f, raiz), 'utf8'));
const { universidades, examenes } = json('examenes/examenes.json');
const { titulaciones } = json('asignaturas/planes.json');
const catalogo = json('asignaturas/catalogo.json');

test('cada examen está completo y apunta a una asignatura y un PDF que existen', () => {
  const conEscuela = universidades.flatMap(u => u.escuelas.flatMap(e => e.titulaciones));
  for (const x of examenes) {
    const id = `${x.asignatura}: ${x.titulo}`;
    assert.ok(conEscuela.includes(x.titulacion), `${id}: titulación sin escuela`);
    const plan = titulaciones.find(t => t.id === x.titulacion);
    assert.ok(plan?.asignaturas.some(a => a.slug === x.asignatura), `${id}: asignatura fuera de planes.json`);
    assert.ok(['final', 'parcial', 'practica'].includes(x.tipo), `${id}: tipo`);
    assert.ok(['oficial', 'modelo'].includes(x.origen), `${id}: origen`);
    assert.ok(x.origen !== 'oficial' || x.autoriza, `${id}: un examen oficial necesita «autoriza»`);
    assert.equal(typeof x.solucion, 'boolean', `${id}: solucion`);
    assert.ok(Number.isInteger(x.anio) && x.convocatoria !== undefined, `${id}: año o convocatoria`);
    assert.ok(existsSync(new URL(x.ruta, raiz)), `${id}: falta ${x.ruta}`);
  }
});

test('no hay repetidos ni simulacros del catálogo fuera del Banco', () => {
  const rutas = examenes.map(x => x.ruta);
  assert.equal(new Set(rutas).size, rutas.length);
  const sims = catalogo.asignaturas.flatMap(a => a.docs).filter(d => d.cat === 'simulacros');
  assert.deepEqual(sims.filter(d => !rutas.includes(d.ruta)).map(d => d.ruta), []);
});

test('las hojas de la cabecera abren exámenes que están en el Banco', () => {
  const html = readFileSync(new URL('examenes/index.html', raiz), 'utf8');
  const hojas = [...html.matchAll(/<a href="\/(asignaturas\/[^"]+\.pdf)"[^>]*><img src="\/([^"]+)"/g)];
  assert.equal(hojas.length, 3);
  for (const [, pdf, img] of hojas) {
    assert.ok(examenes.some(x => x.ruta === pdf), pdf);
    assert.ok(existsSync(new URL(img, raiz)), img);
  }
});
