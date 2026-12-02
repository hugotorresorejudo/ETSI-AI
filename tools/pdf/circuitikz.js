// Circuito (DSL de engine/circuitos.js) -> cuerpo de entorno circuitikz. Reglas de unidad: 1 = 0,8 cm, y hacia abajo.
const MAPA = { 'Ω': '$\\Omega$', 'η': '$\\eta$', 'φ': '$\\varphi$', 'α': '$\\alpha$', 'ω': '$\\omega$', 'π': '$\\pi$', 'Σ': '$\\Sigma$', 'Δ': '$\\Delta$', 'μ': '$\\mu$', 'µ': '$\\mu$',
  '∠': '$\\angle$', '·': '$\\cdot$', '−': '$-$', '²': '$^2$', '°': '$^\\circ$', '√': '$\\surd$', '×': '$\\times$', '≈': '$\\approx$', '→': '$\\to$', '≥': '$\\ge$', '≤': '$\\le$', '<': '$<$', '>': '$>$',
  '\\': '\\textbackslash{}', '&': '\\&', '%': '\\%', '$': '\\$', '#': '\\#', '_': '\\_', '{': '\\{', '}': '\\}', '~': '\\textasciitilde{}', '^': '\\^{}', '|': '\\textbar{}', '\u00a0': '~', '…': '\\ldots{}' };
const SUB = /([A-Za-zηφαΩ]+)_\{?([A-Za-z0-9]+)\}?/g;

// Texto plano del motor -> LaTeX en modo texto: subíndices X_y a matemáticas y caracteres especiales escapados.
export function tx(s) {
  const esc = (t) => [...t].map((c) => MAPA[c] ?? c).join('');
  let out = '', i = 0;
  for (const m of String(s).matchAll(SUB)) {
    out += esc(s.slice(i, m.index)) + `$${esc(m[1]).replace(/\$/g, '')}_{${m[2]}}$`;
    i = m.index + m[0].length;
  }
  return (out + esc(String(s).slice(i))).replace(/\$\$/g, ''); // une matemáticas contiguas: '$$' abriría modo display
}

const SIMBOLO = { pv: 'pvmodule', battery: 'battery1', R: 'R', L: 'L', C: 'C', V: 'vsource', I: 'isource', ac: 'sV' };
const f = (n) => String(Math.round(n * 1000) / 1000);

export function circuitoATikz(c, { destacar = [], escala } = {}) {
  const s = escala ?? Math.min(0.8, 14 / c.w);
  const P = ([x, y]) => `(${f(x * s)},${f(-y * s)})`;
  const hl = new Set(destacar);
  const out = [];
  for (const e of c.elementos) {
    const o = hl.has(e.id) ? '[sky,line width=2.2pt]' : '';
    if (e.t === 'wire') out.push(`\\draw${o} ${e.pts.map(P).join(' -- ')};`);
    else if (SIMBOLO[e.t]) {
      const vert = e.de[0] === e.a[0], arriba = e.lado !== 'abajo';
      const izq = vert ? arriba : !arriba; // l_ = izquierda del sentido de avance (o debajo en horizontal)
      const l = e.etiqueta ? `,${izq ? 'l_' : 'l'}={\\small ${tx(e.etiqueta)}}` : '';
      out.push(`\\draw${o} ${P(e.de)} to[${SIMBOLO[e.t]}${l}] ${P(e.a)};`);
    } else if (e.t === 'box') {
      out.push(`\\draw${o.replace(']', ',fill=white]') || '[fill=white]'} ${P([e.x, e.y])} rectangle ${P([e.x + e.w, e.y + e.h])} node[midway,align=center,font=\\small]{${e.lineas.map(tx).join('\\\\')}};`);
    } else if (e.t === 'texto') out.push(`\\node[align=center,font=\\small${hl.has(e.id) ? ',text=sky' : ''}] at ${P([e.x, e.y])} {${e.lineas.map(tx).join('\\\\')}};`);
    else if (e.t === 'flecha') out.push(`\\draw[-latex${hl.has(e.id) ? ',sky' : ''}] ${P(e.de)} -- ${P(e.a)};`);
    else if (e.t === 'borne') out.push(`\\node[ocirc] at ${P(e.pts[0])} {};`);
    else throw new Error(`Elemento desconocido: ${e.t}`);
  }
  return out.join('\n');
}

// Entorno completo (para el documento).
export const circuitoEntorno = (c, o) =>
  `\\begin{circuitikz}[line width=1.3pt,color=navy,font=\\small]\n${circuitoATikz(c, o)}\n\\end{circuitikz}`;
