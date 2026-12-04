/* Rätsellabor – Wörterbuch für «nonogramm»: deutscher Text → [Englisch, Französisch, Italienisch] */
Labor.woerter('nonogramm', {
  // Titel und Beschreibung (Startseite, Menü)
  'Nonogramm': ['Nonogram', 'Logimage', 'Nonogramma'],
  'Malen nach Zahlen – Ziffern oder Buchstaben erscheinen': ['Colour by numbers – digits or letters appear', 'Coloriage logique – des chiffres ou des lettres apparaissent', 'Colora seguendo i numeri – compaiono cifre o lettere'],
  'Ein Raster mit Zahlen an jeder Zeile und Spalte: Wer richtig anmalt, sieht am Schluss Ziffern oder Buchstaben. Immer eindeutig und ohne Raten lösbar, nötigenfalls mit Hilfsfeldern. Mit Lösungsblatt.': ['A grid with numbers on every row and column: colour it in correctly and digits or letters appear at the end. Always unique and solvable without guessing, with helper cells if needed. With solution sheet.', 'Une grille avec des nombres à chaque ligne et colonne : en coloriant correctement, on voit apparaître des chiffres ou des lettres. Toujours unique et résoluble sans deviner, au besoin avec des cases d’aide. Avec corrigé.', 'Una griglia con numeri a ogni riga e colonna: chi colora correttamente alla fine vede cifre o lettere. Sempre univoco e risolvibile senza tirare a indovinare, se necessario con caselle d’aiuto. Con foglio delle soluzioni.'],
  'Eigene Ziffern und Buchstaben': ['Your own digits and letters', 'Vos propres chiffres et lettres', 'Cifre e lettere a scelta'],
  'Immer ohne Raten lösbar': ['Always solvable without guessing', 'Toujours résoluble sans deviner', 'Sempre risolvibile senza tirare a indovinare'],
  // Generator
  'Malen nach Zahlen: Die Zahlen an Zeilen und Spalten sagen, welche Felder angemalt werden – am Schluss erscheinen Ziffern oder Buchstaben.': ['Colour by numbers: the numbers next to the rows and columns tell you which cells to colour in – at the end digits or letters appear.', 'Coloriage logique : les nombres à côté des lignes et des colonnes indiquent quelles cases colorier – à la fin, des chiffres ou des lettres apparaissent.', 'Colora seguendo i numeri: i numeri accanto alle righe e alle colonne dicono quali caselle colorare – alla fine compaiono cifre o lettere.'],
  'Ziffern und Buchstaben, die beim Ausmalen erscheinen – bis 12 Zeichen (ab 7 Zeichen zwei Zeilen).': ['Digits and letters that appear when colouring in – up to 12 characters (two rows from 7 characters).', 'Chiffres et lettres qui apparaissent en coloriant – jusqu’à 12 caractères (deux lignes dès 7 caractères).', 'Cifre e lettere che compaiono colorando – fino a 12 caratteri (da 7 caratteri in su, due righe).'],
  'Ziffern oder Buchstaben': ['Digits or letters', 'Chiffres ou lettres', 'Cifre o lettere'],
  'Raster': ['Grid', 'Grille', 'Griglia'],
  'Dicke Linie alle 5 Felder (hilft beim Zählen)': ['Thick line every 5 cells (helps with counting)', 'Trait épais toutes les 5 cases (aide à compter)', 'Linea spessa ogni 5 caselle (aiuta a contare)'],
  'gibt es in der Blockschrift nicht – nur Buchstaben A–Z und Ziffern.': ['is not available in the block letters – only letters A–Z and digits.', 'n’existe pas en lettres capitales – seulement les lettres A à Z et les chiffres.', 'non esiste in stampatello – solo lettere A–Z e cifre.'],
  'Höchstens': ['At most', 'Au plus', 'Al massimo'],
  'Zeichen – der Rest fällt weg.': ['characters – the rest is left out.', 'caractères – le reste est omis.', 'caratteri – il resto viene tralasciato.'],
  'Zeichen': ['characters', 'caractères', 'caratteri'],
  ', zwei Zeilen': [', two rows', ', deux lignes', ', due righe'],
  'sehen sich in der Blockschrift ähnlich.': ['look similar in the block letters.', 'se ressemblent en lettres capitales.', 'si somigliano in stampatello.'],
  'Gib links Ziffern oder Buchstaben ein.': ['Enter digits or letters on the left.', 'Saisissez des chiffres ou des lettres à gauche.', 'Inserisci cifre o lettere a sinistra.'],
  'Lösbar ohne Hilfsfelder – Zeile um Zeile und Spalte um Spalte, ohne Raten.': ['Solvable without helper cells – row by row and column by column, without guessing.', 'Résoluble sans cases d’aide – ligne par ligne et colonne par colonne, sans deviner.', 'Risolvibile senza caselle d’aiuto – riga per riga e colonna per colonna, senza tirare a indovinare.'],
  'Hilfsfeld': ['helper cell', 'case d’aide', 'casella d’aiuto'],
  'Hilfsfelder': ['helper cells', 'cases d’aide', 'caselle d’aiuto'],
  'nötig, damit es ohne Raten aufgeht': ['needed so that it can be solved without guessing', 'nécessaires pour que tout se résolve sans deviner', 'per poterlo risolvere senza tirare a indovinare'],
  '(grau angemalt oder mit × als leer markiert).': ['(shaded grey or marked empty with ×).', '(coloriées en gris ou marquées vides d’un ×).', '(in grigio oppure con × = vuoto).'],
  '(grau angemalt).': ['(shaded grey).', '(coloriées en gris).', '(in grigio).'],
  '(mit × als leer markiert).': ['(marked empty with ×).', '(marquées vides d’un ×).', '(con × = vuoto).'],
  'Male in jeder Zeile und jeder Spalte Felder an: Die Zahlen sagen, wie viele Felder nebeneinander angemalt sind – in dieser Reihenfolge. Zwischen zwei Gruppen bleibt mindestens ein Feld leer. 0 heisst: alles leer.': ['Colour in cells in every row and every column: the numbers tell you how many cells in a row are coloured – in this order. Between two groups at least one cell stays empty. 0 means: all empty.', 'Colorie des cases dans chaque ligne et chaque colonne : les nombres indiquent combien de cases à la suite sont coloriées – dans cet ordre. Entre deux groupes, au moins une case reste vide. 0 veut dire : tout est vide.', 'Colora delle caselle in ogni riga e in ogni colonna: i numeri dicono quante caselle una accanto all’altra sono colorate – in quest’ordine. Tra due gruppi resta vuota almeno una casella. 0 vuol dire: tutto vuoto.'],
  'Graue Felder sind schon angemalt': ['Grey cells are already coloured', 'Les cases grises sont déjà coloriées', 'Le caselle grigie sono già colorate'],
  ', Felder mit × bleiben leer': [', cells with × stay empty', ', les cases avec × restent vides', ', le caselle con × restano vuote'],
  'Wenn alles stimmt, erscheint die Lösung.': ['If everything is right, the solution appears.', 'Si tout est juste, la solution apparaît.', 'Se è tutto giusto, compare la soluzione.'],
  'Nonogramm – Lösung': ['Nonogram – Solution', 'Logimage – Solution', 'Nonogramma – Soluzione']
});
