const root = document.body.dataset.root;
const mainPage = root + 'portfolio.html';
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`;
const email = 'l19935440124@163.com';

document.querySelector('.header').innerHTML = `
  <a class="brand" href="${root}index.html" aria-label="李丹阳，返回开场">
    <img src="${root}assets/mark.svg" alt="">李丹阳 <span>Danyang Li</span>
  </a>
  <nav id="navigation" aria-label="主导航">
    <a href="${mainPage}#about">个人经历</a>
    <a href="${mainPage}#work">精选项目</a>
    <a href="${mainPage}#skills">个人优势</a>
  </nav>
  <a class="button contact-link" href="${document.querySelector('footer') ? '' : mainPage}#contact">联系我 ${icon('ArrowUpRight')}</a>
  <button class="menu" aria-label="菜单" aria-expanded="false" aria-controls="navigation">${icon('Menu')}${icon('X')}</button>`;

const menu = document.querySelector('.menu');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  document.querySelector('nav').classList.toggle('open', open);
}
document.addEventListener('click', event => {
  setMenu(menu.contains(event.target) && menu.getAttribute('aria-expanded') === 'false');
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const footer = document.querySelector('footer');
if (footer) {
  footer.innerHTML = `
    <section class="contact panel">
      <div>
        <div class="eyebrow">CONTACT</div>
        <h2>联系我</h2>
        <p>欢迎交流 AI 产品与实习机会。</p>
      </div>
      <div class="methods">
        <div><a href="mailto:${email}">${icon('Mail')}${email}</a>
          <button class="copy" aria-label="复制邮箱" title="复制邮箱">${icon('Copy')}</button>
        </div>
        <div><a href="tel:+8619935440124">${icon('Phone')}199 3544 0124</a></div>
        <span role="status"></span>
      </div>
    </section>
    <div class="credit">© 2026 李丹阳 <a href="#top">回到顶部 ${icon('ArrowUp')}</a></div>`;
  const button = footer.querySelector('.copy');
  const status = footer.querySelector('[role=status]');
  let reset;
  button.onclick = async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(email);
      status.textContent = '邮箱已复制';
      button.innerHTML = icon('Check');
    } catch {
      const range = document.createRange();
      range.selectNodeContents(footer.querySelector('a'));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = '邮箱已选中，请手动复制';
    }
    reset = setTimeout(() => {
      status.textContent = '';
      button.innerHTML = icon('Copy');
    }, 2400);
  };
}

document.querySelectorAll('[data-icon]').forEach(node => {
  node.outerHTML = icon(node.dataset.icon);
});

const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.remove('waiting');
    reveal.unobserve(entry.target);
  }
});
document.querySelectorAll('[data-reveal]').forEach(item => {
  if (item.getBoundingClientRect().top >= innerHeight) {
    item.classList.add('waiting');
    reveal.observe(item);
  }
});
