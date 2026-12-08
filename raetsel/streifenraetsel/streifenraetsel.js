/* Rätsellabor – Generator «Streifenrätsel»
   Ein Text (ohne Leerzeichen) füllt ein Raster von n × n Feldern (3 bis 8) entlang eines Lesewegs (Zeile für Zeile, rückwärts
   ab rechts unten, Schlangenlinie waagrecht oder senkrecht ab links oben); leere Felder am Schluss bekommen ☺. Zu jeder Zeile und jeder Spalte gehört ein Streifen: vorne ein Bild, dann n Buchstaben. Das Bild zeigt, wohin
   der Streifen gehört (dasselbe Bild steht am Rand des Rasters: oben über den Spalten, links vor den Zeilen). Ein
   Reihenfolge-Streifen sagt, in welcher Reihenfolge die Streifen gelegt werden; wo sich Streifen kreuzen, deckt der spätere
   den früheren zu. Auf jedem Streifen stehen also an den Kreuzungen, wo er zugedeckt wird, falsche Buchstaben (aus dem Text
   gemischt) – liegen alle Streifen richtig, steht oben die Botschaft.
   Blätter: Arbeitsblatt (Anleitung, Reihenfolge, Raster), Streifen zum Ausschneiden (gemischt, mit gemeinsamen
   Schnittlinien), Lösungsblatt mit dem Ergebnis und allen Zwischenschritten. PDF. */
