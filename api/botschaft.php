<?php
/* Rätsellabor – Botschaften für QR-Codes
   Eine längere Botschaft passt nicht in einen QR-Code zum Ausmalen (das Raster würde riesig). Darum wird sie hier
   gespeichert, und der QR-Code enthält nur einen kurzen Link auf ihre eigene Seite: …/B/<ID>/

   GET  botschaft.php?status=1      → { bereit }
   POST botschaft.php                ← { titel, text, symbol, sprache, dauer: 7 | 30 | 365 Tage oder 0 = dauerhaft }
                                     → { id, ablauf (Unix-Zeit oder null = dauerhaft) }

   Gespeichert in daten/botschaften/<ID>.json; die Seite B/<ID>/index.php zeigt sie mit botschaft-seite.php an.
   Gleicher Inhalt (und gleiche Sprache) ergibt die gleiche ID (nichts wird doppelt gespeichert; nochmals gespeichert gilt
   die längere Aufbewahrung). Die ID bleibt bei 4 Zeichen: Der Link steckt im QR-Code, den die Kinder ausmalen, und jedes
   Zeichen mehr kann das Raster vergrössern. Nach Ablauf zeigt die Seite «nicht mehr vorhanden», und das Aufräumen in
   schutz.php löscht die Botschaft. Schutz: nur Anfragen von dieser Website, Anzahl begrenzt (GRENZEN, siehe schutz.php). */
declare(strict_types=1);
ini_set('display_errors', '0');   // PHP-Hinweise nie auf der Seite zeigen (stehen weiter im Fehlerprotokoll des Servers)

const MAX_TEXT = 1500;
const MAX_TITEL = 80;
const GRENZEN = ['stunde' => 30, 'netzTag' => 100, 'tag' => 300, 'hart' => 600, 'wenige' => 8];
const SYMBOLE = ['🎉', '⭐', '🏆', '💡', '🔑', '🗺️', '🎁', '❤️'];
const ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // ohne 0/O und 1/I, damit IDs gut lesbar sind

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function antwort(int $status, array $daten): void { http_response_code($status); echo json_encode($daten, JSON_UNESCAPED_UNICODE); exit; }
require __DIR__ . '/schutz.php';
function kuerzen(string $s, int $n): string { return preg_match('/^.{0,' . $n . '}/us', $s, $m) ? $m[0] : ''; }

$ablage = __DIR__ . '/daten/botschaften';
$seiten = dirname(__DIR__) . '/B';

$methode = (string)($_SERVER['REQUEST_METHOD'] ?? '');
if ($methode === 'GET') antwort(200, ['bereit' => ordner($ablage) && ordner($seiten)]);
if ($methode !== 'POST') antwort(405, ['fehler' => 'methode']);

herkunftPruefen();
aufraeumen();

$e = json_decode((string)file_get_contents('php://input', false, null, 0, 20000), true);
if (!is_array($e)) antwort(400, ['fehler' => 'eingabe']);
$titel = trim(kuerzen((string)preg_replace('/[\x00-\x1F\x7F]+/u', ' ', (string)($e['titel'] ?? '')), MAX_TITEL));
$text = str_replace(["\r\n", "\r"], "\n", (string)($e['text'] ?? ''));
$text = trim(kuerzen((string)preg_replace('/[\x00-\x09\x0B-\x1F\x7F]+/u', ' ', $text), MAX_TEXT));
$symbol = in_array((string)($e['symbol'] ?? ''), SYMBOLE, true) ? (string)$e['symbol'] : SYMBOLE[0];
if ($text === '') antwort(400, ['fehler' => 'leer']);
try { $ablauf = ablaufVon($e['dauer'] ?? null); } catch (DauerUngueltig $x) { antwort(400, ['fehler' => 'dauer']); }
if (!ordner($ablage) || !ordner($seiten)) antwort(500, ['fehler' => 'speichern']);

$inhalt = ['titel' => $titel, 'text' => $text, 'symbol' => $symbol];
// Sprache der Seite, die sich beim Scannen öffnet (Deutsch wird nicht gespeichert – so bleiben die IDs deutscher
// Botschaften gleich; andere Sprachen zählen für die ID, damit eine Botschaft nicht in einer fremden Sprache aufgeht)
$sprache = (string)($e['sprache'] ?? 'de');
if (in_array($sprache, ['en', 'fr', 'it'], true)) $inhalt['sprache'] = $sprache;
$hash = sha1((string)json_encode($inhalt, JSON_UNESCAPED_UNICODE), true);

// ID aus dem Inhalt; ist sie schon für etwas anderes vergeben, die nächsten Zeichen nehmen
for ($k = 0; $k <= 16; $k++) {
  $id = '';
  for ($i = 0; $i < 4; $i++) $id .= ZEICHEN[ord($hash[$k + $i]) % 32];
  $datei = $ablage . '/' . $id . '.json';
  if (is_file($datei)) {
    $alt = json_decode((string)file_get_contents($datei), true);
    if (is_array($alt) && ($alt['titel'] ?? null) === $titel && ($alt['text'] ?? null) === $text && ($alt['symbol'] ?? null) === $symbol
        && ($alt['sprache'] ?? 'de') === ($inhalt['sprache'] ?? 'de')) {
      $neu = ablaufMischen($alt['ablauf'] ?? null, $ablauf);   // gleiche Botschaft nochmals: die längere Aufbewahrung gilt
      if ($neu !== ($alt['ablauf'] ?? null) && !ablageSchreiben($datei, $alt, $neu, false)) antwort(500, ['fehler' => 'speichern']);
      if (!seite($seiten, $id)) antwort(500, ['fehler' => 'speichern']);
      antwort(200, ['id' => $id, 'ablauf' => $neu]);
    }
    continue;
  }
  // neue Botschaft: Anzahl begrenzen
  if (!grenzen('botschaft', GRENZEN)) antwort(429, ['fehler' => 'zuViele']);
  if (!ablageSchreiben($datei, $inhalt + ['erstellt' => date('c')], $ablauf, true)) continue;
  if (!seite($seiten, $id)) { @unlink($datei); antwort(500, ['fehler' => 'speichern']); }
  antwort(200, ['id' => $id, 'ablauf' => $ablauf]);
}
antwort(500, ['fehler' => 'speichern']);

/* Kleine Seite B/<ID>/index.php, die die gemeinsame Anzeige lädt (so gelten Gestaltungsänderungen für alle) */
function seite(string $seiten, string $id): bool {
  $o = $seiten . '/' . $id;
  if (is_file($o . '/index.php')) return true;
  if (!is_dir($o) && !@mkdir($o, 0755)) return false;
  return @file_put_contents($o . '/index.php', "<?php\n\$botschaftId = '" . $id . "';\nrequire __DIR__ . '/../../api/botschaft-seite.php';\n") !== false;
}
