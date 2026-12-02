// DSL de circuitos: datos puros (rejilla de 1 = 40 px, y hacia abajo). Sin DOM.
import { fmt } from './num.js';

export const ANCHO_CAR = 0.17; // ancho estimado de un carácter de 12 px, en unidades de rejilla
export const ALTO_LINEA = 0.42;

const u = (p, k, ud, nombre = k) => (p?.[k] == null ? null : `${nombre} = ${fmt(p[k])} ${ud}`);
const quita = (...xs) => xs.filter((x) => x != null);

const wire = (id, ...pts) => ({ id, t: 'wire', pts });
const sym = (id, t, de, a, etiqueta, lado) => ({ id, t, de, a, ...(etiqueta ? { etiqueta } : {}), ...(lado ? { lado } : {}) });
const box = (id, x, y, w, h, lineas) => ({ id, t: 'box', x, y, w, h, lineas });
const texto = (id, x, y, lineas) => ({ id, t: 'texto', x, y, lineas });
const borne = (id, x, y) => ({ id, t: 'borne', pts: [[x, y]] });
const flecha = (id, de, a) => ({ id, t: 'flecha', de, a });
const circ = (id, w, h, elementos, pasos = {}) => ({ id, w, h, elementos, pasos });

// Caja de un elemento (sin etiquetas) y de su etiqueta, en unidades de rejilla, para comprobar que caben en el viewBox.
export function cajaTexto(x, y, lineas, ancla = 'middle') {
  const w = Math.max(...lineas.map((l) => l.replace(/_/g, '').length)) * ANCHO_CAR;
  const h = lineas.length * ALTO_LINEA;
  const x0 = ancla === 'start' ? x : ancla === 'end' ? x - w : x - w / 2;
  return { x0, y0: y - h / 2, x1: x0 + w, y1: y + h / 2 };
}

// Posición de la etiqueta de un símbolo: perpendicular al eje; en vertical arriba = izquierda y abajo = derecha.
export function posEtiqueta(e) {
  const [x0, y0] = e.de, [x1, y1] = e.a;
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const vert = x0 === x1;
  const arriba = e.lado !== 'abajo';
  if (vert) return { x: arriba ? mx - 0.6 : mx + 0.6, y: my, ancla: arriba ? 'end' : 'start' };
  return { x: mx, y: arriba ? my - 0.65 : my + 0.7, ancla: 'middle' };
}

export function cajasDe(e) {
  const c = [];
  if (e.pts) c.push(...e.pts.map(([x, y]) => ({ x0: x, y0: y, x1: x, y1: y })));
  if (e.de) c.push({ x0: e.de[0], y0: e.de[1], x1: e.de[0], y1: e.de[1] }, { x0: e.a[0], y0: e.a[1], x1: e.a[0], y1: e.a[1] });
  if (e.t === 'box') c.push({ x0: e.x, y0: e.y, x1: e.x + e.w, y1: e.y + e.h });
  if (e.t === 'texto') c.push(cajaTexto(e.x, e.y, e.lineas));
  if (e.etiqueta && e.de) { const p = posEtiqueta(e); c.push(cajaTexto(p.x, p.y, [e.etiqueta], p.ancla)); }
  return c;
}

// Cabecera común: FV a la izquierda (x=1), carril superior y=1.5, inferior y=4.5.
const pv = (p) => sym('pv1', 'pv', [1, 1.5], [1, 4.5]);

function nodo(p = {}) {
  return circ('nodo', 10, 6, [
    sym('bat1', 'battery', [1, 1.5], [1, 4.5], u(p, 'Vbat', 'V', 'V_bat'), 'abajo'),
    sym('Rs', 'R', [1, 1.5], [5, 1.5], 'R_s', 'arriba'),
    wire('w1', [5, 1.5], [6, 1.5]), wire('w2', [1, 4.5], [6, 4.5]),
    flecha('i1', [2.3, 2.05], [3.7, 2.05]), texto('ti', 3, 2.55, ['i(t)']),
    box('box1', 6, 0.7, 3, 4.5, ['Nodo', 'sensor', 'P(t)']),
  ], { Pmed: ['box1'], C_Ah: ['bat1'], E_J: ['box1'] });
}

