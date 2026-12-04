<?php
/* Rätsellabor – «Digital lösen»: Rätsel für Link und QR-Code speichern
   Ein Generator speichert hier ein Rätsel (Bild wie im PDF, Lösungen und Bedienung), ein QR-Code führt direkt dazu:
   …/D/<ID>/ (api/digital-seite.php mit gemeinsam/digital-spiel.js).

   GET  digital.php?status=1   → { bereit }
   POST digital.php            ← { art, sprache, titel, anleitung, aufgabe, bild:'data:image/png;base64,…' (oder jpeg) }
                               → { id }

   aufgabe (alle Teile freiwillig; Masse in Bildpunkten des Bilds):
     stift:bool (frei zeichnen), rotfolie:bool (rote Folie zum Ein- und Ausschalten), erfolg:'Text nach dem Lösen'
     antworten:[{ frage, loesung, art:'text'|'zahl' }]                 Eingabefelder unter dem Bild
     felder:[{ r:[x, y, b, h], l:'A' }]                                 Felder auf dem Bild zum Eintippen
     ausmalen:{ x, y, w, h, zeilen, spalten, soll:'01.…', farben:[…] }  Raster zum Ausmalen (0 weiss, 1–9 Farbe, . nicht)
     markieren:{ x, y, w, h, zeilen, spalten, woerter:[[z1, s1, z2, s2]] }  Wörter im Raster markieren
     weg:{ x, y, w, h, zeilen, spalten, offen:'hex je Feld (1 oben, 2 rechts, 4 unten, 8 links)', start:[z, s], ziel:[z, s] }

   Gespeichert in daten/digital/<ID>.json, das Bild als D/<ID>/bild.png (oder .jpg), mit GD neu gespeichert. Gleicher
   Inhalt ergibt die gleiche ID. Schutz: nur Anfragen von dieser Website, nur echte Bilder, nur bekannte Angaben in
   vernünftiger Grösse, höchstens PRO_STUNDE neue Rätsel pro Stunde und Netz und PRO_TAG insgesamt. */
declare(strict_types=1);
ini_set('display_errors', '0');   // PHP-Hinweise nie auf der Seite zeigen (stehen weiter im Fehlerprotokoll des Servers)

const MAX_EINGABE = 6000000;   // Bytes der ganzen Anfrage
const MAX_BILD = 4200000;      // Bytes des Bildes
const MAX_SEITE = 3200;        // Pixel
const PRO_STUNDE = 40;
const PRO_TAG = 400;
const ZEICHEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // ohne 0/O und 1/I, damit IDs gut lesbar sind

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function antwort(int $status, array $daten): void { http_response_code($status); echo json_encode($daten, JSON_UNESCAPED_UNICODE); exit; }

$ablage = __DIR__ . '/daten/digital';
$seiten = dirname(__DIR__) . '/D';
function ordner(string $o): bool {
  if (!is_dir($o) && !@mkdir($o, 0755, true)) return false;
  $schutz = __DIR__ . '/daten/.htaccess';   // Ablage von aussen sperren (wie in woerter.php)
  if (is_dir(__DIR__ . '/daten') && !is_file($schutz))
    @file_put_contents($schutz, "<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n  Order allow,deny\n  Deny from all\n</IfModule>\n");
  return is_writable($o);
}

$methode = (string)($_SERVER['REQUEST_METHOD'] ?? '');
if ($methode === 'GET') antwort(200, ['bereit' => ordner($ablage) && ordner($seiten)]);
if ($methode !== 'POST') antwort(405, ['fehler' => 'methode']);

// nur von dieser Website
$host = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
$herkunft = (string)($_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? ''));
$hh = parse_url($herkunft, PHP_URL_HOST); $hp = parse_url($herkunft, PHP_URL_PORT);
if ($host === '' || strtolower((string)$hh) . ($hp ? ':' . $hp : '') !== $host) antwort(403, ['fehler' => 'herkunft']);

