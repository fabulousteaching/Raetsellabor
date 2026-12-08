<?php
/* Rätsellabor – Spielseite «Digital lösen» (wird von D/<ID>/index.php geladen; dorthin führen Link und QR-Code aus den Generatoren)
   Das Rätsel ist ein Bild (wie im PDF); die Bedienung darüber steckt in gemeinsam/digital-spiel.js. */
declare(strict_types=1);
ini_set('display_errors', '0');   // PHP-Hinweise nie auf der Seite zeigen (stehen weiter im Fehlerprotokoll des Servers)
require __DIR__ . '/schutz.php';
$id = isset($digitalId) ? (string)$digitalId : '';
$p = null; $weg = false;
if (preg_match('/^[A-Z2-9]{5}$/', $id)) {
  $f = __DIR__ . '/daten/digital/' . $id . '.json';
  if (is_file($f)) $p = json_decode((string)file_get_contents($f), true);
  if (abgelaufen($p)) {   // Aufbewahrung vorbei: «nicht mehr vorhanden», Inhalt und Bild löschen
    if (!isset($p['abgelaufen'])) ablageAblaufen($f, dirname(__DIR__) . '/D/' . $id);
    $weg = (string)($p['sprache'] ?? 'de'); $p = null;
  }
}
aufraeumen();
// Pfad der Website (meist «/»): aus /D/<ID>/index.php zwei Ordner nach oben
$basis = rtrim(str_replace('\\', '/', dirname((string)($_SERVER['SCRIPT_NAME'] ?? '/D/X/index.php'), 3)), '/') . '/';
$spiel = __DIR__ . '/../gemeinsam/digital-spiel.js';
$daten = null;
if (is_array($p) && isset($p['bild'], $p['aufgabe']) && is_array($p['aufgabe'])) {
  $endung = ($p['endung'] ?? '') === 'jpg' ? 'jpg' : 'png';
  if (is_file(dirname(__DIR__) . '/D/' . $id . '/bild.' . $endung))
    $daten = ['id' => $id, 'bild' => $basis . 'D/' . $id . '/bild.' . $endung . '?v=' . substr((string)$p['bild'], 0, 8),
      'b' => max(1, (int)($p['breite'] ?? 1)), 'h' => max(1, (int)($p['hoehe'] ?? 1)), 'aufgabe' => $p['aufgabe']];
}
if (!is_array($daten)) $p = null;
header('Content-Type: text/html; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'none'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'");
if (!is_array($p)) http_response_code($weg !== false ? 410 : 404);
function h(string $s): string { return htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); }
/* Sprache: wie im Generator beim Speichern gewählt; fehlt das Rätsel, die Sprache des Browsers */
$sprache = is_array($p) ? (string)($p['sprache'] ?? 'de') : ($weg !== false ? $weg : strtolower(substr((string)($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? 'de'), 0, 2)));
if (!in_array($sprache, ['de', 'en', 'fr', 'it'], true)) $sprache = 'de';
$TEXTE = [
  'nicht'      => ['Rätsel nicht gefunden', 'Puzzle not found', 'Énigme introuvable', 'Enigma non trovato'],
  'raetsel'    => ['Rätsel', 'Puzzle', 'Énigme', 'Enigma'],
  'gibtsnicht' => ['Dieses Rätsel gibt es nicht', 'This puzzle does not exist', 'Cette énigme n’existe pas', 'Questo enigma non esiste'],
  'weg'        => ['Dieses Rätsel ist nicht mehr vorhanden', 'This puzzle is no longer available', 'Cette énigme n’est plus disponible', 'Questo enigma non è più disponibile'],
  'wegText'    => ['Es war nur für eine bestimmte Zeit gespeichert.', 'It was only saved for a limited time.', 'Elle n’était enregistrée que pour une durée limitée.', 'Era salvato solo per un periodo limitato.'],
  'pruefenLink' => ['Prüfe den Link oder scanne den QR-Code nochmals.', 'Check the link or scan the QR code again.', 'Vérifie le lien ou scanne à nouveau le code QR.', 'Controlla il link o scansiona di nuovo il codice QR.'],
  'labor'      => ['Zum Rätsellabor', 'To Rätsellabor', 'Vers Rätsellabor', 'Vai al Rätsellabor'],
  'neu'        => ['Von vorn', 'Start over', 'Recommencer', 'Ricomincia'],
  'neuFrage'   => ['Alles löschen und von vorn beginnen?', 'Delete everything and start over?', 'Tout effacer et recommencer ?', 'Cancellare tutto e ricominciare?'],
  'pruefen'    => ['Prüfen', 'Check', 'Vérifier', 'Controlla'],
  'geschafft'  => ['Geschafft!', 'Done!', 'Bravo !', 'Ce l’hai fatta!'],
  'geloest'    => ['Du hast das Rätsel gelöst.', 'You solved the puzzle.', 'Tu as résolu l’énigme.', 'Hai risolto l’enigma.'],
  'weiter'     => ['Weiter anschauen', 'Keep looking', 'Continuer à regarder', 'Continua a guardare'],
  'loesung'    => ['Lösung', 'Answer', 'Solution', 'Soluzione'],
  'feld'       => ['Feld {n}', 'Box {n}', 'Case {n}', 'Casella {n}'],
  'felder'     => ['{a} von {b} Feldern ausgefüllt', '{a} of {b} boxes filled in', '{a} cases remplies sur {b}', '{a} caselle su {b} compilate'],
  'felder1'    => ['{a} von {b} Feld ausgefüllt', '{a} of {b} box filled in', '{a} case remplie sur {b}', '{a} casella su {b} compilata'],
  'felderFalsch1' => ['{n} Feld stimmt noch nicht (rot).', '{n} box is not right yet (red).', '{n} case n’est pas encore juste (en rouge).', '{n} casella non è ancora giusta (in rosso).'],
  'felderFalsch' => ['{n} Felder stimmen noch nicht (rot).', '{n} boxes are not right yet (red).', '{n} cases ne sont pas encore justes (en rouge).', '{n} caselle non sono ancora giuste (in rosso).'],
  'nochNicht'  => ['Noch nicht ganz – versuch es weiter!', 'Not quite yet – keep trying!', 'Pas encore tout à fait – continue !', 'Non ancora del tutto – continua a provare!'],
  'woerter1'   => ['{a} von {b} Wort gefunden', '{a} of {b} word found', '{a} mot trouvé sur {b}', '{a} parola su {b} trovata'],
  'woerter'    => ['{a} von {b} Wörtern gefunden', '{a} of {b} words found', '{a} mots trouvés sur {b}', '{a} parole su {b} trovate'],
  'zielErreicht' => ['Ziel erreicht', 'Goal reached', 'Arrivée atteinte', 'Arrivo raggiunto'],
  'wzWeg'      => ['Weg', 'Path', 'Chemin', 'Percorso'],
  'wzMarkieren' => ['Markieren', 'Mark', 'Surligner', 'Evidenzia'],
  'wzMalen'    => ['Malen', 'Colour', 'Colorier', 'Colora'],
  'wzTippen'   => ['Schreiben', 'Type', 'Écrire', 'Scrivi'],
  'wzStift'    => ['Stift', 'Pen', 'Crayon', 'Matita'],
  'wzRadierer' => ['Radierer', 'Eraser', 'Gomme', 'Gomma'],
  'wzHand'     => ['Bewegen', 'Move', 'Déplacer', 'Sposta'],
  'wzRot'      => ['Rote Folie', 'Red film', 'Film rouge', 'Filtro rosso'],
  'leer'       => ['Als leer markieren (✕)', 'Mark as empty (✕)', 'Marquer comme vide (✕)', 'Segna come vuota (✕)'],
  'farbe'      => ['Farbe', 'Colour', 'Couleur', 'Colore'],
  'zurueck'    => ['Rückgängig', 'Undo', 'Annuler', 'Annulla'],
  'bildFehlt'  => ['Das Bild konnte nicht geladen werden. Lade die Seite neu.', 'The picture could not be loaded. Reload the page.', 'L’image n’a pas pu être chargée. Recharge la page.', 'Non è stato possibile caricare l’immagine. Ricarica la pagina.'],
  'tipp'       => ['Tipp: Mit zwei Fingern vergrösserst du das Rätsel.', 'Tip: use two fingers to zoom in.', 'Astuce : agrandis l’énigme avec deux doigts.', 'Consiglio: con due dita ingrandisci l’enigma.'],
];
function t(string $k): string { global $TEXTE, $sprache; return $TEXTE[$k][['de' => 0, 'en' => 1, 'fr' => 2, 'it' => 3][$sprache]]; }
$titel = is_array($p) ? trim((string)($p['titel'] ?? '')) : '';
$anleitung = is_array($p) ? trim((string)($p['anleitung'] ?? '')) : '';
$J = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE;
?><!DOCTYPE html>
<html lang="<?= h($sprache) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#F4F7F9">
<title><?= is_array($p) ? h($titel !== '' ? $titel : t('raetsel')) : h(t($weg !== false ? 'weg' : 'nicht')) ?></title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Inter:wght@400;600&display=swap">
<style>
  :root{--bg:#F4F7F9;--karte:#fff;--text:#1C2530;--muted:#6B7280;--linie:#E1E6EA;--blau:#0075BA;--blau-dunkel:#005A90;--blau-soft:#E8F3FA;--blau-linie:#B5D8EE;--gruen:#1A9A55;--rot:#E5484D;color-scheme:light}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--text);font:16px/1.5 Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-text-size-adjust:100%}
  .seite{max-width:980px;margin:0 auto;padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(24px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left))}
  header{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;margin:0 0 10px}
  h1{font-family:Fredoka,Inter,sans-serif;font-weight:600;font-size:1.45rem;line-height:1.15;margin:0;margin-right:auto}
  .anleitung{margin:0 0 12px;white-space:pre-line;color:#33414F}
  button{font:inherit;font-weight:600;font-size:.9rem;border:1px solid #D5DCE2;border-radius:10px;padding:7px 13px;background:#fff;color:var(--text);cursor:pointer;touch-action:manipulation}
  button:hover{background:#F8FAFC}
  button:focus-visible,input:focus-visible{outline:2px solid var(--blau);outline-offset:2px}
  button.haupt{background:var(--blau);border-color:var(--blau);color:#fff}
  button.haupt:hover{background:var(--blau-dunkel)}
  [hidden]{display:none!important}
  /* Werkzeuge */
  .leiste{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px;margin:0 0 10px;background:rgba(255,255,255,.94);backdrop-filter:blur(6px);border:1px solid var(--linie);border-radius:14px;box-shadow:0 4px 14px rgba(16,24,40,.06)}
  .wz{display:inline-flex;align-items:center;gap:6px;padding:6px 11px}
  .wz span{font-size:1.1rem;line-height:1}
  .wz small{font-size:.85rem;font-weight:600}
  .wz.klein{padding:6px 10px}
  .wz[aria-pressed="true"]{background:var(--blau-soft);border-color:var(--blau-linie);color:var(--blau-dunkel)}
  .farben{display:inline-flex;gap:6px;margin-left:4px}
  .farbe{width:30px;height:30px;padding:0;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px #C9D2DA}
  .farbe[aria-pressed="true"]{box-shadow:0 0 0 2px var(--text)}
  .farbe.kreuz{background:#fff;color:#5B6573;font-weight:700;font-size:1rem;line-height:1}
  .geschafft .erfolg a{color:var(--blau-dunkel);word-break:break-all}
  /* Rätsel */
  .flaeche{position:relative;width:100%;background:#fff;border-radius:6px;box-shadow:0 8px 28px rgba(16,24,40,.12);overflow:hidden;user-select:none;-webkit-user-select:none}
  .flaeche img{display:block;width:100%;height:100%;pointer-events:none;-webkit-touch-callout:none}
  .ebene{position:absolute;left:0;top:0;pointer-events:none}
  .ebene.spur{mix-blend-mode:multiply}
  .rotfolie{position:absolute;inset:0;background:#E5262B;mix-blend-mode:multiply;pointer-events:none}
  .fang{position:absolute;inset:0;touch-action:none;touch-action:pinch-zoom;cursor:crosshair}   /* ohne pinch-zoom (ältere Safari): wenigstens zeichnen statt scrollen */
  .mit-radierer .fang{cursor:cell}
  .felder{position:absolute;inset:0;pointer-events:none}
  .feld{position:absolute;pointer-events:auto;margin:0;padding:0;border:0;border-radius:2px;background:transparent;text-align:center;font-family:Fredoka,Inter,sans-serif;font-weight:600;color:var(--blau-dunkel);caret-color:var(--blau);text-transform:uppercase;outline-offset:-2px;-webkit-appearance:none;appearance:none}
  .feld:focus{background:rgba(255,214,0,.38);outline:2px solid var(--blau)}
  .feld.im-wort{background:rgba(0,117,186,.1)}
  .feld.im-wort:focus{background:rgba(255,214,0,.45)}
  .feld.falsch{background:rgba(229,72,77,.22);color:#B4232A}
  .feld.richtig{color:var(--gruen)}
  .status{min-height:1.5em;margin:10px 2px 0;font-weight:600;color:var(--muted);font-variant-numeric:tabular-nums}
  .status.hinweis{color:#B4232A}
  .tipp{margin:4px 2px 0;font-size:.85rem;color:var(--muted)}
  @media (hover:hover) and (pointer:fine){.tipp{display:none}}
  /* Antworten */
  .antworten{display:grid;gap:10px;margin:14px 0 0}
  .antwort{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:center;background:#fff;border:1px solid var(--linie);border-radius:12px;padding:10px 12px}
  .antwort .frage{grid-column:1 / -1;font-weight:600}
  .antwort input{width:100%;font:inherit;font-size:1.05rem;padding:8px 10px;border:1px solid #C9D2DA;border-radius:9px}
  .antwort .mark{font-size:1.3rem;font-weight:700;min-width:1.2em;text-align:center}
  .antwort.richtig{border-color:#9AD8B4;background:#F1FBF5}
  .antwort.richtig .mark{color:var(--gruen)}
  .antwort.falsch{border-color:#F2B8BA;background:#FFF5F5}
  .antwort.falsch .mark{color:#B4232A}
  .unten{display:flex;justify-content:flex-end;margin:12px 0 0}
  /* Geschafft */
  .geschafft{position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:8;width:min(520px,calc(100% - 24px));background:#fff;border-radius:18px;padding:16px 20px;box-shadow:0 14px 40px rgba(16,24,40,.28);text-align:center}
  .geschafft h2{font-family:Fredoka,Inter,sans-serif;font-size:1.6rem;margin:0}
  .geschafft p{margin:6px 0 0}
  .geschafft .erfolg{white-space:pre-line;font-weight:600}
  .geschafft .erfolg:empty{display:none}
  .geschafft button{margin-top:12px}
  .konfetti{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:9}
  .konfetti i{position:absolute;top:-20px;width:10px;height:14px;border-radius:2px;opacity:.9;animation:fallen 3.2s linear forwards}
  @keyframes fallen{to{transform:translateY(110vh) rotate(540deg)}}
  @media (max-width:560px){ h1{font-size:1.2rem} .wz small{display:none} .wz{padding:7px 10px} .wz span{font-size:1.25rem} }
  @media (prefers-reduced-motion: reduce){.konfetti{display:none}}
  @media print{ .leiste,.unten,header button,.status,.tipp,.geschafft{display:none!important} .flaeche{box-shadow:none} body{background:#fff} }
  /* nicht gefunden */
  .fehlt{min-height:100vh;display:grid;place-items:center;padding:28px 18px;text-align:center}
  .fehlt main{width:min(560px,100%);background:var(--karte);border-radius:22px;padding:clamp(26px,6vw,44px);border-top:8px solid var(--blau);box-shadow:0 18px 50px rgba(16,24,40,.12)}
  .fehlt .symbol{font-size:4rem;line-height:1;margin:0 0 10px}
  .fehlt h1{font-size:clamp(1.5rem,5vw,2rem);margin:0 0 10px}
  .fehlt a{color:var(--blau-dunkel);font-weight:600;text-decoration:none}
</style>
</head>
<body>
<?php if (is_array($daten)): ?>
<div class="seite" id="wurzel">
  <header>
    <h1><?= h($titel !== '' ? $titel : t('raetsel')) ?></h1>
    <button type="button" id="neu"><?= h(t('neu')) ?></button>
  </header>
<?php if ($anleitung !== ''): ?>
  <p class="anleitung"><?= h($anleitung) ?></p>
<?php endif; ?>
  <div class="leiste" id="leiste" role="toolbar"></div>
  <div class="flaeche" id="flaeche"><img id="bildEl" src="<?= h($daten['bild']) ?>" alt="<?= h($titel !== '' ? $titel : t('raetsel')) ?>" draggable="false"></div>
  <p class="status" id="status" aria-live="polite"></p>
  <p class="tipp"><?= h(t('tipp')) ?></p>
  <div class="antworten" id="antworten"></div>
  <div class="unten"><button type="button" class="haupt" id="pruefen" hidden><?= h(t('pruefen')) ?></button></div>
  <div class="geschafft" id="geschafft" role="status" hidden>
    <h2>🎉 <?= h(t('geschafft')) ?></h2>
    <p><?= h(t('geloest')) ?></p>
    <p class="erfolg"></p>
    <button type="button" class="haupt" id="weiter"><?= h(t('weiter')) ?></button>
  </div>
</div>
<script src="<?= h($basis . 'gemeinsam/emoji.js?v=' . (is_file(__DIR__ . '/../gemeinsam/emoji.js') ? filemtime(__DIR__ . '/../gemeinsam/emoji.js') : 0)) ?>"></script>
<script src="<?= h($basis . 'gemeinsam/digital-spiel.js?v=' . (is_file($spiel) ? filemtime($spiel) : 0)) ?>"></script>
<script>
DigitalSpiel.starte(document.getElementById('wurzel'), <?= json_encode($daten, $J) ?>, <?= json_encode(array_map(function($k){ return t($k); }, array_combine(array_keys($TEXTE), array_keys($TEXTE))), $J) ?>);
</script>
<?php else: ?>
<div class="fehlt"><main>
  <p class="symbol" aria-hidden="true"><?= $weg !== false ? '⌛' : '🔍' ?></p>
  <h1><?= h(t($weg !== false ? 'weg' : 'gibtsnicht')) ?></h1>
  <p><?= h(t($weg !== false ? 'wegText' : 'pruefenLink')) ?></p>
  <p><a href="<?= h($basis) ?>"><?= h(t('labor')) ?></a></p>
</main></div>
<script src="<?= h($basis . 'gemeinsam/emoji.js?v=' . (is_file(__DIR__ . '/../gemeinsam/emoji.js') ? filemtime(__DIR__ . '/../gemeinsam/emoji.js') : 0)) ?>"></script>
<?php endif; ?>
</body>
</html>
