/* Rätsellabor – «Digital lösen» (gemeinsamer Baustein der Generatoren)
   Ein Rätsel wird als Bild (wie im PDF) mit seinen Lösungen und der Bedienung auf dem eigenen Server gespeichert
   (api/digital.php); ein Link und QR-Code führen zur Spielseite …/D/<ID>/ (api/digital-seite.php mit
   gemeinsam/digital-spiel.js). Dort lösen die Kinder das Rätsel am Tablet oder Handy.

   Digital.knopfHtml(id)                 → Knopf für die Werkzeugleiste
   Digital.knopf(knopf, auftrag, fehler) → Klick: auftrag() liefert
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
  function ergebnis(id, art){
    var f = zeigen(kopf() +
      '<p>' + esc(tx('Mit diesem QR-Code oder Link öffnen die Kinder das Rätsel am Tablet oder Handy und lösen es dort – mit «Geschafft!» am Schluss.')) + '</p>' +
      '<div class="dg-qr">' + qrSvg(url(id), 220) + '</div>' +
      '<p class="dg-link"><a href="' + esc(url(id)) + '" target="_blank" rel="noopener">' + esc(linkText(id)) + '</a></p>' +
      '<div class="dg-knoepfe"><button type="button" class="btn klein" data-kopieren>' + esc(tx('Link kopieren')) + '</button>' +
        '<button type="button" class="btn klein" data-png>' + esc(tx('QR als Bild')) + '</button>' +
        '<a class="btn klein primary" href="' + esc(url(id)) + '" target="_blank" rel="noopener">' + esc(tx('Öffnen')) + '</a></div>' +
      '<p class="hinweis">' + esc(tx('Änderst du das Rätsel, erstelle den Link neu – dieser führt immer zu genau diesem Rätsel.')) + '</p>');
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
  // Leeren Rand unten wegschneiden (A4-Blätter sind oft nur halb voll); die Masse oben bleiben gleich
  function zuschneiden(cv){
    var w = cv.width, h = cv.height, c = cv.getContext('2d'), d, unten = h;
    try { d = c.getImageData(0, 0, w, h).data; } catch(e){ return cv; }
    zeilen: for (var y = h - 1; y >= 0; y--){
      for (var x = 0; x < w; x += 2){ var i = (y * w + x) * 4; if (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 245){ unten = y + 1; break zeilen; } }
    }
    var neuH = Math.min(h, unten + Math.round(w * 0.04));
    if (neuH > h - 8) return cv;
    var n = document.createElement('canvas'); n.width = w; n.height = Math.max(40, neuH);
    var nc = n.getContext('2d'); nc.fillStyle = '#fff'; nc.fillRect(0, 0, n.width, n.height); nc.drawImage(cv, 0, 0);
    return n;
  }
  function bildDaten(cv){
    var png = cv.toDataURL('image/png');
    if (png.length < 3600000) return png;
    var jpg = null;
    [0.9, 0.8, 0.7].some(function(q){ jpg = cv.toDataURL('image/jpeg', q); return jpg.length < 3600000; });
    return jpg;
  }
  function knopf(el, auftrag, fehler){
    if (!el) return;
    serverBereit().then(function(ok){ if (!ok) el.hidden = true; });
    el.addEventListener('click', function(){
      if (el.disabled) return;
      var a = auftrag(); if (!a || !a.blatt) return;
      var text = el.innerHTML; el.disabled = true; el.textContent = tx('Wird gespeichert …');
      function fertig(){ el.disabled = false; el.innerHTML = text; }
      Labor.blattErfassen(a.blatt, { weg:a.weg, messen:a.messen }).then(function(e){
        var aufgabe = Object.assign({}, e.daten || {});
        ['antworten', 'erfolg', 'stift', 'rotfolie', 'werkzeug'].forEach(function(k){ if (a[k] !== undefined) aufgabe[k] = a[k]; });
        var daten = { art:a.art, sprache:Labor.sprache, titel:a.titel || '', anleitung:a.anleitung || '', aufgabe:aufgabe, bild:bildDaten(zuschneiden(e.cv)) };
        return fetch(SERVER, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(daten) }).then(function(r){
          return r.json().catch(function(){ return {}; }).then(function(j){ if (!r.ok || !j.id) throw { code:j.fehler || 'server' }; return j.id; });
        });
      }).then(function(id){ fertig(); ergebnis(id, a.art); }, function(e){
        fertig();
        if (window.console) console.error(e);
        var c = e && e.code;
        var t = c === 'zuViele' ? tx('Gerade wurden sehr viele Rätsel gespeichert. Versuch es in einer Stunde nochmals.')
          : c === 'zuGross' ? tx('Das Rätsel ist zu gross zum Speichern.')
          : tx('Das Rätsel konnte nicht gespeichert werden. Prüfe die Internetverbindung und versuch es nochmals.');
        if (fehler) fehler(t); else zeigen(kopf() + '<p>' + esc(t) + '</p>');
      });
    });
  }
  return { knopfHtml:knopfHtml, knopf:knopf, url:url, qrSvg:qrSvg };
})();
