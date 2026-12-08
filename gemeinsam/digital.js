/* Rätsellabor – «Digital lösen» (gemeinsamer Baustein der Generatoren)
   Ein Rätsel wird als Bild (wie im PDF) mit seinen Lösungen und der Bedienung auf dem eigenen Server gespeichert
   (api/digital.php); ein Link und QR-Code führen zur Spielseite …/D/<ID>/ (api/digital-seite.php mit
   gemeinsam/digital-spiel.js). Dort lösen die Kinder das Rätsel am Tablet oder Handy.

   Digital.knopfHtml(id)                 → Knopf für die Werkzeugleiste
   Digital.knopf(knopf, auftrag, fehler) → Klick: Fenster mit der Frage, wie lange das Rätsel gespeichert bleibt (7 Tage,
     30 Tage, 1 Jahr, dauerhaft; ohne Vorauswahl), dann speichern und Link mit QR-Code zeigen. auftrag() liefert
     { blatt, art (Generator), titel, anleitung, weg:[Selektoren nicht ins Bild], messen:function(kopie, rechteck) → Teile
       der Aufgabe (felder, ausmalen, markieren, weg …), antworten:[{ frage, loesung, art:'text'|'zahl' }], stift (Zeichnen),
       rotfolie, erfolg (Text nach dem Lösen), werkzeug (womit die Seite startet: 'stift', 'tippen', 'markieren', 'malen', 'weg') }
   Aufbau der Aufgabe: siehe api/digital.php. */
