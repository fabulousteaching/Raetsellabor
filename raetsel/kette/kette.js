/* Rätsellabor – Generator «Verbinderätsel» (früher «Kettenrätsel»)
   Kreise mit Wörtern oder Rechnungen. Wer bei START beginnt und jedes Wort mit seinem Partner in einem anderen Kreis
   verbindet, zeichnet einen Buchstaben oder eine Zahl. Jede Linie der Form ist ein Paar; jeder Kreis der Form enthält
   je ein Wort für jede Linie, die an ihn stösst. Dazu kommen Ablenker-Kreise, deren Wörter keinen Partner haben:
   Jedes Wort auf dem Blatt passt zu höchstens einem anderen (bei Mathe: jeder Wert kommt höchstens zweimal vor).
   Fächer: Mathe (Rechnungen, erzeugt), Deutsch, Englisch, Französisch (eigene Paare; Übersetzung automatisch). */
(function(){
'use strict';
var tx = Labor.uebersetzer('kettenraetsel');

/* KERN-START */
var Kern = (function(){
  function zufall(seed){
    var s = (Math.imul(seed >>> 0 || 1, 2654435761) ^ 0x5bd1e995) >>> 0 || 1;
    function n(){ s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }
    for (var i = 0; i < 8; i++) n();
    return n;
  }
  function mischen(a, rnd){ for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Sprache der Seite (Brüche in Worten, Wortpaar-Vorschläge); in Node-Tests Deutsch
  var SPR = typeof Labor !== 'undefined' && Labor.sprache ? Labor.sprache : 'de';

  /* Formen im Raster 4 × 6 (y nach unten): Striche als Punktfolgen. Derselbe Punkt in mehreren Strichen ist derselbe Kreis
     (Verzweigung, höchstens drei Linien je Kreis). Jeder Teil der Form beginnt bei seinem ersten Punkt (START).
     Abstände geprüft: Kreise mindestens 1.4 auseinander, keine Linie näher als 0.75 an einem fremden Kreis. */
  var ZEICHEN = {
    A:[[[0, 6], [0.8, 3.6], [2, 0], [3.2, 3.6], [4, 6]], [[0.8, 3.6], [3.2, 3.6]]],
    B:[[[0, 6], [0, 3], [0, 0], [2.6, 0], [3.7, 1.5], [2.4, 3], [0, 3]], [[2.4, 3], [4, 4.5], [2.7, 6], [0, 6]]],
    C:[[[3.9, 1], [2, 0], [0.2, 1.3], [0, 3], [0.2, 4.7], [2, 6], [3.9, 5]]],
    D:[[[0, 6], [0, 3], [0, 0], [2, 0], [3.6, 1.2], [4, 3], [3.6, 4.8], [2, 6], [0, 6]]],
    E:[[[4, 0], [2, 0], [0, 0], [0, 3], [0, 6], [2, 6], [4, 6]], [[0, 3], [2.6, 3]]],
    F:[[[0, 6], [0, 3], [0, 0], [2, 0], [4, 0]], [[0, 3], [2.6, 3]]],
    G:[[[3.9, 1], [2, 0], [0.2, 1.3], [0, 3], [0.2, 4.7], [2, 6], [3.8, 5.2], [4, 3.4], [2.4, 3.4]]],
    H:[[[0, 6], [0, 3], [0, 0]], [[4, 0], [4, 3], [4, 6]], [[0, 3], [2, 3], [4, 3]]],
    I:[[[2, 6], [2, 4], [2, 2], [2, 0]]],
    J:[[[4, 0], [4, 2], [4, 4], [3.4, 5.6], [1.8, 6], [0.3, 5]]],
    K:[[[0, 6], [0, 3], [0, 0]], [[3.8, 0], [1.6, 1.74], [0, 3]], [[1.6, 1.74], [2.8, 3.9], [4, 6]]],
    L:[[[0, 0], [0, 2], [0, 4], [0, 6], [2, 6], [4, 6]]],
    M:[[[0, 6], [0, 3], [0, 0], [2, 3], [4, 0], [4, 3], [4, 6]]],
    N:[[[0, 6], [0, 3], [0, 0], [2, 3], [4, 6], [4, 3], [4, 0]]],
    O:[[[2, 0], [3.7, 1.2], [4, 3], [3.7, 4.8], [2, 6], [0.3, 4.8], [0, 3], [0.3, 1.2], [2, 0]]],
    P:[[[0, 6], [0, 3], [0, 0], [2.4, 0], [3.8, 1.5], [2.4, 3], [0, 3]]],
    Q:[[[2, 0], [3.7, 1.2], [4, 3], [3.7, 4.8], [2, 6], [0.3, 4.8], [0, 3], [0.3, 1.2], [2, 0]], [[3.7, 4.8], [4.4, 6.2]]],
    R:[[[0, 6], [0, 3], [0, 0], [2.4, 0], [3.8, 1.5], [2.4, 3], [0, 3]], [[2.4, 3], [3.2, 4.5], [4, 6]]],
    S:[[[3.8, 0.8], [2, 0], [0.2, 1.2], [1.2, 2.7], [2.8, 3.3], [3.8, 4.8], [2, 6], [0.2, 5.2]]],
    T:[[[2, 6], [2, 4], [2, 2], [2, 0]], [[0, 0], [2, 0], [4, 0]]],
    U:[[[0, 0], [0, 2.2], [0.3, 4.6], [2, 6], [3.7, 4.6], [4, 2.2], [4, 0]]],
    V:[[[0, 0], [1, 3], [2, 6], [3, 3], [4, 0]]],
    W:[[[0, 0], [0.5, 3], [1, 6], [2, 2.5], [3, 6], [3.5, 3], [4, 0]]],
    X:[[[0, 0], [1, 1.5], [3, 4.5], [4, 6]], [[4, 0], [3, 1.5], [1, 4.5], [0, 6]]],
    Y:[[[2, 6], [2, 4.5], [2, 3]], [[0, 0], [1, 1.5], [2, 3], [3, 1.5], [4, 0]]],
    Z:[[[0, 0], [2, 0], [4, 0], [2, 3], [0, 6], [2, 6], [4, 6]]],
    0:[[[2, 0], [3.4, 0.9], [3.8, 3], [3.4, 5.1], [2, 6], [0.6, 5.1], [0.2, 3], [0.6, 0.9], [2, 0]]],
    1:[[[0.6, 1.8], [2.4, 0], [2.4, 2], [2.4, 4], [2.4, 6]]],
    2:[[[0.2, 1.2], [2, 0], [3.8, 1.3], [3.2, 3.2], [1.6, 4.6], [0, 6], [2, 6], [4, 6]]],
    3:[[[0.2, 0.8], [2, 0], [3.7, 1.2], [1.6, 3], [3.8, 4.6], [2, 6], [0.2, 5.2]]],
    4:[[[3, 6], [3, 2.4], [3, 0], [1.4, 2.2], [0, 4.2], [1.8, 4.2], [4, 4.2]]],
    5:[[[3.8, 0], [1, 0], [0.4, 2.6], [2.2, 2.4], [3.8, 3.6], [3.6, 5.2], [2, 6], [0.2, 5.3]]],
    6:[[[3.6, 0.6], [2, 0], [0.4, 1.2], [0, 3.4], [0.4, 5.2], [2, 6], [3.7, 5], [3.4, 3.3], [1.8, 2.8], [0, 3.4]]],
    7:[[[0, 0], [2, 0], [4, 0], [2.8, 2], [1.8, 4], [1, 6]]],
    8:[[[2, 0], [3.6, 1.1], [2.9, 2.6], [0.2, 4.6], [2, 6], [3.8, 4.6], [1.1, 2.6], [0.4, 1.1], [2, 0]]]
  };
  ZEICHEN[9] = ZEICHEN[6].map(function(s){ return s.map(function(p){ return [Math.round((4 - p[0]) * 10) / 10, Math.round((6 - p[1]) * 10) / 10]; }); });   // 9 = 6 gedreht
  /* Ohne dreigeteilte Kreise: keine Verzweigung und keine geschlossenen Ringe – Querstriche stossen nicht an, Ringe haben
     eine kleine Lücke. Jeder Teil ist ein offener Strich mit START und ENDE (gleich geprüft wie oben). */
  var ZEICHEN_EINFACH = {
  A:[[[0, 6], [0.9, 3], [2, 0], [3.1, 3], [4, 6]], [[1.3, 4.4], [2.7, 4.4]]],
    B:[[[0, 6], [0, 3], [0, 0], [2.6, 0], [3.7, 1.5], [2.2, 3], [3.9, 4.4], [3, 5.9], [1.5, 6.1]]],
    D:[[[0, 4.6], [0, 2.3], [0, 0], [2, 0], [3.6, 1.2], [4, 3], [3.6, 4.8], [2, 6], [0.5, 6]]],
    E:[[[4, 0], [2, 0], [0, 0], [0, 3], [0, 6], [2, 6], [4, 6]], [[1.5, 3], [3.2, 3]]],
    F:[[[0, 6], [0, 3], [0, 0], [2, 0], [4, 0]], [[1.5, 3], [3.2, 3]]],
    H:[[[0, 6], [0, 4], [0, 2], [0, 0]], [[4, 0], [4, 2], [4, 4], [4, 6]], [[1.3, 3], [2.7, 3]]],
    K:[[[0, 6], [0, 3], [0, 0]], [[3.8, 0], [2.4, 1.5], [1.45, 3], [2.4, 4.5], [3.8, 6]]],
    O:[[[2, 0], [3.7, 1.2], [4, 3], [3.7, 4.8], [2, 6], [0.3, 4.8], [0, 3], [0.3, 1.2]]],
    P:[[[0, 6], [0, 3], [0, 0], [2.4, 0], [3.8, 1.5], [1.5, 3]]],
    Q:[[[4, 3], [3.7, 1.2], [2, 0], [0.3, 1.2], [0, 3], [0.3, 4.8], [2, 6], [3.4, 5.4]], [[2.6, 3.4], [4.9, 5.2]]],
    R:[[[0, 6], [0, 3], [0, 0], [2.4, 0], [3.8, 1.5], [1.5, 3]], [[2.6, 4], [4, 6]]],
    T:[[[0, 0], [2, 0], [4, 0]], [[2, 6], [2, 3.75], [2, 1.5]]],
    Y:[[[0, 0], [1, 1.5], [2, 3], [3, 1.5], [4, 0]], [[2, 6], [2, 4.5]]],
    0:[[[2, 0], [3.4, 0.9], [3.8, 3], [3.4, 5.1], [2, 6], [0.6, 5.1], [0.2, 3], [0.6, 0.9]]],
    6:[[[3.6, 0.6], [2, 0], [0.4, 1.2], [0, 3.4], [0.4, 5.2], [2, 6], [3.7, 5], [3.4, 3.3], [1.8, 2.8]]],
    8:[[[2, 0], [3.6, 1.1], [2.9, 2.6], [0.2, 4.6], [2, 6], [3.8, 4.6], [1.1, 2.6], [0.4, 1.1]]]
  };
  ZEICHEN_EINFACH[9] = ZEICHEN_EINFACH[6].map(function(s){ return s.map(function(p){ return [Math.round((4 - p[0]) * 10) / 10, Math.round((6 - p[1]) * 10) / 10]; }); });

  // Form → { ecken:[[x, y]], kanten:[[a, b]], grad:[], start:[Ecken], ende:[Ecken] }; einfach: ohne dreigeteilte Kreise
  function form(z, einfach){
    var ecken = [], kanten = [], index = {};
    function ecke(p){ var k = p[0].toFixed(2) + ',' + p[1].toFixed(2); if (!(k in index)){ index[k] = ecken.length; ecken.push(p); } return index[k]; }
    ((einfach && ZEICHEN_EINFACH[z]) || ZEICHEN[z] || []).forEach(function(s){
      for (var i = 1; i < s.length; i++){
        var a = ecke(s[i - 1]), b = ecke(s[i]);
        if (a !== b && !kanten.some(function(k){ return (k[0] === a && k[1] === b) || (k[0] === b && k[1] === a); })) kanten.push([a, b]);
      }
    });
    var grad = ecken.map(function(){ return 0; }), teil = ecken.map(function(_, i){ return i; });
    function wurzel(i){ return teil[i] === i ? i : (teil[i] = wurzel(teil[i])); }
    kanten.forEach(function(k){ grad[k[0]]++; grad[k[1]]++; teil[wurzel(k[0])] = wurzel(k[1]); });
    var start = [], gesehen = {};
    ecken.forEach(function(_, i){ var w = wurzel(i); if (!gesehen[w]){ gesehen[w] = true; start.push(i); } });   // je Teil der erste Punkt
    var ende = ecken.map(function(_, i){ return i; }).filter(function(i){ return grad[i] === 1 && start.indexOf(i) < 0; });
    return { ecken:ecken, kanten:kanten, grad:grad, start:start, ende:ende };
  }

  /* ---------- Paare ---------- */
  // Liste [[a, b]] → gültige Paare; jedes Wort (ohne Gross-/Kleinschreibung) nur einmal
  function paareListe(liste){
    var paare = [], ohne = 0, doppelt = 0, gesehen = {};
    liste.forEach(function(x){
      var a = String(x[0] || '').trim(), b = String(x[1] || '').trim();
      if (!a && !b) return;
      if (!a || !b){ ohne++; return; }
      var ka = a.toLowerCase(), kb = b.toLowerCase();
      if (gesehen[ka] || gesehen[kb] || ka === kb){ doppelt++; return; }
      gesehen[ka] = gesehen[kb] = true;
      paare.push({ a:a, b:b });
    });
    return { paare:paare, ohne:ohne, doppelt:doppelt };
  }
  /* Mathe: Paare { a, b, w } mit lauter verschiedenen Werten w – so passt jede Aufgabe zu genau einem Kreis
     (bei Brüchen auch keine gleichwertigen wie 1/2 und 2/4). Aus einer Kandidatenliste in zufälliger Reihenfolge. */
  function auswaehlen(kand, anzahl, rnd){
    var aus = [], werte = {};
    mischen(kand, rnd).forEach(function(k){
      var key = (Math.round(k.w * 1e6) / 1e6).toString();
      if (aus.length >= anzahl || werte[key]) return;
      werte[key] = true; aus.push({ a:k.a, b:k.b });
    });
    return aus;
  }
  // Plus und Minus im Zahlenraum bis max
  function plusMinus(ops, max, anzahl, rnd){
    var kand = [], z = function(a, b){ return a + Math.floor(rnd() * (b - a + 1)); };
    for (var v = 0; v < Math.max(300, anzahl * 20); v++){
      var op = ops[Math.floor(rnd() * ops.length)], a, b, w;
      if (op === 'minus'){ a = z(2, max); b = z(1, a - 1); w = a - b; kand.push({ a:a + ' − ' + b, b:String(w), w:w }); }
      else { w = z(2, max); a = z(1, w - 1); b = w - a; kand.push({ a:a + ' + ' + b, b:String(w), w:w }); }
    }
    return auswaehlen(kand, anzahl, rnd);
  }
  // Einmaleins: gewählte Reihen, Mal und/oder Geteilt (3 · 7 = 21, 21 : 7 = 3)
  function einmaleins(reihen, arten, anzahl, rnd){
    var kand = [];
    reihen.forEach(function(r){
      for (var a = 1; a <= 10; a++){
        if (arten.indexOf('mal') >= 0) kand.push({ a:a + ' · ' + r, b:String(a * r), w:a * r });
        if (arten.indexOf('geteilt') >= 0) kand.push({ a:(a * r) + ' : ' + r, b:String(a), w:a });
      }
    });
    return auswaehlen(kand, anzahl, rnd);
  }
  /* Brüche (früher «Dezimalzahlen»): Bruch ↔ Dezimalzahl (3/4 ↔ 0.75), mit allen Nennern, deren Dezimalzahl abbricht –
     Halbe, Viertel, Fünftel, Achtel, Zehntel … (Drittel, Siebtel usw. hätten unendlich viele Stellen). Nur gekürzte Brüche,
     jeder Wert nur einmal. Stufe 1: Nenner 2, 4, 5, 10 · 2: dazu 8, 20, 25, 50, 100 · 3: dazu 40, 125, 200, 250, 500, 1000 */
  var BRUCH_NENNER = { 1:[2, 4, 5, 10], 2:[2, 4, 5, 8, 10, 20, 25, 50, 100], 3:[2, 4, 5, 8, 10, 20, 25, 40, 50, 100, 125, 200, 250, 500, 1000] };
  function ggt(a, b){ while (b){ var t = a % b; a = b; b = t; } return a; }
  function dezimalText(z, k, sep){ var t = String(z); while (t.length < k + 1) t = '0' + t; return t.slice(0, -k) + sep + t.slice(-k); }
  // z/N als Dezimalzahl mit so vielen Stellen wie nötig (höchstens 3): 3/8 → 0.375
  function alsDezimal(z, N, sep){ for (var k = 1; k <= 3; k++){ var p = Math.pow(10, k); if ((z * p) % N === 0) return dezimalText(z * p / N, k, sep); } return null; }
  // art: 'echt' (kleiner als 1: 3/4 = 0.75), 'unecht' (grösser als 1: 5/4 = 1.25) oder 'beides'
  function dezimal(stufe, sep, art, anzahl, rnd){
    // je Nenner eine Gruppe; dann reihum aus jeder Gruppe einen Bruch – sonst gäbe es fast nur Hundertstel und Tausendstel
    var gruppen = (BRUCH_NENNER[stufe] || BRUCH_NENNER[1]).map(function(N){
      var g = [], von = art === 'unecht' ? N + 1 : 1, bis = art === 'echt' ? N - 1 : 3 * N - 1;
      for (var z = von; z <= bis; z++){
        if (z % N === 0 || ggt(z, N) !== 1) continue;
        var d = alsDezimal(z, N, sep);
        if (d) g.push({ a:z + '/' + N, b:d, w:z / N });
      }
      return mischen(g, rnd);
    });
    var aus = [], werte = {};
    while (aus.length < anzahl && gruppen.some(function(g){ return g.length; })){
      mischen(gruppen.slice(), rnd).forEach(function(g){
        if (!g.length || aus.length >= anzahl) return;
        var k = g.pop(), key = (Math.round(k.w * 1e6) / 1e6).toString();
        if (!werte[key]){ werte[key] = true; aus.push({ a:k.a, b:k.b }); }
      });
    }
    return aus;
  }
  /* Brüche als Bild: Bruch ↔ Kreis mit n gleichen Teilen, z davon gefärbt (Text «◔z/n», gezeichnet mit bruchBild).
     Hier gehen alle Nenner, auch Drittel, Sechstel, Siebtel, Neuntel. Nur echte, gekürzte Brüche; jeder Wert nur einmal,
     reihum über die Nenner. Stufe 1: Nenner 2–6 (11 Brüche) · 2: bis 10 (31) · 3: bis 12 (45) */
  var BILD_NENNER = { 1:[2, 3, 4, 5, 6], 2:[2, 3, 4, 5, 6, 7, 8, 9, 10], 3:[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] };
  var BRUCH_BILD = /^◔(\d+)\/(\d+)$/;
  function bruchBilder(stufe, anzahl, rnd){
    var gruppen = (BILD_NENNER[stufe] || BILD_NENNER[1]).map(function(N){
      var g = [];
      for (var z = 1; z < N; z++) if (ggt(z, N) === 1) g.push({ a:z + '/' + N, b:'◔' + z + '/' + N });
      return mischen(g, rnd);
    });
    var aus = [];
    while (aus.length < anzahl && gruppen.some(function(g){ return g.length; }))
      mischen(gruppen.slice(), rnd).forEach(function(g){ if (g.length && aus.length < anzahl) aus.push(g.pop()); });
    return aus;
  }
  /* Kreis mit n Teilen um (cx, cy), Radius r; z Teile ab oben im Uhrzeigersinn gefärbt (Grau-Blau, auch schwarz-weiss
     gedruckt gut zu sehen). Als SVG-Stück, ohne eigenes <svg>. */
  function bruchBild(cx, cy, r, z, n, tinte){
    tinte = tinte || '#1C1714';
    function pkt(i){ var a = -Math.PI / 2 + 2 * Math.PI * i / n; return (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2); }
    var h = '<g class="bruch-bild">', sw = Math.max(0.8, r * 0.07).toFixed(2);
    if (z >= n) h += '<circle cx="' + cx.toFixed(2) + '" cy="' + cy.toFixed(2) + '" r="' + r.toFixed(2) + '" fill="#8FB8D8"/>';
    else if (z > 0) h += '<path d="M' + cx.toFixed(2) + ' ' + cy.toFixed(2) + 'L' + pkt(0) + 'A' + r.toFixed(2) + ' ' + r.toFixed(2) + ' 0 ' + (2 * z > n ? 1 : 0) + ' 1 ' + pkt(z) + 'Z" fill="#8FB8D8"/>';
    h += '<circle cx="' + cx.toFixed(2) + '" cy="' + cy.toFixed(2) + '" r="' + r.toFixed(2) + '" fill="none" stroke="' + tinte + '" stroke-width="' + sw + '"/>';
    if (n > 1) for (var i = 0; i < n; i++) h += '<path d="M' + cx.toFixed(2) + ' ' + cy.toFixed(2) + 'L' + pkt(i) + '" stroke="' + tinte + '" stroke-width="' + (sw * 0.8).toFixed(2) + '"/>';
    return h + '</g>';
  }
  // Brüche in Worten ↔ Bruch («drei Fünftel» ↔ 3/5); reichen die echten Brüche nicht, kommen unechte dazu
  var ZAHLWORT = SPR === 'en' ? ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen',
      'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three']
    : SPR === 'it' ? ['', 'un', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici', 'tredici', 'quattordici',
      'quindici', 'sedici', 'diciassette', 'diciotto', 'diciannove', 'venti', 'ventuno', 'ventidue', 'ventitré']
    : SPR === 'fr' ? ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze',
      'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt', 'vingt et un', 'vingt-deux', 'vingt-trois']
    : ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn',
      'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig', 'einundzwanzig', 'zweiundzwanzig', 'dreiundzwanzig'];
  // Nenner: [Einzahl, Mehrzahl]
  var NENNER = SPR === 'en' ? { 2:['half', 'halves'], 3:['third', 'thirds'], 4:['quarter', 'quarters'], 5:['fifth', 'fifths'], 6:['sixth', 'sixths'], 7:['seventh', 'sevenths'],
      8:['eighth', 'eighths'], 9:['ninth', 'ninths'], 10:['tenth', 'tenths'], 11:['eleventh', 'elevenths'], 12:['twelfth', 'twelfths'] }
    : SPR === 'it' ? { 2:['mezzo', 'mezzi'], 3:['terzo', 'terzi'], 4:['quarto', 'quarti'], 5:['quinto', 'quinti'], 6:['sesto', 'sesti'], 7:['settimo', 'settimi'],
      8:['ottavo', 'ottavi'], 9:['nono', 'noni'], 10:['decimo', 'decimi'], 11:['undicesimo', 'undicesimi'], 12:['dodicesimo', 'dodicesimi'] }
    : SPR === 'fr' ? { 2:['demi', 'demis'], 3:['tiers', 'tiers'], 4:['quart', 'quarts'], 5:['cinquième', 'cinquièmes'], 6:['sixième', 'sixièmes'], 7:['septième', 'septièmes'],
      8:['huitième', 'huitièmes'], 9:['neuvième', 'neuvièmes'], 10:['dixième', 'dixièmes'], 11:['onzième', 'onzièmes'], 12:['douzième', 'douzièmes'] }
    : { 2:['Halb', 'Halbe'], 3:['Drittel', 'Drittel'], 4:['Viertel', 'Viertel'], 5:['Fünftel', 'Fünftel'], 6:['Sechstel', 'Sechstel'], 7:['Siebtel', 'Siebtel'],
      8:['Achtel', 'Achtel'], 9:['Neuntel', 'Neuntel'], 10:['Zehntel', 'Zehntel'], 11:['Elftel', 'Elftel'], 12:['Zwölftel', 'Zwölftel'] };
  function bruchWort(z, n){ return ZAHLWORT[z] + ' ' + NENNER[n][z === 1 ? 0 : 1]; }
  // art: 'echt' (z. B. drei Fünftel), 'unecht' (z. B. sieben Fünftel; keine ganzen Zahlen) oder 'beides'
  function brueche(max, art, anzahl, rnd){
    var kand = [], n, z;
    for (n = 2; n <= max; n++){
      if (art !== 'unecht') for (z = 1; z < n; z++) kand.push({ a:bruchWort(z, n), b:z + '/' + n, w:z / n });
      if (art !== 'echt') for (z = n + 1; z < 2 * n; z++) kand.push({ a:bruchWort(z, n), b:z + '/' + n, w:z / n });
    }
    return auswaehlen(kand, anzahl, rnd);
  }

  /* Deutsch: eingebaute Vorschläge. Reimwörter: jedes Paar aus einer anderen Reimfamilie (kein Wort reimt sich auf ein
     anderes Paar). Einzahl–Mehrzahl: nur Wörter, deren Mehrzahl anders aussieht. Gegenteile: jedes Wort nur einmal. */
  var VORSCHLAEGE = SPR === 'en' ? {
    reime:'house=mouse cat=hat dog=frog bee=tree cake=snake star=car moon=spoon bear=chair fish=dish goat=boat king=ring bed=red sock=clock ' +
      'bug=mug fox=box pig=wig sun=bun rain=train bell=shell nose=rose night=kite duck=truck ball=wall book=hook pen=hen fan=pan bag=flag ' +
      'cap=map jet=net sand=hand bone=phone tie=pie whale=snail shoe=zoo ship=chip',
    mehrzahl:'mouse=mice child=children foot=feet tooth=teeth man=men woman=women goose=geese box=boxes baby=babies leaf=leaves knife=knives ' +
      'wolf=wolves bus=buses fox=foxes glass=glasses dish=dishes watch=watches city=cities lady=ladies story=stories berry=berries person=people ' +
      'tomato=tomatoes potato=potatoes half=halves loaf=loaves shelf=shelves thief=thieves dog=dogs book=books tree=trees bird=birds apple=apples ' +
      'horse=horses chair=chairs girl=girls boy=boys toy=toys key=keys day=days',
    gegenteile:'big=small hot=cold light=dark loud=quiet fast=slow old=young long=short thick=thin wet=dry full=empty hard=soft up=down early=late ' +
      'day=night open=closed many=few strong=weak rich=poor clean=dirty sweet=sour left=right front=back inside=outside beginning=end summer=winter ' +
      'laugh=cry come=go give=take buy=sell win=lose friend=enemy ask=answer true=false awake=asleep happy=sad high=low near=far'
  } : SPR === 'it' ? {
    reime:'gatto=piatto cane=pane fiore=cuore mela=vela rana=lana luna=duna naso=vaso letto=tetto stella=sella palla=farfalla ' +
      'torta=porta ponte=fonte barca=arca mano=nano dente=serpente oca=foca scarpa=sciarpa treno=fieno gallo=cavallo nave=chiave ' +
      'fata=patata riccio=pasticcio orso=morso cappello=castello gelato=prato bottone=leone formica=amica coniglio=figlio tazza=piazza ' +
      'pino=cuscino mucca=zucca rosa=sposa nido=lido lago=mago fuoco=gioco pera=sera matita=dita sole=viole',
    mehrzahl:'uovo=uova uomo=uomini dito=dita braccio=braccia ginocchio=ginocchia lenzuolo=lenzuola bue=buoi mano=mani ala=ali ' +
      'gatto=gatti cane=cani casa=case mela=mele fiore=fiori libro=libri amico=amici medico=medici lago=laghi fungo=funghi bosco=boschi ' +
      'gioco=giochi tasca=tasche oca=oche camicia=camicie arancia=arance spiaggia=spiagge problema=problemi poeta=poeti albero=alberi ' +
      'bambino=bambini sedia=sedie porta=porte scuola=scuole stella=stelle ruota=ruote pesce=pesci chiave=chiavi nave=navi notte=notti ' +
      'fiume=fiumi treno=treni cavallo=cavalli occhio=occhi',
    gegenteile:'grande=piccolo caldo=freddo chiaro=scuro rumoroso=silenzioso veloce=lento vecchio=giovane lungo=corto grosso=sottile ' +
      'bagnato=asciutto pieno=vuoto duro=morbido sopra=sotto presto=tardi giorno=notte aperto=chiuso molto=poco forte=debole ricco=povero ' +
      'pulito=sporco dolce=salato sinistra=destra davanti=dietro dentro=fuori inizio=fine estate=inverno ridere=piangere venire=andare ' +
      'dare=prendere comprare=vendere vincere=perdere amico=nemico domandare=rispondere vero=falso felice=triste pesante=leggero ' +
      'lontano=vicino entrare=uscire alto=basso'
  } : SPR === 'fr' ? {
    reime:'chat=rat souris=tapis maison=poisson bateau=gâteau lapin=sapin fleur=cœur bouche=mouche poule=boule chaise=fraise pomme=homme ' +
      'lune=prune roue=joue table=sable tortue=laitue vache=tache ours=course dent=vent nez=clé lait=balai feu=jeu bal=cheval tasse=glace ' +
      'poire=armoire chèvre=lèvre bague=vague canard=renard étoile=voile girafe=carafe crocodile=île singe=linge route=goutte robe=globe ' +
      'bouteille=abeille fourchette=chaussette grenouille=citrouille carotte=botte valise=cerise lampe=rampe brosse=bosse pelle=échelle livre=givre arbre=marbre',
    mehrzahl:'cheval=chevaux journal=journaux animal=animaux oiseau=oiseaux bateau=bateaux gâteau=gâteaux château=châteaux jeu=jeux cheveu=cheveux ' +
      'feu=feux chou=choux genou=genoux bijou=bijoux caillou=cailloux hibou=hiboux œil=yeux travail=travaux hôpital=hôpitaux canal=canaux bocal=bocaux ' +
      'chat=chats chien=chiens table=tables fleur=fleurs pomme=pommes livre=livres maison=maisons arbre=arbres fille=filles garçon=garçons ami=amis ' +
      'main=mains pied=pieds porte=portes vélo=vélos mur=murs lit=lits sac=sacs clé=clés école=écoles',
    gegenteile:'grand=petit chaud=froid clair=sombre bruyant=silencieux rapide=lent vieux=jeune long=court épais=mince mouillé=sec plein=vide dur=mou ' +
      'haut=bas tôt=tard jour=nuit ouvert=fermé beaucoup=peu fort=faible riche=pauvre propre=sale sucré=salé gauche=droite devant=derrière ' +
      'dedans=dehors début=fin été=hiver rire=pleurer venir=partir donner=prendre acheter=vendre gagner=perdre ami=ennemi demander=répondre ' +
      'vrai=faux content=triste lourd=léger loin=près entrer=sortir'
  } : {
    reime:'Haus=Maus Buch=Tuch Stein=Bein Rose=Hose Tasche=Flasche Tisch=Fisch Hand=Sand Baum=Traum Hund=Mund Igel=Spiegel Sonne=Tonne Katze=Tatze ' +
      'Nase=Vase Schnecke=Decke Kanne=Pfanne Feder=Leder Ball=Stall Brille=Grille Socke=Glocke Kopf=Topf Bett=Brett Fuchs=Luchs Schuh=Kuh Zahn=Hahn ' +
      'Stern=Kern Wurst=Durst Kamm=Lamm Wal=Schal Floh=Stroh Reh=Klee Ei=Brei Bauch=Strauch Hut=Mut Licht=Gedicht Wagen=Kragen Riese=Wiese ' +
      'Biene=Schiene Rakete=Trompete Daumen=Pflaumen Teller=Keller Gabel=Schnabel Mücke=Brücke Kiste=Liste Tasse=Kasse Puppe=Suppe Rock=Stock ' +
      'Berg=Zwerg Lampe=Rampe Schiff=Riff',
    mehrzahl:'Hund=Hunde Katze=Katzen Baum=Bäume Haus=Häuser Maus=Mäuse Buch=Bücher Kind=Kinder Apfel=Äpfel Vogel=Vögel Blume=Blumen Auto=Autos ' +
      'Ball=Bälle Stuhl=Stühle Tisch=Tische Hand=Hände Fuss=Füsse Zahn=Zähne Kuh=Kühe Schaf=Schafe Pferd=Pferde Fisch=Fische Bett=Betten Glas=Gläser ' +
      'Nuss=Nüsse Wurm=Würmer Mann=Männer Frau=Frauen Rad=Räder Dorf=Dörfer Wald=Wälder Blatt=Blätter Nest=Nester Ei=Eier Huhn=Hühner Ente=Enten ' +
      'Schuh=Schuhe Hut=Hüte Stern=Sterne Wolke=Wolken Brücke=Brücken Tasche=Taschen Stift=Stifte Heft=Hefte Uhr=Uhren Tür=Türen Zug=Züge Boot=Boote ' +
      'Bild=Bilder Lied=Lieder Kopf=Köpfe Topf=Töpfe Gans=Gänse',
    gegenteile:'gross=klein warm=kalt hell=dunkel laut=leise schnell=langsam alt=jung lang=kurz dick=dünn nass=trocken voll=leer schwer=leicht ' +
      'hart=weich oben=unten früh=spät Tag=Nacht offen=geschlossen viel=wenig stark=schwach reich=arm sauber=schmutzig süss=sauer links=rechts ' +
      'vorne=hinten innen=aussen Anfang=Ende Sommer=Winter lachen=weinen kommen=gehen geben=nehmen kaufen=verkaufen gewinnen=verlieren Freund=Feind ' +
      'fragen=antworten richtig=falsch wach=müde'
  };
  function vorschlaege(art, anzahl, rnd){
    var l = (VORSCHLAEGE[art] || '').split(' ').filter(Boolean).map(function(x){ var t = x.split('='); return { a:t[0], b:t[1] }; });
    return mischen(l, rnd).slice(0, anzahl);
  }

  /* ---------- Rätsel belegen ----------
     → { form, woerter[ecke]: [{ t, kante | label }], ablenker:[[w1, w2]], fehlen, moeglich (Ablenker-Kreise maximal) }
     Linien bekommen je ein Paar (Seiten zufällig). Ablenker: von jedem übrigen Paar nur ein Wort – ohne Partner auf dem Blatt. */
  function belegen(z, paare, ablenkerZiel, rnd, einfach){
    var f = form(z, einfach), p = mischen(paare.slice(), rnd), e = f.kanten.length;
    var aus = { zeichen:String(z), einfach:!!einfach, form:f, woerter:[], ablenker:[], fehlen:Math.max(0, e - p.length), moeglich:Math.max(0, Math.floor((p.length - e) / 2)) };
    if (aus.fehlen) return aus;
    var w = f.ecken.map(function(){ return []; });
    f.kanten.forEach(function(k, i){
      var pa = p[i], tausch = rnd() < 0.5;
      w[k[0]].push({ t:tausch ? pa.b : pa.a, kante:i }); w[k[1]].push({ t:tausch ? pa.a : pa.b, kante:i });
    });
    w.forEach(function(l, i){
      mischen(l, rnd);
      if (f.start.indexOf(i) >= 0) l.push({ t:'START', label:true });
      else if (f.ende.indexOf(i) >= 0) l.push({ t:SPR === 'en' ? 'END' : SPR === 'fr' ? 'FIN' : SPR === 'it' ? 'FINE' : 'ENDE', label:true });
    });
    var rest = p.slice(e), n = Math.min(ablenkerZiel, aus.moeglich);
    for (var i = 0; i < n; i++){
      var x = rest[2 * i], y = rest[2 * i + 1];
      aus.ablenker.push([rnd() < 0.5 ? x.a : x.b, rnd() < 0.5 ? y.a : y.b]);
    }
    aus.woerter = w;
    return aus;
  }
  // Prüfen: jedes Wort hat höchstens einen Partner, jede Linie genau einen (Kontrolle für die Tests)
  function eindeutig(r, paare){
    var partner = {};
    paare.forEach(function(p){ partner[p.a.toLowerCase()] = p.b.toLowerCase(); partner[p.b.toLowerCase()] = p.a.toLowerCase(); });
    var alle = [];
    r.woerter.forEach(function(l, i){ l.forEach(function(x){ if (!x.label) alle.push({ t:x.t.toLowerCase(), k:'f' + i }); }); });
    r.ablenker.forEach(function(l, i){ l.forEach(function(t){ alle.push({ t:t.toLowerCase(), k:'a' + i }); }); });
    var anzahl = {}; alle.forEach(function(x){ anzahl[x.t] = (anzahl[x.t] || 0) + 1; });
    return alle.every(function(x){
      if (anzahl[x.t] > 1) return false;
      var treffer = alle.filter(function(y){ return y.t === partner[x.t]; });
      return x.k[0] === 'a' ? treffer.length === 0 : treffer.length === 1 && treffer[0].k !== x.k;
    });
  }

  /* ---------- Ablenker-Kreise verteilen (Pixel) ----------
     Damit die Anordnung die Form nicht verrät: Zuerst kommen Ablenker auf Plätze, an denen andere Buchstaben oder Zahlen
     ihre Kreise hätten (lockvoegel), dann weitere möglichst in die Nähe der Form. Nie auf einer Linie, nie zu nah an einem
     anderen Kreis, nie am Rand. */
  function abstandStrecke(p, a, b){
    var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }
  function verteilen(kreise, strecken, breite, hoehe, r, anzahl, rnd, lockvoegel, kasten){
    var neu = [], alle = kreise.slice();
    function frei(p){
      if (p[0] < r + 4 || p[1] < r + 4 || p[0] > breite - r - 4 || p[1] > hoehe - r - 4) return false;
      if (!strecken.every(function(s){ return abstandStrecke(p, s[0], s[1]) > r + 10; })) return false;
      return alle.every(function(k){ return Math.hypot(p[0] - k[0], p[1] - k[1]) >= 2 * r + 12; });
    }
    mischen((lockvoegel || []).slice(), rnd).forEach(function(p){ if (neu.length < anzahl && frei(p)){ neu.push(p); alle.push(p); } });
    while (neu.length < anzahl){
      var bester = null, bestWert = -Infinity;
      for (var v = 0; v < 260; v++){
        var p = [r + 4 + rnd() * (breite - 2 * r - 8), r + 4 + rnd() * (hoehe - 2 * r - 8)];
        if (!frei(p)) continue;
        var d = Infinity;
        alle.forEach(function(k){ d = Math.min(d, Math.hypot(p[0] - k[0], p[1] - k[1])); });
        var draussen = kasten ? Math.hypot(Math.max(kasten[0] - p[0], 0, p[0] - kasten[2]), Math.max(kasten[1] - p[1], 0, p[1] - kasten[3])) : 0;
        var wert = Math.min(d, 2.8 * r + 20) - 0.6 * draussen;   // genug Abstand, aber lieber in der Nähe der Form
        if (wert > bestWert){ bestWert = wert; bester = p; }
      }
      if (!bester) break;
      neu.push(bester); alle.push(bester);
    }
    return neu;
  }
  return { zufall:zufall, mischen:mischen, ZEICHEN:ZEICHEN, ZEICHEN_EINFACH:ZEICHEN_EINFACH, form:form, paareListe:paareListe, plusMinus:plusMinus, einmaleins:einmaleins, dezimal:dezimal,
    bruchBilder:bruchBilder, bruchBild:bruchBild, BRUCH_BILD:BRUCH_BILD,
    brueche:brueche, bruchWort:bruchWort, VORSCHLAEGE:VORSCHLAEGE, vorschlaege:vorschlaege, belegen:belegen, eindeutig:eindeutig,
    abstandStrecke:abstandStrecke, verteilen:verteilen };
})();
/* KERN-ENDE */
// Für andere Generatoren (z. B. Domino, Mosaik): Mathe-Aufgaben und Deutsch-Vorschläge
window.KettenKern = Kern;

