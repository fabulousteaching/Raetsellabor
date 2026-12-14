/* Rätsellabor – Generator «Regenbogengitter» (früher «Code-Schloss»)
   Ein Feld mit Buchstaben und Emojis. Daneben kleine Kästchen (2 × 2 Felder, 3 × 3 Punkte): An einem Punkt sitzt ein
   Emoji, an einem anderen das Schloss 🔐. Man sucht das Emoji im Feld und geht von dort genau so weit wie im Kästchen
   vom Emoji zum Schloss – dort steht ein Buchstabe. Die Emojis eines Themas haben verschiedene Farben (rot, orange,
   gelb, grün, blau, violett); die Farbpunkte beim Code geben die Reihenfolge der Buchstaben an. So entsteht der Code
   fürs Zahlenschloss. Arbeitsblatt, Lösungsblatt, PDF; am Bildschirm lässt sich der Code eintippen. */
(function(){
'use strict';
var tx = Labor.uebersetzer('code-schloss');

/* KERN-START */
var Kern = (function(){
  function zufall(seed){
    var s = (Math.imul(seed >>> 0 || 1, 2654435761) ^ 0x5bd1e995) >>> 0 || 1;
    function n(){ s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }
    for (var i = 0; i < 8; i++) n();
    return n;
  }
  function mischen(a, rnd){ for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Farben in Regenbogen-Reihenfolge: Sie bestimmen die Reihenfolge der Buchstaben im Code
  var REIHE = ['rot', 'orange', 'gelb', 'gruen', 'blau', 'violett'];
  var FARBE = { rot:'#E53935', orange:'#F57C00', gelb:'#FBC02D', gruen:'#7CB342', blau:'#1E88E5', violett:'#8E24AA' };
  /* Themen: je Farbe ein Emoji, das auf allen Geräten (Apple, Google, Microsoft) deutlich diese Farbe hat; dazu andere
     Emojis desselben Themas für die übrigen Felder (nie eines der Ziel-Emojis – jedes Ziel-Emoji steht genau einmal im Feld). */
  var THEMEN = [
    { id:'fruechte', name:'Früchte', ziel:{ rot:'🍓', orange:'🍊', gelb:'🍋', gruen:'🍏', blau:'🫐', violett:'🍇' }, andere:'🍌 🥝 🍈 🍉 🍍 🥭 🍑 🍒 🍐 🍎 🥥' },
    { id:'gemuese', name:'Gemüse', ziel:{ rot:'🍅', orange:'🥕', gelb:'🌽', gruen:'🥦', violett:'🍆' }, andere:'🥔 🧅 🧄 🥒 🥬 🍄 🌶️ 🥑 🥜 🌰' },
    { id:'tiere', name:'Tiere', ziel:{ rot:'🐞', orange:'🦊', gelb:'🐥', gruen:'🐸', blau:'🐳' }, andere:'🐶 🐱 🐭 🐰 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐵 🐧 🐢 🐌 🦔' },
    { id:'buecher', name:'Bücher', ziel:{ rot:'📕', orange:'📙', gelb:'📒', gruen:'📗', blau:'📘' }, andere:'📚 📓 📔 📖 ✏️ 📏 ✂️ 📎 🖍️ 🎒 📐' },
    { id:'herzen', name:'Herzen', ziel:{ rot:'❤️', orange:'🧡', gelb:'💛', gruen:'💚', blau:'💙', violett:'💜' }, andere:'🤍 🖤 🤎 💖 💗 💕 💝 💞' },
    { id:'formen', name:'Formen', ziel:{ rot:'🔴', orange:'🟠', gelb:'🟡', gruen:'🟢', blau:'🔵', violett:'🟣' }, andere:'⚫ ⚪ 🟥 🟧 🟨 🟩 🟦 🟪 🔺 🔷 ⭐' }
  ];
  function thema(id){ for (var i = 0; i < THEMEN.length; i++) if (THEMEN[i].id === id) return THEMEN[i]; return THEMEN[0]; }
  function farbenVon(id){ var T = thema(id); return REIHE.filter(function(f){ return T.ziel[f]; }); }
  // Eingabe → Code: Grossbuchstaben (auch Ä, Ö, Ü) und Ziffern; alles andere fällt weg
  // Sprache der Seite (Wörter und Sätze); in Node-Tests Deutsch
  var SPR = typeof Labor !== 'undefined' && Labor.sprache ? Labor.sprache : 'de';
  // Text → Zeichen: Grossbuchstaben (Ä, Ö, Ü bleiben, ß → SS, andere Akzente fallen weg: É → E, Œ → OE) und Ziffern
  function code(text){
    return String(text || '').normalize('NFC').replace(/ß/g, 'SS').toUpperCase().replace(/Œ/g, 'OE').replace(/Æ/g, 'AE')
      .replace(/[^0-9A-ZÄÖÜ]/g, function(c){ var o = c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return /^[A-Z]$/.test(o) ? o : ''; }).split('');
  }
  /* «Andere»: ein Wort fürs Buchstabenschloss (höchstens max Zeichen, nicht ausser). Mit saetze: bevorzugt Wörter, die zu
     möglichst vielen dieser Sätze passen (mindestens 3, sonst so vielen wie möglich); streng: nur solche, sonst null. */
  function zufallsWort(rnd, max, ausser, saetze, n, streng){
    var l = WOERTER.filter(function(w){ return w.length <= max && w !== ausser; });
    if (saetze && saetze.length){
      var wert = l.map(function(w){ var z = w.split(''); return saetze.filter(function(t){ return satzPasst(t, z, n); }).length; });
      var best = Math.max.apply(null, wert.concat(0));
      if (best) l = l.filter(function(w, i){ return wert[i] >= Math.min(3, best); });
      else if (streng) return null;
    }
    return l.length ? l[Math.floor(rnd() * l.length)] : null;
  }
  /* Buchstabenschloss mit 5 Rädern, je 10 Zeichen (wie das Schloss der Lehrperson): gemeinsamer Baustein gemeinsam/schloss.js.
     Hier nur die Wörter, die sich einstellen lassen – «Andere» schlägt nur diese vor. */
  var SCHLOSS = Buchstabenschloss.RAEDER, amSchloss = Buchstabenschloss.pruefen;
  var WOERTER = Buchstabenschloss.woerter(SPR);
  // Punkte am Rand eines Kästchens mit gr × gr Feldern (Ecken und Randpunkte), [x, y] von 0 bis gr, y nach unten
  function punkte(gr){ var l = []; for (var y = 0; y <= gr; y++) for (var x = 0; x <= gr; x++) if (!x || !y || x === gr || y === gr) l.push([x, y]); return l; }
  var PUNKTE = punkte(2);

  /* Satz im Feld: Liest man die Buchstaben Zeile für Zeile (ohne Emojis), ergeben sie den Satz. Der Code muss sich aus
     seinen Buchstaben legen lassen, und für die Emojis braucht es mindestens so viele Felder, wie der Code Zeichen hat.
     → { L (Buchstaben im Satz), maxL (höchstens im Feld), fehlt:[{ c, hat, braucht }] } */
  function satzPruefen(satz, codeZ, n){
    var hat = {}, braucht = {};
    satz.forEach(function(c){ hat[c] = (hat[c] || 0) + 1; });
    codeZ.forEach(function(c){ braucht[c] = (braucht[c] || 0) + 1; });
    var fehlt = Object.keys(braucht).filter(function(c){ return (hat[c] || 0) < braucht[c]; }).map(function(c){ return { c:c, hat:hat[c] || 0, braucht:braucht[c] }; });
    return { L:satz.length, maxL:n * n - codeZ.length, fehlt:fehlt };
  }
  var SAETZE = SPR === 'en' ? ['Bern is the capital city', 'Today we solve a puzzle', 'The lock will open soon', 'All children love puzzles',
      'The sun is shining brightly', 'Flowers bloom in the garden', 'The tiger sleeps at the zoo', 'We are looking for the secret code', 'An apple falls from the tree',
      'The pirate finds a treasure', 'My friend has a little dog', 'School starts at eight', 'The moon is shining bright', 'There is a light in the house']
    : SPR === 'it' ? ['Lugano si trova sul lago', 'Oggi risolviamo un enigma', 'Il lucchetto si apre presto', 'Tutti i bambini amano gli enigmi',
      'Il sole splende forte', 'In giardino crescono i fiori', 'La tigre dorme allo zoo', 'Cerchiamo il codice segreto', 'Una mela cade dall’albero',
      'Il pirata trova un tesoro', 'Il mio amico ha un cane', 'La scuola inizia alle otto', 'La luna brilla nella notte', 'In casa c’è la luce accesa']
    : SPR === 'fr' ? ['Berne est une belle ville', 'Aujourd’hui nous faisons une énigme', 'Le cadenas sera bientôt ouvert', 'Tous les enfants aiment les énigmes',
      'Le soleil brille très fort', 'Les fleurs poussent au jardin', 'Le tigre dort au zoo', 'Nous cherchons le code secret', 'Une pomme tombe de l’arbre',
      'Le pirate trouve un trésor', 'Mon ami a un petit chien', 'L’école commence à huit heures', 'La lune brille dans la nuit', 'Il y a de la lumière dans la maison']
    : ['Basel liegt am Rhein', 'Heute lösen wir ein Rätsel', 'Das Schloss ist bald offen', 'Alle Kinder lieben Rätsel', 'Die Sonne scheint warm',
    'Im Garten blühen Blumen', 'Der Tiger schläft im Zoo', 'Wir suchen den geheimen Code', 'Ein Apfel fällt vom Baum', 'Der Pirat findet einen Schatz',
    'Mein Freund hat einen Hund', 'Die Schule beginnt um acht', 'Der Mond scheint hell', 'Im Haus brennt Licht'];
  /* Sätze zu den Emoji-Themen: je 5, «Vorschlag» zeigt die des gewählten Themas. Jedes Thema hat einen kurzen Satz (bis 20
     Buchstaben, passt ins Feld 5 × 5), die anderen haben 23–31 Buchstaben (Feld 6 × 6). Gewählt so, dass zu jedem Thema
     mindestens 19 Wörter des Buchstabenschlosses zu 3 oder mehr Sätzen passen (Feld 6 × 6). */
  var THEMA_SAETZE = SPR === 'en' ? {
    fruechte:['Strawberries are red and sweet', 'The orange is full of juice', 'The lemon is sour', 'A green apple lies in the basket', 'Blueberries and grapes are blue'],
    gemuese:['Tomatoes ripen in the sun', 'The carrot grows in the soil', 'Corn is yellow', 'Broccoli looks like a tree', 'The aubergine is dark purple'],
    tiere:['The ladybird has seven black spots', 'The fox creeps through the forest', 'The frog croaks loudly', 'The little chick sits in the nest', 'The whale swims in the deep blue sea'],
    buecher:['We read an exciting book every day', 'It is calm and quiet in the library', 'The book has many colourful pages', 'Reading is fun', 'Thick books stand on the long shelf'],
    herzen:['I love you very much', 'Friends always stick together', 'With love everything is easier', 'My heart dances with joy', 'A smile makes everyone happy'],
    formen:['A circle has no corners', 'A square has four equal sides', 'A triangle has three corners', 'The full moon is round like a ball', 'We draw dots, lines and circles']
  } : SPR === 'it' ? {
    fruechte:['Le fragole sono rosse e dolci', 'L’arancia ha tanto succo', 'Il limone giallo è molto aspro', 'Una mela verde è nel cestino', 'Mirtilli e uva sono di colore blu'],
    gemuese:['I pomodori maturano al sole', 'La carota cresce nella terra', 'Il mais è giallo', 'Il broccolo sembra un alberello', 'La melanzana è di colore viola'],
    tiere:['La coccinella ha sette puntini', 'La volpe corre nel bosco', 'Il piccolo pulcino pigola nel nido', 'La rana gracida forte nello stagno', 'La balena nuota nel mare profondo'],
    buecher:['Ogni giorno leggiamo un libro', 'In biblioteca c’è molto silenzio', 'Il libro ha tante pagine colorate', 'Leggere è bello', 'Sullo scaffale ci sono libri grossi'],
    herzen:['Ti voglio tanto bene', 'Gli amici restano sempre insieme', 'Con amore tutto è più facile', 'Il mio cuore danza dalla gioia', 'Un sorriso rende tutti felici'],
    formen:['Un cerchio non ha angoli', 'Il quadrato ha quattro lati uguali', 'Il triangolo colorato ha tre angoli', 'La luna piena è rotonda come una palla', 'Disegniamo punti, linee e cerchi']
  } : SPR === 'fr' ? {
    fruechte:['Les fraises sont rouges et sucrées', 'L’orange a beaucoup de jus', 'Le citron est acide', 'Une pomme verte est dans le panier', 'Les myrtilles et les raisins sont bleus'],
    gemuese:['Les tomates mûrissent au soleil', 'La carotte pousse dans la terre', 'Le maïs est jaune', 'Le brocoli ressemble à un arbre', 'L’aubergine est violet foncé'],
    tiere:['La coccinelle a sept points', 'Le renard se faufile dans la forêt', 'Le poussin piaille', 'La grenouille coasse près de l’étang', 'La baleine nage dans la mer'],
    buecher:['Les élèves lisent un conte en classe', 'Il fait calme à la bibliothèque', 'Le livre a de belles pages colorées', 'Lire est amusant', 'Dans la salle, les enfants lisent'],
    herzen:['Je t’aime très fort', 'Les amis restent toujours ensemble', 'Avec amour tout est plus facile', 'Mon cœur danse de joie', 'Un sourire rend tout le monde heureux'],
    formen:['Un cercle est tout rond, sans coin', 'Le carré a quatre côtés égaux', 'Le triangle a trois coins', 'La lune est ronde comme une balle', 'Nous traçons des lignes et des points']
  } : {
    fruechte:['Erdbeeren sind rot und süss', 'Die Orange hat viel Saft', 'Die Zitrone ist gelb und sauer', 'Ein grüner Apfel liegt im Korb', 'Heidelbeeren und Trauben sind blau'],
    gemuese:['Tomaten reifen in der Sonne', 'Die Karotte wächst in der Erde', 'Maiskolben sind gelb', 'Broccoli sieht aus wie ein Baum', 'Die Aubergine ist dunkel violett'],
    tiere:['Der Marienkäfer hat sieben Punkte', 'Der Fuchs schleicht durch den Wald', 'Das Küken piepst im Nest', 'Der Frosch quakt laut am Teich', 'Der Wal schwimmt im tiefen Meer'],
    buecher:['Wir lesen jeden Tag ein Buch', 'In der Bibliothek ist es still', 'Das Buch hat viele bunte Seiten', 'Lesen macht allen Spass', 'Im Regal stehen dicke Bücher'],
    herzen:['Ich habe dich sehr lieb', 'Freunde halten immer zusammen', 'Mit Liebe geht alles leichter', 'Mein Herz tanzt vor lauter Freude', 'Ein Lächeln macht alle Menschen froh'],
    formen:['Ein Kreis hat keine Ecke', 'Ein Quadrat hat vier gleiche Seiten', 'Das bunte Dreieck hat drei Ecken', 'Der volle Mond ist rund wie ein Ball', 'Wir malen Punkte, Linien und Kreise']
  };
  function themaSaetze(id){ return THEMA_SAETZE[id] || []; }
  /* Weitere Sammlung (Rückgriff, wenn kein Satz des Themas passt): zu 61 Wörtern 2–5 Sätze zum Wort. Jeder enthält alle Buchstaben des
     Worts (so oft, wie es sie braucht), aber nicht das Wort selbst (sonst verriete das Feld die Lösung), und hat 8 bis 30
     Buchstaben – passt also ins Feld 6 × 6; die kürzesten (bis 19–22 Buchstaben) auch ins Feld 5 × 5. Alles geprüft.
     Für eigene Codewörter werden alle Sätze der Datenbank durchsucht, aus denen sich der Code legen lässt. */
  var THEMA = SPR !== 'de' ? {} : {
    ZOO:['Zebras und Robben wohnen dort', 'Zwei Robben spielen und toben', 'Zebras grasen, Affen toben froh', 'Zebras toben froh'],
    OHR:['Wir horchen auf jedes Geräusch', 'Leise Worte hört man schlecht', 'Hörst du das Rauschen vom Bach', 'Horch, wer ruft da'],
    UHR:['Der Zeiger dreht sich rundherum', 'Die Stunden gehen schnell vorbei', 'Der Wecker klingelt um halb acht', 'Es ist schon spät, hurra'],
    EIS:['Im Sommer schleckt man gern Glace', 'Vanille schmeckt am besten', 'Auf dem See friert es im Winter', 'Kalt ist es im Winter'],
    BUS:['Bitte einsteigen und festhalten', 'Die Fahrt durch die Stadt beginnt', 'Bitte schnell zusteigen'],
    HUT:['Die Sonne scheint, setz die Mütze auf', 'Auf dem Kopf hat er eine Mütze', 'Im Sommer schützt er gut'],
    KUH:['Auf der Alp hört man die Glocken', 'Frische Milch kommt vom Bauernhof', 'Im Stall kaut sie Heu'],
    SEE:['Wir baden im kühlen Wasser', 'Enten schwimmen am Ufer', 'Am Steg liegt ein Ruderboot'],
    TEE:['Heiss und süss trinkt man ihn gern', 'Mit Honig schmeckt er fein', 'Pfefferminze wärmt gut'],
    ZUG:['Auf den Schienen geht es zum Bahnhof', 'Im Tunnel wird es ganz dunkel', 'Ganz schnell zur Stadt'],
    RAD:['Wir fahren mit dem Velo zur Schule', 'Der Reifen braucht mehr Luft', 'Der Sattel ist zu hoch'],
    BAUM:['Im Wald wachsen hohe Buchen', 'Die Blätter fallen im Herbst um', 'Vögel bauen Nester im Ast', 'Die Wurzeln halten ihn fest im Boden', 'Hohe Buchen im Wald'],
    HAUS:['Unsere Wohnung hat einen Balkon', 'Das Dach schützt uns vor Regen', 'Hinter der Tür wartet unser Hund', 'Durch das Fenster scheint Licht', 'Das Dach schützt uns'],
    MOND:['Nachts kommen die Sterne hervor', 'Die Nacht kommt, es wird dunkel', 'Hoch oben am dunklen Himmel', 'Am Himmel leuchtet er rund und gross'],
    BALL:['Alle laufen zum Tor und jubeln', 'Beim Spielen rollt alles schnell', 'Lea wirft, Ben fängt alles', 'Alle jubeln beim Tor'],
    BUCH:['Bis zum Schluss bleibt es spannend', 'Bilder und Geschichten zum Lesen', 'Blättern und lesen macht Spass'],
    HUND:['Er bellt und wedelt mit dem Schwanz', 'Der Dackel holt den Stock zurück', 'Er schnuppert an der Wurst'],
    MAUS:['Klein und grau huscht sie umher', 'Unter dem Schrank wohnt ein Nager', 'Sie mag Käse und Nüsse'],
    NEST:['Drei Eier liegen gut versteckt', 'Hoch im Baum wohnen junge Spatzen', 'Die Küken piepsen laut'],
    BROT:['Der Bäcker backt am frühen Morgen', 'Mit Butter und Konfi schmeckt es', 'Frisch aus dem Ofen, mit Butter'],
    WALD:['Wir wandern über Laub und Moos', 'Der Wind rauscht in den Blättern', 'Pilze wachsen am Boden'],
    BERG:['Wir wandern bis zum Gipfel hinauf', 'Oben auf der Alp grasen Kühe', 'Gipfel über den Wolken'],
    MEER:['Am Strand rauschen die Wellen', 'Fische schwimmen im Wasser', 'Möwen kreisen über dem Strand', 'Wellen am Strand im Sommer'],
    ROSE:['Sie hat Dornen und duftet so fein', 'Rote Blüten duften im Sommer', 'Pass auf die Dornen auf'],
    HASE:['Schnell hoppelt er davon', 'Er hat lange Ohren und mag Salat'],
    KERZE:['Die Flamme flackert im Zimmer', 'Ein warmes Licht flackert im Kranz', 'Es flackert ganz leise'],
    INSEL:['Palmen wachsen am weissen Strand', 'Rundherum ist nur blaues Wasser', 'Ein Schiff legt an'],
    LAMPE:['Sie leuchtet hell auf dem Pult', 'Mama knipst das helle Licht an', 'Plötzlich ist es hell, Mama'],
    BIRNE:['Die gelbe Frucht ist saftig und süss', 'Reife Früchte hängen am Baum', 'Sie hängt reif am Baum'],
    KATZE:['Das Kätzchen spielt mit Wolle', 'Ein Kater klettert auf den Zaun', 'Mit ihren Krallen kratzt sie am Baum', 'Sie kratzt am Sofa'],
    PFERD:['Das Fohlen springt über die Weide', 'Auf dem Reitplatz üben wir traben', 'Hufe klappern auf dem Weg'],
    VOGEL:['Von Ast zu Ast fliegt er singend', 'Mit bunten Federn fliegt er davon', 'Er fliegt davon'],
    WOLKE:['Weiss und flockig schwebt sie oben', 'Sie sieht aus wie ein lockiges Schaf', 'Sie schwebt locker'],
    REGEN:['Grosse Tropfen fallen vom Himmel', 'Wir springen in jede Pfütze', 'Nimm den Schirm mit, es giesst'],
    BIENE:['Sie bringt Nektar in den Stock', 'Sie summt und brummt im Garten', 'Sie bringt Nektar heim'],
    ZEBRA:['Schwarz weiss gestreift, das bin ich', 'Bei den Giraffen tanzt es im Gras', 'Schwarz und weiss, das bin ich'],
    FUCHS:['Er ist schlau und frech', 'Frech schleicht er durch den Wald', 'Sein Fell ist rot und buschig'],
    FISCH:['Er schwimmt flink im Teich', 'Mit Flossen gleitet er durch Bäche', 'Flink schwimmt er davon'],
    MUSIK:['Wir trommeln und singen im Kreis', 'Im Takt klatschen und singen', 'Wir summen im Takt'],
    BASEL:['Die Fasnacht ist bunt und laut', 'Im Zolli sieht man Bären und Affen', 'Bunte Laternen und schräge Musik', 'Laute bunte Fasnacht'],
    APFEL:['Pflaumen schmecken sehr fein', 'Wir pflücken Pflaumen im Garten', 'Im Herbst pflücken alle Obst', 'Pflaumen sind lecker'],
    TIGER:['Die grosse Katze hat Streifen', 'Im Dschungel jagt eine Raubkatze', 'Gestreift schleicht er durchs Gras', 'Gestreift schleicht er'],
    BLUME:['Im Frühling blüht der Garten bunt', 'Die Rose duftet herrlich im Beet', 'Bunte Tulpen wachsen im Mai', 'Bunt blüht sie im Mai'],
    SONNE:['Die Strahlen wärmen den Sommertag', 'Im Sommer baden wir gern am See', 'Am Morgen wird es hell und schön', 'Sie scheint am Morgen'],
    STERN:['In der Nacht funkelt es oben', 'Nachts glitzert es am Himmel', 'Sie leuchten hell in der Nacht', 'Sie funkeln in der Nacht'],
    PIRAT:['Der Kapitän sucht einen Schatz', 'Ein Papagei sitzt auf der Schulter', 'Mit Augenklappe segelt er los, Ahoi', 'Ahoi, Kapitän am Ruder'],
    KUCHEN:['Die Schokolade schmilzt im Mund', 'Mit Schlagrahm und Kirschen, lecker', 'Frisch gebacken und lecker'],
    GARTEN:['Tomaten wachsen gross und rot', 'Wir graben Beete und pflanzen', 'Tulpen blühen, Gras wächst'],
    RAKETE:['Sie startet mit lautem Knall', 'Krachend startet sie ins Weltall', 'Sie startet mit Knall'],
    SCHNEE:['Wir fahren Schlitten am Hang', 'Weisse Flocken tanzen vom Himmel', 'Flocken fallen sacht'],
    FERIEN:['Wir fahren ans Meer und baden', 'Wir packen den Koffer für die Reise', 'Schulfrei, wir reisen'],
    SOMMER:['Wir schwimmen im See, so warm ist es', 'Am Morgen ist es schon warm', 'Sonnig und warm am Morgen'],
    WINTER:['Es schneit, wir fahren Ski', 'Wir trinken heissen Tee am Kamin', 'Es ist kalt, wir frieren'],
    HERBST:['Bunte Blätter schweben herab', 'Drachen steigen hoch, bei Wind', 'Bunte Blätter schweben'],
    BANANE:['Am Baum hängt eine ganze Staude', 'Die Schale ist gelb, innen ganz weich', 'Ein Affe nascht gern Obst'],
    FROSCH:['Im Schilf hockt er und quakt', 'Flink fängt er Mücken, so schnell', 'Im Schilf hockt er'],
    RITTER:['Mit Schwert und Schild reitet er', 'Er rettet die Prinzessin vom Turm', 'Er reitet zur Burg'],
    SCHULE:['Wir lernen lesen und schreiben', 'In der Pause rechnen alle zusammen', 'Im Unterricht lesen wir viel', 'Wir schreiben und lesen'],
    FREUND:['Wir helfen uns und teilen gerne', 'Zusammen lachen macht Freude', 'Du hilfst mir immer gern'],
    ZAUBER:['Zwei Tauben flattern aus dem Hut', 'Bravo, der Hase kommt zurück'],
    DRACHE:['Rauch steigt aus der Höhle', 'Feuer und Rauch kommen aus dem Maul', 'Ein Ritter wacht auf der Burg']
  };
  // passt der Satz zum Code? (Buchstaben reichen, passt ins Feld, enthält das Codewort nicht)
  function satzPasst(t, codeZ, n){ var z = code(t), p = satzPruefen(z, codeZ, n); return !p.fehlt.length && p.L <= p.maxL && p.L >= 8 && z.join('').indexOf(codeZ.join('')) < 0; }
  // warum passt der Satz nicht? '' = passt; sonst kurz, z. B. «zu lang für 5 × 5 · es fehlt O, ein zweites E»
  function satzGrund(t, codeZ, n, tr){
    tr = tr || function(s, w){ return s.replace(/\{(\w+)\}/g, function(m, k){ return w && k in w ? w[k] : m; }); };
    var z = code(t), p = satzPruefen(z, codeZ, n), g = [], ZAHL = ['', '', 'ein zweites {c}', 'ein drittes {c}', 'ein viertes {c}', 'ein fünftes {c}'];
    if (p.L > p.maxL) g.push(tr('zu lang für {n} × {n}', { n:n }));
    if (p.L < 8) g.push(tr('zu kurz'));
    if (p.fehlt.length){
      var l = p.fehlt.map(function(f){ return f.hat ? (f.braucht - f.hat > 1 ? tr('{n} weitere {c}', { n:f.braucht - f.hat, c:f.c }) : tr(ZAHL[f.braucht] || 'ein weiteres {c}', { c:f.c })) : f.c; }).join(', ');
      g.push(p.fehlt.length > 1 ? tr('es fehlen {l}', { l:l }) : tr('es fehlt {l}', { l:l }));
    }
    if (!g.length && z.join('').indexOf(codeZ.join('')) >= 0) g.push(tr('enthält das Codewort'));
    return g.join(' · ');
  }
  function themenSaetze(id, codeZ, n){ return themaSaetze(id).filter(function(t){ return satzPasst(t, codeZ, n); }); }
  // alle übrigen Sätze (zuerst die zum Codewort, dann die der anderen Themen, dann die ganze Sammlung), aus denen sich der Code legen lässt
  function andereSaetze(codeZ, n, id){
    var eigene = themaSaetze(id), alle = (THEMA[codeZ.join('')] || []).slice();
    Object.keys(THEMA_SAETZE).forEach(function(k){ if (k !== id) alle = alle.concat(THEMA_SAETZE[k]); });
    Object.keys(THEMA).forEach(function(w){ alle = alle.concat(THEMA[w]); });
    return alle.concat(SAETZE).filter(function(t, i, l){ return l.indexOf(t) === i && eigene.indexOf(t) < 0 && satzPasst(t, codeZ, n); });
  }
  // ein Satz, aus dem sich der Code legen lässt und der ins Feld passt – zuerst zum Emoji-Thema, sonst irgendeiner (sonst null)
  function satzVorschlag(codeZ, n, rnd, ausser, id){
    var l = themenSaetze(id, codeZ, n).filter(function(t){ return t !== ausser; });
    if (!l.length) l = andereSaetze(codeZ, n, id).filter(function(t){ return t !== ausser; });
    return l.length ? l[Math.floor(rnd() * l.length)] : null;
  }

  /* Rätsel planen. o: { code:[…], thema, n (Feld n × n), kaestchen (2, 3 oder 4: Kästchen mit so vielen Feldern je Seite),
     satz (auf Wunsch: Buchstaben, die im Feld der Reihe nach stehen sollen), seed }
     → { n, gr (Kästchengrösse), zellen:[{ typ:'e'|'b', t, ziel }] (Zeile für Zeile), ziele:[{ farbe, emoji, c, e:[x, y], l:[x, y], p, q }],
         reihe (Reihenfolge der Kästchen auf dem Blatt) } – oder null, wenn es nicht aufgeht.
     Für jedes Zeichen: ein Paar Punkte p (Emoji) → q (Schloss) im Kästchen; das Emoji kommt an eine freie Stelle e im
     Feld, das Zeichen genau um (q − p) daneben. Die Hälfte der übrigen Felder bekommt andere Emojis, der Rest Buchstaben.
     Bei Kästchen ab 3 × 3 liegen Emoji und Schloss nie direkt nebeneinander (die Symbole würden sich überdecken). */
  function planen(o){
    var rnd = zufall(o.seed), T = thema(o.thema), farben = farbenVon(o.thema), k = o.code.length, n = o.n, ziele = null;
    var gr = [2, 3, 4].indexOf(+o.kaestchen) >= 0 ? +o.kaestchen : 2, pkt = punkte(gr), paare = [];
    pkt.forEach(function(p){ pkt.forEach(function(q){
      if (p !== q && (gr === 2 || Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) >= 2)) paare.push([p, q]);
    }); });
    if (o.satz && o.satz.length) return mitSatz(o, rnd, T, farben, paare, gr);
    for (var versuch = 0; versuch < 200 && !ziele; versuch++){
      var belegt = {}, liste = [];
      for (var i = 0; i < k; i++){
        var gefunden = false;
        for (var t = 0; t < 400 && !gefunden; t++){
          var pq = paare[Math.floor(rnd() * paare.length)], dx = pq[1][0] - pq[0][0], dy = pq[1][1] - pq[0][1];
          var ex = Math.floor(rnd() * n), ey = Math.floor(rnd() * n), lx = ex + dx, ly = ey + dy;
          if (lx < 0 || ly < 0 || lx >= n || ly >= n || belegt[ex + ',' + ey] || belegt[lx + ',' + ly]) continue;
          // Abwechslung: möglichst jedes Kästchen mit einem anderen Weg
          if (t < 250 && liste.some(function(z){ return z.p[0] - z.q[0] === -dx && z.p[1] - z.q[1] === -dy; })) continue;
          belegt[ex + ',' + ey] = belegt[lx + ',' + ly] = true;
          liste.push({ farbe:farben[i], emoji:T.ziel[farben[i]], c:o.code[i], e:[ex, ey], l:[lx, ly], p:pq[0], q:pq[1] });
          gefunden = true;
        }
        if (!gefunden) break;
      }
      if (liste.length === k) ziele = liste;
    }
    if (!ziele) return null;
    var zellen = [];
    for (var j = 0; j < n * n; j++) zellen.push(null);
    ziele.forEach(function(z, i){
      zellen[z.e[1] * n + z.e[0]] = { typ:'e', t:z.emoji, ziel:i };
      zellen[z.l[1] * n + z.l[0]] = { typ:'b', t:z.c, ziel:i };
    });
    var frei = mischen(zellen.map(function(z, i){ return z ? -1 : i; }).filter(function(i){ return i >= 0; }), rnd);
    var anzahlEmoji = Math.max(0, Math.round(n * n / 2) - k), andere = mischen(T.andere.split(' '), rnd);
    var ziffern = o.code.every(function(c){ return /\d/.test(c); });
    var abc = (ziffern ? '0123456789' : 'ABCDEFGHIJKLMNOPRSTUVWZ').split('').concat(o.code, o.code);   // Code-Zeichen öfter – sie verraten nichts
    frei.forEach(function(pos, i){
      zellen[pos] = i < anzahlEmoji ? { typ:'e', t:andere[i % andere.length], ziel:-1 } : { typ:'b', t:abc[Math.floor(rnd() * abc.length)], ziel:-1 };
    });
    return { n:n, gr:gr, zellen:zellen, ziele:ziele, reihe:reihenfolge(k, rnd) };
  }
  function reihenfolge(k, rnd){   // Kästchen nicht in Code-Reihenfolge
    var reihe = [];
    for (var i = 0; i < k; i++) reihe.push(i);
    for (var m = 0; m < 20; m++){ mischen(reihe, rnd); if (k < 3 || reihe.some(function(x, i){ return x !== i; })) break; }
    return reihe;
  }
  /* Feld mit Satz: Zuerst werden die Emoji-Felder zufällig gewählt (so viele, wie nach dem Satz übrig sind); die übrigen
     Felder bekommen der Reihe nach die Buchstaben des Satzes. Dann sucht jedes Code-Zeichen einen Buchstaben im Satz, von
     dem aus ein Kästchen-Weg rückwärts auf ein freies Emoji-Feld führt. Geht das nicht auf, neue Emoji-Felder (bis 400-mal). */
  function mitSatz(o, rnd, T, farben, paare, gr){
    var n = o.n, k = o.code.length, L = o.satz.length, M = n * n - L;
    if (M < k) return null;
    var alle = [];
    for (var c = 0; c < n * n; c++) alle.push(c);
    for (var versuch = 0; versuch < 400; versuch++){
      var istE = {}, buchst = {}, b = 0, belegt = {}, liste = [];
      mischen(alle, rnd).slice(0, M).forEach(function(c){ istE[c] = true; });
      for (c = 0; c < n * n; c++) if (!istE[c]) buchst[c] = o.satz[b++];
      for (var i = 0; i < k; i++){
        var kand = [];
        Object.keys(buchst).forEach(function(cs){
          var l = +cs;
          if (buchst[l] !== o.code[i] || belegt[l]) return;
          paare.forEach(function(pq){
            var ex = l % n - (pq[1][0] - pq[0][0]), ey = Math.floor(l / n) - (pq[1][1] - pq[0][1]), e = ey * n + ex;
            if (ex >= 0 && ey >= 0 && ex < n && ey < n && istE[e] && !belegt[e]) kand.push({ pq:pq, l:l, e:e });
          });
        });
        if (!kand.length) break;
        // Abwechslung: möglichst ein Weg, den noch kein anderes Kästchen hat
        var neu = kand.filter(function(x){ return !liste.some(function(z){ return z.q[0] - z.p[0] === x.pq[1][0] - x.pq[0][0] && z.q[1] - z.p[1] === x.pq[1][1] - x.pq[0][1]; }); });
        var w = (neu.length ? neu : kand)[Math.floor(rnd() * (neu.length || kand.length))];
        belegt[w.l] = belegt[w.e] = true;
        liste.push({ farbe:farben[i], emoji:T.ziel[farben[i]], c:o.code[i], e:[w.e % n, Math.floor(w.e / n)], l:[w.l % n, Math.floor(w.l / n)], p:w.pq[0], q:w.pq[1] });
      }
      if (liste.length < k) continue;
      var andere = mischen(T.andere.split(' '), rnd), ai = 0, zellen = [];
      for (c = 0; c < n * n; c++){
        var ziel = -1;
        liste.forEach(function(z, j){ if (z.e[1] * n + z.e[0] === c || z.l[1] * n + z.l[0] === c) ziel = j; });
        zellen.push(istE[c] ? { typ:'e', t:ziel >= 0 ? liste[ziel].emoji : andere[ai++ % andere.length], ziel:ziel } : { typ:'b', t:buchst[c], ziel:ziel });
      }
      return { n:n, gr:gr, zellen:zellen, ziele:liste, reihe:reihenfolge(k, rnd), satz:true };
    }
    return null;
  }
  return { zufall:zufall, mischen:mischen, REIHE:REIHE, FARBE:FARBE, THEMEN:THEMEN, WOERTER:WOERTER, thema:thema, farbenVon:farbenVon,
    code:code, zufallsWort:zufallsWort, PUNKTE:PUNKTE, punkte:punkte, planen:planen, satzPruefen:satzPruefen, satzVorschlag:satzVorschlag, satzPasst:satzPasst, themenSaetze:themenSaetze, andereSaetze:andereSaetze, SAETZE:SAETZE, THEMA:THEMA,
    THEMA_SAETZE:THEMA_SAETZE, themaSaetze:themaSaetze, satzGrund:satzGrund, SCHLOSS:SCHLOSS, amSchloss:amSchloss };
})();
/* KERN-ENDE */

var TINTE = '#1C1714', BLAU = '#1593D6';
var FARBNAME = { rot:tx('rot'), orange:tx('orange'), gelb:tx('gelb'), gruen:tx('grün'), blau:tx('blau'), violett:tx('violett') };
var FELD = { 5:60, 6:52, 7:45 };   // Feldgrösse in Pixeln (je nach Anzahl Felder)
function esc(t){ return Labor.esc(t); }
function chips(name, liste){ return liste.map(function(x){ return '<label><input type="radio" name="' + name + '" value="' + x[0] + '"><span>' + x[1] + '</span></label>'; }).join(''); }

/* ---------- Zeichnen ---------- */
// Feld mit Buchstaben und Emojis; Lösung: Ziel-Emojis mit Ring in ihrer Farbe, Ziel-Buchstaben gelb hinterlegt
function feldHtml(R, loesung){
  var Z = FELD[R.n] || 48;
  return '<div class="cs-feld" style="--z:' + Z + 'px;grid-template-columns:repeat(' + R.n + ',var(--z))">' + R.zellen.map(function(z){
    var ring = loesung && z.ziel >= 0, farbe = ring ? Kern.FARBE[R.ziele[z.ziel].farbe] : '';
    return z.typ === 'e'
      ? '<span class="cs-z cs-emoji' + (ring ? ' cs-start' : '') + '"' + (ring ? ' style="--ring:' + farbe + '"' : '') + '>' + z.t + '</span>'
      : '<span class="cs-z cs-buchstabe' + (ring ? ' cs-ziel' : '') + '">' + esc(z.t) + '</span>';
  }).join('') + '</div>';
}
/* Kästchen: gr × gr Felder (Feld u Pixel), am Punkt p das Emoji, am Punkt q das Schloss. Die Linien laufen unter den
   Symbolen durch; ein weisser Kreis hinter jedem Symbol lässt sie dort aus (wie Lücken). Lösung: Buchstabe beim Schloss.
   Grössere Kästchen haben kleinere Felder, damit sie gleich viel Platz brauchen. */
var KAESTCHEN = { 2:{ u:42, rand:30, sym:30 }, 3:{ u:32, rand:24, sym:25 }, 4:{ u:25, rand:24, sym:22 } };
function figurHtml(z, loesung, gr){
  var K = KAESTCHEN[gr] || KAESTCHEN[2], u = K.u, rand = K.rand, s = gr * u, g = s + 2 * rand, linien = '';
  function pos(p){ return 'left:' + (rand + p[0] * u) + 'px;top:' + (rand + p[1] * u) + 'px;font-size:' + K.sym + 'px'; }
  for (var i = 1; i < gr; i++) linien += 'M' + (rand + i * u) + ' ' + rand + 'V' + (rand + s) + 'M' + rand + ' ' + (rand + i * u) + 'H' + (rand + s);
  var svg = '<svg class="cs-linien" width="' + g + '" height="' + g + '" viewBox="0 0 ' + g + ' ' + g + '" aria-hidden="true"><g fill="none" stroke="' + TINTE + '" stroke-width="2" stroke-linecap="square">' +
    '<rect x="' + rand + '" y="' + rand + '" width="' + s + '" height="' + s + '"/><path d="' + linien + '"/></g></svg>';
  // Lösungsbuchstabe neben dem Schloss, zur Mitte des Kästchens hin
  var lx = Math.sign(gr / 2 - z.q[0]), ly = Math.sign(gr / 2 - z.q[1]), weg = Math.min(30, u * 0.8);
  var l = loesung ? '<span class="cs-figur-l" style="left:' + (rand + z.q[0] * u + lx * weg) + 'px;top:' + (rand + z.q[1] * u + ly * weg) + 'px">' + esc(z.c) + '</span>' : '';
  return '<div class="cs-figur" style="width:' + g + 'px;height:' + g + 'px">' + svg +
    '<span class="cs-sym" style="' + pos(z.p) + '">' + z.emoji + '</span><span class="cs-sym" style="' + pos(z.q) + '">🔐</span>' + l + '</div>';
}
// Zahlenschloss mit k Rädchen (gezeichnet); Lösung: der Code in den Rädchen
function schlossSvg(k, zeichen){
  var rb = 26, gap = 4, bw = k * rb + (k - 1) * gap + 28, bh = 74, w = bw + 8, sh = 52, h = sh + bh + 6, x0 = (w - bw) / 2;
  var t = '<svg class="cs-schloss" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' +
    '<path d="M' + (w / 2 - bw * 0.3) + ' ' + (sh + 4) + 'V' + (sh * 0.62) + 'a' + (bw * 0.3) + ' ' + (sh * 0.5) + ' 0 0 1 ' + (bw * 0.6) + ' 0V' + (sh + 4) + '" fill="none" stroke="#9AA0A6" stroke-width="9" stroke-linecap="round"/>' +
    '<rect x="' + x0 + '" y="' + sh + '" width="' + bw + '" height="' + bh + '" rx="16" fill="#26221F"/>';
  for (var i = 0; i < k; i++){
    var x = x0 + 14 + i * (rb + gap);
    t += '<rect x="' + x + '" y="' + (sh + 16) + '" width="' + rb + '" height="' + (bh - 32) + '" rx="4" fill="#EDEAE6"/>';
    if (zeichen) t += '<text x="' + (x + rb / 2) + '" y="' + (sh + bh / 2) + '" text-anchor="middle" dominant-baseline="central" font-size="20" font-weight="700" fill="#26221F" style="font-family:var(--blatt-schrift)">' + esc(zeichen[i]) + '</text>';
  }
  return t + '</svg>';
}
// Code: Farbpunkte in Regenbogen-Reihenfolge, darunter je eine Linie; Lösung: Emoji über dem Punkt, Zeichen auf der Linie
function codeHtml(R, loesung){
  return '<div class="cs-code' + (loesung ? ' mit-emoji' : '') + '"><span class="cs-code-titel">' + tx('Code:') + '</span><div class="cs-punkte">' + R.ziele.map(function(z){
    return '<div class="cs-stelle">' + (loesung ? '<span class="cs-stelle-emoji">' + z.emoji + '</span>' : '') +
      '<span class="cs-punkt" style="background:' + Kern.FARBE[z.farbe] + '"></span><span class="cs-strich">' + (loesung ? esc(z.c) : '') + '</span></div>';
  }).join('') + '</div></div>';
}

var VORLAGE = '<div class="cs">' +
  tx('<header class="cs-kopf"><p class="augenbraue">Rätselgenerator</p><h1>Regenbogengitter</h1>') +
    tx('<p>Ein Feld mit Buchstaben und Emojis: Jedes Kästchen zeigt, wie weit es vom Emoji bis zum Buchstaben ist. Die Farben der Emojis geben die Reihenfolge – so entsteht der Code fürs Schloss.</p></header>') +
  tx('<div class="cs-layout"><section class="cs-eingabe" aria-label="Eingaben">') +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">1</span><div><h2>Code</h2><p>Das Lösungswort fürs Schloss.</p></div></div>') +
      tx('<label class="feld-label" for="csCode">Code</label>') +
      '<div class="cs-code-zeile"><input type="text" id="csCode" maxlength="20" autocomplete="off" spellcheck="false">' +
        tx('<button type="button" class="btn klein" id="csZufall" title="Ein anderes Wort vorschlagen">Andere</button></div>') +
      tx('<p class="hinweis">3 bis 6 Buchstaben oder Ziffern – so viele, wie das Thema Farben hat. «Andere» schlägt deutsche Wörter vor, die sich am Buchstabenschloss einstellen lassen.</p>') +
      '<div class="cs-zaehler" id="csZaehler" aria-live="polite"></div>' +
      Buchstabenschloss.raederHtml(tx) +
    '</div>' +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">2</span><div><h2>Emojis</h2><p>Jedes Thema hat Emojis in passenden Farben.</p></div></div>') +
      tx('<div class="cs-themen" role="radiogroup" aria-label="Emoji-Thema">') + Kern.THEMEN.map(function(T){
        return '<label><input type="radio" name="csThema" value="' + T.id + '"><span><i aria-hidden="true">' + Kern.farbenVon(T.id).map(function(f){ return T.ziel[f]; }).join('') + '</i><b>' + esc(tx(T.name)) + '</b></span></label>';
      }).join('') + '</div>' +
    '</div>' +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">3</span><div><h2>Feld und Kästchen</h2></div></div>') +
      tx('<p class="feld-label">Buchstaben im Feld</p><div class="cs-chips" role="radiogroup" aria-label="Buchstaben im Feld">') + chips('csFeldArt', [['zufall', tx('zufällig')], ['satz', tx('ein Satz')]]) + '</div>' +
      tx('<div id="csSatzTeil" hidden><label class="feld-label" for="csSatz">Satz</label>') +
        '<div class="cs-code-zeile"><input type="text" id="csSatz" class="cs-satz-feld" maxlength="80" autocomplete="off" spellcheck="false">' +
        tx('<button type="button" class="btn klein" id="csSatzVorschlag" title="Einen Satz vorschlagen, der zum Code passt">Vorschlag</button></div>') +
        '<div class="cs-satz-liste" id="csSatzListe" aria-live="polite"></div>' +
        tx('<p class="hinweis">Liest man die Buchstaben im Feld der Reihe nach (Zeile für Zeile, Emojis auslassen), ergeben sie diesen Satz. Die Buchstaben des Codes müssen darin vorkommen. «Vorschlag» zeigt fünf Sätze zum Emoji-Thema – wählbar sind die, aus denen sich der Code legen lässt.</p>') +
        '<div class="cs-zaehler" id="csSatzInfo" aria-live="polite"></div></div>' +
      tx('<p class="feld-label">Feld</p><div class="cs-chips" role="radiogroup" aria-label="Grösse des Felds">') + chips('csN', [[5, tx('5 × 5 · leicht')], [6, '6 × 6'], [7, tx('7 × 7 · schwer')]]) + '</div>' +
      tx('<p class="feld-label">Kästchen</p><div class="cs-chips" role="radiogroup" aria-label="Grösse der Kästchen">') + chips('csKaestchen', [[2, tx('2 × 2 · leicht')], [3, '3 × 3'], [4, tx('4 × 4 · schwer')]]) + '</div>' +
      tx('<p class="hinweis">Grössere Kästchen haben längere Wege (bis 4 Felder weit).</p>') +
    '</div>' +
  '</section>' +
  tx('<section class="cs-ausgabe" aria-label="Ergebnis">') +
    '<div id="csMeldung" aria-live="polite"></div>' +
    '<div class="cs-werkzeug">' +
      tx('<button type="button" class="btn klein" id="csZeigeLoesung" aria-pressed="false">Lösung zeigen</button>') +
      tx('<button type="button" class="btn klein" id="csNeu" title="Feld und Kästchen neu verteilen">Neu mischen</button>') +
      '<span class="abstand"></span>' + Labor.blattSchalterHtml() +
      tx('<label class="blatt-schalter" title="Das gezeichnete Zahlenschloss unter dem Code zeigen"><input type="checkbox" id="csSchlossAn"> Schloss</label>') +
      tx('<label><input type="checkbox" id="csMitLoesung"> mit Lösungsblatt</label>') +
      Digital.knopfHtml('csDigital') +
      tx('<button type="button" class="btn klein primary" id="csPdf">PDF herunterladen</button>') +
      tx('<button type="button" class="btn klein primary" id="csHerunterladen" hidden title="Als HTML-Datei speichern, öffnen und drucken">Arbeitsblatt herunterladen</button>') +
    '</div>' +
    '<div class="cs-inhalt" id="csInhalt">' +
      tx('<div class="karte cs-spiel"><div><h2>Am Bildschirm lösen</h2><p id="csSpielText">Tippe den Code ein – unter jedem Farbpunkt ein Zeichen.</p></div><div class="cs-eingaben" id="csEingaben"></div></div>') +
      '<div class="cs-rahmen"><article class="cs-blatt" id="csBlatt"></article></div>' +
      '<div class="cs-rahmen cs-loesungs-rahmen"><article class="cs-blatt cs-loesungsblatt" id="csLoesung" aria-hidden="true"></article></div>' +
    '</div>' +
  '</section></div></div>';

var SYMBOL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M7.5 10.5V7.5a4.5 4.5 0 0 1 9 0v3"/><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8.5 15.5h1M11.5 15.5h1M14.5 15.5h1"/></svg>';

Labor.registriere({
  id:'code-schloss',
  titel:'Regenbogengitter',
  frueher:'Code-Schloss',
  kurz:'Emojis suchen, Wege gehen, den Code knacken',
  beschreibung:'Ein Feld mit Buchstaben und Emojis: Jedes Kästchen zeigt, wie weit es vom Emoji zum Buchstaben ist. Die Farben der Emojis geben die Reihenfolge – so entsteht der Code fürs Schloss. Mit Lösungsblatt.',
  merkmale:['Eigener Code (3–6 Zeichen)', 'Emoji-Themen in Regenbogenfarben', 'Am Bildschirm lösbar', 'Mit Lösungsblatt'],
  symbol:SYMBOL,
  css:'raetsel/codeschloss/codeschloss.css',
  html:VORLAGE,
  start:starte
});

/* ===== Bedienung ===== */
function starte(bereich){
  var $ = function(s){ return bereich.querySelector(s); }, aus = false;
  var TAB = 'code-schloss-eingaben', OPT = 'code-schloss-einstellungen';
  // feldArt: zufällige Buchstaben oder ein Satz (satz: der eingegebene Text). Keine Vorauswahl: Thema, Art, Feld und Kästchen
  // wählt die Lehrperson selbst ('' = noch nicht gewählt); n und kaestchen als Zahl
  var STANDARD = { thema:'', n:'', kaestchen:'', feldArt:'', schlossAn:true, mitLoesung:true, titelAn:true, anleitungAn:true }, ZAHL = { n:true, kaestchen:true };
  var st = { code:'', satz:'', seed:Math.floor(Math.random() * 1e9) + 1, opt:Object.assign({}, STANDARD) };
  try { var o = JSON.parse(localStorage.getItem(OPT)); if (o) Object.assign(st.opt, o); } catch(x){}
  try { var e = JSON.parse(sessionStorage.getItem(TAB)); if (e){ st.code = String(e.code || ''); st.satz = String(e.satz || ''); st.seed = +e.seed || st.seed; } } catch(x){}
  if (['zufall', 'satz'].indexOf(st.opt.feldArt) < 0) st.opt.feldArt = '';
  if (!Kern.THEMEN.some(function(T){ return T.id === st.opt.thema; })) st.opt.thema = '';
  st.opt.n = [5, 6, 7].indexOf(+st.opt.n) < 0 ? '' : +st.opt.n;
  st.opt.kaestchen = [2, 3, 4].indexOf(+st.opt.kaestchen) < 0 ? '' : +st.opt.kaestchen;
  var timer = 0;
  function speichernJetzt(){ clearTimeout(timer); timer = 0;
    try { sessionStorage.setItem(TAB, JSON.stringify({ code:st.code, satz:st.satz, seed:st.seed })); } catch(x){}
    try { localStorage.setItem(OPT, JSON.stringify(st.opt)); } catch(x){} }
  function speichern(){ clearTimeout(timer); timer = setTimeout(speichernJetzt, 200); }
  function meldung(art, html){ $('#csMeldung').innerHTML = html ? '<div class="meldung ' + art + '">' + html + '</div>' : ''; }
  var warte = 0;
  function baldZeichnen(){ clearTimeout(warte); warte = setTimeout(zeichnen, 250); }

  /* ---------- Eingaben ---------- */
  function radios(name, k, nachher){
    [].forEach.call(bereich.querySelectorAll('input[name="' + name + '"]'), function(r){
      r.checked = r.value === String(st.opt[k]);
      r.addEventListener('change', function(){ if (!r.checked) return; st.opt[k] = ZAHL[k] ? +r.value : r.value; speichern(); if (nachher) nachher(); zeichnen(); });
    });
  }
  // höchstens so viele Zeichen, wie das Thema Farben hat (ohne Thema: so viele, wie ein Thema höchstens hat)
  function maxZeichen(){ return st.opt.thema ? Kern.farbenVon(st.opt.thema).length : Kern.REIHE.length; }
  function codeJetzt(){ return Kern.code(st.code).slice(0, maxZeichen()); }
  // Satz im Feld: beim ersten Mal einen passenden Satz vorschlagen (sobald Thema und Feld gewählt sind)
  function satzArtZeigen(){
    var an = st.opt.feldArt === 'satz';
    $('#csSatzTeil').hidden = !an;
    if (an && !st.satz.trim() && st.opt.thema && st.opt.n){
      st.satz = Kern.satzVorschlag(codeJetzt(), st.opt.n, Kern.zufall(st.seed + 9), null, st.opt.thema) || Kern.themaSaetze(st.opt.thema)[0] || Kern.SAETZE[0];
      $('#csSatz').value = st.satz; speichern();
    }
  }
  // Die Satz-Liste erscheint nur nach «Vorschlag»; ändert sich Thema, Feld oder Art, verschwindet sie
  function ohneListe(){ vorschlaegeZeigen(null); }
  radios('csThema', 'thema', function(){ ohneListe(); satzArtZeigen(); }); radios('csN', 'n', function(){ ohneListe(); satzArtZeigen(); }); radios('csKaestchen', 'kaestchen'); radios('csFeldArt', 'feldArt', function(){ ohneListe(); satzArtZeigen(); });
  $('#csSatz').value = st.satz; satzArtZeigen();
  $('#csSatz').addEventListener('input', function(){ st.satz = this.value; speichern(); baldZeichnen(); });
  /* ---------- Satz-Vorschläge ----------
     «Vorschlag» zeigt die 5 Sätze zum Emoji-Thema (Kern.THEMA_SAETZE): wählbar die, aus denen sich der Code legen lässt und
     die ins Feld passen; die übrigen ausgegraut mit Grund. Passt keiner, Sätze aus der übrigen Sammlung. Nur nach dem Klick. */
  function satzWaehlen(t){ st.satz = t; $('#csSatz').value = t; speichern(); listeMarkieren(); zeichnen(); }
  function listeMarkieren(){ [].forEach.call($('#csSatzListe').querySelectorAll('button'), function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-satz') === st.satz ? 'true' : 'false'); }); }
  function knopf(t, grund){
    return '<button type="button" class="cs-satz-knopf" data-satz="' + esc(t) + '" aria-pressed="false"' + (grund ? ' disabled' : '') + '>' + esc(t) +
      (grund ? '<small> – ' + esc(grund) + '</small>' : '') + '</button>';
  }
  // eigene: Sätze des Themas (mit Grund, falls sie nicht passen); andere: passende aus der Sammlung; null = Liste weg
  function vorschlaegeZeigen(eigene, z, n, andere, kopf){
    if (!eigene){ $('#csSatzListe').innerHTML = ''; return; }
    var h = '<p>' + esc(kopf) + '</p>' + eigene.map(function(t){ return knopf(t, Kern.satzGrund(t, z, n, tx)); }).join('');
    if (andere) h += andere.length ? '<p>' + tx('Keiner passt zu «{z}» – diese Sätze aus der Sammlung schon:', { z:esc(z.join('')) }) + '</p>' + andere.map(function(t){ return knopf(t, ''); }).join('')
      : '<p class="warnung">' + (n < 7 ? tx('Für «{z}» passt kein Satz aus der Sammlung (in ein grösseres Feld passen längere Sätze). Schreib einen eigenen Satz, in dem alle Buchstaben des Codes vorkommen.', { z:esc(z.join('')) })
        : tx('Für «{z}» passt kein Satz aus der Sammlung. Schreib einen eigenen Satz, in dem alle Buchstaben des Codes vorkommen.', { z:esc(z.join('')) })) + '</p>';
    $('#csSatzListe').innerHTML = h;
    listeMarkieren();
  }
  $('#csSatzListe').addEventListener('click', function(ev){ var b = ev.target.closest('button'); if (b && !b.disabled) satzWaehlen(b.getAttribute('data-satz')); });
  $('#csSatzVorschlag').addEventListener('click', function(){
    var z = codeJetzt(), n = st.opt.n, T = Kern.thema(st.opt.thema);
    if (z.length < 3 || !st.opt.thema || !n) return;
    var eigene = Kern.themaSaetze(T.id), gute = Kern.themenSaetze(T.id, z, n);
    var andere = gute.length ? null : Kern.mischen(Kern.andereSaetze(z, n, T.id), Kern.zufall(Date.now())).slice(0, 6);
    vorschlaegeZeigen(eigene, z, n, andere, tx('Sätze zum Thema «{t}» – zum Auswählen anklicken:', { t:tx(T.name) }));
    var wahl = gute.length ? gute : andere, neu = wahl.filter(function(t){ return t !== st.satz; });
    if (neu.length) satzWaehlen(neu[Math.floor(Math.random() * neu.length)]);
  });
  $('#csCode').value = st.code;
  $('#csCode').addEventListener('input', function(){ st.code = this.value; speichern(); ohneListe(); baldZeichnen(); });
  /* «Andere»: ein Wort fürs Buchstabenschloss. Mit eigenem Satz zuerst eines, das zu diesem Satz passt; sonst eines, zu dem
     möglichst viele Sätze des Themas passen – und passt der Satz dann nicht mehr, kommt (ohne Liste) ein passender. */
  $('#csZufall').addEventListener('click', function(){
    // ohne Thema: ein Wort, das zu jedem Thema passt (so viele Zeichen, wie das kleinste Thema Farben hat)
    var max = st.opt.thema ? maxZeichen() : Math.min.apply(null, Kern.THEMEN.map(function(T){ return Kern.farbenVon(T.id).length; })), alt = Kern.code(st.code).join(''), rnd = Kern.zufall(Date.now()), n = st.opt.n, satzArt = st.opt.feldArt === 'satz' && !!n, w = null;
    if (satzArt && Kern.code(st.satz).length) w = Kern.zufallsWort(rnd, max, alt, [st.satz], n, true);
    if (!w) w = Kern.zufallsWort(rnd, max, alt, Kern.themaSaetze(st.opt.thema), n);
    if (!w) return;
    st.code = w; $('#csCode').value = w; ohneListe();
    if (satzArt && !Kern.satzPasst(st.satz, codeJetzt(), n)){ var t = Kern.satzVorschlag(codeJetzt(), n, rnd, null, st.opt.thema); if (t){ st.satz = t; $('#csSatz').value = t; } }
    speichern(); zeichnen();
  });
  // Schloss unter dem Code (Häkchen in der Leiste über dem Blatt, Standard an)
  $('#csSchlossAn').checked = st.opt.schlossAn !== false;
  $('#csSchlossAn').addEventListener('change', function(){ st.opt.schlossAn = this.checked; speichern(); zeichnen(); });
  $('#csMitLoesung').checked = !!st.opt.mitLoesung;
  $('#csMitLoesung').addEventListener('change', function(){ st.opt.mitLoesung = this.checked; speichern(); });
  Labor.blattSchalter(bereich, st.opt, function(){ speichern(); zeichnen(); });
  $('#csNeu').addEventListener('click', function(){ st.seed = Math.floor(Math.random() * 1e9) + 1; speichern(); zeichnen(); });
  $('#csZeigeLoesung').addEventListener('click', function(){ var an = this.getAttribute('aria-pressed') !== 'true'; this.setAttribute('aria-pressed', an ? 'true' : 'false'); zeichnen(); });

  /* ---------- Rätsel ---------- */
  var R = null, eingabeSchluessel = '';
  function anleitung(z){
    var ziffern = z.every(function(c){ return /\d/.test(c); });
    return tx('Jedes Kästchen zeigt einen Weg. Suche sein Emoji im grossen Feld. Gehe von dort so viele Felder nach oben, unten, links oder rechts wie im Kästchen vom Emoji bis zum Schloss 🔐.') + ' ' +
      (ziffern ? tx('Dort steht eine Ziffer. Schreibe sie unter den Punkt mit der Farbe des Emojis. Wie heisst der Code?') : tx('Dort steht ein Buchstabe. Schreibe ihn unter den Punkt mit der Farbe des Emojis. Wie heisst der Code?')) +
      (R && R.satz ? ' ' + tx('Zum Schluss: Lies alle Buchstaben im Feld der Reihe nach, Zeile für Zeile – sie ergeben einen Satz.') : '');
  }
  function titel(){ return tx('Regenbogengitter'); }
  function blattHtml(R, z, loesung, kopf){
    var o = st.opt;
    return (o.titelAn ? '<h2>' + esc(titel()) + (kopf ? ' ' + tx('– Lösung') : '') + '</h2>' : (kopf ? tx('<p class="cs-anleitung"><b>Lösung</b></p>') : '')) +
      (o.anleitungAn && !kopf ? '<p class="cs-anleitung">' + esc(anleitung(z)) + '</p>' : '') +
      '<div class="cs-haupt"><div class="cs-links">' + feldHtml(R, loesung) + codeHtml(R, loesung) +
        (o.schlossAn !== false ? '<div class="cs-schloss-platz">' + schlossSvg(z.length, loesung ? z : null) + (loesung ? '<span class="cs-jubel" aria-hidden="true">🥳</span>' : '') + '</div>' : '') + '</div>' +
      '<div class="cs-figuren">' + R.reihe.map(function(i){ return figurHtml(R.ziele[i], loesung, R.gr); }).join('') + '</div></div>' +
      (kopf && R.satz ? '<p class="cs-satz-loesung">' + tx('Satz im Feld:') + ' <b>' + esc(st.satz.trim()) + '</b></p>' : '');
  }
  // Was muss links noch gewählt werden? '' = alles gewählt
  function fehltNoch(){
    var o = st.opt;
    if (!o.thema) return tx('ein Emoji-Thema');
    if (!o.feldArt) return tx('die Art der Buchstaben im Feld');
    if (!o.n) return tx('die Grösse des Felds');
    if (!o.kaestchen) return tx('die Grösse der Kästchen');
    return '';
  }
  function zeichnen(){
    if (aus) return;
    var o = st.opt, max = maxZeichen(), alle = Kern.code(st.code), z = alle.slice(0, max), T = o.thema ? Kern.thema(o.thema) : null, h = '';
    $('#csSatzVorschlag').disabled = !o.thema || !o.n;
    if (alle.length > max) h += '<p class="warnung">' + (T ? tx('«{t}» hat {n} Farben – es werden die ersten {n} Zeichen verwendet.', { t:esc(tx(T.name)), n:max }) : tx('Höchstens {n} Zeichen – es werden die ersten {n} verwendet.', { n:max })) + '</p>';
    if (z.length && z.length < 3) h += tx('<p class="warnung">Es braucht mindestens 3 Zeichen.</p>');
    if (z.length >= 3) h += Buchstabenschloss.infoHtml(z, tx, esc);
    $('#csZaehler').innerHTML = z.length ? '<p class="cs-zaehler-haupt ' + (z.length >= 3 ? 'ok' : 'fehlt') + '">' + tx('Code: {c} ({n} Zeichen)', { c:'<b>' + esc(z.join('')) + '</b>', n:z.length }) + '</p>' + h : '';
    var leer = z.length < 3;
    ['#csZeigeLoesung', '#csNeu', '#csPdf', '#csDigital', '#csHerunterladen'].forEach(function(s){ $(s).disabled = leer; });
    if (leer){
      R = null; $('#csInhalt').hidden = true;
      meldung('info', '<p>' + tx('Gib links den Code ein – 3 bis {n} Buchstaben oder Ziffern.', { n:max }) + '</p>');
      return;
    }
    var fehlt = fehltNoch();
    if (fehlt){
      R = null; $('#csInhalt').hidden = true; $('#csSatzInfo').innerHTML = '';
      ['#csZeigeLoesung', '#csNeu', '#csPdf', '#csDigital', '#csHerunterladen'].forEach(function(s){ $(s).disabled = true; });
      meldung('info', '<p>' + tx('Wähle links {x}.', { x:fehlt }) + '</p>');
      return;
    }
    // Satz im Feld: Lässt sich der Code aus seinen Buchstaben legen, und passt er ins Feld?
    var satzZ = null;
    if (o.feldArt === 'satz'){
      satzZ = Kern.code(st.satz);
      var pr = Kern.satzPruefen(satzZ, z, o.n), passt = [5, 6, 7].filter(function(n){ return satzZ.length <= n * n - z.length; })[0];
      $('#csSatzInfo').innerHTML = satzZ.length ? '<p class="cs-zaehler-haupt ' + (pr.fehlt.length || pr.L > pr.maxL ? 'fehlt' : 'ok') + '">' + tx('{n} Buchstaben', { n:'<b>' + pr.L + '</b>' }) +
        (pr.L > pr.maxL ? tx(' – im Feld {g} × {g} haben höchstens {m} Platz.', { g:o.n, m:pr.maxL }) : ' · ' + tx('{n} Felder für Emojis', { n:o.n * o.n - pr.L })) + '</p>' +
        (!pr.fehlt.length && pr.L <= pr.maxL && pr.L < o.n * o.n * 0.35 ? tx('<p class="warnung">Der Satz ist kurz – im Feld stehen viele Emojis. Ein kleineres Feld passt besser.</p>') : '') : '';
      var problem = '';
      if (!satzZ.length) problem = tx('<p>Gib links den Satz ein, der im Feld stehen soll.</p>');
      else if (pr.fehlt.length) problem = '<p>' + tx('Der Code «{z}» lässt sich aus diesem Satz nicht legen:', { z:esc(z.join('')) }) + ' ' + pr.fehlt.map(function(f){
          return f.hat ? tx('«{c}» kommt nur {h}-mal vor, der Code braucht es {b}-mal', { c:esc(f.c), h:f.hat, b:f.braucht }) : tx('«{c}» kommt im Satz nicht vor', { c:esc(f.c) });
        }).join(', ') + '. ' + (Kern.satzVorschlag(z, o.n, Kern.zufall(1), null, o.thema) ? tx('Ändere den Satz oder den Code – oder nimm einen «Vorschlag».') : tx('Ändere den Satz oder den Code.')) + '</p>';
      else if (pr.L > pr.maxL) problem = '<p>' + tx('Der Satz hat {n} Buchstaben – im Feld {g} × {g} haben höchstens {m} Platz, weil es noch {e} Felder für die Emojis braucht.', { n:pr.L, g:o.n, m:pr.maxL, e:z.length }) + ' ' +
        (passt ? tx('Wähle das Feld {p} × {p} oder kürze den Satz.', { p:passt }) : tx('Kürze den Satz.')) + '</p>';
      // Steht das Codewort im Satz, ist es im Feld schon zu lesen (wie bei den Vorschlägen ausgeschlossen)
      else if (satzZ.join('').indexOf(z.join('')) >= 0) problem = '<p>' + tx('Der Satz enthält das Codewort «{z}» – im Feld wäre der Code schon zu lesen. Ändere den Satz oder den Code.', { z:esc(z.join('')) }) + '</p>';
      if (problem){ R = null; $('#csInhalt').hidden = true; ['#csZeigeLoesung', '#csNeu', '#csPdf', '#csDigital', '#csHerunterladen'].forEach(function(s){ $(s).disabled = true; }); meldung(satzZ.length ? 'warnung' : 'info', problem); return; }
    }
    R = Kern.planen({ code:z, thema:o.thema, n:o.n, kaestchen:o.kaestchen, satz:satzZ, seed:st.seed });
    if (!R){
      $('#csInhalt').hidden = true;
      meldung('warnung', satzZ ? tx('<p>Mit diesem Satz finde ich keine Anordnung, bei der alle Wege aufgehen. Versuche ein anderes Feld, kleinere Kästchen oder «Neu mischen».</p>') : tx('<p>Das Feld ist zu klein für diesen Code. Wähle ein grösseres Feld.</p>'));
      return;
    }
    meldung('', ''); $('#csInhalt').hidden = false;
    var zeige = $('#csZeigeLoesung').getAttribute('aria-pressed') === 'true';
    $('#csBlatt').innerHTML = blattHtml(R, z, zeige, false);
    $('#csLoesung').innerHTML = blattHtml(R, z, true, true);
    eingabenZeigen(z);
  }

  /* ---------- Am Bildschirm lösen: je Farbpunkt ein Feld ---------- */
  function eingabenZeigen(z){
    var schluessel = st.opt.thema + '|' + z.join('');
    if (schluessel === eingabeSchluessel) return;
    eingabeSchluessel = schluessel;
    $('#csEingaben').innerHTML = R.ziele.map(function(ziel, i){
      return '<label class="cs-eingabe-stelle"><span class="cs-punkt" style="background:' + Kern.FARBE[ziel.farbe] + '"></span>' +
        '<input type="text" maxlength="1" autocomplete="off" spellcheck="false" data-i="' + i + '" aria-label="' + esc(tx('Zeichen {i} (Punkt {f})', { i:i + 1, f:FARBNAME[ziel.farbe] || ziel.farbe })) + '"></label>';
    }).join('');
    pruefen();
  }
  function pruefen(){
    if (!R) return;
    var felder = [].slice.call($('#csEingaben').querySelectorAll('input')), voll = true, richtig = true;
    felder.forEach(function(f, i){
      var v = Kern.code(f.value).join(''), ok = v === R.ziele[i].c;
      if (!v) voll = false;
      if (!ok) richtig = false;
      f.classList.toggle('falsch', !!v && !ok && felder.every(function(x){ return x.value; }));
    });
    $('#csSpielText').innerHTML = richtig ? tx('<b>Geschafft! 🥳</b> Das Schloss ist offen.') : voll ? tx('Noch nicht ganz – prüfe die rot markierten Zeichen.') : tx('Tippe den Code ein – unter jedem Farbpunkt ein Zeichen.');
    $('#csEingaben').classList.toggle('offen', richtig);
  }
  $('#csEingaben').addEventListener('input', function(ev){
    var f = ev.target; if (!f.matches('input')) return;
    f.value = Kern.code(f.value).join('').slice(-1);
    if (f.value){ var n = f.parentNode.nextSibling; if (n) n.querySelector('input').focus(); }
    pruefen();
  });
  $('#csEingaben').addEventListener('keydown', function(ev){
    var f = ev.target; if (!f.matches('input') || ev.key !== 'Backspace' || f.value) return;
    var v = f.parentNode.previousSibling; if (v){ ev.preventDefault(); var i = v.querySelector('input'); i.value = ''; i.focus(); pruefen(); }
  });

  /* ---------- PDF, Herunterladen ---------- */
  function druckVorbereiten(){ document.body.classList.toggle('mit-loesung', !!st.opt.mitLoesung); }
  window.addEventListener('beforeprint', druckVorbereiten);
  function fehler(t){ meldung('fehler', '<p>' + esc(t) + '</p>'); }
  // vor dem PDF «Lösung zeigen» ausschalten, damit das Arbeitsblatt ohne Lösung ins PDF kommt
  function ohneLoesung(){ var k = $('#csZeigeLoesung'); if (k.getAttribute('aria-pressed') === 'true'){ k.setAttribute('aria-pressed', 'false'); zeichnen(); } }
  Labor.pdfKnopf($('#csPdf'), function(){ ohneLoesung(); return R && { blaetter:[$('#csBlatt'), st.opt.mitLoesung && $('#csLoesung')], name:Labor.pdfName('Regenbogengitter', '') }; }, fehler);
  /* Digital lösen: Unter jedem Farbpunkt beim Code ein Feld für sein Zeichen; mit dem Stift lassen sich die Wege im Feld
     einzeichnen. Mit Satz im Feld: dazu eine Antwort für den Satz (die Anleitung auf dem Blatt fragt danach). */
  Digital.knopf($('#csDigital'), function(){
    ohneLoesung();
    if (!R) return null;
    var z = R.ziele.map(function(ziel){ return ziel.c; }), satz = R.satz ? st.satz.trim() : '';
    return { blatt:$('#csBlatt'), art:'code-schloss', titel:titel(), stift:true, werkzeug:'stift',
      erfolg:tx('Code:') + ' ' + z.join('') + (satz ? ' · ' + tx('Satz im Feld:') + ' ' + satz : ''),
      messen:function(kopie, rechteck){
        var felder = [], antworten = satz ? [{ frage:tx('Lösungssatz'), loesung:satz, art:'text' }] : [];
        [].forEach.call(kopie.querySelectorAll('.cs-code .cs-strich'), function(f, i){ if (z[i]) felder.push({ r:rechteck(f), l:z[i] }); });
        if (felder.length < z.length){ felder = []; antworten.unshift({ frage:tx('Lösungscode'), loesung:z.join(''), art:'text' }); }   // Rückfall, falls das Blatt anders aussieht
        var teile = {};
        if (felder.length) teile.felder = felder;
        if (antworten.length) teile.antworten = antworten;
        return teile;
      } };
  }, fehler);
  var speicherOrt = null;
  if (Labor.imArtefakt()){
    $('#csPdf').hidden = true;
    Labor.claude('downloads').then(function(d){ if (!d || aus) return; speicherOrt = d; $('#csHerunterladen').hidden = false; });
  }
  $('#csHerunterladen').addEventListener('click', function(){
    if (!speicherOrt || !R) return;
    ohneLoesung();
    var name = Labor.pdfName('Regenbogengitter', '').replace(/\.pdf$/, '.html');
    var inhalt = [$('#csBlatt'), st.opt.mitLoesung && $('#csLoesung')].filter(Boolean).map(function(b, i){ var k = b.cloneNode(true); k.removeAttribute('id'); k.removeAttribute('aria-hidden'); if (i) k.classList.add('neue-seite'); return k.outerHTML; }).join('');
    speicherOrt.save({ filename:name, data:Labor.blattDatei(tx('Regenbogengitter'), inhalt, '.cs-loesungsblatt{display:block}') }).catch(function(e){
      if (e && e.code === 'declined') return;
      meldung('warnung', '<p>' + tx('Das Speichern hat nicht geklappt') + (e && e.message ? ' (' + esc(e.message) + ')' : '') + '.</p>');
    });
  });

  zeichnen();
  return function stopp(){ aus = true; if (timer) speichernJetzt(); clearTimeout(warte); window.removeEventListener('beforeprint', druckVorbereiten); document.body.classList.remove('mit-loesung'); };
}
})();