(function(){
'use strict';
var tx = Labor.uebersetzer('streifenraetsel');

/* KERN-START */
var Kern = (function(){
  function zufall(seed){ var a = seed >>> 0; return function(){ a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function mischen(a, rnd){ a = a.slice(); for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var FUELLER = '☺', MAX = 64, N_MIN = 3, N_MAX = 8;
  /* Bilder für die Streifen nach Thema: gut unterscheidbar, auch schwarz-weiss (Unicode bis 12); je Thema mindestens 23,
     damit bei 8 × 8 (16 Streifen) noch Bilder zum Austauschen bleiben */
  var THEMEN = {
    gemischt:['🔦', '📎', '📦', '🔍', '💡', '⌛', '✂️', '🔑', '✏️', '🔒', '🎈', '⚽', '🎁', '🔔', '⭐', '🍎', '🐟', '🌻', '🚗', '🎸', '☂️', '🧲',
      '📌', '🎲', '🧩', '🍄', '🐞', '🦋', '🌙', '❤️', '🍌', '🐢', '🚀', '⚓', '🎩', '🐸', '🍓', '🌵', '🔨', '🕯️'],
    tiere:['🐶', '🐱', '🐭', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🦆', '🦉', '🐴', '🦄', '🐝', '🐛',
      '🦋', '🐌', '🐞', '🐢', '🐍', '🐙', '🐟', '🐬', '🐳', '🦀', '🦒', '🐘', '🦔'],
    essen:['🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🍒', '🍑', '🍍', '🥝', '🥥', '🥕', '🌽', '🥦', '🥔', '🍅', '🥒', '🧀', '🍞', '🥨',
      '🍕', '🍔', '🍦', '🍩', '🍪', '🎂', '🍭', '🥚'],
    fahrzeuge:['🚗', '🚕', '🚌', '🚓', '🚑', '🚒', '🚚', '🚜', '🚲', '🛴', '🛵', '🏍️', '🚂', '🚋', '🚠', '🚁', '✈️', '🚀', '🛸', '⛵', '🚤',
      '🚢', '🛶'],
    natur:['🌞', '🌙', '⭐', '☁️', '🌧️', '⛄', '❄️', '⚡', '🌈', '🔥', '💧', '🌊', '🌻', '🌷', '🌹', '🌵', '🌲', '🌳', '🍀', '🍁', '🍂', '🌰',
      '🍄', '🐚', '🌍', '⛰️', '🌋', '🌸'],
    spiel:['⚽', '🏀', '🏈', '⚾', '🎾', '🏐', '🏓', '🏸', '⛸️', '🎿', '🛷', '🥊', '🎯', '🎲', '🧩', '🎳', '🛹', '🏆', '🥇', '🎮', '🎨', '🎸',
      '🥁', '🎺', '🎻', '🎹', '🎈', '🎁', '🧸', '🃏', '🎭', '🎪'],
    dinge:['🔦', '📎', '📦', '🔍', '💡', '⌛', '✂️', '🔑', '✏️', '🔒', '🔔', '🧲', '📌', '🔨', '🕯️', '☂️', '🖍️', '📏', '📐', '📚', '🎒',
      '🧦', '👓', '🎩', '👑', '⏰', '📷', '☎️', '🛁', '🧺', '🖌️', '🧽']
  };
  /* Leseweg: die Felder [Zeile, Spalte] in der Reihenfolge, in der die Botschaft gelesen wird */
  var WEGE = ['zeilen', 'rueckwaerts', 'schlange-waag', 'schlange-senk'];
  function weg(n, richtung){
    var w = [], r, c;
    if (richtung === 'schlange-senk'){ for (c = 0; c < n; c++) for (r = 0; r < n; r++) w.push([c % 2 ? n - 1 - r : r, c]); }
    else for (r = 0; r < n; r++) for (c = 0; c < n; c++) w.push([r, richtung === 'schlange-waag' && r % 2 ? n - 1 - c : c]);
    if (richtung === 'rueckwaerts') w.reverse();
    return w;
  }
  /* Text → Zeichen fürs Raster: Grossbuchstaben (ß → SS), Leerzeichen fallen weg; Buchstaben, Ziffern und . , ! ? : - bleiben.
     → { z:[Zeichen], weg:[weggelassene Zeichen] } */
  function zeichen(text){
    var z = [], weg = [];
    Array.from(String(text || '').normalize('NFC').toLocaleUpperCase('de-CH')).forEach(function(c){
      if (/\s/.test(c)) return;
      if (/[\p{L}\p{N}.,!?:\-]/u.test(c)) z.push(c); else weg.push(c);
    });
    return { z:z, weg:weg };
  }
  function groesse(k){ var n = N_MIN; while (n * n < k && n < N_MAX) n++; return n; }
  /* Das Rätsel: text, seed, { richtung, thema } → { n, ziel:[n][n], weg:[[Zeile, Spalte]], streifen:[{ art:'z'|'s', nr, bild, b:[n Buchstaben] }]
     (in der Reihenfolge, wie gelegt), zeilenBild:[n], spaltenBild:[n] } oder { fehler:'leer'|'lang' }.
     Reihenfolge: die ersten beiden Streifen sind verschiedener Art (sonst wäre auch der zweite ganz zugedeckt). */
  function raetsel(text, seed, o){
    o = o || {};
    var z = zeichen(text).z, rnd = zufall(seed);
    if (z.length < 2) return { fehler:'leer' };
    if (z.length > MAX) return { fehler:'lang' };
    var n = groesse(z.length), ziel = [], w = weg(n, o.richtung), i, r, c;
    for (r = 0; r < n; r++){ ziel.push([]); for (c = 0; c < n; c++) ziel[r].push(FUELLER); }
    w.forEach(function(q, k){ if (k < z.length) ziel[q[0]][q[1]] = z[k]; });
    var ablenk = z.filter(function(x){ return /\p{L}/u.test(x); }); if (!ablenk.length) ablenk = 'ABCDEFGHIJKLMNOPRSTUW'.split('');
    var alle = [];
    for (i = 0; i < n; i++){ alle.push({ art:'z', nr:i }); alle.push({ art:'s', nr:i }); }
    var folge;
    do { folge = mischen(alle, rnd); } while (folge[0].art === folge[1].art);
    var platz = { z:[], s:[] };
    folge.forEach(function(s, k){ platz[s.art][s.nr] = k; });
    var bilder = mischen(THEMEN[o.thema] || THEMEN.gemischt, rnd).slice(0, 2 * n), zeilenBild = bilder.slice(0, n), spaltenBild = bilder.slice(n);
    function falsch(){ return ablenk[Math.floor(rnd() * ablenk.length)]; }
    var streifen = folge.map(function(s){
      var b = [];
      for (var j = 0; j < n; j++){
        var rr = s.art === 'z' ? s.nr : j, cc = s.art === 'z' ? j : s.nr;
        var oben = s.art === 'z' ? platz.z[rr] > platz.s[cc] : platz.s[cc] > platz.z[rr];   // liegt dieser Streifen hier zuoberst?
        b.push(oben ? ziel[rr][cc] : falsch());
      }
      return { art:s.art, nr:s.nr, bild:s.art === 'z' ? zeilenBild[s.nr] : spaltenBild[s.nr], b:b };
    });
    return { n:n, ziel:ziel, weg:w, streifen:streifen, zeilenBild:zeilenBild, spaltenBild:spaltenBild, laenge:z.length };
  }
  /* Raster nach k gelegten Streifen: [n][n] Zeichen ('' = noch leer) */
  function stand(R, k){
    var g = [], r, c;
    for (r = 0; r < R.n; r++){ g.push([]); for (c = 0; c < R.n; c++) g[r].push(''); }
    R.streifen.slice(0, k).forEach(function(s){ s.b.forEach(function(x, j){ if (s.art === 'z') g[s.nr][j] = x; else g[j][s.nr] = x; }); });
    return g;
  }
  return { zeichen:zeichen, groesse:groesse, raetsel:raetsel, stand:stand, weg:weg, zufall:zufall, mischen:mischen, THEMEN:THEMEN, WEGE:WEGE, FUELLER:FUELLER, MAX:MAX };
})();
/* KERN-ENDE */

var PX_MM = Labor.PX_MM, INNEN_B = 703 - 64, TINTE = '#1C2530', HELL = '#9AA3AD';
function esc(t){ return Labor.esc(t); }
function f1(x){ return String(Math.round(x * 10) / 10); }
// Zellengrösse (Pixel): höchstens 16 mm; so, dass beide Streifenblöcke untereinander auf eine Seite passen
function zelle(n){ return Math.min(16 * PX_MM, Math.floor((975 - 70) / (2 * n + 1))); }
var WEG_NAME = { zeilen:tx('Zeile für Zeile (normale Leserichtung)'), rueckwaerts:tx('Rückwärts, beginnend rechts unten'),
  'schlange-waag':tx('Schlangenlinie waagrecht, beginnend links oben'), 'schlange-senk':tx('Schlangenlinie senkrecht, beginnend links oben') };
var THEMA_NAME = [['tiere', tx('Tiere')], ['essen', tx('Essen')], ['fahrzeuge', tx('Fahrzeuge')], ['natur', tx('Natur und Wetter')],
  ['spiel', tx('Spiel und Sport')], ['dinge', tx('Dinge')], ['gemischt', tx('Gemischt')]];
/* Kleines Bild eines Lesewegs (3 × 3): Punkt am Anfang, Pfeil am Ende, Sprünge gestrichelt */
function wegBild(richtung){
  var w = Kern.weg(3, richtung), x = function(q){ return 6 + q[1] * 10; }, y = function(q){ return 6 + q[0] * 10; }, h = '', i;
  for (i = 1; i < w.length; i++){
    var a = w[i - 1], b = w[i], nah = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
    h += '<line x1="' + x(a) + '" y1="' + y(a) + '" x2="' + x(b) + '" y2="' + y(b) + '"' + (nah ? ' stroke-width="1.7"' : ' stroke-width="1" stroke-dasharray="1.6 1.6"') + '/>';
  }
  var e = w[w.length - 1], v = w[w.length - 2], dx = Math.sign(e[1] - v[1]), dy = Math.sign(e[0] - v[0]), ex = x(e) + dx * 3, ey = y(e) + dy * 3;
  h += '<path d="M' + ex + ' ' + ey + 'L' + (ex - dx * 4 - dy * 3) + ' ' + (ey - dy * 4 - dx * 3) + 'L' + (ex - dx * 4 + dy * 3) + ' ' + (ey - dy * 4 + dx * 3) + 'Z" fill="currentColor" stroke="none"/>';
  return '<svg class="st-weg-bild" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="3" fill="none" stroke="currentColor" stroke-opacity=".35"/>' +
    '<g stroke="currentColor" stroke-linecap="round" fill="none">' + h + '</g><circle cx="' + x(w[0]) + '" cy="' + y(w[0]) + '" r="2.6" fill="currentColor"/></svg>';
}
function wahl(name, liste, label, spalte){
  return '<div class="st-wahl' + (spalte ? ' spalte' : '') + '" role="radiogroup" aria-label="' + esc(label) + '">' + liste.map(function(a){
    return '<label><input type="radio" name="' + name + '" value="' + a[0] + '"><span>' + a[1] + '</span></label>'; }).join('') + '</div>';
}

var VORLAGE = '<div class="st">' +
  tx('<header class="st-kopf"><p class="augenbraue">Rätselgenerator</p><h1>Streifenrätsel</h1>') +
    tx('<p>Streifen in der richtigen Reihenfolge übereinanderlegen – die späteren decken die früheren zu, und oben erscheint die Botschaft.</p></header>') +
  tx('<div class="st-layout"><section class="st-eingabe" aria-label="Eingaben">') +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">1</span><div><h2>Botschaft</h2><p>Ein Satz, eine Frage oder ein Lösungswort – bis 64 Zeichen ohne Leerzeichen.</p></div></div>') +
      tx('<label class="feld-label" for="stText">Botschaft</label>') +
      '<textarea id="stText" class="st-text" rows="3" maxlength="160" spellcheck="true"></textarea>' +
      '<p class="st-info" id="stInfo" aria-live="polite"></p>' +
    '</div>' +
    tx('<div class="karte" id="stWegKarte" hidden><div class="karte-kopf"><span class="stufe" aria-hidden="true">2</span><div><h2>Leseweg</h2><p>In welcher Reihenfolge stehen die Buchstaben im Raster? So lesen die Kinder die Botschaft am Schluss.</p></div></div>') +
      wahl('stWeg', Kern.WEGE.map(function(w){ return [w, wegBild(w) + '<span>' + esc(WEG_NAME[w]) + '</span>']; }), tx('Leseweg'), true) +
    '</div>' +
    tx('<div class="karte" id="stBildKarte" hidden><div class="karte-kopf"><span class="stufe" aria-hidden="true">3</span><div><h2>Bilder</h2><p>Die Bilder zeigen, wohin jeder Streifen gehört. Aus welchem Thema sollen sie sein?</p></div></div>') +
      wahl('stThema', THEMA_NAME.map(function(t){ return [t[0], esc(t[1]) + ' <span class="st-wahl-emoji" aria-hidden="true">' + Kern.THEMEN[t[0]].slice(0, 3).join('') + '</span>']; }), tx('Thema der Bilder')) +
    '</div>' +
    tx('<div class="karte" id="stBlattKarte" hidden><div class="karte-kopf"><span class="stufe" aria-hidden="true">4</span><div><h2>Arbeitsblatt</h2></div></div>') +
      tx('<label class="opt"><input type="checkbox" id="stLinie"><span>Schreiblinie für die Botschaft unter dem Raster</span></label>') +
    '</div>' +
  '</section>' +
  tx('<section class="st-ausgabe" aria-label="Ergebnis">') +
    '<div id="stMeldung" aria-live="polite"></div>' +
    '<div class="st-werkzeug" id="stWerkzeug" hidden>' +
      tx('<button type="button" class="btn klein" id="stZeigeLoesung" aria-pressed="false">Lösung zeigen</button>') +
      tx('<button type="button" class="btn klein" id="stNeu" title="Andere Reihenfolge, Bilder und falsche Buchstaben">Neu mischen</button>') +
      '<span class="abstand"></span>' + Labor.blattSchalterHtml() +
      tx('<label><input type="checkbox" id="stMitLoesung"> mit Lösungsblatt</label>') +
      tx('<button type="button" class="btn klein primary" id="stPdf">PDF herunterladen</button>') +
      tx('<button type="button" class="btn klein primary" id="stHerunterladen" hidden title="Als HTML-Datei speichern, öffnen und drucken">Arbeitsblatt herunterladen</button>') +
    '</div>' +
    tx('<p class="st-tipp" id="stTipp" hidden>Tipp: Gefällt dir ein Bild nicht? Klicke darauf – dann kommt ein anderes aus demselben Thema.</p>') +
    '<div class="st-blaetter" id="stBlaetter">' +
      '<div class="st-rahmen" id="stBlattRahmen" hidden><article class="st-blatt" id="stBlatt"></article></div>' +
      '<div class="st-rahmen" id="stStreifenRahmen" hidden><article class="st-blatt st-seite" id="stStreifen"></article></div>' +
      '<div class="st-rahmen st-loesung-rahmen" hidden><article class="st-blatt st-seite st-loesungsblatt" id="stLoesung" aria-hidden="true"></article></div>' +
    '</div>' +
  '</section></div></div>';

var SYMBOL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">' +
  '<rect x="3" y="7" width="18" height="5" rx="1"/><rect x="9" y="2" width="5" height="20" rx="1" fill="#fff"/><path d="M9 7.5v4M14 7.5v4" stroke-width="1"/>' +
  '<path d="M9 17h5M9 12h5" stroke-width="1" stroke-dasharray="1.5 1.2"/></svg>';

Labor.registriere({
  id:'streifenraetsel',
  titel:'Streifenrätsel',
  kurz:'Streifen in der richtigen Reihenfolge legen – oben liegt die Botschaft',
  beschreibung:'Zu jeder Zeile und jeder Spalte des Rasters gehört ein Streifen mit Buchstaben. Wer die Streifen in der vorgegebenen Reihenfolge übereinanderlegt, deckt die falschen Buchstaben zu – übrig bleibt die Botschaft: Zeile für Zeile, rückwärts oder in Schlangenlinien zu lesen. Bilder nach Thema, Streifen zum Ausschneiden und Lösungsblatt mit allen Zwischenschritten.',
  merkmale:['Eigener Text bis 64 Zeichen', 'Raster 3 × 3 bis 8 × 8', 'Lösung mit Zwischenschritten'],
  symbol:SYMBOL,
  css:'raetsel/streifenraetsel/streifenraetsel.css',
  html:VORLAGE,
  start:starte
});

/* ===== Bedienung ===== */
function starte(bereich){
  var $ = function(s){ return bereich.querySelector(s); }, aus = false;
  var TAB = 'streifenraetsel-eingaben', OPT = 'streifenraetsel-einstellungen';
  var STANDARD = { linie:true, mitLoesung:true, titelAn:true, anleitungAn:true };
  var st = { text:'', seed:Math.floor(Math.random() * 1e9) + 1, tausch:{}, tauschFuer:'', opt:Object.assign({}, STANDARD) };
  try { var o = JSON.parse(localStorage.getItem(OPT)); if (o) Object.assign(st.opt, o); } catch(x){}
  try { var e = JSON.parse(sessionStorage.getItem(TAB)); if (e){ st.text = String(e.text || ''); st.seed = +e.seed || st.seed;
    if (e.tausch && typeof e.tausch === 'object'){ st.tausch = e.tausch; st.tauschFuer = String(e.tauschFuer || ''); } } } catch(x){}
  if (Kern.WEGE.indexOf(st.opt.richtung) < 0) st.opt.richtung = '';
  if (!Kern.THEMEN[st.opt.thema]) st.opt.thema = '';
  var timer = 0;
  function speichernJetzt(){ clearTimeout(timer); timer = 0;
    try { sessionStorage.setItem(TAB, JSON.stringify({ text:st.text, seed:st.seed, tausch:st.tausch, tauschFuer:st.tauschFuer })); } catch(x){}
    try { localStorage.setItem(OPT, JSON.stringify(st.opt)); } catch(x){} }
  function speichern(){ clearTimeout(timer); timer = setTimeout(speichernJetzt, 200); }
  function meldung(art, html){ $('#stMeldung').innerHTML = html ? '<div class="meldung ' + art + '">' + html + '</div>' : ''; }

  var warte = 0;
  $('#stText').value = st.text;
  $('#stText').addEventListener('input', function(){ st.text = this.value; speichern(); clearTimeout(warte); warte = setTimeout(zeichnen, 250); });
  function radios(name, schluessel){
    [].forEach.call(bereich.querySelectorAll('input[name="' + name + '"]'), function(r){
      r.checked = r.value === st.opt[schluessel];
      r.addEventListener('change', function(){ if (!r.checked) return; st.opt[schluessel] = r.value; speichern(); zeichnen(); });
    });
  }
  radios('stWeg', 'richtung');
  radios('stThema', 'thema');
  [['#stLinie', 'linie'], ['#stMitLoesung', 'mitLoesung']].forEach(function(x){
    $(x[0]).checked = !!st.opt[x[1]];
    $(x[0]).addEventListener('change', function(){ st.opt[x[1]] = this.checked; speichern(); if (x[1] !== 'mitLoesung') zeichnen(); });
  });
  Labor.blattSchalter(bereich, st.opt, function(){ speichern(); zeichnen(); });
  $('#stZeigeLoesung').addEventListener('click', function(){
    var an = this.getAttribute('aria-pressed') !== 'true'; this.setAttribute('aria-pressed', an ? 'true' : 'false');
    $('#stLoesung').classList.toggle('zeigen', an); $('#stLoesung').setAttribute('aria-hidden', an ? 'false' : 'true');
  });
  $('#stNeu').addEventListener('click', function(){ st.seed = Math.floor(Math.random() * 1e9) + 1; speichern(); zeichnen(); });

  /* ---------- Zeichnen ---------- */
  var R = null;
  function verstecken(){
    R = null; ['#stWerkzeug', '#stTipp', '#stBlattRahmen', '#stStreifenRahmen'].forEach(function(s){ $(s).hidden = true; });
    $('#stLoesung').parentNode.hidden = true; $('#stBlatt').innerHTML = ''; $('#stStreifen').innerHTML = ''; $('#stLoesung').innerHTML = '';
  }
  function zeichnen(){
    if (aus) return;
    var z = Kern.zeichen(st.text), k = z.z.length, n = Kern.groesse(k);
    $('#stInfo').textContent = k ? tx('{k} Zeichen → Raster {n} × {n}', { k:k, n:n }) + (k <= Kern.MAX && n * n > k ? ' · ' + tx('{f} × ☺ am Schluss', { f:n * n - k }) : '') +
      (z.weg.length ? ' · ' + tx('weggelassen: {l}', { l:z.weg.join(' ') }) : '') : '';
    var o = st.opt, textOk = k >= 2 && k <= Kern.MAX;
    var fehlt = k < 2 ? tx('Schreib links die Botschaft (mindestens 2 Zeichen).') : k > Kern.MAX ? tx('Die Botschaft hat {k} Zeichen – höchstens {m} gehen (ohne Leerzeichen).', { k:k, m:Kern.MAX })
      : !o.richtung ? tx('Wähle links den Leseweg.') : !o.thema ? tx('Wähle links ein Thema für die Bilder.') : '';
    $('#stWegKarte').hidden = !textOk;
    $('#stBildKarte').hidden = !textOk || !o.richtung;
    $('#stBlattKarte').hidden = !!fehlt;
    if (fehlt){ verstecken(); meldung('info', '<p>' + esc(fehlt) + '</p>'); return; }
    meldung('');
    R = Kern.raetsel(st.text, st.seed, { richtung:o.richtung, thema:o.thema });
    R.c = zelle(R.n);
    tauschAnwenden();
    ['#stWerkzeug', '#stTipp', '#stBlattRahmen', '#stStreifenRahmen'].forEach(function(s){ $(s).hidden = false; });
    $('#stLoesung').parentNode.hidden = false;
    $('#stBlatt').innerHTML = arbeitsblatt();
    $('#stStreifen').innerHTML = streifenSeite();
    $('#stLoesung').innerHTML = loesung();
  }
  function schritte(){
    return [
      tx('Schneide die Streifen aus.'),
      tx('Vorne auf jedem Streifen ist ein Bild. Es zeigt, wohin der Streifen gehört: Lege es auf dasselbe Bild am Rand des Rasters – oben für einen Streifen nach unten, links für einen Streifen nach rechts.'),
      tx('Lege die Streifen in der Reihenfolge, die oben steht. Wo sich Streifen kreuzen, deckt der spätere den früheren zu.'),
      {
        zeilen:tx('Lies zum Schluss die Buchstaben Zeile für Zeile, von links nach rechts.'),
        rueckwaerts:tx('Lies zum Schluss die Buchstaben rückwärts: Beginne unten rechts und lies Zeile für Zeile von rechts nach links, von unten nach oben.'),
        'schlange-waag':tx('Lies zum Schluss die Buchstaben in einer Schlangenlinie: Beginne oben links, lies die erste Zeile nach rechts, die nächste zurück nach links und so weiter.'),
        'schlange-senk':tx('Lies zum Schluss die Buchstaben in einer Schlangenlinie von oben nach unten: Beginne oben links, lies die erste Spalte nach unten, die nächste wieder nach oben und so weiter.')
      }[st.opt.richtung]
    ];
  }
  /* Bild austauschen: Klick (oder Enter) auf ein Bild auf dem Arbeitsblatt oder den Streifen. Gespeichert wird je Streifen
     (z0, s3 …) das neue Bild; es gilt, solange Thema, Rastergrösse und Mischung gleich bleiben. */
  function tauschAttr(s, ort){
    return ' st-tauschbar" data-ort="' + ort + '" data-art="' + s.art + '" data-nr="' + s.nr + '" role="button" tabindex="0" title="' + esc(tx('Anderes Bild')) + '" aria-label="' + esc(tx('Anderes Bild')) + '"';
  }
  function tauschSchluessel(){ return [st.opt.thema, R.n, st.seed].join('|'); }
  function tauschAnwenden(){
    if (st.tauschFuer !== tauschSchluessel()){ st.tausch = {}; st.tauschFuer = tauschSchluessel(); }
    var liste = Kern.THEMEN[st.opt.thema] || [], z = R.zeilenBild.slice(), sp = R.spaltenBild.slice();
    Object.keys(st.tausch).forEach(function(k){
      var nr = +k.slice(1), e = st.tausch[k];
      if (liste.indexOf(e) < 0 || !(nr >= 0 && nr < R.n)) return;
      if (k.charAt(0) === 'z') z[nr] = e; else if (k.charAt(0) === 's') sp[nr] = e;
    });
    if (new Set(z.concat(sp)).size !== 2 * R.n){ st.tausch = {}; return; }   // passt nicht mehr zusammen: zurück zu den gemischten Bildern
    R.zeilenBild = z; R.spaltenBild = sp;
    R.streifen.forEach(function(s){ s.bild = s.art === 'z' ? z[s.nr] : sp[s.nr]; });
  }
  function tauschen(art, nr, ort, mitTastatur){
    if (!R) return;
    var da = R.zeilenBild.concat(R.spaltenBild), frei = (Kern.THEMEN[st.opt.thema] || []).filter(function(e){ return da.indexOf(e) < 0; });
    if (!frei.length){ meldung('info', '<p>' + esc(tx('In diesem Thema gibt es keine weiteren Bilder.')) + '</p>'); return; }
    st.tausch[art + nr] = frei[Math.floor(Math.random() * frei.length)]; st.tauschFuer = tauschSchluessel();
    speichern(); zeichnen();
    if (mitTastatur){ var el = bereich.querySelector('.st-tauschbar[data-ort="' + ort + '"][data-art="' + art + '"][data-nr="' + nr + '"]'); if (el) el.focus(); }
  }
  $('#stBlaetter').addEventListener('click', function(ev){ var el = ev.target.closest('.st-tauschbar'); if (el) tauschen(el.dataset.art, +el.dataset.nr, el.dataset.ort, false); });
  $('#stBlaetter').addEventListener('keydown', function(ev){
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    var el = ev.target.closest('.st-tauschbar'); if (!el) return;
    ev.preventDefault(); tauschen(el.dataset.art, +el.dataset.nr, el.dataset.ort, true);
  });
  function emoji(t, g){ return '<span class="st-emoji" style="font-size:' + f1(g) + 'px">' + esc(t) + '</span>'; }
  function bst(t, g, klasse){ return '<span class="st-bst' + (klasse ? ' ' + klasse : '') + '" style="font-size:' + f1(g) + 'px">' + esc(t) + '</span>'; }
  // Reihenfolge-Streifen: Nummer und Bild je Feld (zum Ablesen, nicht zum Ausschneiden)
  function reihenfolge(){
    var m = R.streifen.length, b = Math.min(R.c * 0.82, (INNEN_B - 4) / Math.min(m, 16));
    return '<div class="st-reihe"><p class="st-reihe-titel">' + esc(tx('Reihenfolge:')) + '</p><div class="st-reihe-felder">' + R.streifen.map(function(s, i){
      return '<span class="st-rf' + tauschAttr(s, 'reihe') + ' style="width:' + f1(b) + 'px;height:' + f1(b * 1.2) + 'px"><small>' + (i + 1) + '</small>' + emoji(s.bild, b * 0.52) + '</span>';
    }).join('') + '</div></div>';
  }
  /* Raster: oben die Bilder der Spalten, links die der Zeilen; g = Zeichen [n][n] (leer: nichts), c = Zellengrösse,
     neu = { art, nr } eines hervorgehobenen Streifens (Zwischenschritte) */
  function raster(g, c, neu, mitRand, tauschbar, mitWeg){
    var n = R.n, W = (n + (mitRand ? 1 : 0)) * c, o = mitRand ? c : 0, h = '', svg = '';
    function rand(art, i){ return 'st-zelle st-rand' + (tauschbar ? tauschAttr({ art:art, nr:i }, 'rand') : '"'); }
    if (mitRand){
      for (var i = 0; i < n; i++){
        h += '<span class="' + rand('s', i) + ' style="left:' + f1(o + i * c) + 'px;top:0;width:' + f1(c) + 'px;height:' + f1(c) + 'px">' + emoji(R.spaltenBild[i], c * 0.56) + '</span>';
        h += '<span class="' + rand('z', i) + ' style="left:0;top:' + f1(o + i * c) + 'px;width:' + f1(c) + 'px;height:' + f1(c) + 'px">' + emoji(R.zeilenBild[i], c * 0.56) + '</span>';
      }
    }
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++){
      var x = g ? g[r][k] : '', hell = neu && ((neu.art === 'z' && neu.nr === r) || (neu.art === 's' && neu.nr === k));
      h += '<span class="st-zelle' + (hell ? ' st-neu' : '') + '" style="left:' + f1(o + k * c) + 'px;top:' + f1(o + r * c) + 'px;width:' + f1(c) + 'px;height:' + f1(c) + 'px">' +
        (x ? bst(x, c * (x === Kern.FUELLER ? 0.62 : 0.56), x === Kern.FUELLER ? 'st-fueller' : '') : '') + '</span>';
    }
    var bw = Math.max(1, c / 26);
    if (mitRand){   // Randfelder zuerst (hellgrau, feiner Rahmen), damit Raster und Leseweg darüber liegen
      for (var q = 0; q < n; q++){
        svg += '<rect x="' + f1(o + q * c) + '" y="0" width="' + f1(c) + '" height="' + f1(c) + '" fill="#F4F6F8" stroke="' + HELL + '" stroke-width="1"/>';
        svg += '<rect x="0" y="' + f1(o + q * c) + '" width="' + f1(c) + '" height="' + f1(c) + '" fill="#F4F6F8" stroke="' + HELL + '" stroke-width="1"/>';
      }
    }
    svg += '<rect x="' + f1(o) + '" y="' + f1(o) + '" width="' + f1(n * c) + '" height="' + f1(n * c) + '" fill="none" stroke="' + TINTE + '" stroke-width="' + f1(bw * 2) + '"/>';
    for (var l = 1; l < n; l++){
      svg += '<line x1="' + f1(o + l * c) + '" y1="' + f1(o) + '" x2="' + f1(o + l * c) + '" y2="' + f1(o + n * c) + '" stroke="' + TINTE + '" stroke-width="' + f1(bw) + '"/>';
      svg += '<line x1="' + f1(o) + '" y1="' + f1(o + l * c) + '" x2="' + f1(o + n * c) + '" y2="' + f1(o + l * c) + '" stroke="' + TINTE + '" stroke-width="' + f1(bw) + '"/>';
    }
    if (mitWeg){
      // Leseweg (Lösungsblatt): feine rote Linie durch die Felder der Botschaft, Punkt am Anfang, Pfeil am Ende; Sprünge gestrichelt
      var w = R.weg.slice(0, R.laenge), mx = function(q){ return o + (q[1] + 0.5) * c; }, my = function(q){ return o + (q[0] + 0.5) * c; }, lw = Math.max(1.2, c * 0.05);
      for (var t = 1; t < w.length; t++){
        var a = w[t - 1], b = w[t], nah = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
        svg += '<line x1="' + f1(mx(a)) + '" y1="' + f1(my(a)) + '" x2="' + f1(mx(b)) + '" y2="' + f1(my(b)) + '" stroke="#E0726A" stroke-opacity=".55" stroke-linecap="round" stroke-width="' + f1(nah ? lw : lw * 0.7) + '"' + (nah ? '' : ' stroke-dasharray="' + f1(lw * 2) + ' ' + f1(lw * 2.5) + '"') + '/>';
      }
      svg += '<circle cx="' + f1(mx(w[0])) + '" cy="' + f1(my(w[0])) + '" r="' + f1(lw * 2.4) + '" fill="#E0726A" fill-opacity=".7"/>';
      var e = w[w.length - 1], v = w[w.length - 2], dx = Math.sign(e[1] - v[1]), dy = Math.sign(e[0] - v[0]);
      if (Math.abs(dx) + Math.abs(dy) === 1){
        var ex = mx(e) + dx * c * 0.42, ey = my(e) + dy * c * 0.42, L = lw * 4, B = lw * 2.6;
        svg += '<path d="M' + f1(ex) + ' ' + f1(ey) + 'L' + f1(ex - dx * L - dy * B) + ' ' + f1(ey - dy * L - dx * B) + 'L' + f1(ex - dx * L + dy * B) + ' ' + f1(ey - dy * L + dx * B) + 'Z" fill="#E0726A" fill-opacity=".8"/>';
      }
    }
    return '<div class="st-raster" style="width:' + f1(W + 2) + 'px;height:' + f1(W + 2) + 'px"><svg class="st-linien" width="' + f1(W + 2) + '" height="' + f1(W + 2) + '" viewBox="-1 -1 ' + f1(W + 2) + ' ' + f1(W + 2) + '" aria-hidden="true">' + svg + '</svg><div class="st-zellen">' + h + '</div></div>';
  }
  function arbeitsblatt(){
    var o = st.opt;
    return (o.titelAn ? '<h2>' + esc(tx('Streifenrätsel')) + '</h2>' : '') +
      (o.anleitungAn ? '<ol class="st-anleitung">' + schritte().map(function(s){ return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' : '') +
      reihenfolge() +
      '<div class="st-brett">' + raster(null, R.c, null, true, true) + '</div>' +
      (o.linie ? '<div class="st-antwort"><span>' + esc(tx('Botschaft:')) + '</span><span class="st-linie"></span></div><div class="st-antwort"><span></span><span class="st-linie"></span></div>' : '');
  }
  /* Streifen zum Ausschneiden: die senkrechten nebeneinander, die waagrechten untereinander – je gemischt, ohne Zwischenraum
     (gemeinsame Schnittlinien, gestrichelt); innerhalb eines Streifens feine Linien zwischen den Feldern */
  function block(liste, senkrecht, c){
    var n = R.n, L = n + 1, B = senkrecht ? liste.length * c : L * c, H = senkrecht ? L * c : liste.length * c, h = '', svg = '';
    liste.forEach(function(s, i){
      for (var j = 0; j < L; j++){
        var x = senkrecht ? i * c : j * c, y = senkrecht ? j * c : i * c;
        h += '<span class="st-zelle' + (j ? '"' : tauschAttr(s, 'streifen')) + ' style="left:' + f1(x) + 'px;top:' + f1(y) + 'px;width:' + f1(c) + 'px;height:' + f1(c) + 'px">' +
          (j ? bst(s.b[j - 1], c * 0.56) : emoji(s.bild, c * 0.56)) + '</span>';
      }
      for (var k = 1; k < L; k++){
        svg += senkrecht ? '<line x1="' + f1(i * c + 2) + '" y1="' + f1(k * c) + '" x2="' + f1(i * c + c - 2) + '" y2="' + f1(k * c) + '" stroke="' + HELL + '" stroke-width="' + (k === 1 ? 1.6 : 0.8) + '"/>'
          : '<line x1="' + f1(k * c) + '" y1="' + f1(i * c + 2) + '" x2="' + f1(k * c) + '" y2="' + f1(i * c + c - 2) + '" stroke="' + HELL + '" stroke-width="' + (k === 1 ? 1.6 : 0.8) + '"/>';
      }
    });
    var schnitt = Labor.schnitt(PX_MM);
    svg += '<rect x="0" y="0" width="' + f1(B) + '" height="' + f1(H) + '" fill="none" ' + schnitt + '/>';
    for (var t = 1; t < liste.length; t++) svg += senkrecht ? '<line x1="' + f1(t * c) + '" y1="0" x2="' + f1(t * c) + '" y2="' + f1(H) + '" ' + schnitt + '/>' : '<line x1="0" y1="' + f1(t * c) + '" x2="' + f1(B) + '" y2="' + f1(t * c) + '" ' + schnitt + '/>';
    return '<div class="st-block" style="width:' + f1(B + 2) + 'px;height:' + f1(H + 2) + 'px"><svg class="st-linien" width="' + f1(B + 2) + '" height="' + f1(H + 2) + '" viewBox="-1 -1 ' + f1(B + 2) + ' ' + f1(H + 2) + '" aria-hidden="true">' + svg + '</svg><div class="st-zellen">' + h + '</div></div>';
  }
  function streifenSeite(){
    var rnd = Kern.zufall(st.seed ^ 0x2545F491), c = R.c;
    var senk = Kern.mischen(R.streifen.filter(function(s){ return s.art === 's'; }), rnd), waag = Kern.mischen(R.streifen.filter(function(s){ return s.art === 'z'; }), rnd);
    return '<p class="st-seitenkopf">' + esc(tx('Streifenrätsel – Streifen zum Ausschneiden')) + '</p>' +
      '<div class="st-bloecke">' + block(senk, true, c) + block(waag, false, c) + '</div>';
  }
  function loesung(){
    var o = st.opt, n = R.n, m = R.streifen.length, ende = Kern.stand(R, m);
    var klein = Math.max(9, Math.min(17, Math.floor((INNEN_B - 6 * 14) / 7 / n)));
    var proZeile = Math.max(1, Math.floor((INNEN_B + 14) / (n * klein + 2 + 14)));
    var text = String(st.text).replace(/\s+/g, ' ').trim().toLocaleUpperCase('de-CH');
    return (o.titelAn ? '<h2>' + esc(tx('Streifenrätsel – Lösung')) + '</h2>' : '<p class="st-anleitung-text"><b>' + esc(tx('Lösung')) + '</b></p>') +
      '<p class="st-loesung-text">' + esc(text) + '</p>' +
      '<p class="st-weg-text">' + esc(tx('Leseweg: {w}', { w:WEG_NAME[o.richtung] })) + '</p>' +
      '<div class="st-brett">' + raster(ende, Math.min(R.c, 46), null, true, false, true) + '</div>' +
      '<p class="st-zwischen-titel">' + esc(tx('Zwischenschritte: das Raster nach jedem Streifen (gelb: der neue Streifen)')) + '</p>' +
      '<div class="st-schritte" style="grid-template-columns:repeat(' + Math.min(proZeile, m) + ', max-content)">' + R.streifen.map(function(s, k){
        return '<figure class="st-schritt"><figcaption><b>' + (k + 1) + '.</b> ' + emoji(s.bild, 15) + '</figcaption>' + raster(Kern.stand(R, k + 1), klein, s, false) + '</figure>';
      }).join('') + '</div>';
  }

  /* ---------- PDF, Herunterladen ---------- */
  function blaetter(){ return [$('#stBlatt'), $('#stStreifen')].concat(st.opt.mitLoesung ? [$('#stLoesung')] : []); }
  function druckVorbereiten(){ document.body.classList.toggle('mit-loesung', !!st.opt.mitLoesung); }
  window.addEventListener('beforeprint', druckVorbereiten);
  function fehler(t){ meldung('fehler', '<p>' + esc(t) + '</p>'); }
  function dateiname(){ return Labor.pdfName('Streifenraetsel', Kern.zeichen(st.text).z.slice(0, 16).join('')); }
  Labor.pdfKnopf($('#stPdf'), function(){ return R && { blaetter:blaetter(), name:dateiname() }; }, fehler);
  var speicherOrt = null;
  if (Labor.imArtefakt()){
    $('#stPdf').hidden = true;
    Labor.claude('downloads').then(function(d){ if (!d || aus) return; speicherOrt = d; $('#stHerunterladen').hidden = false; });
  }
  $('#stHerunterladen').addEventListener('click', function(){
    if (!speicherOrt || !R) return;
    var inhalt = blaetter().map(function(b, i){ var k = b.cloneNode(true); k.removeAttribute('id'); k.removeAttribute('aria-hidden'); k.classList.remove('zeigen'); if (i) k.classList.add('neue-seite'); return k.outerHTML; }).join('');
    speicherOrt.save({ filename:dateiname().replace(/\.pdf$/, '.html'), data:Labor.blattDatei(tx('Streifenrätsel'), inhalt, '.st-loesungsblatt{display:block}') }).catch(function(e){
      if (e && e.code === 'declined') return;
      meldung('warnung', tx('<p>Das Speichern hat nicht geklappt') + (e && e.message ? ' (' + esc(e.message) + ')' : '') + '.</p>');
    });
  });

  zeichnen();
  return function stopp(){ aus = true; if (timer) speichernJetzt(); clearTimeout(warte); window.removeEventListener('beforeprint', druckVorbereiten); document.body.classList.remove('mit-loesung'); };
}
})();
