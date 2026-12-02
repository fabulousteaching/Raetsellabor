/* Rätsellabor – Spielseite «Digital lösen» (geladen von api/digital-seite.php, Adresse …/D/<ID>/)
   Zeigt das Rätsel als Bild (wie im PDF) und legt die Bedienung darüber – je nachdem, was der Generator mitgibt:
   Felder zum Eintippen, Raster zum Ausmalen, Wörter markieren, einen Weg ziehen, frei zeichnen (Stift), rote Folie,
   Antworten unter dem Bild. Sind alle Teile gelöst: «Geschafft!». Der Stand bleibt im Browser gespeichert.
   DigitalSpiel.starte(wurzel, P, T): P = { id, bild, b, h, aufgabe }, T = Texte in der Sprache des Rätsels. */
var DigitalSpiel = (function(){
  'use strict';
  var STIFT_FARBEN = ['#1F6FEB', '#E5484D', '#1A9A55', '#1C2530'];
  var MARK_FARBEN = ['rgba(255,196,0,.45)', 'rgba(64,196,255,.42)', 'rgba(120,220,90,.45)', 'rgba(255,120,170,.42)', 'rgba(180,140,255,.42)'];

  function norm(s, zahl){
    s = String(s || '').normalize('NFC').toUpperCase().replace(/ẞ/g, 'SS').replace(/ß/g, 'SS').replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE').replace(/Œ/g, 'OE').replace(/Æ/g, 'AE');
    s = s.normalize('NFD').replace(/[̀-ͯ]/g, '');
    return zahl ? s.replace(/[’'\s]/g, '').replace(/,/g, '.').replace(/[^0-9.\-\/]/g, '') : s.replace(/[^A-Z0-9]/g, '');
  }
  // Stimmt die Eingabe? Leer zählt nie. Hat die Lösung keine Buchstaben oder Ziffern (z. B. «↑»), zählt sie, wie sie ist (ohne Leerzeichen).
  function gleich(eingabe, loesung, zahl){
    var roh = String(eingabe || '').replace(/\s/g, ''), soll = norm(loesung, zahl);
    if (!roh) return false;
    if (soll === '') return roh.toUpperCase() === String(loesung || '').replace(/\s/g, '').toUpperCase();
    return norm(eingabe, zahl) === soll;
  }
  function el(tag, klasse, text){ var e = document.createElement(tag); if (klasse) e.className = klasse; if (text !== undefined) e.textContent = text; return e; }

  function starte(wurzel, P, T){
    var A = P.aufgabe || {}, B = P.b, H = P.h, SPEICHER = 'digital-' + P.id;
    var $ = function(s){ return wurzel.querySelector(s); };
    var stand = {};
    try { stand = JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch(e){ stand = {}; }
    var speicherZeit = 0;
    function speichern(){ clearTimeout(speicherZeit); speicherZeit = setTimeout(function(){ try { localStorage.setItem(SPEICHER, JSON.stringify(stand)); } catch(e){} }, 300); }
    var geschafft = false;

    /* ---------- Aufbau ---------- */
    var leiste = $('#leiste'), flaeche = $('#flaeche'), bild = $('#bildEl'), statusEl = $('#status');
    flaeche.style.aspectRatio = B + ' / ' + H;
    var rot = el('div', 'rotfolie'); rot.hidden = true; flaeche.appendChild(rot);
    var cvMalen = el('canvas', 'ebene'), cvSpur = el('canvas', 'ebene spur'), cvStift = el('canvas', 'ebene');   // Spur: Markierungen und Weg wie Leuchtstift (Buchstaben bleiben lesbar)
    [cvMalen, cvSpur, cvStift].forEach(function(c){ c.setAttribute('aria-hidden', 'true'); flaeche.appendChild(c); });
    var fang = el('div', 'fang'); flaeche.appendChild(fang);
    var felderEl = el('div', 'felder'); flaeche.appendChild(felderEl);
    var k = 1, dpr = 1;   // Bildpunkte → Anzeige
    function groesse(){
      var w = flaeche.clientWidth, h = flaeche.clientHeight;
      if (!w) return;
      k = w / B; dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      [cvMalen, cvSpur, cvStift].forEach(function(c){ c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px'; });
      felder.forEach(function(f){ f.input.style.fontSize = Math.max(9, Math.min(f.r[3] * k * 0.62, f.r[2] * k * (f.l.length > 1 ? 0.42 : 0.7))) + 'px'; });
      zeichneMalen(); zeichneSpur(); zeichneStift();
    }
    function ctx(c){ var x = c.getContext('2d'); x.setTransform(dpr * k, 0, 0, dpr * k, 0, 0); return x; }
    function punkt(ev){ var r = flaeche.getBoundingClientRect(); return [(ev.clientX - r.left) / k, (ev.clientY - r.top) / k]; }
    function prozent(r){ return 'left:' + (r[0] / B * 100) + '%;top:' + (r[1] / H * 100) + '%;width:' + (r[2] / B * 100) + '%;height:' + (r[3] / H * 100) + '%'; }

    /* ---------- Werkzeuge ---------- */
    var werkzeug = null, knoepfe = {};
    function knopf(id, symbol, titel){
      var b = el('button', 'wz'); b.type = 'button'; b.dataset.wz = id; b.title = titel; b.setAttribute('aria-label', titel);
      b.innerHTML = '<span aria-hidden="true">' + symbol + '</span><small></small>'; b.querySelector('small').textContent = titel;
      leiste.appendChild(b); knoepfe[id] = b; return b;
    }
    function waehle(id){
      werkzeug = id;
      Object.keys(knoepfe).forEach(function(k2){ if (knoepfe[k2].dataset.wz) knoepfe[k2].setAttribute('aria-pressed', k2 === id ? 'true' : 'false'); });
      var zeichnen = ['stift', 'radierer', 'markieren', 'weg', 'malen'].indexOf(id) >= 0;
      fang.style.pointerEvents = zeichnen ? 'auto' : 'none';
      felderEl.style.pointerEvents = zeichnen ? 'none' : '';
      wurzel.classList.toggle('mit-stift', id === 'stift'); wurzel.classList.toggle('mit-radierer', id === 'radierer');
      farbenEl.hidden = id !== 'stift';
      malFarbenEl.hidden = id !== 'malen';
    }

    /* ---------- Felder zum Eintippen ---------- */
    var felder = (A.felder || []).map(function(f, i){
      var inp = el('input', 'feld');
      inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('autocapitalize', 'characters'); inp.setAttribute('autocorrect', 'off');
      inp.setAttribute('aria-label', T.feld.replace('{n}', i + 1));
      if (/^\d+$/.test(f.l)) inp.inputMode = 'numeric';
      inp.maxLength = f.l.length > 1 ? f.l.length + 3 : 2;
      inp.style.cssText = prozent(f.r);
      inp.value = (stand.felder && stand.felder[i]) || '';
      felderEl.appendChild(inp);
      return { r:f.r, l:f.l, input:inp, i:i };
    });
    // Nachbarn: direkt rechts / unten (gleiche Zeile bzw. Spalte, anschliessend) – für Raster wie im Kreuzworträtsel
    felder.forEach(function(f){
      felder.forEach(function(g){
        if (g === f) return;
        if (Math.abs(g.r[1] - f.r[1]) < f.r[3] * 0.3 && Math.abs(g.r[0] - (f.r[0] + f.r[2])) < f.r[2] * 0.35) { f.rechts = g; g.links = f; }
        if (Math.abs(g.r[0] - f.r[0]) < f.r[2] * 0.3 && Math.abs(g.r[1] - (f.r[1] + f.r[3])) < f.r[3] * 0.35) { f.unten = g; g.oben = f; }
      });
    });
    // nur waagrechte Kästchenreihen (Morsecode, Code-Kästchen …): am Ende eines Worts weiter zum nächsten Wort
    var nurWaagrecht = !felder.some(function(f){ return f.unten; });
    var richtung = 'h', aktiv = null;
    function wortVon(f){
      var l = [f], a = f, v = richtung === 'h' ? 'links' : 'oben', n = richtung === 'h' ? 'rechts' : 'unten';
      while (a[v]){ a = a[v]; l.unshift(a); }
      a = f; while (a[n]){ a = a[n]; l.push(a); }
      return l;
    }
    function markiereWort(){
      felder.forEach(function(f){ f.input.classList.remove('im-wort'); });
      if (!aktiv || (!aktiv.rechts && !aktiv.links && !aktiv.oben && !aktiv.unten)) return;
      wortVon(aktiv).forEach(function(f){ f.input.classList.add('im-wort'); });
    }
    felder.forEach(function(f){
      var inp = f.input, letzterTipp = 0;
      inp.addEventListener('pointerdown', function(){ letzterTipp = aktiv === f ? Date.now() : 0; });
      inp.addEventListener('focus', function(){
        var h = f.rechts || f.links, v = f.unten || f.oben;
        if (aktiv === f && letzterTipp && h && v) richtung = richtung === 'h' ? 'v' : 'h';
        else if (richtung === 'h' && !h && v) richtung = 'v';
        else if (richtung === 'v' && !v && h) richtung = 'h';
        aktiv = f; markiereWort();
        var vorher = inp.value; setTimeout(function(){ if (document.activeElement === inp && inp.value === vorher) try { inp.select(); } catch(e){} }, 0);   // nicht, wenn schon getippt wurde
      });
      inp.addEventListener('click', function(){
        // nochmals tippen: Richtung wechseln
        var h = f.rechts || f.links, v = f.unten || f.oben;
        if (letzterTipp && h && v){ richtung = richtung === 'h' ? 'v' : 'h'; markiereWort(); letzterTipp = 0; }
      });
      inp.addEventListener('input', function(){
        var v = inp.value.replace(/ß/g, 'ẞ').toUpperCase();   // «ß» bleibt ein Zeichen (sonst «SS» und nur noch «S»)
        if (f.l.length <= 1) v = v.replace(/\s/g, '').slice(-1);
        inp.value = v; inp.classList.remove('falsch');
        (stand.felder || (stand.felder = []))[f.i] = v; speichern();
        if (v && f.l.length <= 1) weiter(f, 1);
        pruefeFelder(false);
      });
      inp.addEventListener('keydown', function(e){
        if (e.key === 'Backspace' && !inp.value){ e.preventDefault(); weiter(f, -1, true); }
        else if (e.key === 'ArrowRight' && f.rechts){ e.preventDefault(); richtung = 'h'; f.rechts.input.focus(); }
        else if (e.key === 'ArrowLeft' && f.links){ e.preventDefault(); richtung = 'h'; f.links.input.focus(); }
        else if (e.key === 'ArrowDown' && f.unten){ e.preventDefault(); richtung = 'v'; f.unten.input.focus(); }
        else if (e.key === 'ArrowUp' && f.oben){ e.preventDefault(); richtung = 'v'; f.oben.input.focus(); }
        else if (e.key === 'Enter'){ e.preventDefault(); pruefen(); }
      });
    });
    function weiter(f, s, loeschen){
      var n = s > 0 ? (richtung === 'h' ? f.rechts : f.unten) : (richtung === 'h' ? f.links : f.oben);
      var hatNachbarn = f.rechts || f.links || f.oben || f.unten;
      if (!n && (!hatNachbarn || nurWaagrecht && richtung === 'h')) n = felder[f.i + s];
      if (!n) return;
      n.input.focus();
      if (loeschen){ n.input.value = ''; (stand.felder || (stand.felder = []))[n.i] = ''; speichern(); }
    }
    function felderStimmen(){ return felder.every(function(f){ return gleich(f.input.value, f.l, /^\d+$/.test(f.l)); }); }
    function felderVoll(){ return felder.every(function(f){ return f.input.value.trim() !== ''; }); }
    function pruefeFelder(zeigen){
      if (!felder.length) return true;
      var ok = felderStimmen();
      if (zeigen) felder.forEach(function(f){ var falsch = f.input.value.trim() !== '' && !gleich(f.input.value, f.l, /^\d+$/.test(f.l)); f.input.classList.toggle('falsch', falsch); });
      if (ok) fertigPruefen();
      else zeigeStatus();
      return ok;
    }

    /* ---------- Ausmalen ---------- */
    var M = A.ausmalen || null, ist = null, malFarbe = 1;
    if (M){
      ist = (stand.malen && stand.malen.length === M.soll.length ? stand.malen : M.soll.replace(/[^.]/g, '0')).split('');
    }
    function zeichneMalen(){
      if (!M) return;
      var c = ctx(cvMalen); c.clearRect(0, 0, B, H);
      for (var z = 0; z < M.zeilen; z++) for (var s = 0; s < M.spalten; s++){
        var v = ist[z * M.spalten + s];
        if (v === '0' || v === '.') continue;
        if (v === 'x'){   // als leer markiert: ein Kreuz wie auf Papier
          var x0 = M.x + s * M.w, y0 = M.y + z * M.h, r = Math.min(M.w, M.h) * 0.28;
          c.globalAlpha = 0.8; c.strokeStyle = '#5B6573'; c.lineWidth = Math.max(1, Math.min(M.w, M.h) * 0.08); c.lineCap = 'round';
          c.beginPath(); c.moveTo(x0 + M.w / 2 - r, y0 + M.h / 2 - r); c.lineTo(x0 + M.w / 2 + r, y0 + M.h / 2 + r);
          c.moveTo(x0 + M.w / 2 + r, y0 + M.h / 2 - r); c.lineTo(x0 + M.w / 2 - r, y0 + M.h / 2 + r); c.stroke();
          continue;
        }
        c.globalAlpha = 0.86; c.fillStyle = M.farben[(+v - 1) % M.farben.length];
        c.fillRect(M.x + s * M.w, M.y + z * M.h, M.w + 0.6, M.h + 0.6);
      }
      c.globalAlpha = 1;
    }
    function malZelle(p){
      var s = Math.floor((p[0] - M.x) / M.w), z = Math.floor((p[1] - M.y) / M.h);
      if (z < 0 || s < 0 || z >= M.zeilen || s >= M.spalten) return -1;
      return z * M.spalten + s;
    }
    function malenStimmt(){ if (!M) return true; for (var i = 0; i < M.soll.length; i++) if (M.soll[i] !== '.' && M.soll[i] !== (ist[i] === 'x' ? '0' : ist[i])) return false; return true; }   // ✕ zählt als leer

    /* ---------- Markieren (Wörter im Raster) ---------- */
    var W = A.markieren || null, gefunden = (stand.gefunden || []).slice(), zug = null;
    // Buchstaben des Felds (freiwillig): Steckt ein Wort auch anderswo im Feld (AFFE in GIRAFFE), gilt diese Stelle ebenfalls
    var buch = W && W.buchstaben ? Array.from(W.buchstaben) : null, orte = stand.orte && typeof stand.orte === 'object' ? stand.orte : {};
    if (buch && buch.length !== W.zeilen * W.spalten) buch = null;
    function zelleIn(g, p){
      var s = Math.floor((p[0] - g.x) / g.w), z = Math.floor((p[1] - g.y) / g.h);
      return { z:Math.max(0, Math.min(g.zeilen - 1, z)), s:Math.max(0, Math.min(g.spalten - 1, s)), drin:z >= 0 && s >= 0 && z < g.zeilen && s < g.spalten };
    }
    function mitte(g, z, s){ return [g.x + (s + 0.5) * g.w, g.y + (z + 0.5) * g.h]; }
    // Endfeld auf eine der 8 Richtungen einrasten
    function gerade(a, b){
      var dz = b.z - a.z, ds = b.s - a.s, n = Math.max(Math.abs(dz), Math.abs(ds));
      if (!n) return { z:a.z, s:a.s };
      var w = Math.atan2(dz, ds), r = Math.round(w / (Math.PI / 4)) * (Math.PI / 4);
      var rz = Math.round(Math.sin(r)), rs = Math.round(Math.cos(r));
      var len = Math.round(Math.abs(rz) && Math.abs(rs) ? (Math.abs(dz) + Math.abs(ds)) / 2 : n);
      var z = a.z + rz * len, s = a.s + rs * len;
      while (z < 0 || s < 0 || z >= W.zeilen || s >= W.spalten){ len--; z = a.z + rz * len; s = a.s + rs * len; }
      return { z:z, s:s };
    }
    function kapsel(c, g, a, b, farbe){
      var p = mitte(g, a.z, a.s), q = mitte(g, b.z, b.s);
      c.lineCap = 'round'; c.strokeStyle = farbe; c.lineWidth = Math.min(g.w, g.h) * 0.78;
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0] + 0.01, q[1]); c.stroke();
    }
    function zeichneSpur(){
      var c = ctx(cvSpur); c.clearRect(0, 0, B, H);
      if (W){
        gefunden.forEach(function(i, n){ var w = orte[i] || W.woerter[i]; kapsel(c, W, { z:w[0], s:w[1] }, { z:w[2], s:w[3] }, MARK_FARBEN[n % MARK_FARBEN.length]); });
        if (zug) kapsel(c, W, zug.a, zug.b, zug.falsch ? 'rgba(229,72,77,.4)' : 'rgba(31,111,235,.32)');
      }
      if (G) zeichneWeg(c);
    }
    function wortPruefen(a, b){
      for (var i = 0; i < W.woerter.length; i++){
        var w = W.woerter[i];
        if ((w[0] === a.z && w[1] === a.s && w[2] === b.z && w[3] === b.s) || (w[2] === a.z && w[3] === a.s && w[0] === b.z && w[1] === b.s)) return i;
      }
      if (!buch) return -1;
      var t = strecke(a, b);
      for (var j = 0; j < W.woerter.length; j++){
        if (gefunden.indexOf(j) >= 0) continue;
        var v = W.woerter[j], wt = strecke({ z:v[0], s:v[1] }, { z:v[2], s:v[3] });
        if (t === wt || t === wt.split('').reverse().join('')){ orte[j] = [a.z, a.s, b.z, b.s]; stand.orte = orte; return j; }
      }
      return -1;
    }
    function strecke(a, b){
      var dz = Math.sign(b.z - a.z), ds = Math.sign(b.s - a.s), n = Math.max(Math.abs(b.z - a.z), Math.abs(b.s - a.s)), t = '';
      for (var k = 0; k <= n; k++) t += buch[(a.z + dz * k) * W.spalten + a.s + ds * k] || '';
      return t.toUpperCase();
    }

    /* ---------- Weg (Labyrinth) ---------- */
    var G = A.weg || null, pfad = null;
    if (G){
      pfad = (stand.weg || []).filter(function(p){ return Array.isArray(p) && p.length === 2; });
      if (!pfad.length || pfad[0][0] !== G.start[0] || pfad[0][1] !== G.start[1]) pfad = [G.start.slice()];
    }
    function offen(z, s, dz, ds){
      var v = parseInt(G.offen.charAt(z * G.spalten + s), 16) || 0;
      return dz === -1 ? !!(v & 1) : ds === 1 ? !!(v & 2) : dz === 1 ? !!(v & 4) : !!(v & 8);
    }
    function zeichneWeg(c){
      if (!pfad.length) return;
      c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(229,72,77,.78)'; c.lineWidth = Math.min(G.w, G.h) * 0.34;
      c.beginPath();
      pfad.forEach(function(p, i){ var m = mitte(G, p[0], p[1]); if (i) c.lineTo(m[0], m[1]); else c.moveTo(m[0], m[1]); });
      if (pfad.length === 1){ var m0 = mitte(G, pfad[0][0], pfad[0][1]); c.lineTo(m0[0] + 0.01, m0[1]); }
      c.stroke();
      var e = mitte(G, pfad[pfad.length - 1][0], pfad[pfad.length - 1][1]);
      c.fillStyle = '#E5484D'; c.beginPath(); c.arc(e[0], e[1], Math.min(G.w, G.h) * 0.26, 0, 2 * Math.PI); c.fill();
    }
    function wegSchritt(ziel){
      // vom letzten Feld des Wegs Schritt für Schritt Richtung Ziel-Feld (nur durch offene Wände)
      for (var n = 0; n < 400; n++){
        var l = pfad[pfad.length - 1], dz = ziel.z - l[0], ds = ziel.s - l[1];
        if (!dz && !ds) return;
        var schritte = Math.abs(dz) >= Math.abs(ds) ? [[Math.sign(dz), 0], [0, Math.sign(ds)]] : [[0, Math.sign(ds)], [Math.sign(dz), 0]];
        var ging = false;
        for (var j = 0; j < 2 && !ging; j++){
          var st = schritte[j]; if (!st[0] && !st[1]) continue;
          if (!offen(l[0], l[1], st[0], st[1])) continue;
          var nz = l[0] + st[0], ns = l[1] + st[1], v = pfad.length > 1 ? pfad[pfad.length - 2] : null;
          if (v && v[0] === nz && v[1] === ns) pfad.pop();
          else {
            var schon = -1; pfad.forEach(function(p, i){ if (p[0] === nz && p[1] === ns) schon = i; });
            if (schon >= 0) pfad.length = schon + 1; else pfad.push([nz, ns]);
          }
          ging = true;
        }
        if (!ging) return;
      }
    }
    function wegFertig(){ if (!G) return true; var l = pfad[pfad.length - 1]; return l[0] === G.ziel[0] && l[1] === G.ziel[1]; }

    /* ---------- Stift ---------- */
    var striche = Array.isArray(stand.striche) ? stand.striche : [], stiftFarbe = STIFT_FARBEN[0], strich = null;
    function zeichneStift(){
      var c = ctx(cvStift); c.clearRect(0, 0, B, H);
      c.lineCap = 'round'; c.lineJoin = 'round';
      striche.concat(strich ? [strich] : []).forEach(function(s){
        c.strokeStyle = s.f; c.lineWidth = s.b; c.beginPath();
        s.p.forEach(function(p, i){ if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
        if (s.p.length === 1) c.lineTo(s.p[0][0] + 0.01, s.p[0][1]);
        c.stroke();
      });
    }
    function radiere(p){
      var r = B * 0.012, vorher = striche.length;
      striche = striche.filter(function(s){ return !s.p.some(function(q){ return Math.abs(q[0] - p[0]) < r && Math.abs(q[1] - p[1]) < r; }); });
      if (striche.length !== vorher){ stand.striche = striche; speichern(); zeichneStift(); }
    }

    /* ---------- Zeigen und Ziehen ---------- */
    var zieht = false, malWert = null;
    fang.addEventListener('pointerdown', function(ev){
      if (ev.button > 0 || geschafft && werkzeug !== 'stift' && werkzeug !== 'radierer') return;
      var p = punkt(ev); zieht = true;
      try { fang.setPointerCapture(ev.pointerId); } catch(e){}
      if (werkzeug === 'stift'){ strich = { f:stiftFarbe, b:B * 0.0045, p:[[Math.round(p[0]), Math.round(p[1])]] }; zeichneStift(); }
      else if (werkzeug === 'radierer') radiere(p);
      else if (werkzeug === 'markieren' && W){ var a = zelleIn(W, p); if (!a.drin){ zieht = false; return; } zug = { a:a, b:a }; zeichneSpur(); }
      else if (werkzeug === 'weg' && G){
        var c = zelleIn(G, p), i = -1;
        pfad.forEach(function(q, j){ if (q[0] === c.z && q[1] === c.s) i = j; });
        if (i < 0){ zieht = false; return; }   // nur am Weg weiterziehen
        pfad.length = i + 1; zeichneSpur();
      }
      else if (werkzeug === 'malen' && M){
        var idx = malZelle(p); if (idx < 0 || M.soll[idx] === '.'){ zieht = false; return; }
        malWert = ist[idx] === String(malFarbe) ? '0' : String(malFarbe);
        ist[idx] = malWert; zeichneMalen();
      }
      ev.preventDefault();
    });
    fang.addEventListener('pointermove', function(ev){
      if (!zieht) return;
      var p = punkt(ev);
      if (werkzeug === 'stift' && strich){ var l = strich.p[strich.p.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2){ strich.p.push([Math.round(p[0]), Math.round(p[1])]); zeichneStift(); } }
      else if (werkzeug === 'radierer') radiere(p);
      else if (werkzeug === 'markieren' && zug){ zug.b = gerade(zug.a, zelleIn(W, p)); zeichneSpur(); }
      else if (werkzeug === 'weg' && G){ wegSchritt(zelleIn(G, p)); zeichneSpur(); }
      else if (werkzeug === 'malen' && M && malWert !== null){ var idx = malZelle(p); if (idx >= 0 && M.soll[idx] !== '.' && ist[idx] !== malWert){ ist[idx] = malWert; zeichneMalen(); } }
    });
    function loslassen(){
      if (!zieht) return;
      zieht = false;
      if (werkzeug === 'stift' && strich){ striche.push(strich); strich = null; stand.striche = striche.length < 400 ? striche : striche.slice(-400); speichern(); zeichneStift(); }
      else if (werkzeug === 'markieren' && zug){
        var i = zug.a.z === zug.b.z && zug.a.s === zug.b.s ? -2 : wortPruefen(zug.a, zug.b);
        if (i >= 0 && gefunden.indexOf(i) < 0){ gefunden.push(i); stand.gefunden = gefunden; speichern(); zug = null; zeichneSpur(); fertigPruefen(); }
        else if (i === -2 || i >= 0){ zug = null; zeichneSpur(); }
        else { zug.falsch = true; zeichneSpur(); setTimeout(function(){ zug = null; zeichneSpur(); }, 350); }
      }
      else if (werkzeug === 'weg' && G){ stand.weg = pfad; speichern(); fertigPruefen(); }
      else if (werkzeug === 'malen' && M){ malWert = null; stand.malen = ist.join(''); speichern(); fertigPruefen(); }
    }
    fang.addEventListener('pointerup', loslassen);
    fang.addEventListener('pointercancel', function(){ strich = null; zug = null; zieht = false; malWert = null; zeichneStift(); zeichneSpur(); });

    /* ---------- Antworten unter dem Bild ---------- */
    var antwortEl = $('#antworten'), antworten = (A.antworten || []).map(function(a, i){
      var zeile = el('label', 'antwort'), t = el('span', 'frage', a.frage || T.loesung), inp = el('input'), mark = el('span', 'mark');
      inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false;
      if (a.art === 'zahl') inp.inputMode = 'decimal';
      inp.value = (stand.antworten && stand.antworten[i]) || '';
      inp.addEventListener('input', function(){ (stand.antworten || (stand.antworten = []))[i] = inp.value; speichern(); zeile.classList.remove('richtig', 'falsch'); mark.textContent = ''; if (stimmt()) fertigPruefen(); });
      inp.addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); pruefen(); } });
      zeile.appendChild(t); zeile.appendChild(inp); zeile.appendChild(mark); antwortEl.appendChild(zeile);
      function stimmt(){ return gleich(inp.value, a.loesung, a.art === 'zahl'); }
      return { zeile:zeile, inp:inp, mark:mark, stimmt:stimmt };
    });
    var pruefKnopf = $('#pruefen');
    if (felder.length || antworten.length) pruefKnopf.hidden = false;
    pruefKnopf.addEventListener('click', pruefen);
    function pruefen(){
      pruefeFelder(true);
      antworten.forEach(function(a){
        var leer = !a.inp.value.trim(), ok = a.stimmt();
        a.zeile.classList.toggle('richtig', ok); a.zeile.classList.toggle('falsch', !ok && !leer);
        a.mark.textContent = ok ? '✓' : leer ? '' : '✗';
      });
      if (!fertigPruefen()){
        var falsch = felder.filter(function(f){ return f.input.classList.contains('falsch'); }).length;
        statusEl.textContent = (falsch ? (falsch === 1 ? T.felderFalsch1 : T.felderFalsch).replace('{n}', falsch) + ' ' : '') + T.nochNicht;
        statusEl.className = 'status hinweis';
      }
    }

    /* ---------- Fortschritt und «Geschafft!» ---------- */
    function alleGeloest(){
      return (!felder.length || felderStimmen()) && malenStimmt() && (!W || gefunden.length === W.woerter.length) && wegFertig() &&
        antworten.every(function(a){ return a.stimmt(); });
    }
    function zeigeStatus(){
      var t = [];
      if (W) t.push((W.woerter.length === 1 ? T.woerter1 : T.woerter).replace('{a}', gefunden.length).replace('{b}', W.woerter.length));
      if (felder.length){ var v = felder.filter(function(f){ return f.input.value.trim(); }).length; t.push((felder.length === 1 ? T.felder1 : T.felder).replace('{a}', v).replace('{b}', felder.length)); }
      if (G && wegFertig()) t.push(T.zielErreicht);
      statusEl.textContent = t.join(' · '); statusEl.className = 'status';
    }
    function fertigPruefen(){
      zeigeStatus();
      if (geschafft || !alleGeloest()) return geschafft;
      geschafft = true;
      var g = $('#geschafft');
      mitLinks(g.querySelector('.erfolg'), A.erfolg || '');
      g.hidden = false; konfetti();
      felder.forEach(function(f){ f.input.classList.add('richtig'); f.input.blur(); });
      antworten.forEach(function(a){ a.zeile.classList.add('richtig'); a.mark.textContent = '✓'; });
      return true;
    }
    // Text mit anklickbaren Links (nur http/https; alles andere bleibt reiner Text)
    function mitLinks(ziel, text){
      ziel.textContent = '';
      String(text).split(/(https?:\/\/[^\s<>«»"]*[^\s<>«»".,!?;:)])/).forEach(function(t, i){
        if (!(i % 2)){ if (t) ziel.appendChild(document.createTextNode(t)); return; }
        var a = el('a', '', t); a.href = t; a.target = '_blank'; a.rel = 'noopener noreferrer nofollow'; ziel.appendChild(a);
      });
    }
    function konfetti(){
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var kf = el('div', 'konfetti'), f = ['#0075BA', '#FAD852', '#68D77E', '#63C2EA', '#EC4157', '#1A8FD6'];
      kf.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 34; i++){ var e = el('i'); e.style.cssText = 'left:' + (i * 37 % 100) + '%;background:' + f[i % 6] + ';animation-delay:' + (i * 0.13 % 1.6).toFixed(2) + 's;animation-duration:' + (2.6 + i % 5 * 0.3).toFixed(1) + 's'; kf.appendChild(e); }
      document.body.appendChild(kf); setTimeout(function(){ kf.remove(); }, 5200);
    }
    $('#neu').addEventListener('click', function(){
      if (!confirm(T.neuFrage)) return;
      try { localStorage.removeItem(SPEICHER); } catch(e){}
      location.reload();
    });
    $('#weiter').addEventListener('click', function(){ $('#geschafft').hidden = true; });

    /* ---------- Werkzeugleiste ---------- */
    var farbenEl = el('div', 'farben'), malFarbenEl = el('div', 'farben');
    farbenEl.hidden = true; malFarbenEl.hidden = true;
    if (G) knopf('weg', '〰️', T.wzWeg);
    if (W) knopf('markieren', '🖍️', T.wzMarkieren);
    if (M) knopf('malen', '🎨', T.wzMalen);
    if (felder.length) knopf('tippen', '⌨️', T.wzTippen);
    if (A.stift){ knopf('stift', '✏️', T.wzStift); knopf('radierer', '🧽', T.wzRadierer); }
    if (A.stift || G || W || M) knopf('hand', '✋', T.wzHand);
    leiste.appendChild(farbenEl); leiste.appendChild(malFarbenEl);
    STIFT_FARBEN.forEach(function(f, i){
      var b = el('button', 'farbe'); b.type = 'button'; b.style.background = f; b.setAttribute('aria-label', T.farbe + ' ' + (i + 1)); b.setAttribute('aria-pressed', i ? 'false' : 'true');
      b.addEventListener('click', function(){ stiftFarbe = f; [].forEach.call(farbenEl.children, function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); });
      farbenEl.appendChild(b);
    });
    if (M) M.farben.forEach(function(f, i){
      var b = el('button', 'farbe'); b.type = 'button'; b.style.background = f; b.setAttribute('aria-label', T.farbe + ' ' + (i + 1)); b.setAttribute('aria-pressed', i ? 'false' : 'true');
      b.addEventListener('click', function(){ malFarbe = i + 1; [].forEach.call(malFarbenEl.children, function(x){ x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); });
      malFarbenEl.appendChild(b);
    });
    if (M){
      var kreuz = el('button', 'farbe kreuz', '✕'); kreuz.type = 'button'; kreuz.title = T.leer; kreuz.setAttribute('aria-label', T.leer); kreuz.setAttribute('aria-pressed', 'false');
      kreuz.addEventListener('click', function(){ malFarbe = 'x'; [].forEach.call(malFarbenEl.children, function(x){ x.setAttribute('aria-pressed', x === kreuz ? 'true' : 'false'); }); });
      malFarbenEl.appendChild(kreuz);
    }
    if (A.stift){
      var zurueck = el('button', 'wz klein'); zurueck.type = 'button'; zurueck.title = T.zurueck; zurueck.setAttribute('aria-label', T.zurueck); zurueck.innerHTML = '<span aria-hidden="true">↶</span>';
      zurueck.addEventListener('click', function(){ striche.pop(); stand.striche = striche; speichern(); zeichneStift(); });
      leiste.appendChild(zurueck);
    }
    if (A.rotfolie){
      var rk = el('button', 'wz rot-knopf'); rk.type = 'button'; rk.setAttribute('aria-pressed', 'false'); rk.innerHTML = '<span aria-hidden="true">🟥</span><small></small>'; rk.querySelector('small').textContent = T.wzRot;
      rk.addEventListener('click', function(){ var an = rk.getAttribute('aria-pressed') !== 'true'; rk.setAttribute('aria-pressed', an ? 'true' : 'false'); rot.hidden = !an; });
      leiste.appendChild(rk);
    }
    Object.keys(knoepfe).forEach(function(id){ knoepfe[id].addEventListener('click', function(){ waehle(id); }); });
    leiste.hidden = !leiste.children.length || (Object.keys(knoepfe).length < 2 && !A.rotfolie && !A.stift);
    waehle(A.werkzeug && knoepfe[A.werkzeug] ? A.werkzeug : G ? 'weg' : W ? 'markieren' : M ? 'malen' : felder.length ? 'tippen' : A.stift ? 'stift' : 'hand');   // Start: wie vom Generator gewünscht, sonst das Wichtigste

    /* ---------- Los ---------- */
    function bereit(){ groesse(); zeigeStatus(); if (alleGeloest()) fertigPruefen(); }
    if (bild.complete && bild.naturalWidth) bereit(); else bild.addEventListener('load', bereit);
    bild.addEventListener('error', function(){ statusEl.textContent = T.bildFehlt; });
    if (window.ResizeObserver) new ResizeObserver(groesse).observe(flaeche); else window.addEventListener('resize', groesse);
    return { zustand:function(){ return { gefunden:gefunden.slice(), pfad:pfad && pfad.slice(), ist:ist && ist.join(''), geschafft:geschafft }; } };
  }
  return { starte:starte, norm:norm };
})();
