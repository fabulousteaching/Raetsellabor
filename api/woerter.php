<?php
/* Rätsellabor – Wortvorschläge über eine KI, vom eigenen Server aus
   Der Browser fragt diese Datei, sie fragt die KI: Mistral (Mistral AI, Paris; kostenloser Tarif «Experiment»).
   Der Schlüssel steht in geheim.php; diese Datei entsteht beim Hochladen aus dem GitHub-Secret KI_SCHLUESSEL und steht
   nie im Repository.

   GET  woerter.php           → { bereit, anbieter }            ist die KI eingerichtet?
   POST woerter.php           ← { thema, arten:['nomen','verb','adjektiv'], schon:[…] }   schon gezeigte Wörter werden ausgeschlossen
                              → { woerter:[{ wort, art }, …], anbieter }  oder  { fehler } mit passendem HTTP-Status
   Wichtig im Auftrag an die KI: Wörter, die Kinder von 8 bis 14 Jahren kennen und verstehen.

   Schutz: nur Anfragen von dieser Website; höchstens PRO_STUNDE Anfragen pro Stunde und Netz (eine Schule teilt sich
   oft eine Adresse) und PRO_TAG insgesamt; gleiche Fragen kommen aus dem Zwischenspeicher und zählen nicht.
   Gespeichert werden nur Zähler (die IP-Adresse nur verschlüsselt im Dateinamen) und Wortlisten, im Ordner daten/. */
declare(strict_types=1);
ini_set('display_errors', '0');   // PHP-Hinweise nie auf der Seite zeigen (stehen weiter im Fehlerprotokoll des Servers)

const PRO_STUNDE = 60;
const PRO_TAG = 1000;
const SPEICHER_TAGE = 30;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function antwort(int $status, array $daten): void {
  http_response_code($status);
  echo json_encode($daten, JSON_UNESCAPED_UNICODE);
  exit;
}
function kuerzen(string $s, int $n): string { return preg_match('/^.{0,' . $n . '}/us', $s, $m) ? $m[0] : ''; }
function laenge(string $s): int { return (int)preg_match_all('/./us', $s); }

/* ---------- Einstellungen ---------- */
$geheim = is_file(__DIR__ . '/geheim.php') ? (include __DIR__ . '/geheim.php') : [];
if (!is_array($geheim)) $geheim = [];
$schluessel = trim((string)($geheim['schluessel'] ?? ''));
$ki = [
  'name'   => 'Mistral',
  'url'    => !empty($geheim['url']) ? (string)$geheim['url'] : 'https://api.mistral.ai/v1/chat/completions',   // «url» nur für Tests
  'modell' => !empty($geheim['modell']) ? (string)$geheim['modell'] : 'mistral-small-latest',
];

$methode = (string)($_SERVER['REQUEST_METHOD'] ?? '');
if ($methode === 'GET') antwort(200, ['bereit' => $schluessel !== '', 'anbieter' => $schluessel !== '' ? $ki['name'] : null]);
if ($methode !== 'POST') antwort(405, ['fehler' => 'methode']);
if ($schluessel === '') antwort(503, ['fehler' => 'nichtEingerichtet']);

/* ---------- Nur Anfragen von dieser Website ---------- */
$host = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
$herkunft = (string)($_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? ''));
$hh = parse_url($herkunft, PHP_URL_HOST);
$hp = parse_url($herkunft, PHP_URL_PORT);
$herkunftHost = strtolower((string)$hh) . ($hp ? ':' . $hp : '');
if ($host === '' || $herkunftHost !== $host) antwort(403, ['fehler' => 'herkunft']);