if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > MAX_EINGABE) antwort(413, ['fehler' => 'zuGross']);
$roh = (string)file_get_contents('php://input', false, null, 0, MAX_EINGABE + 1);
if (strlen($roh) > MAX_EINGABE) antwort(413, ['fehler' => 'zuGross']);
$e = json_decode($roh, true);
unset($roh);
if (!is_array($e)) antwort(400, ['fehler' => 'eingabe']);

/* ---------- Prüfen: nur bekannte Angaben, Texte gekürzt, Zahlen im Rahmen ---------- */
final class Ungueltig extends Exception {}
function text($v, int $max): string {
  if (!is_string($v)) throw new Ungueltig();
  $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v);
  if ($v === null) throw new Ungueltig();
  return preg_match('/^.{0,' . $max . '}/us', $v, $m) ? $m[0] : '';
}
function zahl($v, float $min, float $max): float {
  if (!is_int($v) && !is_float($v)) throw new Ungueltig();
  if (!is_finite((float)$v) || $v < $min || $v > $max) throw new Ungueltig();
  return round((float)$v, 1);
}
function ganz($v, int $min, int $max): int {
  if (!is_int($v) || $v < $min || $v > $max) throw new Ungueltig();
  return $v;
}
function liste($v, int $max): array {
  if (!is_array($v) || count($v) > $max || ($v && array_keys($v) !== range(0, count($v) - 1))) throw new Ungueltig();
  return $v;
}
function farbe($v): string { if (!is_string($v) || !preg_match('/^#[0-9A-Fa-f]{6}$/', $v)) throw new Ungueltig(); return strtoupper($v); }
// Raster: x, y (linke obere Ecke), w, h (Feldgrösse), zeilen, spalten
function raster(array $g, int $maxZ, int $maxS): array {
  return ['x' => zahl($g['x'] ?? null, -100, MAX_SEITE), 'y' => zahl($g['y'] ?? null, -100, MAX_SEITE * 2), 'w' => zahl($g['w'] ?? null, 1, MAX_SEITE),
    'h' => zahl($g['h'] ?? null, 1, MAX_SEITE), 'zeilen' => ganz($g['zeilen'] ?? null, 1, $maxZ), 'spalten' => ganz($g['spalten'] ?? null, 1, $maxS)];
}
function aufgabe($a): array {
  if (!is_array($a)) throw new Ungueltig();
  $o = [];
  if (isset($a['stift'])) $o['stift'] = (bool)$a['stift'];
  if (isset($a['rotfolie'])) $o['rotfolie'] = (bool)$a['rotfolie'];
  if (isset($a['werkzeug']) && in_array($a['werkzeug'], ['stift', 'tippen', 'markieren', 'malen', 'weg', 'hand'], true)) $o['werkzeug'] = $a['werkzeug'];   // womit die Spielseite startet
  if (isset($a['erfolg'])) $o['erfolg'] = text($a['erfolg'], 600);
  if (isset($a['antworten'])) {
    $o['antworten'] = [];
    foreach (liste($a['antworten'], 40) as $x) {
      if (!is_array($x)) throw new Ungueltig();
      $art = (string)($x['art'] ?? 'text');
      $o['antworten'][] = ['frage' => text($x['frage'] ?? '', 160), 'loesung' => text($x['loesung'] ?? '', 300), 'art' => in_array($art, ['text', 'zahl'], true) ? $art : 'text'];
      if (trim(end($o['antworten'])['loesung']) === '') throw new Ungueltig();   // ohne Lösung nie lösbar
    }
  }
  if (isset($a['felder'])) {
    $o['felder'] = [];
    foreach (liste($a['felder'], 2500) as $f) {
      if (!is_array($f)) throw new Ungueltig();
      $r = liste($f['r'] ?? null, 4);
      if (count($r) !== 4) throw new Ungueltig();
      $o['felder'][] = ['r' => [zahl($r[0], -100, MAX_SEITE), zahl($r[1], -100, MAX_SEITE * 2), zahl($r[2], 1, MAX_SEITE), zahl($r[3], 1, MAX_SEITE)], 'l' => text($f['l'] ?? '', 8)];
      if (trim(end($o['felder'])['l']) === '') throw new Ungueltig();
    }
  }
  if (isset($a['ausmalen'])) {
    $g = $a['ausmalen'];
    if (!is_array($g)) throw new Ungueltig();
    $m = raster($g, 200, 200);
    $m['soll'] = text($g['soll'] ?? '', 40000);
    if (strlen($m['soll']) !== $m['zeilen'] * $m['spalten'] || !preg_match('/^[0-9.]*$/', $m['soll'])) throw new Ungueltig();
    $m['farben'] = array_map('farbe', liste($g['farben'] ?? ['#1C2530'], 9));
    $o['ausmalen'] = $m;
  }
  if (isset($a['markieren'])) {
    $g = $a['markieren'];
    if (!is_array($g)) throw new Ungueltig();
    $m = raster($g, 80, 80);
    $m['woerter'] = [];
    foreach (liste($g['woerter'] ?? [], 120) as $w) {
      $w = liste($w, 4);
      if (count($w) !== 4) throw new Ungueltig();
      $m['woerter'][] = [ganz($w[0], 0, $m['zeilen'] - 1), ganz($w[1], 0, $m['spalten'] - 1), ganz($w[2], 0, $m['zeilen'] - 1), ganz($w[3], 0, $m['spalten'] - 1)];
    }
    if (isset($g['buchstaben'])) {   // freiwillig: die Buchstaben des Felds, Zeile für Zeile (ein Zeichen pro Feld)
      $b = text($g['buchstaben'], 6400);
      if (preg_match_all('/./us', $b) !== $m['zeilen'] * $m['spalten']) throw new Ungueltig();
      $m['buchstaben'] = $b;
    }
    $o['markieren'] = $m;
  }
  if (isset($a['weg'])) {
    $g = $a['weg'];
    if (!is_array($g)) throw new Ungueltig();
    $m = raster($g, 150, 150);
    $m['offen'] = text($g['offen'] ?? '', 30000);
    if (strlen($m['offen']) !== $m['zeilen'] * $m['spalten'] || !preg_match('/^[0-9a-f]*$/', $m['offen'])) throw new Ungueltig();
    foreach (['start', 'ziel'] as $k) {
      $p = liste($g[$k] ?? null, 2);
      if (count($p) !== 2) throw new Ungueltig();
      $m[$k] = [ganz($p[0], 0, $m['zeilen'] - 1), ganz($p[1], 0, $m['spalten'] - 1)];
    }
    $o['weg'] = $m;
  }
  if (!isset($o['antworten']) && !isset($o['felder']) && !isset($o['ausmalen']) && !isset($o['markieren']) && !isset($o['weg'])) throw new Ungueltig();
  return $o;
}
try {
  $art = (string)($e['art'] ?? '');
  if (!preg_match('/^[a-z-]{1,30}$/', $art)) throw new Ungueltig();
  $sprache = (string)($e['sprache'] ?? 'de');
  $inhalt = ['art' => $art, 'titel' => text($e['titel'] ?? '', 100), 'anleitung' => text($e['anleitung'] ?? '', 1500), 'aufgabe' => aufgabe($e['aufgabe'] ?? null)];
  if (in_array($sprache, ['en', 'fr', 'it'], true)) $inhalt['sprache'] = $sprache;
} catch (Ungueltig $x) { antwort(400, ['fehler' => 'aufgabe']); }
if (strlen((string)json_encode($inhalt)) > 400000) antwort(413, ['fehler' => 'zuGross']);

