/* Rätsellabor – Generator «Puzzle»
   Ein eigenes Bild wird zum Puzzle mit 12 bis 150 Teilen. Gepuzzelt wird direkt hier (Teile ziehen, sie rasten ein) –
   oder über einen QR-Code auf dem Tablet: Dafür wird das Puzzle auf dem eigenen Server gespeichert (api/puzzle.php),
   der Code führt zur Seite P/<ID>/. Das Spiel selbst steckt in puzzle-spiel.js (gemeinsam mit der Puzzle-Seite). */
(function(){
'use strict';
var tx = Labor.uebersetzer('puzzle');

var TEILE = [[12, tx('Leicht')], [24, tx('Mittel')], [48, tx('Schwer')], [96, tx('Sehr schwer')], [150, tx('Profi')]];
// Formen der Teile (gezeichnet in puzzle-spiel.js)
var FORMEN_NAMEN = [['klassisch', tx('Klassisch')], ['rund', tx('Rund')], ['eckig', tx('Eckig')], ['schwalbe', tx('Schwalbenschwanz')], ['spitz', tx('Spitz')], ['welle', tx('Welle')], ['gerade', tx('Ohne Nasen')]];
var VORLAGE = '<div class="pz">' +
  tx('<header class="pz-kopf"><p class="augenbraue">Rätselgenerator</p><h1>Online-Puzzle</h1>') +
    tx('<p>Dein eigenes Bild wird zum Puzzle. Gepuzzelt wird direkt am Bildschirm oder mit einem QR-Code auf dem Tablet.</p></header>') +
  tx('<div class="pz-layout"><section class="pz-eingabe" aria-label="Eingaben">') +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">1</span><div><h2>Bild</h2><p>Ein Foto oder Bild von deinem Gerät.</p></div></div>') +
      '<label class="pz-ablage" id="pzAblage"><input type="file" id="pzDatei" accept="image/*" class="vh">' +
        tx('<img id="pzVorschau" alt="Gewähltes Bild" hidden>') +
        tx('<span class="pz-ablage-text" id="pzAblageText"><b>Bild auswählen</b><small>oder hierher ziehen</small></span></label>') +
      tx('<p class="hinweis">Am besten ein Bild im Querformat mit vielen Farben und Einzelheiten. Das Bild bleibt auf deinem Gerät – erst für einen QR-Code wird es auf deinem Server gespeichert. Bitte keine Fotos, auf denen Kinder zu erkennen sind.</p>') +
    '</div>' +
    tx('<div class="karte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">2</span><div><h2>Schwierigkeit</h2><p>Je mehr Teile, desto schwieriger. Fürs Puzzeln auf Smartphones höchstens 48 Teile verwenden.</p></div></div>') +
      tx('<div class="pz-stufen" role="radiogroup" aria-label="Anzahl Teile">') +
        TEILE.map(function(t){ return '<label><input type="radio" name="pzTeile" value="' + t[0] + '"><span><b>' + t[0] + tx(' Teile</b><small>') + t[1] + '</small></span></label>'; }).join('') + '</div>' +
      tx('<label class="opt"><input type="checkbox" id="pzVorlage"><span>Bild blass auf dem Brett zeigen (leichter)</span></label>') +
      tx('<p class="feld-label">Form der Teile</p><div class="pz-formen" role="radiogroup" aria-label="Form der Teile">') +
        FORMEN_NAMEN.map(function(f){ return '<label title="' + f[1] + '"><input type="radio" name="pzForm" value="' + f[0] + '"><span><svg viewBox="-36 -36 172 172" aria-hidden="true"><path d="' + PuzzleSpiel.vorschauPfad(f[0], 100) + '"/></svg><small>' + f[1] + '</small></span></label>'; }).join('') + '</div>' +
    '</div>' +
    tx('<div class="karte" id="pzQrKarte"><div class="karte-kopf"><span class="stufe" aria-hidden="true">3</span><div><h2>QR-Code zum Puzzle</h2><p>Code mit dem Tablet oder Smartphone scannen und lospuzzeln.</p></div></div>') +
      Labor.dauerHtml('pzDauer', 'puzzle') +
      tx('<button type="button" class="btn primary" id="pzQr">QR-Code erstellen</button>') +
      '<p class="hinweis" id="pzQrInfo" aria-live="polite"></p>' +
      '<div class="pz-qr" id="pzQrErgebnis" hidden>' +
        '<div class="pz-qr-bild" id="pzQrBild"></div>' +
        '<p class="pz-link"><a id="pzLink" target="_blank" rel="noopener"></a></p>' +
        tx('<div class="pz-qr-knoepfe"><button type="button" class="btn klein" id="pzKopieren">Link kopieren</button>') +
          tx('<button type="button" class="btn klein" id="pzPng">QR als Bild</button></div>') +
        '<div class="pz-qr-blatt-knoepfe">' + Labor.blattSchalterHtml() + tx('<button type="button" class="btn klein primary" id="pzPdf">PDF herunterladen</button></div>') +
      '</div>' +
    '</div>' +
  '</section>' +
  tx('<section class="pz-ausgabe" aria-label="Puzzle">') +
    '<div id="pzMeldung" aria-live="polite"></div>' +
    '<div class="pz-werkzeug">' +
      tx('<button type="button" class="btn klein" id="pzMischen" disabled>Neu mischen</button>') +
      tx('<button type="button" class="btn klein" id="pzVoll">Vollbild</button>') +
      '<span class="abstand"></span><span class="pz-status" id="pzStatus" aria-live="polite"></span>' +
    '</div>' +
    '<div class="pz-spiel" id="pzSpiel">' +
      tx('<div class="pz-leer" id="pzLeer"><span class="pz-leer-symbol" aria-hidden="true">🧩</span><p><b>Lade ein Bild hoch</b> – daraus wird das Puzzle.</p>') +
        tx('<button type="button" class="btn primary" id="pzLeerKnopf">Bild auswählen</button><small>oder ein Bild hierher ziehen</small></div>') +
      '<div class="pz-fertig" id="pzFertig" hidden></div></div>' +
    tx('<p class="pz-tipp">Ziehe die Teile mit der Maus oder dem Finger aufs Brett – am richtigen Platz rasten sie ein.</p>') +
    '<article class="pz-blatt" id="pzBlatt" aria-hidden="true"></article>' +
  '</section></div></div>';

var SYMBOL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M4 4h6v2.2a1.8 1.8 0 1 0 3.6 0V4H20v6h-2.2a1.8 1.8 0 1 0 0 3.6H20V20h-6v-2.2a1.8 1.8 0 1 0-3.6 0V20H4v-6h2.2a1.8 1.8 0 1 0 0-3.6H4z"/></svg>';

Labor.registriere({
  id:'puzzle',
  titel:'Online-Puzzle',
  frueher:'Puzzle',
  kurz:'Online-Puzzle aus einem eigenen Bild, auch per QR-Code',
  beschreibung:'Dein eigenes Bild wird zum Puzzle mit 12 bis 150 Teilen. Gepuzzelt wird am Bildschirm – oder die Kinder scannen einen QR-Code und puzzeln auf dem Tablet.',
  merkmale:['Eigenes Bild hochladen', '12 bis 150 Teile', 'QR-Code zum Puzzle'],
  symbol:SYMBOL,
  css:'raetsel/puzzle/puzzle.css',
  html:VORLAGE,
  start:starte
});

/* ===== Bedienung ===== */
function starte(bereich){
  var $ = function(s){ return bereich.querySelector(s); }, esc = Labor.esc, aus = false;
  var OPT = 'puzzle-einstellungen', SERVER = 'api/puzzle.php';
  var STANDARD = { teile:'', vorlage:false, form:'', titelAn:true, anleitungAn:true };   // keine Vorauswahl: Anzahl und Form wählt die Lehrperson
  var st = { opt:Object.assign({}, STANDARD) };
  try { var o = JSON.parse(localStorage.getItem(OPT)); if (o) Object.assign(st.opt, o); } catch(x){}
  function speichern(){ try { localStorage.setItem(OPT, JSON.stringify(st.opt)); } catch(x){} }
  // Ungültige oder alte gespeicherte Werte: nichts gewählt
  if (!TEILE.some(function(t){ return t[0] === +st.opt.teile; })) st.opt.teile = '';
  if (PuzzleSpiel.FORMEN.indexOf(st.opt.form) < 0) st.opt.form = '';
  var infoAn = false;   // steht gerade die Meldung, was noch fehlt?
  function meldung(art, html){ $('#pzMeldung').innerHTML = html ? '<div class="meldung ' + art + '">' + html + '</div>' : ''; infoAn = !!html && art === 'info'; }
  function fehltNoch(){ return !st.opt.teile ? tx('die Anzahl Teile') : !st.opt.form ? tx('die Form der Teile') : ''; }
  var bild = null, bildNr = 0, spiel = null, qr = null;   // qr: { schluessel, id, url }

  /* ---------- Bild: auswählen oder hineinziehen; verkleinert auf höchstens 1600 Pixel (läuft flüssig, wird klein gespeichert) ---------- */
  function bildLaden(f){
    if (!f) return;
    if (!/^image\//.test(f.type)){ meldung('fehler', tx('<p>Das ist kein Bild. Wähle eine Bilddatei (z. B. JPG oder PNG).</p>')); return; }
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function(){
      URL.revokeObjectURL(url);
      if (aus) return;
      var k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
      var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
      bild = cv; bildNr++;
      var v = $('#pzVorschau'); v.src = verkleinert(cv, 480); v.hidden = false;
      $('#pzAblageText').innerHTML = tx('<b>Anderes Bild wählen</b><small>oder hierher ziehen</small>');
      meldung('', ''); neuesSpiel();
    };
    img.onerror = function(){ URL.revokeObjectURL(url); meldung('fehler', tx('<p>Das Bild konnte nicht geöffnet werden. Versuch ein anderes (JPG oder PNG).</p>')); };
    img.src = url;
  }
  function verkleinert(b, max){
    var k = document.createElement('canvas'), f = Math.min(1, max / Math.max(b.width, b.height));
    k.width = Math.round(b.width * f); k.height = Math.round(b.height * f); k.getContext('2d').drawImage(b, 0, 0, k.width, k.height);
    return k.toDataURL('image/jpeg', 0.85);
  }
  $('#pzDatei').addEventListener('change', function(){ bildLaden(this.files && this.files[0]); this.value = ''; });
  $('#pzLeerKnopf').addEventListener('click', function(){ $('#pzDatei').click(); });
  [$('#pzAblage'), $('#pzSpiel')].forEach(function(z){
    z.addEventListener('dragover', function(ev){ if (ev.dataTransfer && [].indexOf.call(ev.dataTransfer.types, 'Files') >= 0){ ev.preventDefault(); z.classList.add('ziehen'); } });
    z.addEventListener('dragleave', function(){ z.classList.remove('ziehen'); });
    z.addEventListener('drop', function(ev){ z.classList.remove('ziehen'); var f = ev.dataTransfer && ev.dataTransfer.files[0]; if (!f) return; ev.preventDefault(); bildLaden(f); });
  });

  /* ---------- Schwierigkeit ---------- */
  [].forEach.call(bereich.querySelectorAll('input[name="pzTeile"]'), function(r){
    r.checked = r.value === String(st.opt.teile);
    r.addEventListener('change', function(){ if (!r.checked) return; st.opt.teile = +r.value; speichern(); neuesSpiel(); });
  });
  // Form der Teile
  [].forEach.call(bereich.querySelectorAll('input[name="pzForm"]'), function(r){
    r.checked = r.value === st.opt.form;
    r.addEventListener('change', function(){ if (!r.checked) return; st.opt.form = r.value; speichern(); neuesSpiel(); });
  });
  $('#pzVorlage').checked = st.opt.vorlage;
  $('#pzVorlage').addEventListener('change', function(){ st.opt.vorlage = this.checked; speichern(); if (spiel) spiel.vorlage(st.opt.vorlage); qrVeraltet(); });

  /* ---------- Spielen ---------- */
  function zeit(s){ return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function neuesSpiel(){
    if (spiel){ spiel.stopp(); spiel = null; }
    $('#pzFertig').hidden = true; qrVeraltet();
    // Ohne Anzahl und Form der Teile kein Puzzle: sagen, was noch fehlt (ein Bild verlangt das Feld «Lade ein Bild hoch»)
    var fehlt = fehltNoch();
    if (fehlt) meldung('info', '<p>' + tx('Wähle links {x}.', { x:fehlt }) + '</p>'); else if (infoAn) meldung('', '');
    $('#pzLeer').hidden = !!bild; $('#pzMischen').disabled = !bild || !!fehlt;
    if (!bild || fehlt){ $('#pzStatus').textContent = ''; return; }
    spiel = PuzzleSpiel.starte($('#pzSpiel'), { bild:bild, teile:st.opt.teile, vorlage:st.opt.vorlage, form:st.opt.form,
      status:function(s){ $('#pzStatus').textContent = tx('{a} von {b} Teilen', { a:s.fest, b:s.alle }) + ' · ' + zeit(s.sekunden); },
      fertig:function(sek){ var f = $('#pzFertig'); f.innerHTML = '<p>🎉 <b>' + tx('Geschafft!') + '</b> ' + tx('In {z} Minuten.', { z:zeit(sek) }) + '</p><button type="button" class="btn primary klein">' + tx('Nochmals') + '</button>';
        f.hidden = false; f.querySelector('button').addEventListener('click', function(){ f.hidden = true; spiel.neu(); }); } });
  }
  $('#pzMischen').addEventListener('click', function(){ if (spiel){ $('#pzFertig').hidden = true; spiel.neu(); } });
  $('#pzVoll').addEventListener('click', function(){
    var el = $('#pzSpiel');
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el.requestFullscreen) el.requestFullscreen().catch(function(){});
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  });
  if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) $('#pzVoll').hidden = true;

  /* ---------- QR-Code: Puzzle auf dem Server speichern, Code zeigt auf P/<ID> ---------- */
  var bereit = null;
  function serverBereit(){
    if (bereit) return bereit;
    if (Labor.imArtefakt() || !/^https?:$/.test(location.protocol)) return (bereit = Promise.resolve(false));
    bereit = fetch(SERVER + '?status=1', { cache:'no-store' }).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){ return !!(j && j.bereit); }, function(){ return false; });
    return bereit;
  }
  serverBereit().then(function(ok){
    if (ok || aus) return;
    $('#pzQr').hidden = true; $('#pzQrKarte .dauer-wahl').hidden = true;
    $('#pzQrInfo').textContent = tx('QR-Codes zum Puzzle gibt es auf der Website des Rätsellabors (das Puzzle wird dort gespeichert).');
  });
  function schluessel(){ return JSON.stringify([bildNr, st.opt.teile, st.opt.vorlage, st.opt.form, Labor.dauerWert(bereich, 'pzDauer')]); }
  Labor.dauerBinden(bereich, 'pzDauer', function(){ if (qr) qrVeraltet(); else $('#pzQrInfo').textContent = ''; });
  function qrVeraltet(){
    if (!qr) return;
    var alt = qr.schluessel !== schluessel();
    $('#pzQrErgebnis').classList.toggle('veraltet', alt);
    var nurDauer = alt && JSON.stringify(JSON.parse(qr.schluessel).slice(0, 4)) === JSON.stringify(JSON.parse(schluessel()).slice(0, 4));
    $('#pzQrInfo').textContent = !alt ? Labor.ablaufText(qr.ablauf, qr.dauer) : nurDauer ? tx('Aufbewahrung geändert – erstelle den QR-Code neu, damit sie gilt.')
      : tx('Bild oder Schwierigkeit geändert – erstelle den QR-Code neu, damit er zu diesem Puzzle führt.');
  }
  function puzzleUrl(id){ return location.origin.toUpperCase() + location.pathname.replace(/[^\/]*$/, '') + 'P/' + id; }   // Grossbuchstaben: kleiner QR-Code
  $('#pzQr').addEventListener('click', function(){
    var knopf = this;
    if (!bild){ meldung('fehler', tx('<p>Wähle zuerst ein Bild aus.</p>')); return; }
    if (fehltNoch()){ $('#pzQrInfo').textContent = tx('Wähle links {x}.', { x:fehltNoch() }); return; }
    var dauer = Labor.dauerWert(bereich, 'pzDauer');
    if (dauer === null){ $('#pzQrInfo').textContent = tx('Wähle zuerst, wie lange das Puzzle gespeichert bleiben soll.'); return; }
    var daten = { teile:st.opt.teile, vorlage:!!st.opt.vorlage, form:st.opt.form, sprache:Labor.sprache, dauer:dauer };
    [0.85, 0.72, 0.6, 0.45].some(function(q){ daten.bild = bild.toDataURL('image/jpeg', q); return daten.bild.length < 2600000; });   // höchstens etwa 2 MB
    var key = schluessel();
    knopf.disabled = true; $('#pzQrInfo').innerHTML = tx('<span class="lade" aria-hidden="true"></span>Das Puzzle wird gespeichert …');
    fetch(SERVER, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(daten) }).then(function(r){
      return r.json().catch(function(){ return {}; }).then(function(j){ if (!r.ok || !j.id) throw { code:j.fehler || 'server' }; return j; });
    }).then(function(j){
      if (aus) return;
      qr = { schluessel:key, id:j.id, url:puzzleUrl(j.id), teile:daten.teile, ablauf:j.ablauf, dauer:dauer };
      qrZeigen(); $('#pzQrInfo').textContent = Labor.ablaufText(j.ablauf, dauer);
    }, function(e){
      var c = e && e.code;
      $('#pzQrInfo').textContent = c === 'zuViele' ? tx('Gerade wurden sehr viele Puzzles gespeichert. Versuch es in einer Stunde nochmals.')
        : c === 'zuGross' ? tx('Das Bild ist zu gross. Wähle ein kleineres Bild.') : c === 'bild' ? tx('Das Bild ist zu klein. Wähle ein grösseres Bild.') : tx('Das Puzzle konnte nicht gespeichert werden. Prüfe die Internetverbindung und versuch es nochmals.');
    }).then(function(){ knopf.disabled = false; });
  });
  function qrSvg(text, gross){
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    var q = qrcode(0, 'M'); q.addData(text, /^[0-9A-Z $%*+\-.\/:]+$/.test(text) ? 'Alphanumeric' : 'Byte'); q.make();
    var n = q.getModuleCount(), d = '', R = 4;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + (x + R) + ' ' + (y + R) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + 2 * R) + ' ' + (n + 2 * R) + '" width="' + gross + '" height="' + gross + tx('" shape-rendering="crispEdges" role="img" aria-label="QR-Code zum Puzzle">') +
      '<rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }
  // Link zum Lesen und Abtippen: Adresse klein, nur die ID gross (…/P/ABCD)
  function linkText(){ return location.host + location.pathname.replace(/[^\/]*$/, '') + 'P/' + qr.id; }
  function qrZeigen(){
    $('#pzQrBild').innerHTML = qrSvg(qr.url, 180);
    var a = $('#pzLink'); a.href = qr.url; a.textContent = linkText();
    $('#pzQrErgebnis').hidden = false; $('#pzQrErgebnis').classList.remove('veraltet');
    blattZeichnen();
  }
  function blattZeichnen(){
    if (!qr) return;
    var o = st.opt;
    $('#pzBlatt').innerHTML = (o.titelAn ? tx('<h2>Puzzle</h2>') : '') +
      (o.anleitungAn ? '<p class="pz-anleitung">' + tx('Scanne den QR-Code mit dem Tablet oder Handy. Ziehe die Teile aufs Brett – am richtigen Platz rasten sie ein. ({n} Teile)', { n:qr.teile }) + '</p>' : '') +
      '<div class="pz-blatt-inhalt"><div class="pz-blatt-qr">' + qrSvg(qr.url, 340) + '</div><p class="pz-blatt-link">' + esc(linkText()) + '</p></div>';   // ohne Bild: die Kinder sollen es erst beim Puzzeln sehen
  }
  Labor.blattSchalter(bereich, st.opt, function(){ speichern(); blattZeichnen(); });
  $('#pzKopieren').addEventListener('click', function(){
    if (!qr) return;
    var k = this, t = location.protocol + '//' + linkText();
    (navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(t) : Promise.reject()).then(function(){ k.textContent = tx('✓ Kopiert'); setTimeout(function(){ k.textContent = tx('Link kopieren'); }, 1500); },
      function(){ var r = document.createRange(); r.selectNodeContents($('#pzLink')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); });
  });
  $('#pzPng').addEventListener('click', function(){
    if (!qr) return;
    var img = new Image(), svg = qrSvg(qr.url, 800);
    img.onload = function(){
      var c = document.createElement('canvas'); c.width = c.height = 800; c.getContext('2d').drawImage(img, 0, 0, 800, 800);
      c.toBlob(function(bl){ var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'Puzzle-QR-' + qr.id + '.png'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1000); });
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
  Labor.pdfKnopf($('#pzPdf'), function(){
    if (qr && qr.schluessel !== schluessel()){ meldung('fehler', tx('<p>Bild oder Schwierigkeit geändert – erstelle zuerst den QR-Code neu.</p>')); return null; }
    return qr && { blaetter:[$('#pzBlatt')], name:'Puzzle-' + qr.id + '.pdf' }; }, function(t){ meldung('fehler', '<p>' + esc(t) + '</p>'); });

  neuesSpiel();
  bereich.puzzleSpiel = function(){ return spiel; };   // für Tests
  return function stopp(){ aus = true; if (spiel) spiel.stopp(); if (document.fullscreenElement) document.exitFullscreen().catch(function(){}); };
}
})();