function pack(p = {}) {
  const ns = p.ns ? Math.min(p.ns, 3) : 2, np = p.np ? Math.min(p.np, 3) : 2;
  const els = [];
  for (let j = 0; j < np; j++) {
    const x = 1 + j * 1.8;
    for (let i = 0; i < ns; i++) els.push(sym(`B${j}_${i}`, 'battery', [x, 1.5 + i * 1.5], [x, 3 + i * 1.5]));
  }
  const yb = 1.5 + ns * 1.5, xf = 1 + (np - 1) * 1.8, xl = xf + 2.4;
  els.push(wire('wt', [1, 1.5], [xl, 1.5]), wire('wb', [1, yb], [xl, yb]), sym('carga', 'R', [xl, 1.5], [xl, yb], 'Carga', 'abajo'));
  els.push(texto('tn', (1 + xf) / 2 + 0.3, yb + 0.8, [p.ns && p.np ? `n_s = ${p.ns}, n_p = ${p.np}` : 'n_s x n_p']));
  if (p.Vbat != null) els.push(texto('tv', (1 + xf) / 2 + 0.3, 0.7, [u(p, 'Vbat', 'V', 'V_bat')]));
  return circ('pack', xl + 3, yb + 1.5, els, { Pmed: ['carga'], C_Ah: ['B0_0'] });
}

function celda_sc(p = {}) {
  const c = p.celda || {};
  const fuente = c.V == null ? 'V' : u(c, 'V', 'V');
  return circ('celda_sc', 11, 6, [
    sym('V1', 'V', [1, 1.5], [1, 4.5], fuente, 'abajo'),
    sym('Rs', 'R', [1, 1.5], [5, 1.5], p.Rs == null ? 'R_s' : u(p, 'Rs', 'Ω', 'R_s'), 'arriba'),
    wire('w1', [5, 1.5], [8, 1.5]), sym('C1', 'C', [8, 1.5], [8, 4.5], u(c, 'C', 'F', 'C'), 'abajo'),
    wire('w2', [1, 4.5], [8, 4.5]),
    ...(c.Imax == null ? [] : [texto('ti', 5, 3, [u(c, 'Imax', 'A', 'I_max')])]),
  ], { ns: ['C1'], np: ['C1'], n: ['C1'], peso: ['C1'], Imax: ['C1', 'Rs'] });
}

function banco_sc(p = {}) {
  const cel = (p.ns && p.np) ? { ns: Math.min(p.ns, 3), np: Math.min(p.np, 3) } : null;
  const els = [];
  const w = 10, h = cel ? 2.6 + cel.ns * 1.5 : 6;
  if (cel) {
    for (let j = 0; j < cel.np; j++) {
      const x = 2 + j * 1.6;
      for (let i = 0; i < cel.ns; i++) {
        const y0 = 1.5 + i * 1.5;
        els.push(sym(`C${j}_${i}`, 'C', [x, y0], [x, y0 + 1.5]));
      }
    }
    const yb = 1.5 + cel.ns * 1.5, xf = 2 + (cel.np - 1) * 1.6;
    els.push(wire('wt', [0.8, 1.5], [xf, 1.5]), wire('wb', [0.8, yb], [xf, yb]));
    els.push(texto('tn', 4, 1.5 + cel.ns * 1.5 + 0.8, [`n_s = ${p.ns}, n_p = ${p.np}`]));
  } else {
    els.push(wire('wt', [0.8, 1.5], [3, 1.5]), wire('wb', [0.8, 4.5], [3, 4.5]), box('box1', 3, 0.9, 3, 4.2, ['Banco', 'n_s serie', 'n_p paralelo']));
  }
  const yb = cel ? 1.5 + cel.ns * 1.5 : 4.5;
  els.push(texto('tv', 7.5, cel ? (1.5 + yb) / 2 : 3, quita(u(p, 'Vmax', 'V', 'V_max'), u(p, 'C_T', 'F', 'C_T'), u(p, 'E_J', 'J', 'E'))));
  els.push({ id: 'bornes', t: 'texto', x: 0.7, y: yb + 0.6, lineas: [] });
  return circ('banco_sc', w, h, els.filter((e) => e.t !== 'texto' || e.lineas.length), { E_J: [cel ? 'wt' : 'box1', 'tv'], C_T: [cel ? 'wt' : 'box1', 'tv'] });
}

