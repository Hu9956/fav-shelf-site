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

// Local demo with product captures and illustrative sample saves.
const groups = {
  design: ['UIUX', 'UI/UX', 'blue'],
  ai: ['AI 技巧', 'AI tips', 'sand'],
  play: ['游戏开发', 'Game dev', 'mint'],
  motion: ['前端动效', 'Motion', 'lilac'],
  inspiration: ['灵感收集', 'Inspiration', 'rose'],
  dev: ['开发工具', 'Dev tools', 'sky']
};
const platforms = {
  x:['推特','X'], github:['GitHub','GitHub'], youtube:['YouTube','YouTube'],
  bilibili:['B 站','Bilibili'], xiaohongshu:['小红书','Xiaohongshu'],
  douyin:['抖音','Douyin'], reddit:['Reddit','Reddit'], web:['网页剪藏','Web']
};
const saves = [
  ['game','x','play','Nyxera','Okay wow, this came out WAY better than I pictured it!',true],
  ['skill','bilibili','ai','秋芝2046','像高手一样做自己的Skill！【小白教程】',true],
  ['lucide','github','dev','lucide-icons','lucide-icons/lucide · Open-source icons for the web',true],
  ['sunset','xiaohongshu','inspiration','海盐手记','把海边的落日做成一组配色，附色号'],
  ['easing','youtube','motion','Frame by Frame','The art of easing in UI animation'],
  ['keys','reddit','dev','r/MechanicalKeyboards','My first build with a split spacebar'],
  ['palette','x','dev','Lin Studio','做了个配色工具，按 ⌘K 搜颜色，回车复制色值'],
  ['coast','douyin','inspiration','阿岚画室','画一列开往海边的电车，从线稿到上色'],
  ['specimen','web','design','Type Notes','A field guide to pairing serif and sans serif fonts',true],
  ['booknotes','bilibili','ai','纸上实验室','用 AI 整理读书笔记，怎么保留自己的想法？'],
  ['paper','x','motion','Lee Black','Refining frosted paper. Frosting should be adaptive based on…'],
  ['talk','douyin','inspiration','Ting','用理智去判断情绪和焦虑。这是2026张朝阳跨年演讲里的这段完整原话'],
  ['shader','x','design','微言','我觉得 Figma Shader 是最该被重视和保护的功能之一',true],
  ['components','x','motion','Kevin','Released a lot of new components and variants to https://aicss.dev'],
  ['type','x','design','Kadir','Some of my favorite serif fonts.'],
  ['demo','x','play','Panthaa','Le type a développé un rêve de gosse mdr'],
  ['reading','x','dev','Kyan Yang','revolutionary reading format for the adhd'],
  ['wiki','x','dev','Leo','Anthropic 开源了一个叫 knowledge-wiki 的项目，专门解决一个常见痛点…',true],
  ['voice','x','ai','John Bai','I believe voice will continue to play a big role in how we work with agents.'],
  ['cards','x','inspiration','Paper Club','给朋友寄一张会动的电子贺卡']
].map(([id,platform,group,author,title,star=false])=>({id,platform,group,originalGroup:group,author,title,star}));

const translations = {
  skill:'Make your own AI skill, step by step',
  sunset:'A sunset palette with hex codes',
  palette:'Press ⌘K to find a color and copy its hex code',
  coast:'Drawing a seaside train, from sketch to color',
  booknotes:'Using AI for reading notes without losing your own ideas',
  talk:'Reasoning through anxiety and emotions',
  shader:'Why Figma Shader deserves a closer look',
  wiki:'A knowledge wiki for your research notes',
  cards:'Making an animated postcard for a friend'
};
function saveTitle(save) {
  return local(save.title,translations[save.id] || save.title);
}

const dialog = $('#viewer');
const views = $$('.views button');
const screenImage = $('.screen .focus img');
const zoom = $('.zoom');
let current = 1;
let preview = 0;
function imageSource(index) {
  const lang = root.dataset.lang;
  return 'assets/' + [
    'shelf-'+lang+'.webp',
    local('organize.webp','4-ask-ai-organize.jpg'),
    local('reader.webp','3-detail-translate-ai.jpg'),
    'backup-'+lang+'.webp'
  ][index];
}
function description(index) {
  return [
    local('跨平台筛选、文件夹与收藏卡片','Search and platform filters above saved posts'),
    local('AI 整理方案和标签预览','Review proposed folders and tags'),
    local('收藏详情、AI 翻译和摘要','A saved post with translation and AI summary'),
    local('同步与备份菜单','Sync and backup menu')
  ][index];
}
function setView(index) {
  current = index;
  $('.screen').dataset.view = index;
  $('.screen .backdrop').src = imageSource(0);
  views.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  screenImage.src = imageSource(index);
  screenImage.alt = description(index);
}

