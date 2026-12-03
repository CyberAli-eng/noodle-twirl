// DOM side of the story: chapter panels, nav theme, rail/dots/progress and the menu drawer.
const CHAPTERS = Object.freeze(['hero', 'ballet', 'plate']);

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function createUI() {
  const body = document.body;
  const panels = {
    hero: $('.panel--hero'),
    ballet: $('.panel--ballet'),
    plate: $('.panel--plate'),
  };
  const dots = $$('.dots li');
  const railNum = $('.rail__num');
  const railLabel = $('.rail__label b');
  const progress = $('.progress span');
  const bg = $('.stage__bg');

  // stagger each masked line inside a panel
  Object.values(panels).forEach((panel) => {
    $$('.reveal > span', panel).forEach((span, i) => span.style.setProperty('--d', `${0.12 + i * 0.09}s`));
  });

  let current = null;
  let theme = null;

  function setChapter(chapter) {
    if (chapter === current) return;
    current = chapter;
    body.dataset.chapter = chapter;
    const index = CHAPTERS.indexOf(chapter);
    Object.entries(panels).forEach(([key, el]) => el.classList.toggle('is-active', key === chapter));
    dots.forEach((d, i) => d.classList.toggle('is-on', i === index));
    const num = String(index + 1).padStart(2, '0');
    railNum.textContent = num;
    railLabel.textContent = num;
  }

  function setTheme(next) {
    if (next === theme) return;
    theme = next;
    body.dataset.theme = next;
  }

  /** Per-frame sync with the scroll drivers. */
  function update(d, bgColor) {
    setChapter(d.chapter);
    setTheme(d.bg > 0.45 ? 'dark' : 'light');
    bg.style.backgroundColor = bgColor;
    progress.style.setProperty('--p', (0.15 + d.p * 0.85).toFixed(3));
  }

  setupDrawer(body);
  return { update };
}

function setupDrawer(body) {
  const burger = $('.burger');
  const drawer = $('#drawer');
  const setOpen = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    body.classList.toggle('drawer-open', open);
    if (open) {
      drawer.hidden = false;
      requestAnimationFrame(() => drawer.classList.add('is-open'));
    } else {
      drawer.classList.remove('is-open');
      setTimeout(() => { if (!drawer.classList.contains('is-open')) drawer.hidden = true; }, 700);
    }
  };
  burger.addEventListener('click', () => setOpen(burger.getAttribute('aria-expanded') !== 'true'));
  drawer.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
}
