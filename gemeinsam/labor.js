/* Rätsellabor – Menü, Startseite und Wechsel zwischen den Rätselgeneratoren.

   Jeder Generator liegt in einem eigenen Ordner unter raetsel/ und meldet sich mit Labor.registriere() an:
     Labor.registriere({
       id: 'zahlen-suchsel',            // erscheint in der Adresse: …#zahlen-suchsel
       titel: 'Zahlen-Suchsel',
       kurz: 'ein Satz für das Menü',
       beschreibung: 'zwei, drei Sätze für die Startseite',
       merkmale: ['…', '…'],             // kleine Stichworte auf der Startseite
       symbol: '<svg …>',               // Symbol (zeichnet mit currentColor)
       css: 'raetsel/…/….css',          // eigenes Stylesheet, nur aktiv, solange der Generator offen ist
       html: '…',                       // Oberfläche des Generators
       start: function(bereich){ …; return function stopp(){ … }; }
     });
   Danach erscheint er automatisch im Menü und auf der Startseite.

   Für jedes Arbeitsblatt gilt: Titel und Arbeitsanweisung lassen sich an- und abwählen (Labor.blattSchalterHtml/
   Labor.blattSchalter in der Werkzeugleiste), und Eingabefelder enthalten keine Beispieltexte (kein placeholder).

   Grundsatz für alle Generatoren: Beim Neuladen der Seite beginnt alles frisch. Eingaben dürfen in sessionStorage
   oder localStorage liegen (z. B. damit sie beim Wechsel zu einem anderen Generator und zurück erhalten bleiben),
   aber start() löscht beim Laden der Seite alles. Damit nach einer neuen Version sicher die neuen Dateien kommen,
   schickt der Server Seite, Skripte und Stile mit «Cache-Control: no-cache» (.htaccess), und beim Hochladen
   bekommen Skripte und Stile eine Versionsnummer (?v=…, siehe .github/workflows/infomaniak.yml). */
