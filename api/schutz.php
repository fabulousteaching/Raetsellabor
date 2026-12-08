<?php
/* Rätsellabor – gemeinsamer Schutz der Server-Skripte (digital.php, puzzle.php, botschaft.php, woerter.php, uebersetzen.php
   und die Seiten unter D/, P/, B/). Diese Datei gibt selbst nichts aus.

   herkunftPruefen()             nur Anfragen von dieser Website (Origin bzw. Referer); sonst 403
   grenzen(art, g)               Anzahl begrenzen: pro Stunde und Netz, pro Tag und Netz und pro Tag insgesamt.
                                 Ist das Tageslimit erreicht, dürfen Netze, die heute erst wenige Anfragen hatten, bis zur
                                 harten Grenze weiter (so kann niemand mit vielen Anfragen alle Lehrpersonen aussperren).
                                 Lässt sich ein Zähler nicht schreiben, gilt die Anfrage als zu viel (nie ungezählt durch).
   ablaufVon(dauer)              Aufbewahrung: 7, 30 oder 365 Tage → Zeitpunkt; 0 oder fehlend → null (dauerhaft)
   ablaufMischen(alt, neu)       gleicher Inhalt nochmals gespeichert: die längere Aufbewahrung gilt
   ablageSchreiben(datei, daten) JSON mit «ablauf» zuvorderst (so liest das Aufräumen nur den Anfang der Datei)
   abgelaufen(daten)             true, wenn die Aufbewahrung vorbei ist (oder schon gelöscht wurde)
   ablageAblaufen(datei, seite)  Inhalt und Bild löschen; übrig bleibt nur {"abgelaufen":Zeit,"sprache":…}, damit der Link
                                 «nicht mehr vorhanden» zeigt statt einer leeren Fehlerseite
   aufraeumen()                  höchstens einmal pro Stunde: abgelaufene Rätsel, Puzzles und Botschaften löschen (wie
                                 ablageAblaufen), alte Zähler-Dateien löschen */
declare(strict_types=1);

const DAUERN = [7, 30, 365];   // Tage; 0 = dauerhaft

function datenOrdner(): string { return __DIR__ . '/daten'; }
/* Ordner anlegen; die Ablage ist von aussen gesperrt */
function ordner(string $o): bool {
  if (!is_dir($o) && !@mkdir($o, 0755, true)) return false;
  $schutz = datenOrdner() . '/.htaccess';
  if (is_dir(datenOrdner()) && !is_file($schutz))
    @file_put_contents($schutz, "<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n  Order allow,deny\n  Deny from all\n</IfModule>\n");
  return is_writable($o);
}

function herkunftPruefen(): void {
  $host = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
  $herkunft = (string)($_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? ''));
  $hh = parse_url($herkunft, PHP_URL_HOST); $hp = parse_url($herkunft, PHP_URL_PORT);
  if ($host === '' || strtolower((string)$hh) . ($hp ? ':' . $hp : '') !== $host) antwort(403, ['fehler' => 'herkunft']);
}

/* Netz der Anfrage: IPv4-Adresse, bei IPv6 die ersten 64 Bit (ein Anschluss hat meist ein ganzes /64-Netz) */
function netz(): string {
  $ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');
  if (strpos($ip, ':') !== false) { $b = @inet_pton($ip); if ($b !== false && strlen($b) === 16) return bin2hex(substr($b, 0, 8)); }
  return $ip;
}
function zaehlerLesen(string $datei): ?int {
  if (!is_file($datei)) return 0;
  $s = @file_get_contents($datei);
  return $s === false ? null : (int)$s;
}
function zaehlen(string $datei, int $grenze): bool {
  $f = @fopen($datei, 'c+');
  if (!$f) return false;   // ohne Zähler nicht durchlassen
  if (!flock($f, LOCK_EX)) { fclose($f); return false; }
  $n = (int)stream_get_contents($f);
  $ok = $n < $grenze;
  if ($ok) { ftruncate($f, 0); rewind($f); $ok = fwrite($f, (string)($n + 1)) !== false; fflush($f); }
  flock($f, LOCK_UN); fclose($f);
  return $ok;
}
/* g: stunde (pro Netz), netzTag (pro Netz), tag (insgesamt), hart (insgesamt für Netze mit weniger als «wenige» heute) */
function grenzen(string $art, array $g): bool {
  $o = datenOrdner();
  if (!ordner($o)) return false;
  $n = sha1(__FILE__ . '|' . $art . '|' . netz());
  $tagNetz = $o . '/' . $art . '-netztag-' . sha1($n . '|' . date('Ymd')) . '.txt';
  $heute = zaehlerLesen($tagNetz);
  if ($heute === null) return false;
  $insgesamt = $heute < $g['wenige'] ? $g['hart'] : $g['tag'];
  return zaehlen($o . '/' . $art . '-netz-' . sha1($n . '|' . date('YmdH')) . '.txt', $g['stunde'])
    && zaehlen($tagNetz, $g['netzTag'])
    && zaehlen($o . '/' . $art . '-tag-' . date('Ymd') . '.txt', $insgesamt);
}

