import * as model from './calculator.js?v=20261216-1';

// Shared controls for the two in-person presentations. Public links stay per night.
export function setupCalculator(doc, terms, renderResults) {
  const $ = id => doc.getElementById(id);
  const form = $('calcForm');
  const input = $('gaester');
  const chips = [...form.querySelectorAll('[data-g]')];
  const format = new Intl.NumberFormat('da-DK', { maximumFractionDigits: 1 });
  const units = {
    week: { label: 'Gæster pr. uge', presets: [1000, 1500, 2000, 3000] },
    night: { label: 'Gæster pr. aften', presets: [500, 600, 800, 1000] }
  };
  function render() {
    const period = form.elements.period.value;
    const { label, presets } = units[period];
    const nights = Number($('naetter').value);
    const raw = input.value.trim();
    const count = model.parseGuests(raw);
    const error = raw && count === null ? model.GUEST_ERROR : '';
    input.setCustomValidity(error);
    input.setAttribute('aria-invalid', String(!!error));
    $('guestLabel').textContent = label;
    $('naetterOut').textContent = nights;
    chips.forEach((button, i) => {
      button.dataset.g = presets[i];
      button.textContent = format.format(presets[i]);
      button.setAttribute('aria-pressed', String(presets[i] === count));
    });
    const data = count === null ? null : model.calculateRange(count, nights, 2, terms, period);
    $('guestHint').textContent = error || (data
      ? (period === 'week' ? 'Gns. pr. aften · ' + format.format(data.guests)
                            : 'I alt pr. uge · ' + format.format(data.weeklyGuests))
      : '');
    $('continuation').textContent = model.continuationNote(data);
    renderResults(data, error ? '' : label.toLowerCase());
  }
  for (const button of form.querySelectorAll('.stepper button')) {
    button.addEventListener('click', () => {
      $('naetter').value = Math.max(1, Math.min(7, Number($('naetter').value) + Number(button.dataset.d)));
      render();
    });
  }
  for (const button of chips) {
    button.addEventListener('click', () => { input.value = button.dataset.g; render(); });
  }
  for (const choice of form.elements.period) {
    choice.addEventListener('change', () => {
      // A new unit calls for a new answer. Never silently reinterpret a count.
      input.value = '';
      render();
    });
  }
  input.addEventListener('input', render);
  form.addEventListener('submit', event => { event.preventDefault(); input.blur(); });
  doc.defaultView.addEventListener('pageshow', () => doc.defaultView.setTimeout(render, 0));
  render();
}
