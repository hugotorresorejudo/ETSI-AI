// Genera los clips mudos de "Qué vas a encontrar" (/recursos/) a partir del material real de la web.
// Uso, desde la raíz: node tools/clips/generar.js [id ...]   (sin ids, todos)
// Necesita playwright, pdftoppm y ffmpeg. Salida: assets/ejemplos/<id>.mp4 y <id>.webp (primer fotograma).
const { chromium } = require('playwright');
const { execFileSync, spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');

const RAIZ = path.resolve(__dirname, '../..'), SALIDA = path.join(RAIZ, 'assets/ejemplos');
const W = 960, H = 600, FPS = 30, QUIETO = 1.2, MUEVE = 1.1;
const GEEE = 'asignaturas/gestion-electronica-energia-electrica/', TER = 'asignaturas/tecnologia-electrica-y-redes/';

// paginas: [pdf, nº de página]. camara: [página, centro x, centro y, ancho visible], en anchos de página.
// La cámara vuelve al primer encuadre, así el bucle no salta.
const PDF = {
  guia: { paginas: [[GEEE + 'guia/geee-guia-de-estudio-global-por-tipo-de-problema.pdf', 3], [GEEE + 'guia/geee-guia-de-estudio-global-por-tipo-de-problema.pdf', 5]],
    camara: [[0, .5, .66, 1.1], [0, .5, 1.08, .88], [1, .5, .72, 1.3]] },
  apuntes: { paginas: [[GEEE + 'apuntes/geee-t4-paneles-fotovoltaicos.pdf', 3], [GEEE + 'apuntes/geee-t4-paneles-fotovoltaicos.pdf', 4]],
    camara: [[0, .5, .66, 1.1], [0, .5, 1.05, .84], [1, .5, .42, .84], [1, .5, .84, .84]] },
  fichas: { paginas: [[TER + 'fichas/ter-ficha-10-generador-sincrono-diagrama-fasorial.pdf', 2], [TER + 'fichas/ter-ficha-11-curva-de-capabilidad.pdf', 2], [TER + 'fichas/ter-ficha-13-efecto-ferranti-y-regulacion-de-linea.pdf', 2]],
    camara: [[1, .5, .36, 1.1], [1, .5, .72, .9], [1, .5, .71, 2.9]] },
  formulario: { paginas: [[TER + 'formulario/ter-formulario-de-la-primera-prueba-temas-1-a-5.pdf', 2]],
    camara: [[0, .5, .36, 1.1], [0, .36, .32, .6], [0, .5, .62, .92], [0, .5, .92, .92]] },
  ejercicios: { paginas: [[GEEE + 'ejercicios/geee-t4-paneles-fotovoltaicos.pdf', 2], [GEEE + 'ejercicios/geee-t4-paneles-fotovoltaicos.pdf', 4]],
    camara: [[0, .5, .74, 1.1], [0, .5, .42, .88], [1, .5, .38, .88]] },
  resueltos: { paginas: [[GEEE + 'resueltos/geee-t4-paneles-fotovoltaicos.pdf', 3], [GEEE + 'resueltos/geee-t4-paneles-fotovoltaicos.pdf', 5]],
    camara: [[0, .5, .52, 1.1], [0, .5, .95, .88], [1, .5, .48, .84]] },
  simulacros: { paginas: [[TER + 'simulacros/ter-simulacro-de-prueba-con-soluciones.pdf', 2], [TER + 'simulacros/ter-simulacro-de-prueba-con-soluciones.pdf', 3]],
    camara: [[0, .5, .38, 1.1], [0, .5, .58, .88], [1, .5, .34, .88], [1, .5, .68, .88]] },
  cuestionarios: { paginas: [[GEEE + 'cuestionarios/geee-cuestionario-01-test-1-fourier-filtros-convertidores-y-control-30-preguntas.pdf', 3], [GEEE + 'cuestionarios/geee-cuestionario-01-test-1-fourier-filtros-convertidores-y-control-30-preguntas.pdf', 7]],
    camara: [[0, .5, .36, 1.1], [0, .42, .8, .74], [1, .42, .33, .74]] },
  trabajos: { paginas: [['asignaturas/energias-renovables/trabajos/taer-trabajo-01-propuesta-de-trabajo-guion-y-rubrica.pdf', 2]],
    camara: [[0, .5, .8, 1.1], [0, .5, .36, .9], [0, .5, .85, .9]] },
  utiles: { paginas: [[TER + 'utiles/ter-utiles-02-mapa-conceptual.pdf', 2], [TER + 'utiles/ter-utiles-01-glosario-es-en.pdf', 2]],
    camara: [[0, .5, .36, 1.1], [1, .5, .34, .9], [1, .5, .85, .9]] },
};

const suave = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clips-'));
let base;

function codificador(id) {
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-an',
    '-vf', `scale=${W}:${H}:flags=lanczos:out_range=tv,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '30', '-movflags', '+faststart', path.join(SALIDA, id + '.mp4')],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const fin = new Promise((ok, mal) => ff.on('close', c => c ? mal(new Error('ffmpeg ' + c)) : ok()));
  return { foto: async (p, clip) => { const b = await p.screenshot({ type: 'jpeg', quality: 95, clip }); if (!ff.stdin.write(b)) await new Promise(r => ff.stdin.once('drain', r)); },
    cerrar: async () => { ff.stdin.end(); await fin;
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(SALIDA, id + '.mp4'), '-frames:v', '1', '-quality', '82', path.join(SALIDA, id + '.webp')]); } };
}

async function clipPdf(nav, id) {
  const { paginas, camara } = PDF[id];
  const p = await nav.newPage({ viewport: { width: W, height: H } });
  const imgs = paginas.map(([pdf, n], i) => {
    const f = path.join(tmp, id + i);
    execFileSync('pdftoppm', ['-r', '200', '-f', n, '-l', n, '-singlefile', '-png', path.join(RAIZ, pdf), f]);
    return 'data:image/png;base64,' + fs.readFileSync(f + '.png', 'base64');
  });
  await p.setContent(`<style>body{margin:0;overflow:hidden;background:#E6ECF2}#m{position:absolute;transform-origin:0 0;will-change:transform}
    img{position:absolute;top:0;width:1000px;box-shadow:0 0 0 1px #DCE3EA,0 14px 40px rgba(11,37,69,.14)}</style>
    <div id="m">${imgs.map((s, i) => `<img src="${s}" style="left:${i * 1060}px">`).join('')}</div>`);
  await p.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
  const cod = codificador(id), tomas = camara.map(([pg, x, y, w]) => [pg * 1060 + x * 1000, y * 1000, w * 1000]);
  const pinta = async ([x, y, w]) => { const k = W / w;
    await p.evaluate(([a, b, k]) => { document.getElementById('m').style.transform = `translate(${a}px,${b}px) scale(${k})`; }, [W / 2 - x * k, H / 2 - y * k, k]); await cod.foto(p); };
  for (let i = 0; i < tomas.length; i++) {
    const a = tomas[i], b = tomas[(i + 1) % tomas.length];
    for (let f = 0; f < QUIETO * FPS; f++) await pinta(a);
    for (let f = 1; f <= MUEVE * FPS; f++) { const e = suave(f / (MUEVE * FPS)); await pinta(a.map((v, j) => v + (b[j] - v) * e)); }
  }
  await cod.cerrar(); await p.close();
}

// Páginas vivas: se graba la web real con un cursor dibujado encima.
async function abrir(nav, ruta, css, ancho = 640) {
  const p = await nav.newPage({ viewport: { width: ancho, height: ancho * .625 }, deviceScaleFactor: W / ancho });
  await p.addInitScript(() => { let s = 7; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; }); // mismo orden de preguntas en cada grabación
  await p.goto(base + ruta); await p.waitForLoadState('networkidle');
  await p.addStyleTag({ content: `.site,.bar,.migas,footer{display:none!important}*{transition:none!important;scroll-behavior:auto!important}::-webkit-scrollbar{display:none}
    #cur{position:fixed;left:0;top:0;z-index:999;pointer-events:none;width:26px}${css}` });
  await p.evaluate(() => { const i = document.createElement('div'); i.id = 'cur';
    i.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 2v18l5-4.6 3 6.6 3-1.4-3-6.4h7z" fill="#0B2545" stroke="#fff" stroke-width="1.6"/></svg>'; document.body.append(i); });
  return p;
}
function director(p, cod) {
  let x = 560, y = 340;
  const cur = () => p.evaluate(([x, y]) => { document.getElementById('cur').style.transform = `translate(${x - 4}px,${y - 2}px)`; }, [x, y]);
  const d = {
    espera: async s => { await cur(); for (let f = 0; f < s * FPS; f++) await cod.foto(p); },
    mueve: async (a, b, s, cada) => { const x0 = x, y0 = y, n = Math.round(s * FPS);
      for (let f = 1; f <= n; f++) { const e = suave(f / n); x = x0 + (a - x0) * e; y = y0 + (b - y0) * e; await p.mouse.move(x, y); if (cada) await cada(e); await cur(); await cod.foto(p); } },
    centro: async l => { const r = await l.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; },
  };
  return d;
}

async function clipSimulaciones(nav) {
  const cod = codificador('simulaciones');
  // 1. Entrenador de Bode: la amortiguación cambia el pico de resonancia
  let p = await abrir(nav, '/simulaciones/bode/', `#bode-app .bode__kpis,#bode-app .bode__leyenda,#bode-app .bode__read,#bode-app .bode__plot:nth-of-type(3),
    #bode-app .bode__panel>*:not(#bode-factors),#bode-factors .bf:not(:nth-child(2)),#bode-factors .bf label:nth-of-type(1){display:none!important}`);
  await p.click('#tabBodeExplore'); await p.locator('#bode-preset').evaluate(e => { e.selectedIndex = [...e.options].findIndex(o => o.text === 'Filtro LC del buck'); e.dispatchEvent(new Event('change', { bubbles: true })); });
  await p.locator('#bode-app').evaluate(e => scrollTo(0, e.getBoundingClientRect().top + scrollY));
  let d = director(p, cod);
  const z = p.locator('#bode-factors input[data-p="z"]');
  const enZ = async v => { const r = await z.boundingBox(); return [r.x + 8 + (r.width - 16) * (v - .01) / 1.49, r.y + r.height / 2]; };
  const pon = v => z.evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  const desliza = async (a, b, s) => d.mueve(...await enZ(b), s, e => pon(a + (b - a) * e));
  await d.espera(.5); await d.mueve(...await enZ(.1), .6); await desliza(.1, .02, .8); await d.espera(.3); await desliza(.02, 1, 1.6); await d.espera(.5);
  await p.close();
  // 2. Estación Solar ETSI: mover la curva I-V hasta el objetivo de 125 W (28,4 V x 4,4 A)
  p = await abrir(nav, '/simulaciones/geee-pec2/#/mision/2.1?fase=lab&s=577cbyo4', '', 960);
  const svg = p.locator('svg', { hasText: 'Codo' }).first(); await svg.waitFor();
  await svg.evaluate(e => scrollTo(0, e.getBoundingClientRect().top + scrollY - 48));
  d = director(p, cod);
  const punto = n => d.centro(svg.locator(`[data-id="${n}"]`)), [x0, yIsc] = await punto('Isc'), [xVoc, y0] = await punto('Voc');
  const enIV = (v, i) => [x0 + (xVoc - x0) * v / 21, y0 + (yIsc - y0) * i / 4.6];
  await d.espera(.5);
  for (const [n, v, i] of [['Voc', 34, 0], ['Codo', 28.4, 4.4]]) {
    await d.mueve(...await punto(n), .6); await p.mouse.down(); await d.mueve(...enIV(v, i), 1.1); await p.mouse.up(); await d.espera(.3);
  }
  await d.espera(1.2);
  await p.close(); await cod.cerrar();
}

async function clipTests(nav) {
  const cod = codificador('tests');
  const p = await abrir(nav, '/tests/geee-pec2/', '.card{padding:24px 28px!important;gap:14px!important}');
  const card = p.locator('.card', { hasText: 'Banco de n' }).first();
  await card.evaluate(e => scrollTo(0, e.getBoundingClientRect().top + scrollY));
  const y0 = await p.evaluate(() => scrollY), d = director(p, cod);
  const op = card.locator('.opt', { hasText: '18,9' });
  await d.espera(1); await d.mueve(...await d.centro(op), .9); await d.espera(.2);
  await op.evaluate(e => e.click()); await p.evaluate(y => scrollTo(0, y), y0); await d.espera(1);
  const baja = await card.locator('.exp').evaluate(e => Math.max(0, e.getBoundingClientRect().bottom + 24 - innerHeight));
  await d.mueve(560, 340, 1, e => p.evaluate(y => scrollTo(0, y), y0 + baja * e)); await d.espera(2.2);
  await p.close(); await cod.cerrar();
}

(async () => {
  fs.mkdirSync(SALIDA, { recursive: true });
  const tipos = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png' };
  const srv = http.createServer((q, r) => { let f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
    fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': tipos[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); base = 'http://127.0.0.1:' + srv.address().port;
  const nav = await chromium.launch(), todos = [...Object.keys(PDF), 'simulaciones', 'tests'];
  for (const id of process.argv.length > 2 ? process.argv.slice(2) : todos) {
    if (!todos.includes(id)) throw new Error('Clip desconocido: ' + id);
    await (id === 'simulaciones' ? clipSimulaciones(nav) : id === 'tests' ? clipTests(nav) : clipPdf(nav, id));
    console.log(id, Math.round(fs.statSync(path.join(SALIDA, id + '.mp4')).size / 1024) + ' KB');
  }
  await nav.close(); srv.close(); fs.rmSync(tmp, { recursive: true });
})().catch(e => { console.error(e); process.exit(1); });
