/* Rätsellabor – Emojis als eigene Bilder (für das Labor und die Seiten zum Lösen: Digital lösen, Botschaft, Puzzle, Töne)

   Emojis erscheinen als Bilder aus gemeinsam/emoji/ (Noto Emoji von Google, Apache-Lizenz 2.0 – siehe HINWEIS.txt dort),
   nicht mit der Emoji-Schrift des Geräts (z. B. Apple): Blätter, PDFs und Bilder für «Digital lösen» sehen überall
   gleich aus, und keine fremden Emoji-Grafiken gelangen hinein.

   Ein Beobachter (MutationObserver) ersetzt jedes Emoji in neu eingefügtem Text durch <img class="emo"> – gleich gross
   und gleich gesetzt wie die Noto-Schrift, darum bleiben die Layouts, wie sie sind. In Grafiken (SVG) wird ein <text>,
   der nur aus einem Emoji besteht, zu einem <image> an derselben Stelle (gleicher Anker, gleiche Grundlinie); steht das
   Emoji zwischen anderem Text (auch auf einem Pfad), bleibt ein unsichtbarer Platzhalter im Text, und das Bild kommt an
   die gemessene Stelle daneben (siehe «gemischt»).
   Nicht ersetzt werden Eingabefelder, Auswahllisten, Text in Zeichenflächen und alles in einem Element mit der Klasse
   «emoji-text». Gibt es zu einem Emoji kein Bild, bleibt das Zeichen stehen. Als Text gemeinte Zeichen wie ▶ ☺ ↔ ✂
   bekommen ein U+FE0E, damit kein Gerät sie als farbiges Emoji seiner eigenen Schrift zeigt.
   Fehlt ein Bild, wird einmal gemeinsam/emoji/paket.js versucht: Das gibt es nur in der Vorschau (Artefakt, höchstens 512
   Dateien) – alle Emojis aus dem Quelltext in einer Datei (node werkzeuge/emoji-bilder.js paket); auf der Website fehlt es.

   Emoji.ersetzen(wurzel)   alle Emojis unter wurzel ersetzen (macht der Beobachter von selbst)
   Emoji.einbetten(wurzel)  in Kopien (PDF, Bild): Emoji-Bilder in SVG-Grafiken als data:-Adresse (eine Grafik, die als
                            Bild gezeichnet wird, darf nichts nachladen) → Promise
   Emoji.ausrichten(wurzel) Emoji-Bilder neben Grafiktexten neu messen (nach Schriftwechsel, in Kopien für PDF und Bild)
   Emoji.html(text)         Text mit Emojis → HTML mit Bildern;  Emoji.datei(emoji) → Adresse des Bilds
   Emoji.zerlegen(text)     → [{ c, emoji:true|false }]: jedes Emoji (mit Bild) als Ganzes, sonst einzelne Zeichen – für
                            Zeichenflächen (Canvas), die Emojis als Bild zeichnen;  Emoji.masse: Noto-Massstab in em
   Emoji.laden(emoji)       → Promise mit dem geladenen Bild (auch aus dem Paket) oder null – zum Zeichnen in eine Fläche
   Nach neuen Emojis im Quelltext prüfen: node werkzeuge/emoji-bilder.js pruefen (gleiche Erkennung und Dateinamen). */
