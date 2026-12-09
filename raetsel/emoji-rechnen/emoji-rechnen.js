/* Rätsellabor – Generator «Emoji-Rechnen»
   Jedes Emoji steht für eine Zahl, gleiche Emojis haben den gleichen Wert. Aus den Hinweiszeilen findet man die Werte
   heraus und rechnet damit die letzte Zeile aus. Die Zeilen sind so gebaut, dass es genau eine Lösung gibt: jede
   Zeile bringt ein neues Emoji, alle anderen darin kennt man schon (auf «Sehr schwer» auch zwei Zeilen mit zwei
   neuen Emojis zusammen, und die Zeilen stehen gemischt). Rechnet mit Punkt vor Strich, nur natürliche Zahlen. */
(function(){
'use strict';
var tx = Labor.uebersetzer('emoji-rechnen');

/* KERN-START */
var Kern = (function(){
  function zufall(seed){
    var s = (Math.imul(seed >>> 0 || 1, 2654435761) ^ 0x5bd1e995) >>> 0 || 1;   // kleine Startwerte gut durchmischen
    function n(){ s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }
    for (var i = 0; i < 8; i++) n();
    return n;
  }
  function wahl(a, rnd){ return a[Math.floor(rnd() * a.length)]; }
  function mischen(a, rnd){ for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* Stufen: n = Anzahl Emojis, Werte min…max, Ergebnisse höchstens ziel; erste/neue = Bauformen der Hinweiszeilen,
     schluss = Anzahl Emojis in der letzten Zeile, mitPunkt = letzte Zeile mit Mal oder Geteilt (Punkt vor Strich) */
  var STUFEN = {
    leicht:     { n:3, min:1, max:9,  ziel:20,  erste:['X+X'], neue:['X+K', 'K+X'], schluss:2, schlussOps:['+'] },
    mittel:     { n:3, min:2, max:30, ziel:100, erste:['X+X', 'X+X+X'], neue:['X+K', 'K+X', 'X−K', 'K−X', 'X+X+K', 'K+K+X'], schluss:3, schlussOps:['+', '−'] },
    schwer:     { n:[3, 4], min:2, max:12, ziel:200, erste:['X+X', 'X+X+X', 'X·X'], neue:['X+K', 'X−K', 'K−X', 'K·X', 'X·K', 'X+X+K', 'X·K+K'], schluss:3, schlussOps:['+', '−', '·'], mitPunkt:true },
    // Sehr schwer: Geteilt kommt oft vor – in mindestens einer Zeile pro Rätsel (teilen:1), meist auch in der Schlusszeile
    sehrschwer: { n:4, min:2, max:15, ziel:500, system:true, neue:['X+K', 'X−K', 'K·X', 'X:K', 'X·X−K', 'K·K+X', 'K·X−K', 'X:K+K', 'K−X:K'], schluss:4, schlussOps:['+', '−', '·', ':'], mitPunkt:true, gemischt:true, teilen:1 }
  };
  var MUSTER = {
    'X+X':['X', '+', 'X'], 'X+X+X':['X', '+', 'X', '+', 'X'], 'X·X':['X', '·', 'X'],
    'X+K':['X', '+', 'K'], 'K+X':['K', '+', 'X'], 'X−K':['X', '−', 'K'], 'K−X':['K', '−', 'X'],
    'X+X+K':['X', '+', 'X', '+', 'K'], 'K+K+X':['K', '+', 'K', '+', 'X'], 'K·X':['K', '·', 'X'], 'X·K':['X', '·', 'K'],
    'X·K+K':['X', '·', 'K', '+', 'K'], 'K·X−K':['K', '·', 'X', '−', 'K'], 'X:K':['X', ':', 'K'], 'X·X−K':['X', '·', 'X', '−', 'K'], 'K·K+X':['K', '·', 'K', '+', 'X'],
    'X:K+K':['X', ':', 'K', '+', 'K'], 'K−X:K':['K', '−', 'X', ':', 'K']
  };

  /* Ausdruck: [Term, Zeichen, Term, …], Term = { e:Emoji-Nummer } oder { z:Zahl }, Zeichen + − · :
     Punkt vor Strich; null, wenn eine Division nicht aufgeht oder ein Zwischenergebnis negativ wird */
  function rechne(t, w){
    function wert(x){ return x.e !== undefined ? w[x.e] : x.z; }
    var teile = [], ops = [], akt = wert(t[0]);
    for (var i = 1; i < t.length; i += 2){
      var op = t[i], b = wert(t[i + 1]);
      if (op === '·') akt *= b;
      else if (op === ':'){ if (!b || akt % b) return null; akt /= b; }
      else { teile.push(akt); ops.push(op); akt = b; }
    }
    teile.push(akt);
    var r = teile[0];
    for (var j = 0; j < ops.length; j++){ r = ops[j] === '+' ? r + teile[j + 1] : r - teile[j + 1]; if (r < 0) return null; }
    return r;
  }
  function mitPunkt(t){ return t.some(function(x){ return x === '·' || x === ':'; }) && t.some(function(x){ return x === '+' || x === '−'; }); }
  // Gleiche Zeile? (bei reinen Plus-Zeilen spielt die Reihenfolge keine Rolle)
  function schluessel(t){
    var nurPlus = t.every(function(x, i){ return i % 2 === 0 || x === '+'; });
    var terme = t.filter(function(x, i){ return i % 2 === 0; }).map(function(x){ return x.e !== undefined ? 'e' + x.e : 'z' + x.z; });
    return nurPlus ? '+' + terme.sort().join(',') : t.map(function(x){ return typeof x === 'string' ? x : x.e !== undefined ? 'e' + x.e : 'z' + x.z; }).join('');
  }
  function baue(muster, x, bekannt, rnd){ return MUSTER[muster].map(function(s){ return s === 'X' ? { e:x } : s === 'K' ? { e:wahl(bekannt, rnd) } : s; }); }

  /* Schlusszeilen mit einem vorgegebenen Ergebnis (Zielziffer): alle Folgen aus bekannten Emojis und Rechenzeichen der
     Länge «laenge» durchgehen und die behalten, die genau «ziel» ergeben. Bevorzugt werden Zeilen mit möglichst vielen
     verschiedenen Emojis; nie gleich wie eine Hinweiszeile, nie «🍎 − 🍎» oder «🍎 : 🍎». */
  function schlussMitZiel(st, bekannt, w, ziel, vorhanden, ops, laenge){
    var gute = [], best = 0;
    function pruefe(t){
      for (var i = 2; i < t.length; i += 2) if ((t[i - 1] === '−' || t[i - 1] === ':') && t[i].e === t[i - 2].e) return;
      // kein Glied, das dazu- und wieder weggezählt wird («🍌 + 🍎 − 🍌»), kein Emoji, mit dem mal- und wieder
      // geteilt wird («🍎 · 🍌 : 🍎»)
      var glieder = {}, g = 'e' + t[0].e, vz = '+', mal = [t[0].e], durch = [];
      for (var j = 1; j <= t.length; j += 2){
        if (j === t.length || t[j] === '+' || t[j] === '−'){
          if (glieder[g] && glieder[g] !== vz) return;
          if (mal.some(function(e){ return durch.indexOf(e) >= 0; })) return;
          glieder[g] = vz;
          if (j < t.length){ vz = t[j]; g = 'e' + t[j + 1].e; mal = [t[j + 1].e]; durch = []; }
        } else { g += t[j] + 'e' + t[j + 1].e; (t[j] === ':' ? durch : mal).push(t[j + 1].e); }
      }
      if (st.mitPunkt && !mitPunkt(t)) return;
      if (rechne(t, w) !== ziel || vorhanden.indexOf(schluessel(t)) >= 0) return;
      var versch = t.filter(function(x, i){ return i % 2 === 0; }).map(function(x){ return x.e; }).filter(function(e, i, a){ return a.indexOf(e) === i; }).length;
      if (versch > best){ best = versch; gute = []; }
      if (versch === best) gute.push(t);
    }
    function zeichen(reihe, i, t){
      if (i === reihe.length){ pruefe(t); return; }
      for (var o = 0; o < ops.length; o++) zeichen(reihe, i + 1, t.concat(ops[o], { e:reihe[i] }));
    }
    function emojis(reihe){
      if (reihe.length === laenge){ if (!reihe.every(function(q){ return q === reihe[0]; })) zeichen(reihe, 1, [{ e:reihe[0] }]); return; }
      for (var a = 0; a < bekannt.length; a++) emojis(reihe.concat(bekannt[a]));
    }
    emojis([]);
    return gute;
  }

  /* Ein Rätsel. vorrat = Emojis des Themas; seed = Zufall; ziel (freiwillig) = Ergebnis der Schlusszeile (Zielziffer).
     Ergebnis: { emojis, werte, zeilen:[{t, r}], schluss:{t, r}, punkt } */
  function raetsel(stufe, vorrat, seed, ziel){
    var st = STUFEN[stufe] || STUFEN.mittel, rnd = zufall(seed);
    for (var versuch = 0; versuch < 500; versuch++){
      var n = Array.isArray(st.n) ? wahl(st.n, rnd) : st.n, w = [];
      while (w.length < n){ var v = st.min + Math.floor(rnd() * (st.max - st.min + 1)); if (w.indexOf(v) < 0) w.push(v); }
      var zeilen = [], bekannt = [], x0 = 0, ok = true;
      if (st.system){   // zwei neue Emojis in zwei Zeilen zusammen: A + B und A − B (oder A + A + B)
        if (w[0] < w[1]){ var t0 = w[0]; w[0] = w[1]; w[1] = t0; }
        zeilen.push([{ e:0 }, '+', { e:1 }], rnd() < 0.5 ? [{ e:0 }, '−', { e:1 }] : [{ e:0 }, '+', { e:0 }, '+', { e:1 }]);
        bekannt = [0, 1]; x0 = 2;
      }
      for (var x = x0; x < n && ok; x++){
        var formen = mischen((x === 0 ? st.erste : st.neue).slice(), rnd), gefunden = null;
        // Geteilt bevorzugen (Sehr schwer): meist zuerst die Bauformen mit «:» probieren – sie gehen nicht immer auf
        if (st.teilen && rnd() < 0.7) formen.sort(function(a, b){ return (b.indexOf(':') >= 0) - (a.indexOf(':') >= 0); });
        for (var m = 0; m < formen.length && !gefunden; m++) for (var k = 0; k < 4 && !gefunden; k++){
          var z = baue(formen[m], x, bekannt, rnd), r = rechne(z, w);
          if (r !== null && r > 0 && r <= st.ziel) gefunden = z;
        }
        if (gefunden){ zeilen.push(gefunden); bekannt.push(x); } else ok = false;
      }
      if (!ok || zeilen.some(function(z){ var r = rechne(z, w); return r === null || r < 1 || r > st.ziel; })) continue;
      // Schlusszeile: möglichst alle Emojis, nie gleich wie eine Hinweiszeile
      var vorhanden = zeilen.map(schluessel), schluss = null;
      var geteilt = zeilen.some(function(z){ return z.indexOf(':') >= 0; }), schlussTeilt = st.teilen && rnd() < 0.65;
      if (typeof ziel === 'number'){
        // Zielziffer: mit den Rechenzeichen der Stufe (sonst neue Werte versuchen); geht das auch nach vielen Versuchen
        // nicht (z. B. 0, 1 oder 2 auf «Leicht»), auch mit Minus und einem Emoji mehr
        var kand = schlussMitZiel(st, bekannt, w, ziel, vorhanden, st.schlussOps, st.schluss);
        var ops2 = st.schlussOps.concat(['+', '−'].filter(function(o){ return st.schlussOps.indexOf(o) < 0; }));
        if (!kand.length && versuch >= 150) kand = schlussMitZiel(st, bekannt, w, ziel, vorhanden, ops2, st.schluss);
        if (!kand.length && versuch >= 300) kand = schlussMitZiel(st, bekannt, w, ziel, vorhanden, ops2, st.schluss + 1);
        if (st.teilen){
          var mitTeilen = kand.filter(function(t){ return t.indexOf(':') >= 0; });
          if (!geteilt || (schlussTeilt && mitTeilen.length)) kand = mitTeilen;
        }
        if (!kand.length) continue;
        schluss = { t:wahl(kand, rnd), r:ziel };
      }
      for (var s = 0; s < 160 && !schluss; s++){
        var reihe = mischen(bekannt.slice(), rnd).slice(0, st.schluss);
        while (reihe.length < st.schluss) reihe.push(wahl(bekannt, rnd));
        if (reihe.every(function(q){ return q === reihe[0]; })) continue;
        var t = [{ e:reihe[0] }];
        for (var i = 1; i < reihe.length; i++) t.push(wahl(st.schlussOps, rnd), { e:reihe[i] });
        if (st.mitPunkt && !mitPunkt(t)) continue;
        // Sehr schwer: in etwa zwei von drei Rätseln teilt die Schlusszeile; sonst teilt mindestens eine Hinweiszeile
        if (st.teilen && t.indexOf(':') < 0 && ((schlussTeilt && s < 100) || !geteilt)) continue;
        var rs = rechne(t, w);
        if (rs === null || rs < 1 || rs > st.ziel || vorhanden.indexOf(schluessel(t)) >= 0) continue;
        schluss = { t:t, r:rs };
      }
      if (!schluss) continue;
      var hinweise = zeilen.map(function(z){ return { t:z, r:rechne(z, w) }; });
      if (st.gemischt) mischen(hinweise, rnd);
      var emojis = mischen(vorrat.slice(), rnd).slice(0, n);
      return { stufe:stufe, emojis:emojis, werte:w, zeilen:hinweise, schluss:schluss, punkt:mitPunkt(schluss.t) || hinweise.some(function(h){ return mitPunkt(h.t); }) };
    }
    return null;
  }
  return { STUFEN:STUFEN, rechne:rechne, raetsel:raetsel, zufall:zufall };
})();
/* KERN-ENDE */

/* ===== Vorlage ===== */
var THEMEN = [   // Kürzel, Name, Emojis (verbreitete Emojis; keine, die sich in klein zu ähnlich sehen)
  ['fruechte', tx('Früchte'), ['🍎', '🍌', '🍒', '🍇', '🍓', '🍐', '🍉', '🍋', '🍍', '🥝']],
  ['tiere', tx('Tiere'), ['🐶', '🐱', '🐭', '🐰', '🦊', '🐻', '🐼', '🐸', '🐷', '🐵']],
  ['meer', tx('Meer'), ['🐠', '🐙', '🦀', '🐬', '🐳', '🦈', '🐚', '🐢', '⚓', '🌊']],
  ['suesses', tx('Süsses'), ['🍭', '🍬', '🍫', '🍩', '🍪', '🧁', '🍰', '🍦', '🍯', '🍮']],
  ['gemuese', tx('Gemüse'), ['🥕', '🥦', '🌽', '🍅', '🥒', '🍆', '🥔', '🧅', '🌶️', '🥜']],
  ['natur', tx('Natur'), ['🌻', '🌳', '🍄', '🌵', '🌸', '🍀', '🌈', '🌾', '🍁', '🌷']],
  ['fahrzeuge', tx('Fahrzeuge'), ['🚗', '🚌', '🚲', '🚂', '🚀', '🚁', '🚜', '⛵', '🛵', '✈️']],
  ['sport', tx('Sport'), ['⚽', '🏀', '🎾', '🏈', '⛳', '⚾', '🏓', '🥊', '🛹', '🏸']],
  ['schule', tx('Schule'), ['✏️', '📚', '✂️', '📏', '🎒', '🖍️', '🎨', '📎', '🧮', '🔔']],
  ['musik', tx('Musik'), ['🎸', '🥁', '🎺', '🎹', '🎻', '🎷', '🎤', '🎧', '🎵', '📻']],
  ['weltall', tx('Weltall'), ['🚀', '🪐', '🌙', '⭐', '☀️', '👽', '🛸', '🌍', '☄️', '🛰️']],
  ['gesichter', tx('Gesichter'), ['😀', '😎', '🤓', '😴', '🥳', '😍', '🤠', '😇', '🤔', '😜']],
  ['gemischt', tx('Gemischt'), null]
];
var STUFEN_TEXT = { leicht:tx('Leicht'), mittel:tx('Mittel'), schwer:tx('Schwer'), sehrschwer:tx('Sehr schwer') };
var VORLAGE = '<div class="em">' +
  tx('<header class="em-kopf"><p class="augenbraue">Rätselgenerator</p><h1>Emoji-Rechnen</h1>') +
    tx('<p>Jedes Emoji steht für eine Zahl. Aus den Zeilen findet man heraus, welche – und rechnet damit die letzte Zeile aus. Vier Schwierigkeitsstufen und viele Emoji-Themen.</p></header>') +
  tx('<div class="em-layout"><section class="em-eingabe" aria-label="Eingaben">') +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">1</span><div><h2>Ergebnis</h2><p>Einzelne Rätsel oder ein Code aus Zielziffern.</p></div></div>') +
      tx('<div class="em-stufen" role="radiogroup" aria-label="Ergebnis">') +
        tx('<label class="em-stufe"><input type="radio" name="emArt" value="einzeln"><span>Einzelne Rätsel</span></label>') +
        tx('<label class="em-stufe"><input type="radio" name="emArt" value="code"><span>Code aus Zielziffern</span></label>') +
      '</div>' +
      '<div class="em-code-wahl" id="emCodeWahl" hidden>' +
        tx('<p class="feld-label">Anzahl Ziffern</p><div class="em-stufen" role="radiogroup" aria-label="Anzahl Ziffern">') +
          [3, 4, 5].map(function(n){ return '<label class="em-stufe"><input type="radio" name="emStellen" value="' + n + '"><span>' + n + '</span></label>'; }).join('') +
        '</div>' +
        '<div id="emZielTeil" hidden>' + tx('<p class="feld-label">Zielziffern</p>') +
        '<div class="em-ziffern-zeile"><div class="em-ziffern" id="emZiffern"></div>' +
          tx('<button type="button" class="btn klein" id="emZifferZufall">Zufällige Ziffern</button></div></div>') +
        tx('<p class="hinweis">Zu jeder Ziffer entsteht ein Rätsel, dessen Ergebnis genau diese Ziffer ist. Der Reihe nach ergeben die Ergebnisse den Code – z. B. für ein Zahlenschloss. Auf «Leicht» brauchen 0, 1 und 2 eine Minus-Rechnung.</p>') +
      '</div>' +
    '</div>' +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">2</span><div><h2>Schwierigkeit</h2><p>Zahlenraum, Rechenarten und Anzahl Emojis.</p></div></div>') +
      tx('<div class="em-stufen" role="radiogroup" aria-label="Schwierigkeit">') +
        Object.keys(STUFEN_TEXT).map(function(k){ return '<label class="em-stufe"><input type="radio" name="emStufe" value="' + k + '"><span>' + STUFEN_TEXT[k] + '</span></label>'; }).join('') +
      '</div></div>' +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">3</span><div><h2>Emoji-Thema</h2><p>Aus welchen Emojis die Rätsel bestehen.</p></div></div>') +
      tx('<div class="em-themen" role="radiogroup" aria-label="Emoji-Thema">') +
        THEMEN.map(function(t){ return '<label><input type="radio" name="emThema" value="' + t[0] + '"><span><i aria-hidden="true">' + (t[2] ? t[2].slice(0, 3).join('') : '🍎🐶⚽') + '</i>' + t[1] + '</span></label>'; }).join('') +
      '</div></div>' +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">4</span><div><h2>Blatt</h2></div></div>') +
      tx('<div class="opt-raster" id="emAnzahlZeile"><label for="emAnzahl">Rätsel pro Blatt</label><select id="emAnzahl"><option value="1">1</option><option value="2">2</option><option value="4">4</option><option value="6">6</option></select></div>') +
      tx('<label class="opt"><input type="checkbox" id="emHilfe"><span>Hilfsfelder für die Werte der Emojis (🍎 = …)</span></label>') +
    '</div>' +
    tx('<div class="karte"><details class="optionen"><summary>Einstellungen</summary>') +
      tx('<div class="opt-raster"><label for="emTitel">Titel auf dem Blatt</label><input type="text" id="emTitel" maxlength="60" autocomplete="off"></div>') +
    '</details></div>' +
  '</section>' +
  tx('<section class="em-ausgabe" aria-label="Ergebnis">') +
    '<div id="emMeldung" aria-live="polite"></div>' +
    '<div class="em-werkzeug">' +
      tx('<button type="button" class="btn klein" id="emNeu" title="Gleiche Einstellungen, neue Rätsel">Neue Rätsel</button>') +
      tx('<button type="button" class="btn klein" id="emZeigeLoesung" aria-pressed="false">Lösung zeigen</button>') +
      tx('<button type="button" class="btn klein" id="emLeeren">Eingaben löschen</button>') +
      '<span class="abstand"></span>' +
      Labor.blattSchalterHtml() +
      tx('<label><input type="checkbox" id="emMitLoesung"> mit Lösungsblatt</label>') +
      Digital.knopfHtml('emDigital') +
      tx('<button type="button" class="btn klein primary" id="emPdf">PDF herunterladen</button>') +
      tx('<button type="button" class="btn klein primary" id="emHerunterladen" hidden title="Als HTML-Datei speichern, öffnen und drucken">Arbeitsblatt herunterladen</button>') +
    '</div>' +
    '<article class="em-blatt" id="emBlatt"></article>' +
    '<article class="em-blatt em-loesungsblatt" id="emLoesung" aria-hidden="true"></article>' +
  '</section></div></div>';

var SYMBOL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<circle cx="7" cy="7" r="4"/><path d="M5.6 8.4c.8.8 2 .8 2.8 0"/><path d="M14 7h7M17.5 3.5v7M14 16h7M14 20h7M4 15l6 6M10 15l-6 6"/></svg>';

Labor.registriere({
  id:'emoji-rechnen',
  titel:'Emoji-Rechnen',
  kurz:'Rechenrätsel, in denen Emojis für Zahlen stehen',
  beschreibung:'Jedes Emoji steht für eine Zahl: Aus den Zeilen findet man die Werte heraus und rechnet die letzte Zeile aus. Vom Zahlenraum 20 bis zu allen vier Grundoperationen, mit vielen Emoji-Themen.',
  merkmale:['Vier Schwierigkeitsstufen', 'Emoji-Themen wählbar', 'Mit Lösungsblatt'],
  symbol:SYMBOL,
  css:'raetsel/emoji-rechnen/emoji-rechnen.css',
  html:VORLAGE,
  start:starte
});

/* ===== Bedienung ===== */
function starte(bereich){
  var $ = function(s){ return bereich.querySelector(s); }, esc = Labor.esc, aus = false;
  var TAB = 'emoji-rechnen-eingaben', OPT = 'emoji-rechnen-einstellungen';
  var STANDARD = { art:'', stellen:'', stufe:'', thema:'', anzahl:2, hilfe:true, mitLoesung:true, titelAn:true, anleitungAn:true };   // keine Vorauswahl
  function zufallsZiffern(n){ var z = ''; for (var i = 0; i < n; i++) z += Math.floor(Math.random() * 10); return z; }
  var st = { titel:'', ziffern:zufallsZiffern(5), seed:Math.floor(Math.random() * 1e9) + 1, opt:Object.assign({}, STANDARD) };
  try { var o = JSON.parse(localStorage.getItem(OPT)); if (o) Object.assign(st.opt, o); } catch(x){}
  try { var e = JSON.parse(sessionStorage.getItem(TAB)); if (e){ st.titel = String(e.titel || ''); st.seed = +e.seed || st.seed; if (typeof e.ziffern === 'string') st.ziffern = e.ziffern.replace(/[^\d ]/g, '').slice(0, 5); } } catch(x){}
  // Ungültige oder alte gespeicherte Werte: nichts gewählt
  if (['einzeln', 'code'].indexOf(st.opt.art) < 0) st.opt.art = '';
  if ([3, 4, 5].indexOf(+st.opt.stellen) < 0) st.opt.stellen = '';
  if (!Kern.STUFEN[st.opt.stufe]) st.opt.stufe = '';
  if (!THEMEN.some(function(t){ return t[0] === st.opt.thema; })) st.opt.thema = '';
  var timer = 0;
  function speichernJetzt(){ clearTimeout(timer); timer = 0;
    try { sessionStorage.setItem(TAB, JSON.stringify({ titel:st.titel, ziffern:st.ziffern, seed:st.seed })); } catch(x){}
    try { localStorage.setItem(OPT, JSON.stringify(st.opt)); } catch(x){} }
  function speichern(){ clearTimeout(timer); timer = setTimeout(speichernJetzt, 200); }
  function meldung(art, html){ $('#emMeldung').innerHTML = html ? '<div class="meldung ' + art + '">' + html + '</div>' : ''; }
  var raetsel = [];

  /* ---------- Eingaben ---------- */
  function radios(name, schluessel){
    [].forEach.call(bereich.querySelectorAll('input[name="' + name + '"]'), function(r){
      r.checked = r.value === st.opt[schluessel];
      r.addEventListener('change', function(){ if (!r.checked) return; st.opt[schluessel] = r.value; speichern(); erzeugen(); });
    });
  }
  radios('emStufe', 'stufe'); radios('emThema', 'thema');
  /* Code aus Zielziffern: Anzahl Ziffern, dann je ein Feld pro Ziffer (springt beim Tippen weiter) */
  [].forEach.call(bereich.querySelectorAll('input[name="emArt"]'), function(r){
    r.checked = r.value === st.opt.art;
    r.addEventListener('change', function(){ if (!r.checked) return; st.opt.art = r.value; speichern(); codeWahlZeigen(); erzeugen(); });
  });
  [].forEach.call(bereich.querySelectorAll('input[name="emStellen"]'), function(r){
    r.checked = r.value === String(st.opt.stellen);
    r.addEventListener('change', function(){ if (!r.checked) return; st.opt.stellen = +r.value; speichern(); zifferFelder(); erzeugen(); });
  });
  function ziffer(i){ var c = st.ziffern.charAt(i); return /\d/.test(c) ? c : ''; }
  function zifferFelder(){
    var n = +st.opt.stellen || 0, h = '';
    $('#emZielTeil').hidden = !n;   // Zielziffern erst, wenn die Anzahl Ziffern gewählt ist
    while (st.ziffern.length < 5) st.ziffern += String(Math.floor(Math.random() * 10));
    for (var i = 0; i < n; i++) h += '<input type="text" class="em-ziffer" data-i="' + i + '" maxlength="1" inputmode="numeric" autocomplete="off" value="' + ziffer(i) + '" aria-label="' + tx('Ziffer {i}', { i:i + 1 }) + '">';
    $('#emZiffern').innerHTML = h;
  }
  function codeWahlZeigen(){ var code = st.opt.art === 'code'; $('#emCodeWahl').hidden = !code; $('#emAnzahlZeile').hidden = code; }
  $('#emZiffern').addEventListener('input', function(ev){
    var f = ev.target; if (!f.classList.contains('em-ziffer')) return;
    var v = f.value.replace(/\D/g, '').slice(-1), i = +f.dataset.i;
    f.value = v;
    st.ziffern = st.ziffern.slice(0, i) + (v || ' ') + st.ziffern.slice(i + 1);
    speichern(); erzeugen();
    if (v){ var n = f.nextElementSibling; if (n){ n.focus(); n.select(); } }
  });
  $('#emZiffern').addEventListener('keydown', function(ev){
    var f = ev.target; if (!f.classList.contains('em-ziffer')) return;
    if (ev.key === 'Backspace' && !f.value && f.previousElementSibling){ f.previousElementSibling.focus(); }
    else if (ev.key === 'ArrowLeft' && f.previousElementSibling){ ev.preventDefault(); f.previousElementSibling.focus(); }
    else if (ev.key === 'ArrowRight' && f.nextElementSibling){ ev.preventDefault(); f.nextElementSibling.focus(); }
  });
  $('#emZiffern').addEventListener('focusin', function(ev){ if (ev.target.select) ev.target.select(); });
  $('#emZifferZufall').addEventListener('click', function(){ st.ziffern = zufallsZiffern(5); speichern(); zifferFelder(); erzeugen(); });
  zifferFelder(); codeWahlZeigen();
  $('#emAnzahl').value = String(st.opt.anzahl);
  $('#emAnzahl').addEventListener('change', function(){ st.opt.anzahl = +this.value; speichern(); erzeugen(); });
  $('#emHilfe').checked = st.opt.hilfe;
  $('#emHilfe').addEventListener('change', function(){ st.opt.hilfe = this.checked; speichern(); zeichnen(); });
  $('#emTitel').value = st.titel;
  $('#emTitel').addEventListener('input', function(){ st.titel = this.value; speichern(); zeichnen(); });
  $('#emMitLoesung').checked = st.opt.mitLoesung;
  $('#emMitLoesung').addEventListener('change', function(){ st.opt.mitLoesung = this.checked; speichern(); });
  Labor.blattSchalter(bereich, st.opt, function(){ speichern(); zeichnen(); });

  /* ---------- Rätsel erzeugen ---------- */
  function vorrat(thema, rnd){
    var t = THEMEN.filter(function(x){ return x[0] === thema; })[0] || THEMEN[0];
    if (t[2]) return t[2];
    var alle = []; THEMEN.forEach(function(x){ if (x[2]) alle = alle.concat(x[2]); });   // gemischt: aus allen Themen
    return alle.filter(function(x, i){ return alle.indexOf(x) === i; });
  }
  function mitCode(){ return st.opt.art === 'code'; }
  function zielZiffern(){ var z = []; for (var i = 0; i < (+st.opt.stellen || 0); i++) z.push(ziffer(i)); return z; }
  // Was fehlt noch, bevor Rätsel entstehen? (keine Vorauswahl: jede Wahl trifft die Lehrperson selbst)
  function fehltNoch(){
    var o = st.opt;
    if (!o.art) return tx('das Ergebnis: einzelne Rätsel oder einen Code');
    if (o.art === 'code' && !o.stellen) return tx('die Anzahl Ziffern');
    if (!o.stufe) return tx('die Schwierigkeit');
    if (!o.thema) return tx('ein Emoji-Thema');
    return '';
  }
  function erzeugen(){
    raetsel = [];
    var ziele = mitCode() ? zielZiffern() : null, n = ziele ? ziele.length : st.opt.anzahl;
    if (fehltNoch() || (ziele && ziele.some(function(z){ return z === ''; }))){ zeichnen(); return; }
    for (var i = 0; i < n; i++){
      var r = null;
      for (var v = 0; v < 5 && !r; v++) r = Kern.raetsel(st.opt.stufe, vorrat(st.opt.thema), st.seed + i * 7919 + v * 104729, ziele ? +ziele[i] : undefined);
      if (r) raetsel.push(r);
      else if (ziele){ raetsel = []; break; }   // ohne alle Ziffern kein Code
    }
    $('#emZeigeLoesung').setAttribute('aria-pressed', 'false');
    zeichnen();
  }

  /* ---------- Zeichnen ---------- */
  function term(t, r){
    return t.map(function(x){ return typeof x === 'string' ? '<span class="em-op">' + x + '</span>' : x.e !== undefined ? '<span class="em-e">' + r.emojis[x.e] + '</span>' : '<span class="em-z">' + x.z + '</span>'; }).join('');
  }
  function raetselHtml(r, i, loesung){
    var n = raetsel.length, h = '<section class="em-raetsel" data-i="' + i + '">' + (n > 1 ? '<span class="em-nr">' + (i + 1) + '</span>' : '') + '<div class="em-zeilen">';
    r.zeilen.forEach(function(z){ h += '<span class="em-term">' + term(z.t, r) + '</span><span class="em-gleich">=</span><span class="em-wert">' + z.r + '</span>'; });
    h += '<span class="em-term em-schluss">' + term(r.schluss.t, r) + '</span><span class="em-gleich">=</span><span class="em-wert"><span class="em-frage">' +
      (loesung ? '<b>' + r.schluss.r + '</b>' : tx('<input type="text" class="em-antwort nur-bildschirm" size="3" maxlength="4" inputmode="numeric" autocomplete="off" aria-label="Ergebnis von Rätsel ') + (i + 1) + '"><span class="em-loes">' + r.schluss.r + '</span>') + '</span></span></div>';
    if (st.opt.hilfe || loesung){
      h += '<div class="em-hilfe">' + r.emojis.map(function(em, k){
        return '<span class="em-h"><span class="em-e">' + em + '</span><span class="em-ist">=</span><span class="em-hfeld">' +
          (loesung ? '<b>' + r.werte[k] + '</b>' : '<input type="text" class="em-wertfeld nur-bildschirm" size="3" maxlength="4" data-k="' + k + tx('" inputmode="numeric" autocomplete="off" aria-label="Wert von ') + em + tx(' in Rätsel ') + (i + 1) + '"><span class="em-loes">' + r.werte[k] + '</span>') + '</span></span>';
      }).join('') + '</div>';
    }
    if (!loesung) h += '<p class="em-status nur-bildschirm" aria-live="polite"></p>';
    return h + '</section>';
  }
  function anleitung(){
    var punkt = raetsel.some(function(r){ return r.punkt; }), gemischt = st.opt.stufe === 'sehrschwer';
    return tx('Jedes Emoji steht für eine Zahl – gleiche Emojis haben immer den gleichen Wert. Finde die Zahlen heraus und rechne die letzte Zeile aus.') +
      (punkt ? tx(' Denk an «Punkt vor Strich»!') : '') + (gemischt ? tx(' Tipp: Beginne bei der Zeile, die du schon lösen kannst.') : '') +
      (st.opt.hilfe ? tx(' Schreibe die Werte der Emojis in die Felder.') : '') +
      (mitCode() ? tx(' Jedes Ergebnis ist eine Ziffer des Codes: Schreibe sie der Reihe nach in die Kästchen unten.') : '');
  }
  // Kästchen für den Code (Ziffer i aus Rätsel i); im Lösungsblatt ausgefüllt
  function codeHtml(loesung){
    if (!mitCode()) return '';
    return '<div class="em-code"><span class="em-code-titel">' + tx('Code') + '</span>' + raetsel.map(function(r, i){
      return '<span class="em-code-feld" data-i="' + i + '"><small>' + (i + 1) + '</small>' + (loesung ? '<b>' + r.schluss.r + '</b>' : '<b class="em-code-z nur-bildschirm"></b>') + '</span>';
    }).join('') + '</div>';
  }
  function rasterKlasse(){ var n = raetsel.length; return 'em-raster pro-' + (mitCode() ? (n <= 4 ? 4 : 6) : n) + (mitCode() ? ' mit-code' : ''); }
  function zeichnen(){
    var blatt = $('#emBlatt'), loes = $('#emLoesung'), o = st.opt, titel = st.titel.trim() || tx('Emoji-Rechnen'), klasse = rasterKlasse();
    blatt.classList.remove('zeige-loesung');
    ['#emNeu', '#emZeigeLoesung', '#emLeeren', '#emPdf', '#emDigital', '#emHerunterladen'].forEach(function(s){ $(s).disabled = !raetsel.length; });
    if (!raetsel.length){
      blatt.innerHTML = ''; loes.innerHTML = '';
      var fehlt = fehltNoch();
      if (fehlt) meldung('info', '<p>' + tx('Wähle links {x}.', { x:fehlt }) + '</p>');
      else if (mitCode() && zielZiffern().some(function(z){ return z === ''; })) meldung('info', tx('<p>Gib links alle Zielziffern ein.</p>'));
      else meldung('fehler', tx('<p>Es konnte kein Rätsel erstellt werden. Klicke auf «Neue Rätsel».</p>'));
      return;
    }
    meldung('', '');
    blatt.innerHTML = (o.titelAn ? '<h2>' + esc(titel) + '</h2>' : '') + (o.anleitungAn ? '<p class="em-anleitung">' + anleitung() + '</p>' : '') +
      '<div class="' + klasse + '">' + raetsel.map(function(r, i){ return raetselHtml(r, i, false); }).join('') + '</div>' + codeHtml(false);
    loes.innerHTML = tx('<h2>Lösung') + (o.titelAn ? ' – ' + esc(titel) : '') + '</h2><div class="' + klasse + '">' + raetsel.map(function(r, i){ return raetselHtml(r, i, true); }).join('') + '</div>' + codeHtml(true);
    $('#emZeigeLoesung').setAttribute('aria-pressed', 'false');
    pruefenVerbinden();
  }

  /* ---------- Am Bildschirm lösen: Ergebnis und Werte eintippen, richtige werden grün ---------- */
  function pruefenVerbinden(){
    [].forEach.call($('#emBlatt').querySelectorAll('.em-raetsel'), function(sec){
      var r = raetsel[+sec.dataset.i], status = sec.querySelector('.em-status');
      function zahl(inp){ var t = inp.value.replace(/\D/g, ''); if (t !== inp.value) inp.value = t; return t === '' ? null : +t; }
      [].forEach.call(sec.querySelectorAll('.em-wertfeld'), function(inp){
        inp.addEventListener('input', function(){ var v = zahl(inp); inp.parentNode.classList.toggle('richtig', v === r.werte[+inp.dataset.k]); inp.parentNode.classList.toggle('falsch', v !== null && v !== r.werte[+inp.dataset.k]); });
      });
      var a = sec.querySelector('.em-antwort');
      a.addEventListener('input', function(){
        var v = zahl(a), ok = v === r.schluss.r;
        a.parentNode.classList.toggle('richtig', ok); a.parentNode.classList.toggle('falsch', v !== null && !ok);
        var cz = $('#emBlatt').querySelector('.em-code-feld[data-i="' + sec.dataset.i + '"]');
        if (cz){ cz.querySelector('.em-code-z').textContent = ok ? r.schluss.r : ''; cz.classList.toggle('richtig', ok); }
        status.textContent = ok ? tx('🎉 Richtig!') : v !== null && String(v).length >= String(r.schluss.r).length ? tx('Noch nicht – prüfe deine Werte.') : '';
        status.classList.toggle('fertig', ok);
      });
    });
  }

  /* ---------- Werkzeuge ---------- */
  $('#emNeu').addEventListener('click', function(){ st.seed = Math.floor(Math.random() * 1e9) + 1; speichern(); erzeugen(); });
  $('#emZeigeLoesung').addEventListener('click', function(){
    var an = this.getAttribute('aria-pressed') !== 'true'; this.setAttribute('aria-pressed', an ? 'true' : 'false'); $('#emBlatt').classList.toggle('zeige-loesung', an);
  });
  $('#emLeeren').addEventListener('click', function(){ zeichnen(); });
  function druckVorbereiten(){ document.body.classList.toggle('mit-loesung', !!st.opt.mitLoesung); }
  window.addEventListener('beforeprint', druckVorbereiten);
  Labor.pdfKnopf($('#emPdf'), function(){ return raetsel.length && { blaetter:[$('#emBlatt'), st.opt.mitLoesung && $('#emLoesung')], name:Labor.pdfName('Emoji-Rechnen', st.titel) }; },
    function(t){ meldung('fehler', '<p>' + esc(t) + '</p>'); });
  /* Digital lösen: die Hilfsfelder (falls auf dem Blatt), das Ergebnisfeld jedes Rätsels und beim Code die Code-Kästchen
     werden Eingabefelder – der Reihe nach: zuerst die Werte der Emojis, dann das Ergebnis. Ohne Hilfsfelder gibt es den
     Stift, damit man sich die Werte notieren kann. */
  Digital.knopf($('#emDigital'), function(){
    if (!raetsel.length) return null;
    var R = raetsel.slice(), ergebnisse = R.map(function(r){ return r.schluss.r; });
    return { blatt:$('#emBlatt'), art:'emoji-rechnen', titel:st.titel.trim() || tx('Emoji-Rechnen'),
      erfolg:mitCode() ? tx('Code:') + ' ' + ergebnisse.join('') : tx('Lösung:') + ' ' + ergebnisse.join(' · '), stift:!st.opt.hilfe,
      messen:function(kopie, rechteck){
        var felder = [];
        [].forEach.call(kopie.querySelectorAll('.em-raetsel'), function(sec){
          var r = R[+sec.dataset.i], a = sec.querySelector('.em-frage');
          if (!r) return;
          [].forEach.call(sec.querySelectorAll('.em-hfeld'), function(f, k){ felder.push({ r:rechteck(f), l:String(r.werte[k]) }); });
          if (a) felder.push({ r:rechteck(a), l:String(r.schluss.r) });
        });
        [].forEach.call(kopie.querySelectorAll('.em-code-feld'), function(f){ var r = R[+f.dataset.i]; if (r) felder.push({ r:rechteck(f), l:String(r.schluss.r) }); });
        return { felder:felder };
      } };
  }, function(t){ meldung('fehler', '<p>' + esc(t) + '</p>'); });
  var speicherOrt = null;
  if (Labor.imArtefakt()){ $('#emPdf').hidden = true; Labor.claude('downloads').then(function(d){ if (!d || aus) return; speicherOrt = d; $('#emHerunterladen').hidden = false; }); }
  function sauber(el){
    var k = el.cloneNode(true);
    k.removeAttribute('aria-hidden'); k.removeAttribute('hidden'); k.classList.remove('zeige-loesung');
    [].forEach.call(k.querySelectorAll('.nur-bildschirm, .em-loes'), function(n){ n.remove(); });
    [].forEach.call(k.querySelectorAll('.richtig, .falsch'), function(n){ n.classList.remove('richtig', 'falsch'); });
    return k;
  }
  $('#emHerunterladen').addEventListener('click', function(){
    if (!raetsel.length || !speicherOrt) return;
    var inhalt = sauber($('#emBlatt')).outerHTML;
    if (st.opt.mitLoesung){ var l = sauber($('#emLoesung')); l.classList.add('neue-seite'); inhalt += l.outerHTML; }
    speicherOrt.save({ filename:Labor.pdfName('Emoji-Rechnen', st.titel).replace(/\.pdf$/, '.html'), data:Labor.blattDatei(tx('Emoji-Rechnen'), inhalt, '.em-loesungsblatt{display:block}') }).catch(function(e){
      if (e && e.code === 'declined') return;
      meldung('warnung', tx('<p>Das Speichern hat nicht geklappt') + (e && e.message ? ' (' + esc(e.message) + ')' : '') + '.</p>');
    });
  });

  erzeugen();
  return function stopp(){ aus = true; if (timer) speichernJetzt(); window.removeEventListener('beforeprint', druckVorbereiten); document.body.classList.remove('mit-loesung'); };
}
})();
