<?php
/* Rätsellabor – Puzzle-Seite (wird von P/<ID>/index.php geladen; dorthin führt der QR-Code aus dem Generator «Puzzle»)
   Das Spiel selbst ist dasselbe wie im Generator: raetsel/puzzle/puzzle-spiel.js */
declare(strict_types=1);
ini_set('display_errors', '0');   // PHP-Hinweise nie auf der Seite zeigen (stehen weiter im Fehlerprotokoll des Servers)
require __DIR__ . '/schutz.php';
$id = isset($puzzleId) ? (string)$puzzleId : '';
$p = null; $weg = false;
if (preg_match('/^[A-Z0-9]{4}(?:[A-Z0-9]{4})?$/', $id)) {   // früher 4, neu 8 Zeichen
  $f = __DIR__ . '/daten/puzzles/' . $id . '.json';
  if (is_file($f)) $p = json_decode((string)file_get_contents($f), true);
  if (abgelaufen($p)) {   // Aufbewahrung vorbei: «nicht mehr vorhanden», Daten und Foto löschen
    if (!isset($p['abgelaufen'])) ablageAblaufen($f, dirname(__DIR__) . '/P/' . $id);
    $weg = (string)($p['sprache'] ?? 'de'); $p = null;
  }
}
aufraeumen();
// Pfad der Website (meist «/»): aus /P/<ID>/index.php zwei Ordner nach oben
$basis = rtrim(str_replace('\\', '/', dirname((string)($_SERVER['SCRIPT_NAME'] ?? '/P/X/index.php'), 3)), '/') . '/';
$spiel = __DIR__ . '/../raetsel/puzzle/puzzle-spiel.js';
$daten = null;
if (is_array($p) && isset($p['bild']) && is_file(dirname(__DIR__) . '/P/' . $id . '/bild.jpg'))
  $daten = ['teile' => (int)($p['teile'] ?? 24), 'vorlage' => !empty($p['vorlage']), 'form' => (string)($p['form'] ?? 'klassisch'), 'bild' => $basis . 'P/' . $id . '/bild.jpg?v=' . substr((string)$p['bild'], 0, 8)];
