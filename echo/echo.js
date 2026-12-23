const tiles = document.querySelector('.tiles');
tiles.innerHTML = '<i></i>'.repeat(1920);
const numbers = document.querySelectorAll('.guard dd');
const choices = [
  '常规噪声下，约四分之一的空白帧报出了目标。开启门限，再看召回率。',
  '少了 471 帧误报，分量召回率保持不变。切换到增强噪声，检查代价。',
  '增强噪声是另一组合成样本。只在同组内比较门限开关。',
  '少了 266 帧误报，同时损失了 25 个正确分量。'
];
let noise = 0, gate = 0;
function showGate() {
  const index = 2 * noise + gate;
  const [fp, recall, f1] = gateScores[index];
  for (let i = 0; i < tiles.children.length; i++) {
    tiles.children[i].classList.toggle('lit', i < fp);
  }
  numbers[0].textContent = fp;
  numbers[1].textContent = recall.toFixed(2) + '%';
  numbers[2].textContent = f1.toFixed(2) + '%';
  document.querySelector('.decision').textContent = choices[index];
}
switchOptions('.noise', i => { noise = i; showGate(); });
switchOptions('.gate', i => { gate = i; showGate(); });

// Step11_RealEchoTiming.m, zero-based bins. Instrument response spans nine bins.
const step = 299792458 * 750e-12 / 2;
const rangeTests = histograms.map((y, i) => {
  const sorted = [...y].sort((a, b) => a - b);
  const median = (sorted[335] + sorted[336]) / 2;
  const correlation = y.map((_, bin) => kernel.reduce((value, w, j) => {
    const k = bin + j - 4;
    return k < 0 || k >= y.length ? value : value + w * (y[k] - median);
  }, 0));
  const [offset, ref] = rayRef[i];
  return [y, correlation].map(values => {
    const peak = values.indexOf(Math.max(...values));
    const distance = (peak - 17) * step - offset;
    return { peak, distance, ref };
  });
});
const rmse = [0, 1].map(method => Math.sqrt(rangeTests.reduce((sum, ray) => {
  const { distance, ref } = ray[method];
  return sum + (distance - ref) ** 2;
}, 0) / rangeTests.length));
const slider = document.querySelector('#ray');
const timing = document.querySelectorAll('.timing dd');
let method = 0;
function showRay() {
  const i = slider.valueAsNumber - 1;
  const { peak, distance, ref } = rangeTests[i][method];
  const start = rangeTests[i][0].peak - 16;
  const y = histograms[i].slice(start, start + 32);
  const scale = 134 / Math.max(...y);
  document.querySelector('.timing output').textContent = slider.value.padStart(2,'0') + ' / 64';
  document.querySelector('.histogram').setAttribute('d', y.map((v, j) => 'M'+(j*20+10)+' 148v-'+v*scale).join(''));
  document.querySelector('.chosen').style.transform = 'translateX(' + ((peak-start)*20 + 10) + 'px)';
  [distance, ref, rmse[method]].forEach((v,j) => timing[j].textContent = v.toFixed(4));
}
slider.oninput = showRay;
switchOptions('.timing', i => { method = i; showRay(); });

const cases = [
  [360, '漏掉的单峰找回来了', '中间的回波叠上了一个窄脉冲。原高斯方案没有报告目标，联合拟合把周期干扰单独分离，恢复了一个回波。下图绿色拟合线贴近白色参考线。'],
  [229, '一个目标被拆成了两个', '下图灰线在 −5.5 μs 附近多出一个尖峰。把重复脉冲纳入背景模型后，额外的峰消失，重建只保留一个目标。'],
  [197, '仍有一个弱目标漏检', '白色参考线右侧还有一个小峰，两个回波相隔约 9.7 μs。两种方案都只报告了一个目标。干扰分离改善了主峰拟合，但没能找回弱峰。']
];
const example = document.querySelector('.example');
switchOptions('.gallery-options', index => {
  const [id,title,note] = cases[index];
  const path = 'Sequence_' + id + '.png';
  example.querySelector('img').src = path;
  example.querySelector('img').alt = '序列 ' + id + ' 的原始波形与重建对照图';
  example.querySelector('.sequence').textContent = '仿真序列 ' + id;
  example.querySelector('h4').textContent = title;
  example.querySelector('p').textContent = note;
});

const viewer = document.querySelector('.viewer');
const viewport = viewer.querySelector('.viewport');
const plotImage = viewport.querySelector('img');
const magnify = viewer.querySelector('.magnify');
function enlarge(on) {
  magnify.setAttribute('aria-pressed', String(on));
  magnify.textContent = on ? '适配' : '放大';
  viewport.classList.toggle('enlarged', on);
  viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
  viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) / 2;
}
function viewPlot(path, ink, title) {
  plotImage.dataset.ink = ink;
  plotImage.src = path;
  plotImage.alt = title;
  viewer.querySelector('strong').textContent = title;
  viewer.showModal();
  enlarge(false);
}
document.querySelectorAll('.plot-link').forEach(button => {
  button.onclick = () => viewPlot(button.dataset.plot, button.dataset.ink, button.textContent.trim());
});
example.querySelectorAll('button').forEach(button => {
  button.onclick = () => {
    const image = example.querySelector('img');
    viewPlot(image.src, image.dataset.ink, image.alt);
  };
});
magnify.onclick = plotImage.onclick = () => enlarge(!viewport.classList.contains('enlarged'));
viewer.querySelector('.close').onclick = () => viewer.close();
viewer.onclick = event => { if (event.target === viewer) viewer.close(); };