var Labor = (function(){
  'use strict';
  var liste = [], aktiv = null, css = {}, $ = function(s){ return document.querySelector(s); };
  // Versionsnummer, die beim Hochladen an labor.js gehängt wird (…/labor.js?v=1a2b3c4d) – gilt auch für die Stile der Generatoren
  var VERSION = (function(){ try { var m = /[?&]v=([\w-]+)/.exec(document.currentScript.src); return m ? m[1] : ''; } catch(e){ return ''; } })();

  /* ---------- Sprachen: Deutsch (Original), Englisch, Französisch ----------
     Die Sprache bestimmt ein kleines Skript im <head> von index.html (Adresse ?lang=en, sonst die gespeicherte Wahl,
     sonst die Sprache des Browsers, wenn er kein Deutsch kann) und schreibt sie in <html lang>. Für Englisch und
     Französisch lädt labor.js gleich danach die Wörterbücher (gemeinsam/sprachen/*.js, je Generator eine Datei) – noch
     bevor die Generatoren laden, damit auch ihre Tabellen übersetzt sind. Der deutsche Text ist der Schlüssel:
     Labor.woerter('suchsel', { 'Lösung zeigen':['Show solution', 'Afficher la solution', 'Mostra la soluzione'], … }).
     In den Generatoren: var tx = Labor.uebersetzer('suchsel'); … tx('Lösung zeigen') bzw. tx('<p>Text <b>fett</b></p>')
     oder mit Platzhaltern tx('Seite {i} von {n}', { i:2, n:3 })
     – bei HTML werden die Textstücke zwischen den Tags (und title/aria-label/alt) einzeln übersetzt. Fehlt eine
     Übersetzung, bleibt der deutsche Text. Ein Sprachwechsel lädt die Seite neu; die Eingaben bleiben dabei erhalten. */
  var SPRACHEN = [['de', 'Deutsch'], ['en', 'English'], ['fr', 'Français'], ['it', 'Italiano']];
  var SPRACHE = (function(){ var l = String(document.documentElement.lang || '').slice(0, 2).toLowerCase(); return l === 'en' || l === 'fr' || l === 'it' ? l : 'de'; })();
  var SPRACH_SPEICHER = 'labor-sprache', SPRACH_WECHSEL = 'labor-sprachwechsel';
  var SPRACHDATEIEN = ['labor', 'bausteine', 'zahlen-suchsel', 'suchsel', 'rebus', 'qr-code', 'labyrinth', 'emoji-rechnen', 'puzzle', 'geheimschrift',
    'triomino', 'kreuzwort', 'fleissner', 'kette', 'drehscheiben', 'codeschloss', 'regenbogen', 'rotfolie', 'folien', 'schiebefenster', 'legekaertchen',
    'blickwinkel', 'uhren', 'nonogramm', 'textformen', 'morsecode', 'plaettchen', 'schuettelwoerter', 'fallbuchstaben', 'buchstabenteile', 'skytale',
    'richtungssuchsel', 'schachraetsel', 'faltraetsel', 'sudoku', 'koordinaten', 'gegenlicht', 'ziffern-verbinden', 'anlautscheiben', 'streifenraetsel'];
  if (SPRACHE !== 'de' && document.readyState === 'loading'){
    try { SPRACHDATEIEN.forEach(function(n){ document.write('<script src="gemeinsam/sprachen/' + n + '.js' + (VERSION ? '?v=' + VERSION : '') + '"><\/script>'); }); } catch(e){}
  }
  var WB = {}, FEHLT = {};
  function wbSchluessel(k){ return String(k).replace(/\s+/g, ' ').trim(); }
  // Französisch: geschütztes Leerzeichen vor : ; ! ? » und nach «
  function frTypo(t){ return String(t).replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); }
  function woerter(bereich, d){
    var i = SPRACHE === 'en' ? 0 : SPRACHE === 'fr' ? 1 : SPRACHE === 'it' ? 2 : -1;
    if (i < 0) return;
    var z = WB[bereich] || (WB[bereich] = {});
    Object.keys(d).forEach(function(k){ var v = d[k]; v = v && v[i]; if (typeof v === 'string') z[wbSchluessel(k)] = i === 1 ? frTypo(v) : v; });
  }
  function nachschlagen(bereich, k){
    var g = WB[bereich], c = WB.labor;
    if (g && Object.prototype.hasOwnProperty.call(g, k)) return g[k];
    if (c && Object.prototype.hasOwnProperty.call(c, k)) return c[k];
    (FEHLT[bereich] || (FEHLT[bereich] = {}))[k] = 1;
    return null;
  }
  function textStueck(bereich, s){
    if (!/[A-Za-zÄÖÜäöüß]/.test(s)) return s;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), u = nachschlagen(bereich, wbSchluessel(m[2]));
    return u === null ? s : m[1] + u + m[3];
  }
  function tagStueck(bereich, s){
    return s.replace(/\b(title|aria-label|alt|label)="([^"]*)/g, function(_, a, v){ return a + '="' + textStueck(bereich, v).replace(/"/g, '&quot;'); });
  }
  // Text oder HTML (auch Stücke davon, z. B. '">Lösung</b>') übersetzen
  function uebersetze(bereich, s){
    if (SPRACHE === 'de' || s === null || s === undefined) return s;
    s = String(s);
    var a = s.indexOf('<'), b = s.indexOf('>');
    if (a < 0 && b < 0) return /="/.test(s) ? tagStueck(bereich, s) : textStueck(bereich, s);   // Stück eines Tags: ' aria-label="Brett'
    var aus = '', i = 0, imTag = b >= 0 && (a < 0 || b < a);
    while (i < s.length){
      if (imTag){ var e = s.indexOf('>', i); if (e < 0) e = s.length - 1; aus += tagStueck(bereich, s.slice(i, e + 1)); i = e + 1; imTag = false; }
      else { var n = s.indexOf('<', i); if (n < 0) n = s.length; aus += textStueck(bereich, s.slice(i, n)); i = n; imTag = true; }
    }
    return aus;
  }
  // tx('Seite {i} von {n}', { i:2, n:3 }): Platzhalter nach dem Übersetzen einsetzen (Werte werden nicht übersetzt)
  function einsetzen(s, w){ return w ? String(s).replace(/\{(\w+)\}/g, function(m, k){ return Object.prototype.hasOwnProperty.call(w, k) ? w[k] : m; }) : s; }
  function uebersetzer(bereich){ return function tx(s, w){ return einsetzen(uebersetze(bereich, s), w); }; }
  var txL = uebersetzer('labor');
  // Fertiges DOM übersetzen (Texte und title/aria-label/alt/label), z. B. die Startseite aus index.html
  function uebersetzeDom(wurzel, bereich){
    if (SPRACHE === 'de' || !wurzel) return;
    function attr(n){ ['title', 'aria-label', 'alt', 'label'].forEach(function(a){ if (n.hasAttribute(a)) n.setAttribute(a, textStueck(bereich, n.getAttribute(a))); }); }
    var w = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode:function(n){
      return n.nodeType === 1 && (/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.tagName) || n.getAttribute('translate') === 'no') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } }), n;
    if (wurzel.nodeType === 1) attr(wurzel);
    while ((n = w.nextNode())){ if (n.nodeType === 1) attr(n); else n.nodeValue = textStueck(bereich, n.nodeValue); }
  }
  // Sprache wechseln: Wahl speichern, Seite ohne ?lang neu laden; die Eingaben bleiben (siehe frischStarten)
  function spracheWechseln(l){
    if (l === SPRACHE) return;
    try { localStorage.setItem(SPRACH_SPEICHER, l); sessionStorage.setItem(SPRACH_WECHSEL, '1'); } catch(e){}
    var q = location.search.replace(/([?&])(lang|sprache)=[a-z]{2}&?/gi, '$1').replace(/[?&]$/, '');
    // Gleiche Adresse (z. B. …/#suchsel): replace() spränge nur zur Marke, ohne neu zu laden – dann ausdrücklich neu laden
    if (q === location.search) location.reload();
    else location.replace(location.pathname + q + location.hash);
  }
  function sprachwahlHtml(klasse){
    return '<div class="sprachwahl ' + (klasse || '') + '" role="group" aria-label="' + esc(txL('Sprache')) + '">' + SPRACHEN.map(function(x){
      return '<button type="button" lang="' + x[0] + '" data-sprache="' + x[0] + '" title="' + x[1] + '"' + (x[0] === SPRACHE ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + x[0].toUpperCase() + '</button>';
    }).join('') + '</div>';
  }

  /* Schnittlinien – überall gleich, wie in den Word-Vorlagen: 50 % Grau, ½ Punkt dick, gestrichelt.
     Labor.schnitt(proMm, farbe) → SVG-Attribute (stroke …) für eine Schnittlinie; proMm = SVG-Einheiten je Millimeter
     (Blattpixel: Labor.PX_MM, 703 Pixel = 186 mm wie im PDF); farbe nur, wo man sie wählen kann (Domino).
     In CSS: var(--schnitt-breite) dashed var(--schnitt-farbe). */
  var PX_MM = 703 / 186, SCHNITT = { farbe:'#808080', breite:0.5 * 25.4 / 72, strich:1.6, luecke:1.1 };
  function schnitt(proMm, farbe){
    var k = proMm || PX_MM, r = function(x){ return String(Math.round(x * 1000) / 1000); };
    return 'stroke="' + (farbe || SCHNITT.farbe) + '" stroke-width="' + r(SCHNITT.breite * k) + '" stroke-dasharray="' + r(SCHNITT.strich * k) + ' ' + r(SCHNITT.luecke * k) + '"';
  }

  function registriere(r){ liste.push(r); }
  // Menü und Startseite: Generatoren alphabetisch nach dem Titel in der gewählten Sprache
  function alphabetisch(){
    return liste.slice().sort(function(a, b){ return titelVon(a).localeCompare(titelVon(b), SPRACHE, { sensitivity:'base' }); });
  }
  function finde(id){ for (var i = 0; i < liste.length; i++) if (liste[i].id === id) return liste[i]; return null; }
  function esc(t){ return String(t).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }

  /* ---------- Menü ---------- */
  var knopf, menue;
  function baueMenue(){
    // Titel in allen vier Sprachen, die gewählte zuerst (so findet man die Sprachwahl in jeder Sprache)
    var namen = { de:'Sprache', en:'Language', fr:'Langue', it:'Lingua' }, titel = [SPRACHE].concat(['de', 'en', 'fr', 'it'].filter(function(l){ return l !== SPRACHE; }))
      .map(function(l){ return '<span lang="' + l + '">' + namen[l] + '</span>'; }).join(' · ');
    var html = '<div class="menue-gruppe menue-sprache"><p class="menue-titel" translate="no">' + titel + '</p>' + sprachwahlHtml('gross') + '</div>' +
      '<div class="menue-gruppe"><p class="menue-titel">' + txL('Übersicht') + '</p><ul class="menue-liste">' +
      '<li><a class="menue-link" href="#start" data-ziel=""><span class="sym" aria-hidden="true">' + HAUS + '</span>' +
      '<span><b>' + txL('Startseite') + '</b><small>' + txL('Was das Rätsellabor kann') + '</small></span></a></li></ul></div>' +
      '<div class="menue-gruppe"><p class="menue-titel">' + txL('Rätselgeneratoren') + '</p><ul class="menue-liste">';
    alphabetisch().forEach(function(r){
      html += '<li><a class="menue-link" href="#' + r.id + '" data-ziel="' + r.id + '"><span class="sym" aria-hidden="true">' + r.symbol + '</span>' +
        '<span><b>' + esc(titelVon(r)) + '</b><small>' + esc(uebersetze(r.id, r.kurz)) + '</small></span></a></li>';
    });
    html += '</ul><p class="menue-bald">' + txL('Weitere Generatoren folgen.') + '</p></div>';
    menue.innerHTML = html;
  }
  function menueAuf(){
    menue.hidden = false; knopf.setAttribute('aria-expanded', 'true');
    var a = menue.querySelector('[aria-current="page"]') || menue.querySelector('a');
    if (a) a.focus();
  }
  function menueZu(fokus){
    if (menue.hidden) return;
    menue.hidden = true; knopf.setAttribute('aria-expanded', 'false');
    if (fokus) knopf.focus();
  }

  /* ---------- Startseite ---------- */
  function titelVon(r){ return uebersetze(r.id, r.titel); }
  function vorschauBild(id, l){ return 'gemeinsam/vorschau/' + id + '.' + l + '.webp' + (VERSION ? '?v=' + VERSION : ''); }
  function baueStartseite(){
    var karten = '';
    alphabetisch().forEach(function(r){
      // Suche: übersetzter und deutscher Titel, dazu frühere Namen (r.frueher), damit man den Generator auch unter dem alten Namen findet
      // Kachel: Beispielrätsel oben rechts (Bild aus gemeinsam/vorschau/<id>.<sprache>.webp, blendet nach unten und links aus),
      // darunter Titel, kurzer Erklärtext und Knopf
      karten += '<a class="raetsel-karte" href="#' + r.id + '" data-suche="' + esc(titelSuche(titelVon(r)) + ' ' + titelSuche(r.titel) + (r.frueher ? ' ' + titelSuche(r.frueher) : '')) + '" title="' + esc(uebersetze(r.id, r.beschreibung)) + '">' +
        '<span class="karte-bild" aria-hidden="true"><img src="' + vorschauBild(r.id, SPRACHE) + '" alt="" loading="lazy" decoding="async" data-id="' + r.id + '"></span>' +
        '<span class="karte-text"><h3>' + esc(titelVon(r)) + '</h3><p>' + esc(uebersetze(r.id, r.kurz)) + '</p></span>' +
        '<span class="oeffnen">' + txL('Öffnen →') + '</span></a>';
    });
    $('#raetselKarten').innerHTML = karten;
    // Fehlt das Bild in der Sprache: deutsches Bild; fehlt auch das: nur das Symbol
    [].forEach.call(document.querySelectorAll('#raetselKarten .karte-bild img'), function(img){
      img.addEventListener('error', function(){
        if (SPRACHE !== 'de' && img.src.indexOf('.de.webp') < 0){ img.src = vorschauBild(img.getAttribute('data-id'), 'de'); return; }
        img.closest('.karte-bild').classList.add('ohne');
      });
    });
  }
  /* Suche auf der Startseite: nach dem Titel des Generators. Mit jedem Buchstaben bleiben weniger Karten übrig.
     Gross/klein, Umlaute (ä = a = ae), ß, Leerzeichen und Bindestriche spielen keine Rolle. */
  function titelSuche(t){
    return String(t || '').toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/([aou])e/g, '$1').replace(/[^a-z0-9]/g, '');
  }
  function sucheFiltern(){
    var feld = $('#sucheFeld'), q = titelSuche(feld.value), n = 0;
    [].forEach.call(document.querySelectorAll('#raetselKarten .raetsel-karte'), function(k){
      var passt = !q || (k.getAttribute('data-suche') || '').indexOf(q) >= 0;
      k.hidden = !passt;
      if (passt) n++;
    });
    $('#sucheWeg').hidden = !feld.value;
    $('#sucheLeer').hidden = n > 0;
    $('#sucheTreffer').textContent = q ? (n ? n + txL(n === 1 ? ' Generator gefunden' : ' Generatoren gefunden') : txL('Kein Generator gefunden')) : '';
  }
  function sucheEinrichten(){
    var feld = $('#sucheFeld');
    if (!feld) return;
    feld.value = '';
    feld.addEventListener('input', sucheFiltern);
    feld.addEventListener('keydown', function(e){
      if (e.key === 'Enter'){   // Eingabetaste: ersten Treffer öffnen
        var k = document.querySelector('#raetselKarten a.raetsel-karte:not([hidden])');
        if (k && feld.value.trim()){ e.preventDefault(); location.hash = k.getAttribute('href'); }
      } else if (e.key === 'Escape' && feld.value){ e.preventDefault(); feld.value = ''; sucheFiltern(); }
    });
    $('#sucheWeg').addEventListener('click', function(){ feld.value = ''; sucheFiltern(); feld.focus(); });
    sucheFiltern();
  }
  /* ---------- Wechsel zwischen Startseite und Generatoren ---------- */
  function ladeCss(r, fertig){
    if (!r.css){ fertig(); return; }
    var l = css[r.id];
    if (l){ l.disabled = false; fertig(); return; }
    l = css[r.id] = document.createElement('link');
    l.rel = 'stylesheet'; l.href = r.css + (VERSION ? (r.css.indexOf('?') < 0 ? '?' : '&') + 'v=' + VERSION : '');
    var einmal = false; function los(){ if (!einmal){ einmal = true; fertig(); } }
    l.onload = los; l.onerror = los; setTimeout(los, 3000);
    document.head.appendChild(l);
  }
  function markiere(id){
    [].forEach.call(menue.querySelectorAll('.menue-link'), function(a){
      if (a.getAttribute('data-ziel') === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
  function schliesseAktiv(){
    if (!aktiv) return;
    try { if (typeof aktiv.stopp === 'function') aktiv.stopp(); } catch(e){ console.error(e); }
    if (css[aktiv.r.id]) css[aktiv.r.id].disabled = true;
    $('#raetselBereich').innerHTML = '';
    aktiv = null;
  }
  function route(){
    var id = (location.hash || '').replace(/^#/, ''), r = finde(id), bereich = $('#raetselBereich');
    menueZu(false);
    if (aktiv && aktiv.r === r) return;
    schliesseAktiv();
    if (!r){
      bereich.hidden = true; $('#startseite').hidden = false; $('#kopfPfad').hidden = true;
      document.title = txL('Rätsellabor'); markiere(''); window.scrollTo(0, 0);
      return;
    }
    // Kopfzeile: Name des Generators als Link zu seiner Übersicht, dahinter auf Wunsch die gewählte Unterseite (Labor.pfadUnter)
    $('#startseite').hidden = true; $('#kopfPfad').hidden = false;
    $('#kopfPfad').innerHTML = '<a class="pfad-link" href="#' + r.id + '" data-uebersicht>' + esc(titelVon(r)) + '</a><span class="pfad-unter" hidden></span>';
    document.title = titelVon(r) + ' – ' + txL('Rätsellabor'); markiere(r.id);
    ladeCss(r, function(){
      if ((location.hash || '').replace(/^#/, '') !== r.id || aktiv) return;   // inzwischen weitergeklickt
      bereich.innerHTML = r.html; bereich.hidden = false; window.scrollTo(0, 0);
      aktiv = { r:r, stopp:null };
      try { aktiv.stopp = r.start(bereich); } catch(e){ console.error(e); }
      var h = bereich.querySelector('h1');
      if (h){ h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll:true }); } catch(e){} }
    });
  }

  // Unterseite in der Kopfzeile zeigen («Geheimschriften › Morse-Code»); leer = keine
  function pfadUnter(t){ var u = $('#kopfPfad .pfad-unter'); if (!u) return; u.textContent = t || ''; u.hidden = !t; }
  /* «Zur Übersicht»: Klick auf den Namen des Generators (Kopfzeile oder Titel mit data-uebersicht), während er schon offen ist.
     Der Generator hört auf das Ereignis «labor:uebersicht» an seinem Bereich und zeigt wieder seine Auswahl
     (z. B. alle Geheimschriften). Die Eingaben bleiben. */
  function zurUebersicht(e){
    var a = e.target.closest && e.target.closest('[data-uebersicht]');
    if (!a || !aktiv || e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if ((a.getAttribute('href') || '') !== '#' + aktiv.r.id) return;
    e.preventDefault(); menueZu(false);
    var b = $('#raetselBereich'), ev;
    try { ev = new CustomEvent('labor:uebersicht'); } catch(x){ ev = document.createEvent('Event'); ev.initEvent('labor:uebersicht', false, false); }
    b.dispatchEvent(ev); window.scrollTo(0, 0);
  }

  /* Neu laden = frisch anfangen: gespeicherte Eingaben und Einstellungen aller Generatoren löschen. Es bleiben: die Sprache,
     die Schrift der Blätter (samt selbst gewählter Basisschrift-Datei) und der Lösungsstand bei «Digital lösen»
     (digital-<ID>: Die Seiten zum Lösen liegen auf derselben Website, z. B. auf einem geteilten Schulgerät). */
  function bleibt(k){ return k === SPRACH_SPEICHER || k === SCHRIFT_SPEICHER || k === BASIS_SPEICHER || /^digital-/.test(k); }
  function frischStarten(){
    var wechsel = false;
    try { wechsel = sessionStorage.getItem(SPRACH_WECHSEL) === '1'; sessionStorage.removeItem(SPRACH_WECHSEL); } catch(e){}
    if (wechsel) return;   // Neu geladen wegen Sprachwechsel oder neuer Version: Eingaben behalten
    try { sessionStorage.clear(); } catch(e){}
    try { for (var i = localStorage.length - 1; i >= 0; i--){ var k = localStorage.key(i); if (k !== null && !bleibt(k)) localStorage.removeItem(k); } } catch(e){}
  }

  /* ---------- Neue Version auf dem Server? ----------
     Das Labor wechselt zwischen den Generatoren, ohne die Seite neu zu laden. Ist sie schon länger offen und gibt es
     inzwischen eine neue Version, liefe sonst das alte Skript (mit neuen Stilen). Beim Hochladen schreibt der Workflow
     die Versionsnummer in version.txt; das Labor fragt sie ab, wenn man zur Seite zurückkehrt und alle 10 Minuten.
     Ist sie neu, bietet ein Hinweis «Neu laden» an – nie von selbst, damit keine Eingaben verloren gehen. Beim Neuladen
     über den Hinweis bleiben die Eingaben erhalten (wie beim Sprachwechsel). */
  var neueVersion = false;
  function versionPruefen(){
    if (!VERSION || neueVersion || !window.fetch || document.hidden) return;
    fetch('version.txt?t=' + Date.now(), { cache:'no-store' }).then(function(r){ return r.ok ? r.text() : ''; }).then(function(t){
      t = String(t || '').trim();
      if (!/^[\w-]{4,40}$/.test(t) || t === VERSION) return;
      neueVersion = true;
      var h = document.createElement('div');
      h.className = 'labor-neu'; h.setAttribute('role', 'status');
      h.innerHTML = '<span>' + txL('Es gibt eine neue Version des Rätsellabors.') + '</span><button type="button" class="btn klein primary">' + txL('Neu laden') + '</button>';
      h.querySelector('button').addEventListener('click', function(){ try { sessionStorage.setItem(SPRACH_WECHSEL, '1'); } catch(e){} location.reload(); });
      document.body.appendChild(h);
    }).catch(function(){});
  }
  function wechsel(){ route(); }

  function start(){
    frischStarten();
    // gewählte Sprache merken (auch wenn sie über ?lang=… kam)
    try { if (localStorage.getItem(SPRACH_SPEICHER) !== SPRACHE && (SPRACHE !== 'de' || localStorage.getItem(SPRACH_SPEICHER))) localStorage.setItem(SPRACH_SPEICHER, SPRACHE); } catch(e){}
    knopf = $('#menueKnopf'); menue = $('#menue');
    ['.labor-kopf', '#startseite', '.labor-fuss'].forEach(function(s){ uebersetzeDom($(s), 'labor'); });
    // Texte aus den Stilen (::before/::after) als CSS-Variablen übersetzen; die Stile haben den deutschen Text als Ersatz
    if (SPRACHE !== 'de') [
      ['keine-woerter', 'labor', 'Noch keine Wörter – übernimm Vorschläge oder füge eigene hinzu.'],
      ['loslassen', 'labor', 'Loslassen: Liste übernehmen'],
      ['veraltet-sb', 'suchsel', 'Eingaben geändert – «Suchsel erstellen» klicken, um das Feld zu aktualisieren.'],
      ['veraltet-zs', 'zahlen-suchsel', 'Eingaben geändert – «Suchsel erstellen» klicken, um das Feld zu aktualisieren.'],
      ['veraltet-qr', 'qr-code', 'Eingaben geändert – «QR-Code erstellen» klicken, um das Blatt zu aktualisieren.'],
      ['veraltet-rs', 'richtungssuchsel', 'Eingaben geändert – «Richtungs-Suchsel erstellen» klicken, um das Feld zu aktualisieren.'],
      ['veraltet-lb', 'labyrinth', 'Eingaben geändert – «Labyrinth erstellen» klicken, um es zu aktualisieren.']
    ].forEach(function(x){ var t = uebersetze(x[1], x[2]); if (t !== x[2]) document.documentElement.style.setProperty('--t-' + x[0], JSON.stringify(t)); });
    var kopfWahl = $('#kopfSprache'); if (kopfWahl) kopfWahl.innerHTML = sprachwahlHtml();
    document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-sprache]'); if (b) spracheWechseln(b.getAttribute('data-sprache')); });
    document.addEventListener('click', zurUebersicht);
    document.documentElement.classList.remove('sprache-wartet');
    baueMenue(); baueStartseite(); sucheEinrichten();
    schlossEinrichten();
    knopf.addEventListener('click', function(e){ e.stopPropagation(); if (menue.hidden) menueAuf(); else menueZu(true); });
    document.addEventListener('click', function(e){ if (!menue.hidden && !menue.contains(e.target) && !knopf.contains(e.target)) menueZu(false); });
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && !menue.hidden) menueZu(true); });
    menue.addEventListener('click', function(e){ var a = e.target.closest('a'); if (a && a.getAttribute('href') === location.hash) menueZu(true); });
    window.addEventListener('hashchange', wechsel);
    document.addEventListener('visibilitychange', versionPruefen);
    setInterval(versionPruefen, 10 * 60 * 1000);
    route();
  }

  /* Knopf «Buchstabenschloss» in der Kopfleiste: Tafel mit den Rädern (gemeinsam/schloss.js), in jedem Generator */
  var SCHLOSS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10.5" rx="2.2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/></svg>';
  function schlossEinrichten(){
    if (typeof Buchstabenschloss === 'undefined' || !Buchstabenschloss.tafel) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'schloss-knopf'; b.id = 'schlossKnopf';
    b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'schlossTafel');
    b.title = txL('Räder des Buchstabenschlosses von myEscapeBox ein- oder ausblenden');
    b.innerHTML = SCHLOSS + '<span class="schloss-knopf-text">' + txL('Buchstabenschloss') + '</span>';
    knopf.parentNode.insertBefore(b, knopf);
    var t = Buchstabenschloss.tafel(txL, SPRACHE, esc);
    document.body.appendChild(t);
    function zeigen(auf){ t.hidden = !auf; b.setAttribute('aria-expanded', String(auf)); if (auf) menueZu(false); }
    b.addEventListener('click', function(e){ e.stopPropagation(); zeigen(t.hidden); });
    t.querySelector('.schloss-tafel-zu').addEventListener('click', function(){ zeigen(false); b.focus(); });
  }

  var HAUS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/></svg>';

  /* ---------- Helfer für alle Generatoren ---------- */
  // Läuft die Seite als Claude-Artefakt? Dort gibt es kein Drucken, dafür Download und Claude.
  function imArtefakt(){ return !!(window.claude && typeof window.claude.use === 'function'); }
  var faehig = {};
  function claude(name){
    if (!imArtefakt()) return Promise.resolve(null);
    if (!faehig[name]) faehig[name] = Promise.resolve(window.claude.use(name)).catch(function(){ return null; });
    return faehig[name];
  }
  // Alle aktiven Stilregeln der Seite (für eine gespeicherte Datei)
  function sammleCss(){
    return [].map.call(document.styleSheets, function(s){
      if (s.disabled) return '';
      try { return [].map.call(s.cssRules, function(r){ return r.cssText; }).join('\n'); } catch(e){ return ''; }
    }).join('\n');
  }
  // Ein Arbeitsblatt als eigenständige HTML-Datei, die man öffnet und druckt
  function blattDatei(titel, inhalt, extraCss){
    var css = sammleCss() + '\n' + (extraCss || '') +
      '\nbody{display:block;background:#F4F7F9}body::before{display:none}.seite{max-width:960px;margin:0 auto;padding:18px;display:grid;gap:22px}' +
      '.leiste{display:flex;align-items:center;gap:12px;flex-wrap:wrap;color:#6B7280;font-size:.9rem}' +
      '@media print{.leiste{display:none}.seite{max-width:none;padding:0;display:block}.neue-seite{break-before:page}}';
    return '<!DOCTYPE html>\n<html lang="' + SPRACHE + '">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      '<title>' + esc(titel) + '</title>\n' +
      '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Andika:wght@400;700&family=Fredoka:wght@500;600&family=Inter:wght@400;500;600;700&display=swap">\n' + schriftLinkHtml() +
      '<style>' + css + '</style>\n</head>\n<body>\n<div class="seite">\n' +
      '<div class="leiste"><button class="btn primary" onclick="window.print()">' + txL('Drucken') + '</button><span>' + txL('Tipp: Im Druckdialog «Hintergrundgrafiken» einschalten, damit Farben mitgedruckt werden.') + '</span></div>\n' +
      inhalt + '\n</div>\n</body>\n</html>\n';
  }
  /* Schalter «Titel» und «Arbeitsanweisung» für die Werkzeugleiste über dem Blatt – in jedem Generator gleich.
     blattSchalterHtml() kommt in die Werkzeugleiste, blattSchalter() verbindet die Häkchen mit opt.titelAn und
     opt.anleitungAn (Standard: beide an) und ruft nachher() auf, damit der Generator das Blatt neu zeichnet. */
  function blattSchalterHtml(){
    return schriftWahlHtml() + txL('<label class="blatt-schalter"><input type="checkbox" data-blatt="titelAn"> Titel</label>') +
      txL('<label class="blatt-schalter"><input type="checkbox" data-blatt="anleitungAn"> Arbeitsanweisung</label>');
  }
  function blattSchalter(bereich, opt, nachher){
    schriftNachher = nachher; schriftBereich = bereich;
    [].forEach.call(bereich.querySelectorAll('.schrift-wahl'), schriftFeld);
    [].forEach.call(bereich.querySelectorAll('input[data-blatt]'), function(c){
      var k = c.getAttribute('data-blatt');
      if (typeof opt[k] !== 'boolean') opt[k] = true;
      c.checked = opt[k];
      c.addEventListener('change', function(){ opt[k] = c.checked; if (nachher) nachher(); });
    });
  }
  /* ---------- Schrift der Arbeitsblätter (in allen Generatoren gleich) ----------
     Die Wahl gilt für alle Generatoren und bleibt gespeichert. Sie setzt drei CSS-Variablen, die die Blätter verwenden:
     --blatt-schrift (Text, Standard Inter), --blatt-buchstaben (Rätselbuchstaben, Standard Andika), --blatt-display
     (Zierschrift, Standard Fredoka). Schriften kommen von Google Fonts und werden erst geladen, wenn man sie braucht.
     Im Suchfeld kann man auch eine beliebige andere Schrift von Google Fonts eintippen.
     Ausnahme: die Deutschschweizer Basisschrift (DCH-Basisschrift, unverbunden, © D-EDK). Für das Online-Tool liegt die
     Erlaubnis vor: Sie kommt als Webschrift vom eigenen Server (gemeinsam/schriften/DCH-Basisschrift.woff2, @font-face in
     labor.css), niemand muss sie installieren. Die Datei steht nicht im öffentlichen Repository – das Hochladen auf
     Infomaniak legt sie aus dem GitHub-Secret BASISSCHRIFT bereit. Ist sie installiert, kommt sie vom Computer. Fehlt sie
     auf dem Server (z. B. im Claude-Artefakt), kann man die Datei wie früher einmal auswählen; sie bleibt dann nur in
     diesem Browser. */
  var BASIS = 'DCH Basisschrift', BASIS_DATEI = 'DCH Basisschrift Datei', BASIS_SPEICHER = 'labor-basisschrift-datei', BASIS_URL = 'gemeinsam/schriften/DCH-Basisschrift.woff2';
  var SCHRIFTEN = [
    { id:'standard', name:'Standard', info:'Inter, Rätselbuchstaben in Andika' },
    { id:'basisschrift', name:'Basisschrift', info:'Deutschschweizer Basisschrift, unverbunden', familie:BASIS, lokal:true,
      stapel:"'" + BASIS + "','" + BASIS_DATEI + "',Andika,system-ui,sans-serif" },
    { id:'grundschrift', name:'Grundschrift', info:'aufrechte Schulschrift, unverbunden', familie:'Playwrite DE Grund', gf:'Playwrite+DE+Grund:wght@100..400' },
    { id:'andika', name:'Andika', info:'klar unterscheidbare Buchstaben, für Leseanfänger', familie:'Andika', gf:'Andika:wght@400;700' },
    { id:'atkinson', name:'Atkinson Hyperlegible', info:'besonders gut lesbar, auch bei Sehschwäche', familie:'Atkinson Hyperlegible', gf:'Atkinson+Hyperlegible:wght@400;700' },
    { id:'lexend', name:'Lexend', info:'ruhig und leicht zu lesen', familie:'Lexend', gf:'Lexend:wght@400;600;700' },
    { id:'nunito', name:'Nunito', info:'rund und freundlich', familie:'Nunito', gf:'Nunito:wght@400;600;700' },
    { id:'fredoka', name:'Fredoka', info:'rund und kräftig, für Titel', familie:'Fredoka', gf:'Fredoka:wght@400;500;600;700' },
    { id:'comic', name:'Comic Neue', info:'verspielt, wie gezeichnet', familie:'Comic Neue', gf:'Comic+Neue:wght@400;700' },
    { id:'patrick', name:'Patrick Hand', info:'wie von Hand geschrieben', familie:'Patrick Hand', gf:'Patrick+Hand' },
    { id:'merriweather', name:'Merriweather', info:'mit Serifen, wie in einem Buch', familie:'Merriweather', gf:'Merriweather:wght@400;700' }
  ];
  var SCHRIFT_SPEICHER = 'labor-schrift';
  var schriftGewaehlt = (function(){ try { return JSON.parse(localStorage.getItem(SCHRIFT_SPEICHER)) || null; } catch(e){ return null; } })();
  var schriftNachher = null, schriftBereich = null, schriftZaehler = 0;
  function gfName(f){ return encodeURIComponent(f.trim()).replace(/%20/g, '+'); }
  function schriftStapel(f){ return "'" + String(f).replace(/['"\\;{}<>]/g, '') + "',Andika,system-ui,sans-serif"; }
  function stapelVon(s){ return s.stapel || schriftStapel(s.familie); }
  function googleSchrift(f){ return { id:'google', name:f, info:txL('von Google Fonts'), familie:f, gf:gfName(f) }; }
  function aktuelleSchrift(){
    var g = schriftGewaehlt;
    if (g && g.id === 'google' && g.familie) return googleSchrift(g.familie);
    return (g && SCHRIFTEN.filter(function(s){ return s.id === g.id; })[0]) || SCHRIFTEN[0];
  }
  var schriftLinks = {};
  function schriftLink(s){
    if (!s.gf) return Promise.resolve();
    var href = 'https://fonts.googleapis.com/css2?family=' + s.gf + '&display=swap';
    if (!schriftLinks[href]) schriftLinks[href] = new Promise(function(ok, fehler){
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.setAttribute('data-blatt-schrift', s.familie);
      l.onload = function(){ ok(); };
      l.onerror = function(){ l.remove(); delete schriftLinks[href]; fehler(new Error('Schrift nicht gefunden')); };
      document.head.appendChild(l);
    });
    return schriftLinks[href];
  }
  // Basisschrift aus einer selbst gewählten Datei (im Browser gespeichert) → Promise<true|false>
  var basisDatei = null;
  function basisDateiLaden(daten){
    if (!daten){ try { daten = localStorage.getItem(BASIS_SPEICHER); } catch(e){} }
    if (!daten || !window.FontFace || !document.fonts) return Promise.resolve(false);
    if (basisDatei && basisDatei.daten === daten) return basisDatei.p;
    var bytes; try { bytes = Uint8Array.from(atob(daten), function(c){ return c.charCodeAt(0); }); } catch(e){ return Promise.resolve(false); }
    var ff = new FontFace(BASIS_DATEI, bytes.buffer);
    basisDatei = { daten:daten, p:ff.load().then(function(f){ document.fonts.add(f); return true; }, function(){ return false; }) };
    return basisDatei.p;
  }
  function basisInstalliert(){
    if (!document.fonts || !document.fonts.load) return Promise.resolve(false);
    return document.fonts.load("20px '" + BASIS + "'").then(function(r){ return !!(r && r.length && r[0].status === 'loaded'); }, function(){ return false; });
  }
  function basisFehlt(){ var e = new Error('Die Basisschrift ist auf diesem Computer nicht installiert'); e.code = 'basisFehlt'; return e; }
  function schriftLaden(s){
    if (s.lokal) return basisInstalliert().then(function(da){ return da || basisDateiLaden(); }).then(function(ok){ if (!ok) throw basisFehlt(); });
    return schriftLink(s).then(function(){
      if (!s.familie || !document.fonts || !document.fonts.load) return;
      var f = "'" + s.familie + "'";
      return Promise.all([document.fonts.load('400 20px ' + f), document.fonts.load('700 20px ' + f)]).then(function(r){ if (!r[0].length && !r[1].length) throw new Error('Schrift nicht gefunden'); });
    });
  }
  function schriftSetzen(s){
    var r = document.documentElement.style;
    ['--blatt-schrift', '--blatt-buchstaben', '--blatt-display'].forEach(function(k){ if (s.familie) r.setProperty(k, stapelVon(s)); else r.removeProperty(k); });
  }
  // Schrift für Messungen in Zeichenflächen (z. B. Canvas): 'buchstaben' (Standard Andika) oder 'text' (Standard Inter)
  function blattSchrift(art){ var s = aktuelleSchrift(); return s.familie ? stapelVon(s) : art === 'text' ? "'Inter',system-ui,sans-serif" : "'Andika',Arial,sans-serif"; }
  function schriftNeuZeichnen(){
    [].forEach.call(document.querySelectorAll('.schrift-feld'), schriftAnzeigen);
    if (schriftNachher && schriftBereich && schriftBereich.isConnected) { try { schriftNachher(); } catch(e){} }
    if (window.Emoji && window.Emoji.ausrichten) window.Emoji.ausrichten(document);   // Emoji-Bilder neben Grafiktexten
  }
  function schriftWaehlen(s){
    return schriftLaden(s).then(function(){
      schriftGewaehlt = s.id === 'google' ? { id:'google', familie:s.familie } : { id:s.id };
      try { localStorage.setItem(SCHRIFT_SPEICHER, JSON.stringify(schriftGewaehlt)); } catch(e){}
      schriftSetzen(s); schriftNeuZeichnen();
    });
  }
  // Beim Start: gewählte Schrift setzen und laden; danach das Blatt neu zeichnen (neu messen)
  (function(){
    var s = aktuelleSchrift(); schriftSetzen(s);
    // Fehlt die Schrift (z. B. Basisschrift auf einem anderen Computer), gilt hier Standard – gespeichert bleibt die Wahl
    if (s.gf || s.lokal) schriftLaden(s).then(schriftNeuZeichnen, function(){ schriftGewaehlt = null; schriftSetzen(SCHRIFTEN[0]); schriftNeuZeichnen(); });
  })();
  function schriftWahlHtml(){
    var id = 'schriftListe' + (++schriftZaehler);
    return txL('<span class="schrift-wahl" title="Schrift auf dem Blatt – gilt für alle Generatoren"><span class="schrift-aa" aria-hidden="true">Aa</span>') +
      txL('<input type="text" class="schrift-feld" role="combobox" aria-label="Schrift auf dem Blatt (suchen oder wählen)" aria-autocomplete="list" aria-expanded="false" aria-controls="') + id + '" autocomplete="off" spellcheck="false">' +
      '<span class="schrift-pfeil" aria-hidden="true"></span><ul class="schrift-liste" id="' + id + txL('" role="listbox" aria-label="Schriften" hidden></ul>') +
      '<span class="schrift-meldung" role="status" aria-live="polite" hidden></span></span>';
  }
  function schriftAnzeigen(feld){
    if (feld === document.activeElement) return;
    var s = aktuelleSchrift();
    feld.value = txL(s.name); feld.style.fontFamily = s.familie ? stapelVon(s) : '';
  }
  function suchText(t){ return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function grossAnfang(t){ return t.replace(/(^|\s)(\S)/g, function(_, a, b){ return a + b.toUpperCase(); }); }
  var vorschauGeladen = false;
  function schriftFeld(wrap){
    if (wrap.getAttribute('data-bereit')) return;
    wrap.setAttribute('data-bereit', '1');
    var feld = wrap.querySelector('.schrift-feld'), liste = wrap.querySelector('.schrift-liste'), meldung = wrap.querySelector('.schrift-meldung');
    var treffer = [], aktiv = -1, offen = false, getippt = false, meldungZeit = 0;
    schriftAnzeigen(feld);
    function melden(t){ meldung.textContent = t; meldung.hidden = false; clearTimeout(meldungZeit); meldungZeit = setTimeout(function(){ meldung.hidden = true; }, 4000); }
    // Basisschrift nicht installiert: Datei einmal auswählen (bleibt nur in diesem Browser)
    function basisAnbieten(text){
      clearTimeout(meldungZeit);
      meldung.innerHTML = '<span>' + esc(text || txL('Die Deutschschweizer Basisschrift ist auf diesem Computer nicht installiert.')) + txL(' Wähle die Schriftdatei <b>DCH-Basisschrift.ttf</b> oder <b>.otf</b> einmal aus – sie bleibt nur in diesem Browser. ') +
        txL('Oder installiere die Schrift auf dem Computer (gratis für Lehrpersonen).</span>') +
        txL('<span class="schrift-meldung-knoepfe"><label class="btn klein primary">Schriftdatei wählen …<input type="file" class="vh" accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf"></label>') +
        txL('<button type="button" class="btn klein">Schliessen</button></span>');
      meldung.hidden = false;
      meldung.querySelector('button').addEventListener('click', function(){ meldung.hidden = true; });
      meldung.querySelector('input').addEventListener('change', function(){
        var datei = this.files && this.files[0]; if (!datei) return;
        var lesen = new FileReader();
        lesen.onload = function(){
          var b = new Uint8Array(lesen.result), t = '';
          for (var i = 0; i < b.length; i += 0x8000) t += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
          var daten = btoa(t);
          basisDateiLaden(daten).then(function(ok){
            if (!ok){ basisAnbieten(txL('Diese Datei ist keine lesbare Schrift.')); return; }
            try { localStorage.setItem(BASIS_SPEICHER, daten); } catch(e){}
            meldung.hidden = true;
            schriftWaehlen(SCHRIFTEN.filter(function(x){ return x.lokal; })[0]).then(function(){ schriftAnzeigen(feld); });
          });
        };
        lesen.readAsArrayBuffer(datei);
      });
    }
    function bauen(){
      var q = getippt ? feld.value.trim() : '', n = suchText(q), akt = aktuelleSchrift();   // vor dem Tippen: alle Schriften
      treffer = SCHRIFTEN.filter(function(s){ return !n || suchText(s.name + ' ' + txL(s.name) + ' ' + txL(s.info) + ' ' + (s.familie || '')).indexOf(n) >= 0; });
      var genau = SCHRIFTEN.some(function(s){ return suchText(s.name) === n || suchText(txL(s.name)) === n || suchText(s.familie) === n; });
      if (n.length >= 3 && !genau){ var g = googleSchrift(q); g.suche = true; g.info = txL('bei Google Fonts suchen und laden'); treffer.push(g); }
      if (aktiv >= treffer.length) aktiv = treffer.length - 1;
      liste.innerHTML = treffer.length ? treffer.map(function(s, i){
        var gewaehlt = s.id === akt.id && (s.id !== 'google' || s.familie === akt.familie);
        return '<li role="option" id="' + liste.id + '-' + i + '" data-i="' + i + '" aria-selected="' + (i === aktiv) + '"' + (gewaehlt ? ' class="gewaehlt"' : '') + '>' +
          '<b' + (s.familie && !s.suche ? ' style="font-family:' + esc(stapelVon(s)) + '"' : '') + '>' + esc(s.suche ? '«' + s.name + '»' : txL(s.name)) + '</b>' +
          '<small>' + esc(txL(s.info)) + '</small></li>';
      }).join('') : txL('<li class="leer">Keine passende Schrift</li>');
      feld.setAttribute('aria-activedescendant', aktiv >= 0 ? liste.id + '-' + aktiv : '');
      var a = liste.querySelector('[aria-selected="true"]'); if (a && a.scrollIntoView) a.scrollIntoView({ block:'nearest' });
    }
    function oeffnen(){
      if (!vorschauGeladen){ vorschauGeladen = true; SCHRIFTEN.forEach(function(s){ schriftLink(s).catch(function(){}); }); basisInstalliert().then(function(da){ if (!da) basisDateiLaden(); }); }
      offen = true; getippt = false; liste.hidden = false; feld.setAttribute('aria-expanded', 'true');
      var r = wrap.getBoundingClientRect(); wrap.classList.toggle('rechts', r.left + 300 > window.innerWidth);
      bauen();
    }
    function schliessen(){ offen = false; liste.hidden = true; aktiv = -1; feld.setAttribute('aria-expanded', 'false'); feld.removeAttribute('aria-activedescendant'); }
    function waehlen(s){
      if (!s) return;
      schliessen(); feld.blur();
      if (s.suche){ feld.value = txL('Wird geladen …'); feld.style.fontFamily = ''; }
      var versuche = s.suche ? [s.familie, grossAnfang(s.familie)].filter(function(f, i, a){ return a.indexOf(f) === i; }) : [null];
      (function versuch(k){
        var x = versuche[k] === null ? s : googleSchrift(versuche[k]);
        schriftWaehlen(x).then(function(){ schriftAnzeigen(feld); }, function(e){
          if (e && e.code === 'basisFehlt'){ schriftAnzeigen(feld); basisAnbieten(); return; }
          if (k + 1 < versuche.length) return versuch(k + 1);
          schriftAnzeigen(feld); melden(s.suche ? '«' + s.familie + txL('» gibt es bei Google Fonts nicht. Schreibweise prüfen, z. B. «Open Sans».') : txL('Die Schrift konnte nicht geladen werden. Bitte später nochmals versuchen.'));
        });
      })(0);
    }
    feld.addEventListener('focus', function(){ feld.select(); oeffnen(); });
    feld.addEventListener('click', function(){ if (!offen) oeffnen(); });
    feld.addEventListener('input', function(){ if (!offen) oeffnen(); getippt = true; aktiv = 0; bauen(); });
    feld.addEventListener('keydown', function(e){
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){
        e.preventDefault(); if (!offen){ oeffnen(); }
        aktiv = Math.max(0, Math.min(treffer.length - 1, aktiv + (e.key === 'ArrowDown' ? 1 : -1))); bauen();
      } else if (e.key === 'Enter'){
        e.preventDefault(); if (offen) waehlen(treffer[aktiv >= 0 ? aktiv : 0]);
      } else if (e.key === 'Escape'){
        if (offen){ e.preventDefault(); schliessen(); feld.blur(); schriftAnzeigen(feld); }
      }
    });
    feld.addEventListener('blur', function(){ setTimeout(function(){ if (document.activeElement !== feld){ schliessen(); schriftAnzeigen(feld); } }, 120); });
    liste.addEventListener('mousedown', function(e){ e.preventDefault(); });
    liste.addEventListener('click', function(e){ var li = e.target.closest('li[data-i]'); if (li) waehlen(treffer[+li.getAttribute('data-i')]); });
    wrap.querySelector('.schrift-pfeil').addEventListener('mousedown', function(e){ e.preventDefault(); if (offen){ schliessen(); feld.blur(); } else feld.focus(); });
  }
  // Link auf die gewählte Schrift (für gespeicherte Blätter)
  function schriftLinkHtml(){ var s = aktuelleSchrift(); return s.gf ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=' + s.gf + '&display=swap">\n' : ''; }

  // Dateinamen-tauglicher Text
  // Dateiname nur aus ASCII (Umlaute als ae/oe/ue, andere Akzente weg) – manche Browser und Systeme verlieren sonst den Namen
  var UMLAUT = { 'ä':'ae', 'ö':'oe', 'ü':'ue', 'Ä':'Ae', 'Ö':'Oe', 'Ü':'Ue', 'ß':'ss' };
  function dateiname(t){ return String(t || '').trim().replace(/[äöüÄÖÜß]/g, function(c){ return UMLAUT[c]; }).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 _-]+/g, '').replace(/\s+/g, '-').slice(0, 40); }

  // Emojis als eigene Bilder (Noto Emoji): gemeinsam/emoji.js ersetzt sie auf der Seite; in Kopien für PDF und Bild hier
  function emojiErsetzen(w){ if (window.Emoji) window.Emoji.ersetzen(w); }
  function emojiSvgEinbetten(w){ return window.Emoji ? window.Emoji.einbetten(w) : Promise.resolve(); }

  /* ---------- Arbeitsblätter als PDF herunterladen (für alle Generatoren) ----------
     Jedes übergebene Blatt (z. B. Arbeitsblatt und Lösungsblatt) wird zu einer A4-Seite. html2canvas zeichnet das Blatt
     in einer Kopie der Seite, in der die Druckregeln (@media print) der Generatoren gelten – so sieht das PDF aus wie
     der Ausdruck. Grafiken (SVG) bekommen ihre Stile und Schriften eingebettet, weil html2canvas sie als Bild zeichnet.
     Bibliotheken (MIT-Lizenz, gemeinsam/extern/): html2canvas 1.4.1, jsPDF 2.5.2 – erst beim ersten Download geladen. */
  var skripte = {};
  function ladeSkript(src){
    if (!skripte[src]) skripte[src] = new Promise(function(ok, fehler){
      var s = document.createElement('script');
      s.src = src + (VERSION ? '?v=' + VERSION : '');
      s.onload = function(){ ok(); };
      s.onerror = function(){ delete skripte[src]; fehler(new Error(txL('Die PDF-Bausteine konnten nicht geladen werden'))); };
      document.head.appendChild(s);
    });
    return skripte[src];
  }
  // Webschriften als data:-Adressen (für Text in SVG-Grafiken): alle Google-Fonts-Links der Seite (auch die gewählte
  // Blattschrift), jeder einmal pro Seitenaufruf geholt
  var cssAbrufe = {}, dateien = {};
  function schriftBloecke(){
    var links = [].slice.call(document.querySelectorAll('link[href*="fonts.googleapis.com/css2"]'));
    if (!links.length || !window.fetch || !window.FileReader){ var leer = Promise.resolve([]); leer.alsDaten = alsDaten; return leer; }
    function alsDaten(url){
      if (!dateien[url]) dateien[url] = fetch(url).then(function(r){ if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function(b){
        return new Promise(function(ok){ var f = new FileReader(); f.onload = function(){ ok(f.result); }; f.onerror = function(){ ok(''); }; f.readAsDataURL(b); });
      }).catch(function(){ return ''; });
      return dateien[url];
    }
    function bloeckeAus(href){ if (!cssAbrufe[href]) cssAbrufe[href] = fetch(href).then(function(r){ return r.text(); }).then(function(css){
      var bloecke = [];
      css.replace(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*\{[^}]*\})/g, function(_, teil, block){
        if (teil !== 'latin' && teil !== 'latin-ext' && teil !== 'fallback') return;   // «fallback»: Schriften in einer einzigen Datei (z. B. Playwrite)
        var fam = /font-family:\s*'?([^';]+)'?;/.exec(block), url = /url\((https:[^)]+)\)/.exec(block);
        if (fam && url) bloecke.push({ familie:fam[1].trim().toLowerCase(), css:block, url:url[1] });
      });
      return bloecke;
    }).catch(function(){ delete cssAbrufe[href]; return []; }); return cssAbrufe[href]; }
    // Variable Schriften (z. B. Inter 400–700) liefern für jede Stärke einen Block mit derselben Datei: einmal einbetten,
    // mit dem ganzen Bereich der Stärken – sonst gäbe es in Grafiken nur die erste Stärke, und Text wäre schmaler gesetzt
    var alle = Promise.all(links.map(function(l){ return bloeckeAus(l.href); })).then(function(listen){
      var nachUrl = {}, liste = [];
      [].concat.apply([], listen).forEach(function(b){
        var w = /font-weight:\s*(\d+)(?:\s+(\d+))?/.exec(b.css), von = w ? +w[1] : 400, bis = w ? +(w[2] || w[1]) : 400, da = nachUrl[b.url];
        if (!da){ da = nachUrl[b.url] = { familie:b.familie, css:b.css, url:b.url, von:von, bis:bis }; liste.push(da); return; }
        da.von = Math.min(da.von, von); da.bis = Math.max(da.bis, bis);
      });
      liste.forEach(function(b){ if (b.bis > b.von) b.css = b.css.replace(/font-weight:\s*[^;]+;/, 'font-weight: ' + b.von + ' ' + b.bis + ';'); });
      return liste;
    });
    alle.alsDaten = alsDaten;
    return alle;
  }
  function schriftCssFuer(familien){
    if (!familien.length) return Promise.resolve('');
    // Basisschrift: aus der selbst gewählten Datei oder vom eigenen Server, als Daten eingebettet (Bilder laden nichts nach)
    var mitBasis = familien.indexOf(BASIS.toLowerCase()) >= 0, basis = Promise.resolve('');
    if (mitBasis){
      var daten = ''; try { daten = localStorage.getItem(BASIS_SPEICHER) || ''; } catch(e){}
      basis = (daten ? Promise.resolve('data:font/otf;base64,' + daten) : schriftBloecke().alsDaten(new URL(BASIS_URL, document.baseURI).href)).then(function(d){
        return "@font-face{font-family:'" + BASIS + "';src:local('DCH-Basisschrift'),local('DCHBasisschrift')" + (d ? ",url(" + d + ")" : '') + "}\n";
      });
    }
    if (mitBasis && familien.length === 1) return basis;
    var p = schriftBloecke();
    return p.then(function(bloecke){
      var passend = bloecke.filter(function(b){ return familien.indexOf(b.familie) >= 0; });
      return Promise.all(passend.map(function(b){ return p.alsDaten(b.url).then(function(d){ return d ? b.css.replace(b.url, d) : ''; }); }));
    }).then(function(t){ return basis.then(function(b){ return b + t.join('\n'); }); }).catch(function(){ return basis; });
  }
  var SVG_STILE = ['display', 'visibility', 'opacity', 'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap',
    'stroke-linejoin', 'stroke-dasharray', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'letter-spacing', 'paint-order'];
  // In der Kopie: Druckregeln einschalten, Bildschirm-Zustände entfernen, SVG-Stile und -Schriften einbetten.
  // html2canvas schreibt beim Kopieren die Bildschirm-Stile in jedes SVG-Element; die werden zuerst durch die
  // ursprünglichen Stil-Attribute ersetzt, damit die Druckregeln greifen.
  function druckKopie(doc, blatt, original, ausgeschaltet){
    var svgKopie = blatt.querySelectorAll('svg, svg *'), svgOriginal = original.querySelectorAll('svg, svg *');
    if (svgKopie.length === svgOriginal.length) [].forEach.call(svgKopie, function(el, i){
      el.setAttribute('style', (svgOriginal[i].getAttribute('style') || '') + ';transition:none');
    });
    var keineUebergaenge = doc.createElement('style');   // Ein- und Ausblenden sofort fertig, nicht mitten im Übergang zeichnen
    keineUebergaenge.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}';
    doc.head.appendChild(keineUebergaenge);
    [].slice.call(doc.querySelectorAll('link[rel="stylesheet"]')).forEach(function(l){ if (ausgeschaltet.indexOf(l.href) >= 0) l.remove(); });
    [].forEach.call(doc.styleSheets, function(sh){
      var regeln; try { regeln = sh.cssRules; } catch(e){ return; }
      if (!regeln) return;
      var neu = [];
      [].forEach.call(regeln, function(r){ if (r.media && /\bprint\b/.test(r.media.mediaText)) [].forEach.call(r.cssRules, function(x){ if (x.type === 1) neu.push(x.cssText); }); });
      neu.forEach(function(t){ try { sh.insertRule(t, sh.cssRules.length); } catch(e){} });
    });
    // Basisschrift aus einer gewählten Datei: in der Kopie fehlt sie sonst (Text würde mit falschen Abständen gesetzt)
    var basisWarten = null;
    if (aktuelleSchrift().lokal){
      var daten = ''; try { daten = localStorage.getItem(BASIS_SPEICHER) || ''; } catch(e){}
      if (daten && doc.fonts && doc.fonts.load){
        var basisStil = doc.createElement('style');
        basisStil.textContent = "@font-face{font-family:'" + BASIS_DATEI + "';src:url(data:font/otf;base64," + daten + ")}";
        doc.head.appendChild(basisStil);
        basisWarten = doc.fonts.load("20px '" + BASIS_DATEI + "'").catch(function(){});
      } else if (doc.fonts && doc.fonts.load) basisWarten = doc.fonts.load("20px '" + BASIS + "'").catch(function(){});   // vom Computer oder Server
    }
    emojiErsetzen(blatt);   // falls der Beobachter noch nicht dazu kam
    doc.body.classList.add('mit-loesung');
    [blatt].concat([].slice.call(blatt.querySelectorAll('.zeige-loesung, .geschafft, .veraltet'))).forEach(function(e){ e.classList.remove('zeige-loesung', 'geschafft', 'veraltet'); });
    blatt.removeAttribute('hidden');
    var arbeit = [].map.call(blatt.querySelectorAll('svg'), function(svg){
      var familien = [];
      [svg].concat([].slice.call(svg.querySelectorAll('*'))).forEach(function(el){
        var cs = doc.defaultView.getComputedStyle(el), st = [];
        SVG_STILE.forEach(function(k){ var v = cs.getPropertyValue(k); if (v) st.push(k + ':' + v); });
        el.setAttribute('style', st.join(';'));
        if (/^(text|tspan)$/i.test(el.tagName)){ var f = cs.getPropertyValue('font-family').split(',')[0].replace(/["']/g, '').trim().toLowerCase(); if (familien.indexOf(f) < 0) familien.push(f); }
      });
      return schriftCssFuer(familien).then(function(css){
        if (!css) return;
        var stil = doc.createElementNS('http://www.w3.org/2000/svg', 'style');
        stil.textContent = css;
        svg.insertBefore(stil, svg.firstChild);
      });
    });
    if (basisWarten) arbeit.push(basisWarten);
    arbeit.push(emojiSvgEinbetten(blatt));
    // Emoji-Bilder neben Grafiktexten an die Stellen in der Kopie setzen (Druckregeln, sichtbar gewordene Lösungen)
    return Promise.all(arbeit).then(function(){ if (window.Emoji && window.Emoji.ausrichten){ window.Emoji.ausrichten(blatt); return emojiSvgEinbetten(blatt); } });
  }
  function pdfHerunterladen(blaetter, dateiname){
    blaetter = blaetter.filter(Boolean);
    if (!blaetter.length) return Promise.resolve();
    var ausgeschaltet = [].filter.call(document.styleSheets, function(s){ return s.disabled && s.href; }).map(function(s){ return s.href; });
    var BREITE = 703, BREITE_QUER = 1032;   // 186 mm (hoch) und 273 mm (quer) bei 96 dpi: A4 mit 12 mm Rand
    // Ein Blatt mit der Klasse «blatt-quer» kommt auf eine Seite im Querformat (A4 quer), alle anderen hochkant
    var quer = blaetter.map(function(b){ return b.classList.contains('blatt-quer'); });
    /* Ein Blatt mit data-umbruch="Selektor" (z. B. Rebus mit langen Sätzen) wird nicht verkleinert, wenn es mehr als 1.6 Seiten
       lang ist, sondern auf mehrere Seiten verteilt – geschnitten wird oberhalb eines der Elemente des Selektors
       (z. B. vor einer Bildzeile), nie mitten hindurch. Sehr lange Blätter mit etwas weniger Auflösung (Tablets erlauben
       keine beliebig grossen Bilder). */
    var umbruch = blaetter.map(function(b){ return b.getAttribute('data-umbruch'); });
    return Promise.all([ladeSkript('gemeinsam/extern/html2canvas.min.js'), ladeSkript('gemeinsam/extern/jspdf.umd.min.js')]).then(function(){
      var pdf = new window.jspdf.jsPDF({ unit:'mm', format:'a4', orientation:quer[0] ? 'landscape' : 'portrait', compress:true });
      var kette = Promise.resolve(), seiten = 0;
      blaetter.forEach(function(blatt, i){
        var stellen = null, breiteCss = quer[i] ? BREITE_QUER : BREITE, scale = 3;
        if (umbruch[i] && blatt.clientWidth){
          var hoeheSchaetzung = blatt.scrollHeight * blatt.clientWidth / breiteCss;
          scale = Math.max(1.2, Math.min(3, Math.sqrt(15000000 / (breiteCss * Math.max(1, hoeheSchaetzung)))));
        }
        kette = kette.then(function(){
          return window.html2canvas(blatt, { scale:scale, backgroundColor:'#ffffff', logging:false, useCORS:true, windowWidth:breiteCss, scrollX:0, scrollY:0,
            onclone:function(doc, kopie){ return Promise.resolve(druckKopie(doc, kopie, blatt, ausgeschaltet)).then(function(){
              if (!umbruch[i]) return;
              var r = kopie.getBoundingClientRect();
              stellen = [].map.call(kopie.querySelectorAll(umbruch[i]), function(el){ return el.getBoundingClientRect().top - r.top; });
            }); } });
        }).then(function(cv){
          var bw = quer[i] ? 273 : 186, bh = quer[i] ? 186 : 273, pw = quer[i] ? 297 : 210, w = bw, h = cv.height * w / cv.width;
          if (stellen && h > bh * 1.6){   // bis 1.6 Seiten wie bisher verkleinert auf eine Seite
            // auf Seiten verteilen: je Seite so viel wie möglich, Schnitt knapp oberhalb eines Umbruch-Elements
            var px = cv.width / breiteCss, seite = cv.width * bh / bw, start = 0;
            var schnitte = stellen.map(function(y){ return Math.round(y * px - 4 * px); }).sort(function(a, b){ return a - b; });
            while (start < cv.height - 2){
              var ende = Math.min(cv.height, start + seite);
              if (ende < cv.height){
                var gut = schnitte.filter(function(y){ return y > start + seite * 0.3 && y <= ende; });
                if (gut.length) ende = gut[gut.length - 1];
              }
              var teil = document.createElement('canvas'); teil.width = cv.width; teil.height = Math.max(1, Math.round(ende - start));
              var g = teil.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, teil.width, teil.height);
              g.drawImage(cv, 0, start, cv.width, teil.height, 0, 0, cv.width, teil.height);
              if (seiten++) pdf.addPage('a4', quer[i] ? 'landscape' : 'portrait');
              pdf.addImage(teil, 'PNG', (pw - bw) / 2, 12, bw, teil.height * bw / cv.width, undefined, 'FAST');
              start = ende;
            }
            return;
          }
          if (seiten++) pdf.addPage('a4', quer[i] ? 'landscape' : 'portrait');
          if (h > bh){ h = bh; w = cv.width * h / cv.height; }
          pdf.addImage(cv, 'PNG', (pw - w) / 2, 12, w, h, undefined, 'FAST');
        });
      });
      return kette.then(function(){ pdf.save(dateiname || txL('Arbeitsblatt.pdf')); });
    });
  }
  // Knopf «PDF herunterladen»: auftrag() liefert { blaetter:[…], name:'….pdf' }; fehler(text) zeigt eine Meldung
  function pdfKnopf(knopf, auftrag, fehler){
    if (!knopf) return;
    knopf.addEventListener('click', function(){
      if (knopf.disabled) return;
      var a = auftrag(); if (!a || !a.blaetter || !a.blaetter.filter(Boolean).length) return;
      var text = knopf.textContent; knopf.disabled = true; knopf.textContent = txL('PDF wird erstellt …');
      pdfHerunterladen(a.blaetter, a.name).catch(function(e){
        if (window.console) console.error(e);
        var t = txL('Das PDF konnte nicht erstellt werden') + (e && e.message ? ' (' + e.message + ')' : '') + txL('. Bitte versuche es noch einmal.');
        if (fehler) fehler(t); else alert(t);
      }).then(function(){ knopf.disabled = false; knopf.textContent = text; });
    });
  }
  // Ein Blatt (oder ein Teil davon) als Bild zeichnen – gleich wie im PDF (Druckregeln gelten); o: { scale, rand (Pixel Weissraum), eng (rechts zuschneiden; Selektor der Teile, nach denen gemessen wird) }
  function blattLeinwand(blatt, o){
    o = o || {};
    var ausgeschaltet = [].filter.call(document.styleSheets, function(s){ return s.disabled && s.href; }).map(function(s){ return s.href; });
    return ladeSkript('gemeinsam/extern/html2canvas.min.js').then(function(){
      return window.html2canvas(blatt, { scale:o.scale || 3, backgroundColor:'#ffffff', logging:false, useCORS:true, windowWidth:703, scrollX:0, scrollY:0,
        onclone:function(doc, kopie){
          if (o.rand) kopie.style.padding = o.rand + 'px';
          return Promise.resolve(druckKopie(doc, kopie, blatt, ausgeschaltet)).then(function(){
            if (!o.eng) return;   // rechts auf den Inhalt zuschneiden (die Zeilen bleiben gleich umbrochen)
            var r = kopie.getBoundingClientRect(), max = r.left;
            [].forEach.call(kopie.querySelectorAll(typeof o.eng === 'string' ? o.eng : '*'), function(el){ var b = el.getBoundingClientRect(); if (b.width && b.right > max) max = b.right; });
            kopie.style.width = Math.ceil(max - r.left + (o.rand || 0) + 1) + 'px';
          });
        } });
    });
  }
  /* Ein Blatt für «Digital lösen» zeichnen (wie im PDF) und dabei messen. o: { scale (Standard 2), weg:[Selektoren, die
     nicht ins Bild kommen – z. B. Titel und Anleitung, die die Spielseite als Text zeigt], messen:function(kopie, rechteck) }.
     messen läuft in der Kopie, nachdem die Druckregeln gelten; rechteck(el) → [x, y, b, h] in Bildpunkten (× scale),
     gemessen ab der linken oberen Ecke des Blatts. → Promise { cv (Canvas), daten (was messen zurückgibt), scale } */
  function blattErfassen(blatt, o){
    o = o || {};
    var scale = o.scale || 2, daten = null, fehlerMessen = null;
    var ausgeschaltet = [].filter.call(document.styleSheets, function(s){ return s.disabled && s.href; }).map(function(s){ return s.href; });
    return ladeSkript('gemeinsam/extern/html2canvas.min.js').then(function(){
      return window.html2canvas(blatt, { scale:scale, backgroundColor:'#ffffff', logging:false, useCORS:true, windowWidth:blatt.classList.contains('blatt-quer') ? 1032 : 703, scrollX:0, scrollY:0,
        onclone:function(doc, kopie){
          return Promise.resolve(druckKopie(doc, kopie, blatt, ausgeschaltet)).then(function(){
            (o.weg || []).forEach(function(sel){ [].forEach.call(kopie.querySelectorAll(sel), function(el){ el.remove(); }); });
            var basis = kopie.getBoundingClientRect();
            function rechteck(el){ var r = el.getBoundingClientRect(); return [(r.left - basis.left) * scale, (r.top - basis.top) * scale, r.width * scale, r.height * scale].map(function(v){ return Math.round(v * 10) / 10; }); }
            if (o.messen) try { daten = o.messen(kopie, rechteck); } catch(x){ fehlerMessen = x; }   // erst nach html2canvas melden (räumt seine Kopie dann auf)
          });
        } });
    }).then(function(cv){ if (fehlerMessen) throw fehlerMessen; return { cv:cv, daten:daten, scale:scale }; });
  }
  function alsPng(cv){ return new Promise(function(ok, fehler){ cv.toBlob(function(b){ if (b) ok(b); else fehler(new Error(txL('Bild leer'))); }, 'image/png'); }); }
  // Ein Blatt als Bild (PNG) herunterladen
  function bildHerunterladen(blatt, dateiname){
    if (!blatt) return Promise.resolve();
    return blattLeinwand(blatt).then(alsPng).then(function(b){
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = dateiname || 'Blatt.png';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 2000);
    });
  }
  /* Ein Blatt (oder ein Teil davon) als Bild in die Zwischenablage – zum Einfügen in Word & Co.
     Das Bild wird als «Versprechen» übergeben, damit auch Safari den Klick noch als Auslöser gelten lässt. */
  function bildKopieren(blatt, o){
    if (!blatt) return Promise.resolve();
    if (!navigator.clipboard || !navigator.clipboard.write || !window.ClipboardItem) return Promise.reject(new Error(txL('Dieser Browser kann keine Bilder kopieren')));
    o = Object.assign({ scale:2, rand:14 }, o || {});
    var bild = blattLeinwand(blatt, o).then(alsPng);
    return navigator.clipboard.write([new ClipboardItem({ 'image/png':bild })]).catch(function(){
      return bild.then(function(b){ return navigator.clipboard.write([new ClipboardItem({ 'image/png':b })]); });
    });
  }
  // Knopf «Als Bild»: auftrag() liefert { blatt, name:'….png' }
  function bildKnopf(knopf, auftrag, fehler){
    if (!knopf) return;
    knopf.addEventListener('click', function(){
      if (knopf.disabled) return;
      var a = auftrag(); if (!a || !a.blatt) return;
      var text = knopf.textContent; knopf.disabled = true; knopf.textContent = txL('Bild wird erstellt …');
      bildHerunterladen(a.blatt, a.name).catch(function(e){
        if (window.console) console.error(e);
        var t = txL('Das Bild konnte nicht erstellt werden') + (e && e.message ? ' (' + e.message + ')' : '') + txL('. Bitte versuche es noch einmal.');
        if (fehler) fehler(t); else alert(t);
      }).then(function(){ knopf.disabled = false; knopf.textContent = text; });
    });
  }
  /* ---------- Aufbewahrung auf dem Server («Digital lösen», Online-Puzzle, Botschaft) ----------
     Die Lehrperson wählt jedes Mal, wie lange gespeichert wird: 7 Tage, 30 Tage, 1 Jahr oder dauerhaft – ohne Vorauswahl.
     Ihre Wahl gilt danach für die weiteren Dialoge, bis die Seite neu geladen wird (nur im Arbeitsspeicher).
       dauerHtml(name, was)        Auswahl; was: 'raetsel' | 'puzzle' | 'botschaft' (für die Frage)
       dauerBinden(bereich, name, nachher)   gemerkte Wahl setzen, Änderungen merken und nachher() aufrufen
       dauerWert(bereich, name)    7, 30, 365, 0 (dauerhaft) oder null (noch nichts gewählt)
       ablaufText(ablauf, gewaehlt) «Gespeichert bis 15.12.2026 …» bzw. «Dauerhaft gespeichert.» (ablauf: Unix-Zeit oder null;
                                   war derselbe Inhalt schon früher dauerhaft gespeichert, sagt der Text das) */
  var DAUERN = [[7, '7 Tage'], [30, '30 Tage'], [365, '1 Jahr'], [0, 'Dauerhaft']], dauerZuletzt = null;
  var DAUER_FRAGE = { raetsel:'Wie lange soll das Rätsel gespeichert bleiben?', puzzle:'Wie lange soll das Puzzle gespeichert bleiben?', botschaft:'Wie lange soll die Botschaft gespeichert bleiben?' };
  function dauerHtml(name, was){
    return '<fieldset class="dauer-wahl"><legend class="feld-label">' + esc(txL(DAUER_FRAGE[was] || DAUER_FRAGE.raetsel)) + '</legend><div class="dauer-knoepfe">' +
      DAUERN.map(function(d){ return '<label><input type="radio" name="' + esc(name) + '" value="' + d[0] + '"><span>' + esc(txL(d[1])) + '</span></label>'; }).join('') +
      '</div><p class="hinweis">' + esc(txL('Nach Ablauf wird alles auf dem Server gelöscht, und der Link zeigt «nicht mehr vorhanden».')) + '</p></fieldset>';
  }
  function dauerFelder(bereich, name){ return [].filter.call(bereich.querySelectorAll('input[type=radio]'), function(r){ return r.name === name; }); }
  function dauerBinden(bereich, name, nachher){
    dauerFelder(bereich, name).forEach(function(r){
      r.checked = dauerZuletzt !== null && +r.value === dauerZuletzt;
      r.addEventListener('change', function(){ if (!r.checked) return; dauerZuletzt = +r.value; if (nachher) nachher(dauerZuletzt); });
    });
  }
  function dauerWert(bereich, name){
    var r = dauerFelder(bereich, name).filter(function(x){ return x.checked; })[0];
    return r ? +r.value : null;
  }
  function ablaufText(ablauf, gewaehlt){
    if (ablauf === null || ablauf === undefined) return gewaehlt ? txL('Schon früher dauerhaft gespeichert – das gilt weiterhin.') : txL('Dauerhaft gespeichert.');
    var ort = { de:'de-CH', en:'en-GB', fr:'fr-CH', it:'it-CH' }[SPRACHE] || 'de-CH', d = new Date(ablauf * 1000);
    var t; try { t = d.toLocaleDateString(ort, { day:'numeric', month:'numeric', year:'numeric' }); } catch(e){ t = d.toISOString().slice(0, 10); }
    return txL('Gespeichert bis {d}. Danach wird es gelöscht.', { d:t });
  }
  // Dateiname für ein PDF: «Labyrinth» + Titel → Labyrinth-Titel.pdf
  function pdfName(art, titel){ var t = dateiname(titel); return art + (t ? '-' + t : '') + '.pdf'; }

  return { registriere:registriere, start:start, imArtefakt:imArtefakt, claude:claude, sammleCss:sammleCss, blattDatei:blattDatei, dateiname:dateiname, esc:esc,
    blattSchalterHtml:blattSchalterHtml, blattSchalter:blattSchalter, dauerHtml:dauerHtml, dauerBinden:dauerBinden, dauerWert:dauerWert, ablaufText:ablaufText, pdfHerunterladen:pdfHerunterladen, pdfKnopf:pdfKnopf, pdfName:pdfName,
    bildHerunterladen:bildHerunterladen, bildKnopf:bildKnopf, bildKopieren:bildKopieren, blattSchrift:blattSchrift, blattErfassen:blattErfassen,
    schnitt:schnitt, PX_MM:PX_MM, SCHNITT:SCHNITT, pfadUnter:pfadUnter, sprache:SPRACHE, version:VERSION, woerter:woerter, uebersetzer:uebersetzer, uebersetzeDom:uebersetzeDom, _fehlt:FEHLT, _liste:liste };
})();
