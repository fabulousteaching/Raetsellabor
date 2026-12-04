/* Rätsellabor – Generator «Ziffern verbinden»
   Ein Code aus 1 bis 5 Ziffern. Jede Ziffer bekommt eine Farbe (mit Zeichen ● ▲ ■ ★ ◆), einen Satz Karten und eine
   Punktekarte mit 6 Buchstaben (2 Spalten × 3 Zeilen). Auf jeder Karte ist in einem Wort ein Buchstabe eingekreist –
   als Bild mit Lücken (das Wort selbst finden) oder mit sichtbarem Wort. Auf der Rückseite der Karte (oder vorne in der
   Ecke) steht, wohin sie in der Reihe gehört: Lautstärke (ppp … fff), Zahlen, Rechnungen, Uhrzeiten, Monate, Grössen,
   ABC oder eine eigene Reihenfolge. Wer die Karten einer Farbe ordnet und die eingekreisten Buchstaben in dieser
   Reihenfolge auf der Punktekarte verbindet, zeichnet die Ziffer. Die Farben der Code-Kästchen sagen, in welcher
   Reihenfolge die Ziffern kommen.
   Blätter: Arbeitsblatt (Anleitung, Punktekarten, Code-Kästchen, Hilfe), Karten zum Ausschneiden (3 × 6 je Seite; die
   Rückseiten gespiegelt, damit sie beim beidseitigen Druck «an der langen Kante wenden» genau hinter ihrer Karte
   liegen – dafür bleibt Seite 2 leer), Lösungsblatt. PDF; «Digital lösen», wenn die Reihenfolge vorne steht. */
