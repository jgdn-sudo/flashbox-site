import * as model from '/assets/js/calculator.js?v=20261214-2';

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
  $('method').open = false;
  trial.hidden = $('firstYear').hidden = !visible;
  $('showTrial').hidden = visible;
  updateControls();
  if (visible) revealTrial();
  else calculator.scrollTop = 0;
}

// Keep the estimate and the guarantee together, even if the fine print
// needs scrolling. Never hide the top of the offer behind the header.
function revealTrial() {
  const top = document.querySelector('.bar').getBoundingClientRect().bottom + 6;
  const bottom = document.querySelector('.ui').getBoundingClientRect().top - 6;
  if (bottom <= top) return;
  const start = trial.querySelector('h3').getBoundingClientRect().top;
  const end = trial.querySelector('.guarantee').getBoundingClientRect().bottom;
  const notes = calculator.querySelector('.assumptions').getBoundingClientRect().bottom;
  const preferred = Math.max(0, notes - bottom);
  calculator.scrollTop += Math.max(end - bottom, Math.min(preferred, start - top));
}
let lastWidth = window.innerWidth;
window.addEventListener('resize', () => {
  // Don't pull someone away from the inputs or terms as the keyboard opens.
  if (window.innerWidth === lastWidth) return;
  lastWidth = window.innerWidth;
  if (slides[i] === calculator && !trial.hidden && !$('method').open && document.activeElement !== $('gaester')) {
    revealTrial();
  }
});

function go(n) {
  i = Math.max(0, Math.min(slides.length - 1, n));
  deck.style.transform = `translateX(${-i * 100}vw)`;
  $('count').textContent = `${i + 1} / ${slides.length}`;
  $('prev').disabled = i === 0;
  $('next').disabled = i === slides.length - 1;
  slides.forEach((s, j) => { s.toggleAttribute('inert', j !== i); });
  if (!slides[i].contains(film) && !film.paused) film.pause();
  if (document.activeElement?.closest?.('[inert]')) document.activeElement.blur();
  if (slides[i] !== calculator) $('method').open = false;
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
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat) return;
  if (e.target.closest?.('input,video,summary,button:not(.nav-btn)') || (e.key === ' ' && e.target.closest?.('button'))) return;
  if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); step(1); }
  if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); }
});

// Swipe only: a plain tap never changes slide.
let sx = null, sy = null;
deck.addEventListener('touchstart', e => {
  if (e.touches.length !== 1 || e.target.closest('input,button,.calc-in,video,details')) { sx = null; return; }
  sx = e.touches[0].clientX; sy = e.touches[0].clientY;
}, { passive: true });
deck.addEventListener('touchcancel', () => { sx = null; }, { passive: true });
deck.addEventListener('touchend', e => {
  if (sx === null) return;
  const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
  sx = null;
  if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
}, { passive: true });

// A failed preload leaves the media element in an error state. On the next
// gesture retry the request. Ignore a late rejection from an earlier attempt.
let attempt = 0;
function restorePlay(retry) {
  attempt++;
  film.controls = false;
  play.disabled = false;
  play.classList.remove('hidden');
  play.classList.toggle('retry', retry);
  play.setAttribute('aria-label', retry ? 'Prøv igen at afspille videoen' : 'Afspil video');
  if (slides[i].contains(play) && document.activeElement === film) play.focus({preventScroll: true});
}
film.addEventListener('error', () => {
  if (play.disabled) restorePlay(true);
});
play.addEventListener('click', async () => {
  const current = ++attempt;
  play.disabled = true;
  play.classList.add('hidden');
  try {
    if (film.error) film.load();
    film.controls = true;
    film.focus({preventScroll: true});
    await film.play();
  } catch {
    if (attempt === current) restorePlay(slides[i].contains(play));
  }
});

// Some browsers expose the API but block fullscreen in the current window.
const fs = $('fs');
const root = document.documentElement;
const request = root.requestFullscreen || root.webkitRequestFullscreen;
const leave = document.exitFullscreen || document.webkitExitFullscreen;
const fullscreen = () => document.fullscreenElement || document.webkitFullscreenElement;
if (!request || (document.fullscreenEnabled ?? document.webkitFullscreenEnabled) === false) fs.hidden = true;
fs.addEventListener('click', async () => {
  try {
    if (fullscreen()) await leave.call(document);
    else await request.call(root);
  } catch {
    if (!fullscreen()) fs.hidden = true;
  }
});
function updateFullscreen() {
  fs.setAttribute('aria-label', fullscreen() ? 'Afslut fuld skærm' : 'Fuld skærm');
}
document.addEventListener('fullscreenchange', updateFullscreen);
document.addEventListener('webkitfullscreenchange', updateFullscreen);

// Calculator, same model as /beregner/.
const nf = (n, d = 0) => new Intl.NumberFormat('da-DK', { maximumFractionDigits: d }).format(n);
function render() {
  const nights = Number($('naetter').value);
  const raw = $('gaester').value.trim();
  const guests = model.parseGuests(raw);
  const invalid = guests === null && raw !== '';
  $('gaester').setCustomValidity(invalid ? model.GUEST_ERROR : '');
  $('gaester').setAttribute('aria-invalid', String(invalid));
  $('naetterOut').textContent = nights;
  for (const b of document.querySelectorAll('.chips button')) b.setAttribute('aria-pressed', String(Number(b.dataset.g) === guests));
  let r = null;
  if (guests !== null) {
    try { r = model.calculateRange(guests, nights, 2, terms); } catch { r = null; }
  }
  $('continuation').textContent = model.continuationNote(r);
  const base = r?.base;
  const yearly = value => nf(Math.round(value / 100) * 100) + ' kr.';
  $('annual').textContent = base ? 'Ca. ' + yearly(base.annual) : '—';
  $('monthly').textContent = base ? 'Ca. ' + nf(base.annual / 12) + ' kr. pr. måned i gennemsnit' : 'Indtast gæster pr. aften';
  $('firstYear').textContent = base ? 'Første år ca. ' + yearly(base.firstYearAnnual) + ' med startbonus' : '';
  $('prints').textContent = base ? nf(base.annualPrints) : '—';
  $('perNight').textContent = base ? nf(base.purchasesPerNight, 1) : invalid ? model.GUEST_ERROR : '—';
  $('annualRange').textContent = r ? 'Skøn pr. år ved lavere og højere salg · ' + nf(r.low.annual) + '–' + nf(r.high.annual) + ' kr.' : '';
  $('printsRange').textContent = r ? 'Fotostrips pr. år · ' + nf(r.low.annualPrints) + '–' + nf(r.high.annualPrints) : '';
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

function openSlide() {
  const start = Number(location.hash.slice(1));
  go(Number.isInteger(start) && start >= 1 ? start - 1 : 0);
  if (slides[i] === calculator) showTrial(false);
}
window.addEventListener('hashchange', openSlide);
window.addEventListener('pageshow', () => window.setTimeout(render, 0));
render();
openSlide();
