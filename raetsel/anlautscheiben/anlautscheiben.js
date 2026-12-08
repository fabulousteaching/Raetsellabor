/* Rätsellabor – Generator «Anlautscheiben»
   Ein Lösungswort; jeder Buchstabe bekommt eine runde Scheibe, die Scheiben werden der Reihe nach kleiner. Auf jeder
   Scheibe führen 10 Speichen zu Kreisen: abwechselnd ein Buchstabe und ein Bild. Zu jedem Bild gehört ein Buchstabe – der
   Anfangsbuchstabe seines Namens (gegenüber oder irgendwo auf der Scheibe). Ein Buchstabe fehlt: Dieser Kreis ist leer,
   und das Bild dazu verrät, welcher Buchstabe hineingehört. Legt man die Scheiben der Grösse nach nebeneinander (die
   grösste zuerst), ergeben die Buchstaben in den leeren Kreisen das Lösungswort.
   Die Bildnamen gibt es auf Deutsch, Englisch, Französisch und Italienisch – unabhängig von der Sprache der Seite.
   Blätter: Arbeitsblatt mit den Scheiben zum Ausschneiden (A4, 703 × 1031 Pixel wie im PDF, 1 mm = 703/186 Pixel; bei vielen
   Buchstaben mehrere Seiten), Lösungsblatt. PDF. */
