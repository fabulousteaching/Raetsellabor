<?php
/* Rätsellabor – Anzeige einer Botschaft (wird von B/<ID>/index.php geladen) */
declare(strict_types=1);
ini_set('display_errors', '0');   // PHP-Hinweise nie auf der Seite zeigen (stehen weiter im Fehlerprotokoll des Servers)
require __DIR__ . '/schutz.php';
$id = isset($botschaftId) ? (string)$botschaftId : '';
$b = null; $weg = false;
if (preg_match('/^[A-Z0-9]{4}$/', $id)) {
  $f = __DIR__ . '/daten/botschaften/' . $id . '.json';
  if (is_file($f)) $b = json_decode((string)file_get_contents($f), true);
  if (abgelaufen($b)) {   // Aufbewahrung vorbei: «nicht mehr vorhanden», Text löschen
    if (!isset($b['abgelaufen'])) ablageAblaufen($f, dirname(__DIR__) . '/B/' . $id);
    $weg = (string)($b['sprache'] ?? 'de'); $b = null;
  }
}
aufraeumen();
header('Content-Type: text/html; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
if (!is_array($b)) http_response_code($weg !== false ? 410 : 404);
function h(string $s): string { return htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); }
$titel = is_array($b) ? (string)($b['titel'] ?? '') : '';
$text = is_array($b) ? (string)($b['text'] ?? '') : '';
$symbol = is_array($b) ? (string)($b['symbol'] ?? '🎉') : ($weg !== false ? '⌛' : '🔍');
/* Sprache: wie im Generator beim Speichern gewählt; fehlt die Botschaft, die Sprache des Browsers */
$sprache = is_array($b) ? (string)($b['sprache'] ?? 'de') : ($weg !== false ? $weg : strtolower(substr((string)($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? 'de'), 0, 2)));
if (!in_array($sprache, ['de', 'en', 'fr', 'it'], true)) $sprache = 'de';
$TEXTE = [
  'botschaft' => ['Botschaft', 'Message', 'Message', 'Messaggio'],
  'nicht'     => ['Botschaft nicht gefunden', 'Message not found', 'Message introuvable', 'Messaggio non trovato'],
  'gibtsnicht' => ['Diese Botschaft gibt es nicht', 'This message does not exist', 'Ce message n’existe pas', 'Questo messaggio non esiste'],
  'weg'       => ['Diese Botschaft ist nicht mehr vorhanden', 'This message is no longer available', 'Ce message n’est plus disponible', 'Questo messaggio non è più disponibile'],
  'wegText'   => ['Sie war nur für eine bestimmte Zeit gespeichert.', 'It was only saved for a limited time.', 'Il n’était enregistré que pour une durée limitée.', 'Era salvato solo per un periodo limitato.'],
  'pruefen'   => ['Vielleicht wurde der Code nicht ganz richtig ausgemalt? Prüfe die Felder und scanne nochmals.', 'Maybe the code was not coloured in quite right? Check the squares and scan again.', 'Le code n’a peut-être pas été colorié tout à fait correctement ? Vérifie les cases et scanne à nouveau.', 'Forse il codice non è stato colorato in modo del tutto giusto? Controlla le caselle e scansiona di nuovo.'],
  'labor'     => ['Zum Rätsellabor', 'To Rätsellabor', 'Vers Rätsellabor', 'Vai al Rätsellabor'],
];
function t(string $k): string { global $TEXTE, $sprache; return $TEXTE[$k][['de' => 0, 'en' => 1, 'fr' => 2, 'it' => 3][$sprache]]; }
?><!DOCTYPE html>
<html lang="<?= h($sprache) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<title><?= h($titel !== '' ? $titel : (is_array($b) ? t('botschaft') : t($weg !== false ? 'weg' : 'nicht'))) ?></title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&family=Inter:wght@400;600&display=swap">
<style>
  :root{--bg:#F4F7F9;--karte:#fff;--text:#1C2530;--muted:#6B7280;--orange:#0075BA;--orange-hell:#1A8FD6;--orange-text:#005A90;color-scheme:light}
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:grid;place-items:center;padding:28px max(18px,env(safe-area-inset-left)) 40px;background:var(--bg);color:var(--text);
    font:17px/1.6 Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;overflow-x:hidden}
  main{position:relative;width:min(640px,100%);background:var(--karte);border-radius:22px;box-shadow:0 2px 4px rgba(16,24,40,.05),0 18px 50px rgba(16,24,40,.12);
    padding:clamp(26px,6vw,48px);text-align:center;border-top:8px solid var(--orange)}
  .symbol{font-size:clamp(3.4rem,14vw,5rem);line-height:1;margin:0 0 10px;animation:hops 1.6s ease .2s both}
  h1{font-family:Fredoka,Inter,sans-serif;font-weight:600;font-size:clamp(1.7rem,6vw,2.4rem);line-height:1.15;margin:0 0 14px;color:var(--text)}
  .text{margin:0;font-size:clamp(1.05rem,3.6vw,1.25rem);white-space:pre-wrap;overflow-wrap:anywhere;text-align:left}
  .text.kurz{text-align:center}
  footer{margin-top:22px;text-align:center;color:var(--muted);font-size:.85rem}
  footer a{color:var(--orange-text);font-weight:600;text-decoration:none}
  .konfetti{position:fixed;inset:0;pointer-events:none;overflow:hidden}
  .konfetti i{position:absolute;top:-20px;width:10px;height:14px;border-radius:2px;opacity:.9;animation:fallen 3.2s linear forwards}
  @keyframes fallen{to{transform:translateY(110vh) rotate(540deg)}}
  @keyframes hops{0%{transform:scale(.3);opacity:0}60%{transform:scale(1.15);opacity:1}100%{transform:scale(1)}}
  @media (prefers-reduced-motion: reduce){.konfetti{display:none}.symbol{animation:none}}
</style>
</head>
<body>
<?php if (is_array($b)): ?>
<div class="konfetti" aria-hidden="true"><?php
  $farben = ['#0075BA', '#FAD852', '#68D77E', '#63C2EA', '#EC4157', '#1A8FD6'];
  // Kommazahlen mit fmod() (der Operator % rechnet nur mit ganzen Zahlen und warnt bei Kommazahlen)
  for ($i = 0; $i < 28; $i++) echo '<i style="left:' . (($i * 37) % 100) . '%;background:' . $farben[$i % 6] . ';animation-delay:' . round(fmod($i * 0.13, 1.6), 2) . 's;animation-duration:' . round(2.6 + ($i % 5) * 0.3, 2) . 's"></i>';
?></div>
<main>
  <p class="symbol" aria-hidden="true"><?= h($symbol) ?></p>
  <?php if ($titel !== ''): ?><h1><?= h($titel) ?></h1><?php endif; ?>
  <p class="text<?= mb_strlen($text) < 90 && strpos($text, "\n") === false ? ' kurz' : '' ?>"><?= h($text) ?></p>
</main>
<?php else: ?>
<main>
  <p class="symbol" aria-hidden="true"><?= h($symbol) ?></p>
  <h1><?= h(t($weg !== false ? 'weg' : 'gibtsnicht')) ?></h1>
  <p class="text kurz"><?= h(t($weg !== false ? 'wegText' : 'pruefen')) ?></p>
  <footer><a href="../../"><?= h(t('labor')) ?></a></footer>
</main>
<?php endif; ?>
<script src="../../gemeinsam/emoji.js"></script>
</body>
</html>