var Digital = (function(){
  'use strict';
  var tx = Labor.uebersetzer('labor'), esc = Labor.esc, SERVER = 'api/digital.php';
  var bereit = null;
  function serverBereit(){
    if (bereit) return bereit;
    if (Labor.imArtefakt() || !/^https?:$/.test(location.protocol)) return (bereit = Promise.resolve(false));
    bereit = fetch(SERVER + '?status=1', { cache:'no-store' }).then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ return !!(j && j.bereit); }, function(){ return false; });
    return bereit;
  }
  function knopfHtml(id){
    return '<button type="button" class="btn klein dg-knopf" id="' + id + '" title="' + esc(tx('Link und QR-Code: Die Kinder lösen das Rätsel am Tablet oder Handy')) + '">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/></svg>' +
      esc(tx('Digital lösen')) + '</button>';
  }
  function url(id){ return location.origin.toUpperCase() + location.pathname.replace(/[^\/]*$/, '') + 'D/' + id; }   // Grossbuchstaben: kleiner QR-Code
  function linkText(id){ return location.host + location.pathname.replace(/[^\/]*$/, '') + 'D/' + id; }
  function qrSvg(text, gross){
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
    var q = qrcode(0, 'M'); q.addData(text, /^[0-9A-Z $%*+\-.\/:]+$/.test(text) ? 'Alphanumeric' : 'Byte'); q.make();
    var n = q.getModuleCount(), d = '', R = 4;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + (x + R) + ' ' + (y + R) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + 2 * R) + ' ' + (n + 2 * R) + '" width="' + gross + '" height="' + gross + '" shape-rendering="crispEdges" role="img" aria-label="' + esc(tx('QR-Code zum Rätsel')) + '">' +
      '<rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }

  /* ---------- Fenster ---------- */
  var fenster = null;
  function zeigen(html){
    if (!fenster){
      fenster = document.createElement('dialog');
      fenster.className = 'dg-fenster';
      fenster.setAttribute('aria-labelledby', 'dgTitel');
      document.body.appendChild(fenster);
      fenster.addEventListener('click', function(e){ if (e.target === fenster || e.target.closest('[data-zu]')) fenster.close(); });
    }
    fenster.innerHTML = '<div class="dg-inhalt">' + html + '<button type="button" class="dg-zu" data-zu aria-label="' + esc(tx('Schliessen')) + '">×</button></div>';
    if (!fenster.open){ if (fenster.showModal) fenster.showModal(); else fenster.setAttribute('open', ''); }
    return fenster;
  }
  function kopf(){ return '<h2 id="dgTitel">' + esc(tx('Digital lösen')) + '</h2>'; }
  function ergebnis(id, art, ablauf, dauer){
    var f = zeigen(kopf() +
      '<p>' + esc(tx('Mit diesem QR-Code oder Link öffnen die Kinder das Rätsel am Tablet oder Handy und lösen es dort – mit «Geschafft!» am Schluss.')) + '</p>' +
      '<div class="dg-qr">' + qrSvg(url(id), 220) + '</div>' +
      '<p class="dg-link"><a href="' + esc(url(id)) + '" target="_blank" rel="noopener">' + esc(linkText(id)) + '</a></p>' +
      '<div class="dg-knoepfe"><button type="button" class="btn klein" data-kopieren>' + esc(tx('Link kopieren')) + '</button>' +
        '<button type="button" class="btn klein" data-png>' + esc(tx('QR als Bild')) + '</button>' +
        '<a class="btn klein primary" href="' + esc(url(id)) + '" target="_blank" rel="noopener">' + esc(tx('Öffnen')) + '</a></div>' +
      '<p class="hinweis">' + esc(Labor.ablaufText(ablauf, dauer)) + ' ' + esc(tx('Änderst du das Rätsel, erstelle den Link neu – dieser führt immer zu genau diesem Rätsel.')) + '</p>');
    f.querySelector('[data-kopieren]').addEventListener('click', function(){
      var k = this, t = location.protocol + '//' + linkText(id);
      (navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(t) : Promise.reject()).then(function(){ k.textContent = tx('✓ Kopiert'); setTimeout(function(){ k.textContent = tx('Link kopieren'); }, 1500); },
        function(){ var r = document.createRange(); r.selectNodeContents(f.querySelector('.dg-link a')); var s = getSelection(); s.removeAllRanges(); s.addRange(r); });
    });
    f.querySelector('[data-png]').addEventListener('click', function(){
      var img = new Image();
      img.onload = function(){
        var c = document.createElement('canvas'); c.width = c.height = 800; c.getContext('2d').drawImage(img, 0, 0, 800, 800);
        c.toBlob(function(bl){ var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = (art || 'Raetsel') + '-QR-' + id + '.png'; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1000); });
      };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(qrSvg(url(id), 800));
    });
  }

  /* ---------- Speichern ---------- */
  /* Bild zurechtmachen: leeren Rand unten wegschneiden (A4-Blätter sind oft nur halb voll), einen weissen Rand ergänzen,
     wo der Inhalt bis an den Bildrand geht, und zu grosse Bilder verkleinern (der Server nimmt höchstens 3200 × 6400 Pixel).
     Felder und Raster der Aufgabe werden genau gleich verschoben und verkleinert. */
  function zurechtmachen(cv, aufgabe){
    var w = cv.width, h = cv.height, d, oben = h, unten = 0, links = w, rechts = 0;
    try { d = cv.getContext('2d').getImageData(0, 0, w, h).data; } catch(e){ return { cv:cv, aufgabe:aufgabe }; }
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x += 2){
      var i = (y * w + x) * 4;
      if (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 245){ if (y < oben) oben = y; unten = y + 1; if (x < links) links = x; if (x + 2 > rechts) rechts = x + 2; }
    }
    if (!unten) return { cv:cv, aufgabe:aufgabe };
    var RAND = Math.round(w * 0.025), pl = Math.max(0, RAND - links), po = Math.max(0, RAND - oben), pr = Math.max(0, RAND - (w - rechts));
    var B = w + pl + pr, H = po + Math.min(h, unten + RAND) + Math.max(0, unten + RAND - h);
    var f = Math.min(1, 6300 / H, 3150 / B);
    if (!pl && !po && !pr && H > h - 8 && f === 1) return { cv:cv, aufgabe:aufgabe };
    var n = document.createElement('canvas'); n.width = Math.round(B * f); n.height = Math.max(40, Math.round(H * f));
    var c = n.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, n.width, n.height);
    c.imageSmoothingQuality = 'high'; c.drawImage(cv, pl * f, po * f, w * f, h * f);
    function r1(v){ return Math.round(v * 10) / 10; }
    var a = JSON.parse(JSON.stringify(aufgabe));
    (a.felder || []).forEach(function(x){ x.r = [r1((x.r[0] + pl) * f), r1((x.r[1] + po) * f), r1(x.r[2] * f), r1(x.r[3] * f)]; });
    ['ausmalen', 'markieren', 'weg'].forEach(function(k){
      var g = a[k]; if (!g) return;
      g.x = r1((g.x + pl) * f); g.y = r1((g.y + po) * f); g.w = r1(g.w * f); g.h = r1(g.h * f);
    });
    return { cv:n, aufgabe:a };
  }
  function bildDaten(cv){
    var png = cv.toDataURL('image/png');
    if (png.length < 3600000) return png;
    var jpg = null;
    [0.9, 0.8, 0.7].some(function(q){ jpg = cv.toDataURL('image/jpeg', q); return jpg.length < 3600000; });
    return jpg;
  }
  /* Zuerst fragen, wie lange gespeichert wird; los(dauer) speichert */
  function fragen(los){
    var f = zeigen(kopf() +
      '<p>' + esc(tx('Das Rätsel wird auf dem Server gespeichert. Mit dem Link und QR-Code öffnen es die Kinder am Tablet oder Handy.')) + '</p>' +
      Labor.dauerHtml('dgDauer', 'raetsel') +
      '<p class="dg-meldung" aria-live="polite"></p>' +
      '<div class="dg-knoepfe"><button type="button" class="btn primary" data-los>' + esc(tx('Link und QR-Code erstellen')) + '</button></div>');
    Labor.dauerBinden(f, 'dgDauer', function(){ f.querySelector('.dg-meldung').textContent = ''; });
    var k = f.querySelector('[data-los]');
    k.addEventListener('click', function(){
      if (k.disabled) return;
      var d = Labor.dauerWert(f, 'dgDauer');
      if (d === null){ f.querySelector('.dg-meldung').textContent = tx('Wähle zuerst, wie lange das Rätsel gespeichert bleiben soll.'); return; }
      k.disabled = true; k.innerHTML = '<span class="lade" aria-hidden="true"></span>' + esc(tx('Wird gespeichert …'));
      los(d);
    });
  }
  function knopf(el, auftrag, fehler){
    if (!el) return;
    serverBereit().then(function(ok){ if (!ok) el.hidden = true; });
    el.addEventListener('click', function(){
      if (el.disabled) return;
      var a = auftrag(); if (!a || !a.blatt) return;
      fragen(function(dauer){ speichern(a, dauer); });
    });
    function speichern(a, dauer){
      var text = el.innerHTML; el.disabled = true; el.textContent = tx('Wird gespeichert …');
      function fertig(){ el.disabled = false; el.innerHTML = text; }
      Labor.blattErfassen(a.blatt, { weg:a.weg, messen:a.messen }).then(function(e){
        var aufgabe = Object.assign({}, e.daten || {});
        ['antworten', 'erfolg', 'stift', 'rotfolie', 'werkzeug'].forEach(function(k){ if (a[k] !== undefined) aufgabe[k] = a[k]; });
        var z = zurechtmachen(e.cv, aufgabe);
        var daten = { art:a.art, sprache:Labor.sprache, titel:a.titel || '', anleitung:a.anleitung || '', aufgabe:z.aufgabe, bild:bildDaten(z.cv), dauer:dauer };
        return fetch(SERVER, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(daten) }).then(function(r){
          return r.json().catch(function(){ return {}; }).then(function(j){ if (!r.ok || !j.id) throw { code:j.fehler || 'server' }; return j; });
        });
      }).then(function(j){ fertig(); ergebnis(j.id, a.art, j.ablauf, dauer); }, function(e){
        fertig();
        var c = e && e.code;
        if (!c && window.console) console.error(e);   // Antwort des Servers (c) ist kein Programmfehler
        var t = c === 'zuViele' ? tx('Gerade wurden sehr viele Rätsel gespeichert. Versuch es in einer Stunde nochmals.')
          : c === 'zuGross' ? tx('Das Rätsel ist zu gross zum Speichern.')
          : c ? tx('Das Rätsel konnte nicht gespeichert werden.') + ' (' + c + ')'
          : tx('Das Rätsel konnte nicht gespeichert werden. Prüfe die Internetverbindung und versuch es nochmals.');
        if (fenster && fenster.open) zeigen(kopf() + '<p>' + esc(t) + '</p>'); else if (fehler) fehler(t); else zeigen(kopf() + '<p>' + esc(t) + '</p>');
      });
    }
  }
  return { knopfHtml:knopfHtml, knopf:knopf, url:url, qrSvg:qrSvg };
})();
