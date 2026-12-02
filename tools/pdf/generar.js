// Generador de PDFs de retos: node tools/pdf/generar.js [--id 1.2 | --simulacro] [--out dir]. Los números salen del motor.
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fmt } from '../../simulaciones/geee-pec2/engine/num.js';
import { rellenar } from '../../simulaciones/geee-pec2/content.js';
import { MISIONES, misionPorId, generarReto } from '../../simulaciones/geee-pec2/engine/misiones.js';
import { GENERADORES } from '../../simulaciones/geee-pec2/engine/ejercicios.js';
import { CIRCUITOS } from '../../simulaciones/geee-pec2/engine/circuitos.js';
import { SEMILLAS_SIM } from '../../simulaciones/geee-pec2/screens/simulacro.js';
import { tx, circuitoEntorno } from './circuitikz.js';

const AQUI = dirname(fileURLToPath(import.meta.url));
const CONT = join(AQUI, '../../simulaciones/geee-pec2/content/es');
const json = (r) => JSON.parse(readFileSync(join(CONT, r), 'utf8'));
const PLANTILLA = () => readFileSync(join(AQUI, 'plantilla.tex'), 'utf8');
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const LETRAS = 'abcdefghijklmnopqrstuvwxyz';

export const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const nombrePdf = (id) => `geee-pec2-${id}-${slug(misionPorId(id).titulo)}.pdf`;
const valores = (ej) => Object.fromEntries(ej.pasos.map((p) => [p.id, p.valor]));
const valorTex = (p) => (p.tipo === 'fasor' ? `${fmt(p.valor.mag)} $\\angle$ ${fmt(p.valor.deg)}$^\\circ$` : fmt(p.valor));

function circuitoDe(ej, idCirc) {
  const params = { ...ej.params, ...Object.fromEntries(ej.pasos.map((p) => [p.id, p.valor])) };
  const c = CIRCUITOS[idCirc](params);
  const ids = new Set(ej.pasos.flatMap((p) => c.pasos[p.id] || []));
  return circuitoEntorno(c, { destacar: [...ids] });
}

// Bloque de un ejercicio: enunciado, esquema, resolución por pasos y error típico más probable.
function ejercicioTex(ej, ids, idCirc, cabecera) {
  const T = json(`ejercicios/${ej.bloque}.json`), M = json('mentora.json');
  const vals = valores(ej);
  const pasos = ej.pasos.filter((p) => ids.includes(p.id));
  const enun = rellenar(T.enunciados[ej.variante], { param: ej.params });
  const res = pasos.map((p, i) => {
    const t = T.pasos[p.id] || {};
    return `\\textbf{${LETRAS[i]})} ${tx(t.etiqueta || p.id)}\n\\[ ${p.tex} \\]\n${p.sustitucion ? `Sustitución: ${tx(p.sustitucion)}\\par\n` : ''}Resultado: \\textbf{${valorTex(p)}} ${tx(p.unidad)}\\par\n${t.explicacion ? `{\\small\\color{gris} ${tx(rellenar(t.explicacion, { param: ej.params, paso: vals }))}}\\par` : ''}`;
  }).join('\n\\medskip\n');
  let err = '';
  for (const p of pasos) {
    const e = p.errores.find((x) => M.frases.porError[x.id]);
    if (e) { err = `\\begin{tarjeta}\\textbf{Error típico.} ${tx(M.frases.porError[e.id])} Con ese error obtendrías ${fmt(e.valor)} ${tx(p.unidad)} en ${tx(p.id)}.\\end{tarjeta}`; break; }
  }
  return `{\\large\\bfseries ${cabecera}}\\par\n${tx(enun)}\\par\n\\begin{marco}\\centering\n${circuitoDe(ej, idCirc)}\n\\end{marco}\n\\seccion{Resolución}\n${res}\n${err}`;
}