/* ---------- Eingabe ---------- */
$e = json_decode((string)file_get_contents('php://input', false, null, 0, 20000), true);
if (!is_array($e)) antwort(400, ['fehler' => 'eingabe']);
$thema = trim(kuerzen((string)preg_replace('/[\x00-\x1F\x7F]+/u', ' ', (string)($e['thema'] ?? '')), 80));
if ($thema === '') antwort(400, ['fehler' => 'eingabe']);
$schon = [];
foreach ((array)($e['schon'] ?? []) as $w) {
  $w = trim((string)$w);
  if ($w !== '' && laenge($w) <= 30 && preg_match('/^\p{L}+$/u', $w)) $schon[$w] = true;
}
$schon = array_slice(array_keys($schon), -80);
// Sprache der Wörter: de (Standard), en, fr
$sprache = in_array((string)($e['sprache'] ?? 'de'), ['de', 'en', 'fr', 'it'], true) ? (string)$e['sprache'] : 'de';
$REGELN = [
  'de' => ['nomen' => 'Nomen in der Einzahl, mit grossem Anfangsbuchstaben, ohne Artikel (z. B. «Kamera»)',
           'verb' => 'Verben in der Grundform (Infinitiv), klein geschrieben (z. B. «rennen»)',
           'adjektiv' => 'Adjektive in der Grundform, klein geschrieben (z. B. «schnell»)'],
  'en' => ['nomen' => 'English nouns in the singular, lowercase, without an article (e.g. «camera»)',
           'verb' => 'English verbs in the base form without «to», lowercase (e.g. «run»)',
           'adjektiv' => 'English adjectives in the base form, lowercase (e.g. «fast»)'],
  'fr' => ['nomen' => 'noms français au singulier, en minuscules, sans article (p. ex. «caméra»)',
           'verb' => 'verbes français à l’infinitif, en minuscules (p. ex. «courir»)',
           'adjektiv' => 'adjectifs français au masculin singulier, en minuscules (p. ex. «rapide»)'],
  'it' => ['nomen' => 'nomi italiani al singolare, in minuscolo, senza articolo (p. es. «macchina»)',
           'verb' => 'verbi italiani all’infinito, in minuscolo (p. es. «correre»)',
           'adjektiv' => 'aggettivi italiani al maschile singolare, in minuscolo (p. es. «veloce»)'],
];
$ARTEN = [
  'nomen'    => ['schluessel' => 'nomen',     'regel' => $REGELN[$sprache]['nomen']],
  'verb'     => ['schluessel' => 'verben',    'regel' => $REGELN[$sprache]['verb']],
  'adjektiv' => ['schluessel' => 'adjektive', 'regel' => $REGELN[$sprache]['adjektiv']],
];
$arten = array_values(array_intersect(array_keys($ARTEN), array_map('strval', (array)($e['arten'] ?? ['nomen']))));
if (!$arten) $arten = ['nomen'];

/* ---------- Ablage für Zähler und Zwischenspeicher ---------- */
$ordner = __DIR__ . '/daten';
if (!is_dir($ordner)) {
  @mkdir($ordner, 0700, true);
  @file_put_contents($ordner . '/.htaccess', "<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n  Order allow,deny\n  Deny from all\n</IfModule>\n");
}
if (mt_rand(1, 50) === 1) {   // ab und zu aufräumen
  foreach ((array)glob($ordner . '/*.{txt,json}', GLOB_BRACE) as $d) {
    $alter = time() - (int)@filemtime((string)$d);
    if ($alter > (substr((string)$d, -5) === '.json' ? SPEICHER_TAGE * 86400 : 2 * 86400)) @unlink((string)$d);
  }
}
$speicher = $ordner . '/vorschlag-' . sha1('mistral|' . ($sprache === 'de' ? '' : $sprache . '|') . implode(',', $arten) . '|' . mb_strtolower($thema, 'UTF-8')) . '.json';
if (!$schon && is_file($speicher) && time() - (int)filemtime($speicher) < SPEICHER_TAGE * 86400) {
  $alt = json_decode((string)file_get_contents($speicher), true);
  if (is_array($alt) && !empty($alt['woerter']) && is_array($alt['woerter'][0] ?? null)) antwort(200, ['woerter' => $alt['woerter'], 'anbieter' => $ki['name'], 'gespeichert' => true]);
}

/* ---------- Anzahl begrenzen ---------- */
function zaehlen(string $datei, int $grenze): bool {
  $f = @fopen($datei, 'c+');
  if (!$f) return true;   // ohne Ablage nicht blockieren
  flock($f, LOCK_EX);
  $n = (int)stream_get_contents($f);
  $ok = $n < $grenze;
  if ($ok) { ftruncate($f, 0); rewind($f); fwrite($f, (string)($n + 1)); fflush($f); }
  flock($f, LOCK_UN);
  fclose($f);
  return $ok;
}
$ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');
if (!zaehlen($ordner . '/netz-' . sha1(hash('sha256', $schluessel) . '|' . $ip . '|' . date('YmdH')) . '.txt', PRO_STUNDE)
    || !zaehlen($ordner . '/tag-' . date('Ymd') . '.txt', PRO_TAG)) antwort(429, ['fehler' => 'zuViele']);

