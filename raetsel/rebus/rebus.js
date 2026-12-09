/* Rätsellabor · Rebus
   Wörter und Sätze werden zu Bilderrätseln: Bilder (Emojis) mit klassischen Rebus-Zeichen.
   Teile: Kern (Zerlegung in Bilder und Zeichen), Vorlage (Oberfläche),
   Bedienung (wird bei jedem Öffnen gestartet und beim Verlassen mit stopp() aufgeräumt). */
(function(){
'use strict';
var tx = Labor.uebersetzer('rebus');

/* KERN-START */
/* ===== Kern des Rebus =====
   Jedes Wort wird von links nach rechts in Teile zerlegt, meist genau ein Bild pro Wort. Ein Bild (Emoji mit deutschem Namen)
   wird mit Regeln zum gesuchten Teil, die man der Reihe nach anwendet:
     ko=i  = «ko» durch «i» ersetzen (auch mehrere Buchstaben)     −k = den Buchstaben k weglassen     +r = r am Ende anhängen
   Beispiel «Ich arbeite gerne»: 👨‍🍳 KOCH ko=i → ICH, 🐜 AMEISE m=rb s=t → ARBEITE, 🍐 BIRNE bi=ge → GERNE.
   Gesucht wird die Zerlegung mit den kleinsten «Kosten» (wenige Bilder, wenige Regeln); ein wenig Zufall sorgt für Abwechslung. */
var Kern = (function(){
'use strict';

/* Sprache der Bildnamen: Deutsch, Englisch, Französisch oder Italienisch (ohne Akzente, wie im Rätsel geschrieben).
   Standard ist die Sprache der Seite; im Generator lässt sie sich unabhängig davon wählen (Kern.sprache). */
var SPRACHE = (typeof Labor !== 'undefined' && Labor.sprache) || 'de';
var NAMEN_IT = 'CUOCO👨‍🍳 PILOTA👨‍✈️ PITTORE👨‍🎨 CONTADINO👨‍🌾 ASTRONAUTA👨‍🚀 MAESTRO👨‍🏫 MEDICO👨‍⚕️ CANE🐶 GATTO🐱 TOPO🐭 CRICETO🐹 CONIGLIO🐰 VOLPE🦊 ORSO🐻 PANDA🐼 KOALA🐨 TIGRE🐯 LEONE🦁 MUCCA🐮 MAIALE🐷 RANA🐸 SCIMMIA🐵 GALLINA🐔 PINGUINO🐧 UCCELLO🐦 PULCINO🐤 ANATRA🦆 AQUILA🦅 GUFO🦉 LUPO🐺 CAVALLO🐴 UNICORNO🦄 APE🐝 BRUCO🐛 FARFALLA🦋 LUMACA🐌 COCCINELLA🐞 FORMICA🐜 RAGNO🕷️ TARTARUGA🐢 SERPENTE🐍 LUCERTOLA🦎 POLPO🐙 GRANCHIO🦀 ARAGOSTA🦞 PESCE🐟 DELFINO🐬 BALENA🐳 SQUALO🦈 COCCODRILLO🐊 ELEFANTE🐘 GIRAFFA🦒 ZEBRA🦓 CAMMELLO🐫 CANGURO🦘 PECORA🐑 CAPRA🐐 CERVO🦌 GALLO🐓 TACCHINO🦃 PAPPAGALLO🦜 CIGNO🦢 FENICOTTERO🦩 PAVONE🦚 COLOMBA🕊️ RICCIO🦔 PIPISTRELLO🦇 SCOIATTOLO🐿️ LONTRA🦦 TORO🐂 RINOCERONTE🦏 IPPOPOTAMO🦛 RATTO🐀 BRADIPO🦥 GORILLA🦍 LAMA🦙 LEOPARDO🐆 DINOSAURO🦕 DRAGO🐉 SCORPIONE🦂 VERME🪱 SCARABEO🪲 MOSCA🪰 ZANZARA🦟 FOCA🦭 MELA🍎 PERA🍐 BANANA🍌 UVA🍇 FRAGOLA🍓 CILIEGIA🍒 LIMONE🍋 ARANCIA🍊 ANGURIA🍉 ANANAS🍍 KIWI🥝 COCCO🥥 AVOCADO🥑 CAROTA🥕 MAIS🌽 CETRIOLO🥒 POMODORO🍅 PATATA🥔 CIPOLLA🧅 AGLIO🧄 BROCCOLO🥦 PEPERONE🫑 OLIVA🫒 FUNGO🍄 ARACHIDE🥜 CASTAGNA🌰 PANE🍞 BRETZEL🥨 CORNETTO🥐 BAGUETTE🥖 FORMAGGIO🧀 UOVO🥚 BURRO🧈 PANCETTA🥓 CIALDA🧇 PANCAKE🥞 PIZZA🍕 HAMBURGER🍔 PATATINE🍟 PANINO🥪 SPAGHETTI🍝 RISO🍚 SUSHI🍣 TORTA🍰 BISCOTTO🍪 CIAMBELLA🍩 POPCORN🍿 CIOCCOLATO🍫 CARAMELLA🍬 LECCALECCA🍭 MIELE🍯 LATTE🥛 CAFFE☕ TE🍵 SUCCO🧃 GHIACCIO🧊 SALE🧂 CUCCHIAIO🥄 COLTELLO🔪 PENTOLA🍲 SOLE☀️ LUNA🌙 STELLA⭐ NUVOLA☁️ ARCOBALENO🌈 FULMINE⚡ FIOCCO❄️ PUPAZZO⛄ FUOCO🔥 GOCCIA💧 ONDA🌊 VULCANO🌋 MONTAGNA⛰️ ISOLA🏝️ SASSO🪨 LEGNO🪵 TERRA🌍 PIANETA🪐 COMETA☄️ TORNADO🌪️ ALBERO🌳 ABETE🌲 PALMA🌴 CACTUS🌵 GIRASOLE🌻 ROSA🌹 TULIPANO🌷 FIORE🌸 TRIFOGLIO🍀 FOGLIA🍁 CONCHIGLIA🐚 PIUMA🪶 TENDA⛺ OMBRELLO☂️ CASA🏠 CASTELLO🏰 SCUOLA🏫 CHIESA⛪ TORRE🗼 PONTE🌉 FABBRICA🏭 OSPEDALE🏥 ALBERGO🏨 AUTO🚗 AUTOBUS🚌 TRAM🚋 TRENO🚆 LOCOMOTIVA🚂 BICI🚲 MONOPATTINO🛴 MOTO🏍️ TRATTORE🚜 CAMION🚚 TAXI🚕 AEREO✈️ RAZZO🚀 NAVE🚢 BARCA🚤 VELIERO⛵ CANOA🛶 ELICOTTERO🚁 ANCORA⚓ FUNIVIA🚡 UFO🛸 SATELLITE🛰️ CHIAVE🔑 LUCCHETTO🔒 MARTELLO🔨 ASCIA🪓 SEGA🪚 FORBICI✂️ RIGHELLO📏 MATITA✏️ PENNELLO🖌️ LIBRO📖 LIBRI📚 LETTERA✉️ PACCO📦 REGALO🎁 PALLONCINO🎈 NASTRO🎀 AQUILONE🪁 ORSACCHIOTTO🧸 DADO🎲 PUZZLE🧩 PALLA⚽ COPPA🏆 MEDAGLIA🥇 CHITARRA🎸 PIANOFORTE🎹 TAMBURO🥁 TROMBA🎺 VIOLINO🎻 CAMPANA🔔 MICROFONO🎤 FOTOCAMERA📷 TELEVISORE📺 TELEFONO☎️ CELLULARE📱 SVEGLIA⏰ OROLOGIO⌚ CLESSIDRA⌛ CANDELA🕯️ TORCIA🔦 CALAMITA🧲 SCALA🪜 SEDIA🪑 LETTO🛏️ VASCA🛁 DOCCIA🚿 PORTA🚪 FINESTRA🪟 SCOPA🧹 SPUGNA🧽 CESTO🧺 SECCHIO🪣 CALZINO🧦 JEANS👖 VESTITO👗 SCARPA👟 STIVALE👢 CAPPELLO🎩 CORONA👑 ANELLO💍 OCCHIALI👓 GUANTI🧤 SCIARPA🧣 ZAINO🎒 BORSA👜 VALIGIA🧳 MONETA🪙 DIAMANTE💎 SCUDO🛡️ ARCO🏹 BOOMERANG🪃 BUSSOLA🧭 MAPPA🗺️ MICROSCOPIO🔬 TELESCOPIO🔭 CEROTTO🩹 SIRINGA💉 TERMOMETRO🌡️ BANDIERA🚩 BERSAGLIO🎯 YOYO🪀 SKATEBOARD🛹 PATTINO⛸️ SCI🎿 SLITTA🛷 PARACADUTE🪂 MASCHERA🎭 VASO🏺 TRAPPOLA🪤 SPAZZOLINO🪥 SAPONE🧼 BATTERIA🔋 SPINA🔌 CATENA⛓️ VITE🔩 AGO🪡 FILO🧵 LANA🧶 TAVOLOZZA🎨 QUADRO🖼️ CALENDARIO📅 SPECCHIO🪞 GRAFFETTA📎 PUNTINA📌 BACCHETTA🪄 BIMBO👶 ROBOT🤖 FANTASMA👻 ZUCCA🎃 CUORE❤️ DENTE🦷 ORECCHIO👂 NASO👃 OCCHIO👁️ BOCCA👄 LINGUA👅 MANO✋ PIEDE🦶 GAMBA🦵 BRACCIO💪 CERVELLO🧠 OSSO🦴 POLLICE👍 RE🤴 PRINCIPESSA👸 ANGELO👼 FATA🧚 PAGLIACCIO🤡 ZERO0️⃣ UNO1️⃣ DUE2️⃣ TRE3️⃣ QUATTRO4️⃣ CINQUE5️⃣ SEI6️⃣ SETTE7️⃣ OTTO8️⃣ NOVE9️⃣ DIECI🔟 FRECCIA➡️ SPUNTA✔️ PIU➕ MENO➖ STOP🛑 NOTA🎵 CROCE❌';
var NAMEN_EN = 'COOK👨‍🍳 PILOT👨‍✈️ PAINTER👨‍🎨 FARMER👨‍🌾 ASTRONAUT👨‍🚀 TEACHER👨‍🏫 DOCTOR👨‍⚕️ DOG🐶 CAT🐱 MOUSE🐭 HAMSTER🐹 RABBIT🐰 FOX🦊 BEAR🐻 PANDA🐼 KOALA🐨 TIGER🐯 LION🦁 COW🐮 PIG🐷 FROG🐸 MONKEY🐵 HEN🐔 PENGUIN🐧 BIRD🐦 CHICK🐤 DUCK🦆 EAGLE🦅 OWL🦉 WOLF🐺 HORSE🐴 UNICORN🦄 BEE🐝 CATERPILLAR🐛 BUTTERFLY🦋 SNAIL🐌 LADYBIRD🐞 ANT🐜 SPIDER🕷️ TURTLE🐢 SNAKE🐍 LIZARD🦎 OCTOPUS🐙 CRAB🦀 LOBSTER🦞 FISH🐟 DOLPHIN🐬 WHALE🐳 SHARK🦈 CROCODILE🐊 ELEPHANT🐘 GIRAFFE🦒 ZEBRA🦓 CAMEL🐫 KANGAROO🦘 SHEEP🐑 GOAT🐐 DEER🦌 ROOSTER🐓 TURKEY🦃 PARROT🦜 SWAN🦢 FLAMINGO🦩 PEACOCK🦚 DOVE🕊️ HEDGEHOG🦔 BAT🦇 SQUIRREL🐿️ OTTER🦦 BULL🐂 RHINO🦏 HIPPO🦛 RAT🐀 SLOTH🦥 GORILLA🦍 LLAMA🦙 LEOPARD🐆 DINOSAUR🦕 DRAGON🐉 SCORPION🦂 WORM🪱 BEETLE🪲 FLY🪰 MOSQUITO🦟 SEAL🦭 APPLE🍎 PEAR🍐 BANANA🍌 GRAPES🍇 STRAWBERRY🍓 CHERRY🍒 LEMON🍋 ORANGE🍊 MELON🍉 PINEAPPLE🍍 KIWI🥝 COCONUT🥥 AVOCADO🥑 CARROT🥕 CORN🌽 CUCUMBER🥒 TOMATO🍅 POTATO🥔 ONION🧅 GARLIC🧄 BROCCOLI🥦 PEPPER🫑 OLIVE🫒 MUSHROOM🍄 PEANUT🥜 CHESTNUT🌰 BREAD🍞 PRETZEL🥨 CROISSANT🥐 BAGUETTE🥖 CHEESE🧀 EGG🥚 BUTTER🧈 BACON🥓 WAFFLE🧇 PANCAKES🥞 PIZZA🍕 BURGER🍔 CHIPS🍟 SANDWICH🥪 SPAGHETTI🍝 RICE🍚 SUSHI🍣 CAKE🍰 COOKIE🍪 DONUT🍩 POPCORN🍿 CHOCOLATE🍫 SWEET🍬 LOLLIPOP🍭 HONEY🍯 MILK🥛 COFFEE☕ TEA🍵 JUICE🧃 ICE🧊 SALT🧂 SPOON🥄 KNIFE🔪 POT🍲 SUN☀️ MOON🌙 STAR⭐ CLOUD☁️ RAINBOW🌈 LIGHTNING⚡ SNOWFLAKE❄️ SNOWMAN⛄ FIRE🔥 DROP💧 WAVE🌊 VOLCANO🌋 MOUNTAIN⛰️ ISLAND🏝️ STONE🪨 WOOD🪵 EARTH🌍 PLANET🪐 COMET☄️ TORNADO🌪️ TREE🌳 FIR🌲 PALM🌴 CACTUS🌵 SUNFLOWER🌻 ROSE🌹 TULIP🌷 BLOSSOM🌸 CLOVER🍀 LEAF🍁 SHELL🐚 FEATHER🪶 TENT⛺ UMBRELLA☂️ HOUSE🏠 CASTLE🏰 SCHOOL🏫 CHURCH⛪ TOWER🗼 BRIDGE🌉 FACTORY🏭 HOSPITAL🏥 HOTEL🏨 CAR🚗 BUS🚌 TRAM🚋 TRAIN🚆 ENGINE🚂 BICYCLE🚲 SCOOTER🛴 MOTORBIKE🏍️ TRACTOR🚜 LORRY🚚 TAXI🚕 PLANE✈️ ROCKET🚀 SHIP🚢 BOAT🚤 SAILBOAT⛵ CANOE🛶 HELICOPTER🚁 ANCHOR⚓ GONDOLA🚡 UFO🛸 SATELLITE🛰️ KEY🔑 LOCK🔒 HAMMER🔨 AXE🪓 SAW🪚 SCISSORS✂️ RULER📏 PENCIL✏️ BRUSH🖌️ BOOK📖 BOOKS📚 LETTER✉️ PARCEL📦 PRESENT🎁 BALLOON🎈 RIBBON🎀 KITE🪁 TEDDY🧸 DICE🎲 PUZZLE🧩 BALL⚽ TROPHY🏆 MEDAL🥇 GUITAR🎸 PIANO🎹 DRUM🥁 TRUMPET🎺 VIOLIN🎻 BELL🔔 MICROPHONE🎤 CAMERA📷 TELEVISION📺 TELEPHONE☎️ MOBILE📱 ALARM⏰ WATCH⌚ HOURGLASS⌛ CANDLE🕯️ TORCH🔦 MAGNET🧲 LADDER🪜 CHAIR🪑 BED🛏️ BATH🛁 SHOWER🚿 DOOR🚪 WINDOW🪟 BROOM🧹 SPONGE🧽 BASKET🧺 BUCKET🪣 SOCK🧦 JEANS👖 DRESS👗 SHOE👟 BOOT👢 HAT🎩 CROWN👑 RING💍 GLASSES👓 GLOVES🧤 SCARF🧣 BACKPACK🎒 HANDBAG👜 SUITCASE🧳 COIN🪙 DIAMOND💎 SHIELD🛡️ BOW🏹 BOOMERANG🪃 COMPASS🧭 MAP🗺️ MICROSCOPE🔬 TELESCOPE🔭 PLASTER🩹 SYRINGE💉 THERMOMETER🌡️ FLAG🚩 TARGET🎯 YOYO🪀 SKATEBOARD🛹 SKATE⛸️ SKIS🎿 SLEDGE🛷 PARACHUTE🪂 MASK🎭 VASE🏺 MOUSETRAP🪤 TOOTHBRUSH🪥 SOAP🧼 BATTERY🔋 PLUG🔌 CHAIN⛓️ SCREW🔩 NEEDLE🪡 THREAD🧵 WOOL🧶 PALETTE🎨 PICTURE🖼️ CALENDAR📅 MIRROR🪞 PAPERCLIP📎 PIN📌 WAND🪄 BABY👶 ROBOT🤖 GHOST👻 PUMPKIN🎃 HEART❤️ TOOTH🦷 EAR👂 NOSE👃 EYE👁️ MOUTH👄 TONGUE👅 HAND✋ FOOT🦶 LEG🦵 ARM💪 BRAIN🧠 BONE🦴 THUMB👍 KING🤴 PRINCESS👸 ANGEL👼 FAIRY🧚 CLOWN🤡 ZERO0️⃣ ONE1️⃣ TWO2️⃣ THREE3️⃣ FOUR4️⃣ FIVE5️⃣ SIX6️⃣ SEVEN7️⃣ EIGHT8️⃣ NINE9️⃣ TEN🔟 ARROW➡️ TICK✔️ PLUS➕ MINUS➖ STOP🛑 NOTE🎵 CROSS❌';
var NAMEN_FR = 'CUISINIER👨‍🍳 PILOTE👨‍✈️ PEINTRE👨‍🎨 PAYSAN👨‍🌾 ASTRONAUTE👨‍🚀 ENSEIGNANT👨‍🏫 MEDECIN👨‍⚕️ CHIEN🐶 CHAT🐱 SOURIS🐭 HAMSTER🐹 LAPIN🐰 RENARD🦊 OURS🐻 PANDA🐼 KOALA🐨 TIGRE🐯 LION🦁 VACHE🐮 COCHON🐷 GRENOUILLE🐸 SINGE🐵 POULE🐔 PINGOUIN🐧 OISEAU🐦 POUSSIN🐤 CANARD🦆 AIGLE🦅 HIBOU🦉 LOUP🐺 CHEVAL🐴 LICORNE🦄 ABEILLE🐝 CHENILLE🐛 PAPILLON🦋 ESCARGOT🐌 COCCINELLE🐞 FOURMI🐜 ARAIGNEE🕷️ TORTUE🐢 SERPENT🐍 LEZARD🦎 PIEUVRE🐙 CRABE🦀 HOMARD🦞 POISSON🐟 DAUPHIN🐬 BALEINE🐳 REQUIN🦈 CROCODILE🐊 ELEPHANT🐘 GIRAFE🦒 ZEBRE🦓 CHAMEAU🐫 KANGOUROU🦘 MOUTON🐑 CHEVRE🐐 CERF🦌 COQ🐓 DINDE🦃 PERROQUET🦜 CYGNE🦢 FLAMANT🦩 PAON🦚 COLOMBE🕊️ HERISSON🦔 ECUREUIL🐿️ LOUTRE🦦 TAUREAU🐂 RHINOCEROS🦏 HIPPOPOTAME🦛 RAT🐀 PARESSEUX🦥 GORILLE🦍 LAMA🦙 LEOPARD🐆 DINOSAURE🦕 DRAGON🐉 SCORPION🦂 VER🪱 SCARABEE🪲 MOUCHE🪰 MOUSTIQUE🦟 PHOQUE🦭 POMME🍎 POIRE🍐 BANANE🍌 RAISIN🍇 FRAISE🍓 CERISE🍒 CITRON🍋 ORANGE🍊 PASTEQUE🍉 ANANAS🍍 KIWI🥝 AVOCAT🥑 CAROTTE🥕 MAIS🌽 CONCOMBRE🥒 TOMATE🍅 PATATE🥔 OIGNON🧅 AIL🧄 BROCOLI🥦 POIVRON🫑 OLIVE🫒 CHAMPIGNON🍄 CACAHUETE🥜 CHATAIGNE🌰 PAIN🍞 BRETZEL🥨 CROISSANT🥐 BAGUETTE🥖 FROMAGE🧀 OEUF🥚 BEURRE🧈 LARD🥓 GAUFRE🧇 CREPE🥞 PIZZA🍕 HAMBURGER🍔 FRITES🍟 SANDWICH🥪 SPAGHETTI🍝 RIZ🍚 SUSHI🍣 GATEAU🍰 BISCUIT🍪 BEIGNET🍩 POPCORN🍿 CHOCOLAT🍫 BONBON🍬 SUCETTE🍭 MIEL🍯 LAIT🥛 CAFE☕ THE🍵 JUS🧃 GLACE🍦 GLACON🧊 SEL🧂 CUILLERE🥄 COUTEAU🔪 MARMITE🍲 SOLEIL☀️ LUNE🌙 ETOILE⭐ NUAGE☁️ ECLAIR⚡ FLOCON❄️ FEU🔥 GOUTTE💧 VAGUE🌊 VOLCAN🌋 MONTAGNE⛰️ ILE🏝️ CAILLOU🪨 BOIS🪵 TERRE🌍 PLANETE🪐 COMETE☄️ TORNADE🌪️ ARBRE🌳 SAPIN🌲 PALMIER🌴 CACTUS🌵 TOURNESOL🌻 ROSE🌹 TULIPE🌷 FLEUR🌸 TREFLE🍀 FEUILLE🍁 COQUILLAGE🐚 PLUME🪶 TENTE⛺ PARAPLUIE☂️ MAISON🏠 CHATEAU🏰 ECOLE🏫 EGLISE⛪ TOUR🗼 PONT🌉 USINE🏭 HOPITAL🏥 HOTEL🏨 VOITURE🚗 BUS🚌 TRAM🚋 TRAIN🚆 LOCOMOTIVE🚂 VELO🚲 TROTTINETTE🛴 MOTO🏍️ TRACTEUR🚜 CAMION🚚 TAXI🚕 AVION✈️ FUSEE🚀 BATEAU🚢 VOILIER⛵ CANOE🛶 HELICOPTERE🚁 ANCRE⚓ TELECABINE🚡 OVNI🛸 SATELLITE🛰️ CHANTIER🚧 CLE🔑 CADENAS🔒 MARTEAU🔨 HACHE🪓 SCIE🪚 CISEAUX✂️ REGLE📏 CRAYON✏️ PINCEAU🖌️ LIVRE📖 LIVRES📚 LETTRE✉️ COLIS📦 CADEAU🎁 NOEUD🎀 NOUNOURS🧸 PUZZLE🧩 BALLON⚽ COUPE🏆 MEDAILLE🥇 GUITARE🎸 PIANO🎹 TAMBOUR🥁 TROMPETTE🎺 VIOLON🎻 CLOCHE🔔 MICRO🎤 PHOTO📷 TELEVISION📺 TELEPHONE☎️ PORTABLE📱 REVEIL⏰ MONTRE⌚ SABLIER⌛ BOUGIE🕯️ LAMPE🔦 AIMANT🧲 ECHELLE🪜 CHAISE🪑 LIT🛏️ BAIGNOIRE🛁 DOUCHE🚿 PORTE🚪 FENETRE🪟 BALAI🧹 EPONGE🧽 PANIER🧺 SEAU🪣 CHAUSSETTE🧦 JEAN👖 ROBE👗 CHAUSSURE👟 BOTTE👢 CHAPEAU🎩 COURONNE👑 BAGUE💍 LUNETTES👓 GANTS🧤 ECHARPE🧣 CARTABLE🎒 SAC👜 VALISE🧳 PIECE🪙 DIAMANT💎 BOUCLIER🛡️ ARC🏹 BOOMERANG🪃 BOUSSOLE🧭 CARTE🗺️ MICROSCOPE🔬 TELESCOPE🔭 PANSEMENT🩹 SERINGUE💉 THERMOMETRE🌡️ LOUPE🔍 DRAPEAU🚩 CIBLE🎯 YOYO🪀 SKATE🛹 PATIN⛸️ SKI🎿 LUGE🛷 PARACHUTE🪂 MASQUE🎭 VASE🏺 SONNETTE🛎️ PIEGE🪤 BROSSE🪥 SAVON🧼 PILE🔋 PRISE🔌 CHAINE⛓️ VIS🔩 AIGUILLE🪡 FIL🧵 LAINE🧶 PALETTE🎨 TABLEAU🖼️ CALENDRIER📅 MIROIR🪞 TROMBONE📎 PUNAISE📌 BEBE👶 ROBOT🤖 FANTOME👻 CITROUILLE🎃 COEUR❤️ DENT🦷 OREILLE👂 NEZ👃 OEIL👁️ BOUCHE👄 LANGUE👅 MAIN✋ PIED🦶 JAMBE🦵 BRAS💪 CERVEAU🧠 OS🦴 POUCE👍 ROI🤴 PRINCESSE👸 ANGE👼 FEE🧚 CLOWN🤡 ZERO0️⃣ UN1️⃣ DEUX2️⃣ TROIS3️⃣ QUATRE4️⃣ CINQ5️⃣ SIX6️⃣ SEPT7️⃣ HUIT8️⃣ NEUF9️⃣ DIX🔟 FLECHE➡️ PLUS➕ MOINS➖ STOP🛑 NOTE🎵 CROIX❌';
/* Bilder: Name (Einzahl, ohne Artikel) und Emoji. Nur gut erkennbare, verbreitete Emojis. */
var NAMEN_DE = 'KOCH👨‍🍳 PILOT👨‍✈️ MALER👨‍🎨 BAUER👨‍🌾 ASTRONAUT👨‍🚀 LEHRER👨‍🏫 ARZT👨‍⚕️ ' +
  'HUND🐶 KATZE🐱 MAUS🐭 HAMSTER🐹 HASE🐰 FUCHS🦊 BÄR🐻 PANDA🐼 KOALA🐨 TIGER🐯 LÖWE🦁 KUH🐮 SCHWEIN🐷 FROSCH🐸 AFFE🐵 ' +
  'HUHN🐔 PINGUIN🐧 VOGEL🐦 KÜKEN🐤 ENTE🦆 ADLER🦅 EULE🦉 WOLF🐺 PFERD🐴 EINHORN🦄 BIENE🐝 RAUPE🐛 SCHMETTERLING🦋 ' +
  'SCHNECKE🐌 MARIENKÄFER🐞 AMEISE🐜 SPINNE🕷️ SCHILDKRÖTE🐢 SCHLANGE🐍 ECHSE🦎 KRAKE🐙 KRABBE🦀 HUMMER🦞 FISCH🐟 DELFIN🐬 ' +
  'WAL🐳 HAI🦈 KROKODIL🐊 ELEFANT🐘 GIRAFFE🦒 ZEBRA🦓 KAMEL🐫 KÄNGURU🦘 SCHAF🐑 ZIEGE🐐 HIRSCH🦌 HAHN🐓 TRUTHAHN🦃 ' +
  'PAPAGEI🦜 SCHWAN🦢 FLAMINGO🦩 PFAU🦚 TAUBE🕊️ IGEL🦔 FLEDERMAUS🦇 EICHHÖRNCHEN🐿️ OTTER🦦 STIER🐂 NASHORN🦏 NILPFERD🦛 ' +
  'RATTE🐀 FAULTIER🦥 GORILLA🦍 LAMA🦙 LEOPARD🐆 DINO🦕 DRACHE🐉 SKORPION🦂 WURM🪱 KÄFER🪲 FLIEGE🪰 MÜCKE🦟 ROBBE🦭 ' +
  'APFEL🍎 BIRNE🍐 BANANE🍌 TRAUBE🍇 ERDBEERE🍓 KIRSCHE🍒 ZITRONE🍋 ORANGE🍊 MELONE🍉 ANANAS🍍 KIWI🥝 KOKOSNUSS🥥 ' +
  'AVOCADO🥑 KAROTTE🥕 MAIS🌽 GURKE🥒 TOMATE🍅 KARTOFFEL🥔 ZWIEBEL🧅 KNOBLAUCH🧄 BROKKOLI🥦 PAPRIKA🫑 OLIVE🫒 PILZ🍄 ' +
  'ERDNUSS🥜 KASTANIE🌰 BROT🍞 BREZEL🥨 GIPFELI🥐 BAGUETTE🥖 KÄSE🧀 EI🥚 BUTTER🧈 SPECK🥓 WAFFEL🧇 PFANNKUCHEN🥞 ' +
  'PIZZA🍕 BURGER🍔 POMMES🍟 SANDWICH🥪 NUDELN🍝 REIS🍚 SUSHI🍣 KUCHEN🍰 TORTE🎂 KEKS🍪 DONUT🍩 POPCORN🍿 ' +
  'SCHOKOLADE🍫 BONBON🍬 LUTSCHER🍭 HONIG🍯 MILCH🥛 KAFFEE☕ TEE🍵 SAFT🧃 GLACE🍦 EIS🧊 SALZ🧂 LÖFFEL🥄 MESSER🔪 TOPF🍲 ' +
  'SONNE☀️ MOND🌙 STERN⭐ WOLKE☁️ REGENBOGEN🌈 BLITZ⚡ SCHNEEFLOCKE❄️ SCHNEEMANN⛄ FEUER🔥 TROPFEN💧 WELLE🌊 VULKAN🌋 ' +
  'BERG⛰️ INSEL🏝️ STEIN🪨 HOLZ🪵 ERDE🌍 PLANET🪐 KOMET☄️ TORNADO🌪️ BAUM🌳 TANNE🌲 PALME🌴 KAKTUS🌵 SONNENBLUME🌻 ' +
  'ROSE🌹 TULPE🌷 BLÜTE🌸 KLEE🍀 BLATT🍁 MUSCHEL🐚 FEDER🪶 ZELT⛺ SCHIRM☂️ ' +
  'HAUS🏠 BURG🏰 SCHULE🏫 KIRCHE⛪ TURM🗼 BRÜCKE🌉 FABRIK🏭 SPITAL🏥 HOTEL🏨 ' +
  'AUTO🚗 BUS🚌 TRAM🚋 ZUG🚆 LOK🚂 VELO🚲 TROTTINETT🛴 MOTORRAD🏍️ TRAKTOR🚜 LASTWAGEN🚚 FEUERWEHR🚒 TAXI🚕 FLUGZEUG✈️ ' +
  'RAKETE🚀 SCHIFF🚢 BOOT🚤 SEGELBOOT⛵ KANU🛶 HELIKOPTER🚁 AMPEL🚦 ANKER⚓ GONDEL🚡 UFO🛸 SATELLIT🛰️ BAUSTELLE🚧 ' +
  'SCHLÜSSEL🔑 SCHLOSS🔒 HAMMER🔨 AXT🪓 SÄGE🪚 SCHERE✂️ LINEAL📏 BLEISTIFT✏️ PINSEL🖌️ BUCH📖 BÜCHER📚 BRIEF✉️ PAKET📦 ' +
  'GESCHENK🎁 BALLON🎈 SCHLEIFE🎀 DRACHEN🪁 TEDDY🧸 WÜRFEL🎲 PUZZLE🧩 BALL⚽ POKAL🏆 MEDAILLE🥇 GITARRE🎸 KLAVIER🎹 ' +
  'TROMMEL🥁 TROMPETE🎺 GEIGE🎻 GLOCKE🔔 MIKROFON🎤 KAMERA📷 FERNSEHER📺 TELEFON☎️ HANDY📱 WECKER⏰ UHR⌚ SANDUHR⌛ ' +
  'KERZE🕯️ TASCHENLAMPE🔦 MAGNET🧲 LEITER🪜 STUHL🪑 BETT🛏️ BADEWANNE🛁 DUSCHE🚿 TÜR🚪 FENSTER🪟 BESEN🧹 SCHWAMM🧽 ' +
  'KORB🧺 EIMER🪣 SOCKE🧦 HOSE👖 KLEID👗 SCHUH👟 STIEFEL👢 HUT🎩 KRONE👑 RING💍 BRILLE👓 HANDSCHUH🧤 SCHAL🧣 ' +
  'RUCKSACK🎒 TASCHE👜 KOFFER🧳 MÜNZE🪙 DIAMANT💎 SCHILD🛡️ BOGEN🏹 BUMERANG🪃 KOMPASS🧭 KARTE🗺️ MIKROSKOP🔬 ' +
  'FERNROHR🔭 PFLASTER🩹 SPRITZE💉 THERMOMETER🌡️ LUPE🔍 FAHNE🚩 ZIELSCHEIBE🎯 JOJO🪀 SKATEBOARD🛹 SCHLITTSCHUH⛸️ ' +
  'SKI🎿 SCHLITTEN🛷 FALLSCHIRM🪂 MASKE🎭 VASE🏺 KLINGEL🛎️ MAUSEFALLE🪤 ZAHNBÜRSTE🪥 SEIFE🧼 BATTERIE🔋 STECKER🔌 ' +
  'KETTE⛓️ SCHRAUBE🔩 NADEL🪡 FADEN🧵 WOLLE🧶 PALETTE🎨 BILD🖼️ KALENDER📅 SPIEGEL🪞 BÜROKLAMMER📎 REISSNAGEL📌 ' +
  'ZAUBERSTAB🪄 BABY👶 ROBOTER🤖 GESPENST👻 KÜRBIS🎃 TANNENBAUM🎄 HERZ❤️ ZAHN🦷 OHR👂 NASE👃 AUGE👁️ MUND👄 ZUNGE👅 ' +
  'HAND✋ FUSS🦶 BEIN🦵 ARM💪 GEHIRN🧠 KNOCHEN🦴 DAUMEN👍 KÖNIG🤴 PRINZESSIN👸 ENGEL👼 FEE🧚 CLOWN🤡 ' +
  'NULL0️⃣ EINS1️⃣ ZWEI2️⃣ DREI3️⃣ VIER4️⃣ FÜNF5️⃣ SECHS6️⃣ SIEBEN7️⃣ ACHT8️⃣ NEUN9️⃣ ZEHN🔟 ' +
  'FRAGEZEICHEN❓ AUSRUFEZEICHEN❗ PFEIL➡️ HAKEN✔️ PLUS➕ MINUS➖ STOPP🛑 NOTE🎵 KREUZ❌';
function bilderListe(sp){
  return ({ en:NAMEN_EN, fr:NAMEN_FR, it:NAMEN_IT }[sp] || NAMEN_DE).split(' ').map(function(e){
    var m = e.match(/^([A-ZÄÖÜ]+)(.+)$/);
    return { wort:m[1], emoji:m[2], h:haeufigkeit(m[1]) };
  });
}
var LISTE = bilderListe(SPRACHE);
// Sprache der Rätsel wechseln (de, en, fr, it)
function sprache(sp){ if (sp && sp !== SPRACHE && /^(de|en|fr|it)$/.test(sp)){ SPRACHE = sp; LISTE = bilderListe(sp); } return SPRACHE; }

function norm(t){
  t = String(t || '').normalize('NFC').toLocaleUpperCase('de-CH').replace(/Œ/g, 'OE').replace(/Æ/g, 'AE');
  // Akzente weg (É → E, Ç → C, È → E – auch auf Deutsch: «Café» → CAFE); auf Deutsch bleiben Ä, Ö, Ü
  return t.replace(/[^\u0000-\u007F]/g, function(c){ return SPRACHE === 'de' && /[ÄÖÜ]/.test(c) ? c : c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); });
}
/* Text → Wörter aus Grossbuchstaben (ß wird SS, Umlaute bleiben) */
function woerter(t){ return norm(t).split(/[^A-ZÄÖÜ]+/).filter(Boolean); }

/* Stufen: wie viele Regeln ein Bild haben darf und wie viele Buchstaben eine Regel umfassen darf */
var STUFEN = {
  einfach:{ regeln:1, tausch:2, weg:2, dazu:2 },
  mittel:{ regeln:2, tausch:2, weg:2, dazu:2 },
  schwer:{ regeln:3, tausch:3, weg:2, dazu:3 }
};

function haeufigkeit(s){ var h = {}; for (var k = 0; k < s.length; k++) h[s[k]] = (h[s[k]] || 0) + 1; return h; }
function gemeinsam(h1, s){ var h = haeufigkeit(s), n = 0; for (var k in h) n += Math.min(h[k], h1[k] || 0); return n; }

/* Regeln der Reihe nach anwenden, so wie sie ein Kind löst. Jede Tausch- und Minus-Regel muss eindeutig sein. */
function anwenden(P, regeln){
  var w = P;
  for (var k = 0; k < regeln.length; k++){
    var r = regeln[k];
    if (r.art === 'dazu'){ w += r.zu; continue; }
    var p = w.indexOf(r.von);
    if (p < 0 || w.indexOf(r.von, p + 1) >= 0) return null;
    w = w.slice(0, p) + (r.art === 'tausch' ? r.zu : '') + w.slice(p + r.von.length);
  }
  return w;
}

/* Wie wird aus dem Bildwort P der Teil S? Gesucht sind wenige zusammenhängende Änderungen:
   tauschen (x=y), weglassen (−x) und am Ende anhängen (+y). Liefert { regeln, kosten } oder null. */
function verwandle(P, S, st){
  var m = P.length, L = S.length, B = L + 1, N = (m + 1) * B, INF = 1e9;
  var kost = [new Float64Array(N).fill(INF), new Float64Array(N).fill(INF)];
  var zurueck = [new Int32Array(N).fill(-1), new Int32Array(N).fill(-1)];   // vorheriger Zustand: s * N + Index
  kost[0][0] = 0;
  function setze(s, i, j, c, vorher){ var x = i * B + j; if (c < kost[s][x]){ kost[s][x] = c; zurueck[s][x] = vorher; } }
  for (var i = 0; i <= m; i++) for (var j = 0; j <= L; j++){
    for (var s = 0; s < 2; s++){
      var x = i * B + j, c = kost[s][x];
      if (c >= INF) continue;
      if (i < m && j < L && P[i] === S[j]) setze(0, i + 1, j + 1, c, s * N + x);
      if (s === 1) continue;   // zwei Änderungen direkt hintereinander wären eine
      for (var a = 0; a <= Math.max(st.tausch, st.weg) && i + a <= m; a++){
        for (var b = 0; b <= Math.max(st.tausch, st.dazu) && j + b <= L; b++){
          if (!a && !b) continue;
          var kosten;
          if (a && b){ if (a > st.tausch || b > st.tausch) continue; kosten = 1.7 + 0.45 * (a + b); }
          else if (a){ if (a > st.weg) continue; kosten = 1.5 + 0.45 * a; }
          else { if (b > st.dazu || i !== m || j + b !== L) continue; kosten = 1.5 + 0.45 * b; }   // Plus nur am Ende
          setze(1, i + a, j + b, c + kosten, s * N + x);
        }
      }
    }
  }
  var ende = m * B + L, sEnde = kost[0][ende] <= kost[1][ende] ? 0 : 1;
  if (kost[sEnde][ende] >= INF) return null;
  // Weg zurückverfolgen: Folge von Übereinstimmungen (je ein Buchstabe) und Änderungen
  var schritte = [], z = sEnde * N + ende;
  while (z !== 0){
    var sz = Math.floor(z / N), xz = z % N, v = zurueck[sz][xz];
    if (v < 0) return null;
    var xv = v % N, iv = Math.floor(xv / B), jv = xv % B, iz = Math.floor(xz / B), jz = xz % B;
    schritte.unshift({ gleich:sz === 0, p:P.slice(iv, iz), s:S.slice(jv, jz) });
    z = v;
  }
  var gleich = schritte.filter(function(t){ return t.gleich; }).length;
  if (gleich < 2 || gleich < 0.45 * L || gleich < 0.35 * m) return null;
  // Regeln bauen. Kommt die Stelle im Bildwort mehrmals vor, wird sie um gleiche Nachbarbuchstaben erweitert.
  var regeln = [], kosten = 0, pos = 0, frei = 0;   // frei: ab hier darf eine Regel nach links greifen
  for (var k = 0; k < schritte.length; k++){
    var t = schritte[k];
    if (t.gleich){ pos += 1; continue; }
    var von = t.p, zu = t.s, start = pos, ende2 = pos + von.length, versuche = 0;
    while (von && P.indexOf(von) !== P.lastIndexOf(von) && versuche < 3){
      var nach = schritte[k + 1];
      if (nach && nach.gleich){ von += nach.p; zu += nach.s; schritte.splice(k + 1, 1); ende2 += 1; }
      else if (start > frei){ von = P[start - 1] + von; zu = P[start - 1] + zu; start -= 1; }
      else break;
      kosten += 0.6; versuche++;
    }
    if (von && P.indexOf(von) !== P.lastIndexOf(von)) return null;
    pos = ende2; frei = ende2;
    var r = !von ? { art:'dazu', zu:zu } : !zu ? { art:'weg', von:von } : { art:'tausch', von:von, zu:zu };
    kosten += (r.art === 'tausch' ? 1.7 : 1.5) + 0.45 * (von.length + zu.length);
    regeln.push(r);
  }
  if (regeln.length > st.regeln) return null;
  if (anwenden(P, regeln) !== S) return null;
  return { regeln:regeln, kosten:kosten };
}

/* Alle Möglichkeiten, ab Stelle i des Wortes W mit einem Bild oder Buchstaben weiterzumachen */
function kandidaten(W, i, st, rnd, meiden, einzelwort){
  var k = [], rest = W.length - i;
  function neu(c){ c.kosten += rnd() * 0.9 + (c.bild ? (meiden[c.bild.wort] || 0) : 0); k.push(c); }
  LISTE.forEach(function(b){
    var P = b.wort, m = P.length;
    for (var L = 2; L <= rest; L++){
      if (Math.abs(m - L) > 3) continue;
      var S = W.substr(i, L);
      if (P === S){
        // genau das Lösungswort als einziges Bild wäre zu leicht
        neu({ bild:b, regeln:[], laenge:L, kosten:(einzelwort && i === 0 && L === W.length) ? 13 : 4 });
        continue;
      }
      if (gemeinsam(b.h, S) < Math.max(2, Math.ceil(0.45 * L))) continue;
      var v = verwandle(P, S, st);
      if (v) neu({ bild:b, regeln:v.regeln, laenge:L, kosten:4 + v.kosten });
    }
  });
  neu({ buchstabe:W[i], laenge:1, kosten:6.5 });
  if (i === 0 && W.length === 2) neu({ buchstabe:W, laenge:2, kosten:7 });   // kurze Wörter wie «IN» als Buchstaben
  return k;
}

/* Beste Zerlegung eines Wortes (dynamische Programmierung von hinten nach vorn) */
function zerlegeWort(W, st, rnd, meiden, einzelwort){
  var n = W.length, best = new Array(n + 1), wahl = new Array(n + 1);
  best[n] = 0;
  for (var i = n - 1; i >= 0; i--){
    best[i] = Infinity;
    kandidaten(W, i, st, rnd, meiden, einzelwort).forEach(function(c){
      var j = i + c.laenge;
      if (j <= n && c.kosten + best[j] < best[i]){ best[i] = c.kosten + best[j]; wahl[i] = c; }
    });
  }
  var teile = [];
  for (i = 0; i < n; i += wahl[i].laenge) teile.push(wahl[i]);
  return teile;
}

/* Bestes Zerlegen nur des Wortstücks W[a…b), ohne die verbotenen Bilder → Teile oder null */
function zerlegeBereich(W, a, b, st, rnd, meiden, einzelwort, verboten){
  var best = {}, wahl = {};
  best[b] = 0;
  for (var i = b - 1; i >= a; i--){
    best[i] = Infinity;
    kandidaten(W, i, st, rnd, meiden, einzelwort).forEach(function(c){
      var j = i + c.laenge;
      if (j > b || (c.bild && verboten[c.bild.wort])) return;
      if (c.kosten + best[j] < best[i]){ best[i] = c.kosten + best[j]; wahl[i] = c; }
    });
    if (!wahl[i]) return null;
  }
  var teile = [];
  for (i = a; i < b; i += wahl[i].laenge) teile.push(wahl[i]);
  return teile;
}
/* Anderer Vorschlag für Teil k eines Wortes (Klick auf ein Bild, das nicht gefällt): dasselbe Wortstück mit anderen
   Bildern; die Bilder in o.verboten (das alte und früher abgelehnte) kommen nicht vor. Gibt es so kein Bild, wird ein
   Nachbarteil mit einbezogen. Die übrigen Teile bleiben. → neue Teile-Liste oder null */
function ersetze(W, teile, k, o){
  o = o || {};
  var st = STUFEN[o.stufe] || STUFEN.mittel, rnd = o.rnd || Math.random, verboten = {}, meiden = {}, start = [], pos = 0;
  (o.verboten || []).forEach(function(w){ verboten[w] = true; });
  (o.schonBenutzt || []).forEach(function(w){ meiden[w] = (meiden[w] || 0) + 2.5; });
  teile.forEach(function(c){ start.push(pos); pos += c.laenge; });
  function gleich(x, y){ return x.laenge === y.laenge && (x.bild ? y.bild && x.bild.wort === y.bild.wort : !y.bild && x.buchstabe === y.buchstabe); }
  function versuch(von, bis){
    if (von < 0 || bis >= teile.length) return null;
    var a = start[von], b = start[bis] + teile[bis].laenge;
    var neu = zerlegeBereich(W, a, b, st, rnd, meiden, !!o.einzelwort, verboten);
    if (!neu || !neu.some(function(c){ return c.bild; })) return null;   // nur Buchstaben wäre kein Ersatz für ein Bild
    var alt = teile.slice(von, bis + 1);
    if (neu.length === alt.length && neu.every(function(c, i){ return gleich(c, alt[i]); })) return null;
    return teile.slice(0, von).concat(neu, teile.slice(bis + 1));
  }
  return versuch(k, k) || versuch(k - 1, k) || versuch(k, k + 1) || versuch(k - 1, k + 1);
}

/* Was ein Teil ergibt */
function ergebnis(c){ return c.buchstabe ? c.buchstabe : anwenden(c.bild.wort, c.regeln); }

/* Text → Rebus: für jedes Wort die Teile. Bilder werden möglichst nicht doppelt verwendet. */
function rebus(text, o){
  o = o || {};
  var st = STUFEN[o.stufe] || STUFEN.mittel, rnd = o.rnd || Math.random, meiden = {};
  (o.schonBenutzt || []).forEach(function(w){ meiden[w] = (meiden[w] || 0) + 2.5; });
  var ws = woerter(text);
  return ws.map(function(W){
    var teile = zerlegeWort(W, st, rnd, meiden, ws.length === 1);
    teile.forEach(function(c){ if (c.bild) meiden[c.bild.wort] = (meiden[c.bild.wort] || 0) + 4; });
    return { wort:W, teile:teile };
  });
}

return { LISTE:LISTE, sprache:sprache, STUFEN:STUFEN, rebus:rebus, ersetze:ersetze, ergebnis:ergebnis, anwenden:anwenden, woerter:woerter, norm:norm };
})();
/* KERN-ENDE */

/* ===== Vorlage: Oberfläche des Generators ===== */
var VORLAGE = tx(`<div class="rb">
  <header class="rb-kopf">
    <p class="augenbraue">Rätselgenerator</p>
    <h1>Rebus</h1>
    <p>Wörter und ganze Sätze als Bilderrätsel: Zu jedem Bild gehören Regeln wie «ko=i», «−m» oder «+e».</p>
  </header>
  <div class="rb-layout">
    <section class="rb-eingabe" aria-label="Eingaben">
      <div class="karte">
        <div class="karte-kopf"><span class="stufe" aria-hidden="true">1</span>
          <div><h2>Wörter und Sätze</h2><p>Jedes Wort oder jeder Satz wird ein eigener Rebus, meist mit einem Bild pro Wort.</p></div>
        </div>
        <div class="zeile">
          <input type="text" id="rbNeu" autocomplete="off" aria-label="Wort oder Satz">
          <button type="button" class="btn" id="rbPlus">Hinzufügen</button>
        </div>
        <ol class="rb-liste" id="rbListe" aria-label="Lösungswörter"></ol>
        <p class="hinweis" id="rbInfo" aria-live="polite"></p>
      </div>

      <div class="karte">
        <div class="karte-kopf"><span class="stufe" aria-hidden="true">2</span>
          <div><h2>Sprache der Rätsel</h2><p>In welcher Sprache die Wörter und die Namen der Bilder sind.</p></div>
        </div>
        <div class="rb-sprachen" role="radiogroup" aria-label="Sprache der Rätsel">
          <label><input type="radio" name="rbSprache" value="de"><span>Deutsch</span></label>
          <label><input type="radio" name="rbSprache" value="en"><span>Englisch</span></label>
          <label><input type="radio" name="rbSprache" value="fr"><span>Französisch</span></label>
          <label><input type="radio" name="rbSprache" value="it"><span>Italienisch</span></label>
        </div>
      </div>

      <div class="karte">
        <div class="karte-kopf"><span class="stufe" aria-hidden="true">3</span>
          <div><h2>Schwierigkeit</h2><p>Welche Zeichen in den Rätseln vorkommen.</p></div>
        </div>
        <div class="rb-stufen" role="radiogroup" aria-label="Schwierigkeit">
          <label class="rb-stufe"><input type="radio" name="rbStufe" value="einfach"><span><b>Einfach</b><small>höchstens eine Regel pro Bild</small></span></label>
          <label class="rb-stufe"><input type="radio" name="rbStufe" value="mittel"><span><b>Mittel</b><small>bis zu zwei Regeln pro Bild</small></span></label>
          <label class="rb-stufe"><input type="radio" name="rbStufe" value="schwer"><span><b>Schwer</b><small>bis zu drei Regeln, auch längere Buchstabengruppen</small></span></label>
        </div>
      </div>

      <div class="karte">
        <details class="optionen" id="rbOptionen">
          <summary>Einstellungen</summary>
          <label class="feld-label" for="rbTitel">Titel auf dem Blatt</label>
          <input type="text" id="rbTitel" maxlength="60" autocomplete="off">
          <label class="opt"><input type="checkbox" id="rbNamen"><span>Bildnamen als Hilfe klein unter die Bilder schreiben</span></label>
        </details>
      </div>
    </section>

    <section class="rb-ausgabe" aria-label="Ergebnis">
      <div id="rbMeldung" aria-live="polite"></div>
      <div class="rb-werkzeug" id="rbWerkzeug" hidden>
        <button type="button" class="btn klein" id="rbWuerfeln" title="Alle Rätsel mit anderen Bildern">Neu würfeln</button>
        <button type="button" class="btn klein" id="rbZeigeLoesung" aria-pressed="false">Lösung zeigen</button>
        <span class="abstand"></span>
        <i data-blatt-schalter></i>
        <label title="Unter jedem Rebus ein eigener Strich, auf den man das Wort schreibt"><input type="checkbox" id="rbStriche"> Schreiblinien</label>
        <label><input type="checkbox" id="rbMitLoesung"> mit Lösungsblatt</label>
        <i data-digital></i>
        <button type="button" class="btn klein primary" id="rbDrucken">PDF herunterladen</button>
        <button type="button" class="btn klein primary" id="rbHerunterladen" hidden title="Als HTML-Datei speichern, öffnen und drucken">Arbeitsblatt herunterladen</button>
        <p class="rb-tipp">Tipp: Gefällt dir ein Bild nicht? Klicke darauf – dann kommt ein anderer Vorschlag.</p>
      </div>
      <article class="rb-blatt" id="rbBlatt" data-umbruch=".rb-eintrag, .rb-wortblock"></article>
      <article class="rb-blatt rb-loesungsblatt" id="rbLoesung" aria-hidden="true" data-umbruch=".rb-eintrag, .rb-wortblock, .rb-loesungswort"></article>
    </section>
  </div>
</div>`).replace('<i data-blatt-schalter></i>', Labor.blattSchalterHtml()).replace('<i data-digital></i>', Digital.knopfHtml('rbDigital'));   // schon übersetzt: erst danach einsetzen

var SYMBOL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<rect x="4" y="6" width="16" height="14" rx="2.5"/><circle cx="9.5" cy="11" r="1.6"/><path d="m5 18 4.5-4.5 3 3 2-2L20 18"/><path d="M5 2.5 4.2 4.6M8.4 2.5l-.8 2.1"/></svg>';

Labor.registriere({
  id:'rebus',
  titel:'Rebus',
  kurz:'Wörter und Sätze als Bilderrätsel',
  beschreibung:'Aus Wörtern und ganzen Sätzen werden Bilderrätsel: Zu jedem Bild gehören Regeln wie «ko=i», «−m» oder «+e». Mehrere Rätsel auf einem Blatt.',
  merkmale:['Drei Schwierigkeitsstufen', 'Mehrere Rätsel pro Blatt', 'Mit Lösungsblatt'],
  symbol:SYMBOL,
  css:'raetsel/rebus/rebus.css',
  html:VORLAGE,
  start:starte
});

/* ===== Bedienung ===== */
function starte(bereich){
  var $ = function(s){ return bereich.querySelector(s); };
  var esc = Labor.esc, aus = false;
  var TAB = 'rebus-eingaben', OPT = 'rebus-einstellungen', MAX = 12;
  // Ohne Vorauswahl: Sprache der Rätsel und Schwierigkeit sind leer (''), bis die Lehrperson sie wählt
  var STANDARD = { stufe:'', sprache:'', namen:false, striche:true, mitLoesung:true, titelAn:true, anleitungAn:true };

  /* ---------- Zustand: Einträge nur für diesen Tab, Einstellungen bleiben ---------- */
  var st = { titel:'', eintraege:[], opt:Object.assign({}, STANDARD) };
  try { var o = JSON.parse(localStorage.getItem(OPT)); if (o) Object.assign(st.opt, o); } catch(x){}
  try { var e = JSON.parse(sessionStorage.getItem(TAB)); if (e && Array.isArray(e.eintraege)){ st.eintraege = e.eintraege.map(String).slice(0, MAX); st.titel = String(e.titel || ''); } } catch(x){}
  var timer = 0;
  function speichernJetzt(){
    clearTimeout(timer); timer = 0;
    try { sessionStorage.setItem(TAB, JSON.stringify({ titel:st.titel, eintraege:st.eintraege })); } catch(x){}
    try { localStorage.setItem(OPT, JSON.stringify(st.opt)); } catch(x){}
  }
  function speichern(){ clearTimeout(timer); timer = setTimeout(speichernJetzt, 200); }

  // Fertige Rätsel je Eintrag (ein neuer Eintrag verändert die anderen nicht)
  if (!/^(de|en|fr|it)$/.test(st.opt.sprache)) st.opt.sprache = '';
  if (!Kern.STUFEN[st.opt.stufe]) st.opt.stufe = '';
  // Solange keine Sprache gewählt ist, gelten die Bildnamen der Seite (für das Beispiel und das Prüfen der Einträge)
  function raetselSprache(){ return st.opt.sprache || Labor.sprache || 'de'; }
  Kern.sprache(raetselSprache());
  var raetsel = {};
  function schluessel(t){ return Kern.woerter(t).join(' '); }
  var abgelehnt = {};   // je Wort: Bilder, die man per Klick weggeschickt hat (kommen dort nicht wieder)
  function wuerfle(t, alle){
    Object.keys(abgelehnt).forEach(function(k){ if (k.indexOf(schluessel(t) + '|') === 0) delete abgelehnt[k]; });
    var benutzt = [];
    st.eintraege.forEach(function(x){ var r = raetsel[schluessel(x)]; if (r && schluessel(x) !== schluessel(t)) r.forEach(function(w){ w.teile.forEach(function(c){ if (c.bild) benutzt.push(c.bild.wort); }); }); });
    raetsel[schluessel(t)] = Kern.rebus(t, { stufe:st.opt.stufe, schonBenutzt:alle ? [] : benutzt });
  }
  function sicherstellen(){ st.eintraege.forEach(function(t){ if (!raetsel[schluessel(t)]) wuerfle(t); }); }

  /* ---------- Einträge ---------- */
  var neu = $('#rbNeu');
  function hinzu(text){
    var teile = String(text).split(/[\n;]+/).map(function(t){ return t.trim().replace(/\s+/g, ' '); }).filter(Boolean), notiz = [];
    teile.forEach(function(t){
      var w = Kern.woerter(t);
      if (!w.length){ notiz.push(tx('«{t}» enthält keine Buchstaben', { t:esc(t) })); return; }
      if (st.eintraege.some(function(x){ return schluessel(x) === w.join(' '); })){ notiz.push(tx('«{t}» ist schon in der Liste', { t:esc(t) })); return; }
      if (st.eintraege.length >= MAX){ notiz.push(tx('Höchstens {n} Rätsel pro Blatt', { n:MAX })); return; }
      st.eintraege.push(t);
    });
    $('#rbInfo').innerHTML = notiz.join(' · ');
    speichern(); zeichneListe(); zeige();
  }
  $('#rbPlus').addEventListener('click', function(){ if (neu.value.trim()){ hinzu(neu.value); neu.value = ''; } neu.focus(); });
  neu.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); $('#rbPlus').click(); } });
  neu.addEventListener('paste', function(e){
    var t = (e.clipboardData || window.clipboardData).getData('text');
    if (!/[\n;]/.test(t)) return;
    e.preventDefault(); hinzu(t);
  });
  function zeichneListe(){
    var ol = $('#rbListe'); ol.innerHTML = '';
    st.eintraege.forEach(function(t, i){
      var li = document.createElement('li');
      li.innerHTML = '<span class="rb-liste-nr" aria-hidden="true">' + (i + 1) + '</span><span class="rb-liste-text"></span>' +
        '<button type="button" class="weg" aria-label="' + esc(tx('{t} entfernen', { t:t })) + '" title="' + tx('Entfernen') + '">×</button>';
      li.querySelector('.rb-liste-text').textContent = t;
      li.querySelector('.weg').addEventListener('click', function(){
        st.eintraege.splice(i, 1); $('#rbInfo').textContent = ''; speichern(); zeichneListe(); zeige();
      });
      ol.appendChild(li);
    });
  }

  /* ---------- Einstellungen ---------- */
  // Sprache der Rätsel (unabhängig von der Sprache der Seite): andere Bildnamen, alle Rätsel neu
  [].forEach.call(bereich.querySelectorAll('input[name="rbSprache"]'), function(r){
    r.checked = r.value === st.opt.sprache;
    r.addEventListener('change', function(){ if (!r.checked) return; st.opt.sprache = r.value; Kern.sprache(r.value); raetsel = {}; abgelehnt = {}; speichern(); zeige(); });
  });
  [].forEach.call(bereich.querySelectorAll('input[name="rbStufe"]'), function(r){
    r.checked = r.value === st.opt.stufe;
    r.addEventListener('change', function(){ if (!r.checked) return; st.opt.stufe = r.value; raetsel = {}; speichern(); zeige(); });
  });
  var titelFeld = $('#rbTitel');
  titelFeld.value = st.titel;
  titelFeld.addEventListener('input', function(){ st.titel = titelFeld.value; speichern(); zeige(); });
  Labor.blattSchalter(bereich, st.opt, function(){ speichern(); zeige(); });
  [['rbNamen', 'namen'], ['rbStriche', 'striche'], ['rbMitLoesung', 'mitLoesung']].forEach(function(p){
    var el = $('#' + p[0]); el.checked = !!st.opt[p[1]];
    el.addEventListener('change', function(){ st.opt[p[1]] = el.checked; speichern(); if (p[1] !== 'mitLoesung') zeige(); });
  });

  /* ---------- Darstellung ---------- */
  function klein(t){ return String(t).toLocaleLowerCase('de-CH'); }
  function regelText(r){ return r.art === 'tausch' ? klein(r.von) + '=' + klein(r.zu) : r.art === 'weg' ? '−' + klein(r.von) : '+' + klein(r.zu); }
  /* Ein Teil: Bildkärtchen mit den Regeln darunter; in der Lösung zusätzlich Bildname und Ergebnis.
     ort { i, w, k } (Rätsel, Wort, Teil): auf dem Arbeitsblatt am Bildschirm lässt sich das Bild per Klick austauschen */
  function teilHtml(c, ort){
    if (c.buchstabe) return '<div class="rb-teil rb-nur-buchstabe"><div class="rb-karte"><span class="rb-buchstabe">' + esc(c.buchstabe) + '</span></div>' +
      '<span class="rb-ergebnis">' + esc(c.buchstabe) + '</span></div>';
    var tausch = ort ? ' rb-tauschbar" data-i="' + ort.i + '" data-w="' + ort.w + '" data-k="' + ort.k + tx('" role="button" tabindex="0" title="Anderes Bild" aria-label="Anderes Bild statt ') + esc(c.bild.wort.toLocaleLowerCase('de-CH')) : '';
    return '<div class="rb-teil' + tausch + '"><div class="rb-karte"><span class="rb-bild">' + c.bild.emoji + '</span>' +
      '<span class="rb-regeln">' + c.regeln.map(function(r){ return '<span class="rb-regel">' + esc(regelText(r)) + '</span>'; }).join('') + '</span>' +   // auch leer: hält den Platz frei
      '</div><span class="rb-name' + (st.opt.namen ? ' rb-hilfe' : '') + '">' + esc(c.bild.wort) + '</span>' +
      '<span class="rb-ergebnis">' + esc(Kern.ergebnis(c)) + '</span></div>';
  }
  function blattHtml(liste, loesung, beispiel){
    var titel = st.titel.trim() || tx('Bilderrätsel');
    var html = loesung ? '<h2 class="rb-titel">' + esc(st.opt.titelAn ? tx('Lösung – ') + titel : tx('Lösung')) + '</h2>' : st.opt.titelAn || beispiel ? '<h2 class="rb-titel">' + esc(titel) + '</h2>' : '';
    if (!loesung && (st.opt.anleitungAn || beispiel)) html += '<p class="rb-anleitung">' + (beispiel ? tx('So sieht ein Rebus aus: ') : '') +
      tx('Welche Wörter verstecken sich in den Bildern? Die Bilder stehen für Wörter in der Einzahl, ohne Artikel. Die Regeln unter einem Bild wendet man der Reihe nach an.') +
      // andere Sprache als die Seite: sagen, in welcher Sprache die Wörter sind
      (st.opt.sprache && st.opt.sprache !== (Labor.sprache || 'de') ? ' ' + { de:tx('Die Wörter sind auf Deutsch.'), en:tx('Die Wörter sind auf Englisch.'), fr:tx('Die Wörter sind auf Französisch.'), it:tx('Die Wörter sind auf Italienisch.') }[st.opt.sprache] : '') + '</p>';
    // Alle Kärtchen auf dem Blatt gleich gross: so breit wie die längste Regel, so hoch wie das Bild mit den meisten Regeln
    var zeichen = 4, regeln = 0;
    liste.forEach(function(x){ x.r.forEach(function(w){ w.teile.forEach(function(c){
      if (!c.bild) return;
      regeln = Math.max(regeln, c.regeln.length);
      c.regeln.forEach(function(g){ zeichen = Math.max(zeichen, Array.from(regelText(g)).length); });
    }); }); });
    html += '<ol class="rb-raetsel" style="--z:' + zeichen + ';--n:' + regeln + '">';
    liste.forEach(function(x, i){
      html += '<li class="rb-eintrag" data-i="' + i + '"><span class="rb-nr">' + (liste.length > 1 ? (i + 1) + '.' : '') + '</span><div class="rb-inhalt">' +
        // Schreiblinien: unter jedem Wort-Rebus ein eigener Strich, so breit wie das Kärtchen (bzw. der Kasten um mehrere Teile);
        // in der Lösung steht das Wort darauf
        '<div class="rb-zeile">' + x.r.map(function(w, wi){ return '<div class="rb-wortblock"><div class="rb-wort' + (w.teile.length > 1 ? ' rb-mehrteilig' : '') + '">' + w.teile.map(function(c, k){ return teilHtml(c, !loesung && !beispiel ? { i:i, w:wi, k:k } : null); }).join('') + '</div>' +
          (st.opt.striche && !beispiel ? '<span class="rb-strich"><b class="rb-strich-wort">' + esc(w.wort) + '</b></span>' : '') + '</div>'; }).join('<span class="rb-wortgrenze" aria-hidden="true"></span>') + '</div>';
      if (loesung && !(st.opt.striche && x.r.length === 1)) html += '<p class="rb-loesungswort">' + esc(x.r.map(function(w){ return w.wort; }).join(' ')) + '</p>';
      if (!loesung && !beispiel) html += tx('<div class="rb-pruefen nur-bildschirm"><span class="rb-pruefen-text">Deine Lösung:</span><input type="text" class="rb-eingabe-loesung" aria-label="Deine Lösung für Rätsel ') + (i + 1) + '" autocomplete="off" spellcheck="false">' +
        tx('<span class="rb-status" aria-live="polite"></span><button type="button" class="btn ghost klein rb-anders" title="Nur dieses Rätsel mit anderen Bildern">Anders</button></div>');
      html += '</div></li>';
    });
    return html + '</ol>';
  }
  function meldung(art, html){ $('#rbMeldung').innerHTML = html ? '<div class="meldung ' + art + '">' + html + '</div>' : ''; }
  // Ohne Vorauswahl: Was fehlt noch, bevor ein Blatt entsteht? ('' = nichts)
  function fehltNoch(){
    if (!st.opt.sprache) return tx('die Sprache der Rätsel');
    if (!st.opt.stufe) return tx('die Schwierigkeit');
    return '';
  }

  function zeige(){
    if (aus) return;
    var blatt = $('#rbBlatt'), loes = $('#rbLoesung');
    if (!st.eintraege.length){
      // Leerer Zustand: ein Beispiel zeigt, wie ein Rebus aussieht
      // Beispielsatz in der Sprache der Rätsel (kann von der Sprache der Seite abweichen); die Lösung zeigt genau diesen Satz
      var bspSatz = { de:'Ich arbeite gerne', en:'Cats like milk', fr:'Le chat aime le lait', it:'Mi piace la pizza' }[raetselSprache()] || tx('Ich arbeite gerne');
      var bsp = [{ r:Kern.rebus(bspSatz, { stufe:'mittel', rnd:festerZufall(11) }) }];
      blatt.innerHTML = tx('<p class="rb-beispiel-marke">Beispiel</p>') + blattHtml(bsp, false, true) +
        tx('<p class="rb-beispiel-text">Lösung: <b>') + esc(bspSatz.toLocaleUpperCase('de-CH')) + '</b> – ' + bsp[0].r.map(function(w){ return w.teile.map(erklaere).map(esc).join(' + '); }).join(' · ') +
        tx('. Gib links ein Wort oder einen Satz ein, um dein eigenes Rätsel zu erstellen.</p>');
      blatt.classList.add('rb-beispiel'); blatt.classList.remove('zeige-loesung'); blatt.hidden = false;
      loes.innerHTML = ''; $('#rbWerkzeug').hidden = true; meldung('', '');
      $('#rbZeigeLoesung').setAttribute('aria-pressed', 'false');
      return;
    }
    // Fehlt noch eine Wahl (Sprache, Schwierigkeit): kein Blatt, nur die Meldung, was fehlt
    var fehlt = fehltNoch();
    if (fehlt){
      blatt.innerHTML = ''; blatt.hidden = true; blatt.classList.remove('rb-beispiel', 'zeige-loesung');
      loes.innerHTML = ''; $('#rbWerkzeug').hidden = true;
      $('#rbZeigeLoesung').setAttribute('aria-pressed', 'false');
      meldung('info', '<p>' + tx('Wähle links {x}.', { x:fehlt }) + '</p>');
      return;
    }
    blatt.hidden = false;
    sicherstellen();
    var liste = st.eintraege.map(function(t){ return { t:t, r:raetsel[schluessel(t)] }; });
    blatt.classList.remove('rb-beispiel');
    blatt.innerHTML = blattHtml(liste, false, false);
    loes.innerHTML = blattHtml(liste, true, false);
    $('#rbWerkzeug').hidden = false;
    pruefenEinrichten(liste);
    // Hinweise
    var hinweise = [];
    liste.forEach(function(x){
      var teile = [].concat.apply([], x.r.map(function(w){ return w.teile; })), einzeln = teile.filter(function(c){ return c.buchstabe; }).length;
      if (x.r.length === 1 && teile.length === 1 && teile[0].bild) hinweise.push(tx('«{t}» ist selbst ein Bild – dieses Rätsel ist sehr leicht.', { t:esc(x.t) }));
      else if (einzeln >= 3 && einzeln / teile.length > 0.4) hinweise.push(tx('Für «{t}» gibt es wenige passende Bilder, einige Buchstaben stehen einzeln. «Anders» oder eine höhere Schwierigkeit kann helfen.', { t:esc(x.t) }));
    });
    meldung(hinweise.length ? 'warnung' : '', hinweise.length ? '<ul>' + hinweise.map(function(h){ return '<li>' + h + '</li>'; }).join('') + '</ul>' : '');
  }
  /* Ein Teil in Worten, z. B. «KOCH, ko=i → ICH» */
  function erklaere(c){
    if (c.buchstabe) return c.buchstabe;
    return c.bild.wort + (c.regeln.length ? ', ' + c.regeln.map(regelText).join(', ') : '') + ' → ' + Kern.ergebnis(c);
  }
  function festerZufall(seed){ return function(){ seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function pruefenEinrichten(liste){
    [].forEach.call(bereich.querySelectorAll('#rbBlatt .rb-eintrag'), function(li){
      var x = liste[+li.dataset.i], ziel = x.r.map(function(w){ return w.wort; }).join('');
      var inp = li.querySelector('.rb-eingabe-loesung'), stat = li.querySelector('.rb-status');
      inp.addEventListener('input', function(){
        var v = Kern.woerter(inp.value).join('');
        li.classList.toggle('rb-richtig', v === ziel);
        stat.textContent = v === ziel ? tx('Richtig!') : (v.length >= ziel.length ? tx('Noch nicht') : '');
      });
      li.querySelector('.rb-anders').addEventListener('click', function(){ wuerfle(x.t); zeige(); });
    });
  }

  /* ---------- Werkzeuge ---------- */
  $('#rbWuerfeln').addEventListener('click', function(){ raetsel = {}; abgelehnt = {}; zeige(); });

  /* ---------- Ein Bild austauschen: Klick (oder Enter) auf ein Bildkärtchen ---------- */
  function tauschen(i, wi, k, mitTastatur){
    var t = st.eintraege[i], key = t && schluessel(t), r = key && raetsel[key];
    if (!r || !r[wi]) return;
    var w = r[wi], c = w.teile[k];
    if (!c || !c.bild) return;
    var ak = key + '|' + wi, liste = abgelehnt[ak] = abgelehnt[ak] || [];
    if (liste.indexOf(c.bild.wort) < 0) liste.push(c.bild.wort);
    // Bilder der anderen Rätsel möglichst nicht doppelt verwenden
    var benutzt = [];
    Object.keys(raetsel).forEach(function(x){ raetsel[x].forEach(function(ww){ if (ww !== w) ww.teile.forEach(function(cc){ if (cc.bild) benutzt.push(cc.bild.wort); }); }); });
    var o = { stufe:st.opt.stufe, verboten:liste, schonBenutzt:benutzt, einzelwort:r.length === 1 };
    var neu = Kern.ersetze(w.wort, w.teile, k, o);
    if (!neu && liste.length > 1){ abgelehnt[ak] = o.verboten = [c.bild.wort]; neu = Kern.ersetze(w.wort, w.teile, k, o); }   // alle durch: wieder von vorn
    if (!neu){ meldung('info', tx('<p>Für dieses Bild gibt es keinen anderen Vorschlag. Mit «Anders» bekommt das ganze Rätsel neue Bilder.</p>')); return; }
    w.teile = neu;
    zeige();
    if (mitTastatur){ var el = bereich.querySelector('#rbBlatt .rb-tauschbar[data-i="' + i + '"][data-w="' + wi + '"][data-k="' + Math.min(k, neu.length - 1) + '"]'); if (el) el.focus(); }
  }
  $('#rbBlatt').addEventListener('click', function(ev){
    var el = ev.target.closest('.rb-tauschbar'); if (!el) return;
    tauschen(+el.dataset.i, +el.dataset.w, +el.dataset.k, false);
  });
  $('#rbBlatt').addEventListener('keydown', function(ev){
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    var el = ev.target.closest('.rb-tauschbar'); if (!el) return;
    ev.preventDefault(); tauschen(+el.dataset.i, +el.dataset.w, +el.dataset.k, true);
  });
  $('#rbZeigeLoesung').addEventListener('click', function(){
    var an = this.getAttribute('aria-pressed') !== 'true';
    this.setAttribute('aria-pressed', an ? 'true' : 'false');
    $('#rbBlatt').classList.toggle('zeige-loesung', an);
  });
  function druckVorbereiten(){ document.body.classList.toggle('mit-loesung', !!st.opt.mitLoesung); }
  window.addEventListener('beforeprint', druckVorbereiten);
  Labor.pdfKnopf($('#rbDrucken'), function(){ return st.eintraege.length && !fehltNoch() && { blaetter:[$('#rbBlatt'), st.opt.mitLoesung && $('#rbLoesung')], name:Labor.pdfName('Rebus', st.titel) }; }, function(t){ meldung('fehler', '<p>' + Labor.esc(t) + '</p>'); });
  /* Digital lösen: zu jedem Rebus ein Antwortfeld (Nummer wie auf dem Blatt), dazu der Stift für Notizen auf dem Bild.
     Lange Blätter verkleinert Digital auf höchstens 6300 Bildpunkte Höhe; über 12600 (viele lange Sätze) wäre die Schrift
     zu klein: dann abbrechen und sagen, was hilft. */
  var dgZuLang = false;
  Digital.knopf($('#rbDigital'), function(){
    dgZuLang = false;
    if (!st.eintraege.length || fehltNoch()) return null;
    sicherstellen();
    var liste = st.eintraege.map(function(t){ return raetsel[schluessel(t)]; }), mehrere = liste.length > 1;
    var antworten = liste.map(function(r, i){
      return { frage:mehrere ? tx('Rebus {n}', { n:i + 1 }) : r.length > 1 ? tx('Lösungssatz') : tx('Lösungswort'), loesung:r.map(function(w){ return w.wort; }).join(' '), art:'text' };
    });
    return { blatt:$('#rbBlatt'), art:'rebus', titel:st.titel.trim() || tx('Bilderrätsel'), antworten:antworten, stift:true,
      erfolg:(mehrere ? tx('Lösungen:') : tx('Lösung:')) + (mehrere ? '\n' : ' ') + antworten.map(function(a, i){ return (mehrere ? (i + 1) + '. ' : '') + a.loesung; }).join('\n'),
      messen:function(kopie, rechteck){ if (rechteck(kopie)[3] > 12600){ dgZuLang = true; throw new Error('Blatt zu hoch'); } } };
  }, function(t){ meldung('fehler', '<p>' + Labor.esc(dgZuLang ? tx('Das Blatt ist zu lang für «Digital lösen». Nimm weniger oder kürzere Rätsel aufs Blatt.') : t) + '</p>'); });
  var speicherOrt = null;
  if (Labor.imArtefakt()){
    $('#rbDrucken').hidden = true;
    Labor.claude('downloads').then(function(d){ if (!d || aus) return; speicherOrt = d; $('#rbHerunterladen').hidden = false; });
  }
  function ohneBildschirmteile(el){
    var k = el.cloneNode(true);
    k.removeAttribute('id'); k.removeAttribute('aria-hidden'); k.classList.remove('zeige-loesung');
    [].forEach.call(k.querySelectorAll('.nur-bildschirm'), function(n){ n.remove(); });
    [].forEach.call(k.querySelectorAll('.rb-richtig'), function(n){ n.classList.remove('rb-richtig'); });
    return k;
  }
  $('#rbHerunterladen').addEventListener('click', function(){
    if (!speicherOrt || !st.eintraege.length || fehltNoch()) return;
    var titel = st.titel.trim() || tx('Bilderrätsel'), inhalt = ohneBildschirmteile($('#rbBlatt')).outerHTML;
    if (st.opt.mitLoesung){ var l = ohneBildschirmteile($('#rbLoesung')); l.classList.add('neue-seite'); inhalt += l.outerHTML; }
    speicherOrt.save({ filename:'Rebus-' + (Labor.dateiname(titel) || 'Raetsel') + '.html', data:Labor.blattDatei(tx('Rebus – ') + titel, inhalt, '.rb-loesungsblatt{display:block}') }).catch(function(e){
      if (e && e.code === 'declined') return;
      meldung('warnung', tx('<p>Das Speichern hat nicht geklappt') + (e && e.message ? ' (' + esc(e.message) + ')' : '') + '.</p>');
    });
  });

  zeichneListe();
  zeige();

  return function stopp(){
    aus = true;
    if (timer) speichernJetzt();
    window.removeEventListener('beforeprint', druckVorbereiten);
    document.body.classList.remove('mit-loesung');
  };
}
})();
