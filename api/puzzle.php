<?php
/* Rätsellabor – Puzzles für QR-Codes
   Der Generator «Puzzle» speichert hier ein Puzzle (eigenes Bild, Anzahl Teile), damit ein QR-Code direkt dazu führt:
   …/P/<ID>/

   GET  puzzle.php?status=1   → { bereit }
   POST puzzle.php            ← { teile, vorlage, form (Form der Teile, z. B. 'rund'), bild: 'data:image/jpeg;base64,…',
                                  dauer: 7 | 30 | 365 Tage oder 0 = dauerhaft (wählt die Lehrperson) }
                              → { id, ablauf (Unix-Zeit oder null = dauerhaft) }

   Gespeichert in daten/puzzles/<ID>.json, das Bild als P/<ID>/bild.jpg; die Seite P/<ID>/index.php zeigt das
   Puzzle mit puzzle-seite.php. Gleicher Inhalt ergibt die gleiche ID (nichts wird doppelt gespeichert; nochmals
   gespeichert gilt die längere Aufbewahrung). Neue IDs haben 8 Zeichen, damit sich die Fotos nicht durchprobieren lassen
   (frühere Puzzles mit 4 Zeichen bleiben gültig). Nach Ablauf zeigt die Seite «nicht mehr vorhanden», und das Aufräumen
   in schutz.php löscht Daten, Seite und Bild. Schutz: nur Anfragen von dieser Website, nur echte JPEG-Bilder (mit GD neu
   gespeichert, damit nichts anderes mitkommt), Anzahl begrenzt (GRENZEN, siehe schutz.php). */
declare(strict_types=1);
ini_set('display_errors', '0');   // PHP-Hinweise nie auf der Seite zeigen (stehen weiter im Fehlerprotokoll des Servers)

const TEILE = [12, 24, 48, 96, 150];
const MAX_EINGABE = 4000000;   // Bytes der ganzen Anfrage (Bild als Base64)
const MAX_BILD = 2800000;      // Bytes des JPEG-Bildes
const MAX_SEITE = 2400;        // Pixel (der Generator verkleinert auf 1600)
const GRENZEN = ['stunde' => 20, 'netzTag' => 60, 'tag' => 200, 'hart' => 400, 'wenige' => 6];
const ID_LAENGE = 8;
const ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // ohne 0/O und 1/I, damit IDs gut lesbar sind

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function antwort(int $status, array $daten): void { http_response_code($status); echo json_encode($daten, JSON_UNESCAPED_UNICODE); exit; }
require __DIR__ . '/schutz.php';

$ablage = __DIR__ . '/daten/puzzles';
$seiten = dirname(__DIR__) . '/P';

$methode = (string)($_SERVER['REQUEST_METHOD'] ?? '');
if ($methode === 'GET') antwort(200, ['bereit' => ordner($ablage) && ordner($seiten)]);
if ($methode !== 'POST') antwort(405, ['fehler' => 'methode']);

herkunftPruefen();
aufraeumen();

if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > MAX_EINGABE) antwort(413, ['fehler' => 'zuGross']);
$roh = (string)file_get_contents('php://input', false, null, 0, MAX_EINGABE + 1);
if (strlen($roh) > MAX_EINGABE) antwort(413, ['fehler' => 'zuGross']);
$e = json_decode($roh, true);
unset($roh);
if (!is_array($e)) antwort(400, ['fehler' => 'eingabe']);

$teile = (int)($e['teile'] ?? 0);
if (!in_array($teile, TEILE, true)) antwort(400, ['fehler' => 'teile']);
$vorlage = !empty($e['vorlage']);
$inhalt = ['teile' => $teile, 'vorlage' => $vorlage];
// Form der Teile (nur gespeichert, wenn nicht klassisch – so bleiben bestehende Puzzles gleich)
$form = (string)($e['form'] ?? 'klassisch');
if (in_array($form, ['rund', 'eckig', 'schwalbe', 'spitz', 'welle', 'gerade'], true)) $inhalt['form'] = $form;
// Sprache der Puzzle-Seite (nur gespeichert, wenn nicht Deutsch – so bleiben bestehende Puzzles gleich)
$sprache = (string)($e['sprache'] ?? 'de');
if (in_array($sprache, ['en', 'fr', 'it'], true)) $inhalt['sprache'] = $sprache;
try { $ablauf = ablaufVon($e['dauer'] ?? null); } catch (DauerUngueltig $x) { antwort(400, ['fehler' => 'dauer']); }