(function(){
'use strict';
var tx = Labor.uebersetzer('anlautscheiben');

/* KERN-START */
var Kern = (function(){
  function zufall(seed){ var a = seed >>> 0; return function(){ a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function mischen(a, rnd){ a = a.slice(); for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function wahl(a, rnd){ return a[Math.floor(rnd() * a.length)]; }

  /* Bilder: Emoji | Deutsch | Englisch | Französisch | Italienisch. «-»: in dieser Sprache nicht verwenden (der Name ist
     nicht eindeutig, z. B. 🐰 Hase oder Kaninchen). Nur gut erkennbare Emojis bis Unicode 12. Deutsch wie in der Schweiz
     (Velo, Spital, Glace). */
  var LISTE = [
    '🐶|HUND|DOG|CHIEN|CANE', '🐱|KATZE|CAT|CHAT|GATTO', '🐭|MAUS|MOUSE|SOURIS|TOPO', '🐹|HAMSTER|HAMSTER|HAMSTER|CRICETO', '🦊|FUCHS|FOX|RENARD|VOLPE',
    '🐻|BÄR|BEAR|OURS|ORSO', '🐼|PANDA|PANDA|PANDA|PANDA', '🐨|KOALA|KOALA|KOALA|KOALA', '🐯|TIGER|TIGER|TIGRE|TIGRE', '🦁|LÖWE|LION|LION|LEONE',
    '🐮|KUH|COW|VACHE|MUCCA', '🐷|SCHWEIN|PIG|COCHON|MAIALE', '🐸|FROSCH|FROG|GRENOUILLE|RANA', '🐵|AFFE|MONKEY|SINGE|SCIMMIA', '🐧|PINGUIN|PENGUIN|PINGOUIN|PINGUINO',
    '🐦|VOGEL|BIRD|OISEAU|UCCELLO', '🐤|KÜKEN|CHICK|POUSSIN|PULCINO', '🦆|ENTE|DUCK|CANARD|ANATRA', '🦅|ADLER|EAGLE|AIGLE|AQUILA', '🦉|EULE|OWL|-|GUFO',
    '🐺|WOLF|WOLF|LOUP|LUPO', '🐴|PFERD|HORSE|CHEVAL|CAVALLO', '🦄|EINHORN|UNICORN|LICORNE|UNICORNO', '🐝|BIENE|BEE|ABEILLE|APE', '🐛|RAUPE|CATERPILLAR|CHENILLE|BRUCO',
    '🦋|SCHMETTERLING|BUTTERFLY|PAPILLON|FARFALLA', '🐌|SCHNECKE|SNAIL|ESCARGOT|LUMACA', '🐞|MARIENKÄFER|LADYBIRD|COCCINELLE|COCCINELLA', '🐜|AMEISE|ANT|FOURMI|FORMICA',
    '🕷️|SPINNE|SPIDER|ARAIGNÉE|RAGNO', '🐢|SCHILDKRÖTE|TURTLE|TORTUE|TARTARUGA', '🐍|SCHLANGE|SNAKE|SERPENT|SERPENTE', '🦎|EIDECHSE|LIZARD|LÉZARD|LUCERTOLA',
    '🐙|-|OCTOPUS|PIEUVRE|POLPO', '🦀|KRABBE|CRAB|CRABE|GRANCHIO', '🐟|FISCH|FISH|POISSON|PESCE', '🐬|DELFIN|DOLPHIN|DAUPHIN|DELFINO', '🐳|WAL|WHALE|BALEINE|BALENA',
    '🦈|HAI|SHARK|REQUIN|SQUALO', '🐊|KROKODIL|CROCODILE|CROCODILE|COCCODRILLO', '🐘|ELEFANT|ELEPHANT|ÉLÉPHANT|ELEFANTE', '🦒|GIRAFFE|GIRAFFE|GIRAFE|GIRAFFA',
    '🦓|ZEBRA|ZEBRA|ZÈBRE|ZEBRA', '🐫|KAMEL|CAMEL|CHAMEAU|CAMMELLO', '🦘|KÄNGURU|KANGAROO|KANGOUROU|CANGURO', '🐑|SCHAF|SHEEP|MOUTON|PECORA', '🐐|ZIEGE|GOAT|CHÈVRE|CAPRA',
    '🦌|HIRSCH|DEER|CERF|CERVO', '🐓|HAHN|ROOSTER|COQ|GALLO', '🦜|PAPAGEI|PARROT|PERROQUET|PAPPAGALLO', '🦢|SCHWAN|SWAN|CYGNE|CIGNO', '🦩|FLAMINGO|FLAMINGO|FLAMANT|FENICOTTERO',
    '🦚|PFAU|PEACOCK|PAON|PAVONE', '🕊️|TAUBE|DOVE|COLOMBE|COLOMBA', '🦔|IGEL|HEDGEHOG|HÉRISSON|RICCIO', '🐿️|EICHHÖRNCHEN|SQUIRREL|ÉCUREUIL|SCOIATTOLO', '🦦|OTTER|OTTER|LOUTRE|LONTRA',
    '🦏|NASHORN|RHINO|RHINOCÉROS|RINOCERONTE', '🐀|RATTE|RAT|RAT|RATTO', '🦥|FAULTIER|SLOTH|PARESSEUX|BRADIPO', '🦍|GORILLA|GORILLA|GORILLE|GORILLA', '🦙|LAMA|LLAMA|LAMA|LAMA',
    '🦕|DINOSAURIER|DINOSAUR|DINOSAURE|DINOSAURO', '🐉|DRACHE|DRAGON|DRAGON|DRAGO', '🦂|SKORPION|SCORPION|SCORPION|SCORPIONE', '🦟|MÜCKE|MOSQUITO|MOUSTIQUE|ZANZARA',
    '🍎|APFEL|APPLE|POMME|MELA', '🍐|BIRNE|PEAR|POIRE|PERA', '🍌|BANANE|BANANA|BANANE|BANANA', '🍇|TRAUBE|GRAPES|RAISIN|UVA', '🍓|ERDBEERE|STRAWBERRY|FRAISE|FRAGOLA',
    '🍒|KIRSCHE|CHERRY|CERISE|CILIEGIA', '🍋|ZITRONE|LEMON|CITRON|LIMONE', '🍑|PFIRSICH|PEACH|PÊCHE|PESCA', '🍍|ANANAS|PINEAPPLE|ANANAS|ANANAS', '🥝|KIWI|KIWI|KIWI|KIWI',
    '🥥|KOKOSNUSS|COCONUT|NOIX DE COCO|COCCO', '🥑|AVOCADO|AVOCADO|AVOCAT|AVOCADO', '🌽|MAIS|CORN|MAÏS|MAIS', '🥒|GURKE|CUCUMBER|CONCOMBRE|CETRIOLO', '🍅|TOMATE|TOMATO|TOMATE|POMODORO',
    '🥔|KARTOFFEL|POTATO|POMME DE TERRE|PATATA', '🧅|ZWIEBEL|ONION|OIGNON|CIPOLLA', '🧄|KNOBLAUCH|GARLIC|AIL|AGLIO', '🥦|BROKKOLI|BROCCOLI|BROCOLI|BROCCOLO', '🍄|PILZ|MUSHROOM|CHAMPIGNON|FUNGO',
    '🥜|ERDNUSS|PEANUT|CACAHUÈTE|ARACHIDE', '🌶️|CHILI|-|PIMENT|PEPERONCINO', '🍞|BROT|BREAD|PAIN|PANE', '🥨|BREZEL|PRETZEL|BRETZEL|-', '🥖|BAGUETTE|BAGUETTE|BAGUETTE|BAGUETTE',
    '🥐|-|CROISSANT|CROISSANT|CORNETTO', '🧀|KÄSE|CHEESE|FROMAGE|FORMAGGIO', '🥚|EI|EGG|ŒUF|UOVO', '🧈|BUTTER|BUTTER|BEURRE|BURRO', '🥓|SPECK|BACON|LARD|PANCETTA',
    '🧇|WAFFEL|WAFFLE|GAUFRE|CIALDA', '🍕|PIZZA|PIZZA|PIZZA|PIZZA', '🌭|HOTDOG|HOT DOG|HOT-DOG|-', '🥪|SANDWICH|SANDWICH|SANDWICH|PANINO', '🌮|TACO|TACO|TACO|TACO',
    '🍚|REIS|RICE|RIZ|RISO', '🍣|SUSHI|SUSHI|SUSHI|SUSHI', '🍩|DONUT|DONUT|BEIGNET|CIAMBELLA', '🍿|POPCORN|POPCORN|POP-CORN|POPCORN', '🍫|SCHOKOLADE|CHOCOLATE|CHOCOLAT|CIOCCOLATO',
    '🍭|LUTSCHER|LOLLIPOP|SUCETTE|LECCALECCA', '🍯|HONIG|HONEY|MIEL|MIELE', '🥛|MILCH|MILK|LAIT|LATTE', '☕|KAFFEE|COFFEE|CAFÉ|CAFFÈ', '🍵|TEE|TEA|THÉ|TÈ',
    '🧃|SAFT|JUICE|JUS|SUCCO', '🍦|GLACE|ICE CREAM|GLACE|GELATO', '🧊|EISWÜRFEL|ICE CUBE|GLAÇON|GHIACCIO', '🧂|SALZ|SALT|SEL|SALE', '🥄|LÖFFEL|SPOON|CUILLÈRE|CUCCHIAIO',
    '🔪|MESSER|KNIFE|COUTEAU|COLTELLO', '🥗|SALAT|SALAD|SALADE|INSALATA', '🍆|AUBERGINE|-|AUBERGINE|MELANZANA',
    '☀️|SONNE|SUN|SOLEIL|SOLE', '🌙|MOND|MOON|LUNE|LUNA', '⭐|STERN|STAR|ÉTOILE|STELLA', '☁️|WOLKE|CLOUD|NUAGE|NUVOLA', '🌈|REGENBOGEN|RAINBOW|ARC-EN-CIEL|ARCOBALENO',
    '⚡|BLITZ|LIGHTNING|ÉCLAIR|FULMINE', '❄️|SCHNEEFLOCKE|SNOWFLAKE|FLOCON|FIOCCO', '⛄|SCHNEEMANN|SNOWMAN|BONHOMME DE NEIGE|PUPAZZO DI NEVE', '🔥|FEUER|FIRE|FEU|FUOCO',
    '💧|TROPFEN|DROP|GOUTTE|GOCCIA', '🌊|WELLE|WAVE|VAGUE|ONDA', '🌋|VULKAN|VOLCANO|VOLCAN|VULCANO', '⛰️|BERG|MOUNTAIN|MONTAGNE|MONTAGNA', '🏝️|INSEL|ISLAND|ÎLE|ISOLA',
    '🪐|PLANET|PLANET|PLANÈTE|PIANETA', '☄️|KOMET|COMET|COMÈTE|COMETA', '🌪️|TORNADO|TORNADO|TORNADE|TORNADO', '🌳|BAUM|TREE|ARBRE|ALBERO', '🌲|TANNE|-|SAPIN|ABETE',
    '🌴|PALME|PALM TREE|PALMIER|PALMA', '🌵|KAKTUS|CACTUS|CACTUS|CACTUS', '🌻|SONNENBLUME|SUNFLOWER|TOURNESOL|GIRASOLE', '🌹|ROSE|ROSE|ROSE|ROSA', '🌷|TULPE|TULIP|TULIPE|TULIPANO',
    '🍀|KLEEBLATT|CLOVER|TRÈFLE|QUADRIFOGLIO', '🐚|MUSCHEL|SHELL|COQUILLAGE|CONCHIGLIA',
    '⛺|ZELT|TENT|TENTE|TENDA', '☂️|-|UMBRELLA|PARAPLUIE|OMBRELLO', '🏠|HAUS|HOUSE|MAISON|CASA', '🏫|SCHULE|SCHOOL|ÉCOLE|SCUOLA', '⛪|KIRCHE|CHURCH|ÉGLISE|CHIESA',
    '🌉|BRÜCKE|BRIDGE|PONT|PONTE', '🏭|FABRIK|FACTORY|USINE|FABBRICA', '🏥|SPITAL|HOSPITAL|HÔPITAL|OSPEDALE', '🏨|HOTEL|HOTEL|HÔTEL|-', '🎪|ZIRKUS|CIRCUS|CIRQUE|CIRCO',
    '🎡|RIESENRAD|FERRIS WHEEL|GRANDE ROUE|RUOTA PANORAMICA', '🎢|ACHTERBAHN|ROLLER COASTER|MONTAGNES RUSSES|MONTAGNE RUSSE',
    '🚗|AUTO|CAR|VOITURE|AUTOMOBILE', '🚂|LOKOMOTIVE|-|LOCOMOTIVE|LOCOMOTIVA', '🚆|ZUG|TRAIN|TRAIN|TRENO', '🚲|VELO|BICYCLE|VÉLO|BICICLETTA', '🛴|TROTTINETT|SCOOTER|TROTTINETTE|MONOPATTINO',
    '🏍️|MOTORRAD|MOTORBIKE|MOTO|MOTO', '🚜|TRAKTOR|TRACTOR|TRACTEUR|TRATTORE', '🚚|LASTWAGEN|-|CAMION|CAMION', '🚕|TAXI|TAXI|TAXI|TAXI', '✈️|FLUGZEUG|-|AVION|AEREO',
    '🚀|RAKETE|ROCKET|FUSÉE|RAZZO', '🚢|SCHIFF|SHIP|BATEAU|NAVE', '⛵|SEGELBOOT|SAILBOAT|VOILIER|-', '🚁|HELIKOPTER|HELICOPTER|HÉLICOPTÈRE|ELICOTTERO', '⚓|ANKER|ANCHOR|ANCRE|ANCORA',
    '🛸|UFO|UFO|OVNI|UFO', '🛰️|SATELLIT|SATELLITE|SATELLITE|SATELLITE', '🚒|FEUERWEHRAUTO|FIRE ENGINE|CAMION DE POMPIERS|CAMION DEI POMPIERI',
    '🚓|POLIZEIAUTO|POLICE CAR|VOITURE DE POLICE|AUTO DELLA POLIZIA', '🚃|-|-|WAGON|VAGONE',
    '🔑|SCHLÜSSEL|KEY|CLÉ|CHIAVE', '🔒|SCHLOSS|LOCK|CADENAS|LUCCHETTO', '🔨|HAMMER|HAMMER|MARTEAU|MARTELLO', '🪓|AXT|AXE|HACHE|ASCIA', '✂️|SCHERE|SCISSORS|CISEAUX|FORBICI',
    '📏|LINEAL|RULER|RÈGLE|RIGHELLO', '✏️|BLEISTIFT|PENCIL|CRAYON|MATITA', '🖌️|PINSEL|BRUSH|PINCEAU|PENNELLO', '📖|BUCH|BOOK|LIVRE|LIBRO', '📓|HEFT|NOTEBOOK|CAHIER|QUADERNO',
    '✉️|BRIEF|LETTER|LETTRE|LETTERA', '📦|PAKET|-|COLIS|PACCO', '🎁|GESCHENK|-|CADEAU|REGALO', '🎈|BALLON|BALLOON|BALLON|PALLONCINO', '🪁|DRACHEN|KITE|CERF-VOLANT|AQUILONE',
    '🧸|TEDDYBÄR|TEDDY|-|ORSACCHIOTTO', '🧩|PUZZLE|PUZZLE|PUZZLE|PUZZLE', '🎲|WÜRFEL|DICE|DÉ|DADO', '⚽|-|-|BALLON|PALLONE', '🏆|POKAL|TROPHY|COUPE|COPPA',
    '🥇|MEDAILLE|MEDAL|MÉDAILLE|MEDAGLIA', '🎸|GITARRE|GUITAR|GUITARE|CHITARRA', '🎹|KLAVIER|PIANO|PIANO|PIANOFORTE', '🥁|TROMMEL|DRUM|TAMBOUR|TAMBURO', '🎺|TROMPETE|TRUMPET|TROMPETTE|TROMBA',
    '🎻|GEIGE|VIOLIN|VIOLON|VIOLINO', '🎷|SAXOFON|SAXOPHONE|SAXOPHONE|SASSOFONO', '🪕|BANJO|BANJO|BANJO|BANJO', '🔔|GLOCKE|BELL|CLOCHE|CAMPANA', '🎤|MIKROFON|MICROPHONE|MICRO|MICROFONO',
    '📺|FERNSEHER|TELEVISION|TÉLÉVISION|TELEVISORE', '☎️|TELEFON|TELEPHONE|TÉLÉPHONE|TELEFONO', '📱|HANDY|-|PORTABLE|-', '⏰|WECKER|-|RÉVEIL|SVEGLIA', '⌛|SANDUHR|HOURGLASS|SABLIER|CLESSIDRA',
    '🕯️|KERZE|CANDLE|BOUGIE|CANDELA', '🔦|TASCHENLAMPE|-|LAMPE DE POCHE|TORCIA', '🧲|MAGNET|MAGNET|AIMANT|CALAMITA', '🪑|STUHL|CHAIR|CHAISE|SEDIA', '🛏️|BETT|BED|LIT|LETTO',
    '🛁|BADEWANNE|BATH|BAIGNOIRE|VASCA', '🚿|DUSCHE|SHOWER|DOUCHE|DOCCIA', '🚪|TÜR|DOOR|PORTE|PORTA', '🧹|BESEN|BROOM|BALAI|SCOPA', '🧽|SCHWAMM|SPONGE|ÉPONGE|SPUGNA',
    '🧺|KORB|BASKET|PANIER|CESTO', '🧦|SOCKE|SOCK|CHAUSSETTE|CALZINO', '👖|-|JEANS|JEAN|JEANS', '👗|KLEID|DRESS|ROBE|VESTITO', '👢|STIEFEL|BOOT|BOTTE|STIVALE',
    '🎩|HUT|HAT|CHAPEAU|CAPPELLO', '👑|KRONE|CROWN|COURONNE|CORONA', '💍|RING|RING|BAGUE|ANELLO', '👓|BRILLE|GLASSES|LUNETTES|OCCHIALI', '🧤|HANDSCHUHE|GLOVES|GANTS|GUANTI',
    '🧣|SCHAL|SCARF|ÉCHARPE|SCIARPA', '🎒|-|-|-|ZAINO', '👜|-|-|SAC À MAIN|BORSA', '🧳|KOFFER|SUITCASE|VALISE|VALIGIA', '💎|DIAMANT|DIAMOND|DIAMANT|DIAMANTE',
    '🛡️|SCHILD|SHIELD|BOUCLIER|SCUDO', '🧭|KOMPASS|COMPASS|BOUSSOLE|BUSSOLA', '🔬|MIKROSKOP|MICROSCOPE|MICROSCOPE|MICROSCOPIO', '🔭|-|TELESCOPE|TÉLESCOPE|TELESCOPIO',
    '🔍|LUPE|MAGNIFYING GLASS|LOUPE|LENTE', '🌡️|THERMOMETER|THERMOMETER|THERMOMÈTRE|TERMOMETRO', '🎯|ZIELSCHEIBE|TARGET|CIBLE|BERSAGLIO', '🪀|JOJO|YO-YO|YOYO|YO-YO',
    '🛹|SKATEBOARD|SKATEBOARD|SKATE|SKATEBOARD', '⛸️|SCHLITTSCHUH|-|PATIN|PATTINO', '🎿|SKI|SKIS|SKI|SCI', '🛷|SCHLITTEN|SLEDGE|LUGE|SLITTINO', '🪂|FALLSCHIRM|PARACHUTE|PARACHUTE|PARACADUTE',
    '🎭|MASKE|MASK|MASQUE|MASCHERA', '🧼|SEIFE|SOAP|SAVON|SAPONE', '🔋|BATTERIE|BATTERY|PILE|BATTERIA', '🔌|STECKER|PLUG|PRISE|SPINA', '⛓️|KETTE|CHAIN|CHAÎNE|CATENA',
    '🔩|SCHRAUBE|SCREW|VIS|VITE', '🧵|FADEN|THREAD|FIL|FILO', '🧶|WOLLE|WOOL|LAINE|LANA', '🎨|-|PALETTE|PALETTE|TAVOLOZZA', '📅|KALENDER|CALENDAR|CALENDRIER|CALENDARIO',
    '📎|BÜROKLAMMER|PAPER CLIP|TROMBONE|GRAFFETTA', '📌|REISSNAGEL|PIN|PUNAISE|PUNTINA', '🤖|ROBOTER|ROBOT|ROBOT|ROBOT', '👻|GESPENST|GHOST|FANTÔME|FANTASMA', '🎃|KÜRBIS|PUMPKIN|CITROUILLE|ZUCCA',
    '❤️|HERZ|HEART|CŒUR|CUORE', '🦷|ZAHN|TOOTH|DENT|DENTE', '👂|OHR|EAR|OREILLE|ORECCHIO', '👃|NASE|NOSE|NEZ|NASO', '👁️|AUGE|EYE|ŒIL|OCCHIO',
    '👄|MUND|MOUTH|BOUCHE|BOCCA', '👅|ZUNGE|TONGUE|LANGUE|LINGUA', '✋|HAND|HAND|MAIN|MANO', '🦶|FUSS|FOOT|PIED|PIEDE', '🦵|BEIN|LEG|JAMBE|GAMBA',
    '🧠|GEHIRN|BRAIN|CERVEAU|CERVELLO', '🦴|KNOCHEN|BONE|OS|OSSO', '👍|DAUMEN|THUMB|POUCE|POLLICE', '🤴|KÖNIG|KING|ROI|RE', '👸|PRINZESSIN|PRINCESS|PRINCESSE|PRINCIPESSA',
    '👼|ENGEL|ANGEL|ANGE|ANGELO', '🧚|FEE|FAIRY|FÉE|FATA', '🤡|CLOWN|CLOWN|CLOWN|PAGLIACCIO', '🤠|COWBOY|COWBOY|COW-BOY|COWBOY', '🧙|ZAUBERER|WIZARD|MAGICIEN|MAGO',
    '🧛|VAMPIR|VAMPIRE|VAMPIRE|VAMPIRO', '🤹|JONGLEUR|JUGGLER|JONGLEUR|GIOCOLIERE', '🧘|YOGA|YOGA|YOGA|YOGA', '👨‍🚀|ASTRONAUT|ASTRONAUT|ASTRONAUTE|ASTRONAUTA',
    '👨‍✈️|PILOT|PILOT|PILOTE|PILOTA', '👨‍🍳|KOCH|-|CUISINIER|CUOCO', '👘|KIMONO|KIMONO|KIMONO|KIMONO', '⚖️|WAAGE|SCALES|BALANCE|BILANCIA',
    '🧯|FEUERLÖSCHER|FIRE EXTINGUISHER|EXTINCTEUR|ESTINTORE', '🧷|SICHERHEITSNADEL|SAFETY PIN|ÉPINGLE|SPILLA', '📰|ZEITUNG|NEWSPAPER|JOURNAL|GIORNALE',
    '🏒|-|HOCKEY STICK|HOCKEY|HOCKEY', '🎳|-|BOWLING|QUILLES|-', '❓|FRAGEZEICHEN|QUESTION MARK|POINT D’INTERROGATION|PUNTO INTERROGATIVO', '🌾|ÄHRE|-|-|-', '🛢️|ÖLFASS|-|-|-',
    '0️⃣|NULL|ZERO|ZÉRO|ZERO', '1️⃣|EINS|ONE|UN|UNO', '2️⃣|ZWEI|TWO|DEUX|DUE', '3️⃣|DREI|THREE|TROIS|TRE', '4️⃣|VIER|FOUR|QUATRE|QUATTRO', '5️⃣|FÜNF|FIVE|CINQ|CINQUE',
    '6️⃣|SECHS|SIX|SIX|SEI', '7️⃣|SIEBEN|SEVEN|SEPT|SETTE', '8️⃣|ACHT|EIGHT|HUIT|OTTO', '9️⃣|NEUN|NINE|NEUF|NOVE', '🔟|ZEHN|TEN|DIX|DIECI',
    '➕|PLUS|PLUS|PLUS|PIÙ', '➖|MINUS|MINUS|MOINS|MENO', '🛑|STOPP|STOP|STOP|STOP', '🎵|NOTE|NOTE|NOTE|NOTA', '❌|KREUZ|CROSS|CROIX|CROCE', '➡️|PFEIL|ARROW|FLÈCHE|FRECCIA'
  ];
  var SPRACHEN = ['de', 'en', 'fr', 'it'];
  var BILDER = LISTE.map(function(z){ var t = z.split('|'); return { e:t[0], w:{ de:t[1], en:t[2], fr:t[3], it:t[4] } }; });
  function sp(s){ return SPRACHEN.indexOf(s) >= 0 ? s : 'de'; }
  // Anfangsbuchstabe eines Wortes: Deutsch behält Ä Ö Ü, sonst ohne Akzente (É → E, Œ → O)
  function anlaut(w, s){
    var c = (Array.from(String(w || ''))[0] || '').toLocaleUpperCase('de-CH');
    if (c === 'Œ') return 'O';
    if (c === 'Æ') return 'A';
    if (/[ÄÖÜ]/.test(c)) return s === 'de' ? c : c.normalize('NFD').charAt(0);
    return c.normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  // Buchstabe → Nummern der Bilder, deren Name in dieser Sprache so beginnt
  var CACHE = {};
  function nachBuchstaben(s){
    s = sp(s);
    if (CACHE[s]) return CACHE[s];
    var m = {};
    BILDER.forEach(function(b, i){ var w = b.w[s]; if (!w || w === '-') return; var c = anlaut(w, s); if (!/^[A-ZÄÖÜ]$/.test(c)) return; (m[c] = m[c] || []).push(i); });
    return (CACHE[s] = m);
  }
  /* Lösungswort → { b:[Buchstaben], weg:[weggelassene Zeichen] }. Grossbuchstaben (ß → SS), Akzente weg (É → E, Œ → OE);
     Ä Ö Ü bleiben (dafür braucht es ein Bild mit Ä, Ö oder Ü). Leerzeichen und Bindestriche fallen still weg. */
  function zerlege(text){
    var b = [], weg = [];
    Array.from(String(text || '').normalize('NFC').toLocaleUpperCase('de-CH')).forEach(function(c){
      if (/[\s\-–]/.test(c)) return;
      if (c === 'Œ'){ b.push('O', 'E'); return; }
      if (c === 'Æ'){ b.push('A', 'E'); return; }
      if (/[ÄÖÜ]/.test(c)){ b.push(c); return; }
      var o = c.normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (/^[A-Z]$/.test(o)) b.push(o); else weg.push(c);
    });
    return { b:b, weg:weg };
  }
  function ohneBild(buchstaben, s){
    var m = nachBuchstaben(s), f = [];
    buchstaben.forEach(function(c){ if (!m[c] && f.indexOf(c) < 0) f.push(c); });
    return f;
  }
  /* Durchmesser der Scheiben in mm: die grösste 90 mm, dann je bis 11 mm kleiner, die kleinste mindestens 45 mm */
  var D_GROSS = 90, D_KLEIN = 45;
  function durchmesser(n){
    var schritt = n > 1 ? Math.min(11, (D_GROSS - D_KLEIN) / (n - 1)) : 0, d = [];
    for (var i = 0; i < n; i++) d.push(Math.round((D_GROSS - i * schritt) * 2) / 2);
    return d;
  }
  /* Kreise auf einer Scheibe (mm): Durchmesser f der Kreise und Abstand rs ihrer Mitte vom Mittelpunkt */
  function masse(d){
    var R = d / 2, f = Math.min(14, Math.max(8, 0.3215 * (R - 2)));
    return { R:R, f:f, rs:R - f / 2 - 2 };
  }
  var FELDER = 10, PAARE = 5;
  /* Das Rätsel: o = { wort, sprache, anordnung:'gegenueber'|'durcheinander' }
     → { b:[Buchstaben], scheiben:[{ b (Lösungsbuchstabe), d (mm), drehung (Grad), felder:[10 × { art:'b'|'bild'|'frei', t, w }], frei:{ e, w } }] }
     oder { fehler:'leer'|'bilder', fehlt:[…] }. Auf jeder Scheibe 5 verschiedene Anfangsbuchstaben; Bilder möglichst nur einmal im Rätsel. */
  function raetsel(o, seed){
    var s = sp(o.sprache), z = zerlege(o.wort).b, rnd = zufall(seed), m = nachBuchstaben(s);
    if (!z.length) return { fehler:'leer' };
    var fehlt = ohneBild(z, s);
    if (fehlt.length) return { fehler:'bilder', fehlt:fehlt };
    // als «andere» Buchstaben nur solche mit mindestens 3 Bildern (keine Raritäten wie Ä, Q, Y)
    var haeufig = Object.keys(m).filter(function(c){ return m[c].length >= 3; }), genutzt = {}, D = durchmesser(z.length);
    function bild(c){
      var l = m[c], frisch = l.filter(function(i){ return !genutzt[i]; }), k = wahl(frisch.length ? frisch : l, rnd);
      genutzt[k] = 1; return k;
    }
    var scheiben = z.map(function(c, nr){
      var bs = [c].concat(mischen(haeufig.filter(function(x){ return x !== c; }), rnd).slice(0, PAARE - 1));   // bs[0] = Lösung
      var bilder = bs.map(bild);
      var platz = mischen([0, 1, 2, 3, 4], rnd), felder = [], bildOrt = [];   // platz[k] = Buchstabe an Stelle 2k
      platz.forEach(function(li, k){ felder[2 * k] = li === 0 ? { art:'frei' } : { art:'b', t:bs[li] }; });
      var gegenueber = platz.map(function(li, k){ return { li:li, pos:(2 * k + 5) % FELDER }; });
      if (o.anordnung === 'durcheinander'){
        // Bilder auf die ungeraden Stellen verteilen, höchstens eines gegenüber seinem Buchstaben
        var ungerade = [1, 3, 5, 7, 9], best = null;
        for (var v = 0; v < 60; v++){
          var p = mischen(ungerade, rnd), treffer = 0;
          gegenueber.forEach(function(g, j){ if (p[j] === g.pos) treffer++; });
          if (!best || treffer < best.t){ best = { p:p, t:treffer }; if (treffer <= 1 && v > 2) break; }
        }
        gegenueber.forEach(function(g, j){ bildOrt[g.li] = best.p[j]; });
      } else gegenueber.forEach(function(g){ bildOrt[g.li] = g.pos; });
      bs.forEach(function(_, li){ var b = BILDER[bilder[li]]; felder[bildOrt[li]] = { art:'bild', t:b.e, w:b.w[s], nr:bilder[li], loes:li === 0 }; });
      return { b:c, d:D[nr], drehung:Math.round(rnd() * 36), felder:felder, frei:{ e:BILDER[bilder[0]].e, w:BILDER[bilder[0]].w[s] } };
    });
    return { b:z, scheiben:scheiben };
  }
  /* Scheiben auf Seiten verteilen (Pixel): r = Radien, flaeche = { b (Breite), h1 (Höhe auf Seite 1), h (weitere Seiten) },
     abstand = Platz zwischen den Scheiben. Jede Scheibe kommt an die erste freie Stelle (von oben, dann von links) auf der
     ersten Seite, wo sie Platz hat. Probiert mehrere Reihenfolgen und nimmt eine mit möglichst wenig Seiten – lieber
     gemischt als der Grösse nach, damit die Reihenfolge nicht schon auf dem Blatt steht.
     → [[{ i, x, y }]] (Mittelpunkte, je Seite) */
  function packen(r, flaeche, abstand, rnd){
    var SCHRITT = 6;
    function einmal(folge){
      var seiten = [];
      for (var k = 0; k < folge.length; k++){
        var i = folge[k], ri = r[i], ok = null;
        for (var s = 0; s <= seiten.length && !ok; s++){
          if (s === seiten.length) seiten.push([]);
          var h = s ? flaeche.h : flaeche.h1, liste = seiten[s];
          if (2 * ri > h || 2 * ri > flaeche.b){ if (s === seiten.length - 1 && !liste.length && s > 0) return null; continue; }
          for (var y = ri; y <= h - ri && !ok; y += SCHRITT){
            for (var x = ri; x <= flaeche.b - ri; x += SCHRITT){
              var frei = true;
              for (var q = 0; q < liste.length; q++){ var a = liste[q], dx = a.x - x, dy = a.y - y, mind = r[a.i] + ri + abstand; if (dx * dx + dy * dy < mind * mind){ frei = false; break; } }
              if (frei){ ok = { i:i, x:x, y:y }; liste.push(ok); break; }
            }
          }
        }
        if (!ok) return null;
      }
      while (seiten.length && !seiten[seiten.length - 1].length) seiten.pop();
      return seiten;
    }
    var idx = r.map(function(_, i){ return i; }), best = null;
    for (var v = 0; v < 14; v++){
      var s = einmal(mischen(idx, rnd));
      if (s && (!best || s.length < best.length)) best = s;
    }
    var sortiert = einmal(idx.slice().sort(function(a, b){ return r[b] - r[a]; }));
    if (sortiert && (!best || sortiert.length < best.length)) best = sortiert;
    return best || [idx.map(function(i){ return { i:i, x:r[i], y:r[i] }; })];
  }
  return { BILDER:BILDER, anlaut:anlaut, nachBuchstaben:nachBuchstaben, zerlege:zerlege, ohneBild:ohneBild, durchmesser:durchmesser, masse:masse,
    raetsel:raetsel, packen:packen, zufall:zufall, FELDER:FELDER };
})();
/* KERN-ENDE */

var PX_MM = Labor.PX_MM, SEITE_B = 703, SEITE_H = 1031, RAND_X = 32, RAND_O = 26, RAND_U = 30;
var INNEN_B = SEITE_B - 2 * RAND_X, INNEN_H = SEITE_H - RAND_O - RAND_U, ABSTAND = 3 * PX_MM, FOLGE_KOPF = 28;
var SPRACH_WAHL = [['de', 'Deutsch'], ['en', 'English'], ['fr', 'Français'], ['it', 'Italiano']];
var SPRACH_NAME = { de:tx('Deutsch'), en:tx('Englisch'), fr:tx('Französisch'), it:tx('Italienisch') };
var ANORDNUNG = [['gegenueber', tx('Gegenüber (leichter)')], ['durcheinander', tx('Irgendwo auf der Sonne (schwieriger)')]];
var TINTE = '#1C2530';
function esc(t){ return Labor.esc(t); }
function f1(x){ return String(Math.round(x * 10) / 10); }
function chips(name, liste, label){ return '<div class="an-chips" role="radiogroup" aria-label="' + label + '">' + liste.map(function(a){ return '<label><input type="radio" name="' + name + '" value="' + a[0] + '"><span' + (name === 'anSprache' ? ' lang="' + a[0] + '"' : '') + '>' + a[1] + '</span></label>'; }).join('') + '</div>'; }

var VORLAGE = '<div class="an">' +
  tx('<header class="an-kopf"><p class="augenbraue">Rätselgenerator</p><h1>Anlautsonnen</h1>') +
    tx('<p>Zu jedem Bild gehört sein Anfangsbuchstabe – nur einer fehlt. Der Grösse nach gelegt, ergeben die fehlenden Buchstaben das Lösungswort.</p></header>') +
  tx('<div class="an-layout"><section class="an-eingabe" aria-label="Eingaben">') +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">1</span><div><h2>Lösungswort</h2><p>Jeder Buchstabe bekommt eine eigene Sonne (2 bis 12 Buchstaben).</p></div></div>') +
      tx('<label class="feld-label" for="anWort">Lösungswort</label>') +
      '<input type="text" id="anWort" class="an-wort-eingabe" maxlength="40" autocomplete="off" spellcheck="false">' +
      '<p class="an-info" id="anWortInfo" aria-live="polite"></p>' +
    '</div>' +
    tx('<div class="karte" id="anBildKarte" hidden><div class="karte-kopf"><span class="stufe" aria-hidden="true">2</span><div><h2>Bilder</h2><p>Die Kinder benennen die Bilder. Der Anfangsbuchstabe des Namens zählt.</p></div></div>') +
      tx('<p class="feld-label">Sprache der Bildwörter</p>') + chips('anSprache', SPRACH_WAHL, tx('Sprache der Bildwörter')) +
      '<div id="anAnordnungZeile" class="an-abstand" hidden>' + tx('<p class="feld-label">Wo steht der Buchstabe zum Bild?</p>') + chips('anAnordnung', ANORDNUNG, tx('Wo steht der Buchstabe zum Bild?')) +
        '<p class="hinweis" id="anAnordnungInfo"></p></div>' +
    '</div>' +
    tx('<div class="karte" id="anBlattKarte" hidden><div class="karte-kopf"><span class="stufe" aria-hidden="true">3</span><div><h2>Arbeitsblatt</h2></div></div>') +
      tx('<label class="opt"><input type="checkbox" id="anKaestchen"><span>Kästchen für das Lösungswort</span></label>') +
    '</div>' +
  '</section>' +
  tx('<section class="an-ausgabe" aria-label="Ergebnis">') +
    '<div id="anMeldung" aria-live="polite"></div>' +
    '<div class="an-werkzeug" id="anWerkzeug" hidden>' +
      tx('<button type="button" class="btn klein" id="anZeigeLoesung" aria-pressed="false">Lösung zeigen</button>') +
      tx('<button type="button" class="btn klein" id="anNeu" title="Andere Bilder, Buchstaben und Plätze">Neu mischen</button>') +
      '<span class="abstand"></span>' + Labor.blattSchalterHtml() +
      tx('<label><input type="checkbox" id="anMitLoesung"> mit Lösungsblatt</label>') +
      tx('<button type="button" class="btn klein primary" id="anPdf">PDF herunterladen</button>') +
      tx('<button type="button" class="btn klein primary" id="anHerunterladen" hidden title="Als HTML-Datei speichern, öffnen und drucken">Arbeitsblatt herunterladen</button>') +
    '</div>' +
    tx('<p class="an-tipp" id="anTipp" hidden>Tipp: Passt ein Bild nicht? Klicke darauf – dann kommt ein anderes mit demselben Anfangsbuchstaben.</p>') +
    '<div class="an-blaetter"><div class="an-seiten" id="anSeiten"></div>' +
    '<div class="an-rahmen an-loesung-rahmen" hidden><article class="an-blatt an-loesungsblatt" id="anLoesung" aria-hidden="true"></article></div></div>' +
  '</section></div></div>';

var SYMBOL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">' +
  '<circle cx="9" cy="10" r="7.5"/><path d="M9 4.6v10.8M4.3 7.3l9.4 5.4M4.3 12.7l9.4-5.4" stroke-width="1.2"/><circle cx="18.5" cy="17.5" r="4.5"/><path d="M18.5 14.5v6M15.9 16l5.2 3M15.9 19l5.2-3" stroke-width="1"/></svg>';

Labor.registriere({
  id:'anlautscheiben',
  titel:'Anlautsonnen',
  frueher:'Anlautscheiben',
  kurz:'Bilder und Anfangsbuchstaben – die fehlenden ergeben der Grösse nach das Wort',
  beschreibung:'Für jeden Buchstaben des Lösungsworts eine Sonne mit Bildern und Buchstaben: Zu jedem Bild gehört sein Anfangsbuchstabe, nur einer fehlt. Wer die fehlenden Buchstaben einträgt und die Sonnen der Grösse nach legt, liest das Lösungswort. Bildwörter auf Deutsch, Englisch, Französisch oder Italienisch, mit Lösungsblatt.',
  merkmale:['Lösungswort mit 2 bis 12 Buchstaben', 'Bildwörter in vier Sprachen', 'Mit Lösungsblatt'],
  symbol:SYMBOL,
  css:'raetsel/anlautscheiben/anlautscheiben.css',
  html:VORLAGE,
  start:starte
});

/* ===== Bedienung ===== */
function starte(bereich){
  var $ = function(s){ return bereich.querySelector(s); }, aus = false;
  var TAB = 'anlautscheiben-eingaben', OPT = 'anlautscheiben-einstellungen';
  // Keine Vorauswahl bei Sprache und Anordnung; Kästchen angekreuzt
  var STANDARD = { sprache:'', anordnung:'', kaestchen:true, mitLoesung:true, titelAn:true, anleitungAn:true };
  var st = { wort:'', seed:Math.floor(Math.random() * 1e9) + 1, tausch:{}, tauschFuer:'', opt:Object.assign({}, STANDARD) };
  try { var o = JSON.parse(localStorage.getItem(OPT)); if (o) Object.assign(st.opt, o); } catch(x){}
  try { var e = JSON.parse(sessionStorage.getItem(TAB)); if (e){ st.wort = String(e.wort || ''); st.seed = +e.seed || st.seed; if (e.tausch && typeof e.tausch === 'object'){ st.tausch = e.tausch; st.tauschFuer = String(e.tauschFuer || ''); } } } catch(x){}
  function gueltig(liste, v){ return liste.some(function(a){ return a[0] === v; }); }
  if (!gueltig(SPRACH_WAHL, st.opt.sprache)) st.opt.sprache = '';
  if (!gueltig(ANORDNUNG, st.opt.anordnung)) st.opt.anordnung = '';
  var timer = 0;
  function speichernJetzt(){ clearTimeout(timer); timer = 0;
    try { sessionStorage.setItem(TAB, JSON.stringify({ wort:st.wort, seed:st.seed, tausch:st.tausch, tauschFuer:st.tauschFuer })); } catch(x){}
    try { localStorage.setItem(OPT, JSON.stringify(st.opt)); } catch(x){} }
  function speichern(){ clearTimeout(timer); timer = setTimeout(speichernJetzt, 200); }
  function meldung(art, html){ $('#anMeldung').innerHTML = html ? '<div class="meldung ' + art + '">' + html + '</div>' : ''; }

  var warte = 0;
  $('#anWort').value = st.wort;
  $('#anWort').addEventListener('input', function(){ st.wort = this.value; speichern(); clearTimeout(warte); warte = setTimeout(zeichnen, 250); });
  function radios(name, schluessel){
    [].forEach.call(bereich.querySelectorAll('input[name="' + name + '"]'), function(r){
      r.checked = r.value === st.opt[schluessel];
      r.addEventListener('change', function(){ if (!r.checked) return; st.opt[schluessel] = r.value; speichern(); zeichnen(); });
    });
  }
  radios('anSprache', 'sprache');
  radios('anAnordnung', 'anordnung');
  [['#anKaestchen', 'kaestchen'], ['#anMitLoesung', 'mitLoesung']].forEach(function(x){
    $(x[0]).checked = !!st.opt[x[1]];
    $(x[0]).addEventListener('change', function(){ st.opt[x[1]] = this.checked; speichern(); if (x[1] !== 'mitLoesung') zeichnen(); });
  });
  Labor.blattSchalter(bereich, st.opt, function(){ speichern(); zeichnen(); });
  $('#anZeigeLoesung').addEventListener('click', function(){
    var an = this.getAttribute('aria-pressed') !== 'true'; this.setAttribute('aria-pressed', an ? 'true' : 'false');
    $('#anLoesung').classList.toggle('zeigen', an); $('#anLoesung').setAttribute('aria-hidden', an ? 'false' : 'true');
  });
  $('#anNeu').addEventListener('click', function(){ st.seed = Math.floor(Math.random() * 1e9) + 1; speichern(); zeichnen(); });

  /* ---------- Texte ---------- */
  function schritte(){
    var o = st.opt, andere = o.sprache && o.sprache !== Labor.sprache;
    return [
      tx('Schneide die Sonnen aus.'),
      (o.anordnung === 'gegenueber' ? tx('Zu jedem Bild gehört der Buchstabe gegenüber: der Anfangsbuchstabe seines Namens.')
        : tx('Zu jedem Bild gehört ein Buchstabe auf derselben Sonne: der Anfangsbuchstabe seines Namens.')) +
        (andere ? ' ' + tx('Benenne die Bilder auf {s}.', { s:SPRACH_NAME[o.sprache] }) : ''),
      o.anordnung === 'gegenueber' ? tx('Ein Kreis ist leer. Schreibe den Anfangsbuchstaben des Bildes gegenüber hinein.')
        : tx('Ein Bild hat keinen Buchstaben. Schreibe seinen Anfangsbuchstaben in den leeren Kreis.'),
      tx('Lege die Sonnen der Grösse nach nebeneinander, von der grössten zur kleinsten. Die Buchstaben in den leeren Kreisen ergeben das Lösungswort.')
    ];
  }

  /* ---------- Zeichnen ---------- */
  var R = null;
  function verstecken(){
    R = null; $('#anWerkzeug').hidden = true; $('#anTipp').hidden = true; $('#anSeiten').innerHTML = ''; $('#anLoesung').innerHTML = ''; $('#anLoesung').parentNode.hidden = true;
  }
  function zeichnen(){
    if (aus) return;
    var o = st.opt, z = Kern.zerlege(st.wort), n = z.b.length;
    var wortOk = n >= 2 && n <= 12;
    $('#anBildKarte').hidden = !wortOk;
    $('#anAnordnungZeile').hidden = !wortOk || !o.sprache;
    $('#anBlattKarte').hidden = !wortOk || !o.sprache || !o.anordnung;
    var D = Kern.durchmesser(n);
    $('#anWortInfo').textContent = n ? (n === 1 ? tx('1 Buchstabe') : tx('{n} Buchstaben → {n} Sonnen', { n:n })) +
      (n >= 2 && n <= 12 ? ' (' + tx('{a} bis {b} cm', { a:String(D[0] / 10), b:String(D[n - 1] / 10) }) + ')' : '') +
      (z.weg.length ? ' · ' + tx('weggelassen: {l}', { l:z.weg.join(' ') }) : '') : '';
    $('#anAnordnungInfo').textContent = o.anordnung === 'gegenueber' ? tx('Bild und Buchstabe liegen sich auf derselben Linie gegenüber.')
      : o.anordnung === 'durcheinander' ? tx('Die Bilder stehen nicht beim Buchstaben – die Kinder ordnen sie selbst zu.') : '';
    var fehlt = !n ? tx('Gib links ein Lösungswort ein.') : n < 2 ? tx('Das Lösungswort braucht mindestens 2 Buchstaben.')
      : n > 12 ? tx('Das Lösungswort hat {n} Buchstaben – höchstens 12 gehen (jeder Buchstabe ist eine Sonne).', { n:n })
      : !o.sprache ? tx('Wähle links, in welcher Sprache die Bilder benannt werden.')
      : !o.anordnung ? tx('Wähle links, wo der Buchstabe zum Bild steht.') : '';
    if (fehlt){ verstecken(); meldung('info', '<p>' + esc(fehlt) + '</p>'); return; }
    var r = Kern.raetsel({ wort:st.wort, sprache:o.sprache, anordnung:o.anordnung }, st.seed);
    if (r.fehler){
      verstecken();
      meldung('warnung', '<p>' + esc(tx('Für {l} gibt es auf {s} kein Bild mit diesem Anfangsbuchstaben. Ändere das Lösungswort (z. B. UE statt Ü, KS statt X) oder wähle eine andere Sprache.',
        { l:(r.fehlt || []).map(function(c){ return '«' + c + '»'; }).join(', '), s:SPRACH_NAME[o.sprache] })) + '</p>');
      return;
    }
    meldung('');
    R = r;
    tauschAnwenden();
    $('#anWerkzeug').hidden = false; $('#anTipp').hidden = false; $('#anLoesung').parentNode.hidden = false;
    // Seite 1: zuerst Kopf (Titel, Anleitung, Kästchen) zeichnen und messen, dann die Scheiben verteilen
    $('#anSeiten').innerHTML = seite(kopf(), '', 0);
    var k = $('#anSeiten .an-kopfteil'), kh = k ? k.offsetHeight : 0;
    if (!k || (!kh && (o.titelAn || o.anleitungAn || o.kaestchen))) kh = 280;
    var radien = R.scheiben.map(function(s){ return s.d / 2 * PX_MM; });
    var h1 = INNEN_H - kh - (kh ? 16 : 0), h = INNEN_H - FOLGE_KOPF;
    var verteilt = Kern.packen(radien, { b:INNEN_B, h1:h1, h:h }, ABSTAND, Kern.zufall(st.seed ^ 0x5f3759df));
    var html = '';
    verteilt.forEach(function(liste, si){
      html += seite(si ? '<p class="an-seitenkopf">' + esc(tx('Anlautsonnen – Seite {i} von {n}', { i:si + 1, n:verteilt.length })) + '</p>' : kopf(),
        '<div class="an-flaeche" style="height:' + f1(si ? h : h1) + 'px">' + liste.map(function(p){
          var s = R.scheiben[p.i], d = s.d * PX_MM;
          return scheibe(s, 1, p.x - d / 2, p.y - d / 2, false, p.i);
        }).join('') + '</div>', si);
    });
    $('#anSeiten').innerHTML = html;
    $('#anLoesung').innerHTML = loesung();
  }
  function seite(kopfHtml, inhalt, nr){
    return '<div class="an-rahmen"><article class="an-blatt an-seite" data-seite="' + nr + '">' + kopfHtml + inhalt + '</article></div>';
  }
  function kopf(){
    var o = st.opt, t = '';
    if (o.titelAn) t += '<h2>' + esc(tx('Anlautsonnen')) + '</h2>';
    if (o.anleitungAn) t += '<ol class="an-anleitung">' + schritte().map(function(s){ return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    if (o.kaestchen) t += kaestchen(false);
    return t ? '<div class="an-kopfteil">' + t + '</div>' : '';
  }
  // Kästchen fürs Lösungswort; über jedem ein kleiner Kreis, der so viel kleiner wird wie die Scheiben
  function kaestchen(mitLoesung){
    var D = R.scheiben.map(function(s){ return s.d; }), gross = D[0], klein = D[D.length - 1];
    return '<div class="an-antwort"><span class="an-antwort-text">' + esc(tx('Lösungswort:')) + '</span><span class="an-kaesten">' + R.scheiben.map(function(s){
      var g = gross === klein ? 16 : 7 + 13 * (s.d - klein) / (gross - klein);
      return '<span class="an-kasten"><span class="an-mini" style="width:' + f1(g) + 'px;height:' + f1(g) + 'px"></span><span class="an-feldk">' + (mitLoesung ? esc(s.b) : '') + '</span></span>';
    }).join('') + '</span></div>';
  }
  /* Eine Scheibe als HTML: Umriss (Schnittlinie) und Speichen als SVG, darüber die Kreise mit Buchstabe oder Bild.
     k = Massstab (1 = Originalgrösse); loesung: den fehlenden Buchstaben rot eintragen */
  function scheibe(s, k, x, y, loesung, nr){
    var m = Kern.masse(s.d), mm = PX_MM * k, D = s.d * mm, c = D / 2, f = m.f * mm, rs = m.rs * mm, n = s.felder.length;
    var svg = '<svg class="an-umriss" width="' + f1(D) + '" height="' + f1(D) + '" viewBox="0 0 ' + f1(D) + ' ' + f1(D) + '" aria-hidden="true">' +
      '<circle cx="' + f1(c) + '" cy="' + f1(c) + '" r="' + f1(c - 0.6) + '" fill="#fff" ' + Labor.schnitt(mm) + '/>';
    var felder = '';
    s.felder.forEach(function(fe, j){
      var w = (s.drehung + j * 360 / n - 90) * Math.PI / 180, fx = c + Math.cos(w) * rs, fy = c + Math.sin(w) * rs;
      svg += '<line x1="' + f1(c) + '" y1="' + f1(c) + '" x2="' + f1(c + Math.cos(w) * (rs - f / 2)) + '" y2="' + f1(c + Math.sin(w) * (rs - f / 2)) + '" stroke="' + TINTE + '" stroke-width="' + f1(Math.max(0.6, 0.28 * mm)) + '"/>';
      var inhalt = fe.art === 'b' ? '<span class="an-bst" style="font-size:' + f1(f * 0.6) + 'px">' + esc(fe.t) + '</span>'
        : fe.art === 'bild' ? '<span class="an-emoji" style="font-size:' + f1(f * 0.6) + 'px">' + esc(fe.t) + '</span>'
        : loesung ? '<span class="an-bst an-rot" style="font-size:' + f1(f * 0.6) + 'px">' + esc(s.b) + '</span>' : '';
      var tausch = fe.art === 'bild' && nr !== undefined ? ' an-tauschbar" data-s="' + nr + '" data-j="' + j + '" role="button" tabindex="0" title="' + esc(tx('Anderes Bild')) + '" aria-label="' + esc(tx('Anderes Bild statt {w}', { w:fe.w })) : '';
      felder += '<span class="an-feld' + (fe.art === 'frei' ? ' an-frei' : '') + tausch + '" style="left:' + f1(fx - f / 2) + 'px;top:' + f1(fy - f / 2) + 'px;width:' + f1(f) + 'px;height:' + f1(f) + 'px;border-width:' + f1(Math.max(0.8, 0.35 * mm)) + 'px">' + inhalt + '</span>';
    });
    svg += '<circle cx="' + f1(c) + '" cy="' + f1(c) + '" r="' + f1(Math.max(1, 0.7 * mm)) + '" fill="' + TINTE + '"/></svg>';
    var pos = x === null ? '' : 'left:' + f1(x) + 'px;top:' + f1(y) + 'px;';
    return '<div class="an-scheibe' + (x === null ? ' an-frei-stehend' : '') + '" style="' + pos + 'width:' + f1(D) + 'px;height:' + f1(D) + 'px">' + svg + felder + '</div>';
  }
  function loesung(){
    var o = st.opt, n = R.scheiben.length, k = n <= 3 ? 0.62 : n <= 6 ? 0.5 : 0.42;
    return (o.titelAn ? '<h2>' + esc(tx('Anlautsonnen – Lösung')) + '</h2>' : '<p class="an-anleitung-text"><b>' + esc(tx('Lösung')) + '</b></p>') +
      '<p class="an-loesung-wort">' + esc(tx('Lösungswort:')) + ' <b>' + esc(R.b.join('')) + '</b></p>' +
      '<div class="an-loesung-reihe">' + R.scheiben.map(function(s, i){
        return '<figure class="an-loesung-scheibe">' + scheibe(s, k, null, null, true) +
          '<figcaption><b>' + (i + 1) + '.</b> <span class="an-emoji">' + esc(s.frei.e) + '</span> ' + esc(s.frei.w) + ' → <b class="an-rot">' + esc(s.b) + '</b></figcaption></figure>';
      }).join('') + '</div>';
  }

  /* ---------- Bild austauschen: Klick (oder Enter) auf ein Bild auf dem Arbeitsblatt ----------
     Gespeichert wird je Sonne und Platz die Nummer des neuen Bildes; es gilt, solange Wort, Sprache, Anordnung und
     Mischung gleich bleiben. Das neue Bild hat denselben Anfangsbuchstaben und kommt möglichst noch nirgends vor. */
  function tauschSchluessel(){ var o = st.opt; return [st.wort, o.sprache, o.anordnung, st.seed].join('|'); }
  function tauschAnwenden(){
    var sp = st.opt.sprache;
    if (st.tauschFuer !== tauschSchluessel()){ st.tausch = {}; st.tauschFuer = tauschSchluessel(); }
    Object.keys(st.tausch).forEach(function(k){
      var p = k.split(':'), s = R.scheiben[+p[0]], fe = s && s.felder[+p[1]], b = Kern.BILDER[st.tausch[k]];
      if (!fe || fe.art !== 'bild' || !b || !b.w[sp] || b.w[sp] === '-' || Kern.anlaut(b.w[sp], sp) !== Kern.anlaut(fe.w, sp)) return;
      fe.t = b.e; fe.w = b.w[sp]; fe.nr = st.tausch[k];
      if (fe.loes) s.frei = { e:b.e, w:b.w[sp] };
    });
  }
  function tauschen(si, j, mitTastatur){
    var s = R && R.scheiben[si], fe = s && s.felder[j], sp = st.opt.sprache;
    if (!fe || fe.art !== 'bild') return;
    var alle = Kern.nachBuchstaben(sp)[Kern.anlaut(fe.w, sp)] || [], da = {};
    R.scheiben.forEach(function(x){ x.felder.forEach(function(f){ if (f.art === 'bild') da[f.nr] = 1; }); });
    var frei = alle.filter(function(i){ return !da[i]; }), wahl = frei.length ? frei : alle.filter(function(i){ return i !== fe.nr; });
    if (!wahl.length){ meldung('info', '<p>' + esc(tx('Für «{b}» gibt es kein anderes Bild.', { b:Kern.anlaut(fe.w, sp) })) + '</p>'); return; }
    st.tausch[si + ':' + j] = wahl[Math.floor(Math.random() * wahl.length)]; st.tauschFuer = tauschSchluessel();
    speichern(); zeichnen();
    if (mitTastatur){ var el = bereich.querySelector('#anSeiten .an-tauschbar[data-s="' + si + '"][data-j="' + j + '"]'); if (el) el.focus(); }
  }
  $('#anSeiten').addEventListener('click', function(ev){ var el = ev.target.closest('.an-tauschbar'); if (el) tauschen(+el.dataset.s, +el.dataset.j, false); });
  $('#anSeiten').addEventListener('keydown', function(ev){
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    var el = ev.target.closest('.an-tauschbar'); if (!el) return;
    ev.preventDefault(); tauschen(+el.dataset.s, +el.dataset.j, true);
  });

  /* ---------- PDF, Herunterladen ---------- */
  function blaetter(){ return [].slice.call(bereich.querySelectorAll('#anSeiten .an-blatt')).concat(st.opt.mitLoesung ? [$('#anLoesung')] : []); }
  function druckVorbereiten(){ document.body.classList.toggle('mit-loesung', !!st.opt.mitLoesung); }
  window.addEventListener('beforeprint', druckVorbereiten);
  function fehler(t){ meldung('fehler', '<p>' + esc(t) + '</p>'); }
  function dateiname(){ return Labor.pdfName('Anlautsonnen', R ? R.b.join('') : ''); }
  Labor.pdfKnopf($('#anPdf'), function(){ return R && { blaetter:blaetter(), name:dateiname() }; }, fehler);
  var speicherOrt = null;
  if (Labor.imArtefakt()){
    $('#anPdf').hidden = true;
    Labor.claude('downloads').then(function(d){ if (!d || aus) return; speicherOrt = d; $('#anHerunterladen').hidden = false; });
  }
  $('#anHerunterladen').addEventListener('click', function(){
    if (!speicherOrt || !R) return;
    var inhalt = blaetter().map(function(b, i){ var k = b.cloneNode(true); k.removeAttribute('id'); k.removeAttribute('aria-hidden'); k.classList.remove('zeigen'); if (i) k.classList.add('neue-seite'); return k.outerHTML; }).join('');
    speicherOrt.save({ filename:dateiname().replace(/\.pdf$/, '.html'), data:Labor.blattDatei(tx('Anlautsonnen'), inhalt, '.an-loesungsblatt{display:block}') }).catch(function(e){
      if (e && e.code === 'declined') return;
      meldung('warnung', tx('<p>Das Speichern hat nicht geklappt') + (e && e.message ? ' (' + esc(e.message) + ')' : '') + '.</p>');
    });
  });

  zeichnen();
  // Schriften laden nach: Kopf neu messen
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ if (!aus && R) zeichnen(); });
  return function stopp(){ aus = true; if (timer) speichernJetzt(); clearTimeout(warte); window.removeEventListener('beforeprint', druckVorbereiten); document.body.classList.remove('mit-loesung'); };
}
})();