const keyword = $('#keyword');
const compact = matchMedia('(max-width:820px)');
compact.addEventListener('change', () => updateResults(true));
const results = $('.results');
const folders = $('.folders');
const more = $('.more');
const filters = $('.filters');
const overflow = $('.platforms');
const extra = $('.extra');
const summary = overflow.querySelector('summary');
let filter = 'all';
let group = '';
let expanded = false;
function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}
function thumbnail(id) {
  const img = make('img');
  img.src = 'assets/' + id + '.webp';
  img.alt = '';
  return img;
}
function icon(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use = document.createElementNS(svg.namespaceURI,'use');
  use.setAttribute('href','#'+id);
  svg.append(use);
  svg.setAttribute('aria-hidden','true');
  return svg;
}
const sources = Object.keys(platforms).map(id => {
  const button = make('button');
  button.dataset.filter = id;
  button.append(icon(id), make('span'));
  return button;
});
function fitFilters() {
  // Measure the actual translated labels. Keep each platform in exactly one place.
  const focused = document.activeElement;
  const primary = sources.slice(0,5);
  overflow.before(...primary);
  const end = filters.getBoundingClientRect().right - summary.getBoundingClientRect().width
    - parseFloat(getComputedStyle(filters).columnGap);
  const visible = primary.filter(button => button.getBoundingClientRect().right <= end + 0.5);
  extra.replaceChildren(...sources.slice(visible.length));
  $('.extra-count').textContent = '+' + extra.childElementCount;
  if (sources.includes(focused)) {
    (extra.contains(focused) && !overflow.open ? summary : focused).focus({preventScroll:true});
  }
}
new ResizeObserver(fitFilters).observe(filters);
for (const event of ['click','focusin']) {
  document.addEventListener(event, e => {
    if (!overflow.contains(e.target)) overflow.open = false;
  });
}
overflow.addEventListener('keydown', e => {
  if (e.key === 'Escape' && overflow.open) {
    overflow.open = false;
    summary.focus();
  }
});
function renderFolders() {
  folders.replaceChildren();
  for (const [key, [zh,en,tint]] of Object.entries(groups)) {
    const button = make('button','pocket '+tint);
    button.dataset.group = key;
    const pile = make('span','pile');
    const entries = saves.filter(s=>s.group===key);
    entries.slice(0,2).reverse().forEach(s=>pile.append(thumbnail(s.id)));
    const flap = make('span','flap');
    flap.append(make('strong','',local(zh,en)),make('small','',entries.length+local(' 项',' saves')));
    button.append(pile,flap);
    button.onclick = () => {
      group = group===key ? '' : key;
      filter = 'all';
      keyword.value = '';
      updateResults();
    };
    folders.append(button);
  }
}
// Match short Latin terms as words so “AI” doesn't match “pairing” or a domain.
function matcher(term) {
  const literal = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(/^[a-z]{1,2}$/i.test(term) ? '\\b'+literal+'\\b' : literal, 'i');
}
function highlight(element, patterns) {
  if (!patterns.length) return element;
  const text = element.textContent;
  const pattern = new RegExp(patterns.map(p=>p.source).join('|'), 'gi');
  let start = 0;
  element.replaceChildren();
  for (const match of text.matchAll(pattern)) {
    element.append(text.slice(start,match.index),make('mark','',match[0]));
    start = match.index + match[0].length;
  }
  element.append(text.slice(start));
  return element;
}
function card(save, patterns) {
  const button = make('button','save');
  button.setAttribute('aria-haspopup','dialog');
  const meta = make('span','source '+save.platform);
  const source = save.platform==='x' ? local('推特','X Post') : local(...platforms[save.platform]);
  meta.append(icon(save.platform),highlight(make('span','',source),patterns));
  if (save.star) {
    const star = icon('star');
    star.classList.add('gold');
    meta.append(star);
  }
  const title = highlight(make('strong','',saveTitle(save)), patterns);
  const byline = highlight(make('small','',save.author), patterns);
  button.append(thumbnail(save.id),meta,title,byline);
  const folderName = local(...groups[save.group]);
  if (patterns.some(term=>term.test(folderName))) {
    button.append(highlight(make('span','tag',folderName),patterns));
  } else if (save.tag) {
    button.append(highlight(make('span','tag','#'+local(...save.tag)),patterns));
  }
  button.title = local('预览扩展阅读界面','Preview the extension reader');
  button.onclick = () => openPreview(2);
  return button;
}
function updateResults(keepExpanded=false) {
  if (!keepExpanded) expanded=false;
  const terms = keyword.value.trim().split(/\s+/).filter(Boolean).map(matcher);
  const matches = saves.filter(s=>{
    if (group && s.group!==group) return false;
    if (filter==='star' ? !s.star : filter!=='all' && filter!==s.platform) return false;
    const text = [s.title,saveTitle(s),'@'+s.author,...platforms[s.platform],...groups[s.group].slice(0,2),
      s.platform==='bilibili' ? 'B站' : '', s.tag ? '#'+local(...s.tag) : ''].join(' ');
    return terms.every(term=>term.test(text));
  });
  $$('.filters button').forEach(b=>b.setAttribute('aria-pressed',String(!group && filter===b.dataset.filter)));
  $$('.pocket').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===group)));
  $('.count').textContent = matches.length;
  const filtered = filter!=='all' || group || keyword.value;
  const title = groups[group] || platforms[filter] || (filtered ? ['筛选结果','Results'] : ['全部收藏','All saves']);
  $('.toolbar h2 .zh').textContent = title[0];
  $('.toolbar h2 .en').textContent = title[1];
  const organized = saves.filter(s=>s.tag).length;
  if (organized && !filtered) matches.sort((a,b)=>Number(!!b.tag)-Number(!!a.tag));
  $('.organized').hidden = !organized;
  $('.organized span').textContent = local('已整理 '+organized+' 条示例收藏',organized+' sample saves organized');
  const limit = compact.matches ? 6 : 10;
  results.replaceChildren(...matches.slice(0,expanded ? saves.length : limit).map(s=>card(s,terms)));
  if (!matches.length) results.append(make('p','empty',local('没有找到匹配的示例收藏','No matching sample saves')));
  $('.reset').hidden = !filtered;
  more.hidden = matches.length<=limit;
  more.setAttribute('aria-expanded',String(expanded));
  more.textContent = expanded ? local('收起','Show fewer') : local('查看全部 '+matches.length+' 条示例','View all '+matches.length+' samples');
}
function render() {
  sources.forEach(button => {
    const id = button.dataset.filter;
    button.lastChild.textContent = id==='x' ? local('推特','Posts') : local(...platforms[id]);
    button.setAttribute('aria-label', id==='x' ? local('X 推特','X Posts') : button.lastChild.textContent);
  });
  fitFilters();
  renderFolders();
  updateResults(true);
}
function selectFilter(value) {
  filter=value;
  group='';
  if (value==='all') keyword.value='';
  updateResults();
}
filters.addEventListener('click', e => {
  const button = e.target.closest('[data-filter]');
  if (!button) return;
  if (extra.contains(button)) {
    overflow.open = false;
    summary.focus({preventScroll:true});
  }
  selectFilter(button.dataset.filter);
});
keyword.addEventListener('input',()=>updateResults());
$('.reset').onclick = () => { selectFilter('all'); keyword.focus({preventScroll:true}); };
more.onclick = () => {
  expanded=!expanded;
  updateResults(true);
  if (!expanded) $('#demo').scrollIntoView({block:'start'});
};
$('#folders').onclick = e => {
  folders.hidden=!folders.hidden;
  e.currentTarget.setAttribute('aria-pressed',String(!folders.hidden));
};
$('#layout').onclick = e => {
  const list = results.classList.toggle('list');
  e.currentTarget.setAttribute('aria-pressed',String(list));
  e.currentTarget.replaceChildren(icon(list?'grid':'list'));
};
$('#original').onclick = () => openPreview(0);
// Fixed suggestions keep the demo offline. Only the in-memory sample library changes.
const suggestions = [
  {group:'design', tag:['视觉参考','Visuals'], ids:['sunset','specimen','shader']},
  {group:'dev', tag:['效率工具','Tools'], ids:['lucide','components','palette']},
  {group:'motion', tag:['动效教程','Animation'], ids:['easing','paper']}
];
const sortDemo = $('#sortDemo');
const applyPlan = $('#applyPlan');
let planTimer;
function selectedSuggestions() {
  return suggestions.filter((_,i)=>$('#suggestions').children[i].querySelector('input').checked);
}
function updatePlanCount() {
  const count = selectedSuggestions().reduce((n,s)=>n+s.ids.length,0);
  applyPlan.disabled = count===0;
  applyPlan.textContent = local('整理 '+count+' 条', 'Organize '+count+' saves');
}
function showPlan() {
  $('#sortStatus').textContent = local('建议分成 3 组。勾选要应用的分组。','Choose which of the three groups to apply.');
  for (const {group,tag,ids} of suggestions) {
    const row = make('label','suggestion');
    const check = make('input');
    check.type = 'checkbox';
    const entries = ids.map(id=>saves.find(s=>s.id===id));
    check.checked = !saves.some(s=>s.tag) || !!entries[0].tag;
    const pile = make('span','samples');
    entries.slice(0,2).forEach(s=>pile.append(thumbnail(s.id)));
    const info = make('span','proposal');
    info.append(make('strong','',local(...groups[group])+' · '+ids.length),make('span','tag','#'+local(...tag)));
    info.append(make('small','',entries.map(s=>s.author).join(' · ')));
    row.append(check,pile,info);
    $('#suggestions').append(row);
  }
  updatePlanCount();
}
$('.ask').onclick = () => {
  $('#suggestions').replaceChildren();
  $('#sortStatus').textContent = local('正在按主题匹配文件夹…','Matching saves to folders…');
  applyPlan.disabled = true;
  applyPlan.textContent = local('生成方案中…','Preparing…');
  sortDemo.showModal();
  clearTimeout(planTimer);
  planTimer = setTimeout(showPlan, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 650);
};
$('#suggestions').onchange = updatePlanCount;
$('#closeSort').onclick = () => sortDemo.close();
sortDemo.onclose = () => { if (!sortDemo.open) clearTimeout(planTimer); };
sortDemo.onclick = e => { if (e.target===sortDemo) sortDemo.close(); };
function refreshDemo() {
  group='';
  filter='all';
  keyword.value='';
  folders.hidden=false;
  $('#folders').setAttribute('aria-pressed','true');
  renderFolders();
  updateResults();
}
function clearPlan() {
  for (const save of saves) {
    save.group=save.originalGroup;
    delete save.tag;
  }
}
applyPlan.onclick = () => {
  clearPlan();
  for (const {group,tag,ids} of selectedSuggestions()) {
    for (const save of saves.filter(s=>ids.includes(s.id))) {
      save.group=group;
      save.tag=tag;
    }
  }
  sortDemo.close();
  refreshDemo();
  $('#undoPlan').focus({preventScroll:true});
  $('.organized').scrollIntoView({block:'start'});
};
$('#undoPlan').onclick = () => {
  clearPlan();
  refreshDemo();
  $('.ask').focus({preventScroll:true});
};