function documento({ cab, tipo, titulo, filas, cuerpo, logo }) {
  const iconos = filas.map(([i, t]) => `\\fila{${i}}{${tx(t)}}`).join('\n');
  return PLANTILLA().replace('@@CAB@@', tx(cab)).replace('@@TIPO@@', tx(tipo)).replace('@@LOGO@@', logo)
    .replace('@@PORTADA_TITULO@@', tx(titulo)).replace('@@FILAS@@', iconos).replace('@@CUERPO@@', cuerpo);
}
const hoy = () => { const d = new Date(); return `${MESES[d.getMonth()]} ${d.getFullYear()}`; };
const filasBase = (...extra) => [[0, 'Gestión Electrónica de la Energía Eléctrica'], ...extra, [2, 'Máster Universitario en Ingeniería de la Energía'], [3, 'ETSI Minas y Energía'], [5, hoy()]];
const LOGO = 'assets/logo-horizontal-color.pdf';

export function reto2tex(id, seed = `pec2-${id}`, { logo = LOGO } = {}) {
  const m = misionPorId(id), { ej, pasos } = generarReto(id, seed);
  return documento({ cab: `GEEE | PEC2 | Reto ${id}`, tipo: 'Resoluciones', titulo: 'Reto resuelto', logo,
    filas: filasBase([1, `PEC2 | Reto ${id}: ${m.titulo}`], [4, `Semilla ${seed}`]),
    cuerpo: ejercicioTex(ej, pasos, m.circuito, `Reto ${id}. ${tx(m.titulo)}`) });
}

const SIM = [['b1', SEMILLAS_SIM.b1, 'banco_sc'], ['b2', SEMILLAS_SIM.b2, 'panel_carga'], ['b3', SEMILLAS_SIM.b3, 'inversor_red']];
export function simulacro2tex({ logo = LOGO } = {}) {
  const cuerpo = SIM.map(([b, seed, c], i) => {
    const ej = GENERADORES[b](seed);
    const circ = ej.variante === 'convertidor' ? 'convertidor' : c;
    return ejercicioTex(ej, ej.pasos.map((p) => p.id), circ, `Ejercicio ${i + 1} (${ej.puntos} puntos)`);
  }).join('\n\\newpage\n');
  return documento({ cab: 'GEEE | PEC2 | Simulacro', tipo: 'Resoluciones', titulo: 'Simulacro resuelto', logo,
    filas: filasBase([1, 'PEC2 | Simulacro de examen: tres ejercicios, 3 + 3 + 4 puntos'], [4, SIM.map((s) => s[1]).join(', ')]), cuerpo });
}

function compilar(tex, destino) {
  const dir = mkdtempSync(join(tmpdir(), 'pec2pdf-'));
  mkdirSync(join(dir, 'assets'));
  copyFileSync(join(AQUI, 'assets/logo-horizontal-color.pdf'), join(dir, 'assets/logo-horizontal-color.pdf'));
  writeFileSync(join(dir, 'doc.tex'), tex);
  for (let i = 0; i < 2; i++) {
    try { execFileSync('pdflatex', ['-interaction=nonstopmode', '-halt-on-error', 'doc.tex'], { cwd: dir, stdio: 'pipe' }); }
    catch { throw new Error(`pdflatex falló:\n${readFileSync(join(dir, 'doc.log'), 'utf8').split('\n').filter((l) => l.startsWith('!') || l.startsWith('l.')).slice(0, 6).join('\n')}`); }
  }
  copyFileSync(join(dir, 'doc.pdf'), destino);
  return destino;
}

export function generarPdf({ id, simulacro, out }) {
  mkdirSync(out, { recursive: true });
  return compilar(simulacro ? simulacro2tex() : reto2tex(id), join(out, simulacro ? 'geee-pec2-simulacro.pdf' : nombrePdf(id)));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), val = (k) => (a.includes(k) ? a[a.indexOf(k) + 1] : undefined);
  const out = resolve(val('--out') || 'pdf');
  const ids = a.includes('--simulacro') ? [null] : val('--id') ? [val('--id')] : MISIONES.map((m) => m.id);
  for (const id of ids) console.log(generarPdf({ id, simulacro: id === null, out }));
}
