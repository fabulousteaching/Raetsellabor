/* Rätsellabor – Generator «Skytale» (Geheimband)
   Ein Papierband wird schräg um einen runden Gegenstand gewickelt (Windung an Windung). Auf dem Band stehen die
   Buchstaben scheinbar durcheinander – aufgewickelt erscheint die Nachricht in einer Reihe längs des Gegenstands.
   Geometrie: Umfang U = π · d. Weil das Band schräg läuft, braucht eine Windung die Bandlänge L = U / cos α und rückt
   um p = b / cos α weiter (sin α = b / U, b = Bandbreite). Rundherum haben k Buchstaben Platz (Reihen), Abstand L / k;
   der Länge nach passen so viele Windungen, wie der Gegenstand lang ist (Länge : p). Buchstabe Nummer j auf dem Band
   steht in Windung j div k, Reihe j mod k.
   Kopiervorlage in echten Millimetern auf A4 quer (1 px = 0,2646 mm); lange Bänder in Streifen mit Klebeflächen. */
(function(){
'use strict';
var tx = Labor.uebersetzer('skytale');

/* KERN-START */
var Kern = (function(){
  function zufall(seed){ var a = seed >>> 0; return function(){ a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // Füllbuchstaben: Häufigkeit wie in der Sprache der Seite, damit sie nicht auffallen
  var SPR = typeof Labor !== 'undefined' && Labor.sprache ? Labor.sprache : 'de';
  var HAEUFIG = SPR === 'en' ? { E:12.7, T:9.1, A:8.2, O:7.5, I:7, N:6.7, S:6.3, H:6.1, R:6, D:4.3, L:4, C:2.8, U:2.8, M:2.4, W:2.4, F:2.2, G:2, Y:2, P:1.9, B:1.5, V:1, K:0.8, J:0.15, X:0.15, Q:0.1, Z:0.07 }
    : SPR === 'it' ? { E:11.8, A:11.7, I:11.3, O:9.8, N:6.9, L:6.5, R:6.4, T:5.6, S:5, C:4.5, D:3.7, P:3, U:3, M:2.5, V:2.1, G:1.6, H:1.5, F:1, B:0.9, Q:0.5, Z:0.5, K:0.02, J:0.02, W:0.02, X:0.02, Y:0.02 }
    : SPR === 'fr' ? { E:14.7, S:7.9, A:7.6, I:7.5, T:7.2, N:7.1, R:6.6, U:6.3, O:5.8, L:5.5, D:3.7, C:3.3, M:3, P:3, V:1.6, Q:1.4, F:1.1, G:1, B:0.9, H:0.7, J:0.6, X:0.4, Y:0.1, Z:0.1, K:0.05, W:0.04 }
    : { E:17, N:10, I:8, S:7, R:7, A:6.5, T:6, D:5, H:4.8, U:4.2, L:3.4, C:3, G:3, M:2.5, O:2.5, B:1.9, W:1.9, F:1.7, K:1.2, Z:1.1, P:0.8, V:0.7, J:0.3, Y:0.1, X:0.1, Q:0.05 };
  function fueller(rnd){
    var b = Object.keys(HAEUFIG), s = b.reduce(function(a, c){ return a + HAEUFIG[c]; }, 0);
    return function(){ var x = rnd() * s; for (var i = 0; i < b.length; i++){ x -= HAEUFIG[b[i]]; if (x <= 0) return b[i]; } return 'E'; };
  }
  /* Gegenstand und Band (alles in mm) → { U, L, p, k, a (Buchstabenabstand auf dem Band), Tmax (Windungen der Länge nach) } */
  function geometrie(d, laenge, b){
    var U = Math.PI * d;
    if (!(d > 0) || !(laenge > 0) || !(b > 0)) return { fehler:'masse' };
    if (b >= U * 0.6) return { fehler:'duenn', bMax:Math.floor(U * 0.6 * 10) / 10 - 0.1 };
    var cos = Math.sqrt(1 - Math.pow(b / U, 2)), L = U / cos, p = b / cos;
    var k = Math.max(1, Math.floor(L / (0.95 * b)));
    return { U:U, L:L, p:p, k:k, a:L / k, Tmax:Math.floor(laenge / p) };
  }
  /* Nachricht → Wörter aus Grossbuchstaben (Umlaute bleiben, ß wird SS, andere Akzente fallen weg: É → E, Œ → OE),
     Ziffern und ?!.,; andere Zeichen fallen weg */
  function woerter(text){
    return String(text || '').normalize('NFC').toLocaleUpperCase('de-CH').replace(/Œ/g, 'OE').replace(/Æ/g, 'AE').split(/\s+/)
      .map(function(w){ return Array.from(w.replace(/[^A-ZÄÖÜ0-9?!.,]/g, function(c){ var o = c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return /^[A-Z]$/.test(o) ? o : ''; })); }).filter(function(w){ return w.length; });
  }
  /* Wörter in Reihen zu je T Feldern, ein freies Feld zwischen Wörtern. Ein Wort, das in eine Reihe passt, wird nicht
     geteilt; ein längeres beginnt in einer neuen Reihe und geht in der nächsten weiter. → Reihen */
  function umbrechen(W, T){
    var reihen = [[]];
    for (var i = 0; i < W.length; i++){
      var w = W[i], r = reihen[reihen.length - 1];
      if (r.length && r.length + 1 + w.length > T){ r = []; reihen.push(r); }
      if (r.length) r.push(null);
      for (var j = 0; j < w.length; j++){ if (r.length === T){ r = []; reihen.push(r); } r.push(w[j]); }
    }
    return reihen;
  }
  /* Nachricht anordnen: Reihen mit höchstens etwa 16 Zeichen (gut lesbar, Band nicht unnötig lang); reicht das nicht,
     längere Reihen. Dann so wenige Windungen wie für diese Anzahl Reihen nötig (kurzes Band). farbig: Wörter mit einem Feld Abstand, kein Wort geteilt (die Nachricht wird farbig gedruckt). Sonst: alle
     Zeichen ohne Abstand (klassisch), gleichmässig auf die Reihen verteilt. Übrige Felder: Füllbuchstaben.
     → { T, R, raster:[k][T] {z, n (Teil der Nachricht)}, fuell } oder { fehler } */
  var ZIEL = 16;   // so viele Zeichen je Reihe sind gut lesbar
  function anordnen(text, g, farbig, rnd){
    var W = woerter(text), n = W.reduce(function(a, w){ return a + w.length; }, 0), k = g.k, T, zeilen = null;
    if (!n) return { fehler:'leer' };
    if (farbig){
      var Tziel = Math.min(g.Tmax, ZIEL);
      while (Tziel < g.Tmax && umbrechen(W, Tziel).length > k) Tziel++;
      var Rziel = umbrechen(W, Tziel).length;
      if (Rziel > k) return { fehler:'lang', n:n, platz:k * g.Tmax };
      for (T = 1; T <= Tziel; T++){ zeilen = umbrechen(W, T); if (zeilen.length <= Rziel) break; }
    } else {
      var Rn = Math.ceil(n / Math.min(g.Tmax, Math.max(ZIEL, Math.ceil(n / k))));
      if (Rn > k) return { fehler:'lang', n:n, platz:k * g.Tmax };
      T = Math.ceil(n / Rn);
      var alle = [].concat.apply([], W); zeilen = [];
      for (var i = 0; i < alle.length; i += T) zeilen.push(alle.slice(i, i + T));
    }
    var f = fueller(rnd), raster = [], fuell = 0;
    for (var r = 0; r < k; r++){
      var z = [];
      for (var t = 0; t < T; t++){
        var c = zeilen[r] && zeilen[r][t];
        if (c){ z.push({ z:c, n:true }); } else { z.push({ z:f(), n:false }); fuell++; }
      }
      raster.push(z);
    }
    return { T:T, R:zeilen.length, raster:raster, fuell:fuell, n:n };
  }
  // Band: Buchstabe j steht in Windung j div k, Reihe j mod k
  function band(raster){
    var k = raster.length, T = raster[0].length, B = [];
    for (var j = 0; j < k * T; j++) B.push(raster[j % k][Math.floor(j / k)]);
    return B;
  }
  return { zufall:zufall, geometrie:geometrie, woerter:woerter, umbrechen:umbrechen, anordnen:anordnen, band:band };
})();
/* KERN-ENDE */

var TINTE = '#1C1714', MM = 96 / 25.4;   // CSS-Pixel je Millimeter (beim Drucken und im PDF genau)
var FARBEN = [['#D7263D', tx('Rot')], ['#1F5FBF', tx('Blau')], ['#1E8A4C', tx('Grün')], ['#8E44AD', tx('Violett')]];
var GEGENSTAENDE = [   // [id, Name, Durchmesser mm, Länge mm]
  ['bleistift', tx('Bleistift'), 7, 170], ['filzstift', tx('Dicker Filzstift'), 13, 135], ['leimstift', tx('Leimstift'), 24, 100],
  ['wcrolle', tx('WC-Rollen-Kern'), 44, 98], ['kuechenrolle', tx('Küchenrollen-Kern'), 42, 230], ['besenstiel', tx('Besenstiel'), 24, 1200], ['eigene', tx('Eigene Masse')]
];
function esc(t){ return Labor.esc(t); }
function f1(x){ return (Math.round(x * 10) / 10).toLocaleString('de-CH'); }

var VORLAGE = '<div class="sk">' +
  tx('<header class="sk-kopf"><p class="augenbraue">Rätselgenerator</p><h1>Skytale</h1>') +
    tx('<p>Ein Band voller Buchstaben – um einen runden Gegenstand gewickelt, erscheint die geheime Nachricht. So verschickten schon die alten Griechen Botschaften.</p></header>') +
  tx('<div class="sk-layout"><section class="sk-eingabe" aria-label="Eingaben">') +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">1</span><div><h2>Nachricht</h2><p>Buchstaben, Ziffern und ? ! . , – bis 160 Zeichen.</p></div></div>') +
      tx('<label class="feld-label" for="skText">Nachricht</label>') +
      '<textarea id="skText" class="sk-text" rows="3" maxlength="160" spellcheck="true"></textarea>' +
      '<p class="hinweis" id="skTextInfo"></p>' +
    '</div>' +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">2</span><div><h2>Gegenstand zum Aufwickeln</h2></div></div>') +
      tx('<div class="sk-chips" role="radiogroup" aria-label="Gegenstand">') + GEGENSTAENDE.map(function(g){ return '<label><input type="radio" name="skDing" value="' + g[0] + '"><span>' + g[1] + '</span></label>'; }).join('') + '</div>' +
      '<div class="sk-masse" id="skMasse" hidden>' +
        tx('<div class="sk-mass-art" role="radiogroup" aria-label="Was gibst du ein?">') +
          '<label><input type="radio" name="skMassArt" value="d"><span>' + tx('Durchmesser') + '</span></label>' +
          '<label><input type="radio" name="skMassArt" value="u"><span>' + tx('Umfang') + '</span></label></div>' +
        '<label><span id="skDName">' + tx('Durchmesser') + '</span><input type="number" id="skD" min="4" max="700" step="0.5" inputmode="decimal"> mm</label>' +
        tx('<label><span>Länge</span><input type="number" id="skL" min="20" max="3000" step="1" inputmode="numeric"> mm</label>') +
        '<p class="hinweis" id="skMassHinweis"></p>' +
      '</div>' +
    '</div>' +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">3</span><div><h2>Band</h2></div></div>') +
      tx('<label class="feld-label" for="skB">Bandbreite: <b id="skBWert"></b></label>') +
      '<input type="range" id="skB" min="6" max="20" step="1">' +
      '<p class="hinweis" id="skGeoInfo"></p>' +
      tx('<label class="opt"><input type="checkbox" id="skFarbig"><span>Nachricht farbig hervorheben – die übrigen Felder bekommen zufällige Buchstaben</span></label>') +
      tx('<div class="sk-farbwahl" id="skFarbwahl" role="radiogroup" aria-label="Farbe der Nachricht">') +
        FARBEN.map(function(f){ return '<label title="' + f[1] + '"><input type="radio" name="skFarbe" value="' + f[0] + '"><span style="background:' + f[0] + '"></span><b class="vh">' + f[1] + '</b></label>'; }).join('') + '</div>' +
    '</div>' +
  '</section>' +
  tx('<section class="sk-ausgabe" aria-label="Ergebnis">') +
    '<div id="skMeldung" aria-live="polite"></div>' +
    '<div class="sk-werkzeug">' +
      tx('<button type="button" class="btn klein" id="skZeigeLoesung" aria-pressed="false">Lösung zeigen</button>') +
      tx('<button type="button" class="btn klein" id="skNeu" title="Andere Füllbuchstaben">Neu mischen</button>') +
      '<span class="abstand"></span>' + Labor.blattSchalterHtml() +
      tx('<label><input type="checkbox" id="skMitLoesung"> mit Lösungsblatt</label>') +
      tx('<button type="button" class="btn klein primary" id="skPdf">PDF herunterladen</button>') +
      tx('<button type="button" class="btn klein primary" id="skHerunterladen" hidden title="Als HTML-Datei speichern, öffnen und drucken">Arbeitsblatt herunterladen</button>') +
    '</div>' +
    '<div class="sk-blaetter"><div class="sk-seiten" id="skSeiten"></div>' +
    '<div class="sk-rahmen sk-loesung-rahmen"><article class="sk-blatt sk-loesungsblatt" id="skLoesung" aria-hidden="true"></article></div></div>' +
  '</section></div></div>';

var SYMBOL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">' +
  '<rect x="3" y="8" width="18" height="8" rx="4"/><path d="M7 8.3l-2.2 7.4M11 8l-2.2 8M15 8l-2.2 8M19 8.3l-2.2 7.4"/></svg>';

Labor.registriere({
  id:'skytale',
  titel:'Skytale',
  kurz:'Geheimband zum Aufwickeln – die Nachricht erscheint auf dem Stab',
  beschreibung:'Eine Nachricht auf einem Papierband: Um einen Gegenstand mit dem richtigen Durchmesser gewickelt, erscheint sie längs des Stabs. Mit Prüfung, ob die Nachricht passt, farbiger Hervorhebung und Kopiervorlage in echten Millimetern – lange Bänder in Streifen mit Klebeflächen.',
  merkmale:['Durchmesser wählbar', 'Kopiervorlage in mm', 'Mit Lösungsblatt'],
  symbol:SYMBOL,
  css:'raetsel/skytale/skytale.css',
  html:VORLAGE,
  start:starte
});

/* ===== Bedienung ===== */
function starte(bereich){
  var $ = function(s){ return bereich.querySelector(s); }, aus = false;
  var TAB = 'skytale-eingaben', OPT = 'skytale-einstellungen';
  // Keine Vorauswahl beim Gegenstand, bei Durchmesser/Umfang und bei der Farbe ('' = noch nicht gewählt); Band 12 mm, Farbe aus
  var STANDARD = { ding:'', d:0, l:0, massArt:'', b:12, farbig:false, farbe:'', mitLoesung:true, titelAn:true, anleitungAn:true };
  var st = { text:'', seed:Math.floor(Math.random() * 1e9) + 1, opt:Object.assign({}, STANDARD) };
  try { var o = JSON.parse(localStorage.getItem(OPT)); if (o) Object.assign(st.opt, o); } catch(x){}
  try { var e = JSON.parse(sessionStorage.getItem(TAB)); if (e){ st.text = String(e.text || ''); st.seed = +e.seed || st.seed; } } catch(x){}
  if (!GEGENSTAENDE.some(function(g){ return g[0] === st.opt.ding; })) st.opt.ding = '';
  if (!FARBEN.some(function(f){ return f[0] === st.opt.farbe; })) st.opt.farbe = '';
  var timer = 0;
  function speichernJetzt(){ clearTimeout(timer); timer = 0;
    try { sessionStorage.setItem(TAB, JSON.stringify({ text:st.text, seed:st.seed })); } catch(x){}
    try { localStorage.setItem(OPT, JSON.stringify(st.opt)); } catch(x){} }
  function speichern(){ clearTimeout(timer); timer = setTimeout(speichernJetzt, 200); }
  function meldung(art, html){ $('#skMeldung').innerHTML = html ? '<div class="meldung ' + art + '">' + html + '</div>' : ''; }

  var warte = 0;
  $('#skText').value = st.text;
  $('#skText').addEventListener('input', function(){ st.text = this.value; speichern(); clearTimeout(warte); warte = setTimeout(zeichnen, 200); });
  [].forEach.call(bereich.querySelectorAll('input[name="skDing"]'), function(r){
    r.checked = r.value === st.opt.ding;
    r.addEventListener('change', function(){
      if (!r.checked) return;
      var g = GEGENSTAENDE.filter(function(x){ return x[0] === r.value; })[0];
      st.opt.ding = r.value; if (g[2]){ st.opt.d = g[2]; st.opt.l = g[3]; }
      if (!st.opt.d){ st.opt.d = 40; st.opt.l = 100; }
      $('#skD').value = dWert(st.opt.d); $('#skL').value = st.opt.l; speichern(); zeichnen();
    });
  });
  // Eigene Masse: Durchmesser oder Umfang eingeben (gespeichert wird immer der Durchmesser)
  if (['d', 'u'].indexOf(st.opt.massArt) < 0) st.opt.massArt = '';
  function umfang(){ return st.opt.massArt === 'u'; }
  function dWert(d){ return d ? (umfang() ? Math.round(d * Math.PI * 10) / 10 : Math.round(d * 10) / 10) : ''; }
  // Das Feld für Durchmesser bzw. Umfang erscheint erst, wenn gewählt ist, was man eingibt
  function massArtZeigen(){
    $('#skD').parentNode.hidden = !st.opt.massArt;
    $('#skDName').textContent = umfang() ? tx('Umfang') : tx('Durchmesser');
    $('#skD').step = umfang() ? '1' : '0.5';
    $('#skMassHinweis').textContent = !st.opt.massArt ? '' : umfang() ? tx('Am besten nachmessen: Lege einen Papierstreifen einmal rundherum, markiere und miss bis zur Markierung – das ist der Umfang.')
      : tx('Am besten nachmessen: Lege einen Papierstreifen einmal rundherum, markiere und miss den Umfang. Durchmesser = Umfang : 3.14 – oder oben «Umfang» wählen und ihn direkt eingeben.');
  }
  [].forEach.call(bereich.querySelectorAll('input[name="skMassArt"]'), function(r){
    r.checked = r.value === st.opt.massArt;
    r.addEventListener('change', function(){ if (!r.checked) return; st.opt.massArt = r.value; $('#skD').value = dWert(st.opt.d); massArtZeigen(); speichern(); zeichnen(); });
  });
  massArtZeigen();
  $('#skD').value = dWert(st.opt.d); $('#skL').value = st.opt.l || '';
  [['#skD', 'd'], ['#skL', 'l']].forEach(function(x){
    $(x[0]).addEventListener('input', function(){
      var v = parseFloat(String(this.value).replace(',', '.'));
      if (!(v > 0)) return;
      st.opt[x[1]] = x[1] === 'd' && umfang() ? v / Math.PI : v;
      // eigene Masse: der Vorschlag passt nicht mehr
      var g = GEGENSTAENDE.filter(function(y){ return y[0] === st.opt.ding; })[0];
      if (g && g[2] && (g[2] !== st.opt.d || g[3] !== st.opt.l)){ st.opt.ding = 'eigene'; [].forEach.call(bereich.querySelectorAll('input[name="skDing"]'), function(r){ r.checked = r.value === 'eigene'; }); }
      speichern(); clearTimeout(warte); warte = setTimeout(zeichnen, 250);
    });
  });
  $('#skB').value = st.opt.b;
  $('#skB').addEventListener('input', function(){ st.opt.b = +this.value; speichern(); zeichnen(); });
  [].forEach.call(bereich.querySelectorAll('input[name="skFarbe"]'), function(r){
    r.checked = r.value === st.opt.farbe;
    r.addEventListener('change', function(){ if (r.checked){ st.opt.farbe = r.value; speichern(); zeichnen(); } });
  });
  [['#skFarbig', 'farbig'], ['#skMitLoesung', 'mitLoesung']].forEach(function(x){
    $(x[0]).checked = !!st.opt[x[1]];
    $(x[0]).addEventListener('change', function(){ st.opt[x[1]] = this.checked; speichern(); if (x[1] !== 'mitLoesung') zeichnen(); });
  });
  Labor.blattSchalter(bereich, st.opt, function(){ speichern(); zeichnen(); });
  $('#skZeigeLoesung').addEventListener('click', function(){
    var an = this.getAttribute('aria-pressed') !== 'true'; this.setAttribute('aria-pressed', an ? 'true' : 'false');
    $('#skLoesung').classList.toggle('zeigen', an); $('#skLoesung').setAttribute('aria-hidden', an ? 'false' : 'true');
  });
  $('#skNeu').addEventListener('click', function(){ st.seed = Math.floor(Math.random() * 1e9) + 1; speichern(); zeichnen(); });

  /* ---------- Prüfen, anordnen, zeichnen ---------- */
  var R = null;
  function dingName(){ var g = GEGENSTAENDE.filter(function(x){ return x[0] === st.opt.ding; })[0]; return g && g[2] ? g[1] : ''; }
  // Was würde helfen, wenn die Nachricht nicht passt?
  function tipps(n, g, farbig){
    var o = st.opt, t = [], W = Kern.woerter(st.text);
    function passt(gg){ if (gg.fehler) return false; var a = Kern.anordnen(st.text, gg, farbig, Math.random); return !a.fehler; }
    // schmaleres Band
    for (var b = o.b - 1; b >= 6; b--){ var gb = Kern.geometrie(o.d, o.l, b); if (passt(gb)){ t.push(tx('ein schmaleres Band: {b} mm', { b:b })); break; } }
    // längerer Gegenstand
    for (var l = Math.ceil(o.l / 10) * 10 + 10; l <= 3000; l += 10){ if (passt(Kern.geometrie(o.d, l, o.b))){ t.push(l > 400 ? tx('ein längerer Gegenstand: mindestens {l} mm lang (z. B. ein Besenstiel)', { l:l }) : tx('ein längerer Gegenstand: mindestens {l} mm lang', { l:l })); break; } }
    // dickerer Gegenstand
    for (var d = Math.ceil(o.d) + 1; d <= 200; d++){ if (passt(Kern.geometrie(d, o.l, o.b))){ t.push(umfang() ? tx('ein dickerer Gegenstand: mindestens {u} mm Umfang', { u:Math.ceil(d * Math.PI) }) : tx('ein dickerer Gegenstand: mindestens {d} mm Durchmesser', { d:d })); break; } }
    t.push(farbig ? tx('eine kürzere Nachricht') : tx('eine kürzere Nachricht: höchstens {n} Zeichen (ohne Abstände)', { n:g.k * g.Tmax }));
    return t;
  }
  function zeichnen(){
    if (aus) return;
    var o = st.opt, W = Kern.woerter(st.text), n = W.reduce(function(a, w){ return a + w.length; }, 0);
    $('#skTextInfo').textContent = n ? (W.length === 1 ? tx('{n} Zeichen in 1 Wort', { n:n }) : tx('{n} Zeichen in {w} Wörtern', { n:n, w:W.length })) + (o.farbig ? '' : tx(' – ohne Farbe stehen sie ohne Abstand hintereinander')) : '';
    $('#skMasse').hidden = !o.ding;
    $('#skBWert').textContent = o.b + ' mm';
    $('#skFarbwahl').hidden = !o.farbig;
    var g = o.ding ? Kern.geometrie(o.d, o.l, o.b) : null;
    $('#skGeoInfo').textContent = g && !g.fehler ? (g.k === 1 ? tx('Rundherum 1 Reihe') : tx('Rundherum {k} Reihen', { k:g.k })) + ' · ' + tx('der Länge nach {t} Windungen', { t:g.Tmax }) + ' · ' + tx('eine Windung braucht {c} cm Band.', { c:f1(g.L / 10) }) : '';
    var fehlt = !n ? tx('Schreib links eine Nachricht.') : !o.ding ? tx('Wähle links, um welchen Gegenstand das Band gewickelt wird.') :
      !o.massArt ? tx('Wähle links, ob du den Durchmesser oder den Umfang eingibst.') : o.farbig && !o.farbe ? tx('Wähle links {x}.', { x:tx('die Farbe der Nachricht') }) : '';
    ['#skPdf', '#skHerunterladen', '#skZeigeLoesung', '#skNeu'].forEach(function(s){ $(s).disabled = true; });
    function leer(art, html){ R = null; $('#skSeiten').innerHTML = ''; $('#skLoesung').parentNode.hidden = true; meldung(art, html); }
    if (fehlt) return leer('info', '<p>' + fehlt + '</p>');
    if (g.fehler === 'masse') return leer('fehler', umfang() ? tx('<p>Gib den Umfang und die Länge des Gegenstands in Millimetern ein.</p>') : tx('<p>Gib den Durchmesser und die Länge des Gegenstands in Millimetern ein.</p>'));
    if (g.fehler === 'duenn') return leer('fehler', tx('<h3>Der Gegenstand ist zu dünn für dieses Band</h3>') + '<p>' + (umfang() ? tx('Bei {u} mm Umfang darf das Band höchstens {b} mm breit sein. Nimm ein schmaleres Band oder einen dickeren Gegenstand.', { u:f1(o.d * Math.PI), b:f1(g.bMax) }) : tx('Bei {d} mm Durchmesser darf das Band höchstens {b} mm breit sein. Nimm ein schmaleres Band oder einen dickeren Gegenstand.', { d:f1(o.d), b:f1(g.bMax) })) + '</p>');
    var A = Kern.anordnen(st.text, g, o.farbig, Kern.zufall(st.seed));
    if (A.fehler){
      var warum = tx('Die Nachricht hat {n} Zeichen.', { n:A.n }) + ' ' + tx('Auf den Gegenstand passen {k} Reihen rundherum mit je {t} Windungen ({l} mm lang, je Windung {p} mm)', { k:g.k, t:g.Tmax, l:f1(o.l), p:f1(g.p) }) +
        (o.farbig ? tx(' – mit den Abständen zwischen den Wörtern reicht das nicht.') : tx(' – höchstens {n} Zeichen.', { n:g.k * g.Tmax }));
      return leer('fehler', tx('<h3>Die Nachricht passt so nicht</h3><p>') + warum + tx('</p><p>Was hilft:</p><ul>') + tipps(A.n, g, o.farbig).map(function(t){ return '<li>' + t + '</li>'; }).join('') + '</ul>' +
        '');
    }
    ['#skPdf', '#skHerunterladen', '#skZeigeLoesung', '#skNeu'].forEach(function(s){ $(s).disabled = false; });
    $('#skLoesung').parentNode.hidden = false;
    R = { g:g, A:A, band:Kern.band(A.raster) };
    var laenge = A.T * g.L, html = blaetterHtml();
    $('#skSeiten').innerHTML = html.seiten;
    $('#skLoesung').innerHTML = html.loesung;
    meldung('erfolg', tx('<p><b>Passt!</b> ') + (A.T === 1 ? tx('1 Windung') : tx('{n} Windungen', { n:A.T })) + ' (' + tx('{a} von {b} mm', { a:f1(A.T * g.p), b:f1(o.l) }) + '), ' + tx('{a} von {b} Reihen rundherum mit Nachricht.', { a:A.R, b:g.k }) + ' ' +
      tx('Das Band ist {c} cm lang:', { c:f1(laenge / 10) }) + ' ' + (html.streifen === 1 ? tx('1 Streifen') : tx('{n} Streifen', { n:html.streifen })) + ' ' + (html.blaetter === 1 ? tx('auf 1 Blatt (A4 quer).') : tx('auf {n} Blättern (A4 quer).', { n:html.blaetter })) +
      (A.fuell ? ' ' + tx('Die übrigen {n} Felder haben zufällige Buchstaben', { n:A.fuell }) + (o.farbig ? '' : tx(' – ohne Farbe muss man die Reihen mit der Nachricht finden')) + '.' : '') + '</p>' +
      tx('<p class="sk-druckhinweis">Wichtig: In Originalgrösse drucken (100 %, nicht «an Seite anpassen») – sonst passen die Buchstaben nicht aufeinander. Die Kontrolllinie auf dem Blatt muss 10 cm lang sein.</p>'));
  }

  /* ---------- Kopiervorlage: Streifen in echten Millimetern auf A4 quer ---------- */
  function blaetterHtml(){
    var o = st.opt, g = R.g, A = R.A, B = R.band;
    var a = g.a * MM, w = o.b * MM, LAB = 34, TAB = 12 * MM, VOR = 14 * MM, BREIT = 968;   // Nummer links, Klebefläche rechts, Anfangsstück vor Streifen 1
    var streifen = [], i0 = 0;
    while (i0 < B.length){ var platz = Math.max(1, Math.floor((BREIT - LAB - TAB - (streifen.length ? 0 : VOR) - 4) / a)); streifen.push(B.slice(i0, i0 + platz)); i0 += platz; }
    // Schrift: Buchstabe (gedreht) passt in die Bandbreite und in den Abstand
    var fs = Math.min(a * 0.82, w * 0.8), farbe = o.farbig ? o.farbe : TINTE;
    function streifenSvg(nr, zellen, letzter){
      var lang = zellen.length * a, h = w, x0 = LAB, s = '';
      s += '<g>';
      s += '<text x="' + (LAB / 2 - 4) + '" y="' + (h / 2 + 6) + '" font-size="17" font-weight="700" fill="' + TINTE + '">' + nr + '</text>';
      // Streifen 1: Anfangsstück (schraffiert, mit ▶) – gehört zum Band, dort wird es am Gegenstand festgeklebt
      // Flächen ohne Rand; die Schnittlinien zeichnet schnittLinien() für alle Streifen einer Seite zusammen.
      // Grenzen zum Anfangsstück und zur Klebefläche werden nicht geschnitten: fein gepunktet.
      var HILFE = ' stroke="#B5ADA6" stroke-width="0.8" stroke-linecap="round" stroke-dasharray="0.1 2.6"';
      if (nr === 1){
        s += '<rect x="' + x0 + '" y="0" width="' + VOR.toFixed(2) + '" height="' + h.toFixed(2) + '" fill="url(#skSchraffur)"/>' +
          '<path d="M' + (x0 + VOR / 2 - 4).toFixed(2) + ' ' + (h / 2 - 6).toFixed(2) + 'l9 6-9 6z" fill="' + TINTE + '"/>';
        x0 += VOR;
        s += '<path d="M' + x0.toFixed(2) + ' 0V' + h.toFixed(2) + '" fill="none"' + HILFE + '/>';
      }
      s += '<rect x="' + x0.toFixed(2) + '" y="0" width="' + lang.toFixed(2) + '" height="' + h.toFixed(2) + '" fill="#fff"/>';
      if (!letzter) s += '<rect x="' + (x0 + lang).toFixed(2) + '" y="0" width="' + TAB.toFixed(2) + '" height="' + h.toFixed(2) + '" fill="url(#skSchraffur)"/>' +
        '<path d="M' + (x0 + lang).toFixed(2) + ' 0V' + h.toFixed(2) + '" fill="none"' + HILFE + '/>' +
        '<text x="' + (x0 + lang + TAB / 2).toFixed(2) + '" y="' + (h / 2 + 4) + '" font-size="11" font-weight="700" fill="#8A8079">' + (nr + 1) + '</text>';
      zellen.forEach(function(c, i){
        var cx = x0 + (i + 0.5) * a, cy = h / 2;
        // gedreht: Kopf zeigt in Bandrichtung (aufgewickelt steht der Buchstabe aufrecht)
        s += '<text transform="translate(' + cx.toFixed(2) + ' ' + cy.toFixed(2) + ') rotate(90)" y="' + (fs * 0.36).toFixed(2) + '"' + (c.n && o.farbig ? ' fill="' + farbe + '"' : '') + '>' + esc(c.z) + '</text>';
      });
      return s + '</g>';
    }
    // Ende eines Streifens (x, rechts) – Anfang ist immer LAB
    function streifenEnde(i){ return LAB + (i === 0 ? VOR : 0) + streifen[i].length * a + (i === streifen.length - 1 ? 0 : TAB); }
    /* Schnittlinien einer Seite: Die Streifen liegen ohne Zwischenraum untereinander, so teilen sich zwei Streifen eine
       Linie – man schneidet nur halb so viel. Waagrecht: oben, zwischen den Streifen (so lang wie der längere), unten;
       senkrecht: Anfang und Ende jedes Streifens. */
    function schnittLinien(liste, y0){
      var d = '';
      liste.forEach(function(i, zi){
        var y = y0 + zi * w, oben = zi === 0 ? streifenEnde(i) : Math.max(streifenEnde(i), streifenEnde(liste[zi - 1]));
        d += 'M' + LAB + ' ' + y.toFixed(2) + 'H' + oben.toFixed(2);
        d += 'M' + LAB + ' ' + y.toFixed(2) + 'V' + (y + w).toFixed(2) + 'M' + streifenEnde(i).toFixed(2) + ' ' + y.toFixed(2) + 'V' + (y + w).toFixed(2);
      });
      var letzt = liste[liste.length - 1], yu = y0 + liste.length * w;
      d += 'M' + LAB + ' ' + yu.toFixed(2) + 'H' + streifenEnde(letzt).toFixed(2);
      return '<path d="' + d + '" fill="none" ' + Labor.schnitt(MM) + '/>';
    }
    // Seiten: erste Seite mit Titel, Anleitung und Kontrolllinie
    var ABST = 0, hoch = w + ABST, seiten = [[]], platz = (o.titelAn ? 0 : 40) + (o.anleitungAn ? 470 : 600), frei = platz;
    streifen.forEach(function(z, i){ if (hoch > frei && seiten[seiten.length - 1].length){ seiten.push([]); frei = 640; } seiten[seiten.length - 1].push(i); frei -= hoch; });
    var ding = dingName();
    var anleitung = '<ol class="sk-anleitung">' +
      tx('<li>Schneide die Streifen aus') + (streifen.length > 1 ? tx(' und klebe sie der Reihe nach zusammen: Streifen 2 genau auf die graue Fläche am Ende von Streifen 1, Streifen 3 auf die von Streifen 2 und so weiter') : '') + '.</li>' +
      '<li>' + (umfang() ? tx('Wickle das Band um einen Gegenstand mit {u} mm Umfang{ding}.', { u:'<b>' + f1(o.d * Math.PI) + '</b>', ding:ding ? ' (' + esc(ding) + ')' : '' }) : tx('Wickle das Band um einen Gegenstand mit {d} mm Durchmesser{ding}.', { d:'<b>' + f1(o.d) + '</b>', ding:ding ? ' (' + esc(ding) + ')' : '' })) + ' ' + tx('Halte den Gegenstand waagrecht und das Band so, dass die Buchstaben aufrecht stehen – das Anfangsstück mit ▶ ist unten. ') +
        tx('Klebe es links vorne am Gegenstand fest und wickle das Band nach oben und hinten herum. Jede Windung kommt knapp rechts neben die vorherige: Rand an Rand, ohne Lücke und ohne Überlappung. Klebe auch das Ende fest.</li>') +
      tx('<li>Drehe den Gegenstand langsam, bis du die Nachricht lesen kannst') + (o.farbig ? tx(' – sie ist farbig') : '') + '.</li></ol>';
    var kontrolle = '<div class="sk-kontrolle"><svg width="' + (100 * MM + 2).toFixed(1) + '" height="14" aria-hidden="true"><path d="M1 2V12M' + (100 * MM + 1).toFixed(2) + ' 2V12M1 7H' + (100 * MM + 1).toFixed(2) + '" stroke="' + TINTE + '" stroke-width="1.2" fill="none"/></svg>' +
      tx('<span>Diese Linie muss genau 10 cm lang sein. Drucke in Originalgrösse (100 %).</span></div>');
    var defs = '<defs><pattern id="skSchraffur" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#EFE8E1"/><path d="M0 0V6" stroke="#C9BFB6" stroke-width="2"/></pattern></defs>';
    var html = '';
    seiten.forEach(function(liste, si){
      var hS = liste.length * hoch + 4;
      var svg = '<svg class="sk-svg" width="' + BREIT + '" height="' + hS.toFixed(1) + '" viewBox="0 0 ' + BREIT + ' ' + hS.toFixed(1) + '" role="img" aria-label="' + tx('Streifen {a} bis {b}', { a:liste[0] + 1, b:liste[liste.length - 1] + 1 }) + '">' + defs +
        '<g style="font-family:var(--blatt-buchstaben)" font-weight="700" font-size="' + fs.toFixed(1) + '" fill="' + TINTE + '" text-anchor="middle">' +
        liste.map(function(i, zi){ return '<g transform="translate(0 ' + (zi * hoch + 2).toFixed(2) + ')">' + streifenSvg(i + 1, streifen[i], i === streifen.length - 1) + '</g>'; }).join('') + '</g>' +
        schnittLinien(liste, 2) + '</svg>';
      var kopf = si === 0 ? (o.titelAn ? tx('<h2>Skytale – Geheimband</h2>') : '') + (o.anleitungAn ? anleitung + kontrolle : '')
        : '<p class="sk-seitenkopf">' + tx('Skytale – Streifen {a} bis {b}', { a:liste[0] + 1, b:liste[liste.length - 1] + 1 }) + '</p>';
      html += '<div class="sk-rahmen"><article class="sk-blatt sk-seite blatt-quer">' + kopf + svg + '</article></div>';
    });
    // Lösung: so steht es auf dem Gegenstand – Reihen rundherum, Windungen der Länge nach
    var T = A.T, k = g.k, zw = Math.min(30, 600 / T), zh = Math.min(30, zw * 1.15), lfs = zh * 0.7;
    var gitter = '<svg class="sk-gitter" width="' + (T * zw + 70).toFixed(0) + '" height="' + (k * zh + 6).toFixed(0) + tx('" role="img" aria-label="So steht es auf dem Gegenstand">') +
      '<g style="font-family:var(--blatt-buchstaben)" font-weight="700" font-size="' + lfs.toFixed(1) + '" text-anchor="middle">' +
      A.raster.map(function(z, r){
        return '<text x="30" y="' + (r * zh + zh * 0.72 + 3).toFixed(1) + '" font-size="' + (lfs * 0.6).toFixed(1) + '" fill="#8A8079" font-weight="600">' + (r + 1) + '</text>' +
          z.map(function(c, t){ return '<text x="' + (66 + (t + 0.5) * zw).toFixed(1) + '" y="' + (r * zh + zh * 0.72 + 3).toFixed(1) + '" fill="' + (c.n ? (o.farbig ? o.farbe : '#005A90') : '#B5AAA0') + '">' + esc(c.z) + '</text>'; }).join('');
      }).join('') + '</g></svg>';
    var loesung = (o.titelAn ? tx('<h2>Skytale – Lösung</h2>') : tx('<p class="sk-anleitung"><b>Lösung</b></p>')) +
      '<p class="sk-loesung-text">' + esc(Kern.woerter(st.text).map(function(w){ return w.join(''); }).join(' ')) + '</p>' +
      '<p class="sk-erklaerung">' + (umfang() ? tx('So steht es auf dem Gegenstand ({u} mm Umfang): {k} Reihen rundherum, {t} Windungen der Länge nach.', { u:f1(o.d * Math.PI), k:k, t:T }) : tx('So steht es auf dem Gegenstand ({d} mm Durchmesser): {k} Reihen rundherum, {t} Windungen der Länge nach.', { d:f1(o.d), k:k, t:T })) + ' ' +
      (o.farbig ? tx('Die Nachricht steht in den farbigen Reihen, alles andere sind Füllbuchstaben.') : tx('Die Nachricht beginnt in Reihe 1 und geht in den nächsten Reihen weiter.')) + '</p>' + gitter;
    return { seiten:html, loesung:loesung, streifen:streifen.length, blaetter:seiten.length };
  }

  /* ---------- PDF, Herunterladen ---------- */
  function blaetter(){ return [].slice.call(bereich.querySelectorAll('#skSeiten .sk-blatt')).concat(st.opt.mitLoesung ? [$('#skLoesung')] : []); }
  function druckVorbereiten(){ document.body.classList.toggle('mit-loesung', !!st.opt.mitLoesung); }
  window.addEventListener('beforeprint', druckVorbereiten);
  function fehler(t){ meldung('fehler', '<p>' + esc(t) + '</p>'); }
  function dateiname(){ return Labor.pdfName('Skytale', ''); }   // ohne Text: der ist die Lösung
  Labor.pdfKnopf($('#skPdf'), function(){ return R && { blaetter:blaetter(), name:dateiname() }; }, fehler);
  var speicherOrt = null;
  if (Labor.imArtefakt()){
    $('#skPdf').hidden = true;
    Labor.claude('downloads').then(function(d){ if (!d || aus) return; speicherOrt = d; $('#skHerunterladen').hidden = false; });
  }
  $('#skHerunterladen').addEventListener('click', function(){
    if (!speicherOrt || !R) return;
    var name = dateiname().replace(/\.pdf$/, '.html');
    var inhalt = blaetter().map(function(b, i){ var k = b.cloneNode(true); k.removeAttribute('id'); k.removeAttribute('aria-hidden'); k.removeAttribute('hidden'); k.classList.remove('zeigen'); if (i) k.classList.add('neue-seite'); return k.outerHTML; }).join('');
    speicherOrt.save({ filename:name, data:Labor.blattDatei(tx('Skytale'), inhalt, '.sk-loesungsblatt{display:block}') }).catch(function(e){
      if (e && e.code === 'declined') return;
      meldung('warnung', '<p>' + tx('Das Speichern hat nicht geklappt') + (e && e.message ? ' (' + esc(e.message) + ')' : '') + '.</p>');
    });
  });

  zeichnen();
  return function stopp(){ aus = true; if (timer) speichernJetzt(); clearTimeout(warte); window.removeEventListener('beforeprint', druckVorbereiten); document.body.classList.remove('mit-loesung'); };
}
})();
