/* Rätsellabor – Generator «Drehscheiben»
   Konzentrische Scheiben zum Ausschneiden: Zahlen, Buchstaben oder ein Wort stehen im Kreis, mit dem Kopf nach aussen,
   und reichen über alle Ringe. Jede Scheibe trägt nur ihr Stück (ihren Ring) der Zeichen. Legt man die Scheiben der Grösse
   nach aufeinander (die grösste zuunterst, darüber der Deckel mit dem Drehpfeil) und dreht sie richtig, passen die
   Stücke zusammen und die Zeichen erscheinen. Auf Wunsch kommen Punkte als Ablenkung dazu.
   Die grösste Scheibe misst genau 12 cm. Die Kopiervorlage (A4, 703 × 1031 Pixel wie im PDF, 1 mm = 703/186 Pixel) zeigt
   die Scheiben in Originalgrösse, mit Abstand zum Rand und untereinander; am Bildschirm lassen sich die Ringe auch drehen.
   Lösungsblatt mit den zusammengesetzten Scheiben. */
(function(){
'use strict';
var tx = Labor.uebersetzer('drehscheiben');

/* KERN-START */
var Kern = (function(){
  var PXMM = 703 / 186, DURCHMESSER = 120;   // Pixel pro Millimeter auf dem Blatt; grösste Scheibe 12 cm
  function zufall(seed){
    var s = (Math.imul(seed >>> 0 || 1, 2654435761) ^ 0x5bd1e995) >>> 0 || 1;
    function n(){ s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }
    for (var i = 0; i < 8; i++) n();
    return n;
  }
  function mischen(a, rnd){ for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function norm(w){ w %= 360; return w < 0 ? w + 360 : w; }
  function abstand(a, b){ var d = Math.abs(norm(a) - norm(b)); return Math.min(d, 360 - d); }   // Winkelabstand in Grad (0 … 180)
  var ZIFFERN = '0123456789'.split(''), BUCHSTABEN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  var SPR = typeof Labor !== 'undefined' && Labor.sprache ? Labor.sprache : 'de';
  // Zufallswörter und -sätze in der Sprache der Seite
  var WOERTER = (SPR === 'en' ? 'DOG CAT MOUSE SUN FLOWER APPLE TREE HOUSE STAR CLOUD RAIN BIRD PIRATE DRAGON SCHOOL FRIEND MAGIC PEAR TIGER ISLAND'
    : SPR === 'it' ? 'CANE GATTO TOPO SOLE FIORE MELA ALBERO CASA STELLA NUVOLA PIOGGIA UCCELLO PIRATA DRAGO SCUOLA AMICO MAGIA PERA TIGRE ISOLA'
    : SPR === 'fr' ? 'CHIEN CHAT SOURIS SOLEIL FLEUR POMME ARBRE MAISON ETOILE NUAGE PLUIE OISEAU PIRATE DRAGON ECOLE AMI MAGIE POIRE TIGRE ILE'
    : 'HUND KATZE MAUS SONNE BLUME APFEL BAUM HAUS STERN WOLKE REGEN VOGEL PIRAT DRACHE SCHULE FREUND ZAUBER BIRNE TIGER INSEL').split(' ');
  // Auf dem Kopf (unten auf der Scheibe) sieht 6 wie 9 aus und M wie W – zufällig gewählt kommt nur eines davon
  var GEGENSTUECK = { 6:'9', 9:'6', M:'W', W:'M' };

  // Eingabe → Zeichen: Ziffern und Grossbuchstaben (auch Ä, Ö, Ü); Leerzeichen, Kommas usw. fallen weg, ß wird zu SS
  function gross(text){
    return String(text || '').normalize('NFC').replace(/ß/g, 'SS').toUpperCase().replace(/Œ/g, 'OE').replace(/Æ/g, 'AE')
      .replace(/[^0-9A-ZÄÖÜ ]/g, function(c){ var o = c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return /^[A-Z]$/.test(o) ? o : c; });
  }
  function zeichen(text){ return gross(text).replace(/[^0-9A-ZÄÖÜ]/g, '').split(''); }
  // Eingabe → Wort: Buchstaben und Ziffern der Reihe nach; Leerzeichen bleiben als Lücke (' ') zwischen zwei Wörtern
  function wort(text){ return gross(text).replace(/[^0-9A-ZÄÖÜ ]/g, '').replace(/\s+/g, ' ').trim().split(''); }
  var SAETZE = SPR === 'en' ? ['I can solve the puzzle.', 'Today is a lovely day.', 'Reading is fun.', 'We are going to the forest.',
      'The dog is playing in the garden.', 'Tomorrow the sun will shine.', 'You are a puzzle pro!', 'The cat is sleeping on the sofa.']
    : SPR === 'it' ? ['So risolvere l’enigma.', 'Oggi è una bella giornata.', 'Leggere è divertente.', 'Andiamo nel bosco.',
      'Il cane gioca in giardino.', 'Domani splenderà il sole.', 'Sei un asso degli enigmi!', 'Il gatto dorme sul divano.']
    : SPR === 'fr' ? ['Je sais résoudre l’énigme.', 'Aujourd’hui, il fait beau.', 'Lire, c’est amusant.', 'Nous allons dans la forêt.',
      'Le chien joue dans le jardin.', 'Demain, le soleil brillera.', 'Tu es un as des énigmes !', 'Le chat dort sur le canapé.']
    : ['Ich kann das Rätsel lösen.', 'Heute ist ein schöner Tag.', 'Lesen macht Spass.', 'Wir gehen in den Wald.',
      'Der Hund spielt im Garten.', 'Morgen scheint die Sonne.', 'Du bist ein Rätselprofi!', 'Die Katze schläft auf dem Sofa.'];
  function zufallsSatz(rnd, ausser){ var l = SAETZE.filter(function(w){ return w !== ausser; }); return l[Math.floor(rnd() * l.length)]; }
  function zufallsWort(rnd, ausser){ var l = WOERTER.filter(function(w){ return w !== ausser; }); return l[Math.floor(rnd() * l.length)]; }
  // n verschiedene zufällige Ziffern oder Buchstaben; «schon» bleibt vorne erhalten
  function zufallsZeichen(art, n, rnd, schon){
    var aus = (schon || []).slice(0, n);
    mischen((art === 'buchstaben' ? BUCHSTABEN : ZIFFERN).slice(), rnd).forEach(function(c){
      if (aus.length < n && aus.indexOf(c) < 0 && aus.indexOf(GEGENSTUECK[c]) < 0) aus.push(c);
    });
    return aus;
  }
  function gegenstuecke(liste){ return liste.filter(function(c, i){ return GEGENSTUECK[c] && liste.indexOf(GEGENSTUECK[c]) > i; }).map(function(c){ return c + '/' + GEGENSTUECK[c]; }); }

  /* Plan der Scheiben. o: { zeichen:[…] (beim Wort mit ' ' für Lücken), wort (true: Buchstaben nebeneinander als Wort),
     breite(c) → Breite/Höhe des Zeichens (mit Strich), ringe (Anzahl Scheiben mit Zeichen), punkte (true/false), seed }.
     Alle Längen in Pixeln.
     → { R, ga, gb (Zeichen reichen radial von ga bis gb), h, rm, r:[Deckel, Scheibe 1 (innen) … Scheibe n (aussen)],
         winkel (Mitte jedes Zeichens, Grad im Uhrzeigersinn ab oben), papier / schirm (Drehung jeder Scheibe),
         punkte[k]:[{ w, r }], ueber (Überlappung unter der nächstkleineren Scheibe) } */
  /* Satz: waagrechte Zeilen von oben nach unten, um den Deckel in der Mitte herum. breiten: Breite jedes Worts bei
     Schriftgrösse 100 (mit Strich), leer: Breite eines Leerzeichens bei 100. Die Wörter bleiben in ihrer Reihenfolge
     (Zeile für Zeile, links nach rechts) und haben die gewählte Grösse (groessen: Faktor je Wort, 1 = normal), aber jede
     Anordnung (rnd, «Neu anordnen») ist etwas anders:
     - die Abstände zwischen den Wörtern (80–160 % eines Leerzeichens) und zwischen den Zeilen wechseln,
     - eine Zeile wird nur zu 62–100 % gefüllt (andere Umbrüche), steht irgendwo in ihrer Breite, und kleinere Wörter
       sitzen in ihrer Zeile etwas höher oder tiefer,
     - der ganze Text liegt etwas höher oder tiefer.
     Jede Zeile reicht so weit, wie der Kreis «aussen» an ihrer engsten Stelle breit ist; wo sie am Deckel («kappe»)
     vorbeiführt, hat sie einen linken und einen rechten Teil. Gesucht wird die grösste Grundschrift f, bei der alles passt.
     → { f, zeilen:[{ y, teile:[{ woerter:[{ i, x (Anfang), y (Mitte), f (Schriftgrösse) }] }] }] } (Mitte der Scheibe = 0, 0) */
  function satzSetzen(breiten, leer, aussen, kappe, rnd, groessen, gesamt){
    var n = breiten.length, gross = breiten.map(function(_, i){ return groessen && groessen[i] > 0 ? groessen[i] : 1; });
    function liste(anzahl, von, bis){ var l = []; for (var i = 0; i < anzahl; i++) l.push(von === bis ? von : von + (bis - von) * rnd()); return l; }
    // Spielraum der Anordnung: neutral (alles mittig, ohne Zufall) oder zufällig («Neu anordnen»)
    function neutral(){ return { abst:liste(n, 1, 1), zitter:liste(n, 0, 0), fuell:liste(80, 1, 1), lage:liste(160, 0.5, 0.5), luft:liste(80, 0.5, 0.5), versatz:0 }; }
    function zufaellig(){ return { abst:liste(n, 0.8, 1.6), zitter:liste(n, -1, 1), fuell:liste(80, 0.62, 1), lage:liste(160, 0.12, 0.88), luft:liste(80, 0, 1), versatz:(rnd() - 0.5) * 0.8 }; }
    function segmente(oben, unten){
      var weit = Math.max(Math.abs(oben), Math.abs(unten));
      if (weit >= aussen) return [];
      var xr = Math.sqrt(aussen * aussen - weit * weit), nah = oben <= 0 && unten >= 0 ? 0 : Math.min(Math.abs(oben), Math.abs(unten));
      var xk = nah < kappe ? Math.sqrt(kappe * kappe - nah * nah) : 0;
      return xk ? (xk < xr ? [[-xr, -xk], [xk, xr]] : []) : [[-xr, xr]];
    }
    // Wörter der Reihe nach in die Teile einer Zeile → je Teil [{ i, x (ab Teilanfang), b }] oder null
    function verteilen(f, woerter, segs, z, S){
      var teile = segs.map(function(){ return []; }), s = 0, w = 0;
      for (var a = 0; a < woerter.length; a++){
        var i = woerter[a], b = breiten[i] * f * gross[i] / 100, gesetzt = false;
        while (s < segs.length && !gesetzt){
          var platz = segs[s][1] - segs[s][0], luecke = teile[s].length ? leer * f / 100 * S.abst[i] : 0;
          if (w + luecke + b <= (teile[s].length ? platz * S.fuell[z % 80] : platz)){ teile[s].push({ i:i, x:w + luecke, b:b }); w += luecke + b; gesetzt = true; }
          else { s++; w = 0; }
        }
        if (!gesetzt) return null;
      }
      return teile;
    }
    function setzen(f, y0, S){
      var zeilen = [], wi = 0, y = y0, z = 0, schritte = 0;
      while (wi < n){
        if (y >= aussen || ++schritte > 600) return null;
        var gewaehlt = [], hoch = 0, beste = null;
        for (var k = wi; k < n; k++){
          var h2 = Math.max(hoch, f * gross[k]), H = h2 * 1.12, segs = segmente(y, y + H), p = segs.length ? verteilen(f, gewaehlt.concat([k]), segs, z, S) : null;
          if (!p) break;
          gewaehlt.push(k); hoch = h2; beste = { p:p, segs:segs, H:H };
        }
        if (!gewaehlt.length){ y += 0.15 * f; continue; }   // hier ist es zu eng: etwas tiefer versuchen
        var zeile = { y:y + beste.H / 2, teile:[] };
        beste.p.forEach(function(t, s){
          if (!t.length) return;
          var seg = beste.segs[s], ende = t[t.length - 1].x + t[t.length - 1].b, x0 = seg[0] + (seg[1] - seg[0] - ende) * S.lage[(2 * z + s) % 160];
          zeile.teile.push({ woerter:t.map(function(e){
            var fi = f * gross[e.i];
            return { i:e.i, x:x0 + e.x, y:zeile.y + S.zitter[e.i] * (beste.H - fi) / 2 * 0.8, f:fi };
          }) });
        });
        zeilen.push(zeile); wi += gewaehlt.length; y += beste.H + 0.12 * f * S.luft[z % 80]; z++;
      }
      return { zeilen:zeilen, unten:y };
    }
    // Text senkrecht in die Mitte: Höhe schätzen, setzen, mit der wirklichen Höhe nochmals
    var summe = 0;
    for (var j = 0; j < n; j++) summe += breiten[j] * gross[j] + leer;
    function mittig(f, S){
      var T = Math.max(1, Math.ceil(summe * f / 100 / (1.5 * aussen))) * f * 1.25, gut = null;
      for (var it = 0; it < 6; it++){
        var y0 = -T / 2 + S.versatz * f, res = setzen(f, y0, S);
        if (res){ gut = res; var Tn = res.unten - y0; if (Math.abs(Tn - T) < 0.05 * f) break; T = Tn; }
        else T = T * 1.2 + f * 0.5;
      }
      return gut && gut.zeilen;
    }
    var beste = null;
    for (var f = Math.floor(aussen * 0.6); f >= 5 && !beste; f--){ var l = mittig(f, neutral()); if (l) beste = { f:f, zeilen:l }; }
    // Grösse aller Wörter (gesamt: 0.5–1 der grössten Schrift, die passt)
    if (beste && gesamt > 0 && gesamt < 1){ var fg = Math.max(5, Math.floor(beste.f * gesamt)), lg = mittig(fg, neutral()); if (lg) beste = { f:fg, zeilen:lg }; }
    if (!beste || !rnd) return beste;
    /* Abwandlung: immer dieselbe Grundschrift (90 % der grössten) – so bleiben die gewählten Grössen bei jedem
       «Neu anordnen» gleich, und es bleibt Platz, die Wörter zu verschieben. */
    var f2 = Math.max(5, Math.floor(beste.f * 0.9));
    for (var t = 0; t < 40; t++){ var l2 = mittig(f2, zufaellig()); if (l2) return { f:f2, zeilen:l2 }; }
    var l3 = mittig(f2, neutral());
    return l3 ? { f:f2, zeilen:l3 } : beste;
  }

  function planen(o){
    var rnd = zufall(o.seed), mm = PXMM, n = o.ringe, z = o.zeichen || [];
    var R = DURCHMESSER / 2 * mm, gb = R - 4 * mm, luecke = 2.5 * mm, ueber = 1.5 * mm, deckelMin = 14.5 * mm;
    // Wie breit (in Grad, halb) ein Zeichen samt halber Lücke am inneren Ende «innen» ist, wenn die Zeichen h hoch sind
    function halbWinkel(c, innen, h){ return Math.atan((o.breite(c) * h / 2 + luecke / 2) / innen) * 180 / Math.PI; }
    var ga, winkel, k, satz = null, r;
    if (o.satz){
      /* Satz: kleiner Deckel (12 mm Radius); die Zeilen bleiben 4 mm vom Rand. Die Ringe teilen den Bereich, den der Text
         wirklich belegt (bis zur äussersten Wortecke), gleichmässig – so trägt auch die grösste Scheibe genug davon. */
      var kap = 12 * mm, aussenText = kap + 6 * mm;
      satz = satzSetzen(o.satz.breiten, o.satz.leer, gb, kap + 2 * mm, rnd, o.satz.groessen, o.satz.gesamt);
      if (satz) satz.zeilen.forEach(function(z){ z.teile.forEach(function(t){ t.woerter.forEach(function(w){
        var x1 = w.x + o.satz.breiten[w.i] * w.f / 100, y1 = Math.abs(w.y) + 0.42 * w.f;
        aussenText = Math.max(aussenText, Math.hypot(Math.max(Math.abs(w.x), Math.abs(x1)), y1));
      }); }); });
      aussenText = Math.min(aussenText, gb);
      r = [kap];
      for (k = 1; k < n; k++) r.push(kap + (aussenText - kap) * k / n);
      r.push(R);
      ga = kap; winkel = [];
    } else if (o.wort){
      /* Wort: Die Buchstaben stehen nebeneinander (innen 2.5 mm Abstand) und lesen sich im Uhrzeigersinn. Zusammen
         nehmen sie höchstens 300° ein – die Lücke zeigt, wo das Wort beginnt. Die Buchstaben sind so gross wie möglich:
         das kleinste ga (Bisektion), bei dem das Wort noch in 300° passt. In der Lösung steht das Wort oben, je nach
         Anordnung («Neu anordnen») bis 20° daneben und mit etwas mehr oder weniger Abstand zwischen den Buchstaben. */
      var weiter = 1 + 0.8 * rnd(), dreh = (rnd() - 0.5) * 40;
      var halbW = function(c, innen, h){ return Math.atan((o.breite(c) * h / 2 + luecke * weiter / 2) / innen) * 180 / Math.PI; };
      var umfang = function(g){ var h = gb - g; return z.reduce(function(s, c){ return s + 2 * halbW(c, g, h); }, 0); };
      var lo = deckelMin, hi = gb - 6 * mm;
      if (umfang(lo) <= 300) ga = lo;
      else { for (var i = 0; i < 40; i++){ var mitte = (lo + hi) / 2; if (umfang(mitte) <= 300) hi = mitte; else lo = mitte; } ga = hi; }
      var hw = gb - ga, w = 0;
      winkel = z.map(function(c, j){ var b = halbW(c, ga, hw); if (j) w += b; var x = w; w += b; return x; });
      var mitteW = (winkel[0] + winkel[winkel.length - 1]) / 2;
      winkel = winkel.map(function(x){ return norm(x - mitteW + dreh); });
    } else {
      /* Einzelne Zeichen, rundum verteilt (gleichmässig mit ±10 % Spiel). Sie sollen so gross wie möglich sein, dürfen
         sich aber innen (wo es eng wird) nicht berühren: Der kleinste Winkel zwischen zwei Mitten ist 0.8 · 360°/m; am
         inneren Ende ga muss gelten (Breite/2 + Lücke) ≤ ga · tan(halber Winkel), Breite = alpha · (gb − ga). */
      var m = z.length, alpha = Math.max.apply(null, z.map(o.breite));
      var halb = Math.min(80, 180 / m * 0.8) * Math.PI / 180;
      ga = Math.max(deckelMin, (alpha * gb / 2 + luecke) / (Math.tan(halb) + alpha / 2));
      var schritt = 360 / m, start = rnd() * 360;
      winkel = z.map(function(_, j){ return norm(start + j * schritt + (rnd() * 2 - 1) * 0.1 * schritt); });
    }
    var h = gb - ga;
    if (!r && o.deckelTeil){
      /* Zahlen mit Drehpfeil: Auch der Deckel trägt ein Stück – den Fuss der Zeichen. So liegt der Pfeil erst richtig
         unter dem ersten Zeichen, wenn auch der Deckel passt. Die Höhe der Zeichen teilt sich auf Deckel und Ringe auf. */
      r = [ga + h / (n + 1)];
      for (k = 1; k < n; k++) r.push(ga + h * (k + 1) / (n + 1));
      r.push(R);
    }
    if (!r){
      r = [ga - ueber];   // der Deckel deckt die Mitte bis kurz vor die Zeichen
      for (k = 1; k < n; k++) r.push(ga + h * k / n);
      r.push(R);
    }
    function versatz(){ return r.slice(1).map(function(){ return Math.round(30 + rnd() * 300); }); }
    var papier = versatz(), schirm = versatz();
    schirm[n - 1] = 0;   // am Bildschirm: die äusserste Scheibe steht still, die anderen sind verdreht
    /* Punkte als Ablenkung: nie auf einem Zeichen (mit 1.2 mm Abstand zu seinem Rechteck) und gleichmässig verteilt –
       etwa einer pro 9 × 9 mm freier Fläche; jeder neue Punkt kommt von 25 zufälligen Stellen an die, die am weitesten
       von den Punkten derselben Scheibe entfernt ist. Die Lage bezieht sich auf die Scheibe selbst (wie die Zeichen). */
    var punkte = [], abst = 0.75 * mm + 1.2 * mm, rm = (ga + gb) / 2;
    function frei(px, py){
      if (satz) return !satz.zeilen.some(function(zl){ return zl.teile.some(function(t){ return t.woerter.some(function(w){
        var x1 = w.x + o.satz.breiten[w.i] * w.f / 100, hh = 0.45 * w.f;
        return px > w.x - abst && px < x1 + abst && py > w.y - hh - abst && py < w.y + hh + abst;
      }); }); });
      return !z.some(function(c, j){
        if (c === ' ') return false;
        var a = -winkel[j] * Math.PI / 180, qx = px * Math.cos(a) - py * Math.sin(a), qy = px * Math.sin(a) + py * Math.cos(a) + rm;
        return Math.abs(qx) < o.breite(c) * h / 2 + abst && Math.abs(qy) < h / 2 + abst;
      });
    }
    for (k = 1; k <= n; k++){
      var a0 = r[k - 1] + 1.4 * mm, a1 = r[k] - (k === n ? 2 : 1.4) * mm, liste = [];
      var stelle = function(){ var w = rnd() * 360, rr = Math.sqrt(a0 * a0 + rnd() * (a1 * a1 - a0 * a0)), b = w * Math.PI / 180; return { w:w, r:rr, x:rr * Math.sin(b), y:-rr * Math.cos(b) }; };
      if (o.punkte && a1 > a0){
        var treffer = 0;
        for (var j = 0; j < 200; j++){ var p0 = stelle(); if (frei(p0.x, p0.y)) treffer++; }
        var anzahl = Math.round(Math.PI * (a1 * a1 - a0 * a0) * treffer / 200 / Math.pow(9 * mm, 2));
        for (j = 0; j < anzahl; j++){
          var beste = null, weit = -1;
          for (var t = 0; t < 25; t++){
            var p = stelle();
            if (!frei(p.x, p.y)) continue;
            var d = liste.reduce(function(m, q){ return Math.min(m, Math.hypot(q.x - p.x, q.y - p.y)); }, Infinity);
            if (d > weit){ weit = d; beste = p; }
          }
          if (beste) liste.push(beste);
        }
      }
      punkte.push(liste.map(function(p){ return { w:p.w, r:p.r }; }));
    }
    return { mm:mm, R:R, ga:ga, gb:gb, h:h, rm:(ga + gb) / 2, r:r, ringe:n, ueber:ueber, winkel:winkel, zeichen:z.slice(),
      wort:!!o.wort, satz:satz, papier:papier, schirm:schirm, punkte:punkte, ringBreite:o.satz ? ((n > 1 ? r[n - 1] : R) - r[0]) / Math.max(1, n - 1) : h / (o.deckelTeil ? n + 1 : n), deckelTeil:!!o.deckelTeil && !o.satz };
  }

  /* Kreise auf Seiten verteilen. teile: [{ id, d }] (Durchmesser). Der grösste zuerst; jeder Kreis kommt an die oberste,
     dann linkeste Stelle (Raster von 4 Pixeln), wo er mit «luft» Abstand zu allen anderen Platz hat – so rutschen kleine
     Scheiben in die Ecken neben den grossen. Erst wenn auf keiner Seite Platz ist, beginnt eine neue. Am Schluss stehen
     die Kreise jeder Seite waagrecht und senkrecht in der Mitte.
     → { lage:[{ id, seite, x, y }] (Mittelpunkte), seiten }. hoehen: [Höhe Seite 1, Höhe weitere Seiten]. */
  function packen(teile, breite, hoehen, luft){
    var seiten = [], lage = [], S = 4;
    function stelle(s, r){
      for (var y = r; y <= s.hoehe - r + 1e-6; y += S){
        for (var x = r; x <= breite - r + 1e-6; x += S){
          var frei = true;
          for (var i = 0; i < s.kreise.length && frei; i++){ var c = s.kreise[i], dx = c.x - x, dy = c.y - y, m = c.r + r + luft; if (dx * dx + dy * dy < m * m) frei = false; }
          if (frei) return { x:x, y:y };
        }
      }
      return null;
    }
    teile.slice().sort(function(a, b){ return b.d - a.d; }).forEach(function(t){
      var r = t.d / 2, p = null, s = null;
      for (var i = 0; i < seiten.length && !p; i++){ p = stelle(seiten[i], r); if (p) s = seiten[i]; }
      if (!p){ s = { hoehe:seiten.length ? hoehen[1] : hoehen[0], kreise:[] }; seiten.push(s); p = stelle(s, r) || { x:breite / 2, y:r }; }
      s.kreise.push({ x:p.x, y:p.y, r:r });
      lage.push({ id:t.id, seite:seiten.indexOf(s), x:p.x, y:p.y });
    });
    seiten.forEach(function(s, si){   // in die Mitte der Seite
      var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      s.kreise.forEach(function(c){ x0 = Math.min(x0, c.x - c.r); x1 = Math.max(x1, c.x + c.r); y0 = Math.min(y0, c.y - c.r); y1 = Math.max(y1, c.y + c.r); });
      var dx = (breite - (x1 - x0)) / 2 - x0, dy = Math.max(0, (s.hoehe - (y1 - y0)) / 2) - y0;
      lage.forEach(function(l){ if (l.seite === si){ l.x += dx; l.y += dy; } });
    });
    return { lage:lage, seiten:seiten.length };
  }
  /* Gut zum Ausschneiden: zuerst mit dem kleinsten Abstand «klein» bestimmen, wie viele Seiten es braucht; dann den
     Abstand so weit vergrössern (höchstens «gross»), wie es mit gleich vielen Seiten noch geht. → wie packen, dazu luft */
  function verteilen(teile, breite, hoehen, klein, gross){
    var beste = packen(teile, breite, hoehen, klein), lo = klein, hi = gross;
    beste.luft = klein;
    for (var i = 0; i < 7; i++){
      var m = (lo + hi) / 2, v = packen(teile, breite, hoehen, m);
      if (v.seiten <= beste.seiten){ lo = m; v.luft = m; beste = v; } else hi = m;
    }
    return beste;
  }
  return { PXMM:PXMM, DURCHMESSER:DURCHMESSER, zufall:zufall, mischen:mischen, norm:norm, abstand:abstand, zeichen:zeichen, wort:wort,
    zufallsWort:zufallsWort, zufallsZeichen:zufallsZeichen, gegenstuecke:gegenstuecke, planen:planen, packen:packen, verteilen:verteilen,
    satzSetzen:satzSetzen, zufallsSatz:zufallsSatz, ZIFFERN:ZIFFERN, BUCHSTABEN:BUCHSTABEN, WOERTER:WOERTER };
})();
/* KERN-ENDE */

var TINTE = '#1C1714', GRAU = '#8A8079', PFEIL = '#0075BA';
var GROESSEN = [[0.75, 'klein'], [1, 'normal'], [1.3, 'gross'], [1.6, 'sehr gross']];   // Wortgrössen beim Satz (Faktor zur Grundschrift)
// «Bunt»: kräftige Farben, die auf weissem Papier gut sichtbar sind
var BUNT = ['#D7263D', '#1B6CA8', '#2E8B57', '#E4801C', '#7B3FA0', '#C2185B', '#00838F', '#9A7400'];
var SEITE_B = 703, SEITE_H = 1031, RAND = 30;   // Seite (Pixel) und Rand ringsum (8 mm; dazu kommen beim Drucken 12 mm)
var LUFT_KLEIN = 6 * Kern.PXMM, LUFT_GROSS = 25 * Kern.PXMM;   // Abstand zwischen den Kreisen: mindestens 6 mm, so viel wie möglich bis 25 mm
var STRICH = 0.05, STRICH_SATZ = 0.03;   // zusätzlicher Strich um die Zeichen (Anteil der Schriftgrösse) – macht sie kräftig wie Filzstift
function esc(t){ return Labor.esc(t); }
function chips(name, liste){ return liste.map(function(x){ return '<label><input type="radio" name="' + name + '" value="' + x[0] + '"><span>' + x[1] + '</span></label>'; }).join(''); }
function f1(x){ return (Math.round(x * 100) / 100).toString(); }

// Masse der Zeichen in der gewählten Schrift (fett, 100 Pixel): Abstand links/rechts vom Ursprung, über/unter der Grundlinie
var messer = document.createElement('canvas').getContext('2d');
function metrik(c){
  messer.font = '700 100px ' + Labor.blattSchrift('buchstaben');
  var m = messer.measureText(c);
  return { l:m.actualBoundingBoxLeft || 0, r:m.actualBoundingBoxRight || m.width, a:m.actualBoundingBoxAscent || 70, d:m.actualBoundingBoxDescent || 0 };
}

/* ---------- Zeichnen ----------
   Jede Scheibe wird um ihren Mittelpunkt (0, 0) gezeichnet. Die Zeichen stehen in einer Gruppe, die auf den Ring der
   Scheibe zugeschnitten ist (clipPath); so trägt jede Scheibe nur ihr Stück. Nach innen reicht das Stück 1.5 mm unter die
   nächstkleinere Scheibe, damit beim Ausschneiden keine weissen Lücken entstehen. */
function ringPfad(aussen, innen){
  function kreis(r){ return 'M' + f1(r) + ' 0A' + f1(r) + ' ' + f1(r) + ' 0 1 0 ' + f1(-r) + ' 0A' + f1(r) + ' ' + f1(r) + ' 0 1 0 ' + f1(r) + ' 0Z'; }
  return kreis(aussen) + (innen > 0 ? kreis(innen) : '');
}
function zeichenSvg(G, c, w, farbe){
  var m = G.metrik[c], s = G.f / 100;
  return '<text transform="rotate(' + f1(w) + ') translate(0 ' + f1(-G.P.rm) + ')" x="' + f1(-(m.r - m.l) / 2 * s) + '" y="' + f1((m.a - m.d) / 2 * s) + '"' +
    (farbe ? ' fill="' + farbe + '" stroke="' + farbe + '"' : '') + '>' + esc(c) + '</text>';
}
// Inhalt der Scheibe k (0 = Deckel mit dem Fuss der Zeichen, 1 = innerste … n = äusserste), ohne Drehung; id: eindeutiger Name für den Zuschnitt
function ringInhalt(G, k, id){
  var P = G.P, innen = k ? P.r[k - 1] - P.ueber : 0;
  var t = '<defs><clipPath id="' + id + '"><path clip-rule="evenodd" d="' + ringPfad(P.r[k] - 0.4, innen) + '"/></clipPath></defs>' +
    '<g clip-path="url(#' + id + ')"><g font-size="' + f1(G.f) + '" font-weight="700" fill="' + TINTE + '" stroke="' + TINTE + '" stroke-width="' + f1(G.f * (P.satz ? STRICH_SATZ : STRICH)) + '" stroke-linejoin="round" style="font-family:var(--blatt-buchstaben)">';
  if (P.satz) P.satz.zeilen.forEach(function(z){ z.teile.forEach(function(teil){ teil.woerter.forEach(function(w){
    var farbe = G.farben[w.i];
    t += '<text x="' + f1(w.x) + '" y="' + f1(w.y) + '" font-size="' + f1(w.f) + '" stroke-width="' + f1(w.f * STRICH_SATZ) + '" dominant-baseline="central"' + (farbe ? ' fill="' + farbe + '" stroke="' + farbe + '"' : '') + '>' + esc(G.woerter[w.i]) + '</text>';
  }); }); });
  else P.zeichen.forEach(function(c, j){ if (c !== ' ') t += zeichenSvg(G, c, P.winkel[j], G.farben[j]); });
  t += '</g></g>';
  var pr = 0.75 * P.mm;
  (P.punkte[k - 1] || []).forEach(function(p){ var a = p.w * Math.PI / 180; t += '<circle cx="' + f1(p.r * Math.sin(a)) + '" cy="' + f1(-p.r * Math.cos(a)) + '" r="' + f1(pr) + '" fill="' + TINTE + '"/>'; });
  return t;
}
function loch(P){
  var r = 2 * P.mm, k = 3.5 * P.mm;
  return '<circle r="' + f1(r) + '" fill="none" stroke="' + GRAU + '" stroke-width="0.8"/><path d="M' + f1(-k) + ' 0H' + f1(k) + 'M0 ' + f1(-k) + 'V' + f1(k) + '" stroke="' + GRAU + '" stroke-width="0.6"/>';
}
// Deckel: der kleinste Kreis zuoberst, auf Wunsch mit einem Drehpfeil (nur bei Zahlen). pfeil: false = keiner, sonst der
// Winkel, bei dem er beginnt – genau unter dem ersten Zeichen (so weiss man, wo man zu lesen beginnt); er läuft im Uhrzeigersinn.
// Mit Pfeil trägt der Deckel auch den Fuss der Zeichen (P.deckelTeil); der Pfeil bleibt innen, unter den Zeichen.
function deckel(G, rand, pfeil, id){
  var P = G.P, r0 = P.r[0], ra = (P.deckelTeil ? P.ga - P.ueber : r0) * 0.62, a0 = typeof pfeil === 'number' ? pfeil : -100, a1 = a0 + 235, L = Math.max(5, ra * 0.34);
  function pt(r, w){ var a = w * Math.PI / 180; return [r * Math.sin(a), -r * Math.cos(a)]; }
  var s = pt(ra, a0), e = pt(ra, a1), b = a1 * Math.PI / 180, rx = Math.cos(b), ty = Math.sin(b), nx = Math.sin(b), ny = -Math.cos(b);
  var spitze = [e[0] + rx * L, e[1] + ty * L], l = [e[0] + nx * L * 0.62, e[1] + ny * L * 0.62], q = [e[0] - nx * L * 0.62, e[1] - ny * L * 0.62];
  return '<circle r="' + f1(r0) + '" fill="#fff" ' + (rand ? 'stroke="' + rand + '" stroke-width="0.8"' : Labor.schnitt(P.mm)) + '/>' + (P.deckelTeil ? ringInhalt(G, 0, id) : '') + (pfeil === false ? '' :
    '<path d="M' + f1(s[0]) + ' ' + f1(s[1]) + 'A' + f1(ra) + ' ' + f1(ra) + ' 0 1 1 ' + f1(e[0]) + ' ' + f1(e[1]) + '" fill="none" stroke="' + PFEIL + '" stroke-width="' + f1(Math.max(1.6, ra / 0.62 * 0.05)) + '" stroke-linecap="round"/>' +
    '<path d="M' + f1(spitze[0]) + ' ' + f1(spitze[1]) + 'L' + f1(l[0]) + ' ' + f1(l[1]) + 'L' + f1(q[0]) + ' ' + f1(q[1]) + 'Z" fill="' + PFEIL + '"/>') + loch(P);
}
// Eine Scheibe zum Ausschneiden (Blatt): Schnittlinie, Stück, gestrichelt der Platz der nächstkleineren Scheibe, Mitte
function scheibeBlatt(G, k, id){
  var P = G.P, innen = P.r[k - 1];
  // Schnittlinie wie überall (grau, gestrichelt); der Platz der nächstkleineren Scheibe fein gepunktet, damit man ihn nicht für eine Schnittlinie hält
  return '<circle r="' + f1(P.r[k]) + '" fill="#fff" ' + Labor.schnitt(P.mm) + '/>' + ringInhalt(G, k, id) +
    '<circle r="' + f1(innen) + '" fill="none" stroke="#B5ADA6" stroke-width="0.8" stroke-linecap="round" stroke-dasharray="0.1 2.6"/>' + loch(P);
}
/* Zusammengesetzte Scheiben (Bildschirm und Lösungsblatt): von unten (äusserste) nach oben, jede um ihren Versatz gedreht.
   spiel: am Bildschirm drehbar (anwählbar mit der Tastatur). */
function stapelSvg(G, versatz, praefix, spiel){
  var P = G.P, n = P.ringe, R = P.R, t = '';
  for (var k = n; k >= 1; k--){
    var d = versatz[k - 1] || 0;
    t += '<g class="dr-ring" data-k="' + k + '"' + ' transform="rotate(' + f1(d) + ')"' + (spiel ? ' tabindex="0" role="slider" aria-label="' + tx('Scheibe {k} von unten drehen', { k:n - k + 1 }) + '" aria-valuemin="0" aria-valuemax="359" aria-valuenow="' + Math.round(Kern.norm(d)) + '"' : '') + '>' +
      '<circle class="dr-rand" r="' + f1(P.r[k]) + '" fill="#fff" stroke="#9C9089" stroke-width="0.8"/>' + ringInhalt(G, k, praefix + k) + '</g>';
  }
  t += '<g class="dr-deckel">' + deckel(G, '#9C9089', G.pfeil, praefix + '0') + '</g>';
  return '<svg class="dr-stapel" viewBox="' + f1(-R - 3) + ' ' + f1(-R - 3) + ' ' + f1(2 * R + 6) + ' ' + f1(2 * R + 6) + tx('" role="img" aria-label="Drehscheiben">') + t + '</svg>';
}

var VORLAGE = '<div class="dr">' +
  tx('<header class="dr-kopf-seite"><p class="augenbraue">Rätselgenerator</p><h1>Drehscheiben</h1>') +
    tx('<p>Konzentrische Scheiben zum Ausschneiden: Jede Scheibe trägt nur ein Stück der Zahlen, des Worts oder des Satzes. Wer die Scheiben richtig dreht, sieht die Zeichen.</p></header>') +
  tx('<div class="dr-layout"><section class="dr-eingabe" aria-label="Eingaben">') +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">1</span><div><h2>Zeichen</h2><p>Was soll auf den Scheiben erscheinen?</p></div></div>') +
      tx('<div class="dr-chips" role="radiogroup" aria-label="Art">') + chips('drArt', [['ziffern', tx('Zahlen')], ['wort', tx('Wort')], ['satz', tx('Satz')]]) + '</div>' +
      '<div id="drArtTeil">' +   // erst sichtbar, wenn Zahlen, Wort oder Satz gewählt ist
      tx('<label class="feld-label" for="drZeichen" id="drFeldName">Zeichen</label>') +
      '<div class="dr-zeichen-zeile"><input type="text" id="drZeichen" maxlength="40" autocomplete="off" spellcheck="false">' +
        tx('<button type="button" class="btn klein" id="drZufall" title="Andere zufällig wählen">Andere</button></div>') +
      tx('<div id="drAnzahlTeil"><p class="feld-label">Anzahl</p><div class="dr-chips dr-anzahl" role="radiogroup" aria-label="Anzahl Zeichen">') + chips('drAnzahl', [1, 2, 3, 4, 5, 6, 7, 8].map(function(n){ return [n, n]; })) + '</div>' +
        tx('<p class="hinweis">Du kannst die Zeichen auch selbst eintippen, z. B. «3 5 8» (höchstens 8). Sie stehen rundum verteilt. Mit «Anzahl» kommen zufällige dazu oder fallen weg.</p></div>') +
      tx('<p class="hinweis" id="drWortHinweis" hidden>Ein Wort mit bis zu 12 Buchstaben. Die Buchstaben stehen nebeneinander und lesen sich im Uhrzeigersinn.</p>') +
      tx('<p class="hinweis" id="drSatzHinweis" hidden>Ein Satz mit bis zu 80 Zeichen. Er steht in Zeilen von oben nach unten auf der Scheibe, so gross wie möglich.</p>') +
      '<div class="dr-zaehler" id="drZaehler" aria-live="polite"></div>' +
      tx('<p class="feld-label" id="drFarbenTitel">Farben</p><div class="dr-farben" id="drFarben"></div>') +
      tx('<div class="dr-farb-knoepfe"><button type="button" class="btn klein" id="drSchwarz">Alle schwarz</button><button type="button" class="btn klein" id="drBunt">Bunt</button><button type="button" class="btn klein" id="drGleich" hidden>Alle gleich gross</button></div>') +
      tx('<div class="dr-gesamt" id="drGesamtTeil" hidden><label class="feld-label" for="drGesamt">Grösse aller Wörter: <b id="drGesamtWert"></b></label><input type="range" id="drGesamt" min="50" max="100" step="5">') +
        tx('<p class="hinweis">Alle Wörter auf einmal kleiner oder grösser. 100 % ist so gross, wie es auf die Scheiben passt.</p></div>') +
      '</div>' +
    '</div>' +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">2</span><div><h2>Kreise</h2></div></div>') +
      tx('<p class="feld-label">Anzahl Kreise (mit Deckel)</p><div class="dr-chips" role="radiogroup" aria-label="Anzahl Kreise mit Deckel">') + chips('drRinge', [[2, tx('3 · leicht')], [3, '4'], [4, '5'], [5, tx('6 · schwer')]]) + '</div>' +
      tx('<label class="opt" id="drPfeilWahl"><input type="checkbox" id="drPfeil"><span>Drehpfeil auf dem Deckel – beginnt unter der ersten Zahl</span></label>') +
      tx('<label class="opt"><input type="checkbox" id="drPunkte"><span>Punkte als Ablenkung</span></label>') +
    '</div>' +
  '</section>' +
  tx('<section class="dr-ausgabe" aria-label="Ergebnis">') +
    '<div id="drMeldung" aria-live="polite"></div>' +
    '<div class="dr-werkzeug">' +
      tx('<button type="button" class="btn klein" id="drZeigeLoesung" aria-pressed="false">Lösung zeigen</button>') +
      tx('<button type="button" class="btn klein" id="drNeu" title="Gleicher Inhalt in gleicher Reihenfolge, etwas anders auf der Scheibe angeordnet">Neu anordnen</button>') +
      '<span class="abstand"></span>' + Labor.blattSchalterHtml() +
      tx('<label><input type="checkbox" id="drMitLoesung"> mit Lösungsblatt</label>') +
      tx('<button type="button" class="btn klein primary" id="drPdf">PDF herunterladen</button>') +
      tx('<button type="button" class="btn klein primary" id="drHerunterladen" hidden title="Als HTML-Datei speichern, öffnen und drucken">Arbeitsblatt herunterladen</button>') +
    '</div>' +
    '<div class="dr-inhalt" id="drInhalt">' +
      tx('<div class="dr-spiel karte" id="drSpiel"><div class="dr-spiel-kopf"><h2>Ausprobieren</h2><p id="drSpielText">Drehe die Scheiben mit der Maus oder dem Finger, bis die Zeichen erscheinen.</p></div>') +
        '<div class="dr-spielfeld" id="drSpielfeld"></div></div>' +
      '<p class="dr-seiten-info" id="drSeitenInfo"></p>' +
      '<div class="dr-seiten" id="drSeiten"></div>' +
      '<div class="dr-loesungs-rahmen"><article class="dr-blatt dr-loesungsblatt" id="drLoesung" aria-hidden="true"></article></div>' +
    '</div>' +
  '</section></div></div>';

var SYMBOL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.6"/><path d="M12 2.5v4M17.5 12h4"/></svg>';

Labor.registriere({
  id:'drehscheiben',
  titel:'Drehscheiben',
  kurz:'Scheiben drehen, bis Zahlen, ein Wort oder ein Satz erscheinen',
  beschreibung:'Konzentrische Scheiben zum Ausschneiden: Jede Scheibe trägt nur ein Stück der Zeichen. Wer sie richtig dreht, sieht die Zahlen, das Wort oder den Satz. Auch am Bildschirm drehbar, mit Lösungsblatt.',
  merkmale:['Zahlen, ein Wort oder ein Satz', 'Grösster Kreis 12 cm', 'Am Bildschirm drehbar', 'Mit Lösungsblatt'],
  symbol:SYMBOL,
  css:'raetsel/drehscheiben/drehscheiben.css',
  html:VORLAGE,
  start:starte
});

/* ===== Bedienung ===== */
function starte(bereich){
  var $ = function(s){ return bereich.querySelector(s); }, aus = false;
  var TAB = 'drehscheiben-eingaben', OPT = 'drehscheiben-einstellungen';
  // ringe: Scheiben mit Zeichen (dazu kommt der Deckel → 3 bis 6 Kreise)
  // Keine Vorauswahl: Art, Anzahl und Kreise wählt die Lehrperson selbst; auch die Zeichen, das Wort und der Satz sind leer
  // («Andere» schlägt welche vor)
  var STANDARD = { art:'', anzahl:'', gesamt:100, ringe:'', pfeil:true, punkte:false, mitLoesung:true, titelAn:true, anleitungAn:true };
  // farben: je Stelle (Zeichen bzw. Buchstabe im Wort) eine Farbe; leer = schwarz
  // farbenSatz: je Wort des Satzes eine Farbe
  // groessenSatz: je Wort des Satzes die Grösse (Faktor, 1 = normal)
  var st = { zeichen:'', wortText:'', satzText:'', farben:[], farbenSatz:[], groessenSatz:[], seed:Math.floor(Math.random() * 1e9) + 1, opt:Object.assign({}, STANDARD) };
  try { var o = JSON.parse(localStorage.getItem(OPT)); if (o) Object.assign(st.opt, o); } catch(x){}
  function farbenLesen(l){ return Array.isArray(l) ? l.map(function(f){ return /^#[0-9a-f]{6}$/i.test(f) ? f : ''; }) : []; }
  try { var e = JSON.parse(sessionStorage.getItem(TAB)); if (e){ st.zeichen = String(e.zeichen || ''); st.wortText = String(e.wortText || ''); st.satzText = String(e.satzText || ''); st.seed = +e.seed || st.seed;
    st.farben = farbenLesen(e.farben); st.farbenSatz = farbenLesen(e.farbenSatz);
    if (Array.isArray(e.groessenSatz)) st.groessenSatz = e.groessenSatz.map(function(g){ return GROESSEN.some(function(x){ return x[0] === +g; }) ? +g : 1; }); } } catch(x){}
  // ungültige oder alte gespeicherte Werte → '' (keine Wahl); die Art «Buchstaben» gibt es nicht mehr («Wort» reicht)
  st.opt.ringe = [2, 3, 4, 5].indexOf(+st.opt.ringe) >= 0 ? +st.opt.ringe : '';
  st.opt.anzahl = +st.opt.anzahl >= 1 && +st.opt.anzahl <= 8 ? +st.opt.anzahl : '';
  if (['ziffern', 'wort', 'satz'].indexOf(st.opt.art) < 0) st.opt.art = '';
  var timer = 0;
  function speichernJetzt(){ clearTimeout(timer); timer = 0;
    try { sessionStorage.setItem(TAB, JSON.stringify({ zeichen:st.zeichen, wortText:st.wortText, satzText:st.satzText, farben:st.farben, farbenSatz:st.farbenSatz, groessenSatz:st.groessenSatz, seed:st.seed })); } catch(x){}
    try { localStorage.setItem(OPT, JSON.stringify(st.opt)); } catch(x){} }
  function speichern(){ clearTimeout(timer); timer = setTimeout(speichernJetzt, 200); }
  function meldung(art, html){ $('#drMeldung').innerHTML = html ? '<div class="meldung ' + art + '">' + html + '</div>' : ''; }
  var warte = 0;
  function baldZeichnen(){ clearTimeout(warte); warte = setTimeout(zeichnen, 250); }

  /* ---------- Eingaben ---------- */
  // kein Knopf ist vorgewählt; Anzahl und Kreise sind Zahlen
  function radios(name, k, nachher){
    [].forEach.call(bereich.querySelectorAll('input[name="' + name + '"]'), function(r){
      r.checked = r.value === String(st.opt[k]);
      r.addEventListener('change', function(){ if (!r.checked) return; st.opt[k] = k === 'anzahl' || k === 'ringe' ? +r.value : r.value; speichern(); if (nachher) nachher(); zeichnen(); });
    });
  }
  function istWort(){ return st.opt.art === 'wort'; }
  function istSatz(){ return st.opt.art === 'satz'; }
  // Drehpfeil nur bei Zahlen: Dort muss man wissen, wo man zu lesen beginnt. Wort und Satz liest man ohnehin richtig.
  function mitPfeil(){ return !!st.opt.pfeil && st.opt.art === 'ziffern'; }
  function satzWoerter(){ return st.satzText.replace(/\s+/g, ' ').trim().slice(0, 80).split(' ').filter(Boolean); }
  function farbListe(){ return istSatz() ? st.farbenSatz : st.farben; }
  function liste(){ return Kern.zeichen(st.zeichen).slice(0, 8); }
  function feldSetzen(z){ st.zeichen = z.join(' '); $('#drZeichen').value = st.zeichen; speichern(); }
  function wortSetzen(w){ st.wortText = w; $('#drZeichen').value = w; speichern(); }
  // Die Anzahl zeigt, wie viele Zeichen im Feld stehen (mehr als 8: die ersten 8 zählen); leeres Feld → keine gewählt
  function anzahlZeigen(){
    var n = Math.min(8, Kern.zeichen(st.zeichen).length);
    [].forEach.call(bereich.querySelectorAll('input[name="drAnzahl"]'), function(r){ r.checked = +r.value === n; });
    if (n >= 1) st.opt.anzahl = n;
  }
  // Zahlen/Buchstaben: Anzahl zeigen; Wort: eigenes Feld (beide Eingaben bleiben erhalten, wenn man wechselt)
  function artZeigen(){
    var w = istWort(), sa = istSatz(), f = $('#drZeichen');
    $('#drArtTeil').hidden = !st.opt.art;
    $('#drAnzahlTeil').hidden = w || sa; $('#drWortHinweis').hidden = !w; $('#drSatzHinweis').hidden = !sa; $('#drGesamtTeil').hidden = !sa; $('#drGleich').hidden = !sa; $('#drPfeilWahl').hidden = st.opt.art !== 'ziffern';
    $('#drFeldName').textContent = w ? tx('Wort') : sa ? tx('Satz') : tx('Zeichen');
    f.maxLength = sa ? 80 : 40; f.classList.toggle('dr-satz-feld', sa);
    f.value = w ? st.wortText : sa ? st.satzText : st.zeichen;
    if (st.opt.art === 'ziffern') anzahlZeigen();
  }
  // Wechsel zu Zahlen: passende Zeichen von vorher bleiben; andere werden durch zufällige ersetzt (so viele, wie bei
  // «Anzahl» gewählt sind – ohne gewählte Anzahl bleibt das Feld leer)
  radios('drArt', 'art', function(){
    if (st.opt.art === 'ziffern'){
      var z = Kern.zeichen(st.zeichen);
      if (z.length && !z.every(function(c){ return /\d/.test(c); })) feldSetzen(Kern.zufallsZeichen('ziffern', st.opt.anzahl || 0, Kern.zufall(Date.now())));
    }
    artZeigen();
  });
  radios('drAnzahl', 'anzahl', function(){ feldSetzen(Kern.zufallsZeichen(st.opt.art, st.opt.anzahl, Kern.zufall(Date.now()), liste())); });
  radios('drRinge', 'ringe');
  artZeigen();
  $('#drZeichen').addEventListener('input', function(){ if (istWort()) st.wortText = this.value; else if (istSatz()) st.satzText = this.value; else { st.zeichen = this.value; anzahlZeigen(); } speichern(); baldZeichnen(); });
  // «Andere»: bei Zahlen so viele wie im Feld (bzw. bei «Anzahl» gewählt) – ohne beides ist der Knopf gesperrt
  function andereZahlen(){ return Math.min(8, Kern.zeichen(st.zeichen).length) || +st.opt.anzahl || 0; }
  $('#drZufall').addEventListener('click', function(){
    if (istWort()) wortSetzen(Kern.zufallsWort(Kern.zufall(Date.now()), Kern.wort(st.wortText).join('')));
    else if (istSatz()){ st.satzText = Kern.zufallsSatz(Kern.zufall(Date.now()), st.satzText.trim()); $('#drZeichen').value = st.satzText; speichern(); }
    else if (st.opt.art === 'ziffern' && andereZahlen()){ feldSetzen(Kern.zufallsZeichen('ziffern', andereZahlen(), Kern.zufall(Date.now()))); anzahlZeigen(); }
    zeichnen();
  });
  /* Farben: für jedes Zeichen ein Farbfeld. Neu aufgebaut wird die Reihe nur, wenn sich die Zeichen ändern – sonst
     würde ein offener Farbwähler beim Ziehen zugehen. */
  var farbSchluessel = null;
  // z: die Einheiten mit je einer Farbe – Zeichen (Zahlen, Buchstaben, Wort) oder beim Satz die Wörter
  function farbenZeigen(z){
    var schluessel = st.opt.art + '\u0002' + z.join('\u0001'), fl = farbListe();
    if (schluessel === farbSchluessel) return;
    farbSchluessel = schluessel;
    $('#drFarbenTitel').textContent = istSatz() ? tx('Farben und Grössen') : tx('Farben');
    $('#drFarben').classList.toggle('mit-groesse', istSatz());
    $('#drFarben').innerHTML = z.map(function(c, i){
      if (c === ' ') return '';
      var farbe = '<label class="dr-farbe" title="' + esc(tx('Farbe für «{c}»', { c:c })) + '"><input type="color" data-i="' + i + '" value="' + (fl[i] || TINTE) + '" aria-label="' + esc(istSatz() ? tx('Farbe für {c} (Wort {i})', { c:c, i:i + 1 }) : tx('Farbe für {c} (Stelle {i})', { c:c, i:i + 1 })) + '"><span style="color:' + (fl[i] || TINTE) + '">' + esc(c) + '</span></label>';
      if (!istSatz()) return farbe;
      var g = st.groessenSatz[i] || 1;
      return '<span class="dr-wort-zeile">' + farbe + '<select class="dr-groesse" data-i="' + i + '" aria-label="' + esc(tx('Grösse für {c} (Wort {i})', { c:c, i:i + 1 })) + '">' +
        GROESSEN.map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === g ? ' selected' : '') + '>' + tx(x[1]) + '</option>'; }).join('') + '</select></span>';
    }).join('');
  }
  $('#drFarben').addEventListener('change', function(ev){
    var s = ev.target.closest('select.dr-groesse'); if (!s) return;
    st.groessenSatz[+s.dataset.i] = +s.value; speichern(); zeichnen();
  });
  $('#drFarben').addEventListener('input', function(ev){
    var f = ev.target.closest('input[type=color]'); if (!f) return;
    var i = +f.dataset.i; farbListe()[i] = f.value.toLowerCase() === TINTE.toLowerCase() ? '' : f.value;
    f.nextSibling.style.color = f.value; speichern(); baldZeichnen();
  });
  function farbenSetzen(fn){
    farbSchluessel = null; var n = Math.max(20, farbListe().length), neu = [];
    for (var i = 0; i < n; i++) neu.push(fn(i));
    if (istSatz()) st.farbenSatz = neu; else st.farben = neu;
    speichern(); zeichnen();
  }
  $('#drSchwarz').addEventListener('click', function(){ farbenSetzen(function(){ return ''; }); });
  // Satz: alle Wörter wieder gleich gross (normal) – und die Grösse aller Wörter auf einmal
  $('#drGleich').addEventListener('click', function(){ st.groessenSatz = []; farbSchluessel = null; speichern(); zeichnen(); });
  function gesamtZeigen(){ var g = Math.min(100, Math.max(50, +st.opt.gesamt || 100)); $('#drGesamt').value = String(g); $('#drGesamtWert').textContent = g + ' %'; }
  gesamtZeigen();
  $('#drGesamt').addEventListener('input', function(){ st.opt.gesamt = +this.value; gesamtZeigen(); speichern(); baldZeichnen(); });
  $('#drBunt').addEventListener('click', function(){
    var z = istSatz() ? satzWoerter() : istWort() ? Kern.wort(st.wortText) : Kern.zeichen(st.zeichen), stelle = [], k = 0;
    z.forEach(function(c, i){ if (c !== ' ') stelle[i] = BUNT[k++ % BUNT.length]; });   // Lücken im Wort überspringen
    farbenSetzen(function(i){ return stelle[i] || ''; });
  });
  [['#drPfeil', 'pfeil'], ['#drPunkte', 'punkte'], ['#drMitLoesung', 'mitLoesung']].forEach(function(x){
    $(x[0]).checked = !!st.opt[x[1]];
    $(x[0]).addEventListener('change', function(){ st.opt[x[1]] = this.checked; speichern(); if (x[1] !== 'mitLoesung') zeichnen(); });
  });
  Labor.blattSchalter(bereich, st.opt, function(){ speichern(); zeichnen(); });
  $('#drNeu').addEventListener('click', function(){ st.seed = Math.floor(Math.random() * 1e9) + 1; speichern(); zeichnen(); });

  /* ---------- Rätsel ---------- */
  var G = null, spielVersatz = [], zaehlerId = 0;
  // Art der versteckten Zeichen: 'satz', 'wort', 'zahl', 'buchstabe' oder 'zeichen'
  function art(z){
    if (istSatz()) return 'satz';
    if (istWort()) return 'wort';
    var ziffern = z.every(function(c){ return /\d/.test(c); }), buchst = z.every(function(c){ return !/\d/.test(c); });
    return ziffern ? 'zahl' : buchst ? 'buchstabe' : 'zeichen';
  }
  function anzahlVersteckt(z){ return istSatz() ? 1 : istWort() ? z.join('').split(' ').length : z.length; }
  // gesehen: nach dem Lösen im Spiel («Welche Zahl siehst du?»)
  function frage(z, gesehen){
    var a = art(z), eins = anzahlVersteckt(z) === 1;
    if (a === 'satz') return tx('Wie heisst der Satz?');
    if (gesehen) return a === 'zahl' ? (eins ? tx('Welche Zahl siehst du?') : tx('Welche Zahlen siehst du?'))
      : a === 'buchstabe' ? (eins ? tx('Welchen Buchstaben siehst du?') : tx('Welche Buchstaben siehst du?'))
      : a === 'wort' ? (eins ? tx('Welches Wort siehst du?') : tx('Welche Wörter siehst du?'))
      : (eins ? tx('Welches Zeichen siehst du?') : tx('Welche Zeichen siehst du?'));
    return a === 'zahl' ? (eins ? tx('Welche Zahl erscheint?') : tx('Welche Zahlen erscheinen?'))
      : a === 'buchstabe' ? (eins ? tx('Welcher Buchstabe erscheint?') : tx('Welche Buchstaben erscheinen?'))
      : a === 'wort' ? (eins ? tx('Welches Wort erscheint?') : tx('Welche Wörter erscheinen?'))
      : (eins ? tx('Welches Zeichen erscheint?') : tx('Welche Zeichen erscheinen?'));
  }
  function versteckt(a, n){
    if (a === 'zahl') return n === 1 ? tx('Es ist eine Zahl versteckt, mit dem Kopf nach aussen.') : tx('Es sind {n} Zahlen versteckt, mit dem Kopf nach aussen.', { n:n });
    if (a === 'buchstabe') return n === 1 ? tx('Es ist ein Buchstabe versteckt, mit dem Kopf nach aussen.') : tx('Es sind {n} Buchstaben versteckt, mit dem Kopf nach aussen.', { n:n });
    if (a === 'wort') return n === 1 ? tx('Es ist ein Wort versteckt, mit dem Kopf nach aussen; es läuft im Uhrzeigersinn.') : tx('Es sind {n} Wörter versteckt, mit dem Kopf nach aussen; sie laufen im Uhrzeigersinn.', { n:n });
    return n === 1 ? tx('Es ist ein Zeichen versteckt, mit dem Kopf nach aussen.') : tx('Es sind {n} Zeichen versteckt, mit dem Kopf nach aussen.', { n:n });
  }
  function anleitung(z){
    var a = art(z), n = anzahlVersteckt(z), anfang = (mitPfeil()
      ? tx('Schneide die Kreise aus und stich in der Mitte ein kleines Loch. Lege sie der Grösse nach aufeinander – den grössten zuunterst, den Deckel mit dem Pfeil zuoberst – und stecke eine Musterklammer durch die Mitte. Drehe die Scheiben, bis die Stücke zusammenpassen.')
      : tx('Schneide die Kreise aus und stich in der Mitte ein kleines Loch. Lege sie der Grösse nach aufeinander – den grössten zuunterst, den kleinsten Kreis zuoberst – und stecke eine Musterklammer durch die Mitte. Drehe die Scheiben, bis die Stücke zusammenpassen.')) + ' ';
    if (a === 'satz') return anfang + tx('Es ist ein Satz versteckt. Er steht in Zeilen von oben nach unten.') + ' ' + frage(z);
    return anfang + versteckt(a, n) + ' ' + frage(z);
  }
  function titel(){ return tx('Drehscheiben'); }
  // kein Blatt: leeren, Knöpfe sperren, Meldung (html: was fehlt)
  function leeren(html){
    G = null; $('#drInhalt').hidden = true;
    $('#drSeiten').innerHTML = $('#drLoesung').innerHTML = spielfeld.innerHTML = $('#drSeitenInfo').textContent = '';
    ['#drZeigeLoesung', '#drNeu', '#drPdf', '#drHerunterladen'].forEach(function(s){ $(s).disabled = true; });
    meldung('info', html);
  }
  function wahlFehlt(x){ return '<p>' + tx('Wähle links {x}.', { x:x }) + '</p>'; }
  function zeichnen(){
    if (aus) return;
    $('#drZufall').disabled = st.opt.art === 'ziffern' && !andereZahlen();
    if (!st.opt.art){ $('#drZaehler').innerHTML = ''; farbenZeigen([]); leeren(tx('<p>Wähle links, ob Zahlen, ein Wort oder ein Satz erscheinen sollen.</p>')); return; }
    if (istSatz()){ satzZeichnen(); return; }
    var o = st.opt, wortArt = istWort(), alle = wortArt ? Kern.wort(st.wortText) : Kern.zeichen(st.zeichen), max = wortArt ? 12 : 8, z = alle.slice(0, max);
    while (z.length && z[z.length - 1] === ' ') z.pop();
    var h = '';
    if (alle.length > max) h += '<p class="warnung">' + (wortArt ? tx('Höchstens 12 Buchstaben – es werden die ersten 12 verwendet.') : tx('Höchstens 8 Zeichen – es werden die ersten 8 verwendet.')) + '</p>';
    var gs = wortArt ? [] : Kern.gegenstuecke(z);
    if (gs.length) h += '<p class="warnung">' + tx('{z}: Auf dem Kopf sehen sie gleich aus – unten auf der Scheibe kann das verwirren.', { z:gs.join(', ') }) + '</p>';
    var nb = z.filter(function(c){ return c !== ' '; }).length;
    $('#drZaehler').innerHTML = z.length ? '<p class="dr-zaehler-haupt ok">' + (wortArt ? (nb === 1 ? tx('Wort: {w} (1 Buchstabe)', { w:'<b>' + esc(z.join('')) + '</b>' }) : tx('Wort: {w} ({n} Buchstaben)', { w:'<b>' + esc(z.join('')) + '</b>', n:nb })) : tx('{n} Zeichen: {z}', { n:'<b>' + z.length + '</b>', z:z.map(esc).join(' · ') })) + '</p>' + h : '';
    if (!z.length){
      farbenZeigen([]);
      leeren(wortArt ? tx('<p>Gib links das Wort ein, das auf den Scheiben erscheinen soll.</p>') : wahlFehlt(tx('die Anzahl Zeichen oder tippe sie selbst ein')));
      return;
    }
    farbenZeigen(z);
    if (!o.ringe){ leeren(wahlFehlt(tx('die Anzahl Kreise'))); return; }
    $('#drInhalt').hidden = false; ['#drZeigeLoesung', '#drNeu', '#drPdf', '#drHerunterladen'].forEach(function(s){ $(s).disabled = false; });
    // Masse der Zeichen in der gewählten Schrift; die Schrift ist so gross, dass das höchste Zeichen (mit Strich) genau ins Band ga … gb passt
    var M = {}, hoch = 0;
    z.forEach(function(c){ if (c !== ' ' && !M[c]){ M[c] = metrik(c); hoch = Math.max(hoch, M[c].a + M[c].d); } });
    function breite(c){ return c === ' ' ? 0.35 : ((M[c].l + M[c].r) / 100 + STRICH) / (hoch / 100 + STRICH); }
    var P = Kern.planen({ zeichen:z, wort:wortArt, breite:breite, ringe:o.ringe, punkte:o.punkte, seed:st.seed, deckelTeil:mitPfeil() });
    G = { P:P, metrik:M, f:P.h / (hoch / 100 + STRICH), farben:z.map(function(_, i){ return st.farben[i] || ''; }), pfeil:mitPfeil() && P.winkel && P.winkel.length ? P.winkel[0] : false };
    var mm = P.mm, schmal = P.ringBreite < 4.5 * mm;
    meldung(schmal ? 'warnung' : '', schmal ? '<p>' + tx('Die Ringe sind nur {b} mm breit – das ist schwierig zum Ausschneiden.', { b:f1(Math.round(P.ringBreite / mm * 10) / 10) }) + ' ' + (wortArt ? tx('Ein kürzeres Wort oder weniger Kreise helfen.') : tx('Weniger Zeichen oder weniger Kreise helfen.')) + '</p>' : '');
    seitenZeichnen(z);
    spielVersatz = P.schirm.slice();
    spielZeichnen();
    loesungZeichnen(z);
  }

  // Satz: Wörter messen, Zeilen setzen (Kern.satzSetzen), dann wie bei den Zeichen weiter
  function satzZeichnen(){
    var o = st.opt, roh = st.satzText.replace(/\s+/g, ' ').trim(), woerter = satzWoerter();
    $('#drZaehler').innerHTML = woerter.length ? '<p class="dr-zaehler-haupt ok">' + (woerter.length === 1 ? tx('Satz mit {n} Wort', { n:'<b>1</b>' }) : tx('Satz mit {n} Wörtern', { n:'<b>' + woerter.length + '</b>' })) + '</p>' +
      (roh.length > 80 ? tx('<p class="warnung">Höchstens 80 Zeichen – der Rest fällt weg.</p>') : '') : '';
    if (!woerter.length){
      farbenZeigen([]);
      leeren(tx('<p>Gib links den Satz ein, der auf den Scheiben erscheinen soll.</p>'));
      return;
    }
    farbenZeigen(woerter);
    if (!o.ringe){ leeren(wahlFehlt(tx('die Anzahl Kreise'))); return; }
    $('#drInhalt').hidden = false; ['#drZeigeLoesung', '#drNeu', '#drPdf', '#drHerunterladen'].forEach(function(s){ $(s).disabled = false; });
    messer.font = '700 100px ' + Labor.blattSchrift('buchstaben');
    var leer = messer.measureText(' ').width, breiten = woerter.map(function(w){ return messer.measureText(w).width + STRICH_SATZ * 100; });
    var P = Kern.planen({ satz:{ breiten:breiten, leer:leer, groessen:woerter.map(function(_, i){ return st.groessenSatz[i] || 1; }), gesamt:Math.min(100, Math.max(50, +st.opt.gesamt || 100)) / 100 }, ringe:o.ringe, punkte:o.punkte, seed:st.seed });
    if (!P.satz){
      leeren('');
      meldung('warnung', tx('<p>Dieser Satz passt nicht auf die Scheibe – ein Wort ist zu lang. Ein kürzerer Satz hilft.</p>'));
      return;
    }
    G = { P:P, f:P.satz.f, woerter:woerter, farben:woerter.map(function(_, i){ return st.farbenSatz[i] || ''; }), pfeil:false };
    var kleinste = Infinity;
    P.satz.zeilen.forEach(function(z){ z.teile.forEach(function(t){ t.woerter.forEach(function(w){ kleinste = Math.min(kleinste, w.f); }); }); });
    var mm = P.mm, klein = kleinste < 4.5 * mm;   // Schriftgrösse 4.5 mm: Grossbuchstaben gut 3 mm hoch
    meldung(klein ? 'warnung' : '', klein ? tx('<p>Der Satz ist lang – die Schrift wird klein. Ein kürzerer Satz hilft.</p>') : '');
    seitenZeichnen(woerter);
    spielVersatz = P.schirm.slice();
    spielZeichnen();
    loesungZeichnen(woerter);
  }

  /* ---------- Blatt: Scheiben in Originalgrösse auf A4-Seiten ---------- */
  function kopfHtml(z){
    var o = st.opt;
    return (o.titelAn ? '<h2>' + esc(titel()) + '</h2>' : '') + (o.anleitungAn ? '<p class="dr-anleitung">' + esc(anleitung(z)) + '</p>' : '');
  }
  var NOTIZ = tx('<p class="dr-notiz">In Originalgrösse (100 %) drucken – dann misst der grösste Kreis genau 12 cm.</p>');
  function loesungText(z){
    var a = art(z), eins = anzahlVersteckt(z) === 1;
    if (a === 'satz') return '<p class="dr-antwort dr-antwort-satz">' + tx('Der Satz:') + ' <span class="dr-linie">' + esc(z.join(' ')) + '</span></p>';
    return '<p class="dr-antwort">' + (a === 'wort' ? (eins ? tx('Das Wort:') : tx('Die Wörter:')) : a === 'zahl' ? (eins ? tx('Die Zahl:') : tx('Die Zahlen:'))
      : a === 'buchstabe' ? (eins ? tx('Der Buchstabe:') : tx('Die Buchstaben:')) : (eins ? tx('Das Zeichen:') : tx('Die Zeichen:'))) + ' ' +
      '<span class="dr-linie">' + esc(istWort() ? z.join('') : z.join(' ')) + '</span></p>';
  }
  /* Kopiervorlage: die Kreise in Originalgrösse, 8 mm vom Rand (beim Drucken kommen 12 mm dazu) und mindestens 6 mm
     auseinander – so viel weiter, wie es auf gleich vielen Seiten Platz hat (Kern.verteilen). */
  function seitenZeichnen(z){
    var P = G.P, n = P.ringe, ziel = $('#drSeiten'), nr = ++zaehlerId;
    // Kopf und Druckhinweis messen (Seite 1), dann die Kreise auf die Seiten verteilen
    ziel.innerHTML = '<div class="dr-seite-platz"><article class="dr-blatt dr-seite"><div class="dr-kopf">' + kopfHtml(z) + '</div>' + NOTIZ + '</article></div>';
    var k1 = ziel.querySelector('.dr-kopf'), n1 = ziel.querySelector('.dr-notiz');
    var kopfH = k1.offsetHeight + (k1.offsetHeight ? 14 : 0), notizH = n1.offsetHeight + 10;
    var B = SEITE_B - 2 * RAND, H = SEITE_H - 2 * RAND, H1 = H - kopfH - notizH;
    var teile = [{ id:0, d:2 * P.r[0] }];
    for (var k = 1; k <= n; k++) teile.push({ id:k, d:2 * P.r[k] });
    var pk = Kern.verteilen(teile, B, [H1, H], LUFT_KLEIN, LUFT_GROSS), html = '';
    for (var s = 0; s < pk.seiten; s++){
      var hoehe = s ? H : H1, inhalt = '';
      pk.lage.filter(function(l){ return l.seite === s; }).forEach(function(l){
        var dreh = l.id ? P.papier[l.id - 1] : Math.round(Kern.zufall(st.seed + 3)() * 360);
        inhalt += '<g transform="translate(' + f1(l.x) + ' ' + f1(l.y) + ') rotate(' + dreh + ')">' + (l.id ? scheibeBlatt(G, l.id, 'drb' + nr + '-' + l.id) : deckel(G, null, G.pfeil, 'drb' + nr + '-0')) + '</g>';
      });
      html += '<div class="dr-seite-platz"><article class="dr-blatt dr-seite' + (s ? ' neue-seite' : '') + '" aria-label="' + tx('Seite {i}', { i:s + 1 }) + '">' +
        (s ? '' : '<div class="dr-kopf">' + kopfHtml(z) + '</div>') +
        '<svg class="dr-flaeche" width="' + B + '" height="' + f1(hoehe) + '" viewBox="0 0 ' + B + ' ' + f1(hoehe) + tx('" role="img" aria-label="Kreise zum Ausschneiden">') + inhalt + '</svg>' +
        (s ? '' : NOTIZ) + '</article></div>';
    }
    ziel.innerHTML = html;
    $('#drSeitenInfo').textContent = (pk.seiten === 1 ? tx('Kopiervorlage: eine Seite mit {k} Kreisen zum Ausschneiden (Originalgrösse).', { k:n + 1 }) : tx('Kopiervorlage: {s} Seiten mit {k} Kreisen zum Ausschneiden (Originalgrösse).', { s:pk.seiten, k:n + 1 }));
    massstab();
  }
  function loesungZeichnen(z){
    var P = G.P, o = st.opt, gr = Math.min(2 * P.R + 6, 600);
    $('#drLoesung').innerHTML = (o.titelAn ? '<h2>' + esc(titel()) + ' ' + tx('– Lösung') + '</h2>' : tx('<p class="dr-anleitung"><b>Lösung</b></p>')) +
      tx('<p class="dr-anleitung">So sehen die Scheiben richtig gedreht aus.</p>') +
      '<div class="dr-loesung-bild" style="width:' + f1(gr) + 'px;height:' + f1(gr) + 'px">' + stapelSvg(G, P.r.slice(1).map(function(){ return 0; }), 'drl' + zaehlerId + '-', false) + '</div>' +
      loesungText(z);
    var svg = $('#drLoesung svg'); svg.setAttribute('width', f1(gr)); svg.setAttribute('height', f1(gr));
  }

  /* ---------- Am Bildschirm drehen ---------- */
  var spielfeld = $('#drSpielfeld'), gezogen = null;
  function zeigeLoesung(){ return $('#drZeigeLoesung').getAttribute('aria-pressed') === 'true'; }
  function spielZeichnen(){
    var v = zeigeLoesung() ? spielVersatz.map(function(){ return 0; }) : spielVersatz;
    Object.keys(animation).forEach(function(k){ cancelAnimationFrame(animation[k]); });
    angezeigt = {}; v.forEach(function(w, i){ angezeigt[i + 1] = w; });
    spielfeld.innerHTML = stapelSvg(G, v, 'drs' + zaehlerId + '-', true);
    geloestPruefen();
  }
  function rel(k){ var P = G.P; return ((spielVersatz[k - 1] - spielVersatz[P.ringe - 1]) % 360 + 540) % 360 - 180; }
  // Drehung einer Scheibe zeigen; sanft: in 0.35 s hinüberdrehen (Einrasten, «Lösung zeigen»)
  var angezeigt = {}, animation = {};
  function drehungZeigen(k, w, sanft){
    var g = spielfeld.querySelector('.dr-ring[data-k="' + k + '"]');
    if (!g) return;
    cancelAnimationFrame(animation[k]);
    var von = angezeigt[k] == null ? w : angezeigt[k], t0 = 0;
    function setze(x){ angezeigt[k] = x; g.setAttribute('transform', 'rotate(' + f1(x) + ')'); }
    if (!sanft || Math.abs(w - von) < 0.5 || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)){ setze(w); return; }
    animation[k] = requestAnimationFrame(function schritt(t){
      if (!t0) t0 = t;
      var a = Math.min(1, (t - t0) / 350), e = 1 - Math.pow(1 - a, 3);
      setze(von + (w - von) * e);
      if (a < 1) animation[k] = requestAnimationFrame(schritt);
    });
  }
  function ringSetzen(k, w, sanft){
    spielVersatz[k - 1] = w;
    drehungZeigen(k, w, sanft);
    var g = spielfeld.querySelector('.dr-ring[data-k="' + k + '"]');
    if (g) g.setAttribute('aria-valuenow', Math.round(Kern.norm(w)));
  }
  function einrasten(grenze){
    var P = G.P;
    for (var k = 1; k < P.ringe; k++) if (Math.abs(rel(k)) < grenze) ringSetzen(k, spielVersatz[k - 1] - rel(k), true);
  }
  function geloestPruefen(){
    if (!G) return;
    var P = G.P, ok = !zeigeLoesung() && P.ringe > 0;
    for (var k = 1; k < P.ringe; k++) if (Math.abs(rel(k)) > 0.5) ok = false;
    spielfeld.classList.toggle('geloest', ok);
    $('#drSpielText').innerHTML = ok ? tx('<b>Geschafft!</b> Alle Scheiben passen. ') + frage(P.zeichen, true)
      : zeigeLoesung() ? tx('So passen die Scheiben zusammen.') : tx('Drehe die Scheiben mit der Maus oder dem Finger, bis die Zeichen erscheinen. Mit der Tabulatortaste wählst du eine Scheibe, mit den Pfeiltasten drehst du sie.');
  }
  function winkelVon(svg, ev){
    var p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
    var q = p.matrixTransform(svg.getScreenCTM().inverse());
    return Math.atan2(q.x, -q.y) * 180 / Math.PI;
  }
  spielfeld.addEventListener('pointerdown', function(ev){
    var g = ev.target.closest && ev.target.closest('.dr-ring');
    if (!g || !G || zeigeLoesung() || ev.button > 0) return;
    ev.preventDefault();
    var svg = spielfeld.querySelector('svg'), k = +g.getAttribute('data-k');
    gezogen = { k:k, w0:winkelVon(svg, ev), v0:spielVersatz[k - 1], svg:svg, id:ev.pointerId };
    try { g.focus({ preventScroll:true }); } catch(x){}
    try { spielfeld.setPointerCapture(ev.pointerId); } catch(x){}
  });
  spielfeld.addEventListener('pointermove', function(ev){
    if (!gezogen || ev.pointerId !== gezogen.id) return;
    var d = winkelVon(gezogen.svg, ev) - gezogen.w0;
    ringSetzen(gezogen.k, gezogen.v0 + ((d + 540) % 360 - 180), false);
  });
  function loslassen(ev){
    if (!gezogen || (ev && ev.pointerId !== gezogen.id)) return;
    gezogen = null; einrasten(7); geloestPruefen();
  }
  spielfeld.addEventListener('pointerup', loslassen); spielfeld.addEventListener('pointercancel', loslassen);
  spielfeld.addEventListener('keydown', function(ev){
    var g = ev.target.closest && ev.target.closest('.dr-ring');
    if (!g || zeigeLoesung()) return;
    var k = +g.getAttribute('data-k'), d = ev.shiftKey ? 15 : 3;
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') d = -d;
    else if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowUp') return;
    ev.preventDefault();
    ringSetzen(k, spielVersatz[k - 1] + d, false); einrasten(2); geloestPruefen();
  });
  $('#drZeigeLoesung').addEventListener('click', function(){
    var an = !zeigeLoesung(); this.setAttribute('aria-pressed', an ? 'true' : 'false');
    if (!G) return;
    for (var k = 1; k <= G.P.ringe; k++) drehungZeigen(k, an ? 0 : spielVersatz[k - 1], true);
    geloestPruefen();
  });

  /* ---------- Seiten am Bildschirm einpassen (sie bleiben 703 Pixel breit, wie im PDF) ---------- */
  function massstab(){
    var b = $('#drSeiten').clientWidth || SEITE_B, s = Math.min(1, b / (SEITE_B + 2));
    [].forEach.call(bereich.querySelectorAll('.dr-seite-platz'), function(p){
      p.style.height = (SEITE_H * s + 2).toFixed(0) + 'px';
      var a = p.firstChild; a.style.transform = 'scale(' + s.toFixed(4) + ')'; a.style.marginLeft = Math.max(0, (b - SEITE_B * s) / 2 - 1).toFixed(1) + 'px';
    });
  }
  var beobachter = window.ResizeObserver ? new ResizeObserver(function(){ massstab(); }) : null;
  if (beobachter) beobachter.observe($('.dr-ausgabe')); else window.addEventListener('resize', massstab);

  /* ---------- PDF, Herunterladen ---------- */
  function blaetter(){ return [].slice.call(bereich.querySelectorAll('#drSeiten .dr-blatt')).concat(st.opt.mitLoesung ? [$('#drLoesung')] : []); }
  function druckVorbereiten(){ document.body.classList.toggle('mit-loesung', !!st.opt.mitLoesung); }
  window.addEventListener('beforeprint', druckVorbereiten);
  function fehler(t){ meldung('fehler', '<p>' + esc(t) + '</p>'); }
  Labor.pdfKnopf($('#drPdf'), function(){ return G && { blaetter:blaetter(), name:Labor.pdfName('Drehscheiben', istWort() ? Kern.wort(st.wortText).join('') : '') }; }, fehler);
  var speicherOrt = null;
  if (Labor.imArtefakt()){
    $('#drPdf').hidden = true;
    Labor.claude('downloads').then(function(d){ if (!d || aus) return; speicherOrt = d; $('#drHerunterladen').hidden = false; });
  }
  $('#drHerunterladen').addEventListener('click', function(){
    if (!speicherOrt || !G) return;
    var name = Labor.pdfName('Drehscheiben', '').replace(/\.pdf$/, '.html');
    var inhalt = blaetter().map(function(b, i){ var k = b.cloneNode(true); k.removeAttribute('id'); k.removeAttribute('aria-hidden'); k.style.transform = ''; k.style.marginLeft = ''; if (i) k.classList.add('neue-seite'); return k.outerHTML; }).join('');
    speicherOrt.save({ filename:name, data:Labor.blattDatei(name.replace(/\.html$/, '').replace(/-/g, ' '), inhalt, '.dr-loesungsblatt{display:block}') }).catch(function(e){
      if (e && e.code === 'declined') return;
      meldung('warnung', '<p>' + tx('Das Speichern hat nicht geklappt') + (e && e.message ? ' (' + esc(e.message) + ')' : '') + '.</p>');
    });
  });

  zeichnen();
  // mit geladener Schrift neu messen
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ if (!aus) zeichnen(); });
  return function stopp(){ aus = true; if (timer) speichernJetzt(); clearTimeout(warte); if (beobachter) beobachter.disconnect(); else window.removeEventListener('resize', massstab);
    window.removeEventListener('beforeprint', druckVorbereiten); document.body.classList.remove('mit-loesung'); };
}
})();
