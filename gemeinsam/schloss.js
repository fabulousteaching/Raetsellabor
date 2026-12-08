/* Rätsellabor – Buchstabenschloss (gemeinsamer Baustein für Regenbogengitter und Kreuzworträtsel)
   Das Schloss der Lehrperson hat 5 Räder mit je 10 Zeichen. Ein Wort lässt sich einstellen, wenn sein 1. Buchstabe auf
   Rad 1 steht, der 2. auf Rad 2 usw.; Wörter mit 4 Buchstaben stellen Rad 5 auf «-».
   Buchstabenschloss.pruefen(zeichen) → null (einstellbar), { laenge:true } oder { rad (1–5), c } – das erste Rad ohne
   dieses Zeichen. Buchstabenschloss.woerter(sprache) → Wörter, die sich einstellen lassen (alle geprüft).
   Buchstabenschloss.raederHtml(tx) → aufklappbare Tabelle der Räder; Buchstabenschloss.tafel(tx, sprache, esc) → Tafel für die Kopfleiste. */
var Buchstabenschloss = (function(){
  'use strict';
  var RAEDER = ['MSTABCDEJL', 'AOELIHURNT', 'TACDEILNRS', 'CSNEYALITO', 'HSKLDYNAE-'];
  function pruefen(z){
    z = Array.isArray(z) ? z : Array.from(String(z || ''));
    if (z.length < 4 || z.length > 5) return { laenge:true };
    for (var i = 0; i < 5; i++){ var c = z[i] || '-'; if (RAEDER[i].indexOf(c) < 0) return { rad:i + 1, c:c }; }
    return null;
  }
  var WOERTER = {
    en:['ALIEN', 'ARENA', 'ATLAS', 'BACON', 'BEACH', 'BEANS', 'BELLS', 'BENCH', 'BOATS', 'BONES', 'BRAIN', 'BREAD', 'BRICK',
      'CANAL', 'CHAIN', 'CHALK', 'CHESS', 'CHILD', 'CHINA', 'CLEAN', 'CORAL', 'DAISY', 'DANCE', 'DOLLS', 'DRESS', 'DRINK', 'EARLY', 'EARTH', 'JEANS',
      'JELLY', 'JOLLY', 'LUNCH', 'MATCH', 'MELON', 'METAL', 'MONEY', 'SALAD', 'SALON', 'SALTY', 'SATIN', 'SHELL', 'SHINE', 'SNAIL', 'SOLID', 'STAND',
      'STEAK', 'STICK', 'STILL', 'SUNNY', 'TEACH', 'TEETH', 'TENTS', 'TILES', 'TOTAL', 'TRAIL', 'TRAIN', 'TREES', 'TRICK',
      'BALL', 'BELL', 'BOAT', 'BONE', 'COAT', 'COIN', 'CORN', 'DOLL', 'EARS', 'JULY', 'JUNE', 'LADY', 'MAIL', 'MEAL', 'MILE', 'MOLE', 'SAIL', 'SALT',
      'SEAL', 'STAY', 'TAIL', 'TENT', 'TIDE', 'TILE', 'TOES', 'TONE', 'TREE', 'TRIO'],
    fr:['BALLE', 'BELLE', 'BIDON', 'BILLE', 'BONNE', 'BOTTE', 'BULLE', 'CANAL', 'CANNE', 'CARTE', 'CASSE', 'CHIEN', 'COLLE', 'CORNE',
      'COTON', 'CRAIE', 'DANSE', 'DENTS', 'JETON', 'JOLIE', 'LAINE', 'LANCE', 'LILAS', 'LISTE', 'MALIN', 'MALLE', 'MARIN', 'MATIN', 'MELON', 'MERLE',
      'MOINS', 'SALLE', 'SALON', 'SORTE', 'SUITE', 'TALON', 'TANTE', 'TARTE', 'TASSE', 'TENTE', 'TOILE', 'TONNE', 'TOTAL', 'TRACE', 'TRAIN',
      'BAIN', 'BIEN', 'BOIS', 'BRAS', 'CHAT', 'CIEL', 'COIN', 'DENT', 'DUNE', 'JOIE', 'JUIN', 'LAIT', 'LIEN', 'LIRE', 'LOIN', 'LUNE', 'MAIN', 'MAIS',
      'MIEL', 'MOTO', 'SOIE', 'SOLO', 'TOIT', 'TRIO'],
    it:['ARENA', 'ATLAS', 'BACCA', 'BAITA', 'BANCA', 'BARCA', 'BELLA', 'BOCCA', 'BOLLA', 'BOTTE', 'BRACE', 'BUSTA', 'CANNA', 'CARNE',
      'CARTA', 'CELLA', 'CINTA', 'COLLA', 'COLLE', 'CONCA', 'CORSA', 'CORTE', 'COSTA', 'CRETA', 'DELTA', 'DENTE', 'DIETA', 'DOLCE', 'DONNA',
      'ELICA', 'JEANS', 'JOLLY', 'LATTE', 'LENTE', 'LIANA', 'LILLA', 'LINCE', 'LINEA', 'LISCA', 'LISTA', 'LOTTA', 'MALTA', 'MARCA', 'MARTE',
      'MASSA', 'MENSA', 'MENTA', 'MESSA', 'MICIA', 'MIELE', 'MILLE', 'MOLLA', 'MONTE', 'MOSCA', 'SALSA', 'SEDIA', 'SELLA', 'SERIE', 'SOSTA',
      'STILE', 'TASCA', 'TESTA', 'TINTA', 'TORTA', 'TOSSE',
      'ALCE', 'ALTO', 'ANNO', 'ARCA', 'ARCO', 'ARIA', 'ARTE', 'AULA', 'BACI', 'BICI', 'BRIO', 'BUCA', 'BUCO', 'CANE', 'CASA', 'CENA', 'CERA',
      'CIAO', 'CODA', 'CONO', 'DADO', 'DINO', 'DITA', 'DOSE', 'DUNA', 'ENTE', 'JUDO', 'LANA', 'LATO', 'LIDO', 'LINO', 'LIRA', 'LODE', 'LUCE',
      'LUNA', 'MAIS', 'MANO', 'MARE', 'MELA', 'MELO', 'MESE', 'META', 'MINA', 'MITO', 'MORA', 'MOTO', 'MULO', 'MURO', 'SALA', 'SALE', 'SERA',
      'SETA', 'SETE', 'SOLE', 'SOLO', 'TANA', 'TELA', 'TELO', 'TORO', 'TRIO', 'TRIS'],
    de:['SONNE', 'TISCH', 'STEIN', 'TANTE', 'MALEN', 'LESEN', 'BADEN', 'MILCH', 'LINIE', 'LISTE', 'TASSE', 'TORTE', 'TINTE', 'BIENE',
      'BIRNE', 'LINSE', 'LEINE', 'BESEN', 'TANNE', 'TONNE', 'ENTEN', 'EULEN', 'MITTE', 'SEITE', 'ERNTE', 'MUSIK', 'TITEL', 'TEICH', 'MEISE',
      'MOLCH', 'MOTTE', 'ATLAS', 'DUDEN', 'STALL', 'STROH', 'ALLEE', 'EISEN', 'LADEN', 'BODEN', 'STILL', 'LEISE', 'BUNTE', 'STIEL', 'LILIE',
      'ARENA', 'BLASE', 'SOSSE', 'BASEL', 'BEINE',
      'MATTE', 'DOSEN', 'SAITE', 'MEILE', 'ALLES', 'BISON', 'JEANS', 'BITTE', 'CHAOS', 'TEILE', 'DIELE', 'STEIL', 'LATTE', 'MIETE', 'SALSA',
      'BOTEN', 'AUTOS', 'DATEN', 'SEELE', 'LOTSE', 'DUELL',
      'ENTE', 'EULE', 'DOSE', 'BALL', 'BETT', 'BEIN', 'SEIL', 'ERDE', 'BREI', 'AUTO', 'MAIS', 'EINS', 'DREI', 'JUNI', 'JULI', 'LILA', 'DORN',
      'TORE', 'BLEI', 'TOLL', 'BUNT', 'TEIL', 'BERN', 'BIEL', 'AARE', 'TELL', 'DINO', 'MARS', 'AULA',
      'BEET', 'DILL', 'BASS', 'SATT', 'EILE', 'ERLE', 'SEEN', 'BEIL']
  };
  function woerter(sprache){ return (WOERTER[sprache] || WOERTER.de).slice(); }
  function tabelleHtml(tx){
    tx = tx || function(s){ return s; };
    return tx('<div class="schloss-raeder-tabelle" role="table" aria-label="Buchstaben auf den 5 Rädern (Spalten)">') +
      '<div role="row">' + RAEDER.map(function(r, i){ return '<b role="columnheader">' + (i + 1) + '</b>'; }).join('') + '</div>' +
      RAEDER[0].split('').map(function(x, j){ return '<div role="row">' + RAEDER.map(function(r){ var c = r.charAt(j); return '<span role="cell">' + (c === '-' ? '–' : c) + '</span>'; }).join('') + '</div>'; }).join('') +
      tx('</div><p class="hinweis">Ein Buchstabe pro Rad, in dieser Reihenfolge. Wörter mit 4 Buchstaben: Rad 5 auf «–».</p>');
  }
  function raederHtml(tx){
    tx = tx || function(s){ return s; };
    return tx('<details class="schloss-raeder"><summary>Räder des Buchstabenschlosses von myEscapeBox</summary>') + tabelleHtml(tx) + '</details>';
  }
  /* Tafel in der Kopfleiste (Knopf «Buchstabenschloss»): Räder, Wort prüfen, Wörter zum Einstellen.
     Bleibt offen, während man im Generator weiterarbeitet; wieder auf den Knopf (oder ✕) → zu. */
  function tafel(tx, sprache, esc){
    var SPR = [['de', 'DE'], ['en', 'EN'], ['fr', 'FR'], ['it', 'IT']], wl = WOERTER[sprache] ? sprache : 'de';
    var el = document.createElement('section');
    el.className = 'schloss-tafel'; el.id = 'schlossTafel'; el.hidden = true; el.setAttribute('aria-labelledby', 'schlossTafelTitel');
    el.innerHTML = '<div class="schloss-tafel-kopf"><h2 id="schlossTafelTitel">' + tx('Räder des Buchstabenschlosses von myEscapeBox') + '</h2>' +
      '<button type="button" class="schloss-tafel-zu" aria-label="' + esc(tx('Schliessen')) + '">✕</button></div>' +
      tabelleHtml(tx) +
      '<label class="schloss-tafel-label" for="schlossWort">' + tx('Wort prüfen') + '</label>' +
      '<input id="schlossWort" type="text" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false">' +
      '<div class="schloss-tafel-info" id="schlossWortInfo" aria-live="polite"></div>' +
      '<details class="schloss-tafel-woerter"><summary>' + tx('Wörter, die sich einstellen lassen') + '</summary>' +
      '<div class="schloss-tafel-sprachen" role="group">' + SPR.map(function(x){ return '<button type="button" data-wl="' + x[0] + '" aria-pressed="' + (x[0] === wl) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<p class="schloss-tafel-liste"></p></details>';
    function liste(){
      var w = woerter(wl); w.sort(function(a, b){ return a.length - b.length || a.localeCompare(b); });
      el.querySelector('.schloss-tafel-liste').textContent = w.join('\u00a0· ');
      el.querySelectorAll('[data-wl]').forEach(function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-wl') === wl)); });
    }
    liste();
    el.querySelector('.schloss-tafel-sprachen').addEventListener('click', function(e){ var b = e.target.closest('[data-wl]'); if (b){ wl = b.getAttribute('data-wl'); liste(); } });
    el.querySelector('#schlossWort').addEventListener('input', function(){
      var z = Array.from(this.value.toLocaleUpperCase('de-CH').replace(/ß/g, 'SS').replace(/[\s]/g, ''));
      el.querySelector('#schlossWortInfo').innerHTML = z.length ? infoHtml(z, tx, esc) : '';
    });
    return el;
  }
  /* Kurzer Satz für die Eingabe: einstellbar oder warum nicht (HTML, Zeichen schon sicher) */
  function infoHtml(z, tx, esc){
    var sl = pruefen(z);
    return sl ? '<p class="schloss-info">' + tx('Am Buchstabenschloss nicht einstellbar:') + ' ' + (sl.laenge ? tx('Es hat 5 Räder – es braucht 4 oder 5 Buchstaben.') : tx('Rad {r} hat kein «{c}».', { r:sl.rad, c:esc(sl.c) })) + '</p>'
      : '<p class="schloss-info ja">' + (z.length === 4 ? tx('🔒 Lässt sich am Buchstabenschloss einstellen (Rad 5 auf «–»).') : tx('🔒 Lässt sich am Buchstabenschloss einstellen.')) + '</p>';
  }
  return { RAEDER:RAEDER, pruefen:pruefen, woerter:woerter, raederHtml:raederHtml, tabelleHtml:tabelleHtml, infoHtml:infoHtml, tafel:tafel };
})();
