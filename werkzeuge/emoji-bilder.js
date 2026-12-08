/* Rätsellabor – Emoji-Bilder bereitstellen und prüfen (läuft mit Node, nicht im Browser; wird nicht hochgeladen)

   Die Emojis im Rätsellabor sind eigene Bilder: Noto Emoji von Google (Apache-Lizenz 2.0), nicht die Emoji-Schrift des
   Geräts (z. B. Apple). So sehen Blätter und PDFs überall gleich aus, und es kommen keine fremden Emoji-Grafiken ins PDF.

   1) Bilder holen und verkleinern (einmal, oder für eine neue Noto-Version):
        git clone --depth 1 --filter=blob:none --sparse https://github.com/googlefonts/noto-emoji.git
        (cd noto-emoji && git sparse-checkout set 2D/svg)
        npm install svgo@3                       (in einem Ordner ausserhalb des Projekts, dann NODE_PATH darauf zeigen)
        node werkzeuge/emoji-bilder.js holen noto-emoji/2D/svg
      → gemeinsam/emoji/<Codepunkte>.svg, z. B. 1f436.svg (🐶) oder 1f468_200d_1f680.svg (👨‍🚀), ohne FE0F
        (dieselben Namen wie bei Noto, nur ohne «emoji_u»), dazu die Lizenz.
   2) Prüfen (nach neuen Emojis in den Generatoren):
        node werkzeuge/emoji-bilder.js pruefen
      → listet Emojis aus dem Quelltext, für die es kein Bild gibt (die zeigt der Browser sonst mit der Geräteschrift).
   3) Paket für die Vorschau (Claude-Artefakt, höchstens 512 Dateien – zu wenig für einzelne Bilder):
        node werkzeuge/emoji-bilder.js paket
      → gemeinsam/emoji/paket.js mit allen Emojis aus dem Quelltext in einer Datei (nicht im Repo, nicht auf der Website).
        Mit der Vorschau hochladen statt der einzelnen Bilder, dazu LIZENZ-noto-emoji.txt und HINWEIS.txt.
        gemeinsam/emoji.js holt es, sobald ein Bild fehlt.

   Dateinamen und Erkennung müssen zu gemeinsam/emoji.js passen. */
