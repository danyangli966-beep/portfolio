const scene = document.querySelector('.scene');
const scores = document.querySelectorAll('.meter');
const frame = switchOptions('.demo', index => {
  scene.setAttribute('aria-pressed', String(index === 1));
  const values = index ? [29, 36] : [65, 15];
  scores.forEach((row, i) => {
    row.querySelector('b').textContent = values[i] + '%';
    row.style.setProperty('--score', values[i] / 100);
  });
  document.querySelector('.results p').textContent = index
    ? '垃圾类得分反超，但证据仍弱。保留选区，交给下一步复核。'
    : '整帧以水面为主，小瓶子被忽略。试试只看瓶子周围。';
});
scene.onclick = () => frame(scene.getAttribute('aria-pressed') === 'true' ? 0 : 1);

const stages = document.querySelectorAll('.route strong');
const review = document.querySelector('.review');
const outcome = document.querySelector('.outcome');
const evidence = ['水面选区', '目标框', '目标框与选区', '无候选'];
const decisions = [
  ['待人工复核', '证据不足，保留原帧和时间，让值班员决定。'],
  ['垃圾告警', '复核确认垃圾，附上原始证据，方便回看。'],
  ['不告警', '复核排除垃圾，不打断值班员。']
];
let source = 0;

const setReview = switchOptions('.verdict', index => {
  const [action, reason] = decisions[index];
  stages[1].textContent = document.querySelectorAll('.verdict button')[index].textContent;
  stages[2].textContent = action;
  outcome.textContent = (source === 0 ? '只有 CLIP 命中，无法确定精确位置。' : '只有 YOLO 命中，保留检测框。') + reason;
});
switchOptions('.evidence', index => {
  source = index;
  stages[0].textContent = evidence[index];
  review.hidden = index >= 2;
  if (index < 2) return setReview(0);
  stages[1].textContent = '无需调用';
  stages[2].textContent = index === 2 ? '直接告警' : '不告警';
  outcome.textContent = index === 2
    ? '两路都判为垃圾并达到各自阈值，直接告警，省去一次大模型等待。'
    : '两路都没有发现垃圾。并集无法找回共同漏掉的目标，仍需用漏检样本检查覆盖范围。';
});

switchOptions('.evaluation', index => {
  const stats = document.querySelectorAll('.numbers dd');
  stats[0].textContent = index ? '83.33%' : '74.07%';
  stats[2].textContent = index ? '2 次' : '5 次';
});

// Clip to the river in the original 1942 × 809 artwork, even after object-fit crops it.
const bridge = document.querySelector('.banner figure');
const stillWater = matchMedia('(prefers-reduced-motion: reduce)');
if (!bridge.querySelector('.water-layer')) {
  const surface = document.createElement('div');
  surface.className = 'river-surface';
  surface.setAttribute('aria-hidden','true');
  bridge.querySelector('img').after(surface);
  new ResizeObserver(() => {
    surface.style.width = Math.max(bridge.clientWidth,bridge.clientHeight*1942/809)+'px';
  }).observe(bridge);
  function ripple(x,y) {
    if (stillWater.matches) return;
    const drop = document.createElement('i');
    drop.style.transform = 'translate('+x+'px,'+y+'px)';
    drop.onanimationend = drop.onanimationcancel = () => drop.remove();
    surface.append(drop);
  }
  let last = -Infinity;
  function follow(event) {
    if (event.type === 'pointermove' && event.timeStamp-last < 92) return;
    last = event.timeStamp;
    const bounds = surface.getBoundingClientRect();
    ripple(event.clientX-bounds.left,event.clientY-bounds.top);
  }
  bridge.addEventListener('pointermove',follow);
  bridge.addEventListener('pointerdown',follow);
  setTimeout(() => ripple(surface.clientWidth*.4,surface.clientHeight*.75),320);
}
document.querySelector('.fusion').addEventListener('click', event => {
  if (stillWater.matches || !event.target.closest('.option')) return;
  stages.forEach((stage,i) => stage.animate([
    {opacity:.32, transform:'translateY(5px)'}, {opacity:1, transform:'none'}
  ], {duration:155, delay:i*40, easing:'ease-out', fill:'backwards'}));
});
