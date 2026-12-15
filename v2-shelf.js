'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const local = (zh, en) => root.dataset.lang === 'zh' ? zh : en;
const remember = (key, value) => {
  try { localStorage.setItem(key, value); } catch { /* Private browsing */ }
};

const menu = $('#navigation');
const mast = $('.mast');
const sections = $$('#navigation a').map(link => ({link, target: $(link.hash)}));
let currentLink;
function positionMarker() {
  if (!currentLink) return;
  const link = currentLink.getBoundingClientRect();
  if (!link.width) return; // Collapsed mobile menu
  menu.style.setProperty('--marker-x', (link.left - menu.getBoundingClientRect().left) + 'px');
  menu.style.setProperty('--marker-width', link.width + 'px');
}
new ResizeObserver(positionMarker).observe(menu);

let mastProgress = 0;
function updateNavigation() {
  const cutoff = Math.max(100, Math.min(220, innerHeight * .3));
  // The last section can be too short to reach the top of a tall viewport.
  const atEnd = scrollY + innerHeight >= root.scrollHeight - 1;
  const active = atEnd ? sections.at(-1) : sections.findLast(({target}) =>
    target.getBoundingClientRect().top <= cutoff);
  const progress = Math.min(1, Math.max(0, scrollY / 100));
  if (progress !== mastProgress) {
    mastProgress = progress;
    mast.style.setProperty('--mast-progress', progress);
  }
  if (currentLink === active?.link) return;
  currentLink?.removeAttribute('aria-current');
  currentLink = active?.link;
  currentLink?.setAttribute('aria-current', 'location');
  positionMarker();
}
window.addEventListener('scroll', updateNavigation, {passive:true});
window.addEventListener('resize', updateNavigation);
new ResizeObserver(updateNavigation).observe($('main'));

function showMenu(open) {
  menu.classList.toggle('open', open);
  $('#menuToggle').setAttribute('aria-expanded', String(open));
}
$('#menuToggle').onclick = e => {
  const open = !menu.classList.contains('open');
  showMenu(open);
  if (open && !e.detail) menu.querySelector('a').focus();
};
menu.addEventListener('focusout', e => {
  if (!menu.contains(e.relatedTarget) && e.relatedTarget !== $('#menuToggle')) showMenu(false);
});
document.addEventListener('click', e => {
  if (!e.target.closest('#menuToggle')) showMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) {
    showMenu(false);
    $('#menuToggle').focus();
  }
});

const dialog = $('#viewer');
const zoom = $('.zoom');
const shots = $$('.capture [data-shot]');
const focalPoints = {
  all: [.18,.24], sync: [.85,.38], backup: [.85,.55], folder: [.48,.50],
  ai: [.84,.52], 'detail-summary-example': [.73,.42]
};
let preview = 0;
function setZoom(enlarged, [x,y] = focalPoints[shots[preview].dataset.shot]) {
  zoom.classList.toggle('enlarged', enlarged);
  zoom.setAttribute('aria-pressed', String(enlarged));
  $('#magnify').setAttribute('aria-pressed', String(enlarged));
  zoom.scrollLeft = enlarged ? zoom.scrollWidth * x - zoom.clientWidth / 2 : 0;
  zoom.scrollTop = enlarged ? zoom.scrollHeight * y - zoom.clientHeight / 2 : 0;
}
function openPreview(index, focus) {
  preview = (index + shots.length) % shots.length;
  const source = shots[preview].querySelector('img');
  const img = $('.zoom img');
  img.alt = source.alt;
  img.src = source.src;
  $('#dialogTitle').textContent = source.alt;
  if (!dialog.open) dialog.showModal();
  setZoom(false);
  if (innerWidth <= 700) {
    img.decode().then(() => {
      if (dialog.open && shots[preview].contains(source)) setZoom(true, focalPoints[focus]);
    }).catch(() => {});
  }
}
$$('[data-shot]').forEach(button => {
  button.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    openPreview(shots.findIndex(shot => shot.dataset.shot === button.dataset.shot), button.dataset.focus);
  };
});
$('#close').onclick = () => dialog.close();
$('#magnify').onclick = () => setZoom(!zoom.classList.contains('enlarged'));
$('#prev').onclick = () => openPreview(preview - 1);
$('#next').onclick = () => openPreview(preview + 1);
dialog.addEventListener('keydown', e => {
  if (zoom.classList.contains('enlarged') && e.target === zoom) return;
  if (e.key === 'ArrowLeft') openPreview(preview - 1);
  if (e.key === 'ArrowRight') openPreview(preview + 1);
});
dialog.onclick = e => {
  if (e.target === dialog) dialog.close();
};
zoom.onclick = e => {
  const rect = zoom.firstElementChild.getBoundingClientRect();
  const point = e.detail ? [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height] : undefined;
  setZoom(!zoom.classList.contains('enlarged'), point);
};
zoom.onkeydown = e => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    zoom.click();
  }
};