// Fach «deutsch» = Sprache der Seite (Reime, Mehrzahl, Gegenteile in dieser Sprache); Englisch und Französisch = Wörter mit deutscher Übersetzung
var SPRACHFACH = { en:'English', fr:'Français', it:'Italiano' }[Labor.sprache] || 'Deutsch';
var FAECHER = [['mathe', tx('Mathe')], ['deutsch', SPRACHFACH], ['englisch', Labor.sprache === 'de' ? tx('Englisch') : tx('Deutsch – Englisch')], ['franzoesisch', Labor.sprache === 'de' ? tx('Französisch') : tx('Deutsch – Französisch')]];
// «Brüche» ist Bruch ↔ Dezimalzahl (intern 'dezimal'); die frühere Art «Brüche in Worten» gibt es nicht mehr
var MATHE = [['plusminus', tx('Plus & Minus')], ['einmaleins', tx('Einmaleins')], ['dezimal', tx('Brüche')]];
// Brüche als Zahl (Bruch ↔ Dezimalzahl, nur abbrechende) oder als Bild (Bruch ↔ Kreis, alle Nenner bis 12)
var DARSTELLUNG = [['zahl', tx('Bruch ↔ Dezimalzahl')], ['bild', tx('Bruch ↔ Bild')]];
var BILD_STUFEN = [['1', tx('Halbe bis Sechstel')], ['2', tx('bis Zehntel')], ['3', tx('bis Zwölftel')]];
var DEUTSCH = [['reime', tx('Reimwörter')], ['mehrzahl', tx('Einzahl – Mehrzahl')], ['gegenteile', tx('Gegenteile')], ['eigene', tx('Eigene Paare')]];
// Überschriften der Paarliste [links, rechts, Beispiel]; Schlüssel = Liste (Deutsch je Art eine eigene Liste)
var KOEPFE = { 'd-reime':[tx('Wort'), tx('Reimwort'), tx('Haus = Maus')], 'd-mehrzahl':[tx('Einzahl'), tx('Mehrzahl'), tx('Hund = Hunde')], 'd-gegenteile':[tx('Wort'), tx('Gegenteil'), tx('gross = klein')],
  'd-eigene':[tx('Wort'), tx('Partner'), tx('Haus = Maus')], englisch:[tx('Deutsch'), tx('Englisch'), tx('Hund = dog')], franzoesisch:[tx('Deutsch'), tx('Französisch'), tx('Hund = le chien')] };