else $p = null;
header('Content-Type: text/html; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
if (!is_array($p)) http_response_code($weg !== false ? 410 : 404);
function h(string $s): string { return htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); }
/* Sprache: wie im Generator beim Speichern gewählt; fehlt das Puzzle, die Sprache des Browsers */
$sprache = is_array($p) ? (string)($p['sprache'] ?? 'de') : ($weg !== false ? $weg : strtolower(substr((string)($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? 'de'), 0, 2)));
if (!in_array($sprache, ['de', 'en', 'fr', 'it'], true)) $sprache = 'de';
$TEXTE = [
  'nicht'   => ['Puzzle nicht gefunden', 'Puzzle not found', 'Puzzle introuvable', 'Puzzle non trovato'],
  'mischen' => ['Neu mischen', 'Shuffle again', 'Mélanger à nouveau', 'Rimescola'],
  'voll'    => ['Vollbild', 'Full screen', 'Plein écran', 'Schermo intero'],
  'laden'   => ['Das Puzzle wird geladen …', 'Loading the jigsaw …', 'Chargement du puzzle …', 'Caricamento del puzzle …'],
  'gibtsnicht' => ['Dieses Puzzle gibt es nicht', 'This jigsaw does not exist', 'Ce puzzle n’existe pas', 'Questo puzzle non esiste'],
  'weg'     => ['Dieses Puzzle ist nicht mehr vorhanden', 'This jigsaw is no longer available', 'Ce puzzle n’est plus disponible', 'Questo puzzle non è più disponibile'],
  'wegText' => ['Es war nur für eine bestimmte Zeit gespeichert.', 'It was only saved for a limited time.', 'Il n’était enregistré que pour une durée limitée.', 'Era salvato solo per un periodo limitato.'],
  'pruefen' => ['Prüfe den Link oder scanne den QR-Code nochmals.', 'Check the link or scan the QR code again.', 'Vérifie le lien ou scanne à nouveau le code QR.', 'Controlla il link o scansiona di nuovo il codice QR.'],
  'labor'   => ['Zum Rätsellabor', 'To Rätsellabor', 'Vers Rätsellabor', 'Vai al Rätsellabor'],
  'teile'   => ['{a} von {b} Teilen', '{a} of {b} pieces', '{a} pièces sur {b}', '{a} pezzi su {b}'],
  'geschafft' => ['Geschafft!', 'Done!', 'Bravo !', 'Ce l’hai fatta!'],
  'minuten' => ['In {z} Minuten.', 'In {z} minutes.', 'En {z} minutes.', 'In {z} minuti.'],
  'nochmals' => ['Nochmals', 'Again', 'Encore', 'Ancora'],
  'bild'    => ['Das Bild konnte nicht geladen werden. Lade die Seite neu.', 'The picture could not be loaded. Reload the page.', 'L’image n’a pas pu être chargée. Recharge la page.', 'Non è stato possibile caricare l’immagine. Ricarica la pagina.'],
];
function t(string $k): string { global $TEXTE, $sprache; return $TEXTE[$k][['de' => 0, 'en' => 1, 'fr' => 2, 'it' => 3][$sprache]]; }
?><!DOCTYPE html>
<html lang="<?= h($sprache) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#F4F7F9">
<title><?= is_array($p) ? 'Puzzle' : h(t($weg !== false ? 'weg' : 'nicht')) ?></title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Inter:wght@400;600&display=swap">
<style>
  :root{--bg:#F4F7F9;--karte:#fff;--text:#1C2530;--muted:#6B7280;--linie:#E1E6EA;--orange:#0075BA;--orange-dunkel:#005A90;--orange-soft:#E8F3FA;--orange-linie:#B5D8EE;--orange-text:#005A90;color-scheme:light}
  *{box-sizing:border-box}
  html,body{height:100%}
  body{margin:0;background:var(--bg);color:var(--text);font:16px/1.5 Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;overscroll-behavior:none;overflow:hidden}
  .seite{display:flex;flex-direction:column;height:100vh;height:100dvh;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
  header{display:flex;align-items:center;flex-wrap:wrap;gap:8px 10px;padding:10px 14px;background:var(--karte);border-bottom:1px solid var(--linie)}
  h1{font-family:Fredoka,Inter,sans-serif;font-weight:600;font-size:1.35rem;line-height:1.1;margin:0 6px 0 0}
  .status{font-weight:600;color:var(--muted);font-size:.92rem;font-variant-numeric:tabular-nums;margin-right:auto}
  button{font:inherit;font-weight:600;font-size:.9rem;border:1px solid #D9CFC5;border-radius:9px;padding:7px 13px;background:#fff;color:var(--text);cursor:pointer;touch-action:manipulation}
  button:hover{background:#F8FAFC}
  button[aria-pressed="true"]{background:var(--orange-soft);border-color:var(--orange-linie);color:var(--orange-text)}
  button.haupt{background:var(--orange);border-color:var(--orange);color:#1C2530}
  button.haupt:hover{background:var(--orange-dunkel)}
  button:focus-visible{outline:2px solid var(--orange-text);outline-offset:2px}
  .spiel{position:relative;flex:1;min-height:0;overflow:hidden;background:radial-gradient(circle at 30% 20%,#EEF2F6,#DCE3EA)}
  .geschafft{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);z-index:3;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:12px;
    max-width:calc(100% - 24px);background:#fff;border-radius:16px;padding:12px 18px;box-shadow:0 10px 30px rgba(16,24,40,.25);font-size:1.1rem}
  .geschafft p{margin:0}
  [hidden]{display:none!important}
  .laden{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-weight:600}
  .konfetti{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:4}
  .konfetti i{position:absolute;top:-20px;width:10px;height:14px;border-radius:2px;opacity:.9;animation:fallen 3.2s linear forwards}
  @keyframes fallen{to{transform:translateY(110vh) rotate(540deg)}}
  @media (max-width:520px){ h1{font-size:1.15rem} button{padding:6px 10px;font-size:.84rem} }
  @media (prefers-reduced-motion: reduce){.konfetti{display:none}}
  /* nicht gefunden */
  .fehlt{min-height:100vh;display:grid;place-items:center;padding:28px 18px;text-align:center}
  .fehlt main{width:min(560px,100%);background:var(--karte);border-radius:22px;padding:clamp(26px,6vw,44px);border-top:8px solid var(--orange);box-shadow:0 18px 50px rgba(16,24,40,.12)}
  .fehlt .symbol{font-size:4rem;line-height:1;margin:0 0 10px}
  .fehlt h1{font-size:clamp(1.5rem,5vw,2rem);margin:0 0 10px}
  .fehlt a{color:var(--orange-text);font-weight:600;text-decoration:none}
</style>
</head>
<body>
<?php if (is_array($daten)): ?>
<div class="seite">
  <header>
    <h1>Puzzle</h1>
    <span class="status" id="status" aria-live="polite"></span>
    <button type="button" id="mischen"><?= h(t('mischen')) ?></button>
    <button type="button" id="voll"><?= h(t('voll')) ?></button>
  </header>
  <div class="spiel" id="spiel">
    <p class="laden" id="laden"><?= h(t('laden')) ?></p>
    <div class="geschafft" id="geschafft" hidden></div>
  </div>
</div>
<script src="<?= h($basis . 'gemeinsam/emoji.js?v=' . (is_file(__DIR__ . '/../gemeinsam/emoji.js') ? filemtime(__DIR__ . '/../gemeinsam/emoji.js') : 0)) ?>"></script>
<script src="<?= h($basis . 'raetsel/puzzle/puzzle-spiel.js?v=' . (is_file($spiel) ? filemtime($spiel) : 0)) ?>"></script>
<script>
(function(){
  'use strict';
  var P = <?= json_encode($daten, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES) ?>;
  var T = <?= json_encode(array_map(function($k){ return t($k); }, array_combine(array_keys($TEXTE), array_keys($TEXTE))), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE) ?>;
  var $ = function(i){ return document.getElementById(i); }, spiel = null;
  function zeit(s){ return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function konfetti(){
    var k = document.createElement('div'), f = ['#0075BA', '#FAD852', '#68D77E', '#63C2EA', '#EC4157', '#1A8FD6'];
    k.className = 'konfetti'; k.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 34; i++){ var e = document.createElement('i'); e.style.cssText = 'left:' + (i * 37 % 100) + '%;background:' + f[i % 6] + ';animation-delay:' + (i * 0.13 % 1.6).toFixed(2) + 's;animation-duration:' + (2.6 + i % 5 * 0.3).toFixed(1) + 's'; k.appendChild(e); }
    document.body.appendChild(k); setTimeout(function(){ k.remove(); }, 5200);
  }
  function los(bild){
    $('laden').remove();
    spiel = PuzzleSpiel.starte($('spiel'), { bild:bild, teile:P.teile, vorlage:P.vorlage, form:P.form,
      status:function(s){ $('status').textContent = T.teile.replace('{a}', s.fest).replace('{b}', s.alle) + ' · ' + zeit(s.sekunden); },
      fertig:function(sek){
        var g = $('geschafft');
        g.innerHTML = '<p>🎉 <b>' + T.geschafft + '</b> ' + T.minuten.replace('{z}', zeit(sek)) + '</p><button type="button" class="haupt">' + T.nochmals + '</button>';
        g.hidden = false; konfetti();
        g.querySelector('button').addEventListener('click', function(){ g.hidden = true; spiel.neu(); });
      } });
  }
  $('mischen').addEventListener('click', function(){ if (spiel){ $('geschafft').hidden = true; spiel.neu(); } });
  var voll = $('voll'), wurzel = document.documentElement;
  if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) voll.hidden = true;
  voll.addEventListener('click', function(){
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else if (wurzel.requestFullscreen) wurzel.requestFullscreen().catch(function(){});
    else if (wurzel.webkitRequestFullscreen) wurzel.webkitRequestFullscreen();
  });
  var img = new Image();
  img.onload = function(){ los(img); };
  img.onerror = function(){ $('laden').textContent = T.bild; };
  img.src = P.bild;
})();
</script>
<?php else: ?>
<div class="fehlt"><main>
  <p class="symbol" aria-hidden="true"><?= $weg !== false ? '⌛' : '🧩' ?></p>
  <h1><?= h(t($weg !== false ? 'weg' : 'gibtsnicht')) ?></h1>
  <p><?= h(t($weg !== false ? 'wegText' : 'pruefen')) ?></p>
  <p><a href="<?= h($basis) ?>"><?= h(t('labor')) ?></a></p>
</main></div>
<script src="<?= h($basis . 'gemeinsam/emoji.js?v=' . (is_file(__DIR__ . '/../gemeinsam/emoji.js') ? filemtime(__DIR__ . '/../gemeinsam/emoji.js') : 0)) ?>"></script>
<?php endif; ?>
</body>
</html>
