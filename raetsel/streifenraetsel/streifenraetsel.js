/* Rätsellabor – Generator «Streifenrätsel»
   Ein Text (ohne Leerzeichen) füllt ein Raster von n × n Feldern (3 bis 8), Zeile für Zeile; leere Felder am Schluss
   bekommen ☺. Zu jeder Zeile und jeder Spalte gehört ein Streifen: vorne ein Bild, dann n Buchstaben. Das Bild zeigt, wohin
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
  // Bilder für die Streifen: gut unterscheidbar, auch schwarz-weiss (Unicode bis 12)
  var BILDER = ['🔦', '📎', '📦', '🔍', '💡', '⌛', '✂️', '🔑', '✏️', '🔒', '🎈', '⚽', '🎁', '🔔', '⭐', '🍎', '🐟', '🌻', '🚗', '🎸', '☂️', '🧲',
    '📌', '🎲', '🧩', '🍄', '🐞', '🦋', '🌙', '❤️', '🍌', '🐢', '🚀', '⚓', '🎩', '🐸', '🍓', '🌵', '🔨', '🕯️'];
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
  /* Das Rätsel: text, seed → { n, ziel:[n][n], streifen:[{ art:'z'|'s', nr, bild, b:[n Buchstaben] }] (in der Reihenfolge, wie gelegt),
     zeilenBild:[n], spaltenBild:[n] } oder { fehler:'leer'|'lang' }.
     Reihenfolge: die ersten beiden Streifen sind verschiedener Art (sonst wäre auch der zweite ganz zugedeckt). */
  function raetsel(text, seed){
    var z = zeichen(text).z, rnd = zufall(seed);
    if (z.length < 2) return { fehler:'leer' };
    if (z.length > MAX) return { fehler:'lang' };
    var n = groesse(z.length), ziel = [], i, r, c;
    for (r = 0; r < n; r++){ ziel.push([]); for (c = 0; c < n; c++){ i = r * n + c; ziel[r].push(i < z.length ? z[i] : FUELLER); } }
    var ablenk = z.filter(function(x){ return /\p{L}/u.test(x); }); if (!ablenk.length) ablenk = 'ABCDEFGHIJKLMNOPRSTUW'.split('');
    var alle = [];
    for (i = 0; i < n; i++){ alle.push({ art:'z', nr:i }); alle.push({ art:'s', nr:i }); }
    var folge;
    do { folge = mischen(alle, rnd); } while (folge[0].art === folge[1].art);
    var platz = { z:[], s:[] };
    folge.forEach(function(s, k){ platz[s.art][s.nr] = k; });
    var bilder = mischen(BILDER, rnd).slice(0, 2 * n), zeilenBild = bilder.slice(0, n), spaltenBild = bilder.slice(n);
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
    return { n:n, ziel:ziel, streifen:streifen, zeilenBild:zeilenBild, spaltenBild:spaltenBild, laenge:z.length };
  }
  /* Raster nach k gelegten Streifen: [n][n] Zeichen ('' = noch leer) */
  function stand(R, k){
    var g = [], r, c;
    for (r = 0; r < R.n; r++){ g.push([]); for (c = 0; c < R.n; c++) g[r].push(''); }
    R.streifen.slice(0, k).forEach(function(s){ s.b.forEach(function(x, j){ if (s.art === 'z') g[s.nr][j] = x; else g[j][s.nr] = x; }); });
    return g;
  }
  return { zeichen:zeichen, groesse:groesse, raetsel:raetsel, stand:stand, zufall:zufall, mischen:mischen, FUELLER:FUELLER, MAX:MAX };
})();
/* KERN-ENDE */

var PX_MM = Labor.PX_MM, INNEN_B = 703 - 64, TINTE = '#1C2530', HELL = '#9AA3AD';
function esc(t){ return Labor.esc(t); }
function f1(x){ return String(Math.round(x * 10) / 10); }
// Zellengrösse (Pixel): höchstens 16 mm; so, dass beide Streifenblöcke untereinander auf eine Seite passen
function zelle(n){ return Math.min(16 * PX_MM, Math.floor((975 - 70) / (2 * n + 1))); }

