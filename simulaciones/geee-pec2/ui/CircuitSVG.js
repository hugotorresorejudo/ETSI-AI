// Renderizador SVG de circuitos: una función pura que devuelve una cadena.
import { posEtiqueta, ALTO_LINEA } from '../engine/circuitos.js';

const MARINO = '#0B2545', CIELO = '#00A8E8', PX = 40, LEN = 48;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const n = (v) => Math.round(v * 100) / 100;

// "V_bat" -> V con subíndice bat.
function rico(s) {
  return esc(s).replace(/_([A-Za-z0-9]+)/g, '<tspan font-size="11.5" dy="3">$1</tspan><tspan dy="-3"></tspan>');
}
function txt(x, y, lineas, ancla, color, tam = 12) {
  const y0 = y - ((lineas.length - 1) * ALTO_LINEA) / 2;
  return lineas.map((l, i) => `<text x="${n(x * PX)}" y="${n((y0 + i * ALTO_LINEA) * PX + 4)}" text-anchor="${ancla}" font-size="${tam}" fill="${color}" stroke="none">${rico(l)}</text>`).join('');
}

// Símbolo en coordenadas locales (eje x a lo largo del elemento, longitud LEN).
const SIM = {
  R: 'M-24 0H-16L-12 -8L-4 8L4 -8L12 8L16 0H24',
  L: 'M-24 0H-16a4 4 0 0 1 8 0a4 4 0 0 1 8 0a4 4 0 0 1 8 0a4 4 0 0 1 8 0H24',
  C: 'M-24 0H-3M-3 -10V10M3 -10V10M3 0H24',
  battery: 'M-24 0H-4M-4 -12V12M4 -6V6M4 0H24',
  V: 'M-24 0H-14M14 0H24M-8 -4H-2M5 -4H11M8 -7V-1',
  I: 'M-24 0H-14M14 0H24M-7 0H7M3 -4L7 0L3 4',
  ac: 'M-24 0H-14M14 0H24M-9 0C-6 -9 -3 -9 0 0S6 9 9 0',
  pv: 'M-24 0H-16M16 0H24',
};
const CIRC = new Set(['V', 'I', 'ac']);

function dibuja(e, col, sw) {
  const a = `stroke="${col}" stroke-width="${sw}"`;
  if (e.t === 'wire') return `<polyline points="${e.pts.map(([x, y]) => `${n(x * PX)},${n(y * PX)}`).join(' ')}" fill="none" ${a} stroke-linejoin="round"/>`;
  if (e.t === 'box') {
    const r = `<rect x="${e.x * PX}" y="${e.y * PX}" width="${e.w * PX}" height="${e.h * PX}" fill="#FFFFFF" ${a}/>`;
    return r + txt(e.x + e.w / 2, e.y + e.h / 2, e.lineas, 'middle', MARINO);
  }
  if (e.t === 'texto') return txt(e.x, e.y, e.lineas, 'middle', MARINO);
  if (e.t === 'borne') return `<circle cx="${e.pts[0][0] * PX}" cy="${e.pts[0][1] * PX}" r="3.5" fill="#FFFFFF" ${a}/>`;
  const [x0, y0] = e.de.map((v) => v * PX), [x1, y1] = e.a.map((v) => v * PX);
  if (e.t === 'flecha') {
    const d = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d, uy = (y1 - y0) / d;
    const h = (s) => `${n(x1 - 7 * ux + s * 4 * -uy)},${n(y1 - 7 * uy + s * 4 * ux)}`;
    return `<path d="M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}M${h(1)}L${n(x1)} ${n(y1)}L${h(-1)}" fill="none" ${a}/>`;
  }
  // símbolo bipolo: cables hasta el símbolo central y símbolo rotado
  const d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d;
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, ang = (Math.atan2(uy, ux) * 180) / Math.PI;
  const s1 = [mx - (ux * LEN) / 2, my - (uy * LEN) / 2], s2 = [mx + (ux * LEN) / 2, my + (uy * LEN) / 2];
  let g = `<path d="M${n(x0)} ${n(y0)}L${n(s1[0])} ${n(s1[1])}M${n(s2[0])} ${n(s2[1])}L${n(x1)} ${n(y1)}" fill="none" ${a}/>`;
  g += `<g transform="translate(${n(mx)} ${n(my)}) rotate(${n(ang)})" fill="none" ${a} stroke-linejoin="round">`;
  if (CIRC.has(e.t)) g += '<circle r="14" fill="#FFFFFF"/>';
  if (e.t === 'pv') g += '<rect x="-16" y="-14" width="32" height="28" fill="#FFFFFF"/><path d="M-16 14L16 -14"/><path d="M-10 -9L-6 -5M-5 -12L-1 -8" stroke-width="1"/>';
  g += `<path d="${SIM[e.t]}"/></g>`;
  return g;
}

export function circuitoASvg(c, { destacar = [], ancho } = {}) {
  const set = new Set(destacar);
  const W = c.w * PX, H = c.h * PX;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"${ancho ? ` width="${ancho}"` : ` style="width:100%;max-width:${W}px;min-width:${Math.round(W * 0.9)}px;max-height:none"`} role="img" aria-label="${esc(`Esquema del circuito ${c.id}`)}" font-family="Inter, system-ui, sans-serif">`;
  s += `<rect width="${W}" height="${H}" fill="#FFFFFF"/>`;
  for (const e of c.elementos) {
    const hl = set.has(e.id);
    s += `<g id="${esc(e.id)}">${dibuja(e, hl ? CIELO : MARINO, hl ? 3.3 : 1.7)}`;
    if (e.etiqueta && e.de) { const p = posEtiqueta(e); s += txt(p.x, p.y, [e.etiqueta], p.ancla, MARINO); }
    s += '</g>';
  }
  return s + '</svg>';
}
