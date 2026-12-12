// Temporada 2026–27. Medianoche de Puerto Rico (UTC−4).
const start = Date.parse('2026-12-12T00:00:00-04:00');
const end = Date.parse('2027-01-07T00:00:00-04:00');
const colors = ['#008bff', '#ffb000', '#16bd54', '#fb3039'];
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
      row.append(bulb);
    }
  }
  const observer = new ResizeObserver(resize);
  observer.observe(row);
  return {row, remove() { observer.disconnect(); row.remove(); }};
}

function twinkle() {
  for (const {row} of strands) {
    for (const bulb of row.querySelectorAll('span')) {
      if (Math.random() < .35) bulb.classList.toggle('dim');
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
  if (!document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    twinkle();
    timer = setTimeout(sync, Math.min(end-now, 650 + Math.random()*550));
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
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', sync);