var Emoji = (function(){
  'use strict';
  // Ordner der Bilder: neben dieser Datei (gilt auch für Seiten in Unterordnern wie /D/ABCDE/)
  var ORDNER = (function(){ try { return new URL('emoji/', document.currentScript.src).href; } catch(e){ return 'gemeinsam/emoji/'; } })();
  var SVG_NS = 'http://www.w3.org/2000/svg', RE = null, TEXT_RE = null;
  // Tastenkappen (1️⃣), Flaggen (bleiben Text: dafür gibt es keine Bilder), Zeichen mit Emoji-Darstellung oder FE0F,
  // samt Hautfarbe und Folgen mit ZWJ (👨‍🚀). Zeichen wie ↔ © ☺ ohne FE0F sind Text und bleiben Text.
  try {
    RE = new RegExp('[0-9#*]\\uFE0F?\\u20E3|[\\u{1F1E6}-\\u{1F1FF}]{2}|(?:\\p{Emoji_Presentation}(?!\\uFE0E)|\\p{Extended_Pictographic}\\uFE0F)' +
      '[\\u{1F3FB}-\\u{1F3FF}]?(?:\\u200D(?:\\p{Emoji_Presentation}|\\p{Extended_Pictographic}\\uFE0F?)[\\u{1F3FB}-\\u{1F3FF}]?)*', 'gu');
    TEXT_RE = new RegExp('(?!\\p{Emoji_Presentation})\\p{Extended_Pictographic}(?![\\uFE0E\\uFE0F\\u200D\\u{1F3FB}-\\u{1F3FF}])', 'gu');
  } catch(e){ RE = TEXT_RE = null; }   // sehr alte Browser: Emojis bleiben Zeichen
  // Noto-Massstab: Bild 1.184 × Schriftgrösse, oberer Rand 0.932 über der Grundlinie, Vorschub 1.25
  var GROSS = 1.184, OBEN = 0.932, VORSCHUB = 1.25;
  var STIL = 'img.emo{display:inline-block;width:1.184em;height:1.184em;margin:0 .033em;padding:0;border:0;vertical-align:-.252em;' +
    'background:none;box-shadow:none;-webkit-user-drag:none;user-select:none}';

  // Dateiname wie bei Noto ohne «emoji_u»: Codepunkte (mind. 4 Stellen) mit _, ohne FE0F – 1f436, 1f468_200d_1f680
  function name(e){
    return Array.from(e).map(function(c){ return c.codePointAt(0); }).filter(function(c){ return c !== 0xFE0F; })
      .map(function(c){ var h = c.toString(16); return h.length < 4 ? ('000' + h).slice(-4) : h; }).join('_');
  }
  // Paket (nur Vorschau): Name → SVG; daraus data:-Adressen
  var paket = null, paketDaten = {}, paketStand = 0 /* 0 nicht versucht, 1 lädt, 2 da, 3 gibt es nicht */, warten = [];
  function datei(e){
    var n = name(e);
    if (paket && paket[n]) return paketDaten[n] || (paketDaten[n] = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(paket[n]))));
    return ORDNER + n + '.svg';
  }
  function istFlagge(e){ var c = e.codePointAt(0); return c >= 0x1F1E6 && c <= 0x1F1FF; }
  function treffer(t){ if (!RE) return null; RE.lastIndex = 0; var l = [], m; while ((m = RE.exec(t))) if (!istFlagge(m[0]) && !fehlend[name(m[0])]) l.push(m); return l.length ? l : null; }
  function hatTextZeichen(t){ if (!TEXT_RE) return false; TEXT_RE.lastIndex = 0; return TEXT_RE.test(t); }
  function textForm(n){ if (hatTextZeichen(n.nodeValue)){ TEXT_RE.lastIndex = 0; n.nodeValue = n.nodeValue.replace(TEXT_RE, '$&︎'); } }
  // Fehlt ein Bild: erst das Paket versuchen; gibt es dort keins, wieder das Zeichen zeigen (in einem Element, das nicht
  // mehr ersetzt wird) und es nicht nochmals versuchen. In Grafiken bleibt die Stelle dann leer.
  var fehlend = {};
  function fehlt(e){
    var b = e.target; if (!b || !b.classList || !b.classList.contains('emo') || (b.tagName !== 'IMG' && b.namespaceURI !== SVG_NS)) return;
    if (paketStand < 2){ warten.push(b); paketHolen(); } else ausPaket(b);
  }
  function ausPaket(b){
    var svg = b.namespaceURI === SVG_NS, attr = svg ? 'href' : 'src', e = svg ? b.getAttribute('data-emoji') : b.alt;
    if (!e) return;
    var d = datei(e);
    if (/^data:/.test(d) && d !== b.getAttribute(attr)){ b.setAttribute(attr, d); return; }
    fehlend[name(e)] = true;
    if (svg || !b.parentNode) return;
    var t = b.ownerDocument.createElement('span'); t.className = 'emoji-text'; t.textContent = e;
    b.parentNode.replaceChild(t, b);
  }
  function paketHolen(){
    if (paketStand) return;
    paketStand = 1;
    var s = document.createElement('script'); s.src = ORDNER + 'paket.js';
    s.onload = s.onerror = function(){ if (paketStand === 1) paketDa(null); };
    document.head.appendChild(s);
  }
  // paket.js ruft Emoji.paket({ name: '<svg …>', … }) auf
  var nachPaket = [];
  function paketDa(p){
    paket = p; paketStand = p ? 2 : 3;
    var l = warten; warten = [];
    l.forEach(ausPaket);
    l = nachPaket; nachPaket = [];
    l.forEach(function(f){ f(); });
  }
  // Bild für eine Zeichenfläche laden; fehlt die Datei, über das Paket
  var geladen = {};
  function laden(e){
    if (!geladen[e]) geladen[e] = new Promise(function(fertig){
      function versuch(src, zuerst){
        var b = new Image();
        b.onload = function(){ fertig(b); };
        b.onerror = function(){
          if (!zuerst || /^data:/.test(src)){ fertig(null); return; }
          var weiter = function(){ var d = datei(e); if (/^data:/.test(d)) versuch(d, false); else fertig(null); };
          if (paketStand >= 2) weiter(); else { nachPaket.push(weiter); paketHolen(); }
        };
        b.src = src;
      }
      versuch(datei(e), true);
    });
    return geladen[e];
  }

  var NICHT = /^(INPUT|TEXTAREA|SELECT|OPTION|SCRIPT|STYLE|NOSCRIPT|TITLE|CANVAS|IFRAME|TEMPLATE)$/;
  function ausgenommen(el){
    for (; el && el.nodeType === 1; el = el.parentNode)
      if (NICHT.test(el.tagName) || el.isContentEditable || (el.classList && el.classList.contains('emoji-text'))) return true;
    return false;
  }
  function textKnoten(n){
    textForm(n);
    var t = n.nodeValue, l = treffer(t);
    if (!l) return;
    var doc = n.ownerDocument, f = doc.createDocumentFragment(), pos = 0;
    l.forEach(function(m){
      if (m.index > pos) f.appendChild(doc.createTextNode(t.slice(pos, m.index)));
      var b = doc.createElement('img'); b.className = 'emo'; b.alt = m[0]; b.draggable = false; b.setAttribute('src', datei(m[0]));
      f.appendChild(b); pos = m.index + m[0].length;
    });
    if (pos < t.length) f.appendChild(doc.createTextNode(t.slice(pos)));
    // In Flex- und Grid-Behältern wäre jedes Stück ein eigenes Element, und die Leerzeichen am Rand fielen weg
    // («Hund🐶bellt»): dann alles in einem <span> zusammenhalten, wie vorher der eine Text
    var p = n.parentNode, anzeige = '';
    if (f.childNodes.length > 1){ try { anzeige = doc.defaultView.getComputedStyle(p).display || ''; } catch(x){} }
    if (/flex|grid/.test(anzeige)){ var sp = doc.createElement('span'); sp.appendChild(f); f = sp; }
    p.replaceChild(f, n);
  }
  // <text> mit nur einem Emoji → <image> gleicher Grösse und Lage
  function svgText(el){
    [].forEach.call(el.querySelectorAll('*'), function(k){ [].forEach.call(k.childNodes, function(x){ if (x.nodeType === 3) textForm(x); }); });
    [].forEach.call(el.childNodes, function(x){ if (x.nodeType === 3) textForm(x); });
    var inhalt = (el.textContent || '').trim(), l = treffer(inhalt);
    if (!l || l.length !== 1 || l[0][0] !== inhalt || el.querySelector('tspan, textPath')){
      // sonst: Emojis zwischen anderem Text
      if (l) gemischt(el);
      else if (el.hasAttribute('data-emo')) pruefen(el);
      return;
    }
    bilderWeg(el);
    var cs = el.ownerDocument.defaultView.getComputedStyle(el), fs = parseFloat(cs.fontSize) || 16;
    var zahl = function(a){ var v = parseFloat(String(el.getAttribute(a) || '0').split(/[\s,]+/)[0]); return isFinite(v) ? v : 0; };
    var s = fs * GROSS, x = zahl('x') + zahl('dx'), y = zahl('y') + zahl('dy'), anker = cs.textAnchor, linie = cs.dominantBaseline;
    x += anker === 'middle' ? -s / 2 : anker === 'end' ? -(fs * VORSCHUB + s) / 2 : (fs * VORSCHUB - s) / 2;
    y += /central|middle/.test(linie) ? -s / 2 : /hanging|before-edge/.test(linie) ? 0 : /after-edge|ideographic/.test(linie) ? -s : -fs * OBEN;
    var b = el.ownerDocument.createElementNS(SVG_NS, 'image');
    [].forEach.call(el.attributes, function(a){ if (!/^(x|y|dx|dy|rotate|textLength|lengthAdjust|font-.*|text-anchor|dominant-baseline|fill|stroke.*|paint-order|data-emo)$/.test(a.name)) b.setAttribute(a.name, a.value); });
    b.setAttribute('class', ((el.getAttribute('class') || '') + ' emo').trim());
    b.setAttribute('x', x.toFixed(2)); b.setAttribute('y', y.toFixed(2)); b.setAttribute('width', s.toFixed(2)); b.setAttribute('height', s.toFixed(2));
    b.setAttribute('href', datei(inhalt)); b.setAttribute('data-emoji', inhalt);
    el.parentNode.replaceChild(b, el);
  }
  /* <text> mit Emojis zwischen anderem Text (auch auf einem Pfad, <textPath>): Jedes Emoji wird ein unsichtbarer Platzhalter
     in einer eigenen <tspan class="emo-platz"> (Geviert-Leerzeichen in 1.25-facher Grösse = Vorschub des Noto-Emojis), und
     neben den Text kommt ein <image> an die gemessene Stelle des Platzhalters (bei Text auf einem Pfad samt Drehung).
     Text und Bilder gehören über data-emo / data-emo-zu zusammen. Gemessen wird wieder, wenn Schriften geladen sind, sich
     der Text ändert, eine verborgene Grafik sichtbar wird und in Kopien für PDF und Bild (Emoji.ausrichten). */
  var PLATZ = ' ', nummer = 0, offen = [];
  function gemischt(el){
    var doc = el.ownerDocument, knoten = [], w = doc.createTreeWalker(el, 4 /* Text */);
    for (var n = w.nextNode(); n; n = w.nextNode()) if (treffer(n.nodeValue) && !istPlatz(n.parentNode)) knoten.push(n);
    knoten.forEach(function(n){
      var t = n.nodeValue, l = treffer(t), f = doc.createDocumentFragment(), pos = 0;
      // Leerzeichen direkt neben einem Emoji als festes Leerzeichen (gleich breit): Wird die Grafik als Bild gezeichnet
      // (PDF), fiele das Leerzeichen nach dem Platzhalter sonst weg
      function stueck(a, b){ var x = t.slice(a, b); if (x) f.appendChild(doc.createTextNode(x.replace(/^ /, a > 0 ? '\u00A0' : ' ').replace(/ $/, b < t.length ? '\u00A0' : ' '))); }
      l.forEach(function(m){
        stueck(pos, m.index);
        var p = doc.createElementNS(SVG_NS, 'tspan');
        p.setAttribute('class', 'emo-platz'); p.setAttribute('data-emoji', m[0]); p.setAttribute('style', 'font-size:' + VORSCHUB + 'em');
        p.textContent = PLATZ; f.appendChild(p); pos = m.index + m[0].length;
      });
      stueck(pos, t.length);
      n.parentNode.replaceChild(f, n);
    });
    if (!el.hasAttribute('data-emo')) el.setAttribute('data-emo', 'e' + (++nummer));
    ausrichtenText(el);
  }
  function istPlatz(k){ return k && k.nodeType === 1 && k.classList && k.classList.contains('emo-platz'); }
  function bilderVon(el){
    var id = el.getAttribute('data-emo'), p = el.parentNode;
    return id && p ? [].slice.call(p.querySelectorAll('image[data-emo-zu="' + id + '"]')) : [];
  }
  function bilderWeg(el){ bilderVon(el).forEach(function(b){ b.parentNode.removeChild(b); }); el.removeAttribute('data-emo'); }
  // nach einer Änderung im Text: stimmen Platzhalter und Bilder noch überein?
  function pruefen(el){
    var plaetze = el.querySelectorAll('tspan.emo-platz');
    if (!plaetze.length){ bilderWeg(el); return; }
    if (bilderVon(el).length !== plaetze.length) ausrichtenText(el);
  }
  function ausrichtenText(el){
    var doc = el.ownerDocument, win = doc.defaultView, plaetze = [].slice.call(el.querySelectorAll('tspan.emo-platz'));
    if (!plaetze.length || !el.parentNode){ bilderWeg(el); return; }
    var masse = [];
    try {
      plaetze.forEach(function(p){
        if (!p.getNumberOfChars || p.getNumberOfChars() < 1) throw 0;
        var a = p.getStartPositionOfChar(0), e = p.getEndPositionOfChar(0), r = p.getRotationOfChar(0) || 0;
        var fs = parseFloat(win.getComputedStyle(p.parentNode).fontSize) || 16, lang = Math.hypot(e.x - a.x, e.y - a.y);
        if (!isFinite(a.x) || !isFinite(a.y) || !(lang > 0)) throw 0;
        masse.push({ x:a.x, y:a.y, r:r, lang:lang, fs:fs, linie:win.getComputedStyle(p).dominantBaseline, e:p.getAttribute('data-emoji') });
      });
    } catch(x){ if (offen.indexOf(el) < 0) offen.push(el); return; }   // noch nicht dargestellt: später nochmals
    var alt = bilderVon(el), id = el.getAttribute('data-emo'), trafo = el.getAttribute('transform') || '';
    if (alt.length !== masse.length){ alt.forEach(function(b){ b.parentNode.removeChild(b); }); alt = []; }
    var danach = el.nextSibling;
    masse.forEach(function(m, i){
      var b = alt[i];
      if (!b){
        b = doc.createElementNS(SVG_NS, 'image');
        b.setAttribute('data-emo-zu', id);
        ['style', 'opacity', 'visibility', 'display', 'clip-path', 'mask', 'filter'].forEach(function(a){ if (el.hasAttribute(a)) b.setAttribute(a, el.getAttribute(a)); });
        b.setAttribute('class', ((el.getAttribute('class') || '') + ' emo').trim());
        el.parentNode.insertBefore(b, danach);
      }
      var s = m.fs * GROSS, y = /central|middle/.test(m.linie) ? -s / 2 : /hanging|before-edge/.test(m.linie) ? 0 : /after-edge|ideographic/.test(m.linie) ? -s : -m.fs * OBEN;
      b.setAttribute('x', ((m.lang - s) / 2).toFixed(2)); b.setAttribute('y', y.toFixed(2));
      b.setAttribute('width', s.toFixed(2)); b.setAttribute('height', s.toFixed(2));
      b.setAttribute('transform', (trafo ? trafo + ' ' : '') + 'translate(' + m.x.toFixed(2) + ' ' + m.y.toFixed(2) + ')' + (m.r ? ' rotate(' + m.r.toFixed(2) + ')' : ''));
      if (b.getAttribute('data-emoji') !== m.e){ b.setAttribute('data-emoji', m.e); b.setAttribute('href', datei(m.e)); }
    });
    var k = offen.indexOf(el); if (k >= 0) offen.splice(k, 1);
  }
  // Alle gemischten Texte unter wurzel neu messen (nach Schriftwechsel; in Kopien für PDF und Bild)
  function ausrichten(wurzel){
    wurzel = wurzel || document;
    var l = wurzel.nodeType === 1 && wurzel.matches && wurzel.matches('text[data-emo]') ? [wurzel] : [].slice.call(wurzel.querySelectorAll('text[data-emo]'));
    l.forEach(ausrichtenText);
  }
  var nochmalGeplant = false;
  function offeneNochmals(){
    if (!offen.length || nochmalGeplant) return;
    nochmalGeplant = true;
    (window.requestAnimationFrame || setTimeout)(function(){
      nochmalGeplant = false;
      offen.slice().forEach(function(el){ if (!el.isConnected){ offen.splice(offen.indexOf(el), 1); return; } ausrichtenText(el); });
    });
  }
  function svgErsetzen(svg){
    if (svg.tagName !== 'svg' && svg.tagName !== 'text' && svg.closest){ var t0 = svg.closest('text'); if (t0){ if (!ausgenommen(t0)) svgText(t0); return; } }
    [].slice.call(svg.tagName === 'text' ? [svg] : svg.querySelectorAll('text')).forEach(function(t){ if (!ausgenommen(t)) svgText(t); });
  }
  // Alle Emojis unter wurzel (Element, Textknoten oder Dokument) ersetzen
  function ersetzen(wurzel){
    if (!RE || !wurzel) return;
    var art = wurzel.nodeType;
    if (art === 3){
      var p = wurzel.parentNode; if (!p) return;
      if (p.namespaceURI === SVG_NS){ var t = p.closest ? p.closest('text') : null; if (t && !ausgenommen(t)) svgText(t); }
      else if (!ausgenommen(p)) textKnoten(wurzel);
      return;
    }
    if (art !== 1 && art !== 9 && art !== 11) return;
    if (art === 1 && ausgenommen(wurzel)) return;
    if (art === 1 && wurzel.namespaceURI === SVG_NS){ svgErsetzen(wurzel); return; }
    var doc = wurzel.ownerDocument || wurzel, texte = [], svgs = [];
    var w = doc.createTreeWalker(wurzel, 5 /* Elemente und Text */, { acceptNode:function(n){
      if (n.nodeType === 3) return 1;
      if (n.namespaceURI === SVG_NS){ if (n.tagName === 'svg') svgs.push(n); return 2; }   // Grafik für sich behandeln
      return NICHT.test(n.tagName) || n.isContentEditable || n.classList.contains('emoji-text') ? 2 : 3;   // 2 = samt Inhalt auslassen
    } });
    for (var n = w.nextNode(); n; n = w.nextNode()) if (n.nodeType === 3 && (treffer(n.nodeValue) || hatTextZeichen(n.nodeValue))) texte.push(n);
    texte.forEach(textKnoten);
    svgs.forEach(svgErsetzen);
  }
  function html(t){
    t = String(t); var l = treffer(t); if (!l) return t;
    var aus = '', pos = 0;
    l.forEach(function(m){ aus += t.slice(pos, m.index) + '<img class="emo" src="' + datei(m[0]) + '" alt="' + m[0] + '" draggable="false">'; pos = m.index + m[0].length; });
    return aus + t.slice(pos);
  }
  function zerlegen(t){
    t = String(t); var l = treffer(t) || [], aus = [], pos = 0;
    function zeichen(x){ Array.from(x).forEach(function(c){ aus.push({ c:c, emoji:false }); }); }
    l.forEach(function(m){ zeichen(t.slice(pos, m.index)); aus.push({ c:m[0], emoji:true }); pos = m.index + m[0].length; });
    zeichen(t.slice(pos));
    return aus;
  }
  var daten = {};
  function alsDaten(url){
    if (!daten[url]) daten[url] = fetch(url).then(function(r){ if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function(t){ return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(t))); }).catch(function(){ delete daten[url]; return ''; });
    return daten[url];
  }
  function einbetten(wurzel){
    return Promise.all([].map.call(wurzel.querySelectorAll('svg image.emo'), function(b){
      var h = b.getAttribute('href') || '';
      if (/^data:/.test(h) || !window.fetch) return null;
      return alsDaten(new URL(h, wurzel.ownerDocument.baseURI).href).then(function(d){ if (d) b.setAttribute('href', d); });
    }));
  }

  function beobachten(){
    if (!RE || !window.MutationObserver) return;
    var s = document.createElement('style'); s.textContent = STIL; document.head.appendChild(s);
    document.addEventListener('error', fehlt, true);
    ersetzen(document.body);
    new MutationObserver(function(liste){
      liste.forEach(function(m){
        if (m.type === 'characterData') ersetzen(m.target);
        else if (m.type === 'attributes'){
          // Text mit Emoji-Bildern verschoben oder anders gesetzt: neu messen; Grafik sichtbar geworden: offene messen
          var z = m.target;
          if (z.namespaceURI === SVG_NS && z.closest && !(z.classList && z.classList.contains('emo'))){ var t = z.closest('text[data-emo]'); if (t) ausrichtenText(t); }
          offeneNochmals();
        }
        else {
          [].forEach.call(m.removedNodes, function(n){   // entfernter Text: seine Bilder auch
            if (n.nodeType === 1 && n.getAttribute && n.getAttribute('data-emo') && m.target.querySelectorAll)
              [].forEach.call(m.target.querySelectorAll('image[data-emo-zu="' + n.getAttribute('data-emo') + '"]'), function(b){ b.parentNode.removeChild(b); });
          });
          [].forEach.call(m.addedNodes, function(n){ if (n.parentNode) ersetzen(n); });
        }
      });
    }).observe(document.body, { childList:true, subtree:true, characterData:true, attributes:true,
      attributeFilter:['class', 'hidden', 'style', 'x', 'y', 'dx', 'dy', 'transform', 'font-size', 'text-anchor', 'startOffset'] });
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function(){ ausrichten(document); });
  }
  if (document.body) beobachten(); else document.addEventListener('DOMContentLoaded', beobachten);

  return { ersetzen:ersetzen, einbetten:einbetten, ausrichten:ausrichten, html:html, datei:datei, zerlegen:zerlegen, laden:laden,
    masse:{ gross:GROSS, oben:OBEN, vorschub:VORSCHUB }, ordner:ORDNER, paket:paketDa };
})();
