import * as model from '/assets/js/calculator.js?v=20261207d-public';

const $ = id => document.getElementById(id);
const deck = $('deck');
// Terms per deck: data-terms="launch-partner" only on the Pigen & Trompeten deck.
const terms = deck.dataset.terms === 'launch-partner' ? model.LAUNCH_PARTNER_TERMS : model.STANDARD_TERMS;
const slides = [...deck.querySelectorAll('.slide')];
const film = $('film'), play = $('play');
let i = 0;

const trial = $('trial');
const calculator = trial.closest('.slide');
function updateControls() {
  const here = slides[i] === calculator;
  $('prev').setAttribute('aria-label', here && !trial.hidden ? 'Skjul de første seks uger' : 'Forrige slide');
  $('next').setAttribute('aria-label', here && trial.hidden ? 'Vis de første seks uger' : 'Næste slide');
}

function showTrial(visible) {
  if (document.activeElement?.matches('input')) document.activeElement.blur();
  trial.hidden = $('firstYear').hidden = !visible;
  $('showTrial').hidden = visible;
  updateControls();
  // On short screens, keep the guarantee clear of the fixed navigation.
  if (visible) {
    const overlap = calculator.querySelector('.assumptions').getBoundingClientRect().bottom - document.querySelector('.ui').getBoundingClientRect().top;
    if (overlap > 0) calculator.scrollTop += overlap + 8;
  } else {
    calculator.scrollTop = 0;
  }
}

function go(n) {
  i = Math.max(0, Math.min(slides.length - 1, n));
  deck.style.transform = `translateX(${-i * 100}vw)`;
  $('count').textContent = `${i + 1} / ${slides.length}`;
  $('prev').disabled = i === 0;
  $('next').disabled = i === slides.length - 1;
  slides.forEach((s, j) => { s.inert = j !== i; });
  if (!slides[i].contains(film) && !film.paused) film.pause();
  if (document.activeElement && !slides[i].contains(document.activeElement)) document.activeElement.blur();
  updateControls();
  try { history.replaceState(null, '', '#' + (i + 1)); } catch {}
}

// Slide 3 has two steps. The arrow, swipe and keyboard all follow the same order.
function step(direction) {
  if (slides[i] === calculator && trial.hidden === (direction > 0)) {
    showTrial(direction > 0);
    return;
  }
  go(i + direction);
  if (slides[i] === calculator) showTrial(direction < 0);
}
$('showTrial').addEventListener('click', () => showTrial(true));
$('prev').addEventListener('click', () => step(-1));
$('next').addEventListener('click', () => step(1));

document.addEventListener('keydown', e => {
  if (e.target.matches('input, video') || (e.key === ' ' && e.target.matches('button'))) return;
  if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); step(1); }
  if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); }
});

// Swipe only: a plain tap never changes slide.
let sx = null, sy = null;
deck.addEventListener('touchstart', e => {
  if (e.target.closest('input,button,.calc-in,video')) { sx = null; return; }
  sx = e.touches[0].clientX; sy = e.touches[0].clientY;
}, { passive: true });
deck.addEventListener('touchend', e => {
  if (sx === null) return;
  const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
  sx = null;
  if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
}, { passive: true });

// Video: works like the one on flashbox.dk. Tap play: the button disappears at once
// and the native controls take over, so the video can be paused and scrubbed back.
play.addEventListener('click', () => { play.classList.add('hidden'); film.controls = true; film.play(); });

// Fullscreen where supported; on iPad, adding to Home Screen gives the same effect.
$('fs').addEventListener('click', () => {
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  const on = document.fullscreenElement || document.webkitFullscreenElement;
  if (on) exit && exit.call(document); else if (req) req.call(el);
});
if (!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) $('fs').hidden = true;

// Calculator, same model as /beregner/.
const nf = (n, d = 0) => new Intl.NumberFormat('da-DK', { maximumFractionDigits: d }).format(n);
function render() {
  const nights = Number($('naetter').value);
  const raw = $('gaester').value.trim();
  const guests = Math.round(Number(raw));
  $('naetterOut').textContent = nights;
  for (const b of document.querySelectorAll('.chips button')) b.setAttribute('aria-pressed', String(Number(b.dataset.g) === guests));
  let r = null;
  if (raw !== '' && Number.isFinite(guests) && guests >= 0 && guests <= 100000) {
    try { r = model.calculateRange(guests, nights, 2, terms); } catch { r = null; }
  }
  const base = r?.base;
  const yearly = value => nf(Math.round(value / 100) * 100) + ' kr.';
  $('annual').textContent = base ? 'Ca. ' + yearly(base.annual) : '—';
  $('monthly').textContent = base ? 'Ca. ' + nf(base.annual / 12) + ' kr. pr. måned i gennemsnit' : 'Indtast gæster pr. aften';
  $('firstYear').textContent = base ? 'Første år ca. ' + yearly(base.firstYearAnnual) + ' med startbonus' : '';
  $('prints').textContent = base ? nf(base.annualPrints) : '—';
  $('perNight').textContent = base ? nf(base.purchasesPerNight, 1) : '—';
  // This is the estimated share alone. The fixed minimum is shown on the next line.
  $('initialIncome').textContent = base ? 'Ca. ' + nf(base.initialIncome) + ' kr.' : '—';
}
for (const b of document.querySelectorAll('.stepper button')) {
  b.addEventListener('click', () => {
    const v = Math.max(1, Math.min(7, Number($('naetter').value) + Number(b.dataset.d)));
    $('naetter').value = v; render();
  });
}
for (const b of document.querySelectorAll('.chips button')) b.addEventListener('click', () => { $('gaester').value = b.dataset.g; render(); });
$('gaester').addEventListener('input', render);
$('calcForm').addEventListener('submit', e => { e.preventDefault(); $('gaester').blur(); });

render();
const start = Number(location.hash.slice(1));
go(Number.isInteger(start) && start >= 1 ? start - 1 : 0);