var VORLAGE = '<div class="st">' +
  tx('<header class="st-kopf"><p class="augenbraue">Rätselgenerator</p><h1>Streifenrätsel</h1>') +
    tx('<p>Streifen in der richtigen Reihenfolge übereinanderlegen – die späteren decken die früheren zu, und oben erscheint die Botschaft.</p></header>') +
  tx('<div class="st-layout"><section class="st-eingabe" aria-label="Eingaben">') +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">1</span><div><h2>Botschaft</h2><p>Ein Satz, eine Frage oder ein Lösungswort – bis 64 Zeichen ohne Leerzeichen. Die Kinder lesen ihn Zeile für Zeile.</p></div></div>') +
      tx('<label class="feld-label" for="stText">Botschaft</label>') +
      '<textarea id="stText" class="st-text" rows="3" maxlength="160" spellcheck="true"></textarea>' +
      '<p class="st-info" id="stInfo" aria-live="polite"></p>' +
    '</div>' +
    tx('<div class="karte" id="stBlattKarte" hidden><div class="karte-kopf"><span class="stufe" aria-hidden="true">2</span><div><h2>Arbeitsblatt</h2></div></div>') +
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
    '<div class="st-blaetter">' +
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
  beschreibung:'Zu jeder Zeile und jeder Spalte des Rasters gehört ein Streifen mit Buchstaben. Wer die Streifen in der vorgegebenen Reihenfolge übereinanderlegt, deckt die falschen Buchstaben zu – übrig bleibt die Botschaft, Zeile für Zeile zu lesen. Mit Streifen zum Ausschneiden und Lösungsblatt mit allen Zwischenschritten.',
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
  var st = { text:'', seed:Math.floor(Math.random() * 1e9) + 1, opt:Object.assign({}, STANDARD) };
  try { var o = JSON.parse(localStorage.getItem(OPT)); if (o) Object.assign(st.opt, o); } catch(x){}
  try { var e = JSON.parse(sessionStorage.getItem(TAB)); if (e){ st.text = String(e.text || ''); st.seed = +e.seed || st.seed; } } catch(x){}
  var timer = 0;
  function speichernJetzt(){ clearTimeout(timer); timer = 0;
    try { sessionStorage.setItem(TAB, JSON.stringify({ text:st.text, seed:st.seed })); } catch(x){}
    try { localStorage.setItem(OPT, JSON.stringify(st.opt)); } catch(x){} }
  function speichern(){ clearTimeout(timer); timer = setTimeout(speichernJetzt, 200); }
  function meldung(art, html){ $('#stMeldung').innerHTML = html ? '<div class="meldung ' + art + '">' + html + '</div>' : ''; }

  var warte = 0;
  $('#stText').value = st.text;
  $('#stText').addEventListener('input', function(){ st.text = this.value; speichern(); clearTimeout(warte); warte = setTimeout(zeichnen, 250); });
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
    R = null; ['#stWerkzeug', '#stBlattRahmen', '#stStreifenRahmen'].forEach(function(s){ $(s).hidden = true; });
    $('#stLoesung').parentNode.hidden = true; $('#stBlatt').innerHTML = ''; $('#stStreifen').innerHTML = ''; $('#stLoesung').innerHTML = '';
  }
  function zeichnen(){
    if (aus) return;
    var z = Kern.zeichen(st.text), k = z.z.length, n = Kern.groesse(k);
    $('#stInfo').textContent = k ? tx('{k} Zeichen → Raster {n} × {n}', { k:k, n:n }) + (k <= Kern.MAX && n * n > k ? ' · ' + tx('{f} × ☺ am Schluss', { f:n * n - k }) : '') +
      (z.weg.length ? ' · ' + tx('weggelassen: {l}', { l:z.weg.join(' ') }) : '') : '';
    var fehlt = k < 2 ? tx('Schreib links die Botschaft (mindestens 2 Zeichen).') : k > Kern.MAX ? tx('Die Botschaft hat {k} Zeichen – höchstens {m} gehen (ohne Leerzeichen).', { k:k, m:Kern.MAX }) : '';
    $('#stBlattKarte').hidden = !!fehlt;
    if (fehlt){ verstecken(); meldung('info', '<p>' + esc(fehlt) + '</p>'); return; }
    meldung('');
    R = Kern.raetsel(st.text, st.seed);
    R.c = zelle(R.n);
    ['#stWerkzeug', '#stBlattRahmen', '#stStreifenRahmen'].forEach(function(s){ $(s).hidden = false; });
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
      tx('Lies zum Schluss die Buchstaben Zeile für Zeile, von links nach rechts.')
    ];
  }
  function emoji(t, g){ return '<span class="st-emoji" style="font-size:' + f1(g) + 'px">' + esc(t) + '</span>'; }
  function bst(t, g, klasse){ return '<span class="st-bst' + (klasse ? ' ' + klasse : '') + '" style="font-size:' + f1(g) + 'px">' + esc(t) + '</span>'; }
  // Reihenfolge-Streifen: Nummer und Bild je Feld (zum Ablesen, nicht zum Ausschneiden)
  function reihenfolge(){
    var m = R.streifen.length, b = Math.min(R.c * 0.82, (INNEN_B - 4) / Math.min(m, 16));
    return '<div class="st-reihe"><p class="st-reihe-titel">' + esc(tx('Reihenfolge:')) + '</p><div class="st-reihe-felder">' + R.streifen.map(function(s, i){
      return '<span class="st-rf" style="width:' + f1(b) + 'px;height:' + f1(b * 1.2) + 'px"><small>' + (i + 1) + '</small>' + emoji(s.bild, b * 0.52) + '</span>';
    }).join('') + '</div></div>';
  }
  /* Raster: oben die Bilder der Spalten, links die der Zeilen; g = Zeichen [n][n] (leer: nichts), c = Zellengrösse,
     neu = { art, nr } eines hervorgehobenen Streifens (Zwischenschritte) */
  function raster(g, c, neu, mitRand){
    var n = R.n, W = (n + (mitRand ? 1 : 0)) * c, o = mitRand ? c : 0, h = '', svg = '';
    if (mitRand){
      for (var i = 0; i < n; i++){
        h += '<span class="st-zelle st-rand" style="left:' + f1(o + i * c) + 'px;top:0;width:' + f1(c) + 'px;height:' + f1(c) + 'px">' + emoji(R.spaltenBild[i], c * 0.56) + '</span>';
        h += '<span class="st-zelle st-rand" style="left:0;top:' + f1(o + i * c) + 'px;width:' + f1(c) + 'px;height:' + f1(c) + 'px">' + emoji(R.zeilenBild[i], c * 0.56) + '</span>';
      }
    }
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++){
      var x = g ? g[r][k] : '', hell = neu && ((neu.art === 'z' && neu.nr === r) || (neu.art === 's' && neu.nr === k));
      h += '<span class="st-zelle' + (hell ? ' st-neu' : '') + '" style="left:' + f1(o + k * c) + 'px;top:' + f1(o + r * c) + 'px;width:' + f1(c) + 'px;height:' + f1(c) + 'px">' +
        (x ? bst(x, c * (x === Kern.FUELLER ? 0.62 : 0.56), x === Kern.FUELLER ? 'st-fueller' : '') : '') + '</span>';
    }
    var bw = Math.max(1, c / 26);
    svg += '<rect x="' + f1(o) + '" y="' + f1(o) + '" width="' + f1(n * c) + '" height="' + f1(n * c) + '" fill="none" stroke="' + TINTE + '" stroke-width="' + f1(bw * 2) + '"/>';
    for (var l = 1; l < n; l++){
      svg += '<line x1="' + f1(o + l * c) + '" y1="' + f1(o) + '" x2="' + f1(o + l * c) + '" y2="' + f1(o + n * c) + '" stroke="' + TINTE + '" stroke-width="' + f1(bw) + '"/>';
      svg += '<line x1="' + f1(o) + '" y1="' + f1(o + l * c) + '" x2="' + f1(o + n * c) + '" y2="' + f1(o + l * c) + '" stroke="' + TINTE + '" stroke-width="' + f1(bw) + '"/>';
    }
    if (mitRand){
      for (var q = 0; q < n; q++){
        svg += '<rect x="' + f1(o + q * c) + '" y="0" width="' + f1(c) + '" height="' + f1(c) + '" fill="none" stroke="' + HELL + '" stroke-width="1"/>';
        svg += '<rect x="0" y="' + f1(o + q * c) + '" width="' + f1(c) + '" height="' + f1(c) + '" fill="none" stroke="' + HELL + '" stroke-width="1"/>';
      }
    }
    return '<div class="st-raster" style="width:' + f1(W + 2) + 'px;height:' + f1(W + 2) + 'px"><svg class="st-linien" width="' + f1(W + 2) + '" height="' + f1(W + 2) + '" viewBox="-1 -1 ' + f1(W + 2) + ' ' + f1(W + 2) + '" aria-hidden="true">' + svg + '</svg><div class="st-zellen">' + h + '</div></div>';
  }
  function arbeitsblatt(){
    var o = st.opt;
    return (o.titelAn ? '<h2>' + esc(tx('Streifenrätsel')) + '</h2>' : '') +
      (o.anleitungAn ? '<ol class="st-anleitung">' + schritte().map(function(s){ return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' : '') +
      reihenfolge() +
      '<div class="st-brett">' + raster(null, R.c, null, true) + '</div>' +
      (o.linie ? '<div class="st-antwort"><span>' + esc(tx('Botschaft:')) + '</span><span class="st-linie"></span></div><div class="st-antwort"><span></span><span class="st-linie"></span></div>' : '');
  }
  /* Streifen zum Ausschneiden: die senkrechten nebeneinander, die waagrechten untereinander – je gemischt, ohne Zwischenraum
     (gemeinsame Schnittlinien, gestrichelt); innerhalb eines Streifens feine Linien zwischen den Feldern */
  function block(liste, senkrecht, c){
    var n = R.n, L = n + 1, B = senkrecht ? liste.length * c : L * c, H = senkrecht ? L * c : liste.length * c, h = '', svg = '';
    liste.forEach(function(s, i){
      for (var j = 0; j < L; j++){
        var x = senkrecht ? i * c : j * c, y = senkrecht ? j * c : i * c;
        h += '<span class="st-zelle" style="left:' + f1(x) + 'px;top:' + f1(y) + 'px;width:' + f1(c) + 'px;height:' + f1(c) + 'px">' +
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
      '<div class="st-brett">' + raster(ende, Math.min(R.c, 46), null, true) + '</div>' +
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