(function(){
'use strict';
var tx = Labor.uebersetzer('ziffern-verbinden');

/* KERN-START */
var Kern = (function(){
  var SPRACHE = (typeof Labor !== 'undefined' && Labor.sprache) || 'de';
  function zufall(seed){ var a = seed >>> 0; return function(){ a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function mischen(a, rnd){ a = a.slice(); for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function zahl(a, b, rnd){ return a + Math.floor(rnd() * (b - a + 1)); }
  // k verschiedene Stellen aus 0 … n−1, aufsteigend
  function ziehe(n, k, rnd){ var a = []; for (var i = 0; i < n; i++) a.push(i); return mischen(a, rnd).slice(0, k).sort(function(x, y){ return x - y; }); }

  /* Punkte der Punktekarte: 0 oben links, 1 oben rechts, 2 Mitte links, 3 Mitte rechts, 4 unten links, 5 unten rechts.
     Jede Ziffer ist ein Weg von Punkt zu Nachbarpunkt (waagrecht, senkrecht oder schräg); ein Punkt darf mehrmals
     vorkommen (dann geht die Linie dort zurück). Länge = Anzahl Karten (4 bis 8). */
  var PFADE = {
    '0':[0, 1, 3, 5, 4, 2, 0], '1':[2, 1, 3, 5], '2':[0, 1, 3, 2, 4, 5], '3':[0, 1, 3, 2, 3, 5, 4], '4':[0, 2, 3, 1, 3, 5],
    '5':[1, 0, 2, 3, 5, 4], '6':[1, 0, 2, 4, 5, 3, 2], '7':[0, 1, 3, 5], '8':[2, 0, 1, 3, 2, 4, 5, 3], '9':[3, 2, 0, 1, 3, 5, 4]
  };
  var ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function gross(w){ return String(w || '').normalize('NFC').toLocaleUpperCase('de-CH'); }   // ß → SS
  function zeichen(w){ return Array.from(gross(w)); }
  function abcVon(w){ var s = {}; zeichen(w).forEach(function(c){ if (ABC.indexOf(c) >= 0) s[c] = 1; }); return s; }

  /* Wörter mit Bild – je Thema [Emoji, Deutsch, Englisch, Französisch]; höchstens 11 Buchstaben, ein Wort */
  var THEMEN = {
    musik:[['🎸', 'Gitarre', 'Guitar', 'Guitare', 'Chitarra'], ['🎹', 'Klavier', 'Piano', 'Piano', 'Pianoforte'], ['🎺', 'Trompete', 'Trumpet', 'Trompette', 'Tromba'], ['🥁', 'Trommel', 'Drum', 'Tambour', 'Tamburo'],
      ['🎻', 'Geige', 'Violin', 'Violon', 'Violino'], ['🎷', 'Saxofon', 'Saxophone', 'Saxophone', 'Sassofono'], ['🪗', 'Akkordeon', 'Accordion', 'Accordéon', 'Fisarmonica'], ['🪕', 'Banjo', 'Banjo', 'Banjo', 'Banjo'],
      ['🔔', 'Glocke', 'Bell', 'Cloche', 'Campana'], ['🎤', 'Mikrofon', 'Microphone', 'Micro', 'Microfono'], ['📯', 'Horn', 'Horn', 'Cor', 'Corno'], ['🎧', 'Kopfhörer', 'Headphones', 'Casque', 'Cuffie'],
      ['📻', 'Radio', 'Radio', 'Radio', 'Radio'], ['🎵', 'Note', 'Note', 'Note', 'Nota']],
    tiere:[['🐘', 'Elefant', 'Elephant', 'Éléphant', 'Elefante'], ['🦒', 'Giraffe', 'Giraffe', 'Girafe', 'Giraffa'], ['🐒', 'Affe', 'Monkey', 'Singe', 'Scimmia'], ['🦁', 'Löwe', 'Lion', 'Lion', 'Leone'],
      ['🐯', 'Tiger', 'Tiger', 'Tigre', 'Tigre'], ['🐻', 'Bär', 'Bear', 'Ours', 'Orso'], ['🐰', 'Hase', 'Rabbit', 'Lapin', 'Coniglio'], ['🐭', 'Maus', 'Mouse', 'Souris', 'Topo'], ['🐱', 'Katze', 'Cat', 'Chat', 'Gatto'],
      ['🐶', 'Hund', 'Dog', 'Chien', 'Cane'], ['🐴', 'Pferd', 'Horse', 'Cheval', 'Cavallo'], ['🐮', 'Kuh', 'Cow', 'Vache', 'Mucca'], ['🐷', 'Schwein', 'Pig', 'Cochon', 'Maiale'], ['🐑', 'Schaf', 'Sheep', 'Mouton', 'Pecora'],
      ['🐸', 'Frosch', 'Frog', 'Grenouille', 'Rana'], ['🐢', 'Schildkröte', 'Turtle', 'Tortue', 'Tartaruga'], ['🐧', 'Pinguin', 'Penguin', 'Pingouin', 'Pinguino'], ['🦊', 'Fuchs', 'Fox', 'Renard', 'Volpe'],
      ['🦉', 'Eule', 'Owl', 'Hibou', 'Gufo'], ['🐌', 'Schnecke', 'Snail', 'Escargot', 'Lumaca'], ['🦔', 'Igel', 'Hedgehog', 'Hérisson', 'Riccio'], ['🐝', 'Biene', 'Bee', 'Abeille', 'Ape'],
      ['🐟', 'Fisch', 'Fish', 'Poisson', 'Pesce'], ['🐍', 'Schlange', 'Snake', 'Serpent', 'Serpente'], ['🦓', 'Zebra', 'Zebra', 'Zèbre', 'Zebra'], ['🐊', 'Krokodil', 'Crocodile', 'Crocodile', 'Coccodrillo']],
    obst:[['🍎', 'Apfel', 'Apple', 'Pomme', 'Mela'], ['🍐', 'Birne', 'Pear', 'Poire', 'Pera'], ['🍌', 'Banane', 'Banana', 'Banane', 'Banana'], ['🍒', 'Kirschen', 'Cherries', 'Cerises', 'Ciliegie'],
      ['🍇', 'Trauben', 'Grapes', 'Raisin', 'Uva'], ['🍓', 'Erdbeere', 'Strawberry', 'Fraise', 'Fragola'], ['🍋', 'Zitrone', 'Lemon', 'Citron', 'Limone'], ['🍊', 'Orange', 'Orange', 'Orange', 'Arancia'],
      ['🍉', 'Melone', 'Watermelon', 'Pastèque', 'Anguria'], ['🍍', 'Ananas', 'Pineapple', 'Ananas', 'Ananas'], ['🥝', 'Kiwi', 'Kiwi', 'Kiwi', 'Kiwi'], ['🍑', 'Pfirsich', 'Peach', 'Pêche', 'Pesca'],
      ['🥕', 'Karotte', 'Carrot', 'Carotte', 'Carota'], ['🥒', 'Gurke', 'Cucumber', 'Concombre', 'Cetriolo'], ['🍅', 'Tomate', 'Tomato', 'Tomate', 'Pomodoro'], ['🌽', 'Mais', 'Corn', 'Maïs', 'Mais'],
      ['🍄', 'Pilz', 'Mushroom', 'Champignon', 'Fungo'], ['🧅', 'Zwiebel', 'Onion', 'Oignon', 'Cipolla'], ['🥦', 'Brokkoli', 'Broccoli', 'Brocoli', 'Broccolo'], ['🌰', 'Kastanie', 'Chestnut', 'Châtaigne', 'Castagna']],
    fahrzeuge:[['🚗', 'Auto', 'Car', 'Voiture', 'Auto'], ['🚌', 'Bus', 'Bus', 'Bus', 'Autobus'], ['🚂', 'Lokomotive', 'Locomotive', 'Locomotive', 'Locomotiva'], ['🚲', 'Velo', 'Bicycle', 'Vélo', 'Bicicletta'],
      ['✈️', 'Flugzeug', 'Aeroplane', 'Avion', 'Aereo'], ['🚀', 'Rakete', 'Rocket', 'Fusée', 'Razzo'], ['🚁', 'Helikopter', 'Helicopter', 'Hélicoptère', 'Elicottero'], ['🚢', 'Schiff', 'Ship', 'Bateau', 'Nave'],
      ['⛵', 'Segelboot', 'Sailboat', 'Voilier', 'Veliero'], ['🚜', 'Traktor', 'Tractor', 'Tracteur', 'Trattore'], ['🛴', 'Trottinett', 'Scooter', 'Trottinette', 'Monopattino'], ['🏍️', 'Motorrad', 'Motorbike', 'Moto', 'Moto'],
      ['🚕', 'Taxi', 'Taxi', 'Taxi', 'Taxi'], ['🚚', 'Lastwagen', 'Lorry', 'Camion', 'Camion'], ['🛶', 'Kanu', 'Canoe', 'Canoë', 'Canoa'], ['🚋', 'Tram', 'Tram', 'Tramway', 'Tram']],
    schule:[['✏️', 'Bleistift', 'Pencil', 'Crayon', 'Matita'], ['📏', 'Lineal', 'Ruler', 'Règle', 'Righello'], ['✂️', 'Schere', 'Scissors', 'Ciseaux', 'Forbici'], ['📚', 'Bücher', 'Books', 'Livres', 'Libri'],
      ['🎒', 'Schulsack', 'Schoolbag', 'Cartable', 'Zaino'], ['🖌️', 'Pinsel', 'Brush', 'Pinceau', 'Pennello'], ['📒', 'Heft', 'Notebook', 'Cahier', 'Quaderno'], ['🧽', 'Schwamm', 'Sponge', 'Éponge', 'Spugna'],
      ['💻', 'Laptop', 'Laptop', 'Ordinateur', 'Computer'], ['🌍', 'Globus', 'Globe', 'Globe', 'Mappamondo'], ['📎', 'Büroklammer', 'Paperclip', 'Trombone', 'Graffetta'], ['🧮', 'Rechenrahmen', 'Abacus', 'Boulier', 'Pallottoliere'],
      ['🗺️', 'Landkarte', 'Map', 'Carte', 'Cartina'], ['📌', 'Reissnagel', 'Pin', 'Punaise', 'Puntina'], ['🔬', 'Mikroskop', 'Microscope', 'Microscope', 'Microscopio'],
      ['🪑', 'Stuhl', 'Chair', 'Chaise', 'Sedia'], ['⌨️', 'Tastatur', 'Keyboard', 'Clavier', 'Tastiera'], ['🖋️', 'Füller', 'Pen', 'Stylo', 'Penna']]
  };
  function spalte(sp){ return sp === 'en' ? 2 : sp === 'fr' ? 3 : sp === 'it' ? 4 : 1; }
  // Wörter eines Themas → [{ w, h (Bild), abc }]
  function pool(thema, sp){
    var L = THEMEN[thema]; if (!L) return [];
    var s = spalte(sp || SPRACHE);
    return L.map(function(e){ return { w:e[s], h:e[0], abc:abcVon(e[s]), mass:GROESSE[e[1]] || null }; });
  }
  /* Eigene Wörter: eines pro Zeile – «Wort», «🦒 Giraffe» (Bild davor) oder «Hinweis = Wort».
     → { liste:[{ w, h, abc }], fehler:[Zeilen ohne Buchstaben A–Z oder zu lang] } (gleiche Wörter nur einmal) */
  var BILD = /^((?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|‍|️)+)\s*(.*)$/u;
  function eigeneWoerter(text){
    var liste = [], fehler = [], gesehen = {};
    String(text || '').split(/\n+/).forEach(function(z){
      z = z.replace(/\s+/g, ' ').trim(); if (!z) return;
      var h = '', w = z, i = z.indexOf('='), m;
      if (i >= 0){ h = z.slice(0, i).trim(); w = z.slice(i + 1).trim(); }
      else if ((m = BILD.exec(z)) && m[2]){ h = m[1]; w = m[2].trim(); }
      var abc = abcVon(w);
      if (!w || !Object.keys(abc).length || Array.from(w).length > 16 || Array.from(h).length > 60){ fehler.push(z); return; }
      var k = gross(w); if (gesehen[k]) return; gesehen[k] = 1;
      liste.push({ w:w, h:h, abc:abc });
    });
    return { liste:liste, fehler:fehler };
  }

  /* Ein Satz Karten für eine Ziffer: welche Karte (Wort) welchen Buchstaben liefert. Jeder Punkt des Wegs bekommt einen
     eigenen Buchstaben A–Z; jede Karte ein anderes Wort, das diesen Buchstaben enthält (geht ein Weg zweimal über einen
     Punkt, zwei Wörter mit demselben Buchstaben). Wörter, die schon in anderen Sätzen vorkommen (genutzt), nur wenn es
     nicht anders geht. Die übrigen Punkte bekommen andere Buchstaben.
     → { ziffer, pfad, punkte:[6 Buchstaben], karten:[{ i (im pool), wort, h, b, pos (Stelle im Wort) }] in der richtigen Reihenfolge } oder null */
  function satz(ziffer, P, rnd, genutzt){
    var pfad = PFADE[ziffer], schritte = {};
    if (!pfad) return null;
    genutzt = genutzt || {};
    pfad.forEach(function(p, i){ (schritte[p] = schritte[p] || []).push(i); });
    var punkte = Object.keys(schritte).map(Number);
    for (var v = 0; v < 200; v++){
      var frisch = [], alt = [];
      mischen(P.map(function(_, i){ return i; }), rnd).forEach(function(i){ (genutzt[i] ? alt : frisch).push(i); });
      var reihe = frisch.concat(alt), wortVon = [], bVon = {}, belegt = {}, imSatz = {}, ok = true;
      var folge = mischen(punkte, rnd).sort(function(a, b){ return schritte[b].length - schritte[a].length; });
      for (var k = 0; k < folge.length; k++){
        var p = folge[k], n = schritte[p].length, wahl = null, ersatz = null, abc = mischen(ABC.split(''), rnd);
        for (var a = 0; a < abc.length && !wahl; a++){
          var c = abc[a]; if (belegt[c]) continue;
          var w = reihe.filter(function(i){ return !imSatz[i] && P[i].abc[c]; }).slice(0, n);
          if (w.length < n) continue;
          if (w.every(function(i){ return !genutzt[i]; })) wahl = { c:c, w:w }; else if (!ersatz) ersatz = { c:c, w:w };
        }
        wahl = wahl || ersatz;
        if (!wahl){ ok = false; break; }
        belegt[wahl.c] = 1; bVon[p] = wahl.c;
        schritte[p].forEach(function(s, j){ wortVon[s] = wahl.w[j]; imSatz[wahl.w[j]] = 1; });
      }
      if (!ok) continue;
      var frei = mischen(ABC.split('').filter(function(c){ return !belegt[c]; }), rnd), pb = [];
      for (var q = 0; q < 6; q++) pb.push(bVon[q] !== undefined ? bVon[q] : frei.pop());
      return { ziffer:String(ziffer), pfad:pfad.slice(), punkte:pb, karten:pfad.map(function(p, s){
        var e = P[wortVon[s]], z = zeichen(e.w), stellen = [];
        z.forEach(function(ch, i){ if (ch === bVon[p]) stellen.push(i); });
        return { i:wortVon[s], wort:e.w, h:e.h || '', b:bVon[p], pos:stellen[Math.floor(rnd() * stellen.length)] };
      }) };
    }
    return null;
  }

  /* ---------- Reihenfolge: k verschiedene Einträge, aufsteigend → [{ t (Text), v (Wert), dyn, uhr (Minuten) }] oder null ---------- */
  var DYNAMIK = ['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff'];
  var MONATE = {
    de:['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
    en:['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    fr:['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
    it:['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
  };
  var ABC_WOERTER = {
    de:'Apfel Ball Baum Blume Brot Burg Dach Drache Eis Ente Esel Feder Fisch Garten Haus Hund Igel Insel Jacke Kamel Katze Kerze Lampe Leiter Maus Mond Nest Ofen Pferd Pilz Rabe Rose Sonne Stern Tisch Turm Uhr Vogel Wald Wolke Zelt Zug'.split(' '),
    en:'apple ball bear bird boat book cake candle castle cloud desk dog dragon duck egg feather fish garden goat house island jacket kite lamp ladder lion moon mouse nest owl pencil queen rabbit rose star sun table tiger tower train umbrella wolf zebra'.split(' '),
    fr:'abeille arbre ballon bateau bougie cadeau canard chat château cheval citron crayon dragon école étoile fleur forêt fraise gâteau girafe hibou île jardin lampe lapin livre lune maison mouton nid oiseau orange pomme poisson renard robot sapin soleil table tigre train vache vélo zèbre'.split(' '),
    it:'albero anatra ape balena barca candela cane casa castello cavallo drago elefante fiore foglia formica fragola gatto gelato giraffa isola lampada leone libro luna mela nave nido nuvola orso pane pesce pirata quaderno ragno razzo riccio sole stella tavolo tigre torre treno uovo uva volpe zaino zebra'.split(' ')
  };
  var ORT = { de:'de-CH', en:'en-GB', fr:'fr-CH', it:'it-CH' };
  function tausend(n, sp){ return n.toLocaleString(ORT[sp] || 'de-CH'); }
  function dezimal(x){ return String(Math.round(x * 1000) / 1000); }   // immer mit Punkt
  function zwei(n){ return (n < 10 ? '0' : '') + n; }
  function verschiedene(k, macher){
    var aus = [], gesehen = {};
    for (var v = 0; v < 5000 && aus.length < k; v++){ var e = macher(); if (gesehen[e.v]) continue; gesehen[e.v] = 1; aus.push(e); }
    return aus.length < k ? null : aus.sort(function(a, b){ return a.v - b.v; });
  }
  function rechnung(max, rnd){
    var lo = max > 20 ? 10 : 1, a, b;
    if (rnd() < 0.5){ a = zahl(lo, max - lo, rnd); b = zahl(lo, max - a, rnd); return { t:a + ' + ' + b, v:a + b }; }
    a = zahl(2 * lo, max, rnd); b = zahl(lo, a - lo, rnd); return { t:a + ' − ' + b, v:a - b };
  }
  /* Grössen: zu jedem Bild der Themen eine typische echte Länge (grösste Ausdehnung, in mm) und ein typisches Gewicht
     (in g) – gerundete Durchschnittswerte. null: keine eindeutige Grösse (z. B. 🎵 Note, 🐶 Hund – zu verschieden),
     solche Wörter kommen beim Ordnen nach Grössen nicht vor. Schlüssel: deutsches Wort. */
  var GROESSE = {
    // Musikinstrumente
    Gitarre:[1000, 2000], Klavier:[1500, 250000], Trompete:[500, 1000], Trommel:[350, 3000], Geige:[600, 400], Saxofon:[650, 2500],
    Akkordeon:[450, 10000], Banjo:[950, 4000], Mikrofon:[180, 300], 'Kopfhörer':[200, 250], Radio:[300, 1500],
    // Tiere (Länge ohne Schwanz; Giraffe: Höhe)
    Elefant:[6000, 5000000], Giraffe:[5000, 1000000], 'Löwe':[1900, 190000], Tiger:[2000, 220000], 'Bär':[2200, 250000], Hase:[500, 3000],
    Maus:[90, 20], Katze:[450, 4000], Pferd:[2400, 500000], Kuh:[2500, 700000], Schwein:[1500, 100000], Schaf:[1300, 70000], Frosch:[70, 30],
    'Schildkröte':[200, 1500], Pinguin:[900, 15000], Fuchs:[700, 7000], Eule:[400, 500], Schnecke:[50, 25], Igel:[250, 1000], Biene:[12, 0.1],
    Zebra:[2300, 300000], Krokodil:[4000, 400000],
    // Obst und Gemüse (ein Stück; Trauben: eine Traube)
    Apfel:[80, 150], Birne:[100, 180], Banane:[200, 120], Trauben:[150, 500], Erdbeere:[35, 15], Zitrone:[90, 120], Orange:[80, 200],
    Melone:[300, 5000], Ananas:[250, 1500], Kiwi:[60, 80], Pfirsich:[70, 130], Karotte:[150, 70], Gurke:[300, 400], Tomate:[60, 100],
    Mais:[200, 300], Pilz:[50, 20], Zwiebel:[70, 110], Brokkoli:[150, 450], Kastanie:[30, 10],
    // Fahrzeuge (leer)
    Auto:[4500, 1500000], Bus:[12000, 12000000], Lokomotive:[19000, 80000000], Velo:[1800, 15000], Flugzeug:[38000, 42000000],
    Rakete:[60000, 800000000], Helikopter:[13000, 3000000], Schiff:[300000, 50000000000], Segelboot:[8000, 2000000], Traktor:[4000, 5000000],
    Trottinett:[800, 4000], Motorrad:[2100, 200000], Taxi:[4900, 1700000], Lastwagen:[10000, 15000000], Kanu:[5000, 30000], Tram:[36000, 40000000],
    // Schule
    Bleistift:[175, 5], Lineal:[300, 30], Schere:[130, 40], Schulsack:[400, 1000], Pinsel:[200, 10], Heft:[297, 150], Schwamm:[150, 20],
    Laptop:[350, 2000], 'Büroklammer':[32, 0.5], Rechenrahmen:[300, 500], Reissnagel:[10, null], Mikroskop:[350, 3000],
    Stuhl:[800, 5000], Tastatur:[450, 700], 'Füller':[140, 15]
  };
  function zahlText(x, sp){ return x >= 10000 ? tausend(x, sp) : dezimal(x); }
  // Schreibweisen eines Werts: Längen in mm (unter 1 m), cm (unter 10 m), dm (10 cm bis 10 m), m (ab 10 cm);
  // Gewichte in g (unter 10 kg), kg (100 g bis unter 10 t), t (ab 100 kg)
  function laengeText(v, sp){
    var m = [];
    if (v < 1000) m.push(zahlText(v, sp) + ' mm');
    if (v < 10000) m.push(dezimal(v / 10) + ' cm');
    if (v % 10 === 0 && v >= 100 && v <= 10000) m.push(dezimal(v / 100) + ' dm');
    if (v >= 100) m.push(zahlText(v / 1000, sp) + ' m');
    return m;
  }
  function gewichtText(v, sp){
    var m = [];
    if (v < 10000) m.push(zahlText(v, sp) + ' g');
    if (v >= 100 && v < 10000000) m.push(dezimal(v / 1000) + ' kg');
    if (v >= 100000) m.push(zahlText(v / 1000000, sp) + ' t');
    return m;
  }
  /* Ein Satz Karten für «Grössen»: wie satz(), aber die Karten müssen entlang des Wegs immer grösser werden – nach der
     echten Grösse des abgebildeten Dings (mass 0 = Länge, 1 = Gewicht). Auf jede Karte kommt der Wert dieses Dings. */
  function satzGroessen(ziffer, P, rnd, genutzt, mass, sp){
    var pfad = PFADE[ziffer], schritte = {}, k = pfad ? pfad.length : 0;
    if (!pfad) return null;
    genutzt = genutzt || {};
    pfad.forEach(function(p, i){ (schritte[p] = schritte[p] || []).push(i); });
    var punkte = Object.keys(schritte).map(Number);
    var mitWert = []; P.forEach(function(e, i){ if (e.mass && e.mass[mass] != null) mitWert.push(i); });
    function wert(i){ return P[i].mass[mass]; }
    for (var v = 0; v < 160; v++){
      var kand = v < 80 ? mitWert.filter(function(i){ return !genutzt[i]; }) : mitWert;   // zuerst nur Wörter, die noch frei sind
      // je Punkt ein eigener Buchstabe, den genug Wörter enthalten
      var bVon = {}, belegt = {}, ok = true;
      mischen(punkte, rnd).forEach(function(p){
        if (!ok) return;
        var c = mischen(ABC.split(''), rnd).filter(function(x){ return !belegt[x] && kand.filter(function(i){ return P[i].abc[x]; }).length >= schritte[p].length; })[0];
        if (!c){ ok = false; return; }
        bVon[p] = c; belegt[c] = 1;
      });
      if (!ok) continue;
      // geht der Rest des Wegs ab Schritt s noch mit Werten über min? (immer den kleinsten passenden nehmen)
      var moeglich = function(s, min){
        for (var t = s; t < k; t++){
          var best = null, c = bVon[pfad[t]];
          kand.forEach(function(i){ var x = wert(i); if (x > min && P[i].abc[c] && (best === null || x < best)) best = x; });
          if (best === null) return false;
          min = best;
        }
        return true;
      };
      var wahl = [], min = -1;
      for (var s = 0; s < k; s++){
        var c = bVon[pfad[s]];
        var opt = mischen(kand.filter(function(i){ return wert(i) > min && P[i].abc[c]; }), rnd).filter(function(i){ return moeglich(s + 1, wert(i)); })
          .sort(function(x, y){ return (genutzt[x] ? 1 : 0) - (genutzt[y] ? 1 : 0); });   // Bilder anderer Farben nur, wenn nötig
        if (!opt.length){ ok = false; break; }
        wahl.push(opt[0]); min = wert(opt[0]);
      }
      if (!ok) continue;
      return baue(wahl, bVon);
    }
    // Rückfall: alle Kombinationen von k Wörtern mit verschiedenen Werten (zufällige Reihenfolge, höchstens 60'000),
    // je mit passenden, verschiedenen Buchstaben für die Punkte – zuerst nur freie Wörter, dann alle
    var gesehen = {};
    for (var runde = 0; runde < 2; runde++){
      var L = (runde === 0 ? mitWert.filter(function(i){ return !genutzt[i]; }) : mitWert).slice().sort(function(a, b){ return wert(a) - wert(b); });
      var key = L.join(','); if (gesehen[key]) continue; gesehen[key] = 1;
      var kombis = [];
      (function such(start, akt){
        if (kombis.length >= 60000) return;
        if (akt.length === k){ kombis.push(akt.slice()); return; }
        for (var i = start; i <= L.length - (k - akt.length); i++){
          if (akt.length && wert(L[i]) === wert(akt[akt.length - 1])) continue;
          akt.push(L[i]); such(i + 1, akt); akt.pop();
        }
      })(0, []);
      kombis = mischen(kombis, rnd);
      for (var x = 0; x < kombis.length; x++){
        var w = kombis[x], gemeinsam = {};
        var moeglichP = punkte.every(function(p){
          gemeinsam[p] = mischen(ABC.split(''), rnd).filter(function(c){ return schritte[p].every(function(st){ return P[w[st]].abc[c]; }); });
          return gemeinsam[p].length > 0;
        });
        if (!moeglichP) continue;
        // verschiedene Buchstaben für die Punkte (Punkte mit wenig Auswahl zuerst)
        var folge = punkte.slice().sort(function(a, b){ return gemeinsam[a].length - gemeinsam[b].length; }), bv = {}, bel = {};
        var gelingt = (function setze(j){
          if (j === folge.length) return true;
          var p = folge[j];
          for (var q = 0; q < gemeinsam[p].length; q++){
            var c = gemeinsam[p][q]; if (bel[c]) continue;
            bel[c] = 1; bv[p] = c;
            if (setze(j + 1)) return true;
            delete bel[c]; delete bv[p];
          }
          return false;
        })(0);
        if (gelingt) return baue(w, bv);
      }
    }
    return null;
    function baue(wahl, bVon){
      var belegt = {}; Object.keys(bVon).forEach(function(p){ belegt[bVon[p]] = 1; });
      var frei = mischen(ABC.split('').filter(function(c){ return !belegt[c]; }), rnd), pb = [];
      for (var q = 0; q < 6; q++) pb.push(bVon[q] !== undefined ? bVon[q] : frei.pop());
      return { ziffer:String(ziffer), pfad:pfad.slice(), punkte:pb, karten:pfad.map(function(p, s){
        var e = P[wahl[s]], z = zeichen(e.w), stellen = [], x = wert(wahl[s]), m = mass === 0 ? laengeText(x, sp) : gewichtText(x, sp);
        z.forEach(function(ch, i){ if (ch === bVon[p]) stellen.push(i); });
        return { i:wahl[s], wort:e.w, h:e.h || '', b:bVon[p], pos:stellen[Math.floor(rnd() * stellen.length)], key:{ t:m[Math.floor(rnd() * m.length)], v:x } };
      }) };
    }
  }
  function reihe(art, unter, k, rnd, sp, eigene){
    sp = sp || SPRACHE;
    if (art === 'dynamik') return k > DYNAMIK.length ? null : ziehe(DYNAMIK.length, k, rnd).map(function(i){ return { t:DYNAMIK[i], v:i, dyn:true }; });
    if (art === 'monate') return k > 12 ? null : ziehe(12, k, rnd).map(function(i){ return { t:(MONATE[sp] || MONATE.de)[i], v:i }; });
    if (art === 'eigene'){ var L = eigene || []; return L.length < k ? null : ziehe(L.length, k, rnd).map(function(i){ return { t:L[i], v:i }; }); }
    if (art === 'abc'){
      var W = ABC_WOERTER[sp] || ABC_WOERTER.de;
      return ziehe(W.length, k, rnd).map(function(i){ return W[i]; }).sort(function(a, b){ return a.localeCompare(b, sp, { sensitivity:'base' }); })
        .map(function(w, i){ return { t:w, v:i }; });
    }
    var mk = null;
    if (art === 'zahlen') mk = unter === '20' ? function(){ var n = zahl(0, 20, rnd); return { t:String(n), v:n }; }
      : unter === '100' ? function(){ var n = zahl(1, 100, rnd); return { t:String(n), v:n }; }
      : unter === '1000' ? function(){ var n = zahl(10, 1000, rnd); return { t:tausend(n, sp), v:n }; }
      : unter === 'mio' ? function(){ var n = zahl(1000, 999999, rnd); return { t:tausend(n, sp), v:n }; }
      : unter === 'dezimal' ? function(){ var n = zahl(1, 199, rnd) * 5; return { t:dezimal(n / 100), v:n }; } : null;
    if (art === 'rechnen') mk = unter === 'pm20' ? function(){ return rechnung(20, rnd); } : unter === 'pm100' ? function(){ return rechnung(100, rnd); }
      : unter === 'mal' ? function(){ var a = zahl(1, 10, rnd), b = zahl(1, 10, rnd); return { t:a + ' · ' + b, v:a * b }; } : null;
    if (art === 'uhr') mk = unter === 'digital' ? function(){ var m = zahl(72, 263, rnd) * 5; return { t:zwei(Math.floor(m / 60)) + ':' + zwei(m % 60), v:m }; }
      : unter === 'analog' ? function(){ var m = zahl(12, 143, rnd) * 5; return { t:Math.floor(m / 60) + ':' + zwei(m % 60), v:m, uhr:m }; } : null;
    return mk ? verschiedene(k, mk) : null;
  }

  /* Das ganze Rätsel. o: { code, quelle ('musik' … oder 'eigene'), woerter (eigene Liste), art, unter, eigeneReihe, sprache }
     → { saetze:[{ ziffer, pfad, punkte, karten (richtige Reihenfolge, je mit key), farbe, anzeige (gemischt) }], pkReihe } oder { fehler } */
  function raetsel(o, seed){
    var rnd = zufall(seed), sp = o.sprache || SPRACHE, code = String(o.code || '');
    var P = o.quelle === 'eigene' ? (o.woerter || []) : pool(o.quelle, sp);
    var farben = mischen([0, 1, 2, 3, 4], rnd), genutzt = {}, saetze = [];
    for (var i = 0; i < code.length; i++){
      var gr = o.art === 'groessen';
      var s = gr ? satzGroessen(code[i], P, rnd, genutzt, o.unter === 'gewichte' ? 1 : 0, sp) : satz(code[i], P, rnd, genutzt);
      if (!s) return { fehler:gr ? 'groessen' : 'woerter' };
      s.karten.forEach(function(k){ genutzt[k.i] = 1; });
      var keys = gr ? s.karten.map(function(k){ return k.key; }) : reihe(o.art, o.unter, s.karten.length, rnd, sp, o.eigeneReihe);
      if (!keys) return { fehler:'reihe' };
      s.karten.forEach(function(k, j){ k.key = keys[j]; k.nr = j; });
      s.farbe = farben[i];
      s.anzeige = mischen(s.karten, rnd);
      // nicht schon in der richtigen Reihenfolge
      for (var v = 0; v < 20 && s.anzeige.every(function(k, j){ return k.nr === j; }); v++) s.anzeige = mischen(s.karten, rnd);
      saetze.push(s);
    }
    var ids = saetze.map(function(_, j){ return j; }), pk = mischen(ids, rnd);
    for (var w = 0; w < 20 && ids.length > 1 && pk.every(function(x, j){ return x === j; }); w++) pk = mischen(ids, rnd);
    return { saetze:saetze, pkReihe:pk };
  }
  function laengster(code){ return Array.from(String(code || '')).reduce(function(m, c){ return Math.max(m, (PFADE[c] || []).length); }, 0); }
  function karten(code){ return Array.from(String(code || '')).reduce(function(m, c){ return m + (PFADE[c] || []).length; }, 0); }
  return { zufall:zufall, mischen:mischen, PFADE:PFADE, THEMEN:THEMEN, DYNAMIK:DYNAMIK, gross:gross, zeichen:zeichen, abcVon:abcVon, pool:pool,
    eigeneWoerter:eigeneWoerter, satz:satz, satzGroessen:satzGroessen, GROESSE:GROESSE, reihe:reihe, raetsel:raetsel, laengster:laengster, karten:karten };
})();
/* KERN-ENDE */

/* ---------- Oberfläche ---------- */
var QUELLEN = [['musik', tx('Musikinstrumente')], ['tiere', tx('Tiere')], ['obst', tx('Obst und Gemüse')], ['fahrzeuge', tx('Fahrzeuge')], ['schule', tx('Schule')], ['eigene', tx('Eigene Wörter')]];
var VORNE = [['luecken', tx('Bild und Lücken')], ['wort', tx('Wort sichtbar')]];
var ARTEN = [['dynamik', tx('Lautstärke (pp … ff)')], ['zahlen', tx('Zahlen')], ['rechnen', tx('Rechnungen')], ['uhr', tx('Uhrzeiten')], ['monate', tx('Monate')],
  ['groessen', tx('Grössen')], ['abc', tx('ABC')], ['eigene', tx('Eigene Reihenfolge')]];
var UNTER = {
  zahlen:{ titel:tx('Zahlenraum'), fehlt:tx('Wähle links den Zahlenraum.'), l:[['20', tx('bis 20')], ['100', tx('bis 100')], ['1000', tx('bis 1000')], ['mio', tx('bis 1 Million')], ['dezimal', tx('Dezimalzahlen')]] },
  rechnen:{ titel:tx('Rechnungen'), fehlt:tx('Wähle links die Rechnungen.'), l:[['pm20', tx('Plus und Minus bis 20')], ['pm100', tx('Plus und Minus bis 100')], ['mal', tx('Einmaleins')]] },
  uhr:{ titel:tx('Uhr'), fehlt:tx('Wähle links, wie die Uhrzeit aussieht.'), l:[['digital', tx('Digital (07:35)')], ['analog', tx('Zeigeruhr')]] },
  groessen:{ titel:tx('Grösse'), fehlt:tx('Wähle links Längen oder Gewichte.'), l:[['laengen', tx('Längen (mm, cm, dm, m)')], ['gewichte', tx('Gewichte (g, kg, t)')]] }
};
var ORTE = [['hinten', tx('Auf der Rückseite')], ['vorne', tx('Vorne auf der Karte')]];
var FARBEN = ['#1F6FD1', '#E09A00', '#2E9B47', '#8E44B5', '#D8432F'];
var DYN_TEXT = { ppp:tx('ganz leise'), pp:tx('sehr leise'), p:tx('leise'), mp:tx('halbleise'), mf:tx('halblaut'), f:tx('laut'), ff:tx('sehr laut'), fff:tx('ganz laut') };
var NUR_BILD = /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}‍️\s]+$/u;
var SPALTEN = 3, ZEILEN = 6, ZELLE_B = 213, ZELLE_H = 158;
function esc(t){ return Labor.esc(t); }
function chips(name, liste, label){ return '<div class="zv-chips" role="radiogroup" aria-label="' + label + '">' + liste.map(function(a){ return '<label><input type="radio" name="' + name + '" value="' + a[0] + '"><span>' + a[1] + '</span></label>'; }).join('') + '</div>'; }
// Zeichen zur Farbe: Kreis, Dreieck, Quadrat, Stern, Raute
function symbol(i, g){
  var d = ['<circle cx="12" cy="12" r="9.5"/>', '<path d="M12 2.5 22.5 20.5h-21z"/>', '<rect x="3" y="3" width="18" height="18" rx="1.5"/>',
    '<path d="M12 1.8l3 6.4 7 .8-5.2 4.8 1.4 6.9L12 17.2l-6.2 3.5 1.4-6.9L2 9l7-.8z"/>', '<path d="M12 1.5 22.5 12 12 22.5 1.5 12z"/>'][i];
  return '<svg class="zv-sym" viewBox="0 0 24 24" width="' + g + '" height="' + g + '" fill="' + FARBEN[i] + '" aria-hidden="true">' + d + '</svg>';
}
var SCHLOSS = '<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="#1C2530" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="4" y="10.5" width="16" height="11" rx="2.2"/><path d="M8 10.5V7.2a4 4 0 0 1 8 0v3.3"/><circle cx="12" cy="15.6" r="1.5" fill="#1C2530" stroke="none"/><path d="M12 16.5v2"/></svg>';
function uhrSvg(m, g){
  var h = Math.floor(m / 60) % 12, mi = m % 60, aM = mi * 6, aH = (h + mi / 60) * 30, s = '';
  for (var i = 0; i < 12; i++){ var w = i * 30 * Math.PI / 180, r1 = i % 3 ? 40 : 36; s += '<line x1="' + (50 + Math.sin(w) * r1).toFixed(1) + '" y1="' + (50 - Math.cos(w) * r1).toFixed(1) + '" x2="' + (50 + Math.sin(w) * 45).toFixed(1) + '" y2="' + (50 - Math.cos(w) * 45).toFixed(1) + '" stroke-width="' + (i % 3 ? 2 : 3.5) + '"/>'; }
  function zeiger(a, l, b){ var w = a * Math.PI / 180; return '<line x1="50" y1="50" x2="' + (50 + Math.sin(w) * l).toFixed(1) + '" y2="' + (50 - Math.cos(w) * l).toFixed(1) + '" stroke-width="' + b + '" stroke-linecap="round"/>'; }
  return '<svg class="zv-uhr" viewBox="0 0 100 100" width="' + g + '" height="' + g + '" aria-hidden="true" stroke="#1C2530"><circle cx="50" cy="50" r="47" fill="#fff" stroke-width="3.5"/>' + s +
    zeiger(aH, 25, 6) + zeiger(aM, 37, 3.5) + '<circle cx="50" cy="50" r="3.5" fill="#1C2530" stroke="none"/></svg>';
}

var VORLAGE = '<div class="zv">' +
  tx('<header class="zv-kopf"><p class="augenbraue">Rätselgenerator</p><h1>Ziffern verbinden</h1>') +
    tx('<p>Karten ordnen, die eingekreisten Buchstaben der Reihe nach verbinden – die Linien zeichnen die Ziffern des Codes.</p></header>') +
  tx('<div class="zv-layout"><section class="zv-eingabe" aria-label="Eingaben">') +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">1</span><div><h2>Code</h2><p>1 bis 5 Ziffern. Jede Ziffer bekommt eine Farbe, einen Satz Karten und eine Punktekarte.</p></div></div>') +
      tx('<label class="feld-label" for="zvCode">Code</label>') +
      '<input type="text" id="zvCode" class="zv-code-eingabe" inputmode="numeric" maxlength="5" autocomplete="off" spellcheck="false">' +
      tx('<div class="zv-zeile"><button type="button" class="btn klein" id="zvCodeVorschlag">Code vorschlagen</button><span class="zv-info" id="zvCodeInfo" aria-live="polite"></span></div>') +
    '</div>' +
    tx('<div class="karte" id="zvWortKarte" hidden><div class="karte-kopf"><span class="stufe" aria-hidden="true">2</span><div><h2>Wörter auf den Karten</h2><p>Auf jeder Karte ist in einem Wort ein Buchstabe eingekreist.</p></div></div>') +
      tx('<p class="feld-label">Thema</p>') + chips('zvQuelle', QUELLEN, tx('Thema')) +
      '<div id="zvEigeneWoerterZeile" class="zv-abstand" hidden>' +
        tx('<label class="feld-label" for="zvEigeneWoerter">Eigene Wörter (eines pro Zeile)</label>') +
        '<textarea id="zvEigeneWoerter" class="zv-text" rows="7" maxlength="2000" spellcheck="true"></textarea>' +
        tx('<p class="hinweis">Mit Bild oder Hinweis davor: «🦒 Giraffe» oder «Hauptstadt der Schweiz = Bern». Je mehr verschiedene Buchstaben, desto besser.</p>') +
        '<p class="zv-info" id="zvWoerterInfo" aria-live="polite"></p>' +
      '</div>' +
      '<div id="zvVorneZeile" class="zv-abstand" hidden>' + tx('<p class="feld-label">So steht das Wort auf der Karte</p>') + chips('zvVorne', VORNE, tx('So steht das Wort auf der Karte')) +
        '<p class="hinweis" id="zvVorneInfo"></p></div>' +
    '</div>' +
    tx('<div class="karte" id="zvReiheKarte" hidden><div class="karte-kopf"><span class="stufe" aria-hidden="true">3</span><div><h2>Reihenfolge</h2><p>Woran die Kinder erkennen, in welcher Reihenfolge die Karten einer Farbe liegen.</p></div></div>') +
      tx('<p class="feld-label">Ordnen nach</p>') + chips('zvArt', ARTEN, tx('Ordnen nach')) +
      '<div id="zvUnterZeile" class="zv-abstand" hidden><p class="feld-label" id="zvUnterTitel"></p><div id="zvUnter"></div></div>' +
      '<div id="zvEigeneReiheZeile" class="zv-abstand" hidden>' +
        tx('<label class="feld-label" for="zvEigeneReihe">Eigene Reihenfolge – in der richtigen Reihenfolge, eines pro Zeile</label>') +
        '<textarea id="zvEigeneReihe" class="zv-text" rows="7" maxlength="1500" spellcheck="true"></textarea>' +
        '<p class="zv-info" id="zvReiheInfo" aria-live="polite"></p>' +
        tx('<label class="feld-label" for="zvRegel">So wird geordnet (für die Arbeitsanweisung)</label>') +
        '<input type="text" id="zvRegel" class="zv-eingabe-text" maxlength="80" autocomplete="off">' +
      '</div>' +
      '<div id="zvOrtZeile" class="zv-abstand" hidden>' + tx('<p class="feld-label">Wo steht das?</p>') + chips('zvOrt', ORTE, tx('Wo steht das?')) +
        '<p class="hinweis" id="zvOrtInfo"></p></div>' +
    '</div>' +
    tx('<div class="karte" id="zvBlattKarte" hidden><div class="karte-kopf"><span class="stufe" aria-hidden="true">4</span><div><h2>Arbeitsblatt</h2></div></div>') +
      tx('<label class="opt" id="zvHilfeZeile"><input type="checkbox" id="zvHilfe"><span>Hilfe auf dem Arbeitsblatt (Wörterliste, bei der Lautstärke die Bedeutung der Zeichen)</span></label>') +
      tx('<label class="opt"><input type="checkbox" id="zvZeichen"><span>Zu jeder Farbe ein Zeichen (Kreis, Dreieck, Quadrat, Stern, Raute) – auch schwarz-weiss gedruckt erkennbar</span></label>') +
    '</div>' +
  '</section>' +
  tx('<section class="zv-ausgabe" aria-label="Ergebnis">') +
    '<div id="zvMeldung" aria-live="polite"></div>' +
    '<div class="zv-werkzeug" id="zvWerkzeug" hidden>' +
      tx('<button type="button" class="btn klein" id="zvZeigeLoesung" aria-pressed="false">Lösung zeigen</button>') +
      tx('<button type="button" class="btn klein" id="zvNeu" title="Andere Buchstaben, Wörter und Reihenfolgen">Neu mischen</button>') +
      '<span class="abstand"></span>' + Labor.blattSchalterHtml() +
      tx('<label><input type="checkbox" id="zvMitLoesung"> mit Lösungsblatt</label>') +
      Digital.knopfHtml('zvDigital') +
      tx('<button type="button" class="btn klein primary" id="zvPdf">PDF herunterladen</button>') +
      tx('<button type="button" class="btn klein primary" id="zvHerunterladen" hidden title="Als HTML-Datei speichern, öffnen und drucken">Arbeitsblatt herunterladen</button>') +
    '</div>' +
    '<p class="zv-druckhinweis nur-bildschirm" id="zvDruckhinweis" hidden></p>' +
    '<div class="zv-blaetter" id="zvBlaetter">' +
      '<div class="zv-blattrahmen"><article class="zv-blatt" id="zvBlatt" hidden></article></div>' +
      '<div class="zv-blattrahmen zv-leer-rahmen" id="zvLeerRahmen" hidden><article class="zv-blatt zv-seite zv-leer" id="zvLeer">' +
        tx('<p>Diese Seite bleibt leer – damit beim beidseitigen Druck die Rückseiten genau hinter den Karten liegen.</p>') + '</article></div>' +
      '<div id="zvKarten" class="zv-kartenseiten"></div>' +
      '<div class="zv-blattrahmen zv-loesung-rahmen"><article class="zv-blatt zv-seite zv-loesungsblatt" id="zvLoesung" aria-hidden="true"></article></div>' +
    '</div>' +
  '</section></div></div>';

var SYMBOL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<rect x="4.5" y="1.5" width="15" height="21" rx="2.5"/><path d="M8.5 6.5h7v5.5h-7v5.5h7" stroke-width="2.2"/>' +
  '<circle cx="8.5" cy="6.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="6.5" r="1.3" fill="currentColor"/><circle cx="8.5" cy="12" r="1.3" fill="currentColor"/>' +
  '<circle cx="15.5" cy="12" r="1.3" fill="currentColor"/><circle cx="8.5" cy="17.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="17.5" r="1.3" fill="currentColor"/></svg>';

Labor.registriere({
  id:'ziffern-verbinden',
  titel:'Ziffern verbinden',
  kurz:'Karten ordnen, Buchstaben verbinden – die Linien zeichnen den Code',
  beschreibung:'Auf jeder Karte ist ein Buchstabe eingekreist. Wer die Karten einer Farbe richtig ordnet (nach Lautstärke, Zahlen, Uhrzeit, ABC oder einer eigenen Reihenfolge) und die Buchstaben auf der Punktekarte der Reihe nach verbindet, zeichnet eine Ziffer. Alle Ziffern zusammen ergeben den Code. Karten mit Rückseite, mit Lösungsblatt.',
  merkmale:['Code mit 1 bis 5 Ziffern', 'Reihenfolge auf der Rückseite', 'Mit Lösungsblatt'],
  symbol:SYMBOL,
  css:'raetsel/ziffern-verbinden/ziffern-verbinden.css',
  html:VORLAGE,
  start:starte
});

/* ===== Bedienung ===== */
function starte(bereich){
  var $ = function(s){ return bereich.querySelector(s); }, aus = false;
  var TAB = 'ziffern-verbinden-eingaben', OPT = 'ziffern-verbinden-einstellungen';
  // Keine Vorauswahl bei Thema, Darstellung, Reihenfolge und Ort; Hilfe und Zeichen angekreuzt
  var STANDARD = { quelle:'', vorne:'', art:'', unter:'', ort:'', hilfe:true, zeichen:true, mitLoesung:true, titelAn:true, anleitungAn:true };
  var st = { code:'', woerter:'', reihe:'', regel:'', seed:Math.floor(Math.random() * 1e9) + 1, opt:Object.assign({}, STANDARD) };
  try { var o = JSON.parse(localStorage.getItem(OPT)); if (o) Object.assign(st.opt, o); } catch(x){}
  try { var e = JSON.parse(sessionStorage.getItem(TAB)); if (e){ ['code', 'woerter', 'reihe', 'regel'].forEach(function(k){ st[k] = String(e[k] || ''); }); st.seed = +e.seed || st.seed; } } catch(x){}
  function gueltig(liste, v){ return liste.some(function(a){ return a[0] === v; }); }
  if (!gueltig(QUELLEN, st.opt.quelle)) st.opt.quelle = '';
  if (!gueltig(VORNE, st.opt.vorne)) st.opt.vorne = '';
  if (!gueltig(ARTEN, st.opt.art)) st.opt.art = '';
  if (!UNTER[st.opt.art] || !gueltig(UNTER[st.opt.art].l, st.opt.unter)) st.opt.unter = '';
  if (!gueltig(ORTE, st.opt.ort)) st.opt.ort = '';
  st.code = st.code.replace(/\D/g, '').slice(0, 5);
  var timer = 0;
  function speichernJetzt(){ clearTimeout(timer); timer = 0;
    try { sessionStorage.setItem(TAB, JSON.stringify({ code:st.code, woerter:st.woerter, reihe:st.reihe, regel:st.regel, seed:st.seed })); } catch(x){}
    try { localStorage.setItem(OPT, JSON.stringify(st.opt)); } catch(x){} }
  function speichern(){ clearTimeout(timer); timer = setTimeout(speichernJetzt, 200); }
  function meldung(art, html){ $('#zvMeldung').innerHTML = html ? '<div class="meldung ' + art + '">' + html + '</div>' : ''; }

  /* ---------- Eingaben verbinden ---------- */
  var warte = 0;
  function spaeter(){ speichern(); clearTimeout(warte); warte = setTimeout(zeichnen, 250); }
  $('#zvCode').value = st.code;
  $('#zvCode').addEventListener('input', function(){
    var v = this.value.replace(/\D/g, '').slice(0, 5);
    if (v !== this.value) this.value = v;
    st.code = v; spaeter();
  });
  $('#zvCodeVorschlag').addEventListener('click', function(){
    var c = ''; for (var i = 0; i < 4; i++) c += Math.floor(Math.random() * 10);
    st.code = c; $('#zvCode').value = c; speichern(); zeichnen();
  });
  [['#zvEigeneWoerter', 'woerter'], ['#zvEigeneReihe', 'reihe'], ['#zvRegel', 'regel']].forEach(function(x){
    $(x[0]).value = st[x[1]];
    $(x[0]).addEventListener('input', function(){ st[x[1]] = this.value; spaeter(); });
  });
  function radios(name, schluessel, nachher){
    [].forEach.call(bereich.querySelectorAll('input[name="' + name + '"]'), function(r){
      r.checked = r.value === st.opt[schluessel];
      r.addEventListener('change', function(){ if (!r.checked) return; st.opt[schluessel] = r.value; if (nachher) nachher(); speichern(); zeichnen(); });
    });
  }
  radios('zvQuelle', 'quelle');
  radios('zvVorne', 'vorne');
  radios('zvArt', 'art', function(){ st.opt.unter = ''; unterZeigen(); });
  radios('zvOrt', 'ort');
  function unterZeigen(){
    var u = UNTER[st.opt.art];
    $('#zvUnterZeile').hidden = !u;
    if (!u){ $('#zvUnter').innerHTML = ''; return; }
    $('#zvUnterTitel').textContent = u.titel;
    $('#zvUnter').innerHTML = chips('zvUnterWahl', u.l, u.titel);
    radios('zvUnterWahl', 'unter');
  }
  unterZeigen();
  [['#zvHilfe', 'hilfe'], ['#zvZeichen', 'zeichen'], ['#zvMitLoesung', 'mitLoesung']].forEach(function(x){
    $(x[0]).checked = !!st.opt[x[1]];
    $(x[0]).addEventListener('change', function(){ st.opt[x[1]] = this.checked; speichern(); if (x[1] !== 'mitLoesung') zeichnen(); });
  });
  Labor.blattSchalter(bereich, st.opt, function(){ speichern(); zeichnen(); });
  function loesungZeigen(an){
    $('#zvZeigeLoesung').setAttribute('aria-pressed', an ? 'true' : 'false');
    $('#zvLoesung').classList.toggle('zeigen', an); $('#zvLoesung').setAttribute('aria-hidden', an ? 'false' : 'true');
  }
  $('#zvZeigeLoesung').addEventListener('click', function(){ loesungZeigen(this.getAttribute('aria-pressed') !== 'true'); });
  $('#zvNeu').addEventListener('click', function(){ st.seed = Math.floor(Math.random() * 1e9) + 1; speichern(); zeichnen(); });

  /* ---------- Hilfen für das Blatt ---------- */
  function regelText(){
    var o = st.opt;
    if (o.art === 'dynamik') return tx('von ganz leise bis ganz laut');
    if (o.art === 'zahlen') return tx('von der kleinsten bis zur grössten Zahl');
    if (o.art === 'rechnen') return tx('vom kleinsten bis zum grössten Ergebnis');
    if (o.art === 'uhr') return tx('von der frühesten bis zur spätesten Uhrzeit');
    if (o.art === 'monate') return tx('von Januar bis Dezember');
    if (o.art === 'groessen') return o.unter === 'gewichte' ? tx('vom leichtesten bis zum schwersten Gewicht') : tx('von der kürzesten bis zur längsten Länge');
    if (o.art === 'abc') return tx('nach dem ABC');
    return st.regel.trim() || tx('in der richtigen Reihenfolge');
  }
  function schritte(n){
    var o = st.opt, regel = regelText();
    return [
      o.vorne === 'luecken' ? tx('Finde zu jedem Bild das Wort und schreibe es auf die Linien. Der Buchstabe im Kreis ist wichtig.') : tx('Auf jeder Karte ist ein Buchstabe eingekreist. Er ist wichtig.'),
      o.ort === 'hinten' ? tx('Sortiere die Karten nach Farben. Auf der Rückseite steht, wohin jede Karte gehört: Lege die Karten jeder Farbe in die richtige Reihenfolge – {regel}.', { regel:regel })
        : tx('Sortiere die Karten nach Farben. Oben rechts auf jeder Karte steht, wohin sie gehört: Lege die Karten jeder Farbe in die richtige Reihenfolge – {regel}.', { regel:regel }),
      tx('Verbinde auf der Punktekarte mit derselben Farbe die eingekreisten Buchstaben in dieser Reihenfolge. Es entsteht eine Ziffer.'),
      n > 1 ? tx('Schreibe jede Ziffer in das Kästchen mit derselben Farbe. So erhältst du den Code.') : tx('Schreibe die Ziffer in das Kästchen. Das ist der Code.')
    ];
  }

  /* ---------- Zeichnen ---------- */
  var R = null;
  function eigene(){ return Kern.eigeneWoerter(st.woerter); }
  function eigeneReihe(){ return st.reihe.split(/\n+/).map(function(z){ return z.replace(/\s+/g, ' ').trim(); }).filter(Boolean); }
  function zeigeSchritte(o, w, reiheListe){
    var codeOk = /^\d{1,5}$/.test(st.code);
    $('#zvWortKarte').hidden = !codeOk;
    $('#zvEigeneWoerterZeile').hidden = o.quelle !== 'eigene';
    var wortOk = !!o.quelle && (o.quelle !== 'eigene' || w.liste.length > 0);
    $('#zvVorneZeile').hidden = !wortOk;
    $('#zvReiheKarte').hidden = !codeOk || !wortOk || !o.vorne;
    unterSichtbar();
    $('#zvEigeneReiheZeile').hidden = o.art !== 'eigene';
    var artOk = !!o.art && (!UNTER[o.art] || !!o.unter) && (o.art !== 'eigene' || reiheListe.length > 0);
    $('#zvOrtZeile').hidden = !artOk;
    $('#zvBlattKarte').hidden = $('#zvReiheKarte').hidden || !artOk || !o.ort;
    $('#zvHilfeZeile').hidden = !(o.vorne === 'luecken' || o.art === 'dynamik');
    return codeOk;
  }
  function unterSichtbar(){ $('#zvUnterZeile').hidden = !UNTER[st.opt.art]; }
  function infos(o, w, reiheListe){
    var n = st.code.length, k = Kern.karten(st.code);
    $('#zvCodeInfo').textContent = n ? tx(n === 1 ? '1 Ziffer → {k} Karten' : '{n} Ziffern → {k} Karten', { n:n, k:k }) : '';
    $('#zvWoerterInfo').textContent = o.quelle === 'eigene' && (w.liste.length || w.fehler.length) ? tx('{n} Wörter', { n:w.liste.length }) +
      (w.fehler.length ? ' · ' + tx('nicht verwendet: {l}', { l:w.fehler.slice(0, 4).join(' · ') + (w.fehler.length > 4 ? ' …' : '') }) : '') : '';
    $('#zvReiheInfo').textContent = o.art === 'eigene' && reiheListe.length ? tx('{n} Einträge', { n:reiheListe.length }) : '';
    $('#zvVorneInfo').textContent = o.vorne === 'luecken' ? tx('Die Kinder finden das Wort zum Bild selbst; die Lücken zeigen, wie lang es ist.') : o.vorne === 'wort' ? tx('Das Wort steht auf der Karte; der Buchstabe ist eingekreist.') : '';
    $('#zvOrtInfo').textContent = o.ort === 'hinten' ? tx('Die Karten beidseitig drucken: an der langen Kante wenden, Originalgrösse (100 %).') : '';
  }
  function fehltText(o, w, reiheListe){
    var n = Kern.laengster(st.code);
    if (!st.code) return tx('Gib links einen Code ein (1 bis 5 Ziffern) oder lass dir einen vorschlagen.');
    if (!o.quelle) return tx('Wähle links ein Thema für die Wörter auf den Karten.');
    if (o.quelle === 'eigene' && w.liste.length < n) return tx('Schreib links mindestens {n} eigene Wörter (eines pro Zeile).', { n:n });
    if (!o.vorne) return tx('Wähle links, wie das Wort auf der Karte steht.');
    if (o.quelle === 'eigene' && o.vorne === 'luecken'){
      var ohne = w.liste.filter(function(x){ return !x.h; }).map(function(x){ return x.w; });
      if (ohne.length) return tx('Für «Bild und Lücken» braucht jedes Wort ein Bild oder einen Hinweis davor, z. B. «🦒 Giraffe» oder «Hinweis = Wort». Ohne: {l}', { l:ohne.slice(0, 6).join(', ') + (ohne.length > 6 ? ' …' : '') });
    }
    if (!o.art) return tx('Wähle links, wonach die Karten geordnet werden.');
    if (UNTER[o.art] && !o.unter) return UNTER[o.art].fehlt;
    if (o.art === 'groessen' && o.quelle === 'eigene') return tx('Die Grössen gehören zu den Bildern der Themen (z. B. das echte Gewicht des Apfels). Wähle ein Thema – oder bei eigenen Wörtern «Eigene Reihenfolge».');
    if (o.art === 'eigene'){
      if (reiheListe.length < n) return tx('Schreib links mindestens {n} Einträge für die Reihenfolge (einen pro Zeile).', { n:n });
      var g = {}, doppelt = reiheListe.filter(function(z){ var k = z.toLocaleLowerCase(); if (g[k]) return true; g[k] = 1; return false; });
      if (doppelt.length) return tx('Jeder Eintrag darf nur einmal vorkommen: {l}', { l:doppelt.join(', ') });
      if (reiheListe.some(function(z){ return Array.from(z).length > 40; })) return tx('Ein Eintrag ist zu lang (höchstens 40 Zeichen).');
    }
    if (!o.ort) return tx('Wähle links, wo die Reihenfolge steht.');
    return '';
  }
  function verstecken(){
    R = null;
    ['#zvBlatt', '#zvLeerRahmen', '#zvWerkzeug', '#zvDruckhinweis'].forEach(function(s){ $(s).hidden = true; });
    $('#zvBlatt').innerHTML = ''; $('#zvKarten').innerHTML = ''; $('#zvLoesung').innerHTML = ''; $('#zvLoesung').parentNode.hidden = true;
  }
  function zeichnen(){
    if (aus) return;
    var o = st.opt, w = eigene(), reiheListe = eigeneReihe();
    zeigeSchritte(o, w, reiheListe); infos(o, w, reiheListe);
    var fehlt = fehltText(o, w, reiheListe);
    if (fehlt){ verstecken(); meldung('info', '<p>' + esc(fehlt) + '</p>'); return; }
    var r = Kern.raetsel({ code:st.code, quelle:o.quelle, woerter:w.liste, art:o.art, unter:o.unter, eigeneReihe:reiheListe, sprache:Labor.sprache }, st.seed);
    if (r.fehler){
      verstecken();
      meldung('warnung', '<p>' + esc(r.fehler === 'woerter' ? tx('Mit diesen Wörtern lassen sich nicht genug verschiedene Buchstaben einkreisen. Ergänze Wörter mit anderen Buchstaben.')
        : r.fehler === 'groessen' ? tx('Mit den Bildern dieses Themas geht dieser Code nach Grössen nicht auf. Wähle ein anderes Thema, Längen statt Gewichte (oder umgekehrt) oder «Neu mischen».')
        : tx('Für diese Reihenfolge gibt es zu wenige Einträge.')) + '</p>');
      return;
    }
    meldung('');
    R = r;
    R.keyLaenge = 0; R.wortLaenge = 0;
    R.saetze.forEach(function(s){ s.karten.forEach(function(k){ R.wortLaenge = Math.max(R.wortLaenge, Kern.zeichen(k.wort).length); }); });
    R.saetze.forEach(function(s){ s.karten.forEach(function(k){ R.keyLaenge = Math.max(R.keyLaenge, Array.from(String(k.key.t)).length); }); });
    ['#zvBlatt', '#zvWerkzeug'].forEach(function(s){ $(s).hidden = false; });
    $('#zvLoesung').parentNode.hidden = false;
    $('#zvLeerRahmen').hidden = o.ort !== 'hinten';
    $('#zvDruckhinweis').hidden = o.ort !== 'hinten';
    $('#zvDruckhinweis').textContent = tx('Zum Drucken: beidseitig, an der langen Kante wenden, Originalgrösse (100 %). Seite 2 bleibt leer, damit die Rückseiten genau hinter den Karten liegen. Am besten zuerst ein Blatt ausprobieren.');
    $('#zvBlatt').innerHTML = arbeitsblatt();
    $('#zvKarten').innerHTML = kartenSeiten();
    $('#zvLoesung').innerHTML = loesungsblatt();
    $('#zvDigital').disabled = o.ort !== 'vorne';
    $('#zvDigital').title = o.ort !== 'vorne' ? tx('Nur wenn die Reihenfolge vorne auf den Karten steht') : '';
  }

  /* Punktekarte: Rahmen und (in der Lösung) der Weg als SVG, die Buchstaben als Kreise darüber */
  function punktekarte(s, mitWeg, k){
    k = k || 1;
    var f = FARBEN[s.farbe], W = 130 * k, H = 196 * k, X = [36, 94], Y = [56, 116, 176].map(function(y){ return y - 8; });
    function p(i){ return [X[i % 2] * k, Y[Math.floor(i / 2)] * k]; }
    function r(x){ return Math.round(x * 10) / 10; }
    return '<div class="zv-pk" style="width:' + r(W) + 'px;height:' + r(H) + 'px;--f:' + f + ';--g:' + r(36 * k) + 'px;--fs:' + r(19 * k) + 'px">' +
      '<svg class="zv-pk-svg" viewBox="0 0 ' + r(W) + ' ' + r(H) + '" width="' + r(W) + '" height="' + r(H) + '" aria-hidden="true">' +
      '<rect x="' + r(3 * k) + '" y="' + r(3 * k) + '" width="' + r(W - 6 * k) + '" height="' + r(H - 6 * k) + '" rx="' + r(12 * k) + '" fill="#fff" stroke="' + f + '" stroke-width="' + r(5 * k) + '"/>' +
      (mitWeg ? '<polyline points="' + s.pfad.map(function(i){ return p(i).map(r).join(','); }).join(' ') + '" fill="none" stroke="' + f + '" stroke-width="' + r(9 * k) + '" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>' : '') +
      '</svg>' +
      (st.opt.zeichen ? '<span class="zv-pk-sym" style="top:' + r(10 * k) + 'px">' + symbol(s.farbe, r(17 * k)) + '</span>' : '') +
      s.punkte.map(function(b, i){ var q = p(i); return '<span class="zv-pk-p" style="left:' + r(q[0]) + 'px;top:' + r(q[1]) + 'px">' + b + '</span>'; }).join('') +
      '</div>';
  }
  function codeKaesten(mitLoesung){
    return '<div class="zv-code"><span class="zv-schloss">' + SCHLOSS + '</span><span class="zv-code-felder">' + R.saetze.map(function(s, i){
      return '<span class="zv-cf" style="--f:' + FARBEN[s.farbe] + '">' + (st.opt.zeichen ? symbol(s.farbe, 18) : '') +
        '<span class="zv-cf-feld" data-i="' + i + '">' + (mitLoesung ? esc(s.ziffer) : '') + '</span></span>';
    }).join('') + '</span></div>';
  }
  function wortHtml(k, sichtbar, platz){
    var z = Kern.zeichen(k.wort), n = Math.max(z.length, R.wortLaenge || 0);   // gleich grosse Lücken und Buchstaben auf allen Karten
    var s = Math.max(8, Math.min(20, Math.floor(((platz || 170) - 29) / Math.max(1, n - 1)) - 4));
    return '<span class="zv-wort' + (sichtbar ? ' zv-sichtbar' : '') + '" style="--s:' + s + 'px">' + z.map(function(c, i){
      if (!/\p{L}/u.test(c)) return '<span class="zv-x">' + (c === ' ' ? '&nbsp;' : esc(c)) + '</span>';
      return '<span class="zv-s' + (i === k.pos ? ' zv-kreis' : '') + '">' + (sichtbar ? esc(c) : '') + '</span>';
    }).join('') + '</span>';
  }
  function bildHtml(k){
    if (!k.h) return '';
    return NUR_BILD.test(k.h) ? '<span class="zv-bild">' + esc(k.h) + '</span>' : '<span class="zv-bild zv-hinweis-text">' + esc(k.h) + '</span>';
  }
  // Schriftgrösse nach dem längsten Eintrag des Rätsels (n), damit alle Karten gleich aussehen
  function keyHtml(key, klein, n){
    if (key.uhr !== undefined) return uhrSvg(key.uhr, klein ? 40 : 92);
    var t = String(key.t);
    n = Math.max(n || 0, Array.from(t).length);
    var g = klein ? (n <= 4 ? 18 : n <= 8 ? 14 : 12) : (n <= 3 ? 46 : n <= 6 ? 34 : n <= 10 ? 25 : n <= 18 ? 19 : 15);
    return '<span class="zv-key' + (key.dyn ? ' zv-dyn' : '') + '" style="font-size:' + g + 'px">' + esc(t) + '</span>';
  }
  function zelle(i){ return { z:Math.floor(i / SPALTEN), s:i % SPALTEN }; }
  function karteVorne(k, s, pos){
    var vorne = st.opt.ort === 'vorne', ohneBild = !k.h;
    return '<div class="zv-karte' + (pos.s === 0 ? ' zv-l' : '') + (pos.z === 0 ? ' zv-o' : '') + (ohneBild ? ' zv-ohne-bild' : '') + '" style="grid-row:' + (pos.z + 1) + ';grid-column:' + (pos.s + 1) + ';--f:' + FARBEN[s.farbe] + '">' +
      '<div class="zv-kr"><div class="zv-k-oben">' + (st.opt.zeichen ? symbol(s.farbe, 16) : '<span></span>') + (vorne ? '<span class="zv-ecke">' + keyHtml(k.key, true, R.keyLaenge) + '</span>' : '') + '</div>' +
      '<div class="zv-k-mitte">' + bildHtml(k) + '</div>' +
      '<div class="zv-k-unten">' + wortHtml(k, st.opt.vorne === 'wort') + '</div></div></div>';
  }
  function karteHinten(k, s, pos){
    return '<div class="zv-karte zv-hinten" style="grid-row:' + (pos.z + 1) + ';grid-column:' + (SPALTEN - pos.s) + ';--f:' + FARBEN[s.farbe] + '">' +
      '<div class="zv-kr"><div class="zv-k-oben">' + (st.opt.zeichen ? symbol(s.farbe, 16) : '<span></span>') + '</div><div class="zv-k-key">' + keyHtml(k.key, false, R.keyLaenge) + '</div></div></div>';
  }
  function kartenSeiten(){
    var alle = [];
    R.saetze.forEach(function(s){ s.anzeige.forEach(function(k){ alle.push({ k:k, s:s }); }); });
    var pro = SPALTEN * ZEILEN, n = Math.ceil(alle.length / pro), html = '', hinten = st.opt.ort === 'hinten';
    for (var p = 0; p < n; p++){
      var teil = alle.slice(p * pro, (p + 1) * pro), zeilen = Math.ceil(teil.length / SPALTEN), raster = 'grid-template-rows:repeat(' + zeilen + ',' + ZELLE_H + 'px)';
      var kopf = function(t){ return '<p class="zv-seitenkopf">' + esc(t) + '</p>'; };
      html += '<div class="zv-blattrahmen"><article class="zv-blatt zv-seite zv-kartenseite" data-seite="' + p + '">' +
        kopf(n > 1 ? tx('Karten zum Ausschneiden · Seite {i} von {n}', { i:p + 1, n:n }) : tx('Karten zum Ausschneiden')) +
        '<div class="zv-raster" style="' + raster + '">' + teil.map(function(x, i){ return karteVorne(x.k, x.s, zelle(i)); }).join('') + '</div></article></div>';
      if (hinten) html += '<div class="zv-blattrahmen zv-rueck-rahmen"><p class="zv-seitenhinweis nur-bildschirm">' + esc(tx('Rückseite – gespiegelt, damit jede Rückseite beim beidseitigen Druck genau hinter ihrer Karte liegt.')) + '</p>' +
        '<article class="zv-blatt zv-seite zv-kartenseite zv-rueckseite">' + kopf(n > 1 ? tx('Rückseiten · Seite {i} von {n}', { i:p + 1, n:n }) : tx('Rückseiten')) +
        '<div class="zv-raster" style="' + raster + '">' + teil.map(function(x, i){ return karteHinten(x.k, x.s, zelle(i)); }).join('') + '</div></article></div>';
    }
    return html;
  }
  function hilfeHtml(){
    var o = st.opt; if (!o.hilfe) return '';
    var teile = [];
    if (o.vorne === 'luecken'){
      var g = {}, woerter = [];
      R.saetze.forEach(function(s){ s.karten.forEach(function(k){ var w = Kern.gross(k.wort); if (!g[w]){ g[w] = 1; woerter.push(w); } }); });
      woerter.sort(function(a, b){ return a.localeCompare(b, Labor.sprache); });
      teile.push('<p class="zv-hilfe-titel">' + esc(tx('Diese Wörter kommen vor:')) + '</p><p class="zv-hilfe-woerter">' + woerter.map(function(w){ return '<span>' + esc(w) + '</span>'; }).join('') + '</p>');
    }
    if (o.art === 'dynamik') teile.push('<p class="zv-hilfe-titel">' + esc(tx('Lautstärke:')) + '</p><p class="zv-hilfe-dyn">' + Kern.DYNAMIK.map(function(d){ return '<span><b class="zv-dyn">' + d + '</b> ' + esc(DYN_TEXT[d]) + '</span>'; }).join('') + '</p>');
    return teile.length ? '<div class="zv-hilfe">' + teile.join('') + '</div>' : '';
  }
  function titel(){ return tx('Ziffern verbinden'); }
  function arbeitsblatt(){
    var o = st.opt, n = R.saetze.length;
    return (o.titelAn ? '<h2>' + esc(titel()) + '</h2>' : '') +
      (o.anleitungAn ? '<ol class="zv-anleitung">' + schritte(n).map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' : '') +
      '<div class="zv-pks">' + R.pkReihe.map(function(i){ return punktekarte(R.saetze[i], false, 1); }).join('') + '</div>' +
      codeKaesten(false) + hilfeHtml();
  }
  function loesungsblatt(){
    var o = st.opt;
    return (o.titelAn ? '<h2>' + esc(tx('{t} – Lösung', { t:titel() })) + '</h2>' : '<p class="zv-anleitung-text"><b>' + esc(tx('Lösung')) + '</b></p>') +
      '<div class="zv-ls-gitter">' + R.saetze.map(function(s){
        return '<div class="zv-ls" style="--f:' + FARBEN[s.farbe] + '">' + punktekarte(s, true, 0.72) +
          '<div class="zv-ls-text"><p class="zv-ls-kopf">' + (o.zeichen ? symbol(s.farbe, 16) : '') + '<span>' + esc(tx('Ziffer {z}', { z:s.ziffer })) + '</span></p><ol class="zv-ls-liste">' +
          s.karten.map(function(k){
            var key = k.key.uhr !== undefined ? uhrSvg(k.key.uhr, 22) + ' ' + esc(k.key.t) : '<span class="' + (k.key.dyn ? 'zv-dyn' : '') + '">' + esc(k.key.t) + '</span>';
            return '<li><span class="zv-ls-key">' + key + '</span><span class="zv-ls-wort">' + Kern.zeichen(k.wort).map(function(c, i){ return i === k.pos ? '<b class="zv-ls-k">' + esc(c) + '</b>' : esc(c); }).join('') + '</span><b class="zv-ls-b">' + k.b + '</b></li>';
          }).join('') + '</ol></div></div>';
      }).join('') + '</div>' +
      '<div class="zv-ls-code"><span>' + esc(tx('Code:')) + '</span>' + codeKaesten(true) + '</div>';
  }

  /* ---------- PDF, Herunterladen, Digital ---------- */
  function blaetter(){
    var b = [$('#zvBlatt')];
    if (st.opt.ort === 'hinten') b.push($('#zvLeer'));
    [].forEach.call($('#zvKarten').querySelectorAll('.zv-kartenseite'), function(s){ b.push(s); });
    if (st.opt.mitLoesung) b.push($('#zvLoesung'));
    return b;
  }
  function druckVorbereiten(){ document.body.classList.toggle('mit-loesung', !!st.opt.mitLoesung); }
  window.addEventListener('beforeprint', druckVorbereiten);
  function fehler(t){ meldung('fehler', '<p>' + esc(t) + '</p>'); }
  function dateiname(){ return Labor.pdfName('Ziffern-verbinden', st.code); }
  Labor.pdfKnopf($('#zvPdf'), function(){ return R && { blaetter:blaetter(), name:dateiname() }; }, fehler);
  Digital.knopf($('#zvDigital'), function(){
    if (!R || st.opt.ort !== 'vorne') return null;
    loesungZeigen(false);
    var code = R.saetze.map(function(s){ return s.ziffer; }).join('');
    return { blatt:$('#zvBlaetter'), art:'ziffern-verbinden', titel:titel(), stift:true, werkzeug:'stift',
      weg:['.zv-loesung-rahmen', '.zv-leer-rahmen', '.zv-seitenhinweis'],
      erfolg:tx('Code:') + ' ' + code,
      messen:function(kopie, rechteck){
        [].forEach.call(kopie.querySelectorAll('.zv-kartenseite'), function(s){ s.style.cssText += ';margin-top:30px;padding-top:20px;border-top:2px dashed #B9C3CC'; });
        var felder = [];
        [].forEach.call(kopie.querySelectorAll('#zvBlatt .zv-cf-feld'), function(f){ var s = R.saetze[+f.dataset.i]; if (s) felder.push({ r:rechteck(f), l:s.ziffer }); });
        return { felder:felder };
      } };
  }, fehler);
  var speicherOrt = null;
  if (Labor.imArtefakt()){
    $('#zvPdf').hidden = true;
    Labor.claude('downloads').then(function(d){ if (!d || aus) return; speicherOrt = d; $('#zvHerunterladen').hidden = false; });
  }
  $('#zvHerunterladen').addEventListener('click', function(){
    if (!speicherOrt || !R) return;
    var name = dateiname().replace(/\.pdf$/, '.html');
    var inhalt = blaetter().map(function(b, i){ var k = b.cloneNode(true); k.removeAttribute('id'); k.removeAttribute('aria-hidden'); k.removeAttribute('hidden'); k.classList.remove('zeigen'); if (i) k.classList.add('neue-seite'); return k.outerHTML; }).join('');
    speicherOrt.save({ filename:name, data:Labor.blattDatei(tx('Ziffern verbinden'), inhalt, '.zv-loesungsblatt{display:block}') }).catch(function(e){
      if (e && e.code === 'declined') return;
      meldung('warnung', tx('<p>Das Speichern hat nicht geklappt') + (e && e.message ? ' (' + esc(e.message) + ')' : '') + '.</p>');
    });
  });

  zeichnen();
  return function stopp(){ aus = true; if (timer) speichernJetzt(); clearTimeout(warte); window.removeEventListener('beforeprint', druckVorbereiten); document.body.classList.remove('mit-loesung'); };
}
})();
