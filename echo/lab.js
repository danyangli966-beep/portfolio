const lab = document.querySelector('.lab');
const decoy = lab.querySelector('#decoy');
const snr = lab.querySelector('#snr');
const zoom = lab.querySelector('.zoom');
const charts = lab.querySelectorAll('canvas');
const labels = lab.querySelectorAll('dd');
const hints = [
  '无欺骗脉冲。降低信噪比，观察目标在原始采样中逐渐被噪声淹没。',
  'D1 · 远距假峰位于 700 μs。形状相似时，峰值大小不能证明身份。',
  'D2 · 两峰只差 5 μs，滤波后可能合成一峰。试试 10 dB 和 0 dB。',
  'D3 · 400、550、650 μs 各有一个假峰。切换提取方式，查看哪一个峰被选中。',
  'D4 · 600 μs 附近的假峰上升快、下降慢，滤波后仍有明显响应。'
];
let trial, assisted;
const targetUs = trueWave.indexOf(Math.max(...trueWave)) / samplesPerUs;
const colors = {raw:'#4f95c6', fit:'#ceff8b', marker:'#ffc477', truth:'#fafdfa', spoof:'#dd99f9'};

// Activity Ribbon interaction adapted to the two existing time axes.
const probes = new Map();
for (const canvas of charts) {
  const legend = Array.from(canvas.nextElementSibling.querySelectorAll('span'), s => s.textContent);
  const names = canvas.id === 'overview' ? legend.slice(0,2) : [legend[2],legend[0],legend[1]];
  const wrap = document.createElement('div');
  wrap.className = 'probe-plot';
  canvas.before(wrap);
  const probe = document.createElement('div');
  probe.className = 'probe';
  probe.tabIndex = 0;
  probe.setAttribute('role','slider');
  probe.setAttribute('aria-label',canvas.getAttribute('aria-label')+'，按左右键逐点读数');
  probe.innerHTML = '<i class="hairline"></i><div class="reading"><b></b></div>';
  wrap.append(canvas,probe);
  const line = probe.querySelector('.hairline');
  const reading = probe.querySelector('.reading');
  const dots = names.map(() => line.appendChild(document.createElement('i')));
  const rows = names.map(() => reading.appendChild(document.createElement('span')));
  let graph, index;
  function read(i) {
    index = Math.min(graph.end,Math.max(graph.begin,Math.round(i)));
    const x = graph.xAt(index);
    line.style.transform = 'translateX('+x+'px)';
    const label = (index/samplesPerUs).toFixed(2)+' μs';
    reading.querySelector('b').textContent = label;
    graph.layers.forEach(([values,color],k) => {
      const value = values[index];
      dots[k].style.background = color;
      dots[k].style.transform = 'translateY('+graph.yAt(value)+'px)';
      rows[k].style.color = color === colors.raw ? '#84c5ff' : color;
      rows[k].textContent = names[k]+'  '+value.toFixed(3)+' V';
    });
    const left = x+reading.offsetWidth+18 < canvas.clientWidth ? x+14 : x-reading.offsetWidth-14;
    reading.style.transform = 'translateX('+Math.max(0,left)+'px)';
    probe.setAttribute('aria-valuenow',String(index/samplesPerUs));
    probe.setAttribute('aria-valuetext',label+'，'+rows.map(row=>row.textContent).join('，'));
    probe.classList.add('engaged');
  }
  probes.set(canvas, next => {
    graph = next;
    index = Math.round(targetUs*samplesPerUs);
    probe.setAttribute('aria-valuemin',String(graph.begin/samplesPerUs));
    probe.setAttribute('aria-valuemax',String(graph.end/samplesPerUs));
    probe.setAttribute('aria-valuenow',String(targetUs));
    probe.removeAttribute('aria-valuetext');
    probe.classList.remove('engaged');
  });
  function point(event) {
    if (event.type === 'pointermove' && !probe.classList.contains('engaged')) {
      lab.querySelector('.probe.engaged')?.classList.remove('engaged');
    }
    const x = event.clientX-canvas.getBoundingClientRect().left;
    read(graph.begin+(x-graph.left)*graph.count/graph.w);
  }
  probe.onpointermove = probe.onpointerdown = point;
  probe.onfocus = () => read(index);
  probe.onblur = probe.onpointerleave = () => probe.classList.remove('engaged');
  probe.onkeydown = event => {
    const step = event.shiftKey ? samplesPerUs : 1;
    const keys = {ArrowLeft:index-step, ArrowRight:index+step, Home:graph.begin, End:graph.end};
    if (event.key === 'Escape') probe.classList.remove('engaged');
    if (!Object.hasOwn(keys,event.key)) return;
    event.preventDefault();
    read(keys[event.key]);
  };
}

