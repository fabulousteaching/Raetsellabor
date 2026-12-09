/* Rätsellabor – Generator «Triomino» (früher «Trimino»; alte Links …/#trimino öffnen ihn weiterhin)
   Dreieckige Spielsteine, die so aneinandergelegt werden, dass aufeinandertreffende Seiten zusammenpassen
   (Aufgabe und Ergebnis, Wort und Übersetzung …). Je nach Form entsteht ein Dreieck, ein Stern oder ein Sechseck.

   Formen (Dreiecksgitter): Dreieck klein 9 Teile / 9 Paare · Stern 12 / 12 · Dreieck gross 16 / 18 · Sechseck 24 / 30.
   Inhalte: Rechnen (+ − · : in Zahlenräumen), Dezimalbrüche ↔ Dezimalzahlen, Stellenwerte (farbige Ziffer ↔ «4 Hundertstel»),
   Brüche in Worten ↔ Brüche, Englisch, Französisch und eigene Paare (Wortlisten zum Einfügen).
   Blatt: Schnittbogen (die Teile liegen in der Form, aber vertauscht und gedreht – so schneidet man entlang gemeinsamer
   Linien und verrät die Lösung nicht) und Lösungsblatt (die fertige Figur). */
(function(){
'use strict';
var tx = Labor.uebersetzer('triomino');

/* KERN-START */
var Kern = (function(){
  var R3 = Math.sqrt(3) / 2;
  function zufall(seed){
    var s = (Math.imul(seed >>> 0 || 1, 2654435761) ^ 0x5bd1e995) >>> 0 || 1;
    function n(){ s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }
    for (var i = 0; i < 8; i++) n();
    return n;
  }
  function mischen(a, rnd){ for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function zz(rnd, a, b){ return a + Math.floor(rnd() * (b - a + 1)); }

  /* ---------- Formen im Dreiecksgitter ----------
     Gitterpunkt (a, b) liegt bei x = a + b/2, y = −b·√3/2. Ein Dreieck ist eine Liste von drei Gitterpunkten
     (immer im gleichen Umlaufsinn), Kante k verbindet Ecke k mit Ecke k+1. */
  var FORMEN = {
    dreieck:{ name:'Dreieck klein', figur:'ein Dreieck', teile:9, paare:9 },
    stern:{ name:'Stern', figur:'ein Stern', teile:12, paare:12 },
    dreieckGross:{ name:'Dreieck gross', figur:'ein Dreieck', teile:16, paare:18 },
    sechseck:{ name:'Sechseck', figur:'ein Sechseck', teile:24, paare:30 }
  };
  function abstand(a, b){ return (Math.abs(a) + Math.abs(b) + Math.abs(a + b)) / 2; }   // Schritte vom Mittelpunkt
  function ecken(a, b, auf){ return auf ? [[a, b], [a + 1, b], [a, b + 1]] : [[a + 1, b], [a + 1, b + 1], [a, b + 1]]; }
  function dreiecke(form){
    var liste = [], a, b;
    if (form === 'dreieck' || form === 'dreieckGross'){
      var n = form === 'dreieck' ? 3 : 4;
      for (b = 0; b < n; b++) for (a = 0; a + b < n; a++){ liste.push(ecken(a, b, true)); if (a + b < n - 1) liste.push(ecken(a, b, false)); }
      return liste;
    }
    for (b = -3; b <= 3; b++) for (a = -3; a <= 3; a++) [true, false].forEach(function(auf){
      var e = ecken(a, b, auf), d = e.map(function(p){ return abstand(p[0], p[1]); }), max = Math.max.apply(null, d);
      var innen = d.filter(function(x){ return x <= 1; }).length;
      if (form === 'sechseck' ? max <= 2 : innen === 3 || (innen === 2 && max === 2)) liste.push(e);
    });
    return liste;
  }
  function punkt(p){ return [p[0] + p[1] / 2, -p[1] * R3]; }
  // gemeinsame Kanten (innen: zwei Dreiecke) und Randkanten (aussen); je [[dreieck, kante], …]
  function kanten(tris){
    var karte = {}, innen = [], aussen = [];
    tris.forEach(function(e, t){
      for (var k = 0; k < 3; k++){ var s = [String(e[k]), String(e[(k + 1) % 3])].sort().join('|'); (karte[s] = karte[s] || []).push([t, k]); }
    });
    Object.keys(karte).sort().forEach(function(s){ (karte[s].length === 2 ? innen : aussen).push(karte[s]); });
    return { innen:innen, aussen:aussen };
  }

  /* ---------- Paare auswählen ----------
     Ein Kandidat: { a, b, ka, kb } – a und b sind Inhalte ({ t:'3 + 4' } | { bruch:[3, 5] } | { zahl:'0.345', mark:3 }),
     ka und kb Schlüssel: Kein Schlüssel darf zweimal vorkommen, sonst passten zwei Teile an dieselbe Seite.
     quelle: Funktion (rnd, i) → Kandidat, oder Liste von Kandidaten. Ablenker: einzelne Hälften unbenutzter Kandidaten. */
  function auswahl(quelle, n, m, rnd){
    var paare = [], benutzt = {}, doppelt = false, ablenker = [];
    function frei(x){ return !benutzt[x.ka] && !benutzt[x.kb]; }
    function nimm(x){ benutzt[x.ka] = benutzt[x.kb] = true; }
    if (Array.isArray(quelle)){
      var liste = mischen(quelle.slice(), rnd);
      liste.forEach(function(x){ if (paare.length < n && frei(x)){ nimm(x); paare.push(x); } });
      liste.forEach(function(x){ if (ablenker.length < m && frei(x)){ nimm(x); ablenker.push(rnd() < 0.5 ? x.a : x.b); } });
      return { paare:mischen(paare, rnd), ablenker:ablenker, doppelt:false, fehlen:n - paare.length };
    }
    for (var i = 0; i < n; i++){
      var ok = null, v, x;
      for (v = 0; v < 800 && !ok; v++){ x = quelle(rnd, i); if (x && frei(x)) ok = x; }
      if (!ok){ for (v = 0; v < 400 && !ok; v++){ x = quelle(rnd, i); if (x && !benutzt[x.ka]) ok = x; } if (ok) doppelt = true; }
      if (!ok) break;
      nimm(ok); paare.push(ok);
    }
    for (var j = 0, w = 0; j < m && w < 3000; w++){ var z = quelle(rnd, j); if (z && frei(z)){ nimm(z); ablenker.push(rnd() < 0.5 ? z.a : z.b); j++; } }
    return { paare:mischen(paare, rnd), ablenker:ablenker, doppelt:doppelt, fehlen:n - paare.length };
  }

  /* ---------- Rechnen ---------- */
  function faktoren(zr, rnd){
    if (zr === 10){ var a = zz(rnd, 1, 5); return [a, zz(rnd, 1, Math.floor(10 / a))]; }
    if (zr === 20){ var a2 = zz(rnd, 2, 10); return [a2, zz(rnd, 1, Math.floor(20 / a2))]; }
    if (zr === 100) return [zz(rnd, 2, 10), zz(rnd, 2, 10)];
    var a3 = zz(rnd, 2, 9); return rnd() < 0.45 ? [a3, zz(rnd, 2, 9) * 10] : [a3, zz(rnd, 11, Math.floor(1000 / a3))];
  }
  function aufgabe(op, zr, rnd){
    var a, b, s;
    if (op === 'plus'){
      if (zr <= 20){ s = zz(rnd, 2, zr); a = zz(rnd, 1, s - 1); }
      else if (zr === 100){ s = zz(rnd, 20, 100); a = zz(rnd, 5, s - 5); }
      else { s = zz(rnd, 150, 1000); a = zz(rnd, 30, s - 30); }
      return { term:a + ' + ' + (s - a), wert:s };
    }
    if (op === 'minus'){
      if (zr <= 20){ a = zz(rnd, 2, zr); b = zz(rnd, 1, a - 1); }
      else if (zr === 100){ a = zz(rnd, 20, 100); b = zz(rnd, 5, a - 2); }
      else { a = zz(rnd, 150, 1000); b = zz(rnd, 20, a - 10); }
      return { term:a + ' − ' + b, wert:a - b };
    }
    var f = faktoren(zr, rnd);
    if (op === 'geteilt' && zr === 100 && rnd() < 0.5){ f[1] = zz(rnd, 2, Math.floor(100 / f[0])); }   // auch 84 : 4 – sonst gibt es nur 9 verschiedene Ergebnisse
    if (op === 'mal') return { term:f[0] + ' · ' + f[1], wert:f[0] * f[1] };
    return { term:(f[0] * f[1]) + ' : ' + f[0], wert:f[1] };
  }
  function rechnen(ops, zr){
    ops = ops && ops.length ? ops : ['plus'];
    return function(rnd, i){
      var op = rnd() < 0.8 ? ops[i % ops.length] : ops[Math.floor(rnd() * ops.length)], x = aufgabe(op, zr, rnd);
      return { a:{ t:x.term }, b:{ t:String(x.wert) }, ka:'t' + x.term, kb:'w' + x.wert };
    };
  }

  /* ---------- Dezimalbrüche ↔ Dezimalzahlen ---------- */
  function dezimal(z, k, sep){ var s = String(z); while (s.length < k + 1) s = '0' + s; return s.slice(0, -k) + sep + s.slice(-k); }
  function dezimalbrueche(stufe, sep){
    var ks = stufe === 1 ? [1] : stufe === 2 ? [1, 2] : [1, 2, 3];
    return function(rnd){
      var k = ks[Math.floor(rnd() * ks.length)], N = Math.pow(10, k), z;
      do { z = k === 1 ? zz(rnd, 1, 49) : zz(rnd, 1, rnd() < 0.85 ? N - 1 : 2 * N - 1); } while (z % 10 === 0);
      return { a:{ bruch:[z, N] }, b:{ t:dezimal(z, k, sep) }, ka:'b' + z + '/' + N, kb:'d' + z / N };
    };
  }

  /* ---------- Stellenwerte: Zahl mit farbiger Ziffer ↔ «4 Hundertstel» ---------- */
  var SPR = typeof Labor !== 'undefined' && Labor.sprache ? Labor.sprache : 'de';
  // [Einzahl, Mehrzahl]
  var STELLEN = SPR === 'en' ? { '3':['thousand', 'thousands'], '2':['hundred', 'hundreds'], '1':['ten', 'tens'], '0':['one', 'ones'], '-1':['tenth', 'tenths'], '-2':['hundredth', 'hundredths'], '-3':['thousandth', 'thousandths'] }
    : SPR === 'it' ? { '3':['migliaio', 'migliaia'], '2':['centinaio', 'centinaia'], '1':['decina', 'decine'], '0':['unità', 'unità'], '-1':['decimo', 'decimi'], '-2':['centesimo', 'centesimi'], '-3':['millesimo', 'millesimi'] }
    : SPR === 'fr' ? { '3':['millier', 'milliers'], '2':['centaine', 'centaines'], '1':['dizaine', 'dizaines'], '0':['unité', 'unités'], '-1':['dixième', 'dixièmes'], '-2':['centième', 'centièmes'], '-3':['millième', 'millièmes'] }
    : { '3':['Tausender', 'Tausender'], '2':['Hunderter', 'Hunderter'], '1':['Zehner', 'Zehner'], '0':['Einer', 'Einer'], '-1':['Zehntel', 'Zehntel'], '-2':['Hundertstel', 'Hundertstel'], '-3':['Tausendstel', 'Tausendstel'] };
  function stellenwerte(art, sep){
    var plaetze = art === 'ganz' ? [0, 1, 2, 3] : art === 'dezimal' ? [0, -1, -2, -3] : [3, 2, 1, 0, -1, -2, -3];
    return function(rnd){
      var p = plaetze[Math.floor(rnd() * plaetze.length)], d = zz(rnd, 1, 9), vor, nach;
      if (art === 'ganz'){ vor = Math.max(p + 1, zz(rnd, 3, 4)); nach = 0; }
      else if (art === 'dezimal'){ vor = zz(rnd, 1, 2); nach = Math.max(-p, zz(rnd, 2, 3)); }
      else { vor = Math.max(p + 1, zz(rnd, 1, 4)); nach = Math.max(-p, zz(rnd, 0, 3)); }
      var ganz = '', bruch = '';
      for (var s = vor - 1; s >= -nach; s--){
        var z = s === p ? d : (s === vor - 1 && vor > 1) || (s === -nach && nach > 0) ? zz(rnd, 1, 9) : zz(rnd, 0, 9);
        if (s >= 0) ganz += z; else bruch += z;
      }
      var text = ganz + (nach ? sep + bruch : ''), mark = p >= 0 ? vor - 1 - p : vor - p;
      return { a:{ zahl:text, mark:mark }, b:{ t:d + ' ' + STELLEN[p][d === 1 ? 0 : 1] }, ka:'z' + text + '@' + mark, kb:'s' + d + '|' + p };
    };
  }

  /* ---------- Brüche in Worten ↔ Brüche ---------- */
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
  // Liste aller Brüche bis zum Nenner max; reichen die echten Brüche nicht für «bedarf», kommen unechte dazu (z. B. fünf Viertel)
  function brueche(max, bedarf){
    var liste = [], n, z;
    for (n = 2; n <= max; n++) for (z = 1; z < n; z++) liste.push([z, n]);
    if (liste.length < bedarf * 1.25) for (n = 2; n <= max; n++) for (z = n + 1; z < 2 * n; z++) liste.push([z, n]);
    return liste.map(function(b){ return { a:{ t:bruchWort(b[0], b[1]) }, b:{ bruch:b }, ka:'w' + b, kb:'b' + b }; });
  }

  /* ---------- Wortpaare (Englisch, Französisch, eigene) ----------
     Eine Zeile pro Paar, getrennt durch Tabulator, «;», «=», «:» oder « - ». Doppelte Wörter zählen nur einmal. */
  // Eine Zeile Text → [a, b] (b leer, wenn kein Trennzeichen da ist)
  function teilen(z){
    z = String(z || '').trim();
    var m = /\s*(?:\t|;|=|:|\s[-–—]\s)\s*/.exec(z);
    return m ? [z.slice(0, m.index).trim(), z.slice(m.index + m[0].length).trim()] : [z, ''];
  }
  // Liste [[a, b], …] → Paare; unvollständige Zeilen und doppelte Wörter werden gezählt, aber nicht verwendet
  function paareListe(liste){
    var paare = [], ohne = 0, doppelt = 0, gesehen = {};
    liste.forEach(function(x){
      var a = String(x[0] || '').trim(), b = String(x[1] || '').trim();
      if (!a && !b) return;
      if (!a || !b){ ohne++; return; }
      var ka = 'a' + a.toLowerCase(), kb = 'b' + b.toLowerCase();
      if (gesehen[ka] || gesehen[kb]){ doppelt++; return; }
      gesehen[ka] = gesehen[kb] = true;
      paare.push({ a:{ t:a }, b:{ t:b }, ka:ka, kb:kb });
    });
    return { paare:paare, ohne:ohne, doppelt:doppelt };
  }
  function wortpaare(text){ return paareListe(String(text || '').split(/\r?\n/).filter(function(z){ return z.trim(); }).map(teilen)); }

  /* ---------- Triomino bauen ----------
     → { tris, inhalt[t][k], plaetze: [{ teil, dreh }] (Schnittbogen), paare, aussen } */
  function belegen(form, paare, ablenker, rnd){
    var tris = dreiecke(form), k = kanten(tris), inhalt = tris.map(function(){ return [null, null, null]; });
    mischen(k.innen.slice(), rnd).forEach(function(kante, i){
      var p = paare[i]; if (!p) return;
      var tausch = rnd() < 0.5;
      inhalt[kante[0][0]][kante[0][1]] = tausch ? p.b : p.a;
      inhalt[kante[1][0]][kante[1][1]] = tausch ? p.a : p.b;
    });
    mischen(k.aussen.slice(), rnd).forEach(function(kante, i){ if (ablenker && i < ablenker.length) inhalt[kante[0][0]][kante[0][1]] = ablenker[i]; });
    // Schnittbogen: jedes Teil auf einen anderen Platz, gedreht (Kante k des Platzes zeigt Kante (k + dreh) % 3 des Teils)
    var reihe = tris.map(function(_, i){ return i; });
    for (var v = 0; v < 30; v++){ mischen(reihe, rnd); if (reihe.every(function(x, i){ return x !== i; })) break; }
    var plaetze = reihe.map(function(t){ return { teil:t, dreh:Math.floor(rnd() * 3) }; });
    return { tris:tris, inhalt:inhalt, plaetze:plaetze, innen:k.innen.length, aussen:k.aussen.length };
  }

  return { FORMEN:FORMEN, R3:R3, zufall:zufall, dreiecke:dreiecke, kanten:kanten, punkt:punkt, auswahl:auswahl,
    rechnen:rechnen, dezimalbrueche:dezimalbrueche, stellenwerte:stellenwerte, brueche:brueche, bruchWort:bruchWort, teilen:teilen, paareListe:paareListe, wortpaare:wortpaare, belegen:belegen };
})();
/* KERN-ENDE */

// zuerst das Fach; die Mathe-Themen erscheinen erst, wenn Mathe gewählt ist
var FAECHER = [['mathe', tx('Mathe')], ['englisch', tx('Englisch')], ['franzoesisch', tx('Französisch')], ['eigene', tx('Eigene Paare')]];
var MATHE = [['rechnen', tx('Rechnen')], ['dezimalbrueche', tx('Dezimalbrüche')], ['stellenwerte', tx('Stellenwerte')], ['brueche', tx('Brüche in Worten')]];
var SPRACHE = { englisch:[tx('Deutsch'), tx('Englisch'), tx('Hund = dog')], franzoesisch:[tx('Deutsch'), tx('Französisch'), tx('Hund = le chien')], eigene:[tx('Begriff'), tx('Partner'), tx('Hauptstadt der Schweiz = Bern')] };
var FARBEN = [['#F28C38', tx('Orange')], ['#C62828', tx('Rot')], ['#1E63C4', tx('Blau')], ['#2E7D32', tx('Grün')], ['#7B3FB5', tx('Lila')], ['#E3B505', tx('Gelb')], ['#9E9E9E', tx('Grau')]];
var MARKE = '#D32F2F';   // farbige Ziffer bei den Stellenwerten
var TINTE = '#1C1714';

function chips(name, liste){ return liste.map(function(x){ return '<label><input type="radio" name="' + name + '" value="' + x[0] + '"><span>' + x[1] + '</span></label>'; }).join(''); }
function formBild(form){
  var tris = Kern.dreiecke(form), pts = [];
  tris.forEach(function(t){ t.forEach(function(p){ pts.push(Kern.punkt(p)); }); });
  var x0 = Math.min.apply(null, pts.map(function(p){ return p[0]; })), x1 = Math.max.apply(null, pts.map(function(p){ return p[0]; }));
  var y0 = Math.min.apply(null, pts.map(function(p){ return p[1]; })), y1 = Math.max.apply(null, pts.map(function(p){ return p[1]; }));
  return '<svg viewBox="' + (x0 - 0.1).toFixed(2) + ' ' + (y0 - 0.1).toFixed(2) + ' ' + (x1 - x0 + 0.2).toFixed(2) + ' ' + (y1 - y0 + 0.2).toFixed(2) + '" aria-hidden="true">' +
    tris.map(function(t){ return '<path d="M' + t.map(function(p){ var q = Kern.punkt(p); return q[0].toFixed(3) + ' ' + q[1].toFixed(3); }).join('L') + 'Z"/>'; }).join('') + '</svg>';
}

var VORLAGE = '<div class="tr">' +
  tx('<header class="tr-kopf"><p class="augenbraue">Rätselgenerator</p><h1>Triomino</h1>') +
    tx('<p>Dreieckige Spielsteine: Aneinanderstossende Seiten müssen zusammenpassen, dann entsteht ein Dreieck, ein Stern oder ein Sechseck. Mit fertigen Mathe-Aufgaben oder deinen eigenen Wörtern.</p></header>') +
  tx('<div class="tr-layout"><section class="tr-eingabe" aria-label="Eingaben">') +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">1</span><div><h2>Form</h2></div></div>') +
      tx('<div class="tr-formen" role="radiogroup" aria-label="Form">') +
        Object.keys(Kern.FORMEN).map(function(k){ var f = Kern.FORMEN[k]; return '<label><input type="radio" name="trForm" value="' + k + '"><span>' + formBild(k) + '<b>' + tx(f.name) + '</b><small>' + tx('{t} Teile · {p} Paare', { t:f.teile, p:f.paare }) + '</small></span></label>'; }).join('') +
      '</div></div>' +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">2</span><div><h2>Inhalt</h2></div></div>') +
      tx('<p class="feld-label">Fach</p><div class="tr-chips" role="radiogroup" aria-label="Fach">') + chips('trFach', FAECHER) + '</div>' +
      '<div class="tr-teil" data-fach="mathe">' +
      tx('<p class="feld-label">Thema</p><div class="tr-chips" role="radiogroup" aria-label="Mathe-Thema">') + chips('trArt', MATHE) + '</div>' +
      '<div class="tr-unter" data-art="rechnen">' +
        tx('<p class="feld-label">Rechenarten</p><div class="tr-chips tr-mehr">') +
          [['plus', tx('Plus +')], ['minus', tx('Minus −')], ['mal', tx('Mal ·')], ['geteilt', tx('Geteilt :')]].map(function(x){ return '<label><input type="checkbox" name="trOp" value="' + x[0] + '"><span>' + x[1] + '</span></label>'; }).join('') + '</div>' +
        tx('<p class="feld-label">Zahlenraum</p><div class="tr-chips">') + chips('trZr', [['10', tx('bis 10')], ['20', tx('bis 20')], ['100', tx('bis 100')], ['1000', tx('bis 1000')]]) + '</div>' +
      '</div>' +
      '<div class="tr-unter" data-art="dezimalbrueche">' +
        tx('<p class="feld-label">Brüche</p><div class="tr-chips">') + chips('trDez', [['1', tx('Zehntel')], ['2', tx('bis Hundertstel')], ['3', tx('bis Tausendstel')]]) + '</div>' +
        tx('<p class="hinweis">z. B. 7/100 und 0.07</p>') +
      '</div>' +
      '<div class="tr-unter" data-art="stellenwerte">' +
        tx('<p class="feld-label">Zahlen</p><div class="tr-chips">') + chips('trStellen', [['dezimal', tx('Dezimalzahlen')], ['ganz', tx('Ganze Zahlen')], ['gemischt', tx('Gemischt')]]) + '</div>' +
        '<p class="hinweis">' + tx('Eine Ziffer ist farbig, z. B. {z} und «4 Hundertstel».', { z:'0.3<b style="color:' + MARKE + '">4</b>5' }) + '</p>' +
      '</div>' +
      '<div class="tr-unter" data-art="brueche">' +
        tx('<p class="feld-label">Nenner</p><div class="tr-chips">') + chips('trBruch', [['6', tx('bis Sechstel')], ['10', tx('bis Zehntel')], ['12', tx('bis Zwölftel')]]) + '</div>' +
        tx('<p class="hinweis">z. B. «drei Fünftel» und 3/5. Reichen die echten Brüche nicht, kommen unechte dazu (z. B. fünf Viertel).</p>') +
      '</div>' +
      '</div>' +
      '<div class="tr-teil" data-fach="englisch franzoesisch eigene">' +
        '<div class="tr-paarliste" id="trPaarliste">' + Paarliste.html() + '</div>' +
        '<div class="tr-zaehler" id="trZaehler" aria-live="polite"></div>' +
      '</div>' +
    '</div>' +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">3</span><div><h2>Gestaltung</h2></div></div>') +
      tx('<p class="feld-label">Aussenkanten</p><div class="tr-chips">') + chips('trRand', [['leer', tx('leer (leichter)')], ['ablenker', tx('mit Ablenkern (schwieriger)')]]) + '</div>' +
      '<p class="hinweis" id="trRandInfo"></p>' +
      tx('<p class="feld-label">Farbe der Ecken</p>') +
      tx('<div class="tr-farben" role="radiogroup" aria-label="Farbe der Ecken">') +
        FARBEN.map(function(f){ return '<label title="' + f[1] + '"><input type="radio" name="trFarbe" value="' + f[0] + '"><span style="background:' + f[0] + '"></span><b class="vh">' + f[1] + '</b></label>'; }).join('') + '</div>' +
      tx('<div class="opt-raster"><label for="trTitel">Titel auf dem Blatt</label><input type="text" id="trTitel" maxlength="60" autocomplete="off"></div>') +
    '</div>' +
  '</section>' +
  tx('<section class="tr-ausgabe" aria-label="Ergebnis">') +
    '<div id="trMeldung" aria-live="polite"></div>' +
    '<div class="tr-werkzeug">' +
      tx('<button type="button" class="btn klein" id="trNeu" title="Neue Aufgaben und neue Verteilung">Neu mischen</button>') +
      tx('<button type="button" class="btn klein" id="trZeigeLoesung" aria-pressed="false">Lösung zeigen</button>') +
      '<span class="abstand"></span>' +
      Labor.blattSchalterHtml() +
      tx('<label><input type="checkbox" id="trMitLoesung"> mit Lösungsblatt</label>') +
      tx('<button type="button" class="btn klein primary" id="trPdf">PDF herunterladen</button>') +
      tx('<button type="button" class="btn klein primary" id="trHerunterladen" hidden title="Als HTML-Datei speichern, öffnen und drucken">Arbeitsblatt herunterladen</button>') +
    '</div>' +
    '<article class="tr-blatt" id="trBlatt"></article>' +
    '<article class="tr-blatt tr-loesungsblatt" id="trLoesung" aria-hidden="true"></article>' +
    tx('<details class="tr-paare" id="trPaare"><summary>Verwendete Paare</summary><ol id="trPaarListe"></ol></details>') +
  '</section></div></div>';

var SYMBOL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M12 3 21 19H3z"/><path d="M7.5 11h9L12 19z"/></svg>';

Labor.registriere({
  id:'triomino',
  titel:'Triomino',
  kurz:'Dreieckige Legespiele mit Aufgaben und Lösungen',
  beschreibung:'Dreiecke, deren Seiten zusammenpassen müssen – am Schluss entsteht ein Dreieck, ein Stern oder ein Sechseck. Mit fertigen Mathe-Aufgaben oder eigenen Wörtern für Englisch und Französisch.',
  merkmale:['Vier Formen', 'Mathe fertig, Sprachen mit eigenen Wörtern', 'Mit Lösungsblatt'],
  symbol:SYMBOL,
  css:'raetsel/triomino/triomino.css',
  html:VORLAGE,
  start:starte
});

// alte Links …/#trimino → …/#triomino (läuft vor dem Labor, damit dieses gleich die richtige Seite zeigt)
function alterLink(){ if (location.hash === '#trimino') history.replaceState(null, '', location.pathname + location.search + '#triomino'); }
alterLink();
window.addEventListener('hashchange', alterLink);

/* ===== Bedienung ===== */
function starte(bereich){
  var $ = function(s){ return bereich.querySelector(s); }, esc = Labor.esc, aus = false;
  var TAB = 'triomino-eingaben', OPT = 'triomino-einstellungen';
  // Keine Vorauswahl: Form, Fach, Thema und seine Einstellung, Aussenkanten und Farbe wählt die Lehrperson selbst
  var STANDARD = { form:'', fach:'', matheArt:'', ops:['plus', 'minus'], zr:'', dez:'', stellen:'', bruch:'', rand:'', farbe:'',
    mitLoesung:true, titelAn:true, anleitungAn:true };
  // zeilen[art]: [{ a, b, auto }] – auto: welche Seite automatisch übersetzt wurde ('a', 'b' oder '')
  var st = { titel:'', zeilen:{ englisch:[], franzoesisch:[], eigene:[] }, seed:Math.floor(Math.random() * 1e9) + 1, opt:Object.assign({}, STANDARD) };
  try { var o = JSON.parse(localStorage.getItem(OPT)); if (o) Object.assign(st.opt, o); } catch(x){}
  delete st.opt.art;   // früher: Fach und Thema in einem Wert
  if (!Array.isArray(st.opt.ops) || !st.opt.ops.length) st.opt.ops = STANDARD.ops.slice();
  try {
    var e = JSON.parse(sessionStorage.getItem(TAB));
    if (e){
      st.titel = String(e.titel || ''); st.seed = +e.seed || st.seed;
      Object.keys(st.zeilen).forEach(function(k){
        if (e.zeilen && Array.isArray(e.zeilen[k])) st.zeilen[k] = Paarliste.aufraeumen(e.zeilen[k]);
        else if (e.woerter && e.woerter[k]) st.zeilen[k] = String(e.woerter[k]).split(/\r?\n/).filter(function(z){ return z.trim(); }).map(function(z){ var t = Kern.teilen(z); return { a:t[0], b:t[1], auto:'' }; });   // früher: Textfeld
      });
    }
  } catch(x){}
  var timer = 0;
  function speichernJetzt(){ clearTimeout(timer); timer = 0;
    try { sessionStorage.setItem(TAB, JSON.stringify({ titel:st.titel, zeilen:st.zeilen, seed:st.seed })); } catch(x){}
    try { localStorage.setItem(OPT, JSON.stringify(st.opt)); } catch(x){} }
  function speichern(){ clearTimeout(timer); timer = setTimeout(speichernJetzt, 200); }
  function meldung(art, html){ $('#trMeldung').innerHTML = html ? '<div class="meldung ' + art + '">' + html + '</div>' : ''; }
  function sprache(){ return !!SPRACHE[st.opt.fach]; }
  // Inhalt: das Mathe-Thema oder das Sprachfach; '' solange nichts gewählt ist
  function art(){ return st.opt.fach === 'mathe' ? st.opt.matheArt : sprache() ? st.opt.fach : ''; }

  /* ---------- Eingaben ---------- */
  // Ungültige oder alte gespeicherte Werte → '' (keine Wahl); kein Knopf ist vorgewählt
  function radios(name, k, nachher){
    var liste = bereich.querySelectorAll('input[name="' + name + '"]');
    if (![].some.call(liste, function(r){ return r.value === String(st.opt[k]); })) st.opt[k] = '';
    [].forEach.call(liste, function(r){
      r.checked = r.value === String(st.opt[k]);
      r.addEventListener('change', function(){ if (!r.checked) return; st.opt[k] = r.value; speichern(); if (nachher) nachher(); erzeugen(); });
    });
  }
  // zuerst das Fach; die Mathe-Themen erscheinen erst, wenn Mathe gewählt ist (das gewählte Thema bleibt beim Wechseln erhalten)
  radios('trFach', 'fach', artZeigen); radios('trArt', 'matheArt', artZeigen);
  radios('trForm', 'form'); radios('trZr', 'zr'); radios('trDez', 'dez'); radios('trStellen', 'stellen');
  radios('trBruch', 'bruch'); radios('trRand', 'rand'); radios('trFarbe', 'farbe');
  [].forEach.call(bereich.querySelectorAll('input[name="trOp"]'), function(c){
    c.checked = st.opt.ops.indexOf(c.value) >= 0;
    c.addEventListener('change', function(){
      var alle = [].filter.call(bereich.querySelectorAll('input[name="trOp"]'), function(x){ return x.checked; }).map(function(x){ return x.value; });
      if (!alle.length){ c.checked = true; return; }   // mindestens eine Rechenart
      st.opt.ops = alle; speichern(); erzeugen();
    });
  });
  $('#trTitel').value = st.titel;
  $('#trTitel').addEventListener('input', function(){ st.titel = this.value; speichern(); zeichnen(); });
  $('#trMitLoesung').checked = st.opt.mitLoesung;
  $('#trMitLoesung').addEventListener('change', function(){ st.opt.mitLoesung = this.checked; speichern(); });
  Labor.blattSchalter(bereich, st.opt, function(){ speichern(); zeichnen(); });
  var warte = 0;
  function baldErzeugen(){ clearTimeout(warte); warte = setTimeout(erzeugen, 250); }
  function artZeigen(){
    [].forEach.call(bereich.querySelectorAll('.tr-teil'), function(d){ d.hidden = d.dataset.fach.split(' ').indexOf(st.opt.fach) < 0; });
    [].forEach.call(bereich.querySelectorAll('.tr-unter'), function(d){ d.hidden = d.dataset.art !== st.opt.matheArt; });
    if (sprache()) paarliste.zeigen();
  }

  /* ---------- Wortpaare: Zeilen mit zwei Feldern (Baustein gemeinsam/paarliste.js, mit automatischer Übersetzung) ---------- */
  function zeilen(){ return st.zeilen[art()] || (st.zeilen[art()] = []); }
  function paare(){ return Kern.paareListe(zeilen().map(function(z){ return [z.a, z.b]; })); }
  var paarliste = Paarliste.starte($('#trPaarliste'), {
    liste:function(art){ return st.zeilen[art] || (st.zeilen[art] = []); },
    art:art,
    sprache:function(art){ return art === 'englisch' || art === 'franzoesisch' ? art : null; },
    kopf:function(){ return SPRACHE[st.opt.fach] || ['', '', '']; },
    hilfe:function(){ return tx('Links der Begriff, rechts das Gegenstück – zum Beispiel «Hauptstadt der Schweiz» und «Bern».'); },
    geaendert:function(){ speichern(); baldErzeugen(); },
    aus:function(){ return aus; }
  });

  /* ---------- Triomino erzeugen ---------- */
  var trimino = null, info = null;
  function form(){ return Kern.FORMEN[st.opt.form] || null; }
  function quelle(bedarf){
    var o = st.opt, a = art();
    if (a === 'rechnen') return Kern.rechnen(o.ops, +o.zr);
    if (a === 'dezimalbrueche') return Kern.dezimalbrueche(+o.dez, '.');
    if (a === 'stellenwerte') return Kern.stellenwerte(o.stellen, '.')   // Dezimalzahlen immer mit Punkt;
    if (a === 'brueche') return Kern.brueche(+o.bruch, bedarf);
    return paare().paare;
  }
  // Was fehlt noch, bevor ein Blatt entsteht? (von oben nach unten, wie links angeordnet) → Text für «Wähle links …» oder ''
  function fehltNoch(){
    var o = st.opt;
    if (!o.form) return tx('die Form');
    if (!o.fach) return tx('ein Fach');
    if (o.fach === 'mathe'){
      if (!o.matheArt) return tx('bei Mathe ein Thema');
      if (o.matheArt === 'rechnen' && !o.zr) return tx('den Zahlenraum');
      if (o.matheArt === 'dezimalbrueche' && !o.dez) return tx('die Brüche');
      if (o.matheArt === 'stellenwerte' && !o.stellen) return tx('die Art der Zahlen');
      if (o.matheArt === 'brueche' && !o.bruch) return tx('den grössten Nenner');
    }
    if (!o.rand) return tx('die Aussenkanten');
    if (!o.farbe) return tx('die Farbe der Ecken');
    return '';
  }
  function zaehlerZeigen(){
    if (!sprache()) return;
    var w = paare(), n = w.paare.length, f = form(), fehlt = f ? f.paare - n : 0;
    // ohne gewählte Form: nur die Anzahl Paare (und unten, wie viele jede Form braucht)
    var h = '<p class="tr-zaehler-haupt' + (f ? (fehlt > 0 ? ' fehlt' : ' ok') : '') + '">' + (n === 1 ? tx('{n} Paar eingegeben', { n:'<b>1</b>' }) : tx('{n} Paare eingegeben', { n:'<b>' + n + '</b>' })) +
      (f ? ' · ' + tx('{name} braucht {n}', { name:esc(tx(f.name)), n:'<b>' + f.paare + '</b>' }) + (fehlt > 0 ? tx(' – es fehlen noch {n}.', { n:'<b>' + fehlt + '</b>' }) : ' ✓') : '') + '</p>';
    h += '<p class="tr-zaehler-formen">' + Object.keys(Kern.FORMEN).map(function(k){ var x = Kern.FORMEN[k]; return '<span class="' + (n >= x.paare ? 'ok' : '') + '">' + esc(tx(x.name)) + ': ' + x.paare + '</span>'; }).join('') + '</p>';
    if (fehlt < 0) h += '<p>' + tx('{a} Paare mehr als nötig: Es werden zufällig {b} ausgewählt', { a:-fehlt, b:f.paare }) + (st.opt.rand === 'ablenker' ? tx(', übrige Wörter dienen als Ablenker an den Aussenkanten.') : '.') + '</p>';
    var wartend = zeilen().filter(function(z){ return z.laedt; }).length;
    if (w.ohne > wartend) h += '<p class="warnung">' + (w.ohne - wartend > 1 ? tx('{n} Zeilen haben erst ein Wort – sie zählen, sobald beide Felder ausgefüllt sind.', { n:w.ohne - wartend }) : tx('1 Zeile hat erst ein Wort – sie zählt, sobald beide Felder ausgefüllt sind.')) + '</p>';
    if (w.doppelt) h += '<p class="warnung">' + (w.doppelt > 1 ? tx('{n} doppelte Wörter nicht verwendet (sonst passten zwei Teile).', { n:w.doppelt }) : tx('1 doppeltes Wort nicht verwendet (sonst passten zwei Teile).')) + '</p>';
    $('#trZaehler').innerHTML = h;
  }
  // kein Blatt: leeren, Knöpfe sperren (Neu mischen nur, wenn eine Wahl fehlt)
  function leeren(auchNeu){
    trimino = null; info = null;
    $('#trBlatt').innerHTML = $('#trLoesung').innerHTML = $('#trPaarListe').innerHTML = '';
    $('#trBlatt').hidden = $('#trLoesung').hidden = $('#trPaare').hidden = true;
    ['#trZeigeLoesung', '#trPdf', '#trHerunterladen'].concat(auchNeu ? ['#trNeu'] : []).forEach(function(s){ $(s).disabled = true; });
  }
  function erzeugen(){
    if (aus) return;
    zaehlerZeigen();
    var fehlt = fehltNoch();
    if (fehlt){
      $('#trRandInfo').textContent = st.opt.rand === 'ablenker' ? tx('An den Aussenkanten stehen Aufgaben oder Lösungen, die nirgends passen.') : st.opt.rand === 'leer' ? tx('Randteile erkennt man an den leeren Seiten.') : '';
      leeren(true);
      meldung('info', '<p>' + tx('Wähle links {x}.', { x:fehlt }) + '</p>');
      return;
    }
    var f = form(), rnd = Kern.zufall(st.seed), tris = Kern.dreiecke(st.opt.form), k = Kern.kanten(tris);
    var ablenker = st.opt.rand === 'ablenker' ? k.aussen.length : 0;
    info = Kern.auswahl(quelle(f.paare + ablenker), f.paare, ablenker, rnd);
    $('#trRandInfo').textContent = st.opt.rand === 'ablenker' ? (sprache() && info.ablenker.length < k.aussen.length ? tx('Für Ablenker braucht es zusätzliche Wortpaare (bis {a}). Jetzt: {b}.', { a:k.aussen.length, b:info.ablenker.length }) : tx('An den Aussenkanten stehen Aufgaben oder Lösungen, die nirgends passen.')) : tx('Randteile erkennt man an den leeren Seiten.');
    $('#trNeu').disabled = false;
    if (info.fehlen > 0){
      var fehlen = info.fehlen;
      leeren(false);
      meldung(sprache() && !paare().paare.length ? 'info' : 'warnung', sprache()
        ? '<p>' + (st.opt.form === 'stern' ? tx('Für einen {name} braucht es {n} Paare', { name:esc(tx(f.name)), n:'<b>' + f.paare + '</b>' }) : tx('Für ein {name} braucht es {n} Paare', { name:esc(tx(f.name)), n:'<b>' + f.paare + '</b>' })) + (paare().paare.length ? tx(' – es fehlen noch {n}.', { n:fehlen }) : '. ' + tx('Gib links deine Wortpaare ein.')) + '</p>'
        : tx('<p>Mit diesen Einstellungen gibt es nicht genug verschiedene Aufgaben. Wähle einen grösseren Zahlenraum oder eine kleinere Form.</p>'));
      return;
    }
    meldung(info.doppelt ? 'warnung' : '', info.doppelt ? tx('<p>Nicht genug verschiedene Ergebnisse: Einige kommen mehrmals vor – dann passen manchmal mehrere Teile an dieselbe Seite. Ein grösserer Zahlenraum oder mehr Rechenarten helfen.</p>') : '');
    $('#trBlatt').hidden = $('#trPaare').hidden = false; $('#trLoesung').hidden = false;
    ['#trZeigeLoesung', '#trPdf', '#trHerunterladen'].forEach(function(s){ $(s).disabled = false; });
    trimino = Kern.belegen(st.opt.form, info.paare, info.ablenker, rnd);
    zeichnen();
  }

  /* ---------- Zeichnen ----------
     Ein Teil hat die Seitenlänge S = 100. Jeder Text steht parallel zu seiner Kante, die Oberseite zur Mitte des Teils;
     die Schriftgrösse passt sich der verfügbaren Länge an (gemessen mit der Blattschrift, Standard Andika). */
  var S = 100, H = S * Kern.R3, messer = document.createElement('canvas').getContext('2d');
  function breite(t, fett){ messer.font = (fett ? '700' : '400') + ' 100px ' + Labor.blattSchrift('buchstaben'); return messer.measureText(t).width / 100; }
  function textInhalt(x){
    // → { b: Breite je Schriftgrösse 1, h: Zeilen, svg(fs) }
    if (x.bruch){
      var w = Math.max(breite(String(x.bruch[0])), breite(String(x.bruch[1]))) + 0.35;
      return { b:w, h:2, svg:function(fs){ return '<text y="' + (-0.24 * fs).toFixed(2) + '">' + x.bruch[0] + '</text><path d="M' + (-w * fs / 2).toFixed(2) + ' 0H' + (w * fs / 2).toFixed(2) + '" stroke="' + TINTE + '" stroke-width="' + (fs * 0.075).toFixed(2) + '"/><text y="' + (0.94 * fs).toFixed(2) + '">' + x.bruch[1] + '</text>'; } };
    }
    if (x.zahl){
      var t = x.zahl, vor = t.slice(0, x.mark), m = t.charAt(x.mark), nach = t.slice(x.mark + 1);
      return { b:breite(vor) + breite(m, true) + breite(nach), h:1, svg:function(fs){ return '<text y="' + (0.34 * fs).toFixed(2) + '">' + esc(vor) + '<tspan font-weight="700" fill="' + MARKE + '">' + esc(m) + '</tspan>' + esc(nach) + '</text>'; } };
    }
    return { b:breite(x.t), h:1, svg:function(fs){ return '<text y="' + (0.34 * fs).toFixed(2) + '">' + esc(x.t) + '</text>'; } };
  }
  /* Platz für einen Text: Er liegt als Band (Dicke d·fs) im Abstand RAND von seiner Kante. In der 60°-Ecke darf er nicht
     in das Band der Nachbarkante (Ausdehnung Enb) ragen: Ein Punkt im Abstand u von der Ecke und y von der eigenen Kante
     hat von der Nachbarkante den Abstand 0.866·u − 0.5·y. Daraus die nutzbare Länge L. */
  var RAND = 3.5;
  function darstellungen(x){
    if (!x) return null;
    var ti = textInhalt(x), arten = [{ b:ti.b, d:ti.h === 2 ? 2 : 1, kappe:ti.h === 2 ? 10 : 12, svg:ti.svg }];
    if (x.t && x.t.indexOf(' ') > 0){   // lange Wörter mit Leerzeichen: auch zweizeilig versuchen
      var w = x.t.split(' '), best = null;
      for (var k = 1; k < w.length; k++){ var a = w.slice(0, k).join(' '), b = w.slice(k).join(' '), bb = Math.max(breite(a), breite(b)); if (!best || bb < best.bb) best = { a:a, b:b, bb:bb }; }
      arten.push({ b:best.bb, d:2.15, kappe:10, zwei:true, svg:function(fs){ return '<text y="' + (-0.22 * fs).toFixed(2) + '">' + esc(best.a) + '</text><text y="' + (0.9 * fs).toFixed(2) + '">' + esc(best.b) + '</text>'; } });
    }
    return arten;
  }
  function laenge(E, Enb){ return Math.min(S * (1 - E / H) - 16, S - 2 * (Enb + 0.5 * E) / 0.866 - 4); }
  /* die drei Texte eines Teils: gemeinsame, möglichst grosse Schrift; für jeden Text ein- oder zweizeilig,
     je nachdem, was die grössere Schrift erlaubt (alle Kombinationen, Grösse jeweils durch Halbieren gesucht) */
  function teilTexte(P, C, inhalte){
    var arten = inhalte.map(darstellungen), best = null;
    function geht(wahl, fs){
      var E = wahl.map(function(a){ return a ? RAND + a.d * fs : 0; });
      return wahl.every(function(a, k){ return !a || (fs <= a.kappe && a.b * fs <= laenge(E[k], Math.max(E[(k + 1) % 3], E[(k + 2) % 3]))); });
    }
    (function probieren(k, wahl){
      if (k === 3){
        var lo = 0, hi = 12;
        for (var i = 0; i < 18; i++){ var m = (lo + hi) / 2; if (geht(wahl, m)) lo = m; else hi = m; }
        var zwei = wahl.filter(function(a){ return a && a.zwei; }).length;
        if (!best || lo > best.fs * (1 + 0.06 * (zwei - best.zwei))) best = { fs:lo, wahl:wahl.slice(), zwei:zwei };
        return;
      }
      if (!arten[k]){ wahl[k] = null; probieren(k + 1, wahl); return; }
      arten[k].forEach(function(a){ wahl[k] = a; probieren(k + 1, wahl); });
    })(0, [null, null, null]);
    var fs = Math.max(3, best.fs), lage = best.wahl.map(function(a){ return a ? { fs:fs, abst:RAND + a.d * fs / 2, svg:a.svg } : null; });
    return lage.map(function(l, k){
      if (!l) return '';
      var A = P[k], B = P[(k + 1) % 3], M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], n = [C[0] - M[0], C[1] - M[1]], ln = Math.hypot(n[0], n[1]);
      n = [n[0] / ln, n[1] / ln];
      var winkel = Math.atan2(n[0], -n[1]) * 180 / Math.PI, Q = [M[0] + n[0] * l.abst, M[1] + n[1] * l.abst];   // Textrichtung (−n.y, n.x), Oberseite zur Mitte
      return '<g transform="translate(' + Q[0].toFixed(2) + ' ' + Q[1].toFixed(2) + ') rotate(' + winkel.toFixed(2) + ')" font-size="' + l.fs.toFixed(2) + '">' + l.svg(l.fs) + '</g>';
    }).join('');
  }
  function figurSvg(loesung){
    var t = trimino, farbe = st.opt.farbe, alle = [];
    var pos = t.tris.map(function(e){ return e.map(function(p){ var q = Kern.punkt(p); return [q[0] * S, q[1] * S]; }); });
    pos.forEach(function(p){ alle = alle.concat(p); });
    var x0 = Math.min.apply(null, alle.map(function(p){ return p[0]; })) - 3, x1 = Math.max.apply(null, alle.map(function(p){ return p[0]; })) + 3;
    var y0 = Math.min.apply(null, alle.map(function(p){ return p[1]; })) - 3, y1 = Math.max.apply(null, alle.map(function(p){ return p[1]; })) + 3;
    var ecken = '', linien = '', texte = '';
    pos.forEach(function(P, i){
      var platz = loesung ? { teil:i, dreh:0 } : t.plaetze[i], C = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3];
      for (var k = 0; k < 3; k++){
        var V = P[k], V1 = P[(k + 1) % 3], V2 = P[(k + 2) % 3], f = 0.12;
        ecken += 'M' + V[0].toFixed(2) + ' ' + V[1].toFixed(2) + 'L' + (V[0] + (V1[0] - V[0]) * f).toFixed(2) + ' ' + (V[1] + (V1[1] - V[1]) * f).toFixed(2) + 'L' + (V[0] + (V2[0] - V[0]) * f).toFixed(2) + ' ' + (V[1] + (V2[1] - V[1]) * f).toFixed(2) + 'Z';
      }
      texte += teilTexte(P, C, [0, 1, 2].map(function(k){ return t.inhalt[platz.teil][(k + platz.dreh) % 3]; }));
      linien += 'M' + P.map(function(p){ return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }).join('L') + 'Z';
    });
    return '<svg class="tr-figur" viewBox="' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' ' + (x1 - x0).toFixed(1) + ' ' + (y1 - y0).toFixed(1) + '" role="img" aria-label="' + esc(loesung ? tx('Triomino {name}, Lösung', { name:tx(form().name) }) : tx('Triomino {name}', { name:tx(form().name) })) + '">' +
      '<path d="' + ecken + '" fill="' + farbe + '"/>' +
      '<path d="' + linien + '" fill="none" ' + Labor.schnitt((x1 - x0) / (639 / Labor.PX_MM)) + ' stroke-linejoin="round"/>' +   // Figur füllt die Blattbreite (639 px)
      '<g style="font-family:var(--blatt-buchstaben)" fill="' + TINTE + '" text-anchor="middle">' + texte + '</g></svg>';
  }
  function titel(){ return st.titel.trim() || tx('Triomino'); }
  function zeichnen(){
    if (!trimino) return;
    var o = st.opt, f = form();
    $('#trBlatt').innerHTML = (o.titelAn ? '<h2>' + esc(titel()) + '</h2>' : '') +
      (o.anleitungAn ? '<p class="tr-anleitung">' + tx('Schneide die Dreiecke aus. Lege sie so aneinander, dass die Seiten zusammenpassen – es entsteht {figur}.', { figur:tx(f.figur) }) + '</p>' : '') +
      '<div class="tr-figur-rahmen tr-' + o.form + '">' + figurSvg(false) + '</div>';
    $('#trLoesung').innerHTML = (o.titelAn ? '<h2>' + esc(titel()) + ' ' + tx('– Lösung') + '</h2>' : tx('<p class="tr-anleitung"><b>Lösung</b></p>')) +
      '<div class="tr-figur-rahmen tr-' + o.form + '">' + figurSvg(true) + '</div>';
    $('#trPaarListe').innerHTML = info.paare.map(function(p){ return '<li>' + kurz(p.a) + ' <span aria-hidden="true">↔</span> ' + kurz(p.b) + '</li>'; }).join('') +
      (info.ablenker.length ? tx('<li class="tr-ablenker">Ablenker: ') + info.ablenker.map(kurz).join(' · ') + '</li>' : '');
    $('#trPaare').querySelector('summary').textContent = tx('Verwendete Paare ({n})', { n:info.paare.length });
  }
  function kurz(x){ return x.bruch ? '<span class="bruch" aria-label="' + tx('{a} durch {b}', { a:x.bruch[0], b:x.bruch[1] }) + '"><span>' + x.bruch[0] + '</span><span>' + x.bruch[1] + '</span></span>' : x.zahl ? esc(x.zahl.slice(0, x.mark)) + '<b style="color:' + MARKE + '">' + esc(x.zahl.charAt(x.mark)) + '</b>' + esc(x.zahl.slice(x.mark + 1)) : esc(x.t); }

  /* ---------- Werkzeuge, PDF ---------- */
  $('#trNeu').addEventListener('click', function(){ st.seed = Math.floor(Math.random() * 1e9) + 1; speichern(); erzeugen(); });
  $('#trZeigeLoesung').addEventListener('click', function(){
    var an = this.getAttribute('aria-pressed') !== 'true'; this.setAttribute('aria-pressed', an ? 'true' : 'false'); $('#trLoesung').classList.toggle('sichtbar', an);
    if (an) $('#trLoesung').scrollIntoView({ behavior:'smooth', block:'start' });
  });
  function druckVorbereiten(){ document.body.classList.toggle('mit-loesung', !!st.opt.mitLoesung); }
  window.addEventListener('beforeprint', druckVorbereiten);
  Labor.pdfKnopf($('#trPdf'), function(){ return trimino && { blaetter:[$('#trBlatt'), st.opt.mitLoesung && $('#trLoesung')], name:Labor.pdfName('Triomino', st.titel) }; },
    function(t){ meldung('fehler', '<p>' + esc(t) + '</p>'); });
  var speicherOrt = null;
  if (Labor.imArtefakt()){ $('#trPdf').hidden = true; Labor.claude('downloads').then(function(d){ if (!d || aus) return; speicherOrt = d; $('#trHerunterladen').hidden = false; }); }
  $('#trHerunterladen').addEventListener('click', function(){
    if (!trimino || !speicherOrt) return;
    var bl = [$('#trBlatt')].concat(st.opt.mitLoesung ? [$('#trLoesung')] : []);
    var inhalt = bl.map(function(b, i){ var k = b.cloneNode(true); k.removeAttribute('id'); k.removeAttribute('aria-hidden'); k.removeAttribute('hidden'); if (i) k.classList.add('neue-seite'); return k.outerHTML; }).join('');
    speicherOrt.save({ filename:Labor.pdfName('Triomino', st.titel).replace(/\.pdf$/, '.html'), data:Labor.blattDatei(tx('Triomino'), inhalt, '.tr-loesungsblatt{display:block}') }).catch(function(e){
      if (e && e.code === 'declined') return;
      meldung('warnung', '<p>' + tx('Das Speichern hat nicht geklappt') + (e && e.message ? ' (' + esc(e.message) + ')' : '') + '.</p>');
    });
  });

  artZeigen(); erzeugen();
  // Schriftbreiten erst mit geladener Schrift messen
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('400 20px Andika'), document.fonts.load('700 20px Andika')]).then(function(){ if (!aus && trimino) zeichnen(); }, function(){});
  return function stopp(){ aus = true; if (timer) speichernJetzt(); clearTimeout(warte); window.removeEventListener('beforeprint', druckVorbereiten); document.body.classList.remove('mit-loesung'); };
}
})();
