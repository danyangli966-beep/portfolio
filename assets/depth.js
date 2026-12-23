// Depth Text · 首页标题拆成多层向后错开，随指针反向倾斜，形成有厚度的立体字。
(() => {
  const host = document.querySelector('.lead h1.depth');
  if (!host) return;

  const source = host.innerHTML;
  const LAYERS = 20;              // 挤出的层数
  const STEP = 3.8;                 // 每层向后的厚度（px）
  const FACE = [247, 255, 242];   // 表面色
  const DEEP = [9, 46, 33];        // 最深处的墨绿近黑

  const stage = document.createElement('span');
  stage.className = 'd-stage';

  for (let i = LAYERS; i >= 1; i--) {
    const t = Math.pow(i / LAYERS, 1.1);                  // 0 → 表面，1 → 最深处
    const mix = 0.32 + t * 0.68;
    const color = FACE.map((v, k) => Math.round(v + (DEEP[k] - v) * mix));
    const layer = document.createElement('span');
    layer.className = 'd-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.color = `rgb(${color.join(' ')})`;
    layer.style.setProperty('--d', (i * STEP).toFixed(2));
    layer.innerHTML = source;
    stage.append(layer);
  }

  const face = document.createElement('span');
  face.className = 'd-face';
  face.innerHTML = source;
  stage.append(face);

  host.replaceChildren(stage);

  // 挤出层只是装饰，读屏和复制都只取表面这一份文字。
  host.setAttribute('aria-label', source.replace(/<[^>]*>/g, '').replace(/\s+/g, ''));

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const tilt = () => (innerWidth < 761 ? 6.5 : 9.5);
  const base = { x: 7.5, y: -11 };
  const target = { x: base.x, y: base.y };
  const current = { x: base.x, y: base.y };
  const rad = Math.PI / 180;
  const start = performance.now();
  let active = false;

  function render(now) {
    const elapsed = now - start;
    const grow = reduced.matches ? 1 : Math.min(1, elapsed / 1150);
    const eased = 1 - Math.pow(1 - grow, 3);

    // 指针静止或没有精确指针时，标题自己缓慢环顾。
    if (!active && fine.matches && !reduced.matches) {
      const orbit = elapsed / 1000 * 0.35 * Math.PI * 2;
      const amount = tilt() * 0.55;
      target.x = base.x + Math.sin(orbit) * amount;
      target.y = base.y + Math.cos(orbit * 0.85) * amount;
    }

    if (reduced.matches) {
      current.x = base.x;
      current.y = base.y;
    } else {
      current.x += (target.x - current.x) * 0.13;
      current.y += (target.y - current.y) * 0.13;
    }

    // 每层沿同一方向错开：x 由左右倾斜决定，y 由上下倾斜决定。
    stage.style.setProperty('--ux', (-Math.sin(current.y * rad) * eased).toFixed(4));
    stage.style.setProperty('--uy', (Math.sin(current.x * rad) * eased).toFixed(4));
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);

  addEventListener('pointermove', event => {
    if (reduced.matches || event.pointerType !== 'mouse' || !fine.matches) return;
    const box = host.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const x = Math.max(-1, Math.min(1, (event.clientX - box.left - box.width / 2) / (box.width * 0.8)));
    const y = Math.max(-1, Math.min(1, (event.clientY - box.top - box.height / 2) / (box.height * 0.8)));
    active = true;
    target.x = base.x - y * tilt();
    target.y = base.y + x * tilt();
  });

  for (const name of ['pointerleave', 'blur', 'pagehide']) {
    document.documentElement.addEventListener(name, () => { active = false; });
  }
})();