/* ---------- KI fragen ---------- */
$je = (int)round(30 / count($arten));
$liste = implode("\n", array_map(function($a) use ($ARTEN, $je){ return '- ' . $je . ' ' . $ARTEN[$a]['regel']; }, $arten));
$form = '{' . implode(', ', array_map(function($a) use ($ARTEN){ return '"' . $ARTEN[$a]['schluessel'] . '": ["…"]'; }, $arten)) . '}';
if ($sprache === 'en') {
  $prompt = 'Topic: «' . $thema . "»\nWe need English words that are closely related to this topic:\n" . $liste . "\n" .
    'Very important: children aged 8 to 14 must know and understand every word. Use simple, everyday words from basic vocabulary – ' .
    "no technical terms, no rare or old-fashioned words. Better a simple, well-known word than a precise, difficult one.\n" .
    "Rules:\n- Each a single word without spaces, hyphens, digits or abbreviations, 3 to 12 letters, mixed lengths.\n" .
    '- No word may contain «' . $thema . "» (no compounds with the topic itself).\n- No names of people, brands or places.\n" .
    ($schon ? '- Not these words (already suggested): ' . implode(', ', $schon) . "\n" : '') .
    'Answer only with JSON in this form: ' . $form;
  $system = 'You help teachers create word puzzles for children. All words must be English. You answer only with JSON.';
} elseif ($sprache === 'fr') {
  $prompt = 'Thème : «' . $thema . "»\nOn cherche des mots français étroitement liés à ce thème :\n" . $liste . "\n" .
    'Très important : des enfants de 8 à 14 ans doivent connaître et comprendre chaque mot. Prends des mots simples et courants du vocabulaire de base – ' .
    "pas de termes techniques, pas de mots rares ou vieillis. Mieux vaut un mot simple et connu qu’un mot précis et difficile.\n" .
    "Règles :\n- Chaque fois un seul mot sans espace, trait d’union, chiffre ni abréviation, de 3 à 12 lettres, de longueurs variées.\n" .
    '- Aucun mot ne doit contenir «' . $thema . "» (pas de mots composés avec le thème lui-même).\n- Pas de noms de personnes, de marques ou de lieux.\n" .
    ($schon ? '- Pas ces mots (déjà proposés) : ' . implode(', ', $schon) . "\n" : '') .
    'Réponds uniquement en JSON sous cette forme : ' . $form;
  $system = 'Tu aides des enseignants à créer des jeux de mots pour des enfants. Tous les mots doivent être en français. Tu réponds uniquement en JSON.';
} elseif ($sprache === 'it') {
  $prompt = 'Tema: «' . $thema . "»\nCerchiamo parole italiane strettamente legate a questo tema:\n" . $liste . "\n" .
    'Molto importante: bambini e ragazzi dagli 8 ai 14 anni devono conoscere e capire ogni parola. Usa parole semplici e quotidiane del vocabolario di base – ' .
    "niente termini tecnici, niente parole rare o antiquate. Meglio una parola semplice e conosciuta che una precisa e difficile.\n" .
    "Regole:\n- Ogni volta una sola parola senza spazi, apostrofi, trattini, cifre o abbreviazioni, da 3 a 12 lettere, di lunghezze diverse.\n" .
    '- Nessuna parola deve contenere «' . $thema . "» (niente parole composte con il tema stesso).\n- Niente nomi di persone, marche o luoghi.\n" .
    ($schon ? '- Non queste parole (già proposte): ' . implode(', ', $schon) . "\n" : '') .
    'Rispondi solo con JSON in questa forma: ' . $form;
  $system = 'Aiuti insegnanti a creare giochi di parole per bambini. Tutte le parole devono essere in italiano. Rispondi solo con JSON.';
} else {
$system = 'Du hilfst Lehrpersonen in der Schweiz, Worträtsel für Kinder zu erstellen. Du antwortest nur mit JSON.';
$prompt = 'Thema: «' . $thema . "»\n" .
  "Gesucht sind Wörter, die eng zu diesem Thema gehören:\n" .
  implode("\n", array_map(function($a) use ($ARTEN, $je){ return '- ' . $je . ' ' . $ARTEN[$a]['regel']; }, $arten)) . "\n" .
  'Ganz wichtig: Kinder von 8 bis 14 Jahren müssen jedes Wort sicher kennen und verstehen. Nimm einfache, alltagsnahe Wörter ' .
  'aus dem Grundwortschatz – keine Fachbegriffe, keine Fremdwörter, keine seltenen oder altmodischen Wörter. ' .
  "Lieber ein einfaches, bekanntes Wort als ein genaues, schwieriges.\n" .
  "Regeln:\n- Je ein einzelnes Wort ohne Leerzeichen, Bindestriche, Ziffern oder Abkürzungen, 3 bis 12 Buchstaben, gemischte Längen.\n" .
  '- Kein Wort darf «' . $thema . "» enthalten (keine Zusammensetzungen mit dem Thema selbst).\n" .
  "- Keine Namen von Personen, Marken oder Orten.\n- Schweizer Rechtschreibung: ss statt ß.\n" .
  ($schon ? '- Nicht diese Wörter (schon vorgeschlagen): ' . implode(', ', $schon) . "\n" : '') .
  'Antworte nur mit JSON in dieser Form: ' . $form;
}
$body = ['messages' => [
  ['role' => 'system', 'content' => $system],
  ['role' => 'user', 'content' => $prompt],
]];
$body['model'] = $ki['modell'];
$body['response_format'] = ['type' => 'json_object'];
$body['temperature'] = 0.7;

