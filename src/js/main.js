/* Ontmoet de Oudegracht – interactieve film (Het Utrechts Archief)
   Geen frameworks: gewone HTML/CSS/JS. Inhoud komt uit data/route.json (later via het CMS). */
(() => {
  'use strict';

  /* ================= Instellingen ================= */
  const CONFIG = {
    dataUrl: 'data/route.json',
    idleMs: 60000,            // zonder aanraking terug naar de rustmodus (digibord)
    maxZoom: 4,
    swipeScreens: 2.5,        // zoveel schermbreedtes slepen = de hele film
    wheelSecPerPx: 0.012,     // scrollwiel: seconden film per pixel
    keyStepSec: 2,
    showArchiveLinks: false,  // false = geen uitgaande links (kiosk/digibord)
    archiveBase: 'https://hetutrechtsarchief.nl/beeld/'
  };

  /* ================= Teksten van de interface (NL/EN) ================= */
  const UI = {
    nl: {
      skip: 'Ga naar de film', logoLabel: 'Het Utrechts Archief, naar het begin',
      title: 'Ontmoet de Oudegracht', subtitle: '900 jaar Oudegracht · film uit de collectie',
      info: 'Info', langBtn: 'English',
      viewportLabel: 'Film van de Oudegracht',
      srNote: 'De film is een stomme film zonder geluid. Alle informatie bij de plekken staat als tekst in de informatievensters.',
      zoomGroup: 'Zoom', zoomIn: 'Inzoomen', zoomOut: 'Uitzoomen', zoomReset: 'Zoom herstellen',
      prevPlace: 'Vorige plek', nextPlace: 'Volgende plek', more: 'Lees meer',
      play: 'Afspelen', pause: 'Pauzeren', soundOn: 'Geluid aanzetten', soundOff: 'Geluid uitzetten',
      mapLabel: 'Route langs de Oudegracht', sliderLabel: 'Positie op de route',
      close: 'Sluiten',
      introTitle: 'Welkom aan boord', start: 'Start de boottocht',
      howDrag: 'Sleep over de film of gebruik de pijlen om langs de gracht te varen.',
      howTap: 'Tik op een stip in het beeld voor het verhaal en de beelden uit het archief.',
      howZoom: 'Zoom in met twee vingers of met de knoppen.',
      howMap: 'Onderaan zie je waar je bent op de route. Tik op een plek om er direct naartoe te gaan.',
      infoTitle: 'Over deze applicatie', infoHuaH: 'Het Utrechts Archief',
      infoHuaP: 'Het Utrechts Archief bewaart en ontsluit de geschiedenis van Utrecht. De beelden en verhalen in deze applicatie komen uit de collectie. Hamburgerstraat 28, 3512 NS Utrecht · hetutrechtsarchief.nl',
      infoAppH: 'De applicatie',
      infoAppP: 'Gemaakt voor de tentoonstelling ‘Ontmoet de Oudegracht’ (maart 2027), naar aanleiding van 900 jaar Oudegracht, op basis van oude filmbeelden uit de collectie.',
      infoMakersH: 'Makers',
      hotspotLabel: '{id} {title}: lees meer',
      imgPending: 'Afbeelding volgt', imgAlt: 'Historische afbeelding bij {title}, uit de collectie van Het Utrechts Archief',
      source: 'Bron: Het Utrechts Archief', sourceLink: 'Bekijk bij Het Utrechts Archief',
      dataError: 'De gegevens konden niet worden geladen. Open de applicatie via een webserver (bijvoorbeeld de Live Server-extensie in VS Code) en controleer data/route.json.',
      videoError: 'De film kon niet worden geladen. Controleer of media/oudegracht.mp4 bestaat.'
    },
    en: {
      skip: 'Skip to the film', logoLabel: 'Het Utrechts Archief, back to start',
      title: 'Meet the Oudegracht', subtitle: '900 years of the Oudegracht · film from the collection',
      info: 'Info', langBtn: 'Nederlands',
      viewportLabel: 'Film of the Oudegracht',
      srNote: 'The film is silent. All information about the places is available as text in the information panels.',
      zoomGroup: 'Zoom', zoomIn: 'Zoom in', zoomOut: 'Zoom out', zoomReset: 'Reset zoom',
      prevPlace: 'Previous place', nextPlace: 'Next place', more: 'Read more',
      play: 'Play', pause: 'Pause', soundOn: 'Turn sound on', soundOff: 'Turn sound off',
      mapLabel: 'Route along the Oudegracht', sliderLabel: 'Position on the route',
      close: 'Close',
      introTitle: 'Welcome aboard', start: 'Start the boat trip',
      howDrag: 'Drag across the film or use the arrows to sail along the canal.',
      howTap: 'Tap a dot in the picture for the story and the images from the archive.',
      howZoom: 'Zoom in with two fingers or with the buttons.',
      howMap: 'At the bottom you can see where you are on the route. Tap a place to go straight there.',
      infoTitle: 'About this application', infoHuaH: 'Het Utrechts Archief',
      infoHuaP: 'Het Utrechts Archief preserves and provides access to the history of Utrecht. The images and stories in this application come from the collection. Hamburgerstraat 28, 3512 NS Utrecht · hetutrechtsarchief.nl',
      infoAppH: 'The application',
      infoAppP: 'Made for the exhibition ‘Meet the Oudegracht’ (March 2027), on the occasion of 900 years of the Oudegracht, based on old film footage from the collection.',
      infoMakersH: 'Makers',
      hotspotLabel: '{id} {title}: read more',
      imgPending: 'Image to follow', imgAlt: 'Historical image of {title}, from the collection of Het Utrechts Archief',
      source: 'Source: Het Utrechts Archief', sourceLink: 'View at Het Utrechts Archief',
      dataError: 'The data could not be loaded. Open the application through a web server and check data/route.json.',
      videoError: 'The film could not be loaded. Check that media/oudegracht.mp4 exists.'
    }
  };

  /* ================= Elementen & status ================= */
  const $ = (id) => document.getElementById(id);
  const video = $('video'), viewport = $('viewport'), world = $('world');
  const hotspotsEl = $('hotspots'), nodesEl = $('nodes'), rail = $('rail');
  const pin = $('pin'), fill = $('track-fill'), slider = $('route-slider');
  const caption = $('caption'), panel = $('panel');
  const introDlg = $('dialog-intro'), infoDlg = $('dialog-info');
  const btnPlay = $('btn-play'), btnSound = $('btn-sound');

  const S = {
    lang: 'nl', data: null, locs: [], cur: -1,
    scale: 1, tx: 0, ty: 0,
    soundOn: false, touched: false, resumeAfterPanel: false, panelLoc: -1
  };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const t = (key, vars) => {
    let s = (UI[S.lang] && UI[S.lang][key]) ?? UI.nl[key] ?? key;
    if (vars) for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
    return s;
  };
  /* Tekst uit de data in de gekozen taal; valt terug op NL (en geeft dat door voor lang="") */
  const L = (obj) => {
    const v = obj && obj[S.lang];
    return v ? { text: v, lang: S.lang } : { text: (obj && obj.nl) || '', lang: 'nl' };
  };
  const setLang = (el, lang) => { if (lang !== S.lang) el.setAttribute('lang', lang); else el.removeAttribute('lang'); };

  /* ================= Route: tijd <-> positie (0..1) ================= */
  const duration = () => (isFinite(video.duration) && video.duration > 0 ? video.duration : (S.data ? S.data.duration : 1));

  function locIndexAt(time) {
    let idx = 0;
    for (let i = 0; i < S.locs.length; i++) if (time >= S.locs[i].start - 0.001) idx = i;
    return idx;
  }
  function timeToP(time) {
    const n = S.locs.length;
    if (n < 2) return 0;
    const i = locIndexAt(time);
    if (i >= n - 1) return 1;
    const a = S.locs[i].start, b = S.locs[i + 1].start;
    return clamp((i + (time - a) / (b - a)) / (n - 1), 0, 1);
  }
  function pToTime(p) {
    const n = S.locs.length;
    if (n < 2) return 0;
    const x = clamp(p, 0, 1) * (n - 1);
    const i = Math.min(Math.floor(x), n - 2);
    return S.locs[i].start + (x - i) * (S.locs[i + 1].start - S.locs[i].start);
  }

  /* ================= Video: afspelen en zoeken ================= */
  let seekTarget = null, seekRaf = 0;
  const currentT = () => (seekTarget != null ? seekTarget : video.currentTime);

  function requestSeek(time) {
    seekTarget = clamp(time, 0, Math.max(0, duration() - 0.05));
    if (!seekRaf) seekRaf = requestAnimationFrame(doSeek);
  }
  function doSeek() {
    seekRaf = 0;
    if (seekTarget == null) return;
    if (video.seeking) { seekRaf = requestAnimationFrame(doSeek); return; }  // nooit seeks opstapelen = soepel slepen
    video.currentTime = seekTarget;
    seekTarget = null;
  }
  function play() { const p = video.play(); if (p && p.catch) p.catch(() => {}); }
  function pause() { video.pause(); }
  function updatePlayUI() {
    const playing = !video.paused;
    btnPlay.dataset.playing = String(playing);
    btnPlay.setAttribute('aria-label', t(playing ? 'pause' : 'play'));
  }
  video.addEventListener('play', updatePlayUI);
  video.addEventListener('pause', updatePlayUI);
  video.addEventListener('loadedmetadata', () => {
    if (video.videoWidth && video.videoHeight) world.style.setProperty('--ar', (video.videoWidth / video.videoHeight).toFixed(4));
  });
  const sources = video.querySelectorAll('source');   // als de láátste bron faalt, is er geen film
  if (sources.length) sources[sources.length - 1].addEventListener('error', () => showFatal(t('videoError')));

  btnPlay.addEventListener('click', () => { video.paused ? play() : pause(); });

  function seekBy(sec) { requestSeek(currentT() + sec); }
  function jumpTo(i) { requestSeek(S.locs[i].start + 0.02); }
  function stepPlace(dir) {
    const time = currentT(), i = locIndexAt(time), n = S.locs.length;
    if (dir > 0) jumpTo((i + 1) % n);
    else jumpTo(time - S.locs[i].start > 1.5 ? i : Math.max(0, i - 1));
  }
  $('btn-next').addEventListener('click', () => stepPlace(1));
  $('btn-prev').addEventListener('click', () => stepPlace(-1));

  /* ================= Geluid (geen muziek: water/gracht + optionele geluiden per plek) ================= */
  const Sound = (() => {
    let ctx = null, master = null;
    const cue = new Audio();
    function init() {
      if (ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      const len = ctx.sampleRate * 3, buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; }
      const layer = (freq, q, gain, lfoHz, lfoDepth, type) => {
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
        const g = ctx.createGain(); g.gain.value = gain;
        const lfo = ctx.createOscillator(); lfo.frequency.value = lfoHz;
        const lg = ctx.createGain(); lg.gain.value = lfoDepth;
        lfo.connect(lg); lg.connect(g.gain);
        src.connect(f); f.connect(g); g.connect(master);
        src.start(); lfo.start();
      };
      layer(420, 0.7, 0.55, 0.13, 0.25, 'lowpass');   // rustig kabbelen
      layer(1100, 1.2, 0.10, 0.45, 0.07, 'bandpass'); // golfjes
      layer(2600, 2.0, 0.03, 0.9, 0.02, 'bandpass');  // spetters
    }
    return {
      set(on) {
        init();
        if (ctx) {
          if (on) ctx.resume();
          const now = ctx.currentTime;
          master.gain.cancelScheduledValues(now);
          master.gain.setTargetAtTime(on ? 0.3 : 0, now, 0.4);
          if (!on) setTimeout(() => { if (!S.soundOn && ctx.state === 'running') ctx.suspend(); }, 1800);
        }
        if (!on) cue.pause();
      },
      playCue(url) {
        if (!S.soundOn) return;
        if (!url) { cue.pause(); return; }
        cue.src = url; cue.volume = 0.7;
        const p = cue.play(); if (p && p.catch) p.catch(() => {});
      }
    };
  })();

  function setSound(on) {
    S.soundOn = on;
    Sound.set(on);
    btnSound.dataset.on = String(on);
    btnSound.setAttribute('aria-label', t(on ? 'soundOff' : 'soundOn'));
  }
  btnSound.addEventListener('click', () => setSound(!S.soundOn));

  /* ================= Zoom en slepen ================= */
  function clampPan() {
    const w = world.offsetWidth, h = world.offsetHeight;
    const mx = (w * S.scale - w) / 2, my = (h * S.scale - h) / 2;
    S.tx = clamp(S.tx, -mx, mx); S.ty = clamp(S.ty, -my, my);
  }
  function applyTransform(animate) {
    world.classList.toggle('animate', !!animate);
    world.style.transform = `translate(${S.tx}px, ${S.ty}px) scale(${S.scale})`;
    world.style.setProperty('--z', S.scale);
    $('btn-zoom-in').disabled = S.scale >= CONFIG.maxZoom - 0.001;
    $('btn-zoom-out').disabled = S.scale <= 1.001;
    $('btn-zoom-reset').disabled = S.scale <= 1.001;
  }
  function zoomAt(ns, cx, cy, animate) {
    ns = clamp(ns, 1, CONFIG.maxZoom);
    const r = viewport.getBoundingClientRect();
    const ox = r.left + r.width / 2, oy = r.top + r.height / 2;
    const px = (cx == null ? ox : cx) - ox, py = (cy == null ? oy : cy) - oy;
    const k = ns / S.scale;
    S.tx = px - (px - S.tx) * k; S.ty = py - (py - S.ty) * k;
    S.scale = ns;
    if (ns <= 1.001) { S.scale = 1; S.tx = 0; S.ty = 0; }
    clampPan(); applyTransform(animate);
  }
  const resetZoom = (animate) => zoomAt(1, null, null, animate);
  $('btn-zoom-in').addEventListener('click', () => zoomAt(S.scale * 1.6, null, null, true));
  $('btn-zoom-out').addEventListener('click', () => zoomAt(S.scale / 1.6, null, null, true));
  $('btn-zoom-reset').addEventListener('click', () => resetZoom(true));

  const pts = new Map();
  let g = null;
  const pinchInfo = () => {
    const [a, b] = [...pts.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  };

  viewport.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;                       // hotspots en knoppen: gewoon tikken
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      g = { mode: null, x0: e.clientX, y0: e.clientY, t0: currentT(), tx0: S.tx, ty0: S.ty };
    } else if (pts.size === 2) {
      viewport.setPointerCapture(e.pointerId);
      g = Object.assign({ mode: 'pinch' }, pinchInfo());
      viewport.classList.add('dragging');
    }
  });

  viewport.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p || !g) return;
    p.x = e.clientX; p.y = e.clientY;
    if (g.mode === 'wait') return;
    if (g.mode === 'pinch' && pts.size >= 2) {
      const cur = pinchInfo();
      S.tx += cur.mid.x - g.mid.x; S.ty += cur.mid.y - g.mid.y;
      zoomAt(S.scale * cur.dist / g.dist, cur.mid.x, cur.mid.y);
      g.dist = cur.dist; g.mid = cur.mid;
      return;
    }
    if (pts.size !== 1) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (!g.mode) {
      if (Math.hypot(dx, dy) < 8) return;
      g.mode = S.scale > 1.02 ? 'pan' : 'scrub';
      viewport.setPointerCapture(e.pointerId);
      viewport.classList.add('dragging');
      if (g.mode === 'scrub') pause();
      g.x0 = e.clientX; g.y0 = e.clientY; g.t0 = currentT(); g.tx0 = S.tx; g.ty0 = S.ty;
      return;
    }
    if (g.mode === 'scrub') {
      const secPerPx = duration() / (viewport.clientWidth * CONFIG.swipeScreens);
      requestSeek(g.t0 - dx * secPerPx);                           // naar links slepen = vooruit varen
    } else {
      S.tx = g.tx0 + dx; S.ty = g.ty0 + dy; clampPan(); applyTransform(false);
    }
  });

  const endPointer = (e) => {
    pts.delete(e.pointerId);
    if (pts.size === 0) { g = null; viewport.classList.remove('dragging'); }
    else if (pts.size === 1) g = { mode: 'wait' };
  };
  viewport.addEventListener('pointerup', endPointer);
  viewport.addEventListener('pointercancel', endPointer);

  viewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (e.ctrlKey) { zoomAt(S.scale * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY); return; }
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    pause();
    requestSeek(currentT() + d * CONFIG.wheelSecPerPx);
  }, { passive: false });

  viewport.addEventListener('keydown', (e) => {
    if (e.target !== viewport) return;
    switch (e.key) {
      case 'ArrowRight': seekBy(CONFIG.keyStepSec); break;
      case 'ArrowLeft': seekBy(-CONFIG.keyStepSec); break;
      case 'PageDown': stepPlace(1); break;
      case 'PageUp': stepPlace(-1); break;
      case ' ': video.paused ? play() : pause(); break;
      case '+': case '=': zoomAt(S.scale * 1.4, null, null, true); break;
      case '-': zoomAt(S.scale / 1.4, null, null, true); break;
      case '0': resetZoom(true); break;
      default: return;
    }
    e.preventDefault();
  });

  /* ================= Mini-map (positie-indicator + navigatie) ================= */
  function buildMap() {
    nodesEl.textContent = '';
    const n = S.locs.length;
    S.locs.forEach((l, i) => {
      const li = document.createElement('li');
      li.style.left = (n > 1 ? (i / (n - 1)) * 100 : 50) + '%';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'node' + (l.type === 'bridge' ? '' : ' is-spot');
      b.dataset.index = i;
      const sq = document.createElement('span'); sq.className = 'sq'; sq.textContent = l.id;
      const nm = document.createElement('span'); nm.className = 'name';
      const sh = L(l.short); nm.textContent = sh.text; setLang(nm, sh.lang);
      b.append(sq, nm);
      b.addEventListener('click', () => jumpTo(i));
      li.append(b); nodesEl.append(li);
    });
  }
  function updateNodes() {
    nodesEl.querySelectorAll('.node').forEach((b) => {
      const cur = Number(b.dataset.index) === S.cur;
      b.classList.toggle('is-current', cur);
      if (cur) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current');
    });
  }

  /* Slepen over de mini-map */
  let railDrag = false;
  const trackEl = rail.querySelector('.track');
  function scrubToPointer(e) {
    const r = trackEl.getBoundingClientRect();
    requestSeek(pToTime((e.clientX - r.left) / r.width));
  }
  rail.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.node')) return;
    railDrag = true; rail.setPointerCapture(e.pointerId); pause(); scrubToPointer(e);
  });
  rail.addEventListener('pointermove', (e) => { if (railDrag) scrubToPointer(e); });
  const endRail = () => { railDrag = false; };
  rail.addEventListener('pointerup', endRail);
  rail.addEventListener('pointercancel', endRail);

  /* Toetsenbord/screenreader: de schuif springt per plek */
  slider.addEventListener('keydown', (e) => {
    const map = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 };
    if (e.key in map) { e.preventDefault(); stepPlace(map[e.key]); }
    else if (e.key === 'Home') { e.preventDefault(); jumpTo(0); }
    else if (e.key === 'End') { e.preventDefault(); jumpTo(S.locs.length - 1); }
  });
  slider.addEventListener('input', () => requestSeek(pToTime(Number(slider.value) / 1000)));

  /* ================= Hotspots ================= */
  function buildHotspots() {
    hotspotsEl.textContent = '';
    S.locs.forEach((l, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'hotspot'; b.dataset.index = i;
      b.style.left = l.hotspot.x + '%'; b.style.top = l.hotspot.y + '%';
      b.textContent = l.id;
      b.setAttribute('aria-label', t('hotspotLabel', { id: l.id, title: L(l.title).text }));
      b.addEventListener('click', () => openPanel(i));
      hotspotsEl.append(b);
    });
  }
  function updateHotspots() {
    hotspotsEl.querySelectorAll('.hotspot').forEach((b) => b.classList.toggle('is-active', Number(b.dataset.index) === S.cur));
  }

  /* ================= Onderschrift (huidige plek) ================= */
  const firstSentence = (s) => (s ? s.split(/(?<=[.!?])\s+/)[0] : '');
  function updateCaption(animate) {
    const l = S.locs[S.cur]; if (!l) return;
    const ti = L(l.title), tx = L(l.text);
    $('cap-chip').textContent = l.id;
    $('cap-chip').classList.toggle('is-spot', l.type !== 'bridge');
    $('cap-title').textContent = ti.text; setLang($('cap-title'), ti.lang);
    $('cap-teaser').textContent = firstSentence(tx.text); setLang($('cap-teaser'), tx.lang);
    if (animate) { caption.classList.remove('is-swapping'); void caption.offsetWidth; caption.classList.add('is-swapping'); }
  }
  $('cap-more').addEventListener('click', () => openPanel(S.cur));

  function setCurrent(i) {
    S.cur = i;
    updateHotspots(); updateNodes(); updateCaption(true);
    const l = S.locs[i];
    slider.setAttribute('aria-valuetext', l.id + ' ' + L(l.title).text);
    Sound.playCue(l.sound);
  }

  /* ================= Infovenster ================= */
  function fillPanel(i) {
    const l = S.locs[i];
    const ti = L(l.title), tx = L(l.text);
    $('panel-chip').textContent = l.id;
    $('panel-chip').classList.toggle('is-spot', l.type !== 'bridge');
    $('panel-title').textContent = ti.text; setLang($('panel-title'), ti.lang);

    const text = $('panel-text'); text.textContent = ''; setLang(text, tx.lang);
    tx.text.split(/\n\n+/).filter(Boolean).forEach((para) => { const p = document.createElement('p'); p.textContent = para; text.append(p); });

    const gal = $('panel-gallery'); gal.textContent = '';
    (l.images || []).forEach((im, k) => {
      const li = document.createElement('li'), fig = document.createElement('figure');
      const alt = im.alt ? L(im.alt).text : t('imgAlt', { title: ti.text });
      if (im.src) {
        const img = document.createElement('img');
        img.src = im.src; img.alt = alt; img.loading = 'lazy'; img.decoding = 'async';
        fig.append(img);
      } else {
        const ph = document.createElement('div');
        ph.className = 'ph c' + (k % 3); ph.setAttribute('role', 'img'); ph.setAttribute('aria-label', alt);
        ph.textContent = t('imgPending');
        fig.append(ph);
      }
      const fc = document.createElement('figcaption');
      fc.textContent = (im.caption ? L(im.caption).text + ' · ' : '') + t('source');
      if (CONFIG.showArchiveLinks && im.id) {
        const a = document.createElement('a');
        a.href = CONFIG.archiveBase + im.id; a.target = '_blank'; a.rel = 'noopener';
        a.textContent = ' · ' + t('sourceLink'); fc.append(a);
      }
      fig.append(fc); li.append(fig); gal.append(li);
    });
  }
  function openPanel(i) {
    S.panelLoc = i;
    S.resumeAfterPanel = !video.paused;
    pause();
    fillPanel(i);
    if (!panel.open) panel.showModal();
    panel.querySelector('.panel-body').scrollTop = 0;
  }
  panel.addEventListener('close', () => {
    S.panelLoc = -1;
    if (S.resumeAfterPanel) { S.resumeAfterPanel = false; play(); }
  });
  $('panel-close').addEventListener('click', () => panel.close());

  /* Klik naast een venster sluit het */
  [panel, introDlg, infoDlg].forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));

  /* ================= Intro, colofon, taal ================= */
  $('btn-start').addEventListener('click', () => { setSound(true); introDlg.close(); });
  introDlg.addEventListener('close', () => play());
  $('btn-info').addEventListener('click', () => infoDlg.showModal());
  $('btn-info-close').addEventListener('click', () => infoDlg.close());

  function renderLocalised() {
    document.documentElement.lang = S.lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
    const lb = $('btn-lang'); lb.textContent = t('langBtn'); lb.setAttribute('lang', S.lang === 'nl' ? 'en' : 'nl');
    if (S.data) {
      const intro = L(S.data.intro); $('intro-lead').textContent = intro.text; setLang($('intro-lead'), intro.lang);
      buildMap(); buildHotspots(); updateHotspots(); updateNodes(); updateCaption(false);
      if (panel.open && S.panelLoc >= 0) fillPanel(S.panelLoc);
      if (S.cur >= 0) slider.setAttribute('aria-valuetext', S.locs[S.cur].id + ' ' + L(S.locs[S.cur].title).text);
    }
    updatePlayUI();
    btnSound.setAttribute('aria-label', t(S.soundOn ? 'soundOff' : 'soundOn'));
  }
  $('btn-lang').addEventListener('click', () => { S.lang = S.lang === 'nl' ? 'en' : 'nl'; renderLocalised(); });

  /* ================= Rustmodus (digibord) ================= */
  let idleTimer = 0;
  function armIdle() { clearTimeout(idleTimer); idleTimer = setTimeout(attractMode, CONFIG.idleMs); }
  function userActive() { S.touched = true; armIdle(); }
  ['pointerdown', 'keydown', 'wheel'].forEach((ev) => addEventListener(ev, userActive, { capture: true, passive: true }));

  function attractMode() {
    if (!S.touched) { armIdle(); return; }          // er is niets aangeraakt: gewoon blijven afspelen
    S.touched = false;
    [panel, infoDlg, introDlg].forEach((d) => { if (d.open) d.close(); });
    resetZoom(true);
    if (S.lang !== 'nl') { S.lang = 'nl'; renderLocalised(); }
    setSound(false);
    requestSeek(0); play();
  }

  /* ================= Per beeld bijwerken ================= */
  let lastP = -1;
  function frame() {
    if (S.locs.length) {
      const time = currentT(), i = locIndexAt(time);
      if (i !== S.cur) setCurrent(i);
      const p = timeToP(time);
      if (Math.abs(p - lastP) > 0.0003) {
        lastP = p;
        pin.style.left = (p * 100) + '%'; fill.style.width = (p * 100) + '%';
        slider.value = Math.round(p * 1000);
      }
    }
    requestAnimationFrame(frame);
  }

  /* ================= Starten ================= */
  function showFatal(msg) { const f = $('fatal'); f.textContent = msg; f.hidden = false; }

  async function boot() {
    document.querySelectorAll('.slashes').forEach((el) => { el.textContent = '/ '.repeat(260); });

    const logo = $('logo-img');
    const logoFallback = () => {
      const sp = document.createElement('span'); sp.className = 'logo-fallback'; sp.textContent = 'Het Utrechts Archief';
      logo.replaceWith(sp);
    };
    if (logo.complete && logo.naturalWidth === 0) logoFallback(); else logo.addEventListener('error', logoFallback, { once: true });

    try {
      const r = await fetch(CONFIG.dataUrl, { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      S.data = await r.json();
    } catch (err) { showFatal(t('dataError')); return; }

    S.locs = S.data.locations.slice().sort((a, b) => a.start - b.start);
    renderLocalised();
    applyTransform(false);
    setCurrent(0);
    armIdle();
    requestAnimationFrame(frame);

    introDlg.showModal();       // de film speelt (zonder geluid) alvast op de achtergrond
    play();
  }
  boot();
})();
