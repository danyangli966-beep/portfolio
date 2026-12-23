// All light layers leave the existing links and controls in charge of input.
(() => {
  const enabled = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const pointer = document.createElement('div');
  pointer.className = 'pointer';
  pointer.setAttribute('aria-hidden','true');
  pointer.innerHTML = icon('MousePointer2')+'<b></b>'.repeat(4);
  document.body.append(pointer);
  const corners = pointer.querySelectorAll('b');
  const arrow = pointer.querySelector('svg');
  let target;

  // The arrow sits exactly under the real pointer; no easing.
  let aimX = 0, aimY = 0;

  function place() {
    arrow.style.transform = `translate3d(${aimX-4}px,${aimY-4}px,0)`;
  }

  // 拖尾：指针走过的地方散出绿点，散开、变淡、然后消失。
  const trail = document.createElement('canvas');
  trail.className = 'trail';
  trail.setAttribute('aria-hidden','true');
  document.body.append(trail);
  const ctx = trail.getContext('2d');
  const sprite = document.createElement('canvas');
  const S = 64;
  sprite.width = sprite.height = S;
  const sg = sprite.getContext('2d').createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);
  sg.addColorStop(0,'rgba(221,255,180,.95)');
  sg.addColorStop(.38,'rgba(158,208,124,.42)');
  sg.addColorStop(1,'rgba(120,180,100,0)');
  const sctx = sprite.getContext('2d');
  sctx.fillStyle = sg;
  sctx.fillRect(0,0,S,S);

  const dots = [];
  let scale = 1, px = 0, py = 0, lastX = 0, lastY = 0, raf = 0, primed = false;

  function size() {
    scale = Math.min(devicePixelRatio || 1, 2);
    trail.width = Math.round(innerWidth * scale);
    trail.height = Math.round(innerHeight * scale);
  }
  size();
  addEventListener('resize', size);

  function draw() {
    raf = 0;
    ctx.clearRect(0,0,trail.width,trail.height);
    if (!dots.length) { trail.style.opacity = 0; return; }
    trail.style.opacity = 1;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = dots.length-1; i >= 0; i--) {
      const d = dots[i];
      d.life *= .955;
      d.x += d.vx;
      d.y += d.vy;
      d.vy += .006;
      if (d.life < .04) { dots.splice(i,1); continue; }
      const r = d.r * (1.8 + d.life*3.4) * scale;
      ctx.globalAlpha = Math.min(1,d.life*0.8);
      ctx.drawImage(sprite, d.x*scale-r, d.y*scale-r, r*2, r*2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    raf = requestAnimationFrame(draw);
  }
  function wake() { if (!raf) raf = requestAnimationFrame(draw); }

  function emit(x,y) {
    const gap = Math.hypot(x-lastX, y-lastY);
    if (gap < 7) return;              // 按走过的距离撒点，静止时不堆积
    lastX = x;
    lastY = y;
    dots.push({
      x: x + (Math.random()-.5)*6,
      y: y + (Math.random()-.5)*6,
      vx: (Math.random()-.5)*.2,
      vy: (Math.random()-.5)*.2 - .04,
      r: .9 + Math.random()*1.7,
      life: 1
    });
    while (dots.length > 56) dots.shift();
    wake();
  }

  function hidePointer() {
    document.body.classList.remove('aiming');
    pointer.classList.remove('locked','pressed');
    target = null;
    primed = false;
    dots.length = 0;
    ctx.clearRect(0,0,trail.width,trail.height);
    trail.style.opacity = 0;
  }
  function releaseTarget() {
    pointer.classList.remove('locked');
    target = null;
  }
  window.addEventListener('pointermove', event => {
    if (!enabled.matches || event.pointerType !== 'mouse' ||
        !(event.target instanceof Element) ||
        event.target.closest('video,input,select,textarea,dialog,.probe,.scene,.detection-frame,[contenteditable]')) {
      hidePointer();
      return;
    }
    aimX = event.clientX;
    aimY = event.clientY;
    place();
    if (primed) emit(aimX,aimY);
    else { lastX = aimX; lastY = aimY; primed = true; }
    const button = event.target.closest('.button,button,nav a,.case-links a,.brand,.skills a,summary,.sources a,.methods a,.back');
    if (button !== target) {
      if (button) {
        const box = button.getBoundingClientRect();
        corners.forEach((corner,i) => {
          const left = i===0 || i===3 ? box.left-6 : box.right-3;
          const top = i<2 ? box.top-5 : box.bottom-4;
          corner.style.transform = `translate3d(${left}px,${top}px,0) rotate(${90*i}deg)`;
        });
      }
      pointer.classList.toggle('locked',Boolean(button));
      target = button;
    }
    document.body.classList.add('aiming');
  });
  window.addEventListener('pointerdown', () => pointer.classList.add('pressed'));
  window.addEventListener('pointerup', () => pointer.classList.remove('pressed'));
  document.documentElement.addEventListener('pointerleave',hidePointer);
  for (const name of ['blur','pagehide','keydown','pointercancel']) window.addEventListener(name,hidePointer);
  enabled.addEventListener('change',hidePointer);
  window.addEventListener('resize',releaseTarget);
  window.addEventListener('scroll',releaseTarget,{passive:true});

  // Match only this site's documents. Hash links, downloads and external URLs keep native navigation.
  const base = new URL('./'+document.body.dataset.root,location.href);
  const paths = ['index.html','portfolio.html','water/index.html','echo/index.html'].map(p=>new URL(p,base).pathname);
  function pageIndex(url) {
    const to = new URL(url);
    if (to.origin !== location.origin || to.protocol !== location.protocol) return -1;
    return paths.indexOf(to.pathname.endsWith('/') ? to.pathname+'index.html' : to.pathname);
  }
  const here = pageIndex(location.href);
  const turn = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if ('onpagereveal' in window && location.protocol !== 'file:') {
    window.addEventListener('pageswap', event => {
      if (event.viewTransition) hidePointer();
    });
    window.addEventListener('pagereveal', event => {
      if (!event.viewTransition) return;
      const from = window.navigation?.activation?.from;
      turn.classList.toggle('turn-back',Boolean(from?.url && pageIndex(from.url)>here));
      turn.classList.add('turning','snapshot-entry');
      event.viewTransition.finished.then(() => turn.classList.remove('turning','turn-back'));
    });
  } else {
    // Local files and older desktop browsers don't share snapshots across documents.
    let exit;
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link || link.target || link.hasAttribute('download') || event.defaultPrevented || reduced.matches ||
          event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const next = pageIndex(link.href);
      if (next < 0 || next === here) return;
      event.preventDefault();
      if (exit) return;
      hidePointer();
      const backward = next < here;
      turn.classList.toggle('turn-back',backward);
      turn.classList.add('turning');
      const hinge = (backward ? '100% ' : '0% ')+(scrollY+innerHeight/2)+'px';
      exit = document.body.animate({
        transformOrigin:[hinge,hinge],
        transform:[0,34,87].map(angle => 'perspective(155vw) rotateY('+(backward ? -angle : angle)+'deg)'),
        opacity:[1,.97,.12]
      }, {duration:190, easing:'cubic-bezier(.42,.03,.74,.66)', fill:'forwards'});
      exit.onfinish = () => location.assign(link.href);
    });
    window.addEventListener('pageshow', event => {
      turn.classList.remove('turning','turn-back');
      if (exit) { exit.cancel(); exit = null; }
      if (event.persisted && !reduced.matches) {
        document.body.animate([{opacity:.2,transform:'perspective(180vw) rotateY(24deg)'},{opacity:1,transform:'none'}],
          {duration:210,easing:'ease-out'});
      }
    });
  }
  const rail = document.querySelector('.case-links');
  if (rail) {
    const chapters = Array.from(rail.querySelectorAll(':scope > div > a'),a => ({a, section:document.querySelector(a.hash)}));
    let current;
    function progress() {
      const end = document.documentElement.scrollHeight-innerHeight;
      const edge = rail.getBoundingClientRect().bottom + innerHeight*.16;
      const active = chapters.filter(item => item.section.getBoundingClientRect().top <= edge).at(-1);
      if (active !== current) {
        current?.a.removeAttribute('aria-current');
        active?.a.setAttribute('aria-current','location');
        current = active;
      }
      if (!reduced.matches) rail.style.setProperty('--read',Math.min(1,scrollY/end));
      else rail.style.removeProperty('--read');
    }
    window.addEventListener('scroll',progress,{passive:true});
    window.addEventListener('resize',progress);
    reduced.addEventListener('change',progress);
    progress();
  }

  for (const card of document.querySelectorAll('.preview,.project,.skills article')) {
    const tilt = card.matches('.preview') ? 3.6 : 1.8;
    card.addEventListener('pointermove', event => {
      if (!enabled.matches || event.pointerType !== 'mouse') return;
      const box = card.getBoundingClientRect();
      const x = event.clientX - box.left, y = event.clientY - box.top;
      card.style.setProperty('--gx', x+'px');
      card.style.setProperty('--gy', y+'px');
      card.style.setProperty('--rx', (.5-y/box.height)*tilt+'deg');
      card.style.setProperty('--ry', (x/box.width-.5)*tilt+'deg');
      card.classList.add('tracking');
    });
    card.addEventListener('pointerleave', () => card.classList.remove('tracking'));
  }
})();