'use strict';
const fs = require('fs'), path = require('path');
const WURZEL = path.join(__dirname, '..'), ZIEL = path.join(WURZEL, 'gemeinsam', 'emoji');
// gleich wie in gemeinsam/emoji.js: Tastenkappen, Flaggen, Emoji-Darstellung (oder Zeichen mit FE0F) samt Hautton und ZWJ-Folgen
const MUSTER = /[0-9#*]️?⃣|[\u{1F1E6}-\u{1F1FF}]{2}|(?:\p{Emoji_Presentation}(?!︎)|\p{Extended_Pictographic}️)[\u{1F3FB}-\u{1F3FF}]?(?:‍(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️?)[\u{1F3FB}-\u{1F3FF}]?)*/gu;
const name = e => Array.from(e).map(c => c.codePointAt(0)).filter(c => c !== 0xFE0F).map(c => c.toString(16).padStart(4, '0')).join('_');

function quellen(d, aus){
  for (const f of fs.readdirSync(d)){
    const p = path.join(d, f);
    if (/^(\.|node_modules$|extern$|vorschau$|schriften$|emoji$|werkzeuge$)/.test(f)) continue;
    if (fs.statSync(p).isDirectory()) quellen(p, aus);
    else if (/\.(js|html|php)$/.test(f)) for (const m of fs.readFileSync(p, 'utf8').matchAll(MUSTER)) aus.set(m[0], (aus.get(m[0]) || new Set()).add(path.relative(WURZEL, p)));
  }
  return aus;
}

function pruefen(){
  const alle = quellen(WURZEL, new Map()), fehlt = [];
  for (const [e, orte] of alle) if (!fs.existsSync(path.join(ZIEL, name(e) + '.svg'))) fehlt.push(e + '  ' + name(e) + '  (' + [...orte].join(', ') + ')');
  console.log(alle.size + ' verschiedene Emojis im Quelltext, ' + fs.readdirSync(ZIEL).filter(f => f.endsWith('.svg')).length + ' Bilder in gemeinsam/emoji/');
  console.log(fehlt.length ? 'OHNE BILD:\n  ' + fehlt.join('\n  ') : 'Für jedes Emoji gibt es ein Bild.');
  return fehlt.length;
}

function paket(){
  const alle = [...quellen(WURZEL, new Map()).keys()].map(name).sort(), inhalt = {};
  for (const n of new Set(alle)){ const f = path.join(ZIEL, n + '.svg'); if (fs.existsSync(f)) inhalt[n] = fs.readFileSync(f, 'utf8').trim(); }
  const ziel = path.join(ZIEL, 'paket.js');
  fs.writeFileSync(ziel, '/* Rätsellabor – Emoji-Bilder in einer Datei, nur für die Vorschau (erzeugt mit node werkzeuge/emoji-bilder.js paket).\n' +
    '   Noto Emoji von Google, Apache-Lizenz 2.0 – siehe LIZENZ-noto-emoji.txt und HINWEIS.txt. */\n' +
    'Emoji.paket(' + JSON.stringify(inhalt) + ');\n');
  console.log(Object.keys(inhalt).length + ' Bilder → ' + path.relative(WURZEL, ziel) + ' (' + (fs.statSync(ziel).size / 1e6).toFixed(1) + ' MB)');
}

function holen(ordner){
  const { optimize } = require('svgo');
  fs.mkdirSync(ZIEL, { recursive:true });
  const dateien = fs.readdirSync(ordner).filter(f => /^emoji_u[0-9a-f_]+\.svg$/.test(f));
  let vorher = 0, nachher = 0;
  for (const f of dateien){
    const roh = fs.readFileSync(path.join(ordner, f), 'utf8');
    // vorsichtig: Formen, Pfade und Transformationen bleiben, wie sie sind (sonst weichen einzelne Bilder sichtbar ab, z. B. 🤔)
    const neu = optimize(roh, { floatPrecision:3, plugins:[
      { name:'preset-default', params:{ overrides:{ removeViewBox:false, convertTransform:false, convertPathData:false, mergePaths:false, convertShapeToPath:false } } },
      // feste Grösse 128 × 128: Firefox zeichnet SVG-Bilder ohne Grösse nicht auf eine Zeichenfläche (PDF)
      { name:'addAttributesToSVGElement', params:{ attributes:[{ width:'128' }, { height:'128' }] } }
    ] }).data;
    if (!/viewBox="0 0 128 128"/.test(neu)) console.log('Achtung, anderer Ausschnitt:', f, (/viewBox="[^"]*"/.exec(neu) || [''])[0]);
    fs.writeFileSync(path.join(ZIEL, f.replace(/^emoji_u/, '')), neu);
    vorher += roh.length; nachher += neu.length;
  }
  fs.copyFileSync(path.join(ordner, 'LICENSE'), path.join(ZIEL, 'LIZENZ-noto-emoji.txt'));
  fs.writeFileSync(path.join(ZIEL, 'HINWEIS.txt'),
    'Emoji-Bilder: Noto Emoji (https://github.com/googlefonts/noto-emoji, Ordner 2D/svg), Copyright 2013 Google LLC,\n' +
    'lizenziert unter der Apache-Lizenz, Version 2.0 (siehe LIZENZ-noto-emoji.txt und https://www.apache.org/licenses/LICENSE-2.0).\n' +
    'Änderungen für das Rätsellabor: Dateinamen ohne «emoji_u»; mit SVGO verkleinert (Metadaten, Kommentare und unnötige\n' +
    'Angaben entfernt) und mit fester Grösse 128 × 128. Die Grafiken selbst sind unverändert.\n');
  console.log(dateien.length + ' Bilder, ' + (vorher / 1e6).toFixed(1) + ' MB → ' + (nachher / 1e6).toFixed(1) + ' MB');
}

const [befehl, arg] = process.argv.slice(2);
if (befehl === 'holen' && arg) holen(arg);
else if (befehl === 'pruefen') process.exitCode = pruefen() ? 1 : 0;
else if (befehl === 'paket') paket();
else console.log('node werkzeuge/emoji-bilder.js holen <noto-emoji/2D/svg>  |  … pruefen  |  … paket');
