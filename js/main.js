// Placeholder-data: later laden uit het CMS (JSON/API)
const spots = [
  { time: 0,  title: 'Plek 1', text: 'Uitleg bij plek 1.' },
  { time: 10, title: 'Plek 2', text: 'Uitleg bij plek 2.' },
  { time: 20, title: 'Plek 3', text: 'Uitleg bij plek 3.' },
  { time: 30, title: 'Plek 4', text: 'Uitleg bij plek 4.' },
  { time: 40, title: 'Plek 5', text: 'Uitleg bij plek 5.' },
];

const $ = (id) => document.getElementById(id);
const video = $('video');
const dots = [...document.querySelectorAll('.map-dot')];
let current = 0;

// ---- Dialogs
const introDialog = $('dialog-intro');
const infoDialog = $('dialog-info');

introDialog.showModal();
$('btn-start').addEventListener('click', () => { introDialog.close(); play(); });
$('btn-info').addEventListener('click', () => infoDialog.showModal());
$('btn-info-close').addEventListener('click', () => infoDialog.close());

// ---- Video
function play() { video.play().catch(() => {}); }
function pause() { video.pause(); }

$('btn-play').addEventListener('click', () => (video.paused ? play() : pause()));
video.addEventListener('play', () => updatePlayBtn(true));
video.addEventListener('pause', () => updatePlayBtn(false));

function updatePlayBtn(playing) {
  const b = $('btn-play');
  b.setAttribute('aria-pressed', String(playing));
  b.setAttribute('aria-label', playing ? 'Pauzeren' : 'Afspelen');
  b.firstElementChild.textContent = playing ? '⏸' : '▶';
}

$('btn-sound').addEventListener('click', () => {
  video.muted = !video.muted;
  const b = $('btn-sound');
  b.setAttribute('aria-pressed', String(!video.muted));
  b.setAttribute('aria-label', video.muted ? 'Geluid aanzetten' : 'Geluid uitzetten');
  b.firstElementChild.textContent = video.muted ? '🔇' : '🔊';
});

// ---- Navigatie tussen plekken
function goTo(i) {
  current = (i + spots.length) % spots.length;
  video.currentTime = spots[current].time;
  render();
}
function render() {
  $('spot-title').textContent = spots[current].title;
  $('spot-text').textContent = spots[current].text;
  dots.forEach((d, i) => {
    if (i === current) d.setAttribute('aria-current', 'true');
    else d.removeAttribute('aria-current');
  });
}

$('btn-prev').addEventListener('click', () => goTo(current - 1));
$('btn-next').addEventListener('click', () => goTo(current + 1));
dots.forEach((d) => d.addEventListener('click', () => goTo(Number(d.dataset.index))));

// Houd mini-map in sync met video
video.addEventListener('timeupdate', () => {
  let idx = 0;
  spots.forEach((s, i) => { if (video.currentTime >= s.time) idx = i; });
  if (idx !== current) { current = idx; render(); }
});

// ---- Taal (stub: vertalingen volgen later)
$('btn-lang').addEventListener('click', () => {
  const html = document.documentElement;
  html.lang = html.lang === 'nl' ? 'en' : 'nl';
  // TODO: teksten wisselen op basis van html.lang
});

// ---- Attract mode: na inactiviteit automatisch afspelen/herstarten
let idleTimer;
function resetIdle() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { if (!introDialog.open) { goTo(0); play(); } }, 60000);
}
['pointerdown', 'keydown'].forEach((e) => document.addEventListener(e, resetIdle));
resetIdle();

render();