// Each pixel retains the local min and max so thin pulses survive downsampling.
function plot(canvas, layers, start, end, selected) {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const dpr = Math.min(2, devicePixelRatio);
  canvas.width = Math.round(width*dpr);
  canvas.height = Math.round(height*dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr,dpr);
  const left = 34, top = 14, w = width-left-15, h = height-top-27;
  const begin = Math.round(start*samplesPerUs);
  const count = Math.round((end-start)*samplesPerUs);
  const xAt = i => left + (i-begin)/count*w;
  let lo = -.04, hi = 1.1;
  for (const [line] of layers) {
    for (let i=begin; i<Math.min(line.length,begin+count); i++) {
      lo = Math.min(lo,line[i]);
      hi = Math.max(hi,line[i]);
    }
  }
  const yAt = value => top + 3 + (hi-value)/(hi-lo)*(h-6);
  probes.get(canvas)({begin,count,end:Math.min(layers[0][0].length,begin+count)-1,left,w,xAt,yAt,layers});
  ctx.font = '11px Consolas, monospace';
  ctx.strokeStyle = '#233a2b';
  ctx.fillStyle = '#acbeb1';
  const ticks = width > 560 ? 8 : 4;
  for (let j=0; j<=ticks; j++) {
    const x = left + w*j/ticks;
    ctx.beginPath(); ctx.moveTo(x,top); ctx.lineTo(x,top+h); ctx.stroke();
    ctx.textAlign = j === ticks ? 'right' : 'center';
    ctx.fillText(String(Math.round(start+(end-start)*j/ticks)), x, height-8);
  }
  ctx.textAlign = 'right';
  for (const v of lo < -.1 ? [lo,0,hi] : [0,hi/2,hi]) {
    const y = yAt(v);
    ctx.beginPath(); ctx.moveTo(left,y); ctx.lineTo(left+w,y); ctx.stroke();
    ctx.fillText(v.toFixed(Math.abs(v)>=10 ? 0 : 1),left-5,y+4);
  }
  for (const [line,color,lineWidth,dash] of layers) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.setLineDash(dash);
    const stride = color===colors.raw ? Math.max(1,Math.floor(count/(w*dpr))) : 1;
    const stop = Math.min(line.length,begin+count);
    for(let i=begin; i<stop; i+=stride) {
      let high=i, low=i;
      for(let j=i+1;j<Math.min(stop,i+stride);j++) {
        if(line[j]>line[high]) high=j;
        if(line[j]<line[low]) low=j;
      }
      const first=Math.min(low, high), last=Math.max(low, high);
      ctx.lineTo(xAt(first),yAt(line[first]));
      if (first!==last) ctx.lineTo(xAt(last),yAt(line[last]));
    }
    ctx.stroke();
  }
  if (!selected) return;
  const x = xAt(selected.index);
  if (x<left || x>left+w) return;
  ctx.strokeStyle = colors.marker;
  ctx.setLineDash([4,3]); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x,top); ctx.lineTo(x,top+h); ctx.stroke();
  ctx.fillStyle = colors.marker;
  ctx.beginPath(); ctx.arc(x,yAt(selected.height),3.5,0,2*Math.PI); ctx.fill();
}

function redrawLab() {
  const {raw,mf,peak,interference,extracted} = trial;
  const zoomed = zoom.getAttribute('aria-pressed') === 'true';
  const time = peak ? peak.index/samplesPerUs : targetUs;
  const span = Math.round((time-targetUs)/40)*40;
  const first = targetUs + Math.min(0,span) - 20;
  const last = targetUs + Math.max(0,span) + 20;
  plot(charts[0], [[raw,colors.raw,1,[]],[mf,colors.fit,2,[]]],
    zoomed ? targetUs-20 : 0, zoomed ? targetUs+20 : 1000, peak);
  plot(charts[1], [[interference,colors.spoof,1.5,[5,5]],[extracted,colors.fit,3,[]],[trueWave,colors.truth,1.6,[4,4]]],first,last,null);
  lab.querySelector('#window-label').textContent = first+'–'+last+' μs';
}

function updateLab() {
  const mode=Number(decoy.value);
  lab.querySelector('output').textContent = snr.value+' dB';
  trial=runTrial(mode,snr.valueAsNumber,assisted);
  const {peak}=trial;
  const time = peak ? peak.index/samplesPerUs : null;
  const error = peak ? Math.abs(time-targetUs) : null;
  labels[0].textContent = !peak ? '未检出' : error<=1 ? '检出' : '误选';
  labels[0].classList.toggle('warn',!peak || error>1);
  labels[1].textContent = peak ? time.toFixed(2) : '—';
  labels[2].textContent = peak ? error.toFixed(2) : '—';
  const methodText = !assisted ? '选择全窗最强峰。' : peak?.split
    ? '局部双峰拟合通过门限，选取更接近参考时刻的分量。'
    : '使用独立参考帧，在 500.25 μs 附近寻找回波。';
  const verdict = !peak ? '峰值没有通过噪声门限，本帧不输出波形。' : error<=1
    ? '与仿真真值 500 μs 相差不超过 1 μs。'
    : '超出真值 ±1 μs 的容差，保留误选结果供核对。';
  lab.querySelector('#reason').textContent = methodText + verdict;
  lab.querySelector('#scene-hint').textContent = hints[mode];
  redrawLab();
}
function setZoom(on) {
  zoom.setAttribute('aria-pressed',String(on));
  zoom.textContent = on ? '显示全窗' : '放大目标区';
}
const selectDetector = switchOptions('.detector', i => {
  assisted = i===0;
  updateLab();
});
snr.oninput = updateLab;
decoy.onchange = () => { setZoom(decoy.value==='2'); updateLab(); };
zoom.onclick = () => { setZoom(zoom.getAttribute('aria-pressed')==='false'); redrawLab(); };
lab.querySelector('.reset').onclick = () => {
  snr.value = '10';
  decoy.value = '3';
  setZoom(false);
  selectDetector(0);
};
new ResizeObserver(redrawLab).observe(charts[0]);
lab.addEventListener('change', event => {
  if (event.target.matches('#snr,#decoy')) pulseResult();
});
lab.addEventListener('click', event => {
  if (event.target.closest('.detector button,.reset')) pulseResult();
});
function pulseResult() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  lab.querySelector('.numbers').animate([
    {opacity:.45,transform:'translateY(4px)'},{opacity:1,transform:'none'}
  ],{duration:180,easing:'ease-out'});
}