$('.show-sync').onclick = () => openPreview(3);

// On small screens start at the relevant area of each full-size capture.
const focalPoints = [[.16,.22],[.50,.42],[.659,.34],[.847,.32]];
function setZoom(enlarged, [x,y] = focalPoints[preview]) {
  zoom.classList.toggle('enlarged', enlarged);
  zoom.setAttribute('aria-pressed', String(enlarged));
  $('#magnify').setAttribute('aria-pressed', String(enlarged));
  zoom.scrollLeft = enlarged ? zoom.scrollWidth * x - zoom.clientWidth / 2 : 0;
  zoom.scrollTop = enlarged ? zoom.scrollHeight * y - zoom.clientHeight / 2 : 0;
}
function openPreview(index) {
  preview = (index + views.length) % views.length;
  dialog.dataset.view = preview;
  $('#dialogTitle').textContent = preview === 2
    ? local('阅读界面实拍 · 翻译与摘要','Reader preview · Translation and summary')
    : views[preview].querySelector(local('.zh','.en')).textContent;
  const img = $('.zoom img');
  img.src = imageSource(preview);
  img.alt = description(preview);
  if (!dialog.open) dialog.showModal();
  setZoom(false);
  if (matchMedia('(max-width:700px)').matches && preview !== 1) {
    img.decode().then(() => {
      if (dialog.open && img.getAttribute('src')===imageSource(preview)) setZoom(true);
    }).catch(()=>{});
  }
}
views.forEach((button, i) => button.onclick = () => setView(i));
$('.screen').onclick = () => openPreview(current);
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

function syncLanguage() {
  $('.feedback').textContent = '';
  document.title = local('收藏书架 Fav Shelf — 散落的收藏，一搜就到', 'Fav Shelf — All your saves, one search');
  $$('[data-label]').forEach(el => el.setAttribute('aria-label', local(...el.dataset.label.split('|'))));
  keyword.placeholder = local('搜示例，试试 AI', 'Try “AI” or “Skill”');
  render();
  setView(current);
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
  setView(current);
};
dark.addEventListener('change', e => {
  if (!saved('favShelfSiteTheme')) {
    root.dataset.theme = e.matches ? 'dark' : 'light';
    setView(current);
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