// Only the journey page has light and dark recordings for both languages.
const themedMedia = root.hasAttribute('data-themed-media');
function mediaPath(name, extension = 'png') {
  const directory = themedMedia ? root.dataset.theme + '/' : '';
  return 'assets/v2/' + directory + name + '-' + root.dataset.lang + '.' + extension;
}
function syncShots() {
  shots.forEach(shot => {
    const img = shot.querySelector('img');
    img.alt = local(...img.dataset.alt.split('|'));
    img.src = shot.href = mediaPath(shot.dataset.shot);
  });
  if (dialog.open) {
    const source = shots[preview].querySelector('img');
    $('.zoom img').src = source.src;
    $('.zoom img').alt = $('#dialogTitle').textContent = source.alt;
  }
}
if (themedMedia) {
  new MutationObserver(syncShots).observe(root,{attributes:true,attributeFilter:['data-theme']});
}

function syncLanguage() {
  $('.feedback').textContent = '';
  document.title = local('收藏书架 Fav Shelf — 所有收藏，一个书架', 'Fav Shelf — All your saves, one shelf');
  $$('[data-label]').forEach(el => el.setAttribute('aria-label', local(...el.dataset.label.split('|'))));
  syncShots();
  remember('favShelfSiteLang', root.dataset.lang);
}
syncLanguage();
$('#langToggle').onclick = () => {
  root.dataset.lang = local('en', 'zh');
  root.lang = local('zh-CN', 'en');
  syncLanguage();
  if (query && location.protocol!=='file:') {
    const url = new URL(location.href);
    url.searchParams.set('lang', root.dataset.lang);
    history.replaceState(null, '', url);
  }
};
$('#themeToggle').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  remember('favShelfSiteTheme', root.dataset.theme);
};
dark.addEventListener('change', e => {
  if (!saved('favShelfSiteTheme')) {
    root.dataset.theme = e.matches ? 'dark' : 'light';
  }
});

let clearMessage;
async function copy(button) {
  const value = button.dataset.copy;
  const status = $('.feedback');
  try {
    await navigator.clipboard.writeText(value);
    status.textContent = local('已复制 ', 'Copied ') + value;
  } catch {
    const code = button.querySelector('code') || button.parentElement.querySelector('code');
    if (!code) {
      window.prompt(local('复制官网链接，在电脑上打开','Copy this link and open it on your computer'),value);
      return;
    }
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = local('已选中，请手动复制', 'Text selected. Copy it manually.');
  }
  clearTimeout(clearMessage);
  clearMessage = setTimeout(() => status.textContent = '', 2500);
}
$$('.copy-site').forEach(button => {
  button.dataset.copy = $('link[rel=canonical]').href;
});
$$('[data-copy]').forEach(button => button.onclick = () => copy(button));


// Keep the cards in the document's native scroll plane. Only their fade
// and a small sideways drift depend on scroll progress.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const lead = $('.lead');
const scenes = $$('.folder-shot .photo, .reading .photo');
let distance, previousY, ranges;

function followScroll() {
  updateMotion(false);
}

function updateMotion(reset) {
  const y = Math.max(0, scrollY);
  const gather = Math.min(1, y / distance);
  if (reset || gather < 1 || previousY < distance) {
    lead.style.setProperty('--gather', gather);
  }
  for (const {scene, start, rewind, bottom} of ranges) {
    // Separate thresholds prevent repeated starts near the boundary.
    // A jump past the picture should land on the static end frame.
    const skip = reset || y >= bottom;
    scene.classList.toggle('instant', skip);
    if (y >= start) scene.classList.add('revealed');
    else if (skip || y <= rewind) scene.classList.remove('revealed');
  }
  previousY = y;
}

function measureMotion() {
  if (reducedMotion.matches) return;
  distance = lead.offsetHeight;
  const available = Math.max(1, innerHeight - mast.offsetHeight);
  ranges = scenes.map(scene => {
    const rect = scene.getBoundingClientRect();
    const top = rect.top + scrollY;
    const visibleHeight = Math.min(rect.height, available);
    return {scene, start:top - innerHeight + visibleHeight * .4,
      rewind:top - innerHeight + visibleHeight * .22, bottom:top + rect.height};
  });
  updateMotion(true);
}

function syncMotion() {
  if (reducedMotion.matches) {
    window.removeEventListener('scroll', followScroll);
    lead.style.removeProperty('--gather');
    scenes.forEach(scene => scene.classList.remove('instant','revealed'));
  } else {
    measureMotion();
    window.addEventListener('scroll', followScroll, {passive:true});
  }
}
const motionLayout = new ResizeObserver(measureMotion);
[lead, ...scenes, $('main')].forEach(el => motionLayout.observe(el));
window.addEventListener('resize', measureMotion);
window.addEventListener('pageshow', measureMotion);
reducedMotion.addEventListener('change', syncMotion);
syncMotion();
