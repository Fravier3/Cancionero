// Temporada 2026–27. Medianoche de Puerto Rico (UTC−4).
const start = Date.parse('2026-12-12T00:00:00-04:00');
const end = Date.parse('2027-01-07T00:00:00-04:00');
const colors = ['#008bff', '#ffb000', '#16bd54', '#fb3039'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const nextChange = new WeakMap();
let timer;
let strands = [];

function strand(offset) {
  const row = document.createElement('div');
  row.className = 'mass-lights';
  row.setAttribute('aria-hidden', 'true');
  // One full wave per 8 bulbs, with matching wire and socket positions.
  const y = x => 4.5 + 3 * Math.sin(x * Math.PI / 112 + offset * Math.PI);
  const wire = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const line = document.createElementNS(wire.namespaceURI, 'polyline');
  wire.append(line);
  row.append(wire);
  let count = 0;
  function resize() {
    const width = row.clientWidth;
    if (!width) return;
    const needed = Math.max(1, Math.round(width / 28));
    if (count === needed) return;
    count = needed;
    wire.setAttribute('viewBox', '0 0 ' + count * 28 + ' 10');
    wire.setAttribute('preserveAspectRatio', 'none');
    line.setAttribute('points', Array.from({length:count * 7 + 1}, (_,i) =>
      4*i + ',' + y(4*i).toFixed(2)).join(' '));
    row.replaceChildren(wire);
    for (let i = 0; i < count; i++) {
      const bulb = document.createElement('span');
      const x = 28*i + 14;
      bulb.style.left = ((i + .5) * 100 / count) + '%';
      bulb.style.top = y(x) + 'px';
      bulb.style.color = colors[(i + offset * 2) % colors.length];
      bulb.style.transform = 'rotate(' + (y(x+12)-y(x-12))*5 + 'deg)';
      nextChange.set(bulb, Date.now() + 120 + Math.random()*650);
      row.append(bulb);
    }
  }
  const observer = new ResizeObserver(resize);
  observer.observe(row);
  return {row, remove() { observer.disconnect(); row.remove(); }};
}

function twinkle(now) {
  for (const {row} of strands) {
    const bulbs = Array.from(row.querySelectorAll('span'));
    const maxOff = Math.max(1, Math.floor(bulbs.length / 4));
    let offCount = bulbs.filter(bulb => bulb.classList.contains('dim')).length;
    const due = bulbs.filter(bulb => now >= nextChange.get(bulb));
    // Give bulbs waiting for a chance to turn off priority on the next pass.
    due.sort((a, b) => nextChange.get(a) - nextChange.get(b));
    for (const bulb of due) {
      const isOff = bulb.classList.contains('dim');
      if (!isOff && offCount >= maxOff) continue;

      bulb.classList.toggle('dim');
      offCount += isOff ? -1 : 1;
      const duration = isOff ? 560 + Math.random()*540 : 320 + Math.random()*360;
      nextChange.set(bulb, now + duration * (reduced.matches ? 2 : 1));
    }
  }
}

let inMass = false;
function sync() {
  clearTimeout(timer);
  const now = Date.now();
  if (!inMass || now < start || now >= end) {
    strands.forEach(s => s.remove());
    strands = [];
    if (inMass && now < start) timer = setTimeout(sync, Math.min(start-now, 86400000));
    return;
  }
  if (!strands.length) {
    strands = [strand(0), strand(1)];
    document.getElementById('show-chords').closest('.reader-options')
      .before(strands[0].row);
    document.getElementById('rd-scroll').before(strands[1].row);
  }
  if (!document.hidden) {
    twinkle(now);
    timer = setTimeout(sync, Math.min(end-now, reduced.matches ? 320 : 140));
    return;
  }
  timer = setTimeout(sync, Math.min(end-now, 86400000));
}

export function showMassLights(active) {
  inMass = active;
  sync();
}
document.addEventListener('visibilitychange', sync);
window.addEventListener('pageshow', sync);
reduced.addEventListener('change', sync);