function senden(string $url, array $body, string $schluessel): array {
  $json = (string)json_encode($body, JSON_UNESCAPED_UNICODE);
  $kopf = ['Content-Type: application/json', 'Accept: application/json', 'Authorization: Bearer ' . $schluessel];
  if (function_exists('curl_init')) {
    $c = curl_init($url);
    curl_setopt_array($c, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $json, CURLOPT_HTTPHEADER => $kopf,
      CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 30, CURLOPT_CONNECTTIMEOUT => 8]);
    $text = curl_exec($c);
    $status = (int)curl_getinfo($c, CURLINFO_HTTP_CODE);
    curl_close($c);
    return $text === false ? [0, ''] : [$status, (string)$text];
  }
  $ctx = stream_context_create(['http' => ['method' => 'POST', 'header' => implode("\r\n", $kopf), 'content' => $json, 'timeout' => 30, 'ignore_errors' => true]]);
  $text = @file_get_contents($url, false, $ctx);
  $zeilen = function_exists('http_get_last_response_headers') ? (array)http_get_last_response_headers() : ($http_response_header ?? []);
  $status = isset($zeilen[0]) && preg_match('/\s(\d{3})\b/', (string)$zeilen[0], $m) ? (int)$m[1] : 0;
  return [$status, $text === false ? '' : (string)$text];
}
[$status, $text] = senden($ki['url'], $body, $schluessel);
if ($status === 429) { sleep(2); [$status, $text] = senden($ki['url'], $body, $schluessel); }   // Gratis-Tarif: etwa 1 Anfrage pro Sekunde
if ($status === 401 || $status === 403) antwort(502, ['fehler' => 'serverSchluessel']);
if ($status === 402) antwort(502, ['fehler' => 'guthaben']);
if ($status === 429) antwort(429, ['fehler' => 'zuViele']);
if ($status < 200 || $status >= 300) antwort(502, ['fehler' => 'ki']);

/* ---------- Antwort auslesen: Listen je Wortart (oder eine einfache Liste) ---------- */
$j = json_decode($text, true);
$inhalt = is_array($j) ? ($j['choices'][0]['message']['content'] ?? '') : $text;
if (is_array($inhalt)) {   // manche Modelle liefern den Text in Stücken
  $inhalt = implode('', array_map(function($t){ return is_array($t) ? (string)($t['text'] ?? '') : (string)$t; }, $inhalt));
}
$inhalt = (string)$inhalt;
$daten = json_decode($inhalt, true);
if (!is_array($daten) && preg_match('/\{[\s\S]*\}/u', $inhalt, $m)) $daten = json_decode($m[0], true);
if (!is_array($daten) && preg_match('/\[[^\[\]]*\]/u', $inhalt, $m)) $daten = json_decode($m[0], true);
$gruppen = [];
if (is_array($daten) && isset($daten[0])) $gruppen[$arten[0]] = $daten;          // einfache Liste
elseif (is_array($daten)) foreach ($arten as $a) {
  $l = $daten[$ARTEN[$a]['schluessel']] ?? ($daten[$a] ?? ($a === 'nomen' ? ($daten['woerter'] ?? null) : null));
  if (is_array($l)) $gruppen[$a] = $l;
}
$woerter = []; $gesehen = [];
foreach ($gruppen as $a => $liste) foreach ($liste as $w) {
  if (!is_string($w)) continue;
  $w = str_replace('ß', 'ss', trim($w));
  if (!preg_match('/^\p{L}{2,20}$/u', $w) || isset($gesehen[mb_strtolower($w, 'UTF-8')])) continue;
  $gesehen[mb_strtolower($w, 'UTF-8')] = true;
  $woerter[] = ['wort' => $w, 'art' => $a];
}
$woerter = array_slice($woerter, 0, 60);
if (count($woerter) < 3) antwort(502, ['fehler' => 'antwort']);

if (!$schon) @file_put_contents($speicher, json_encode(['thema' => $thema, 'woerter' => $woerter], JSON_UNESCAPED_UNICODE));
antwort(200, ['woerter' => $woerter, 'anbieter' => $ki['name']]);
