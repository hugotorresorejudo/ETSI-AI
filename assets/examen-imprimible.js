/* ETSI-AI Open Lab | Generador imprimible de examenes con semilla */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(root);
  } else {
    var api = factory(root);
    root.ETSIAIExamPrint = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () { api.autoInit(); });
      } else {
        api.autoInit();
      }
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  function xmur3(str) {
    var s = String(str || "ETSIAI-2026-0001");
    var h = 1779033703 ^ s.length;
    for (var i = 0; i < s.length; i++) {
      h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return (h ^= h >>> 16) >>> 0;
    };
  }

  function mulberry32(a) {
    return function () {
      var t = (a += 0x6D2B79F5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seededShuffle(arr, rng) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function randomSeedString(now) {
    var d = now instanceof Date ? now : new Date();
    var yr = d.getFullYear();
    var code = Math.floor(1000 + Math.random() * 9000);
    return "ETSIAI-" + yr + "-" + code;
  }

  function normalizeSeed(raw) {
    var s = String(raw == null ? "" : raw).trim();
    return s || "ETSIAI-2026-1001";
  }

  function generateSeededExam(opts) {
    var cfg = opts || {};
    var questions = Array.isArray(cfg.questions) ? cfg.questions : [];
    var blocks = Array.isArray(cfg.blocks) ? cfg.blocks : [];
    var seed = normalizeSeed(cfg.seed);
    var examId = cfg.examId && cfg.examId !== "all" ? String(cfg.examId) : null;
    var blockIds = Array.isArray(cfg.blockIds) && cfg.blockIds.length ? cfg.blockIds : null;
    var shuffleOptions = cfg.shuffleOptions !== false;
    var requestedCount = cfg.count === "all" ? Infinity : Number(cfg.count || 30);
    if (!Number.isFinite(requestedCount) || requestedCount < 1) requestedCount = Infinity;

    var pool = [];
    for (var i = 0; i < questions.length; i++) {
      var q = questions[i];
      if (!q || q.h || q.w) continue;
      if (examId && (!Array.isArray(q.x) || q.x.indexOf(examId) === -1)) continue;
      if (blockIds && blockIds.indexOf(q.b) === -1) continue;
      pool.push(i);
    }

    var seedFn = xmur3(seed + "|ex=" + (examId || "all") + "|bl=" + (blockIds ? blockIds.join(",") : "all") + "|so=" + (shuffleOptions ? 1 : 0));
    var rng = mulberry32(seedFn());
    var picked = seededShuffle(pool, rng).slice(0, Math.min(requestedCount, pool.length));

    var blockMap = {};
    for (var b = 0; b < blocks.length; b++) {
      blockMap[blocks[b].id] = blocks[b];
    }

    var items = picked.map(function (origIdx, pos) {
      var q = questions[origIdx];
      var optIndices = q.o.map(function (_, idx) { return idx; });
      var perm = shuffleOptions ? seededShuffle(optIndices, rng) : optIndices;
      var newOptions = perm.map(function (k) { return q.o[k]; });
      var newAnswer = perm.indexOf(q.a);
      var bMeta = blockMap[q.b] || { short: q.b, name: q.b };
      return {
        num: pos + 1,
        origIndex: origIdx,
        block: q.b,
        blockShort: bMeta.short || q.b,
        q: q.q,
        o: newOptions,
        a: newAnswer,
        e: q.e || "",
        s: q.s || "",
        d: q.d || null,
        fc: q.fc || ""
      };
    });

    return {
      seed: seed,
      count: items.length,
      available: pool.length,
      examId: examId || "all",
      blockIds: blockIds ? blockIds.slice() : null,
      shuffleOptions: shuffleOptions,
      items: items
    };
  }

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function autoInit() {
    var cfg = root.ETSIAI_EXAM_PRINT_CONFIG;
    if (!cfg || typeof document === "undefined") return null;

    var controlsBar = document.getElementById("controls");
    var setupHost = document.getElementById("setup");
    if (!controlsBar || !setupHost || document.getElementById("examPrintPanel")) return null;

    var openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "btn blue";
    openBtn.id = "bExamPrintOpen";
    openBtn.setAttribute("aria-expanded", "false");
    openBtn.setAttribute("aria-controls", "examPrintPanel");
    openBtn.textContent = "Examen imprimible (semilla)";
    controlsBar.appendChild(openBtn);

    var panel = document.createElement("section");
    panel.className = "seccion exam-print-panel";
    panel.id = "examPrintPanel";
    panel.hidden = true;

    var scopeOptions = ['<option value="all">Todo el banco activo</option>'];
    (cfg.exams || []).forEach(function (ex) {
      scopeOptions.push('<option value="exam:' + escHtml(ex.id) + '">Examen: ' + escHtml(ex.name) + '</option>');
    });
    (cfg.blocks || []).forEach(function (bl) {
      scopeOptions.push('<option value="block:' + escHtml(bl.id) + '">Tema: ' + escHtml(bl.short || bl.name) + '</option>');
    });

    var initialSeed = randomSeedString();
    panel.innerHTML =
      '<div class="exam-print-controls">' +
        '<div class="exam-print-head">' +
          '<div>' +
            '<p class="etq">Modelo imprimible con semilla</p>' +
            '<h2>Genera un examen reproducible de <em>' + escHtml(cfg.title || "Asignatura") + '</em></h2>' +
            '<p class="hint">Genera un cuadernillo con el formato de examen real y su hoja de soluciones separada al final. Comparte la semilla para repetir exactamente el mismo modelo.</p>' +
          '</div>' +
          '<button type="button" class="btn" id="epClose">Cerrar</button>' +
        '</div>' +
        '<div class="exam-print-form">' +
          '<label class="ep-field"><span>Semilla</span><div class="ep-seed-row"><input type="text" id="epSeed" value="' + escHtml(initialSeed) + '" aria-label="Semilla del examen"><button type="button" class="btn" id="epNewSeed">Nueva semilla</button></div></label>' +
          '<label class="ep-field"><span>Alcance</span><select id="epScope">' + scopeOptions.join("") + '</select></label>' +
          '<label class="ep-field"><span>Preguntas</span><select id="epCount"><option value="10">10 preguntas</option><option value="20">20 preguntas</option><option value="30" selected>30 preguntas</option><option value="all">Todas las disponibles</option></select></label>' +
          '<label class="ep-field"><span>Penalización</span><select id="epPenalty"><option value="third" selected>Con penalización (−1/3)</option><option value="none">Sin penalización</option></select></label>' +
        '</div>' +
        '<div class="exam-print-actions">' +
          '<label class="ep-check"><input type="checkbox" id="epShuffleOpts" checked> Mezclar orden de opciones A–D</label>' +
          '<div class="row">' +
            '<button type="button" class="pill" id="epGenerate">Generar plantilla</button>' +
            '<button type="button" class="pill pill--sky" id="epPrint" disabled>Imprimir / Guardar PDF</button>' +
            '<button type="button" class="pill pill--ghost" id="epCopySeed">Copiar semilla</button>' +
            '<span class="hint" id="epStatus" aria-live="polite"></span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div id="examPrintOutput" class="exam-print-output"></div>';

    setupHost.parentNode.insertBefore(panel, setupHost.nextSibling);

    var seedInput = panel.querySelector("#epSeed");
    var scopeSel = panel.querySelector("#epScope");
    var countSel = panel.querySelector("#epCount");
    var penaltySel = panel.querySelector("#epPenalty");
    var shuffleCheck = panel.querySelector("#epShuffleOpts");
    var genBtn = panel.querySelector("#epGenerate");
    var printBtn = panel.querySelector("#epPrint");
    var copyBtn = panel.querySelector("#epCopySeed");
    var newSeedBtn = panel.querySelector("#epNewSeed");
    var closeBtn = panel.querySelector("#epClose");
    var statusEl = panel.querySelector("#epStatus");
    var outputEl = panel.querySelector("#examPrintOutput");

    function renderExam() {
      var rawScope = scopeSel.value;
      var examId = null;
      var blockIds = null;
      if (rawScope.indexOf("exam:") === 0) examId = rawScope.slice(5);
      else if (rawScope.indexOf("block:") === 0) blockIds = [rawScope.slice(6)];

      var result = generateSeededExam({
        questions: cfg.questions,
        blocks: cfg.blocks,
        seed: seedInput.value,
        count: countSel.value,
        examId: examId,
        blockIds: blockIds,
        shuffleOptions: shuffleCheck.checked
      });
      seedInput.value = result.seed;

      if (!result.items.length) {
        outputEl.innerHTML = '<p class="empty">No hay preguntas disponibles para el alcance seleccionado.</p>';
        printBtn.disabled = true;
        document.body.classList.remove("has-exam-print-sheet");
        statusEl.textContent = "0 preguntas disponibles.";
        return;
      }

      var scopeLabel = scopeSel.options[scopeSel.selectedIndex].textContent;
      var penLabel = penaltySel.value === "third" ? "Aciertos +1 | Fallos −1/3 | En blanco 0" : "Sin penalización por fallo";
      var dateStr = new Date().toLocaleDateString("es-ES");
      var letters = "ABCD";
      var diagrams = cfg.diagrams || {};

      var questionsHtml = result.items.map(function (item) {
        var figHtml = "";
        if (item.d && diagrams[item.d]) {
          figHtml = '<figure class="fig">' + diagrams[item.d] + (item.fc ? '<figcaption>' + escHtml(item.fc) + '</figcaption>' : "") + "</figure>";
        }
        var optsHtml = item.o.map(function (optText, idx) {
          return '<li class="ep-opt"><span class="ep-box" aria-hidden="true">' + letters[idx] + '</span><span>' + optText + "</span></li>";
        }).join("");
        return (
          '<article class="exam-print-q">' +
            '<div class="exam-print-q__meta"><b>' + item.num + '.</b><span>' + escHtml(item.blockShort) + "</span></div>" +
            '<p class="exam-print-q__stem">' + item.q + "</p>" +
            figHtml +
            '<ul class="exam-print-q__opts">' + optsHtml + "</ul>" +
          "</article>"
        );
      }).join("");

      var keyCellsHtml = result.items.map(function (item) {
        return '<div class="ep-key-cell"><b>' + item.num + "</b><span>" + letters[item.a] + "</span></div>";
      }).join("");

      var explHtml = result.items.map(function (item) {
        return (
          '<article class="exam-print-sol">' +
            '<p class="exam-print-sol__head"><b>Pregunta ' + item.num + ' | Respuesta correcta: ' + letters[item.a] + '</b><span>' + escHtml(item.blockShort) + "</span></p>" +
            '<p class="exam-print-sol__exp">' + (item.e || "Sin explicación adicional.") + "</p>" +
            (item.s ? '<p class="exam-print-sol__src">Fuente: ' + escHtml(item.s) + "</p>" : "") +
          "</article>"
        );
      }).join("");

      outputEl.innerHTML =
        '<div class="exam-print-sheet">' +
          '<header class="ep-sheet-head">' +
            '<p class="etq">ETSI-AI Open Lab | Modelo de examen imprimible</p>' +
            '<h3>' + escHtml(cfg.title || "Test de estudio") + "</h3>" +
            '<p class="ep-sheet-meta">Semilla: <b>' + escHtml(result.seed) + "</b> | Alcance: " + escHtml(scopeLabel) + " | " + result.count + " preguntas | " + escHtml(penLabel) + " | " + escHtml(dateStr) + "</p>" +
            '<div class="ep-student-row">' +
              '<span>Nombre y apellidos: ______________________________________</span>' +
              '<span>Tiempo: ______ min</span>' +
              '<span>Nota: ______ / 10</span>' +
            "</div>" +
          "</header>" +
          '<div class="exam-print-q-list">' + questionsHtml + "</div>" +
        "</div>" +
        '<div class="exam-print-answers">' +
          '<header class="ep-sheet-head">' +
            '<p class="etq">ETSI-AI Open Lab | Hoja de soluciones</p>' +
            '<h3>Hoja de soluciones | Semilla: <em>' + escHtml(result.seed) + "</em></h3>" +
            '<p class="ep-sheet-meta">' + escHtml(cfg.title || "Test de estudio") + " | " + result.count + " preguntas | " + escHtml(penLabel) + "</p>" +
          "</header>" +
          '<div class="ep-key-grid" aria-label="Plantilla rápida de respuestas">' + keyCellsHtml + "</div>" +
          '<div class="exam-print-sol-list">' + explHtml + "</div>" +
        "</div>";

      printBtn.disabled = false;
      document.body.classList.add("has-exam-print-sheet");
      statusEl.textContent = "Plantilla lista (" + result.count + " preguntas, semilla " + result.seed + ").";
    }

    function togglePanel(forceOpen) {
      var show = typeof forceOpen === "boolean" ? forceOpen : panel.hidden;
      panel.hidden = !show;
      openBtn.setAttribute("aria-expanded", show ? "true" : "false");
      if (show) {
        if (!outputEl.innerHTML) {
          renderExam();
        } else if (outputEl.querySelector(".exam-print-sheet")) {
          document.body.classList.add("has-exam-print-sheet");
        }
        panel.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        document.body.classList.remove("has-exam-print-sheet");
      }
    }

    openBtn.addEventListener("click", function () { togglePanel(); });
    closeBtn.addEventListener("click", function () { togglePanel(false); });
    newSeedBtn.addEventListener("click", function () {
      seedInput.value = randomSeedString();
      renderExam();
    });
    genBtn.addEventListener("click", renderExam);
    scopeSel.addEventListener("change", renderExam);
    countSel.addEventListener("change", renderExam);
    penaltySel.addEventListener("change", renderExam);
    shuffleCheck.addEventListener("change", renderExam);
    printBtn.addEventListener("click", function () {
      if (!outputEl.innerHTML) renderExam();
      root.print();
    });
    copyBtn.addEventListener("click", function () {
      var val = normalizeSeed(seedInput.value);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(function () {
          statusEl.textContent = "Semilla copiada: " + val;
        }, function () {
          statusEl.textContent = "Semilla actual: " + val;
        });
      } else {
        statusEl.textContent = "Semilla actual: " + val;
      }
    });

    return { panel: panel, renderExam: renderExam };
  }

  return {
    xmur3: xmur3,
    mulberry32: mulberry32,
    seededShuffle: seededShuffle,
    generateSeededExam: generateSeededExam,
    autoInit: autoInit
  };
});
