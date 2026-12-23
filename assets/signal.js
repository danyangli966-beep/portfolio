// Step02_MatchedFilter.m 的 20 MHz 采样、去趋势和高斯匹配滤波。
// 开场使用合成的双峰示意，曲面只作视觉表达。实测计算见 echo/echo.js。
const t = Array.from({length:801}, (_,i) => (i-400)/20);
const gaussian = x => Math.exp(-4 * Math.log(2) * (x/3.25)**2);
const template = t.map(gaussian);
const dot = (a,b) => a.reduce((sum,v,i) => sum + v*b[i],0);
function matchedFilter(values) {
  const mean = values.reduce((a,b) => a+b) / values.length;
  const slope = dot(values,t) / dot(t,t);
  const y = values.map((v,i) => v - mean - slope*t[i]);
  const energy = dot(template,template);
  return t.map((_,i) => {
    let sum = 0;
    for (let j = Math.max(0,i-400); j <= Math.min(800,i+400); j++) {
      sum += y[j] * template[j-i+400];
    }
    return sum / energy;
  });
}
const response = matchedFilter(t.map(x => gaussian(x-2)+.62*gaussian(x+5)+.063*Math.sin(3.9*x)+.038*Math.cos(1.7*x)));
const low = Math.min(...response);
const amplitude = Math.max(...response)-low;
const sample = x => (response[Math.round(Math.max(0,Math.min(1,x))*800)]-low)/amplitude;

function drawTerrain(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const scale = Math.min(devicePixelRatio*1.5,2);
  canvas.width = Math.round(w*scale);
  canvas.height = Math.round(h*scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale,scale);
  ctx.globalCompositeOperation = 'lighter';
  let seed = 617;
  const random = () => (seed = 16807*seed % 2147483647)/2147483647;
  const rows = Math.round(Math.min(112,54+h*.10));
  const columns = Math.round(w/4.3);
  for (let row=0;row<rows;row++) {
    const z=row/rows;
    const dz = .18*Math.sin(5*z)+.08*Math.sin(17*z);
    const ridge = .58+.28*Math.sin(8*z)+.11*Math.cos(19*z);
    for (let col=-1;col<=columns;col++) {
      const u = (col + .85*Math.sin(z*10) + .13*random()) / columns;
      const a = sample(.06+u*.72-.13*dz-.08*Math.sin(z*5+u*6));
      const ripple = .057*Math.sin(16*u+8*z) + .032*Math.sin(29*u-12*z) + .02*Math.cos(37*u+15*z);
      const x = u*w;
      const y = h*(.65+.33*z - .61*a*ridge + ripple + dz*.13 - u*.13 + (random()-.5)*.019);
      const sparkle = random()**5;
      const size = .85+z*.76+1.3*sparkle;
      ctx.fillStyle = col%6===0 ? '#cafc72' : '#9ff75a';
      ctx.globalAlpha = Math.min(.95,(.14+sparkle*.68+.24*a+.13*Math.cos(z*24+u*10))*Math.sin(Math.PI*(z*.85+.04)));
      ctx.fillRect(x,y,size,size);
      if (sparkle>.93) {
        ctx.globalAlpha = .32;
        ctx.fillRect(x+random()*6,y-random()*h*.22,1.5,1.5);
      }
    }
  }
}
const redraw = new ResizeObserver(entries => entries.forEach(entry => drawTerrain(entry.target)));
document.querySelectorAll('.terrain').forEach(c => redraw.observe(c));