function panel_carga(p = {}) {
  const dat = quita(u(p, 'Isc', 'A', 'I_sc'), u(p, 'Voc', 'V', 'V_oc'), u(p, 'I1', 'A', 'I_1'), u(p, 'V1', 'V', 'V_1'));
  let carga;
  if (p.IL != null) carga = sym('carga', 'I', [7, 1.5], [7, 4.5], u(p, 'IL', 'A', 'I_L'), 'abajo');
  else if (p.Vbat != null && p.RL == null) carga = sym('carga', 'battery', [7, 1.5], [7, 4.5], u(p, 'Vbat', 'V', 'V_bat'), 'abajo');
  else carga = sym('carga', 'R', [7, 1.5], [7, 4.5], p.RL == null ? 'R' : u(p, 'RL', 'Ω', 'R'), 'abajo');
  return circ('panel_carga', 11, 6, [
    sym('pv1', 'pv', [1, 1.5], [1, 4.5]), texto('tp', 3.6, 3, dat),
    wire('w1', [1, 1.5], [7, 1.5]), wire('w2', [1, 4.5], [7, 4.5]), carga,
  ], { v: ['pv1', 'carga'], i: ['pv1', 'carga'], modo: ['carga'] });
}

function modulos(p = {}) {
  const ns = Math.min(p.ns || 2, 3), np = Math.min(p.np || 2, 3);
  const els = [];
  for (let j = 0; j < np; j++) {
    const x = 1 + j * 2;
    for (let i = 0; i < ns; i++) els.push(sym(`pv${j}_${i}`, 'pv', [x, 1.5 + i * 1.6], [x, 3.1 + i * 1.6]));
  }
  const yb = 1.5 + ns * 1.6, xf = 1 + (np - 1) * 2, xr = xf + 2.2;
  els.push(wire('wt', [1, 1.5], [xr, 1.5]), wire('wb', [1, yb], [xr, yb]), sym('R1', 'R', [xr, 1.5], [xr, yb], p.R == null ? 'R' : u(p, 'R', 'Ω'), 'abajo'));
  els.push(texto('tn', 3, yb + 0.7, [`${ns} en serie, ${np} ramas`]));
  return circ('modulos', xr + 3, yb + 1.5, els, { ns: ['pv0_0'], np: ['pv0_0'], n: ['pv0_0'] });
}

function equivalentes(p = {}) {
  return circ('equivalentes', 15, 6, [
    sym('IN', 'I', [1, 1.5], [1, 4.5], 'I_N = I_sc', 'abajo'),
    wire('a1', [1, 1.5], [3.5, 1.5]), sym('RN', 'R', [3.5, 1.5], [3.5, 4.5], 'R_N', 'abajo'), wire('a2', [3.5, 4.5], [1, 4.5]),
    wire('a3', [3.5, 1.5], [5.5, 1.5]), wire('a4', [3.5, 4.5], [5.5, 4.5]), borne('o1', 5.5, 1.5), borne('o2', 5.5, 4.5),
    texto('tN', 3, 5.5, ['Equivalente Norton']),
    sym('Vth', 'V', [8.5, 1.5], [8.5, 4.5], 'V_th = V_oc', 'abajo'),
    sym('Rth', 'R', [8.5, 1.5], [12.5, 1.5], 'R_th', 'arriba'), wire('b1', [12.5, 1.5], [13.5, 1.5]),
    wire('b2', [8.5, 4.5], [13.5, 4.5]), borne('o3', 13.5, 1.5), borne('o4', 13.5, 4.5), texto('tT', 11, 5.5, ['Equivalente Thevenin']),
  ]);
}

function panel_tres_cargas(p = {}) {
  const t = p.carga;
  const carga = t === 'corriente' ? sym('carga', 'I', [6, 1.5], [6, 4.5], u(p, 'IL', 'A', 'I_L') || 'I_L', 'abajo')
    : t === 'resistencia' ? sym('carga', 'R', [6, 1.5], [6, 4.5], u(p, 'RL', 'Ω', 'R') || 'R', 'abajo')
    : sym('carga', 'battery', [6, 1.5], [6, 4.5], u(p, 'Vbat', 'V', 'V_bat') || 'V_bat', 'abajo');
  return circ('panel_tres_cargas', 10, 6, [
    sym('pv1', 'pv', [1, 1.5], [1, 4.5]), wire('w1', [1, 1.5], [6, 1.5]), wire('w2', [1, 4.5], [6, 4.5]), carga,
  ], { v: ['pv1', 'carga'], i: ['pv1', 'carga'], modo: ['carga'] });
}