var ABLENKER = [[0, tx('keine')], [4, tx('wenige')], [8, tx('einige')], [12, tx('viele')]];
var BUCHSTABEN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), ZIFFERN = '0123456789'.split('');
var TINTE = '#1C1714', LINIE = '#0075BA';
var BLATT_B = 639, BLATT_H = 800;   // Zeichenfläche auf dem Blatt (Pixel; das Blatt ist 703 Pixel breit = 186 mm)
function esc(t){ return Labor.esc(t); }
function kaestchen(name, liste){ return liste.map(function(x){ return '<label><input type="checkbox" name="' + name + '" value="' + x[0] + '"><span>' + x[1] + '</span></label>'; }).join(''); }
function chips(name, liste){ return liste.map(function(x){ return '<label><input type="radio" name="' + name + '" value="' + x[0] + '"><span>' + x[1] + '</span></label>'; }).join(''); }

/* ---------- Zeichnen ---------- */
var messer = document.createElement('canvas').getContext('2d');
function breite(t, gr, label){ messer.font = (label ? 'italic 600 ' : '600 ') + gr + 'px ' + Labor.blattSchrift('text'); return messer.measureText(t).width; }
// Bruch übereinander: Zähler, Bruchstrich, Nenner (Mitte bei y)
var BRUCH = /^(\d+)\/(\d+)$/;
function bruchSvg(x, y, gr, t){
  var m = BRUCH.exec(t), w = Math.max(breite(m[1], gr), breite(m[2], gr)) + gr * 0.35;
  return '<text x="' + x.toFixed(1) + '" y="' + (y - 0.6 * gr).toFixed(1) + '" font-size="' + gr.toFixed(1) + '">' + m[1] + '</text>' +
    '<path d="M' + (x - w / 2).toFixed(1) + ' ' + y.toFixed(1) + 'H' + (x + w / 2).toFixed(1) + '" stroke="' + TINTE + '" stroke-width="' + Math.max(1.2, gr * 0.09).toFixed(1) + '"/>' +
    '<text x="' + x.toFixed(1) + '" y="' + (y + 0.66 * gr).toFixed(1) + '" font-size="' + gr.toFixed(1) + '">' + m[2] + '</text>';
}
function istBruch(t){ return BRUCH.test(t) || Kern.BRUCH_BILD.test(t); }
function mitBruch(r){ return r.woerter.some(function(l){ return l.some(function(z){ return !z.label && istBruch(z.t); }); }) || r.ablenker.some(function(l){ return l.some(function(t){ return istBruch(t); }); }); }
// Kreis mit 2 oder 3 waagrechten Feldern (oben → unten); Schrift so gross, wie es in die jeweilige Zeile passt
function kreisSvg(x, y, r, zeilen){
  var n = zeilen.length, h = '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="#fff" stroke="' + TINTE + '" stroke-width="1.6"/>';
  var mitten = n === 3 ? [-0.62, 0, 0.62] : n === 2 ? [-0.42, 0.42] : [0];
  var trenn = n === 3 ? [-0.31, 0.31] : n === 2 ? [0] : [];
  // Platz in der Breite auf Höhe yy (relativ zur Mitte), mit etwas Rand
  function platz(yy){ var a = Math.min(r, Math.abs(yy)); return 2 * Math.sqrt(Math.max(0, r * r - a * a)) - 8; }
  var zweiGr = Math.min(n === 3 ? 0.22 * r : 0.27 * r, 15);   // Schrift für Brüche und zweizeilige Wörter
  trenn.forEach(function(t){ var yy = t * r, w = Math.sqrt(r * r - yy * yy); h += '<path d="M' + (x - w).toFixed(1) + ' ' + (y + yy).toFixed(1) + 'H' + (x + w).toFixed(1) + '" stroke="' + TINTE + '" stroke-width="0.9"/>'; });
  zeilen.forEach(function(z, i){
    var m = mitten[i] * r;
    if (!z.label && BRUCH.test(z.t)){ h += bruchSvg(x, y + m, zweiGr, z.t); return; }
    var bb = !z.label && Kern.BRUCH_BILD.exec(z.t);
    if (bb){ h += Kern.bruchBild(x, y + m, Math.min((n === 3 ? 0.24 : 0.31) * r, 26), +bb[1], +bb[2], TINTE); return; }
    var gr0 = Math.min(n === 3 ? 0.3 * r : 0.33 * r, 16), aussen = Math.abs(m) + (n === 3 ? 0.18 : 0.24) * r;
    var b = breite(z.t, gr0, z.label), gr = b > platz(aussen) ? gr0 * platz(aussen) / b : gr0;
    // Zu klein und mehrere Wörter: auf zwei Zeilen umbrechen (Trennung, bei der die längere Zeile am kürzesten ist)
    var teile = z.t.split(' ');
    if (!z.label && gr < gr0 * 0.8 && teile.length > 1){
      var bester = null;
      for (var k = 1; k < teile.length; k++){
        var l1 = teile.slice(0, k).join(' '), l2 = teile.slice(k).join(' '), w = Math.max(breite(l1, zweiGr), breite(l2, zweiGr));
        if (!bester || w < bester.w) bester = { l1:l1, l2:l2, w:w };
      }
      var g2 = Math.min(zweiGr, zweiGr * platz(Math.abs(m) + 1.15 * zweiGr) / bester.w);
      if (g2 > gr){
        h += '<text x="' + x.toFixed(1) + '" y="' + (y + m - 0.58 * g2).toFixed(1) + '" font-size="' + g2.toFixed(1) + '">' + esc(bester.l1) + '</text>' +
          '<text x="' + x.toFixed(1) + '" y="' + (y + m + 0.62 * g2).toFixed(1) + '" font-size="' + g2.toFixed(1) + '">' + esc(bester.l2) + '</text>';
        return;
      }
    }
    gr = Math.max(7, gr);
    h += '<text x="' + x.toFixed(1) + '" y="' + (y + m).toFixed(1) + '" font-size="' + gr.toFixed(1) + '"' + (z.label ? ' font-style="italic"' : '') + '>' + esc(z.t) + '</text>';
  });
  return h;
}
/* Welches Wort in welches Feld? Die Trennlinien sind immer waagrecht. Jedes Wort kommt in das Feld, das seiner Linie am
   nächsten liegt: Linie nach oben → oberes Feld, nach unten → unteres Feld, waagrecht → mittleres Feld (bei drei Feldern).
   Felder als Bogen am Kreisrand (Grad, 0 = rechts, 90 = unten wie im SVG). Gehen zwei Linien in dieselbe Richtung (z. B. unten
   beim V), beginnt eine Linie am seitlichen Rand ihres Feldes – an der naheliegenden Kreisseite, nie auf der gegenüberliegenden. */