// das Bild: nur ein echtes PNG oder JPEG in vernünftiger Grösse
if (!is_string($e['bild'] ?? null) || !preg_match('#^data:image/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$#', $e['bild'], $m)) antwort(400, ['fehler' => 'bild']);
$roh = base64_decode($m[2], true);
unset($e);
if ($roh === false || $roh === '') antwort(400, ['fehler' => 'bild']);
if (strlen($roh) > MAX_BILD) antwort(413, ['fehler' => 'zuGross']);
$info = @getimagesizefromstring($roh);
$typ = (int)($info[2] ?? 0);
if (!$info || !in_array($typ, [IMAGETYPE_PNG, IMAGETYPE_JPEG], true)) antwort(400, ['fehler' => 'bild']);
$b = (int)$info[0]; $h = (int)$info[1];
if ($b < 40 || $h < 40 || $b > MAX_SEITE || $h > MAX_SEITE * 2) antwort(400, ['fehler' => 'bild']);
$endung = $typ === IMAGETYPE_PNG ? 'png' : 'jpg';
$inhalt += ['bild' => sha1($roh), 'endung' => $endung, 'breite' => $b, 'hoehe' => $h];
if (!ordner($ablage) || !ordner($seiten)) antwort(500, ['fehler' => 'speichern']);

