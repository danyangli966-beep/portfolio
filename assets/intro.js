const globe = document.querySelector('.orbit svg');
const lines = ['<circle r="58"/>'];
for (let i = 1; i < 6; i++) {
  lines.push(`<ellipse rx="${58*Math.sin(i*Math.PI/12)}" ry="58"/>`);
}
for (let i = -4; i <= 4; i++) {
  const angle = i*Math.PI/10, y = 58*Math.sin(angle);
  const x = 58*Math.cos(angle);
  lines.push(`<path d="M${-x} ${y} Q0 ${y*1.13} ${x} ${y}"/>`);
}
globe.innerHTML = lines.join('')+'<path d="M0 -58V58"/>';
const waves = document.querySelector('.wave svg');
for (let j=-5; j<=5; j++) {
  const path = [];
  for (let i=0;i<=300;i++) {
    const u = i/300;
    const envelope = sample(u*.78+.12) + .04*Math.sin(Math.PI*u);
    const y = 75 + 51 * envelope * Math.sin(26*u+j*.19) * (1-j*.13);
    path.push((i?'L':'M') + i + ' ' + y.toFixed(1));
  }
  waves.insertAdjacentHTML('beforeend', `<path d="${path.join('')}" style="opacity:${.75-Math.abs(j)*.10}"/>`);
}

const matrix = document.querySelector('.matrix');
const cover = document.querySelector('.cover');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const word = document.querySelector('.folio b');
word.querySelector('i').dataset.word = word.firstChild.data;
cover.addEventListener('pointermove', e => {
  if (reduced.matches || e.pointerType !== 'mouse') return;
  const box = matrix.getBoundingClientRect();
  const x = (e.clientX - box.left)/box.width - .5;
  const y = (e.clientY - box.top)/box.height - .5;
  pourLight(e.clientX-box.left, e.clientY-box.top);
  matrix.style.setProperty('--offset', `translate(${-x*15}px,${-y*10}px)`);
  matrix.style.setProperty('--near', `translate(${x*17}px,${y*10}px)`);
  matrix.style.setProperty('--lean', x*13+'deg');
  matrix.style.setProperty('--rise', -y*24+'px');
  globe.style.transform = `translate(${x*18}px,${y*14}px) rotate(${x*35}deg)`;
  waves.style.transform = `scaleY(${1-y*.65})`;
});
function resetView() {
  previous = null;
  matrix.style.removeProperty('--offset');
  matrix.style.removeProperty('--near');
  matrix.style.removeProperty('--lean');
  matrix.style.removeProperty('--rise');
  globe.style.transform = '';
  waves.style.transform = '';
}
cover.addEventListener('pointerleave',resetView);

// Floating Lines: fixed strands with two independently moving perspective planes.
const current = matrix.querySelector('.current');
for (let k=0; k<2; k++) {
  const paths = [];
  for (let row=0; row<30; row++) {
    const v = row/29, a = v*v;
    const y = k ? 40-64*v : -12+68*v;
    const d = `M0 ${178-70*a} C200 ${190-100*a} 220 ${-28+y} 427 ${46+y}
      S690 ${196-166*a} 850 ${105-42*v} S1050 ${28+90*a} 1200 ${78+y}`;
    const dotted = row%4===0 ? 'stroke-dasharray="1 5" stroke-width="1.8"' : 'stroke-width=".85"';
    paths.push(`<path d="${d}" ${dotted} opacity="${.18+.76*(1-v)**2}"/>`);
  }
  current.insertAdjacentHTML('beforeend',`<svg viewBox="0 0 1200 170" preserveAspectRatio="none">
    <linearGradient id="strand${k}" x1="0" x2="1" y1="0" y2="0">
      <stop stop-color="#20d8bb"/><stop offset=".34" stop-color="${k ? '#6cffce' : '#dbff9a'}"/>
      <stop offset=".54" stop-color="${k ? '#54dcb6' : '#c8ff9d'}"/><stop offset=".82" stop-color="#b8ff81"/>
    </linearGradient>
    <g stroke="url(#strand${k})">${paths.join('')}</g>
  </svg>`);
}
for (let i=0; i<42; i++) {
  const point = document.createElement('i');
  point.style.left = 42 + (i*37.35)%57+'%';
  point.style.top = 8 + (i*19.7)%83+'%';
  point.style.animationDelay = -(i*1.73%6)+'s';
  matrix.append(point);
}

// Scatter trail: the pointer leaves a loose string of small dots behind it,
// each one drifting, fading and dropping out on its own.
const trail = matrix.querySelector('.afterglow');
const ink = trail.getContext('2d');
const speck = (() => {
  const stamp = document.createElement('canvas');
  stamp.width = stamp.height = 48;
  const brush = stamp.getContext('2d');
  const gradient = brush.createRadialGradient(24,24,0,24,24,24);
  gradient.addColorStop(0,'#f8ffe4');
  gradient.addColorStop(.42,'#d8ff9ac9');
  gradient.addColorStop(1,'#96ef6d00');
  brush.fillStyle = gradient;
  brush.fillRect(0,0,48,48);
  return stamp;
})();
let traces = [], previous, drawing = false, density = 1;
new ResizeObserver(() => {
  density = Math.min(devicePixelRatio || 1, 2);
  trail.width = Math.round(trail.clientWidth * density);
  trail.height = Math.round(trail.clientHeight * density);
  traces = [];
  previous = null;
}).observe(trail);

const LIFE = 520;
function paint(now) {
  ink.setTransform(density,0,0,density,0,0);
  ink.clearRect(0,0,trail.clientWidth,trail.clientHeight);
  ink.globalCompositeOperation = 'lighter';
  traces = traces.filter(p => now - p.time < LIFE);
  for (const p of traces) {
    const age = Math.max(0,now-p.time)/LIFE;
    const x = p.x - age*age*3;
    const y = p.y + age*age*17;
    const r = p.r*(1+age*.75);
    ink.globalAlpha = .85*(1-age)*(1-age);
    ink.drawImage(speck,x-r,y-r,r*2,r*2);
  }
  drawing = traces.length > 0;
  if (drawing) requestAnimationFrame(paint);
}
function pourLight(x,y) {
  const now = performance.now();
  if (!previous || now-previous.time > 270) previous = {x,y};
  const dx = x-previous.x, dy = y-previous.y;
  const distance = Math.hypot(dx,dy);
  const steps = Math.min(46,Math.ceil(distance/2));
  for (let i=1; i<=steps; i++) {
    const u = i/steps;
    traces.push({
      x: previous.x+dx*u+(Math.random()-.5)*8,
      y: previous.y+dy*u+(Math.random()-.5)*8,
      r: 1.3+Math.random()*2.3,
      time: now+Math.random()*60
    });
  }
  previous = {x,y,time:now};
  if (traces.length > 260) traces.splice(0,traces.length-260);
  if (!drawing) {
    drawing = true;
    requestAnimationFrame(paint);
  }
}
reduced.addEventListener('change', () => {
  traces = [];
  resetView();
});