var VOLL = 2 * Math.PI, GRAD = Math.PI / 180;
function normWinkel(a){ a %= VOLL; return a < 0 ? a + VOLL : a; }
var FELDBOGEN = {
  2:[[[180, 360]], [[0, 180]]],
  3:[[[199.5, 340.5]], [[340.5, 379.5], [160.5, 199.5]], [[19.5, 160.5]]]
};
function bogenAbstand(a, b){ var s = b[0] * GRAD, e = b[1] * GRAD, x = normWinkel(a - s); if (x <= e - s) return 0; return Math.min(normWinkel(s - a), normWinkel(a - e)); }
// Punkt im Bogen (mit Rand rand Grad), der dem Winkel a am nächsten liegt
function inBogen(a, boegen, rand){
  var best = null;
  boegen.forEach(function(b){
    var s = (b[0] + rand) * GRAD, e = (b[1] - rand) * GRAD, w;
    if (e < s){ s = e = (b[0] + b[1]) / 2 * GRAD; }
    w = normWinkel(a - s) <= e - s ? a : (normWinkel(s - a) < normWinkel(a - e) ? s : e);
    var d = Math.min(normWinkel(w - a), normWinkel(a - w));
    if (!best || d < best.d) best = { w:w, d:d };
  });
  return best.w;
}
// Reihenfolge der Felder (oben → unten) für einen Kreis der Form; liefert auch den Ansatzwinkel jeder Linie
function felderOrdnen(items){
  var n = items.length, boegen = FELDBOGEN[n], best = null;
  (function probiere(rest, folge){
    if (!rest.length){
      var kosten = 0;
      folge.forEach(function(z, f){ if (!z.label) kosten += boegen[f].reduce(function(m, b){ return Math.min(m, bogenAbstand(z.winkel, b)); }, Infinity); });
      if (!best || kosten < best.kosten - 1e-9) best = { kosten:kosten, folge:folge.slice() };
      return;
    }
    rest.forEach(function(z, k){ probiere(rest.slice(0, k).concat(rest.slice(k + 1)), folge.concat([z])); });
  })(items, []);
  best.folge.forEach(function(z, f){ if (!z.label) z.ansatz = inBogen(z.winkel, boegen[f], n === 3 && f === 1 ? 6 : 12); });
  return best.folge;
}
// Ganzes Rätsel (Form in die Mitte, Ablenker drumherum); loesung: Linien zeichnen (vom Feld des Wortes zum Feld des Partners)
function raetselSvg(r, lage, loesung){
  var kreise = '', ansatz = {};
  lage.ecken.forEach(function(p, i){
    var felder = r.woerter[i].map(function(z){
      var f = { t:z.t, label:z.label, kante:z.kante };
      if (!z.label){ var k = r.form.kanten[z.kante], q = lage.ecken[k[0] === i ? k[1] : k[0]]; f.winkel = normWinkel(Math.atan2(q[1] - p[1], q[0] - p[0])); }
      return f;
    });
    felder = felderOrdnen(felder);
    felder.forEach(function(z){ if (!z.label) ansatz[i + '|' + z.kante] = [p[0] + lage.r * Math.cos(z.ansatz), p[1] + lage.r * Math.sin(z.ansatz)]; });
    kreise += kreisSvg(p[0], p[1], lage.r, felder);
  });
  lage.ablenker.forEach(function(p, i){ kreise += kreisSvg(p[0], p[1], lage.r, r.ablenker[i].map(function(t){ return { t:t }; })); });
  var linien = '';
  if (loesung) r.form.kanten.forEach(function(k, nr){
    var a = ansatz[k[0] + '|' + nr], b = ansatz[k[1] + '|' + nr];
    linien += '<path d="M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'L' + b[0].toFixed(1) + ' ' + b[1].toFixed(1) + '" stroke="' + LINIE + '" stroke-width="5" stroke-linecap="round"/>';
  });
  return '<svg class="kt-svg" viewBox="0 0 ' + BLATT_B + ' ' + BLATT_H + '" width="' + BLATT_B + '" height="' + BLATT_H + tx('" role="img" aria-label="Kreise zum Verbinden">') +
    '<g style="font-family:var(--blatt-schrift)" font-weight="600" fill="' + TINTE + '" text-anchor="middle" dominant-baseline="central">' + linien + kreise + '</g></svg>';
}
// Lage: Form mittig, Kreisradius aus dem Massstab; Ablenker dazwischen und drumherum
function lageBerechnen(r, rnd){
  var e = r.form.ecken, minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  e.forEach(function(p){ minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); });
  // mit Brüchen etwas grössere Kreise, damit Zähler und Nenner übereinander Platz haben
  var u = Math.min(BLATT_B * 0.7 / (maxX - minX + 1), BLATT_H * 0.86 / (maxY - minY + 1)), rad = mitBruch(r) ? Math.min(0.62 * u, 60) : Math.min(0.56 * u, 54);
  var ox = (BLATT_B - (maxX - minX) * u) / 2 - minX * u, oy = (BLATT_H - (maxY - minY) * u) / 2 - minY * u;
  var ecken = e.map(function(p){ return [ox + p[0] * u, oy + p[1] * u]; });
  var strecken = r.form.kanten.map(function(k){ return [ecken[k[0]], ecken[k[1]]]; });
  // Lockvögel: Kreisplätze von drei anderen Zeichen im gleichen Raster – so sieht man der Anordnung die Form nicht an
  var andere = Kern.mischen(Object.keys(Kern.ZEICHEN).filter(function(k){ return k !== r.zeichen; }), rnd).slice(0, 3), lock = [];
  andere.forEach(function(k){ Kern.form(k, r.einfach).ecken.forEach(function(q){ lock.push([ox + q[0] * u, oy + q[1] * u]); }); });
  var kasten = [ox + minX * u - u, oy + minY * u - u, ox + maxX * u + u, oy + maxY * u + u];
  return { ecken:ecken, r:rad, ablenker:Kern.verteilen(ecken, strecken, BLATT_B, BLATT_H, rad, r.ablenker.length, rnd, lock, kasten) };
}

