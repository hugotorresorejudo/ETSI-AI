/* ETSI-AI Open Lab | Motor del Entrenador de Diagrama de Bode de Examen */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(root);
  } else {
    root.ETSIAIBodeTrainer = factory(root);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var L10 = Math.log10;
  var DEG = 180 / Math.PI;

  function xmur3(str) {
    var s = String(str || "ETSIAI-BODE-1001");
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

  function makeRng(seed) {
    var fn = xmur3(seed);
    var rng = mulberry32(fn());
    return {
      next: rng,
      pick: function (arr) {
        return arr[Math.floor(rng() * arr.length)];
      }
    };
  }

  function randomSeedString() {
    var code = Math.floor(1000 + Math.random() * 9000);
    return "ETSIAI-BODE-" + code;
  }

  function normalizeSeed(raw) {
    var s = String(raw == null ? "" : raw).trim();
    return s || "ETSIAI-BODE-1001";
  }

  function formatFreq(v, d) {
    if (d == null) d = 2;
    if (!Number.isFinite(v)) return "--";
    var a = Math.abs(v);
    var s;
    if (a >= 1e6) s = (v / 1e6).toFixed(d) + "M";
    else if (a >= 1e3) s = (v / 1e3).toFixed(a >= 1e4 ? 1 : d) + "k";
    else s = v.toFixed(a >= 100 ? 0 : a >= 10 ? 1 : d);
    return s.replace(/\.0+(?=[kM]?$)/, "").replace(".", ",");
  }

  function formatNum(v, d) {
    if (d == null) d = 1;
    return Number.isFinite(v) ? v.toFixed(d).replace(".", ",") : "--";
  }

  function snapFrequency(w) {
    if (!(w > 0) || !Number.isFinite(w)) return 100;
    var exp = Math.floor(L10(w));
    var base = Math.pow(10, exp);
    var mant = w / base;
    var steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    var best = steps[0];
    var bd = Math.abs(mant - best);
    for (var i = 1; i < steps.length; i++) {
      var d = Math.abs(mant - steps[i]);
      if (d < bd) {
        bd = d;
        best = steps[i];
      }
    }
    return Number((best * base).toPrecision(3));
  }

  function evaluarTermino(F, x) {
    var w = F.w || 1;
    var r = x / w;
    switch (F.t) {
      case "k": {
        var a = Math.abs(F.k || 1);
        return {
          mag: a,
          phaseRad: F.k < 0 ? -Math.PI : 0,
          asymDb: 20 * L10(a),
          asymDeg: F.k < 0 ? -180 : 0
        };
      }
      case "int":
        return {
          mag: 1 / r,
          phaseRad: -Math.PI / 2,
          asymDb: -20 * L10(r),
          asymDeg: -90
        };
      case "der":
        return {
          mag: r,
          phaseRad: Math.PI / 2,
          asymDb: 20 * L10(r),
          asymDeg: 90
        };
      case "polo":
      case "cero":
      case "rhp": {
        var m = Math.hypot(1, r);
        var sg = F.t === "cero" ? 1 : -1;
        var msg = F.t === "polo" ? -1 : 1;
        var pa = r < 0.1 ? 0 : r > 10 ? 90 : 45 * (1 + L10(r));
        return {
          mag: msg > 0 ? m : 1 / m,
          phaseRad: sg * Math.atan(r),
          asymDb: msg * (r < 1 ? 0 : 20 * L10(r)),
          asymDeg: sg * pa
        };
      }
      case "polo2":
      case "cero2": {
        var z = F.z != null ? F.z : 0.3;
        var m2 = Math.hypot(1 - r * r, 2 * z * r);
        var ph2 = Math.atan2(2 * z * r, 1 - r * r);
        var sg2 = F.t === "cero2" ? 1 : -1;
        return {
          mag: sg2 > 0 ? m2 : 1 / m2,
          phaseRad: sg2 * ph2,
          asymDb: sg2 * (r < 1 ? 0 : 40 * L10(r)),
          asymDeg: sg2 * (r < 1 ? 0 : 180)
        };
      }
      default:
        return { mag: 1, phaseRad: 0, asymDb: 0, asymDeg: 0 };
    }
  }

  function calcularRangoLog(factores) {
    var corners = factores.filter(function (f) {
      return f.t === "polo" || f.t === "cero" || f.t === "polo2" || f.t === "cero2" || f.t === "rhp";
    });
    var ws = corners.map(function (f) { return f.w; });
    if (!ws.length) {
      ws = factores.filter(function (f) { return f.t !== "k"; }).map(function (f) { return f.w; });
    }
    if (!ws.length) ws = [1000];
    var minW = Math.min.apply(null, ws);
    var maxW = Math.max.apply(null, ws);
    var lo = Math.floor(L10(minW)) - 2;
    var hi = Math.ceil(L10(maxW)) + 2;
    if (hi - lo < 5) hi = lo + 5;
    if (hi - lo > 7) lo = hi - 7;
    return [lo, hi];
  }

  function evaluarCurvasBode(factores, lo, hi, N) {
    if (N == null) N = 360;
    var x = [];
    var magDb = [];
    var phaseDeg = [];
    var asymDb = [];
    var asymDeg = [];
    for (var i = 0; i < N; i++) {
      var freq = Math.pow(10, lo + ((hi - lo) * i) / (N - 1));
      var m = 1;
      var ph = 0;
      var adb = 0;
      var adeg = 0;
      for (var j = 0; j < factores.length; j++) {
        var t = evaluarTermino(factores[j], freq);
        m *= t.mag;
        ph += t.phaseRad;
        adb += t.asymDb;
        adeg += t.asymDeg;
      }
      x.push(freq);
      magDb.push(20 * L10(m));
      phaseDeg.push(ph * DEG);
      asymDb.push(adb);
      asymDeg.push(adeg);
    }
    return { x: x, magDb: magDb, phaseDeg: phaseDeg, asymDb: asymDb, asymDeg: asymDeg, lo: lo, hi: hi };
  }

  function evaluarCurvaUsuario(dibujo, lo, hi, N) {
    if (N == null) N = 360;
    var d = dibujo || {};
    var nivelIni = Number.isFinite(Number(d.nivelInicialDb)) ? Number(d.nivelInicialDb) : 0;
    var pendIni = Number.isFinite(Number(d.pendienteInicial)) ? Number(d.pendienteInicial) : 0;
    var faseIni = Number.isFinite(Number(d.faseInicialDeg)) ? Number(d.faseInicialDeg) : 0;
    var sings = Array.isArray(d.singularidades) ? d.singularidades : [];

    var x = [];
    var asymDb = [];
    var asymDeg = [];
    for (var i = 0; i < N; i++) {
      var lx = lo + ((hi - lo) * i) / (N - 1);
      var freq = Math.pow(10, lx);
      var adb = nivelIni + pendIni * (lx - lo);
      var adeg = faseIni;
      for (var j = 0; j < sings.length; j++) {
        var s = sings[j];
        if (!s || !(s.w > 0)) continue;
        var t = evaluarTermino({ t: s.tipo, w: Number(s.w), z: 0.3 }, freq);
        adb += t.asymDb;
        adeg += t.asymDeg;
      }
      x.push(freq);
      asymDb.push(adb);
      asymDeg.push(adeg);
    }
    return { x: x, asymDb: asymDb, asymDeg: asymDeg, lo: lo, hi: hi };
  }

  function resumirTramosUsuario(dibujo, lo, hi, unidad) {
    var d = dibujo || {};
    var nivelIni = Number.isFinite(Number(d.nivelInicialDb)) ? Number(d.nivelInicialDb) : 0;
    var pendIni = Number.isFinite(Number(d.pendienteInicial)) ? Number(d.pendienteInicial) : 0;
    var sings = (Array.isArray(d.singularidades) ? d.singularidades : [])
      .filter(function (s) { return s && s.w > 0; })
      .slice()
      .sort(function (a, b) { return a.w - b.w; });

    var uLabel = unidad === "Hz" ? "Hz" : "rad/s";
    var sym = unidad === "Hz" ? "f" : "\u03c9";
    var tramos = [];
    var curFreq = Math.pow(10, lo);
    var curDb = nivelIni;
    var curSlope = pendIni;

    for (var i = 0; i < sings.length; i++) {
      var s = sings[i];
      var nextDb = curDb + curSlope * (L10(s.w) - L10(curFreq));
      tramos.push({
        desde: curFreq,
        hasta: s.w,
        pendiente: curSlope,
        dbInicio: curDb,
        dbFin: nextDb,
        texto: sym + " de " + formatFreq(curFreq) + " a " + formatFreq(s.w) + " " + uLabel + ": " +
          (curSlope > 0 ? "+" : "") + curSlope + " dB/dec (llega a " + formatNum(nextDb, 1) + " dB)"
      });
      if (s.tipo === "polo") curSlope -= 20;
      else if (s.tipo === "polo2") curSlope -= 40;
      else if (s.tipo === "cero" || s.tipo === "rhp") curSlope += 20;
      else if (s.tipo === "cero2") curSlope += 40;
      curFreq = s.w;
      curDb = nextDb;
    }

    var endFreq = Math.pow(10, hi);
    var endDb = curDb + curSlope * (L10(endFreq) - L10(curFreq));
    tramos.push({
      desde: curFreq,
      hasta: endFreq,
      pendiente: curSlope,
      dbInicio: curDb,
      dbFin: endDb,
      texto: sym + " desde " + formatFreq(curFreq) + " " + uLabel + " en adelante: " +
        (curSlope > 0 ? "+" : "") + curSlope + " dB/dec"
    });
    return tramos;
  }

  function generarEjercicioBode(seed, nivel, unidad) {
    var s = normalizeSeed(seed);
    var lvl = Number(nivel);
    if (lvl !== 1 && lvl !== 2 && lvl !== 3) lvl = 1;
    var unit = unidad === "Hz" ? "Hz" : "rad/s";
    var rng = makeRng(s + "|lvl=" + lvl);
    var factores = [];
    var kPool = lvl === 1 ? [2, 5, 10, 20, 50, 100] : lvl === 2 ? [1, 2, 5, 10, 20, 50] : [1, 2, 5, 10, 20];
    var kVal = rng.pick(kPool);
    factores.push({ t: "k", k: kVal });

    var freqsN1 = [
      [20, 400, 8000],
      [10, 200, 5000],
      [50, 1000, 20000],
      [20, 500, 10000],
      [100, 2000],
      [40, 2000],
      [10, 500, 10000]
    ];

    if (lvl === 1) {
      var list1 = rng.pick(freqsN1);
      var tipos1 = list1.length === 2
        ? rng.pick([["polo", "cero"], ["cero", "polo"], ["polo", "polo"]])
        : rng.pick([["polo", "cero", "polo"], ["cero", "polo", "polo"], ["polo", "polo", "cero"]]);
      for (var i = 0; i < list1.length; i++) {
        factores.push({ t: tipos1[i], w: list1[i] });
      }
    } else if (lvl === 2) {
      var useInt = rng.next() < 0.7;
      var wOrigin = rng.pick([50, 100, 200, 500, 1000]);
      factores.push({ t: useInt ? "int" : "der", w: wOrigin });
      var list2 = rng.pick([
        [100, 500, 5000],
        [200, 1000, 10000],
        [50, 400, 8000],
        [100, 2000],
        [200, 4000]
      ]);
      var tipos2 = useInt
        ? (list2.length === 2 ? ["cero", "polo"] : ["cero", "polo", "polo"])
        : (list2.length === 2 ? ["polo", "polo"] : ["polo", "cero", "polo"]);
      for (var j = 0; j < list2.length; j++) {
        factores.push({ t: tipos2[j], w: list2[j] });
      }
    } else {
      var isRhp = rng.next() < 0.4;
      if (isRhp) {
        var wInt = rng.pick([500, 1000, 2000]);
        var wRhp = rng.pick([5000, 10000, 12000]);
        var wHi = rng.pick([40000, 50000, 80000]);
        factores.push({ t: "int", w: wInt });
        factores.push({ t: "rhp", w: wRhp });
        factores.push({ t: "polo", w: wHi });
      } else {
        var withInt = rng.next() < 0.5;
        if (withInt) factores.push({ t: "int", w: rng.pick([100, 200, 500]) });
        var wn = rng.pick([500, 1000, 2000]);
        var zeta = rng.pick([0.1, 0.2, 0.35, 0.5]);
        factores.push({ t: "polo2", w: wn, z: zeta });
        if (withInt) {
          factores.push({ t: "cero", w: wn });
          factores.push({ t: "polo", w: wn * 10 });
        } else {
          factores.push({ t: "cero", w: wn * 10 });
        }
      }
    }

    var rango = calcularRangoLog(factores);
    var titulos = {
      1: "Nivel 1 | Polos y ceros reales",
      2: "Nivel 2 | Examen GEEE (integrador/derivador y fases)",
      3: "Nivel 3 | Convertidores y lazo de control (LC y cero SPD)"
    };
    return {
      seed: s,
      nivel: lvl,
      tituloNivel: titulos[lvl],
      unidad: unit,
      factores: factores,
      lo: rango[0],
      hi: rango[1]
    };
  }

  function factorStr(F, unidad) {
    var wStr = formatFreq(F.w);
    var denomFreq = unidad === "Hz" ? "(2\u03c0\u00b7" + wStr + ")" : wStr;
    switch (F.t) {
      case "int":
        return unidad === "Hz" ? "(2\u03c0\u00b7" + wStr + "/s)" : "(" + wStr + "/s)";
      case "der":
        return unidad === "Hz" ? "(s/(2\u03c0\u00b7" + wStr + "))" : "(s/" + wStr + ")";
      case "polo":
        return "(1 + s/" + denomFreq + ")";
      case "cero":
        return "(1 + s/" + denomFreq + ")";
      case "rhp":
        return "(1 \u2212 s/" + denomFreq + ")";
      case "polo2":
        return "(1 + 2\u00b7" + formatNum(F.z, 2) + "\u00b7s/" + denomFreq + " + (s/" + denomFreq + ")\u00b2)";
      case "cero2":
        return "(1 + 2\u00b7" + formatNum(F.z, 2) + "\u00b7s/" + denomFreq + " + (s/" + denomFreq + ")\u00b2)";
      default:
        return "";
    }
  }

  function escHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function formatearFuncionHtml(factores, unidad) {
    var k = 1;
    var num = [];
    var den = [];
    for (var i = 0; i < factores.length; i++) {
      var F = factores[i];
      var wStr = formatFreq(F.w);
      var denomFreq = unidad === "Hz" ? "(2\u03c0\u00b7" + wStr + ")" : wStr;
      if (F.t === "k") {
        k *= F.k;
      } else if (F.t === "int") {
        num.push(unidad === "Hz" ? "2\u03c0\u00b7" + wStr : wStr);
        den.push("s");
      } else if (F.t === "der") {
        num.push("(s / " + denomFreq + ")");
      } else if (F.t === "cero" || F.t === "rhp" || F.t === "cero2") {
        num.push(factorStr(F, unidad));
      } else if (F.t === "polo" || F.t === "polo2") {
        den.push(factorStr(F, unidad));
      }
    }
    var kTxt = k === 1 && num.length > 0 ? "" : formatNum(k, 2).replace(/,0$/, "");
    var numStr = [kTxt].concat(num).filter(Boolean).join(" ") || "1";
    if (!den.length) {
      return '<span class="bode-eq">H(s) = ' + escHtml(numStr) + "</span>";
    }
    return (
      '<span class="bode-eq">H(s) = <span class="bode-frac">' +
      '<span class="bode-frac__num">' + escHtml(numStr) + "</span>" +
      '<span class="bode-frac__den">' + escHtml(den.join(" ")) + "</span>" +
      "</span></span>"
    );
  }

  function singularidadNombre(tipo) {
    if (tipo === "polo") return "Polo real";
    if (tipo === "cero") return "Cero real";
    if (tipo === "polo2") return "Polos complejos";
    if (tipo === "cero2") return "Ceros complejos";
    if (tipo === "rhp") return "Cero en SPD";
    return tipo;
  }

  function calcularEsperados(ejercicio) {
    var factores = ejercicio.factores;
    var lo = ejercicio.lo;
    var hi = ejercicio.hi;
    var x0 = Math.pow(10, lo);
    var xMax = Math.pow(10, hi);
    var nInt = 0;
    var nDer = 0;
    var kVal = 1;
    var expectedSings = [];
    for (var i = 0; i < factores.length; i++) {
      var f = factores[i];
      if (f.t === "k") kVal *= f.k;
      else if (f.t === "int") nInt += 1;
      else if (f.t === "der") nDer += 1;
      else expectedSings.push({ tipo: f.t, w: f.w, z: f.z });
    }
    expectedSings.sort(function (a, b) { return a.w - b.w; });

    var pendIni = -20 * nInt + 20 * nDer;
    var faseIni = -90 * nInt + 90 * nDer + (kVal < 0 ? -180 : 0);
    var nivelIni = 0;
    var faseFin = faseIni;
    for (var j = 0; j < factores.length; j++) {
      var fj = factores[j];
      if (fj.t === "k" || fj.t === "int" || fj.t === "der") {
        nivelIni += evaluarTermino(fj, x0).asymDb;
      } else if (fj.t === "polo" || fj.t === "rhp") {
        faseFin -= 90;
      } else if (fj.t === "cero") {
        faseFin += 90;
      } else if (fj.t === "polo2") {
        faseFin -= 180;
      } else if (fj.t === "cero2") {
        faseFin += 180;
      }
    }

    var curvasReales = evaluarCurvasBode(factores, lo, hi, 320);
    return {
      kVal: kVal,
      nInt: nInt,
      nDer: nDer,
      pendienteInicial: pendIni,
      nivelInicialDb: nivelIni,
      faseInicialDeg: faseIni,
      faseFinalDeg: faseFin,
      singularidades: expectedSings,
      curvasReales: curvasReales,
      x0: x0,
      xMax: xMax
    };
  }

  function generarPasosSolucion(ejercicio, esp) {
    var uLabel = ejercicio.unidad === "Hz" ? "Hz" : "rad/s";
    var sym = ejercicio.unidad === "Hz" ? "f" : "\u03c9";
    var pasos = [];
    var kDb = 20 * L10(Math.abs(esp.kVal));
    if (esp.nInt === 0 && esp.nDer === 0) {
      pasos.push(
        "1. Nivel inicial en baja frecuencia: K = " + formatNum(esp.kVal, 2).replace(/,0$/, "") +
        " da 20\u00b7log10(|K|) = " + formatNum(kDb, 1) + " dB con pendiente 0 dB/dec hasta el primer corte."
      );
    } else if (esp.nInt > 0) {
      pasos.push(
        "1. Baja frecuencia: K = " + formatNum(esp.kVal, 2).replace(/,0$/, "") + " (" + formatNum(kDb, 1) +
        " dB) con integrador (\u221220 dB/dec, fase \u221290\u00b0). En " + sym + " = " + formatFreq(esp.x0) +
        " " + uLabel + " parte desde " + formatNum(esp.nivelInicialDb, 1) + " dB."
      );
    } else {
      pasos.push(
        "1. Baja frecuencia: K = " + formatNum(esp.kVal, 2).replace(/,0$/, "") + " (" + formatNum(kDb, 1) +
        " dB) con derivador (+20 dB/dec, fase +90\u00b0). En " + sym + " = " + formatFreq(esp.x0) +
        " " + uLabel + " parte desde " + formatNum(esp.nivelInicialDb, 1) + " dB."
      );
    }

    var slope = esp.pendienteInicial;
    var lastW = esp.x0;
    var lastDb = esp.nivelInicialDb;
    for (var i = 0; i < esp.singularidades.length; i++) {
      var s = esp.singularidades[i];
      var dbAtW = lastDb + slope * (L10(s.w) - L10(lastW));
      var deltaSlope = s.tipo === "polo" ? "\u221220" : s.tipo === "polo2" ? "\u221240" : s.tipo === "cero2" ? "+40" : "+20";
      var newSlope = slope + (s.tipo === "polo" ? -20 : s.tipo === "polo2" ? -40 : s.tipo === "cero2" ? 40 : 20);
      var realCorr = s.tipo === "polo"
        ? "curva real \u22123,0 dB por debajo de la asíntota"
        : s.tipo === "polo2"
          ? "pico real de " + formatNum(-20 * L10(2 * (s.z || 0.3)), 1) + " dB sobre la esquina (\u03b6 = " + formatNum(s.z || 0.3, 2) + ")"
          : "curva real +3,0 dB por encima de la asíntota";
      pasos.push(
        (i + 2) + ". En " + sym + " = " + formatFreq(s.w) + " " + uLabel + " (" + singularidadNombre(s.tipo) +
        "): la asíntota llega a " + formatNum(dbAtW, 1) + " dB, cambia " + deltaSlope + " dB/dec (pasa a " +
        (newSlope > 0 ? "+" : "") + newSlope + " dB/dec); " + realCorr + "."
      );
      lastW = s.w;
      lastDb = dbAtW;
      slope = newSlope;
    }

    pasos.push(
      (esp.singularidades.length + 2) + ". Balance de fase asintótica: arranca en " + esp.faseInicialDeg +
      "\u00b0 y termina en " + esp.faseFinalDeg + "\u00b0 en alta frecuencia."
    );
    return pasos;
  }

  function evaluarEjercicioBode(ejercicio, dibujoUsuario) {
    var d = dibujoUsuario || {};
    var uLabel = ejercicio.unidad === "Hz" ? "Hz" : "rad/s";
    var sym = ejercicio.unidad === "Hz" ? "f" : "\u03c9";
    var esp = calcularEsperados(ejercicio);
    var userSings = (Array.isArray(d.singularidades) ? d.singularidades : []).filter(function (s) {
      return s && s.w > 0;
    });

    var pendUser = Number.isFinite(Number(d.pendienteInicial)) ? Number(d.pendienteInicial) : 0;
    var nivelUser = Number.isFinite(Number(d.nivelInicialDb)) ? Number(d.nivelInicialDb) : 0;
    var faseUser = Number.isFinite(Number(d.faseInicialDeg)) ? Number(d.faseInicialDeg) : 0;

    var diagnosticos = [];

    // 1. Baja frecuencia (2.5 pts)
    var ptsPend = pendUser === esp.pendienteInicial ? 1.25 : 0;
    diagnosticos.push({
      ok: ptsPend > 0,
      titulo: "Pendiente en baja frecuencia",
      detalle: ptsPend > 0
        ? "Correcto: " + (esp.pendienteInicial > 0 ? "+" : "") + esp.pendienteInicial + " dB/dec."
        : "Marcaste " + (pendUser > 0 ? "+" : "") + pendUser + " dB/dec, pero al haber " +
          (esp.nInt ? "integrador" : esp.nDer ? "derivador" : "término K constante") +
          " la pendiente inicial es " + (esp.pendienteInicial > 0 ? "+" : "") + esp.pendienteInicial + " dB/dec."
    });

    var diffNivel = Math.abs(nivelUser - esp.nivelInicialDb);
    var ptsNivel = diffNivel <= 1.5 ? 1.25 : diffNivel <= 4 ? 0.6 : 0;
    diagnosticos.push({
      ok: diffNivel <= 1.5,
      titulo: "Nivel inicial en " + sym + " = " + formatFreq(esp.x0) + " " + uLabel,
      detalle: diffNivel <= 1.5
        ? "Correcto: " + formatNum(nivelUser, 1) + " dB (teórico " + formatNum(esp.nivelInicialDb, 1) + " dB)."
        : "Pusiste " + formatNum(nivelUser, 1) + " dB, pero en " + sym + " = " + formatFreq(esp.x0) +
          " " + uLabel + " debe valer " + formatNum(esp.nivelInicialDb, 1) + " dB."
    });

    // 2. Polos y ceros (3.5 pts)
    var usedUser = new Array(userSings.length).fill(false);
    var ptsSing = 0;
    var perSingMax = esp.singularidades.length ? 3.5 / esp.singularidades.length : 3.5;

    for (var i = 0; i < esp.singularidades.length; i++) {
      var target = esp.singularidades[i];
      var bestIdx = -1;
      var bestScore = -1;
      var bestDec = 99;
      for (var j = 0; j < userSings.length; j++) {
        if (usedUser[j]) continue;
        var u = userSings[j];
        var decDiff = Math.abs(L10(u.w / target.w));
        if (decDiff > 0.18) continue;
        var sameType = u.tipo === target.tipo;
        var candScore = (sameType ? 2 : 1) - decDiff;
        if (candScore > bestScore) {
          bestScore = candScore;
          bestIdx = j;
          bestDec = decDiff;
        }
      }

      if (bestIdx === -1) {
        diagnosticos.push({
          ok: false,
          titulo: "Falta " + singularidadNombre(target.tipo) + " en " + formatFreq(target.w) + " " + uLabel,
          detalle: "No colocaste ninguna singularidad cerca de " + sym + " = " + formatFreq(target.w) + " " + uLabel + "."
        });
      } else {
        usedUser[bestIdx] = true;
        var matched = userSings[bestIdx];
        if (matched.tipo === target.tipo) {
          var acc = bestDec <= 0.04 ? 1 : bestDec <= 0.12 ? 0.85 : 0.6;
          ptsSing += perSingMax * acc;
          diagnosticos.push({
            ok: bestDec <= 0.12,
            titulo: singularidadNombre(target.tipo) + " en " + formatFreq(target.w) + " " + uLabel,
            detalle: bestDec <= 0.04
              ? "Ubicación exacta (" + formatFreq(matched.w) + " " + uLabel + ")."
              : "Tipo correcto en " + formatFreq(matched.w) + " " + uLabel + " (exacto: " + formatFreq(target.w) + " " + uLabel + ")."
          });
        } else if (target.tipo === "rhp" && matched.tipo === "cero") {
          ptsSing += perSingMax * 0.35;
          diagnosticos.push({
            ok: false,
            titulo: "Cero en SPD confundido con cero real en " + formatFreq(target.w) + " " + uLabel,
            detalle: "Ambos suben +20 dB/dec en módulo, pero (1 \u2212 s/\u03c9) está en el semiplano derecho y resta 90\u00b0 en fase."
          });
        } else if (target.tipo === "polo2" && matched.tipo === "polo") {
          ptsSing += perSingMax * 0.35;
          diagnosticos.push({
            ok: false,
            titulo: "Polos complejos marcados como polo simple en " + formatFreq(target.w) + " " + uLabel,
            detalle: "El término cuadrático cae \u221240 dB/dec (no \u221220) y baja 180\u00b0 de fase con pico de resonancia."
          });
        } else {
          diagnosticos.push({
            ok: false,
            titulo: "Tipo incorrecto en " + formatFreq(target.w) + " " + uLabel,
            detalle: "Pusiste " + singularidadNombre(matched.tipo) + ", cuando la función tiene " + singularidadNombre(target.tipo) + "."
          });
        }
      }
    }

    var sobrantes = 0;
    for (var k = 0; k < userSings.length; k++) {
      if (!usedUser[k]) {
        sobrantes += 1;
        diagnosticos.push({
          ok: false,
          titulo: "Singularidad sobrante en " + formatFreq(userSings[k].w) + " " + uLabel,
          detalle: singularidadNombre(userSings[k].tipo) + " en " + formatFreq(userSings[k].w) + " " + uLabel + " no figura en H(s)."
        });
      }
    }
    ptsSing = Math.max(0, ptsSing - sobrantes * 0.5);

    // 3. Fidelidad RMS módulo asintótico (2.5 pts)
    var curvasUser = evaluarCurvaUsuario(d, ejercicio.lo, ejercicio.hi, esp.curvasReales.x.length);
    var sumSq = 0;
    var nPts = esp.curvasReales.x.length;
    for (var m = 0; m < nPts; m++) {
      var errDb = curvasUser.asymDb[m] - esp.curvasReales.asymDb[m];
      sumSq += errDb * errDb;
    }
    var rmsDb = Math.sqrt(sumSq / nPts);
    var ptsRms = rmsDb <= 1.5 ? 2.5 : rmsDb <= 4 ? 1.8 : rmsDb <= 8 ? 1.0 : rmsDb <= 15 ? 0.4 : 0;

    // 4. Fase inicial y final (1.5 pts)
    var userFinDeg = curvasUser.asymDeg[curvasUser.asymDeg.length - 1];
    var okFaseIni = Math.abs(faseUser - esp.faseInicialDeg) <= 10;
    var okFaseFin = Math.abs(userFinDeg - esp.faseFinalDeg) <= 15;
    var ptsFase = (okFaseIni ? 0.75 : 0) + (okFaseFin ? 0.75 : 0);
    diagnosticos.push({
      ok: okFaseIni && okFaseFin,
      titulo: "Fase inicial y final",
      detalle: okFaseIni && okFaseFin
        ? "Correcto: de " + esp.faseInicialDeg + "\u00b0 a " + esp.faseFinalDeg + "\u00b0."
        : "Tu fase va de " + Math.round(faseUser) + "\u00b0 a " + Math.round(userFinDeg) +
          "\u00b0; la respuesta correcta va de " + esp.faseInicialDeg + "\u00b0 a " + esp.faseFinalDeg + "\u00b0."
    });

    var rawTotal = ptsPend + ptsNivel + ptsSing + ptsRms + ptsFase;
    var nota10 = Math.round(Math.max(0, Math.min(10, rawTotal)) * 10) / 10;

    var erroresEsquina = esp.singularidades.map(function (s) {
      var termAtW = evaluarTermino({ t: s.tipo, w: s.w, z: s.z }, s.w);
      var realDb = 20 * L10(termAtW.mag);
      return {
        w: s.w,
        tipo: s.tipo,
        deltaDb: realDb,
        nota: sym + " = " + formatFreq(s.w) + ": error exacto " + (realDb >= 0 ? "+" : "") + formatNum(realDb, 1) + " dB"
      };
    });

    var resumen = nota10 >= 9
      ? "Trazado de matrícula: módulo asintótico, frecuencias de corte y balance de fase clavados."
      : nota10 >= 6
        ? "Buen planteamiento general; revisa los puntos marcados abajo (esquinas o fase final)."
        : "Hay desajustes en cortes, pendientes o fase. Compara la curva ámbar con la azul y repasa los pasos.";

    return {
      nota10: nota10,
      rmsDb: rmsDb,
      resumen: resumen,
      diagnosticos: diagnosticos,
      pasosSolucion: generarPasosSolucion(ejercicio, esp),
      esperado: esp,
      curvasReales: esp.curvasReales,
      curvasUsuario: curvasUser,
      erroresEsquina: erroresEsquina
    };
  }

  return {
    xmur3: xmur3,
    mulberry32: mulberry32,
    randomSeedString: randomSeedString,
    normalizeSeed: normalizeSeed,
    formatFreq: formatFreq,
    formatNum: formatNum,
    snapFrequency: snapFrequency,
    evaluarTermino: evaluarTermino,
    calcularRangoLog: calcularRangoLog,
    evaluarCurvasBode: evaluarCurvasBode,
    evaluarCurvaUsuario: evaluarCurvaUsuario,
    resumirTramosUsuario: resumirTramosUsuario,
    generarEjercicioBode: generarEjercicioBode,
    formatearFuncionHtml: formatearFuncionHtml,
    evaluarEjercicioBode: evaluarEjercicioBode
  };
});