function convertidor(p = {}) {
  return circ('convertidor', 12, 6, [
    sym('pv1', 'pv', [1, 1.5], [1, 4.5]), texto('tp', 2.6, 3, quita(u(p, 'Isc', 'A', 'I_sc'), u(p, 'Voc', 'V', 'V_oc'))),
    wire('w1', [1, 1.5], [3.8, 1.5]), wire('w2', [1, 4.5], [3.8, 4.5]),
    box('box1', 3.8, 0.8, 2.8, 4.4, ['Convertidor', 'DC/DC', p.eta == null ? 'η' : `η = ${fmt(p.eta)} %`]),
    wire('w3', [6.6, 1.5], [9.2, 1.5]), wire('w4', [6.6, 4.5], [9.2, 4.5]),
    flecha('i1', [7.4, 1.05], [8.6, 1.05]), texto('ti', 8, 0.5, [p.Iout == null ? 'I_out' : `I_out = ${fmt(p.Iout)} A`]),
    sym('bat1', 'battery', [9.2, 1.5], [9.2, 4.5], u(p, 'Vbat', 'V', 'V_bat'), 'abajo'),
  ], { Pout: ['bat1', 'box1'], Pin: ['pv1', 'box1'], v_fc: ['pv1'], i_fc: ['pv1'], v_ft: ['box1'], i_ft: ['box1'] });
}

function puente(p = {}) {
  return circ('puente', 12, 6, [
    sym('bat1', 'battery', [1, 1.5], [1, 4.5], u(p, 'VDC', 'V', 'V_DC'), 'abajo'),
    wire('w1', [1, 1.5], [4, 1.5]), wire('w2', [1, 4.5], [4, 4.5]),
    box('box1', 4, 0.8, 3.5, 4.4, ['Puente', 'completo', '4 interruptores']),
    wire('w3', [7.5, 1.5], [9, 1.5]), wire('w4', [7.5, 4.5], [9, 4.5]),
    texto('tv', 10, 3, ['v_inv(t)']),
  ]);
}

function armonicos(p = {}) {
  return circ('armonicos', 15, 6, [
    sym('src', 'ac', [1, 1.5], [1, 4.5], quita(u(p, 'VDC', 'V', 'V_DC')).join('') || 'v(t)', 'abajo'),
    sym('L1', 'L', [1, 1.5], [5, 1.5], p.L_mH == null ? 'L' : `L = ${fmt(p.L_mH)} mH`, 'arriba'),
    wire('w1', [5, 1.5], [7, 1.5]), sym('R1', 'R', [7, 1.5], [7, 4.5], p.R == null ? 'R' : u(p, 'R', 'Ω'), 'abajo'),
    wire('w2', [1, 4.5], [7, 4.5]),
    flecha('i1', [2.3, 2.05], [3.7, 2.05]), texto('ti', 3, 2.55, ['i(t)']),
    texto('tv', 11, 3, ['v(t) = Σ v_k', p.k == null ? 'k = 1, 3, 5...' : `k = ${fmt(p.k)}`]),
  ], { V1: ['src'], Vk: ['src', 'tv'], I1: ['L1', 'i1'], Ik: ['L1', 'i1'] });
}

function inversor_red(p = {}) {
  return circ('inversor_red', 12.5, 6.25, [
    sym('bat1', 'battery', [1, 1.5], [1, 4.5], u(p, 'VDC', 'V', 'V_DC'), 'abajo'),
    wire('w1', [1, 1.5], [3.6, 1.5]), wire('w2', [1, 4.5], [3.6, 4.5]),
    box('box1', 3.6, 0.8, 2.3, 4.4, ['Inversor', 'onda', 'cuadrada']),
    wire('w3', [5.9, 1.5], [6.4, 1.5]),
    sym('L1', 'L', [6.4, 1.5], [8.8, 1.5], p.L_mH == null ? 'L' : `L = ${fmt(p.L_mH)} mH`, 'arriba'),
    flecha('i1', [7, 2.1], [8.2, 2.1]), texto('ti', 7.6, 2.6, ['i_1']),
    wire('w4', [8.8, 1.5], [9.2, 1.5]),
    sym('red', 'ac', [9.2, 1.5], [9.2, 4.5], u(p, 'Vred', 'V', 'v_red') || 'v_red', 'abajo'),
    texto('tf', 10.4, 3.6, p.f == null ? [] : [`${fmt(p.f)} Hz`]),
    wire('w5', [5.9, 4.5], [9.2, 4.5]),
    texto('tv', 6.5, 3, ['v_inv']),
  ].filter((e) => e.t !== 'texto' || e.lineas.length), { V1: ['box1'], Vk: ['box1'], I1: ['L1', 'i1'], Ik: ['L1', 'i1'], P: ['red'], FP_inv: ['box1'], FP_red: ['red'], phi: ['L1'] });
}

export const CIRCUITOS = { nodo, pack, celda_sc, banco_sc, panel_carga, modulos, equivalentes, panel_tres_cargas, convertidor, puente, armonicos, inversor_red };