$hash = sha1((string)json_encode($inhalt), true);
for ($k = 0; $k <= 15; $k++) {
  $id = '';
  for ($i = 0; $i < 5; $i++) $id .= ZEICHEN[ord($hash[$k + $i]) % 32];
  $datei = $ablage . '/' . $id . '.json';
  if (is_file($datei)) {
    $alt = json_decode((string)file_get_contents($datei), true);
    if (is_array($alt)) { unset($alt['erstellt']); }
    if (is_array($alt) && json_encode($alt) === json_encode($inhalt)) {
      if (seite($seiten, $id) && (is_file($seiten . '/' . $id . '/bild.' . $endung) || bildSpeichern($seiten, $id, $roh, $endung))) antwort(200, ['id' => $id]);
      antwort(500, ['fehler' => 'speichern']);
    }
    continue;
  }
  $zaehler = __DIR__ . '/daten';
  if (!zaehlen($zaehler . '/digital-netz-' . sha1(__FILE__ . '|' . ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . date('YmdH')) . '.txt', PRO_STUNDE)
      || !zaehlen($zaehler . '/digital-tag-' . date('Ymd') . '.txt', PRO_TAG)) antwort(429, ['fehler' => 'zuViele']);
  $f = @fopen($datei, 'x');
  if (!$f) continue;
  fwrite($f, (string)json_encode($inhalt + ['erstellt' => date('c')], JSON_UNESCAPED_UNICODE));
  fclose($f);
  if (!seite($seiten, $id) || !bildSpeichern($seiten, $id, $roh, $endung)) { @unlink($datei); antwort(500, ['fehler' => 'speichern']); }
  antwort(200, ['id' => $id]);
}
antwort(500, ['fehler' => 'speichern']);

/* Kleine Seite D/<ID>/index.php, die die gemeinsame Spielseite lädt (so gelten Änderungen für alle Rätsel) */
function seite(string $seiten, string $id): bool {
  $o = $seiten . '/' . $id;
  if (is_file($o . '/index.php')) return true;
  if (!is_dir($o) && !@mkdir($o, 0755)) return false;
  return @file_put_contents($o . '/index.php', "<?php\n\$digitalId = '" . $id . "';\nrequire __DIR__ . '/../../api/digital-seite.php';\n") !== false;
}
/* Bild neu speichern: mit GD neu kodiert bleibt nur das Bild übrig (keine Zusatzdaten) */
function bildSpeichern(string $seiten, string $id, string $roh, string $endung): bool {
  if (function_exists('imagecreatefromstring')) {
    $im = @imagecreatefromstring($roh);
    if ($im === false) return false;
    ob_start();
    $ok = $endung === 'png' ? imagepng($im, null, 6) : imagejpeg($im, null, 90);
    $neu = (string)ob_get_clean();
    imagedestroy($im);
    if ($ok && $neu !== '') $roh = $neu;
  }
  return @file_put_contents($seiten . '/' . $id . '/bild.' . $endung, $roh, LOCK_EX) !== false;
}
function zaehlen(string $datei, int $grenze): bool {
  $f = @fopen($datei, 'c+');
  if (!$f) return true;
  flock($f, LOCK_EX);
  $n = (int)stream_get_contents($f);
  $ok = $n < $grenze;
  if ($ok) { ftruncate($f, 0); rewind($f); fwrite($f, (string)($n + 1)); fflush($f); }
  flock($f, LOCK_UN); fclose($f);
  return $ok;
}