/* ---------- Aufbewahrung ---------- */
final class DauerUngueltig extends Exception {}
function ablaufVon($dauer): ?int {
  if ($dauer === null || $dauer === 0 || $dauer === '0') return null;   // fehlt bei älteren Seiten: dauerhaft wie bisher
  if (is_string($dauer) && ctype_digit($dauer)) $dauer = (int)$dauer;
  if (!is_int($dauer) || !in_array($dauer, DAUERN, true)) throw new DauerUngueltig();
  return time() + $dauer * 86400;
}
function ablaufMischen($alt, ?int $neu): ?int {
  if ($neu === null || !is_int($alt)) return null;   // dauerhaft gewinnt (auch ein früher gespeichertes ohne Ablauf)
  return max($alt, $neu);
}
function abgelaufen($daten): bool {
  return is_array($daten) && (isset($daten['abgelaufen']) || (is_int($daten['ablauf'] ?? null) && $daten['ablauf'] < time()));
}
/* JSON mit «ablauf» zuvorderst; neu = nur anlegen, wenn es die Datei noch nicht gibt (sonst false) */
function ablageSchreiben(string $datei, array $daten, ?int $ablauf, bool $neu): bool {
  unset($daten['ablauf']);
  $json = (string)json_encode(($ablauf === null ? [] : ['ablauf' => $ablauf]) + $daten, JSON_UNESCAPED_UNICODE);
  if (!$neu) return @file_put_contents($datei, $json, LOCK_EX) !== false;
  $f = @fopen($datei, 'x');
  if (!$f) return false;
  $ok = fwrite($f, $json) !== false;
  fclose($f);
  if (!$ok) @unlink($datei);
  return $ok;
}
/* Ablauf am Anfang der Datei lesen (ohne die ganze, oft grosse Datei zu laden) */
function ablaufInDatei(string $datei): ?int {
  $f = @fopen($datei, 'r');
  if (!$f) return null;
  $kopf = (string)fread($f, 40);
  fclose($f);
  return preg_match('/^\{"ablauf":(\d+)/', $kopf, $m) ? (int)$m[1] : null;
}

/* ---------- Aufräumen (höchstens einmal pro Stunde) ---------- */
const ABLAGEN = [['digital', 'D'], ['puzzles', 'P'], ['botschaften', 'B']];   // daten/<ordner> und Seiten-Ordner
function aufraeumen(): void {
  $o = datenOrdner();
  $marke = $o . '/aufgeraeumt.txt';
  if (!is_dir($o) || (is_file($marke) && time() - (int)@filemtime($marke) < 3600)) return;
  if (@file_put_contents($marke, date('c')) === false) return;
  @touch($marke);
  $jetzt = time();
  foreach (ABLAGEN as [$ablage, $seiten]) {
    foreach ((array)glob($o . '/' . $ablage . '/*.json') as $datei) {
      $datei = (string)$datei;
      $ablauf = ablaufInDatei($datei);
      if ($ablauf === null || $ablauf >= $jetzt) continue;
      $id = basename($datei, '.json');
      if (!preg_match('/^[A-Z0-9]{4,10}$/', $id)) continue;
      ablageAblaufen($datei, dirname(__DIR__) . '/' . $seiten . '/' . $id);
    }
  }
  // Zähler: nach zwei Tagen nicht mehr nötig
  foreach ((array)glob($o . '/*-{netz,netztag,tag}-*.txt', GLOB_BRACE) as $d)
    if ($jetzt - (int)@filemtime((string)$d) > 2 * 86400) @unlink((string)$d);
}
function ablageAblaufen(string $datei, string $seite): void {
  foreach ((array)glob($seite . '/bild.{png,jpg}', GLOB_BRACE) as $d) @unlink((string)$d);
  $alt = json_decode((string)@file_get_contents($datei), true);
  $rest = ['abgelaufen' => time()];
  if (is_array($alt) && in_array($alt['sprache'] ?? '', ['en', 'fr', 'it'], true)) $rest['sprache'] = $alt['sprache'];
  @file_put_contents($datei, (string)json_encode($rest), LOCK_EX);
}
