/* Rätsellabor – Buchstabenschloss (gemeinsamer Baustein für Regenbogengitter und Kreuzworträtsel)
   Das Schloss der Lehrperson hat 5 Räder mit je 10 Zeichen. Ein Wort lässt sich einstellen, wenn sein 1. Buchstabe auf
   Rad 1 steht, der 2. auf Rad 2 usw.; Wörter mit 4 Buchstaben stellen Rad 5 auf «-».
   Buchstabenschloss.pruefen(zeichen) → null (einstellbar), { laenge:true } oder { rad (1–5), c } – das erste Rad ohne
   dieses Zeichen. Buchstabenschloss.woerter(sprache) → Wörter, die sich einstellen lassen (alle geprüft).
   Buchstabenschloss.raederHtml(tx) → aufklappbare Tabelle der Räder. */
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
  function raederHtml(tx){
    tx = tx || function(s){ return s; };
    return tx('<details class="schloss-raeder"><summary>Räder des Buchstabenschlosses</summary><div class="schloss-raeder-tabelle" role="table" aria-label="Buchstaben auf den 5 Rädern (Spalten)">') +
      '<div role="row">' + RAEDER.map(function(r, i){ return '<b role="columnheader">' + (i + 1) + '</b>'; }).join('') + '</div>' +
      RAEDER[0].split('').map(function(x, j){ return '<div role="row">' + RAEDER.map(function(r){ var c = r.charAt(j); return '<span role="cell">' + (c === '-' ? '–' : c) + '</span>'; }).join('') + '</div>'; }).join('') +
      tx('</div><p class="hinweis">Ein Buchstabe pro Rad, in dieser Reihenfolge. Wörter mit 4 Buchstaben: Rad 5 auf «–».</p></details>');
  }
  /* Kurzer Satz für die Eingabe: einstellbar oder warum nicht (HTML, Zeichen schon sicher) */
  function infoHtml(z, tx, esc){
    var sl = pruefen(z);
    return sl ? '<p class="schloss-info">' + tx('Am Buchstabenschloss nicht einstellbar:') + ' ' + (sl.laenge ? tx('Es hat 5 Räder – es braucht 4 oder 5 Buchstaben.') : tx('Rad {r} hat kein «{c}».', { r:sl.rad, c:esc(sl.c) })) + '</p>'
      : '<p class="schloss-info ja">' + (z.length === 4 ? tx('🔒 Lässt sich am Buchstabenschloss einstellen (Rad 5 auf «–»).') : tx('🔒 Lässt sich am Buchstabenschloss einstellen.')) + '</p>';
  }
  return { RAEDER:RAEDER, pruefen:pruefen, woerter:woerter, raederHtml:raederHtml, infoHtml:infoHtml };
})();