// das Bild: nur ein echtes JPEG in vernünftiger Grösse
if (!is_string($e['bild'] ?? null) || !preg_match('#^data:image/jpeg;base64,([A-Za-z0-9+/]+={0,2})$#', $e['bild'], $m)) antwort(400, ['fehler' => 'bild']);
$jpg = base64_decode($m[1], true);
unset($e, $m);
if ($jpg === false || $jpg === '') antwort(400, ['fehler' => 'bild']);
if (strlen($jpg) > MAX_BILD) antwort(413, ['fehler' => 'zuGross']);
$info = @getimagesizefromstring($jpg);
if (!$info || ($info[2] ?? 0) !== IMAGETYPE_JPEG) antwort(400, ['fehler' => 'bild']);
$b = (int)$info[0]; $h = (int)$info[1];
if ($b < 40 || $h < 40 || $b > MAX_SEITE || $h > MAX_SEITE) antwort(400, ['fehler' => 'bild']);
$inhalt += ['bild' => sha1($jpg), 'breite' => $b, 'hoehe' => $h];
if (!ordner($ablage) || !ordner($seiten)) antwort(500, ['fehler' => 'speichern']);

$hash = sha1((string)json_encode($inhalt), true);

// ID aus dem Inhalt; ist sie schon für etwas anderes vergeben, die nächsten Zeichen nehmen
for ($k = 0; $k + ID_LAENGE <= strlen($hash); $k++) {
  $id = '';
  for ($i = 0; $i < ID_LAENGE; $i++) $id .= ZEICHEN[ord($hash[$k + $i]) % 32];
  $datei = $ablage . '/' . $id . '.json';
  if (is_file($datei)) {
    $alt = json_decode((string)file_get_contents($datei), true);
    if (is_array($alt) && gleich($alt, $inhalt)) {
      $neu = ablaufMischen($alt['ablauf'] ?? null, $ablauf);   // gleiches Puzzle nochmals: die längere Aufbewahrung gilt
      if ($neu !== ($alt['ablauf'] ?? null) && !ablageSchreiben($datei, $alt, $neu, false)) antwort(500, ['fehler' => 'speichern']);
      if (seite($seiten, $id) && (is_file($seiten . '/' . $id . '/bild.jpg') || bildSpeichern($seiten, $id, $jpg)))
        antwort(200, ['id' => $id, 'ablauf' => $neu]);
      antwort(500, ['fehler' => 'speichern']);
    }
    continue;
  }
  // neues Puzzle: Anzahl begrenzen
  if (!grenzen('puzzle', GRENZEN)) antwort(429, ['fehler' => 'zuViele']);
  if (!ablageSchreiben($datei, $inhalt + ['erstellt' => date('c')], $ablauf, true)) continue;
  if (!seite($seiten, $id) || !bildSpeichern($seiten, $id, $jpg)) { @unlink($datei); antwort(500, ['fehler' => 'speichern']); }
  antwort(200, ['id' => $id, 'ablauf' => $ablauf]);
}
antwort(500, ['fehler' => 'speichern']);

function gleich(array $a, array $b): bool {
  foreach (['teile', 'vorlage', 'form', 'bild'] as $k) if (($a[$k] ?? null) !== ($b[$k] ?? null)) return false;
  return true;
}
/* Kleine Seite P/<ID>/index.php, die die gemeinsame Anzeige lädt (so gelten Änderungen für alle Puzzles) */
function seite(string $seiten, string $id): bool {
  $o = $seiten . '/' . $id;
  if (is_file($o . '/index.php')) return true;
  if (!is_dir($o) && !@mkdir($o, 0755)) return false;
  return @file_put_contents($o . '/index.php', "<?php\n\$puzzleId = '" . $id . "';\nrequire __DIR__ . '/../../api/puzzle-seite.php';\n") !== false;
}
/* Bild neu speichern: mit GD neu kodiert bleibt nur das Bild übrig (keine Zusatzdaten, keine Ortsangaben aus dem Foto) */
function bildSpeichern(string $seiten, string $id, string $jpg): bool {
  if (function_exists('imagecreatefromstring') && function_exists('imagejpeg')) {
    $im = @imagecreatefromstring($jpg);
    if ($im === false) return false;
    ob_start(); $ok = imagejpeg($im, null, 86); $neu = (string)ob_get_clean();
    imagedestroy($im);
    if ($ok && $neu !== '') $jpg = $neu;
  }
  return @file_put_contents($seiten . '/' . $id . '/bild.jpg', $jpg, LOCK_EX) !== false;
}