var VORLAGE = '<div class="kt">' +
  tx('<header class="kt-kopf"><p class="augenbraue">Rätselgenerator</p><h1>Verbinderätsel</h1>') +
    tx('<p>Kreise mit Wörtern oder Rechnungen: Wer bei START beginnt und jedes Wort mit seinem Partner verbindet, zeichnet einen Buchstaben oder eine Zahl. Ablenker-Kreise haben keinen Partner.</p></header>') +
  tx('<div class="kt-layout"><section class="kt-eingabe" aria-label="Eingaben">') +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">1</span><div><h2>Was soll erscheinen?</h2></div></div>') +
      tx('<div class="kt-chips" role="radiogroup" aria-label="Buchstabe oder Zahl">') + chips('ktModus', [['buchstabe', tx('Buchstabe')], ['zahl', tx('Zahl')]]) + '</div>' +
      tx('<div class="kt-zeichen" id="ktZeichen" role="radiogroup" aria-label="Zeichen"></div>') +
      '<p class="hinweis" id="ktFormInfo"></p>' +
    '</div>' +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">2</span><div><h2>Inhalt</h2><p>Jede Linie ist ein Paar.</p></div></div>') +
      tx('<p class="feld-label">Fach</p><div class="kt-chips" role="radiogroup" aria-label="Fach">') + chips('ktFach', FAECHER) + '</div>' +
      '<div class="kt-teil" data-fach="mathe">' +
        tx('<p class="feld-label">Thema</p><div class="kt-chips" role="radiogroup" aria-label="Mathe-Thema">') + chips('ktMathe', MATHE) + '</div>' +
        '<div class="kt-unter" data-mathe="plusminus">' +
          tx('<p class="feld-label">Rechenarten</p><div class="kt-chips">') + kaestchen('ktOp', [['plus', tx('Plus +')], ['minus', tx('Minus −')]]) + '</div>' +
          tx('<p class="feld-label">Zahlenraum</p><div class="kt-chips">') + chips('ktZr', [['20', tx('bis 20')], ['100', tx('bis 100')], ['1000', tx('bis 1000')]]) + '</div>' +
        '</div>' +
        '<div class="kt-unter" data-mathe="einmaleins">' +
          tx('<p class="feld-label">Einmaleins</p><div class="kt-chips">') + chips('ktEinmal', [['klein', tx('Kleines 1 × 1')], ['gross', tx('Grosses 1 × 1')]]) + '</div>' +
          tx('<p class="feld-label">Rechnungen</p><div class="kt-chips">') + kaestchen('ktEOp', [['mal', tx('Mal ·')], ['geteilt', tx('Geteilt :')]]) + '</div>' +
          tx('<p class="feld-label" data-einmal="klein gross">Reihen</p>') +
          '<div class="kt-chips kt-reihen" data-einmal="klein">' + kaestchen('ktReihe', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function(n){ return [n, n + 'er']; })) + '</div>' +
          '<div class="kt-chips kt-reihen" data-einmal="gross">' + kaestchen('ktReiheG', [11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map(function(n){ return [n, n + 'er']; })) + '</div>' +
        '</div>' +
        '<div class="kt-unter" data-mathe="dezimal">' +
          tx('<p class="feld-label">Darstellung</p><div class="kt-chips" role="radiogroup" aria-label="Darstellung der Brüche">') + chips('ktDarst', DARSTELLUNG) + '</div>' +
          '<div data-darst="zahl">' +
            tx('<p class="feld-label">Nenner</p><div class="kt-chips">') + chips('ktDez', [['1', tx('Halbe bis Zehntel')], ['2', tx('bis Hundertstel')], ['3', tx('bis Tausendstel')]]) + '</div>' +
            tx('<p class="feld-label">Art</p><div class="kt-chips">') + chips('ktDezArt', [['echt', tx('kleiner als 1')], ['unecht', tx('grösser als 1')], ['beides', tx('beides')]]) + '</div>' +
            tx('<p class="hinweis">Bruch und Dezimalzahl, z. B. 3/4 und 0.75: Halbe, Viertel, Fünftel und Zehntel – mit «bis Hundertstel» auch Achtel, Zwanzigstel, Fünfundzwanzigstel …</p>') +
          '</div>' +
          '<div data-darst="bild">' +
            tx('<p class="feld-label">Nenner</p><div class="kt-chips">') + chips('ktBildN', BILD_STUFEN) + '</div>' +
            tx('<p class="hinweis">Bruch und Bild, z. B. 3/4 und ein Kreis mit 4 gleichen Teilen, 3 davon gefärbt. Hier gibt es alle Nenner, auch Drittel, Sechstel, Siebtel und Neuntel – nur Brüche kleiner als 1.</p>') +
          '</div>' +
        '</div>' +
        tx('<p class="hinweis">Alle Ergebnisse sind verschieden – so passt jede Aufgabe nur zu einem einzigen Kreis.</p>') +
      '</div>' +
      '<div class="kt-teil" data-fach="deutsch">' +
        tx('<p class="feld-label">Art</p><div class="kt-chips" role="radiogroup" aria-label="Art der Paare">') + chips('ktDeutsch', DEUTSCH) + '</div>' +
      '</div>' +
      '<div class="kt-teil kt-paare" data-fach="deutsch englisch franzoesisch">' +
        tx('<button type="button" class="btn klein kt-vorschlag" id="ktVorschlaege">Andere Vorschläge</button>') +
        '<div class="kt-paarliste" id="ktPaarliste">' + Paarliste.html() + '</div>' +
        '<div class="kt-zaehler" id="ktZaehler" aria-live="polite"></div></div>' +
    '</div>' +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">3</span><div><h2>Blatt</h2></div></div>') +
      tx('<p class="feld-label">Ablenker-Kreise</p><div class="kt-chips" role="radiogroup" aria-label="Ablenker-Kreise">') + chips('ktAblenker', ABLENKER) + '</div>' +
      '<p class="hinweis" id="ktAblenkerInfo"></p>' +
      tx('<label class="opt"><input type="checkbox" id="ktDrei"><span>Kreise mit drei Feldern (bei Verzweigungen und Ringen)</span></label>') +
      '<p class="hinweis" id="ktDreiInfo"></p>' +
      tx('<div class="opt-raster"><label for="ktTitel">Titel auf dem Blatt</label><input type="text" id="ktTitel" maxlength="60" autocomplete="off"></div>') +
    '</div>' +
  '</section>' +
  tx('<section class="kt-ausgabe" aria-label="Ergebnis">') +
    '<div id="ktMeldung" aria-live="polite"></div>' +
    '<div class="kt-werkzeug">' +
      tx('<button type="button" class="btn klein" id="ktZeigeLoesung" aria-pressed="false">Lösung zeigen</button>') +
      tx('<button type="button" class="btn klein" id="ktNeu">Neu anordnen</button>') +
      '<span class="abstand"></span>' + Labor.blattSchalterHtml() +
      tx('<label><input type="checkbox" id="ktMitLoesung"> mit Lösungsblatt</label>') +
      Digital.knopfHtml('ktDigital') +
      tx('<button type="button" class="btn klein primary" id="ktPdf">PDF herunterladen</button>') +
      tx('<button type="button" class="btn klein primary" id="ktHerunterladen" hidden title="Als HTML-Datei speichern, öffnen und drucken">Arbeitsblatt herunterladen</button>') +
    '</div>' +
    '<div class="kt-rahmen"><article class="kt-blatt" id="ktBlatt"></article></div>' +
    '<div class="kt-rahmen"><article class="kt-blatt kt-loesungsblatt" id="ktLoesung" aria-hidden="true"></article></div>' +
  '</section></div></div>';

var SYMBOL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<circle cx="5" cy="19" r="2.5"/><circle cx="5" cy="5" r="2.5"/><circle cx="12" cy="12" r="2.5"/><circle cx="19" cy="5" r="2.5"/><circle cx="19" cy="19" r="2.5"/>' +
  '<path d="M5 16.5v-9M6.8 6.8l3.4 3.4M13.8 10.2l3.4-3.4M19 7.5v9"/></svg>';

Labor.registriere({
  id:'kettenraetsel',
  titel:'Verbinderätsel',
  frueher:'Kettenrätsel',
  kurz:'Paare verbinden – ein Buchstabe oder eine Zahl erscheint',
  beschreibung:'Kreise mit Wörtern oder Rechnungen: Wer die Paare von START aus verbindet, zeichnet einen Buchstaben oder eine Zahl. Mathe, Deutsch, Englisch oder Französisch, mit Ablenker-Kreisen und Lösungsblatt.',
  merkmale:['Buchstaben A–Z und Zahlen 0–9', 'Jedes Wort mit genau einem Partner', 'Mit Lösungsblatt'],
  symbol:SYMBOL,
  css:'raetsel/kette/kette.css',
  html:VORLAGE,
  start:starte
});

/* ===== Bedienung ===== */
function starte(bereich){
  var $ = function(s){ return bereich.querySelector(s); }, aus = false;
  var TAB = 'kettenraetsel-eingaben', OPT = 'kettenraetsel-einstellungen';
  // Keine Vorauswahl: Buchstabe/Zahl, Zeichen, Fach, Thema und seine Einstellungen und die Ablenker wählt die Lehrperson selbst
  var STANDARD = { modus:'', zeichen:'', fach:'', deutschArt:'', matheArt:'', ops:['plus', 'minus'], zr:'',
    eOps:['mal', 'geteilt'], einmal:'', reihen:[2, 3, 4, 5, 6, 7, 8, 9, 10], reihenGross:[11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
    dez:'', dezArt:'', darst:'', bildN:'', drei:true, ablenker:'', mitLoesung:true, titelAn:true, anleitungAn:true };
  // zeilen: je Liste (d-reime, d-mehrzahl, d-gegenteile, d-eigene, englisch, franzoesisch); vorschlag: Liste ist unverändert vorgeschlagen
  var st = { titel:'', zeilen:{}, vorschlag:{}, seed:Math.floor(Math.random() * 1e9) + 1, opt:Object.assign({}, STANDARD) };
  try { var o = JSON.parse(localStorage.getItem(OPT)); if (o) Object.assign(st.opt, o); } catch(x){}
  try {
    var e = JSON.parse(sessionStorage.getItem(TAB));
    if (e){
      st.titel = String(e.titel || ''); st.seed = +e.seed || st.seed;
      Object.keys(KOEPFE).forEach(function(k){ if (e.zeilen && e.zeilen[k]) st.zeilen[k] = Paarliste.aufraeumen(e.zeilen[k]); });
      if (e.zeilen && e.zeilen.deutsch && !st.zeilen['d-eigene']) st.zeilen['d-eigene'] = Paarliste.aufraeumen(e.zeilen.deutsch);   // früher eine Deutsch-Liste
      if (e.vorschlag) Object.keys(e.vorschlag).forEach(function(k){ st.vorschlag[k] = !!e.vorschlag[k]; });
    }
  } catch(x){}
  // Ungültige oder alte gespeicherte Werte → '' (keine Wahl); die Radioknöpfe prüft radios() unten
  if (st.opt.matheArt === 'brueche') st.opt.matheArt = 'dezimal';
  if (['buchstabe', 'zahl'].indexOf(st.opt.modus) < 0) st.opt.modus = '';
  if ((st.opt.modus === 'zahl' ? ZIFFERN : st.opt.modus === 'buchstabe' ? BUCHSTABEN : []).indexOf(String(st.opt.zeichen)) < 0) st.opt.zeichen = '';
  st.opt.ablenker = st.opt.ablenker !== '' && ABLENKER.some(function(a){ return a[0] === +st.opt.ablenker; }) ? +st.opt.ablenker : '';
  delete st.opt.nenner; delete st.opt.bruchArt;   // früher «Brüche in Worten»
  st.opt.ops = (st.opt.ops || []).filter(function(x){ return x === 'plus' || x === 'minus'; }); if (!st.opt.ops.length) st.opt.ops = ['plus', 'minus'];   // früher auch Mal/Geteilt
  if (!Array.isArray(st.opt.eOps) || !st.opt.eOps.length) st.opt.eOps = ['mal', 'geteilt'];
  if (!Array.isArray(st.opt.reihen) || !st.opt.reihen.length) st.opt.reihen = STANDARD.reihen.slice();
  if (!Array.isArray(st.opt.reihenGross) || !st.opt.reihenGross.length) st.opt.reihenGross = STANDARD.reihenGross.slice();
  var timer = 0;
  function speichernJetzt(){ clearTimeout(timer); timer = 0;
    try { sessionStorage.setItem(TAB, JSON.stringify({ titel:st.titel, zeilen:st.zeilen, vorschlag:st.vorschlag, seed:st.seed })); } catch(x){}
    try { localStorage.setItem(OPT, JSON.stringify(st.opt)); } catch(x){} }
  function speichern(){ clearTimeout(timer); timer = setTimeout(speichernJetzt, 200); }
  function meldung(art, html){ $('#ktMeldung').innerHTML = html ? '<div class="meldung ' + art + '">' + html + '</div>' : ''; }
  function titel(){ return st.titel.trim() || tx('Verbinderätsel'); }
  var warte = 0;
  function baldZeichnen(){ clearTimeout(warte); warte = setTimeout(zeichnen, 250); }

  /* ---------- Eingaben ---------- */
  // Kein Knopf ist vorgewählt; ein gespeicherter Wert, den es nicht (mehr) gibt, wird zu '' (keine Wahl)
  function radios(name, k, nachher){
    var liste = bereich.querySelectorAll('input[name="' + name + '"]');
    if (![].some.call(liste, function(r){ return r.value === String(st.opt[k]); })) st.opt[k] = '';
    [].forEach.call(liste, function(r){
      r.checked = r.value === String(st.opt[k]);
      r.addEventListener('change', function(){ if (!r.checked) return; st.opt[k] = k === 'ablenker' ? +r.value : r.value; speichern(); if (nachher) nachher(); zeichnen(); });
    });
  }
  // Die Zeichen A–Z bzw. 0–9 erscheinen erst, wenn Buchstabe oder Zahl gewählt ist; ein Zeichen der anderen Art fällt weg
  function zeichenZeigen(){
    var liste = st.opt.modus === 'zahl' ? ZIFFERN : st.opt.modus === 'buchstabe' ? BUCHSTABEN : [];
    if (liste.indexOf(String(st.opt.zeichen)) < 0) st.opt.zeichen = '';
    $('#ktZeichen').hidden = !liste.length;
    $('#ktZeichen').innerHTML = liste.map(function(z){ return '<label><input type="radio" name="ktZeichenWahl" value="' + z + '"' + (String(st.opt.zeichen) === z ? ' checked' : '') + '><span>' + z + '</span></label>'; }).join('');
  }
  $('#ktZeichen').addEventListener('change', function(ev){ if (ev.target.name === 'ktZeichenWahl'){ st.opt.zeichen = ev.target.value; speichern(); zeichnen(); } });
  radios('ktModus', 'modus', zeichenZeigen);
  radios('ktFach', 'fach', fachZeigen);
  radios('ktZr', 'zr'); radios('ktAblenker', 'ablenker');
  radios('ktMathe', 'matheArt', fachZeigen); radios('ktDeutsch', 'deutschArt', fachZeigen);
  radios('ktDarst', 'darst', fachZeigen); radios('ktBildN', 'bildN');
  radios('ktDez', 'dez'); radios('ktDezArt', 'dezArt');
  radios('ktEinmal', 'einmal', fachZeigen);
  // Mehrfachwahl (mindestens eines bleibt gewählt)
  function mehrfach(name, k, zahl){
    [].forEach.call(bereich.querySelectorAll('input[name="' + name + '"]'), function(c){
      var v = zahl ? +c.value : c.value;
      c.checked = st.opt[k].indexOf(v) >= 0;
      c.addEventListener('change', function(){
        var alle = [].filter.call(bereich.querySelectorAll('input[name="' + name + '"]'), function(x){ return x.checked; }).map(function(x){ return zahl ? +x.value : x.value; });
        if (!alle.length){ c.checked = true; return; }
        st.opt[k] = alle; speichern(); zeichnen();
      });
    });
  }
  mehrfach('ktOp', 'ops'); mehrfach('ktEOp', 'eOps'); mehrfach('ktReihe', 'reihen', true); mehrfach('ktReiheG', 'reihenGross', true);
  $('#ktTitel').value = st.titel;
  $('#ktTitel').addEventListener('input', function(){ st.titel = this.value; speichern(); zeichnen(); });
  $('#ktDrei').checked = st.opt.drei !== false;
  $('#ktDrei').addEventListener('change', function(){ st.opt.drei = this.checked; speichern(); zeichnen(); });
  $('#ktMitLoesung').checked = st.opt.mitLoesung;
  $('#ktMitLoesung').addEventListener('change', function(){ st.opt.mitLoesung = this.checked; speichern(); });
  Labor.blattSchalter(bereich, st.opt, function(){ speichern(); zeichnen(); });
  $('#ktNeu').addEventListener('click', function(){ st.seed = Math.floor(Math.random() * 1e9) + 1; speichern(); zeichnen(); });
  $('#ktZeigeLoesung').addEventListener('click', function(){ var an = this.getAttribute('aria-pressed') !== 'true'; this.setAttribute('aria-pressed', an ? 'true' : 'false'); zeichnen(); });

  // Paare aus der Liste: Englisch, Französisch oder Deutsch (sobald die Art der Paare gewählt ist)
  function sprache(){ return st.opt.fach === 'englisch' || st.opt.fach === 'franzoesisch' || (st.opt.fach === 'deutsch' && !!st.opt.deutschArt); }
  function listeName(){ return st.opt.fach === 'deutsch' ? 'd-' + st.opt.deutschArt : st.opt.fach; }
  function vorschlagbar(){ return st.opt.fach === 'deutsch' && !!st.opt.deutschArt && st.opt.deutschArt !== 'eigene'; }
  var paarliste = Paarliste.starte($('#ktPaarliste'), {
    liste:function(art){ return st.zeilen[art] || (st.zeilen[art] = []); },
    art:listeName,
    sprache:function(art){ return art === 'englisch' || art === 'franzoesisch' ? art : null; },
    kopf:function(){ return KOEPFE[listeName()] || ['', '', '']; },
    hilfe:function(){ return vorschlagbar() ? tx('Vorschläge – ändern und ergänzen geht jederzeit.') : tx('Links ein Wort, rechts sein Partner.'); },
    einfuegen:false,
    geaendert:function(){ st.vorschlag[listeName()] = false; speichern(); baldZeichnen(); },
    aus:function(){ return aus; }
  });
  // Vorschläge (Deutsch): so viele Paare, wie die Form und die Ablenker brauchen; ersetzen = neue Auswahl
  // (ohne gewähltes Zeichen bzw. Ablenker zählen diese 0 – die Liste wird ergänzt, sobald sie gewählt sind)
  function bedarf(){ return Kern.form(String(st.opt.zeichen), st.opt.drei === false).kanten.length + 2 * (+st.opt.ablenker || 0); }
  function vorschlagen(ersetzen){
    if (!vorschlagbar()) return false;
    var k = listeName(), l = st.zeilen[k] || [], voll = l.filter(function(z){ return z.a && z.b; }).length;
    if (!ersetzen && (l.length && !st.vorschlag[k] || voll >= bedarf())) return false;
    var alt = {}; if (!ersetzen) l.forEach(function(z){ alt[z.a.toLowerCase()] = true; });
    var neu = Kern.vorschlaege(st.opt.deutschArt, 999, Kern.zufall(Math.floor(Math.random() * 1e9) + 1)).filter(function(p){ return !alt[p.a.toLowerCase()]; });
    var liste = (ersetzen ? [] : l.filter(function(z){ return z.a || z.b; })).concat(neu.map(function(p){ return { a:p.a, b:p.b, auto:'' }; }));
    st.zeilen[k] = liste.slice(0, Math.max(bedarf(), ersetzen ? 0 : voll));
    st.vorschlag[k] = true; speichern();
    return true;
  }
  $('#ktVorschlaege').addEventListener('click', function(){ vorschlagen(true); paarliste.zeigen(); zeichnen(); });
  function fachZeigen(){
    [].forEach.call(bereich.querySelectorAll('.kt-teil'), function(d){ d.hidden = d.dataset.fach.split(' ').indexOf(st.opt.fach) < 0; });
    $('.kt-paare').hidden = !sprache();   // Deutsch: die Liste erst, wenn die Art der Paare gewählt ist
    [].forEach.call(bereich.querySelectorAll('.kt-unter'), function(d){ d.hidden = d.dataset.mathe !== st.opt.matheArt; });
    [].forEach.call(bereich.querySelectorAll('[data-darst]'), function(d){ d.hidden = d.dataset.darst !== st.opt.darst; });
    [].forEach.call(bereich.querySelectorAll('[data-einmal]'), function(d){ d.hidden = d.dataset.einmal.split(' ').indexOf(st.opt.einmal) < 0; });
    $('#ktVorschlaege').hidden = !vorschlagbar();
    if (sprache()){ vorschlagen(false); paarliste.zeigen(); }
  }

  /* ---------- Rätsel ---------- */
  var raetsel = null, lage = null;
  function paare(rnd, bedarf){
    var o = st.opt;
    if (o.fach === 'mathe'){
      if (o.matheArt === 'einmaleins') return Kern.einmaleins(o.einmal === 'gross' ? o.reihenGross : o.reihen, o.eOps, bedarf, rnd);
      if (o.matheArt === 'dezimal' && o.darst === 'bild') return Kern.bruchBilder(+o.bildN, bedarf, rnd);
      if (o.matheArt === 'dezimal') return Kern.dezimal(+o.dez, '.', o.dezArt, bedarf, rnd)   // Dezimalzahlen immer mit Punkt;
      return Kern.plusMinus(o.ops, +o.zr, bedarf, rnd);
    }
    return Kern.paareListe((st.zeilen[listeName()] || []).map(function(z){ return [z.a, z.b]; })).paare;
  }
  function anleitung(){
    return tx('Beginne beim Kreis mit START. Suche für jedes Wort im Kreis seinen Partner in einem anderen Kreis und verbinde die beiden Kreise mit einer geraden Linie.') + ' ' +
      tx('Mach bei jedem neuen Kreis weiter, bis alle Wörter in den verbundenen Kreisen einen Partner haben. Nicht alle Kreise gehören dazu.') + ' ' +
      (st.opt.modus === 'zahl' ? tx('Welche Zahl entsteht?') : tx('Welcher Buchstabe entsteht?'));
  }
  // Was fehlt noch, bevor ein Blatt entsteht? (von oben nach unten, wie links angeordnet) → Satz «Wähle links …» oder ''
  function fehltNoch(){
    var o = st.opt, w = function(x){ return tx('Wähle links {x}.', { x:x }); };
    if (!o.modus) return tx('Wähle links, ob ein Buchstabe oder eine Zahl erscheinen soll.');
    if (!o.zeichen) return w(o.modus === 'zahl' ? tx('die Zahl') : tx('den Buchstaben'));
    if (!o.fach) return w(tx('ein Fach'));
    if (o.fach === 'mathe'){
      if (!o.matheArt) return w(tx('bei Mathe ein Thema'));
      if (o.matheArt === 'plusminus' && !o.zr) return w(tx('den Zahlenraum'));
      if (o.matheArt === 'einmaleins' && !o.einmal) return w(tx('das kleine oder das grosse Einmaleins'));
      if (o.matheArt === 'dezimal' && !o.darst) return w(tx('die Darstellung der Brüche'));
      if (o.matheArt === 'dezimal' && !(o.darst === 'bild' ? o.bildN : o.dez)) return w(tx('die Nenner'));
      if (o.matheArt === 'dezimal' && o.darst === 'zahl' && !o.dezArt) return w(tx('die Art der Brüche'));
    }
    if (o.fach === 'deutsch' && !o.deutschArt) return w(tx('bei {fach} die Art der Paare', { fach:SPRACHFACH }));
    if (o.ablenker === '') return w(tx('die Anzahl Ablenker-Kreise'));
    return '';
  }
  // kein Blatt: leeren und die Knöpfe sperren
  function leeren(){
    raetsel = null; lage = null;
    $('#ktBlatt').innerHTML = $('#ktLoesung').innerHTML = '';
    $('#ktBlatt').parentNode.hidden = true;
    ['#ktZeigeLoesung', '#ktNeu', '#ktPdf', '#ktDigital', '#ktHerunterladen'].forEach(function(s){ $(s).disabled = true; });
  }
  function zeichnen(){
    if (aus) return;
    var o = st.opt, z = String(o.zeichen), einfach = o.drei === false, f = Kern.form(z, einfach), e = f.kanten.length, rnd = Kern.zufall(st.seed);
    var drei = f.ecken.filter(function(_, i){ return f.grad[i] + (f.start.indexOf(i) >= 0 || f.ende.indexOf(i) >= 0 ? 1 : 0) >= 3; }).length;
    $('#ktDreiInfo').textContent = !z ? '' : einfach ? (Kern.ZEICHEN_EINFACH[z] ? tx('Darum stösst bei «{z}» ein Strich nicht an oder ein Ring hat eine kleine Lücke.', { z:z }) : '')
      : drei ? (drei > 1 ? tx('«{z}» hat {n} Kreise mit drei Feldern.', { z:z, n:drei }) : tx('«{z}» hat 1 Kreis mit drei Feldern.', { z:z })) : '';
    if (sprache() && vorschlagen(false)) paarliste.zeigen();   // vorgeschlagene Liste reicht nicht (andere Form, mehr Ablenker): ergänzen
    $('#ktFormInfo').innerHTML = !z ? '' : tx('«{z}» hat {k} und {l} – also braucht es {n} Paare.', { z:esc(z), k:'<b>' + tx('{n} Kreise', { n:f.ecken.length }) + '</b>', l:'<b>' + tx('{n} Linien', { n:e }) + '</b>', n:e }) +
      (f.start.length > 1 ? ' ' + tx('Die Form hat {n} Teile, darum gibt es {n}-mal START.', { n:f.start.length }) : '');
    // Zähler bei den Sprachen (ohne gewähltes Zeichen nur die Anzahl Paare)
    if (sprache() && !z){
      var p0 = Kern.paareListe((st.zeilen[listeName()] || []).map(function(x){ return [x.a, x.b]; })).paare.length;
      $('#ktZaehler').innerHTML = '<p class="kt-zaehler-haupt">' + (p0 === 1 ? tx('{n} Paar', { n:'<b>1</b>' }) : tx('{n} Paare', { n:'<b>' + p0 + '</b>' })) + '</p>';
    }
    var fehlt = fehltNoch();
    if (fehlt){
      leeren();
      $('#ktAblenkerInfo').textContent = '';
      meldung('info', '<p>' + fehlt + '</p>');
      if (z && sprache()) zaehler(z, e);
      return;
    }
    var liste = paare(rnd, e + 2 * o.ablenker + 4);
    if (sprache()) zaehler(z, e);
    raetsel = Kern.belegen(z, liste, o.ablenker, rnd, einfach);
    var leer = raetsel.fehlen > 0;
    ['#ktZeigeLoesung', '#ktNeu', '#ktPdf', '#ktDigital', '#ktHerunterladen'].forEach(function(s){ $(s).disabled = leer; });
    $('#ktAblenkerInfo').textContent = !leer && raetsel.ablenker.length < o.ablenker ? (o.fach === 'mathe' ? tx('Für {n} Ablenker-Kreise braucht es mehr verschiedene Aufgaben (z. B. mehr Reihen) – jetzt sind es {m}.', { n:o.ablenker, m:raetsel.ablenker.length }) : tx('Für {n} Ablenker-Kreise braucht es mehr Paare – jetzt sind es {m}.', { n:o.ablenker, m:raetsel.ablenker.length })) : '';
    if (leer){
      $('#ktBlatt').parentNode.hidden = true;
      meldung(sprache() && !liste.length ? 'info' : 'warnung', sprache()
        ? '<p>' + tx('Für «{z}» braucht es {n} Paare', { z:esc(z), n:'<b>' + e + '</b>' }) + (liste.length ? tx(' – es fehlen noch {n}.', { n:raetsel.fehlen }) : '. ' + tx('Gib links deine Wortpaare ein.')) + '</p>'
        : tx('<p>Mit diesen Einstellungen gibt es nicht genug verschiedene Ergebnisse. Wähle mehr Reihen, einen grösseren Zahlenraum oder mehr Rechenarten.</p>'));
      return;
    }
    meldung('', '');
    $('#ktBlatt').parentNode.hidden = false;
    lage = lageBerechnen(raetsel, rnd);
    if (lage.ablenker.length < raetsel.ablenker.length) raetsel.ablenker.length = lage.ablenker.length;   // kein Platz mehr
    var zeige = $('#ktZeigeLoesung').getAttribute('aria-pressed') === 'true';
    $('#ktBlatt').innerHTML = (o.titelAn ? '<h2>' + esc(titel()) + '</h2>' : '') + (o.anleitungAn ? '<p class="kt-anleitung">' + anleitung() + '</p>' : '') +
      raetselSvg(raetsel, lage, zeige) + '<p class="kt-antwort">' + (st.opt.modus === 'zahl' ? tx('Zahl:') : tx('Buchstabe:')) + ' <span class="kt-linie">' + (zeige ? esc(z) : '') + '</span></p>';
    $('#ktLoesung').innerHTML = (o.titelAn ? '<h2>' + esc(titel()) + ' ' + tx('– Lösung') + '</h2>' : tx('<p class="kt-anleitung"><b>Lösung</b></p>')) +
      raetselSvg(raetsel, lage, true) + '<p class="kt-antwort">' + (st.opt.modus === 'zahl' ? tx('Zahl:') : tx('Buchstabe:')) + ' <span class="kt-linie">' + esc(z) + '</span></p>';
  }
  // Zähler bei den Sprachen: Paare in der Liste, wie viele das Zeichen braucht, mögliche Ablenker
  function zaehler(z, e){
    var p = Kern.paareListe((st.zeilen[listeName()] || []).map(function(x){ return [x.a, x.b]; })), n = p.paare.length, fehlt = e - n, ab = Math.max(0, Math.floor((n - e) / 2));
    var wartend = (st.zeilen[listeName()] || []).filter(function(x){ return x.laedt; }).length;
    $('#ktZaehler').innerHTML = '<p class="kt-zaehler-haupt ' + (fehlt > 0 ? 'fehlt' : 'ok') + '">' + (n === 1 ? tx('{n} Paar', { n:'<b>1</b>' }) : tx('{n} Paare', { n:'<b>' + n + '</b>' })) + ' · ' + tx('«{z}» braucht {n} für die Linien', { z:esc(z), n:'<b>' + e + '</b>' }) +
      (fehlt > 0 ? tx(' – es fehlen noch {n}.', { n:'<b>' + fehlt + '</b>' }) : ' ✓') + '</p>' +
      (fehlt <= 0 ? '<p>' + tx('Weitere Paare werden zu Ablenkern: Von jedem kommt nur ein Wort aufs Blatt, je zwei Wörter ergeben einen Kreis. Jetzt möglich: {n} Ablenker-Kreise.', { n:'<b>' + ab + '</b>' }) + '</p>' : '') +
      (p.ohne > wartend ? '<p class="warnung">' + (p.ohne - wartend > 1 ? tx('{n} Zeilen haben erst ein Wort – sie zählen, sobald beide Felder ausgefüllt sind.', { n:p.ohne - wartend }) : tx('1 Zeile hat erst ein Wort – sie zählt, sobald beide Felder ausgefüllt sind.')) + '</p>' : '') +
      (p.doppelt ? '<p class="warnung">' + (p.doppelt > 1 ? tx('{n} Paare mit einem doppelten Wort nicht verwendet (sonst gäbe es zwei Partner).', { n:p.doppelt }) : tx('1 Paar mit einem doppelten Wort nicht verwendet (sonst gäbe es zwei Partner).')) + '</p>' : '');
  }

  /* ---------- PDF, Herunterladen ---------- */
  function druckVorbereiten(){ document.body.classList.toggle('mit-loesung', !!st.opt.mitLoesung); }
  window.addEventListener('beforeprint', druckVorbereiten);
  function fehler(t){ meldung('fehler', '<p>' + esc(t) + '</p>'); }
  // vor dem PDF «Lösung zeigen» ausschalten, damit das Arbeitsblatt ohne Lösung ins PDF kommt
  function ohneLoesung(){ var k = $('#ktZeigeLoesung'); if (k.getAttribute('aria-pressed') === 'true'){ k.setAttribute('aria-pressed', 'false'); zeichnen(); } }
  Labor.pdfKnopf($('#ktPdf'), function(){ ohneLoesung(); return raetsel && !raetsel.fehlen && { blaetter:[$('#ktBlatt'), st.opt.mitLoesung && $('#ktLoesung')], name:Labor.pdfName('Verbinderaetsel', st.titel) }; }, fehler);
  /* Digital lösen: Die Kreise verbinden die Kinder mit dem Stift; den Buchstaben bzw. die Zahl tippen sie ins Feld auf der
     Linie unter dem Rätsel («Buchstabe: ___»). Das Feld steht auf der Linie, mindestens so hoch wie die Zeile. */
  Digital.knopf($('#ktDigital'), function(){
    ohneLoesung();
    if (!raetsel || raetsel.fehlen) return null;
    var z = String(st.opt.zeichen), zahl = st.opt.modus === 'zahl';
    return { blatt:$('#ktBlatt'), art:'kettenraetsel', titel:titel(), stift:true, werkzeug:'stift',
      erfolg:(zahl ? tx('Zahl:') : tx('Buchstabe:')) + ' ' + z,
      messen:function(kopie, rechteck){
        var zeile = kopie.querySelector('.kt-antwort'), linie = kopie.querySelector('.kt-linie');
        if (!zeile || !linie) return { antworten:[{ frage:zahl ? tx('Zahl') : tx('Buchstabe'), loesung:z, art:zahl ? 'zahl' : 'text' }] };
        var p = rechteck(zeile), l = rechteck(linie), unten = l[1] + l[3], h = Math.max(unten - p[1], l[2] * 0.6);
        return { felder:[{ r:[l[0], unten - h, l[2], h], l:z }] };
      } };
  }, fehler);
  var speicherOrt = null;
  if (Labor.imArtefakt()){
    $('#ktPdf').hidden = true;
    Labor.claude('downloads').then(function(d){ if (!d || aus) return; speicherOrt = d; $('#ktHerunterladen').hidden = false; });
  }
  $('#ktHerunterladen').addEventListener('click', function(){
    if (!speicherOrt || !raetsel || raetsel.fehlen) return;
    ohneLoesung();
    var name = Labor.pdfName('Verbinderaetsel', st.titel).replace(/\.pdf$/, '.html');
    var inhalt = [$('#ktBlatt'), st.opt.mitLoesung && $('#ktLoesung')].filter(Boolean).map(function(b, i){ var k = b.cloneNode(true); k.removeAttribute('id'); k.removeAttribute('aria-hidden'); if (i) k.classList.add('neue-seite'); return k.outerHTML; }).join('');
    speicherOrt.save({ filename:name, data:Labor.blattDatei(name.replace(/\.html$/, '').replace(/-/g, ' '), inhalt, '.kt-loesungsblatt{display:block}') }).catch(function(e){
      if (e && e.code === 'declined') return;
      meldung('warnung', '<p>' + tx('Das Speichern hat nicht geklappt') + (e && e.message ? ' (' + esc(e.message) + ')' : '') + '.</p>');
    });
  });

  zeichenZeigen(); fachZeigen(); zeichnen();
  return function stopp(){ aus = true; if (timer) speichernJetzt(); window.removeEventListener('beforeprint', druckVorbereiten); document.body.classList.remove('mit-loesung'); };
}
})();
