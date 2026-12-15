(() => {
  const stage = $('.journey-stage');
  const scatter = $('.scatter');
  const copy = $('.opening-copy');
  const title = $('.opening-copy em');
  const cue = $('.journey-cue');
  const anchor = $('.arrival-anchor');
  const destination = $('.destination');
  const image = destination.querySelector('img');
  const photo = image.closest('.photo');
  const original = [...scatter.children];
  const overview = sections.find(section => section.link.hash === '#demo');
  const motion = matchMedia('(prefers-reduced-motion:no-preference) and (min-height:620px)');
  const mix = (a,b,t) => a + (b-a)*t;
  const smooth = t => t*t*(3-2*t);
  const segment = (t,a,b) => smooth(Math.min(1,Math.max(0,(t-a)/(b-a))));
  let tiles = [], run, progress = 0, frame = 0, previousTime = 0;
  let enabled = false, narrow, titleTravel, imageHeight, closeUp, centerX, centerY;

  // Use the actual eight cover crops from the same image that resolves at the end.
  const covers = [
    [33,310], [382,310], [731,310], [1080,310],
    [33,674], [382,674], [731,674], [1080,674]
  ];
  function build() {
    const samples = original.filter(el => el.matches('.sample'));
    const labels = [samples[2],null,samples[3],samples[0],null,null,null,samples[1]];
    scatter.replaceChildren(...original.filter(el => el.matches('i')));
    tiles = covers.map(([x,y],i) => {
      const card = document.createElement('div');
      card.className = labels[i] ? 'sample' : 'sample arriving';
      const art = document.createElement('span');
      art.className = 'tile-art';
      art.style.backgroundPosition = (100*x/(1440-327))+'% '+(100*y/(950-179))+'%';
      card.append(art);
      if (labels[i]) {
        const info = document.createElement('span');
        info.className = 'tile-label';
        for (const child of labels[i].querySelectorAll(':scope > div, :scope > strong')) {
          info.append(child.cloneNode(true));
        }
        card.append(info);
      }
      scatter.append(card);
      return {card,art,x,y,extra:!labels[i]};
    });
  }

  function draw(p) {
    progress = p;
    const exit = segment(p,.14,.345);
    const lift = segment(p,.295,.535);
    const zoom = 1 + closeUp*(1-segment(p,.64,.95));
    title.style.opacity = narrow ? 1 : 1-segment(p,.335,.465);
    title.style.transform = 'translateY('+((titleTravel - (zoom-1)*imageHeight/2)*lift)+'px) scale('+(1-.39*lift)+')';
    copy.style.setProperty('--fade',1-exit);
    copy.style.setProperty('--lift',(-12*exit)+'px');
    const hint = 1-segment(p,.015,.16);
    cue.style.opacity = hint;
    copy.inert = exit >= .65;
    cue.inert = hint < .35;

    // Reveal the real toolbar and folders before the grid. Keep the covers
    // masked until the floating crops have reached their matching positions.
    const frameAlpha = segment(p,.35,.57);
    const grid = segment(p,.74,.93);
    destination.inert = p < .95;
    destination.style.opacity = frameAlpha;
    destination.style.setProperty('--grid',grid);
    photo.style.transform = zoom === 1 ? '' : 'scale('+zoom+')';
    image.style.opacity = segment(p,narrow ? .49 : .445,.605);
    image.style.maskImage = grid === 1 ? '' :
      'linear-gradient(black 28%,rgba(0,0,0,'+grid+') 32.5%)';
    stage.style.setProperty('--sky-alpha',1-.88*segment(p,.31,.96));
    stage.style.setProperty('--sky-scale',1+.18*segment(p,0,.84));
    scatter.style.setProperty('--icon-alpha',1-segment(p,.10,.29));
    scatter.style.setProperty('--label-alpha',1-segment(p,.18,.36));
    scatter.style.setProperty('--depth',.34*segment(p,.17,.38)*(1-grid));
    for (const tile of tiles) {
      const {card,extra,delay,sx,sy,tx,ty,scale,angle,bow} = tile;
      const t = segment(p,extra ? .43+delay : .21+delay,.69+delay);
      const arc = 4*t*(1-t);
      // Give the heading room to pass between the top two covers on phones.
      const upper = tile === tiles[0] || tile === tiles[3];
      let horizontal = t;
      if (tile === tiles[2]) horizontal = segment(p,.31,.62);
      if (narrow && upper) horizontal = segment(p,.21+delay,.54+delay);
      const x = mix(sx,centerX+(tx-centerX)*zoom,horizontal);
      const y = mix(sy,centerY+(ty-centerY)*zoom,tile === tiles[2] ? segment(p,.40,.73) : t) + bow*arc;
      const size = mix(scale,zoom,t) + (extra ? 0 : .08*arc);
      card.style.transform = 'translate3d('+x+'px,'+y+'px,0) rotate('+angle*(1-t)+'deg) scale('+size+') translate(-50%,-50%)';
      card.style.opacity = (extra ? segment(p,.45+delay,.66+delay) : 1)*(1-segment(p,.91,.97));
    }
  }

  // Keep the resolved shelf pinned for the final 28% of the native scroll distance.
  const arrival = .72;
  function target() { return Math.min(1,Math.max(0,scrollY/(run*arrival))); }
  function advance(now) {
    const end = target();
    const elapsed = previousTime ? now-previousTime : 16;
    previousTime = now;
    // Reduce follow lag on large scroll steps and settle by the pinned section.
    const lag = Math.abs(end-progress);
    const response = mix(54,20,segment(lag,.04,.22));
    const follow = 1-Math.exp(-elapsed/response);
    const catchUp = end > progress ? segment(end,.78,1) : 0;
    const next = mix(progress,end,mix(follow,1,catchUp));
    if (Math.abs(next-end)<.0004 || scrollY>run+40) {
      draw(end);
      previousTime = frame = 0;
    } else {
      draw(next);
      frame = requestAnimationFrame(advance);
    }
  }
  function scroll() {
    if (!enabled || target()===progress) return;
    if (target()===1) {
      cancelAnimationFrame(frame);
      frame = previousTime = 0;
      draw(1);
    } else if (!frame) frame = requestAnimationFrame(advance);
  }
  function layout() {
    const small = innerWidth<=820;
    narrow = small;
    const active = motion.matches && !(small && innerHeight<690);
    if (enabled!==active) {
      enabled = active;
      root.classList.toggle('journey',active);
      destination.id = active ? '' : 'demo';
      anchor.id = active ? 'demo' : '';
      overview.target = active ? anchor : destination;
      if (active) build();
      else {
        cancelAnimationFrame(frame);
        frame = previousTime = 0;
        scatter.replaceChildren(...original);
        photo.style.removeProperty('transform');
        image.style.removeProperty('mask-image');
        image.style.removeProperty('opacity');
        for (const el of [copy,title,cue,destination,scatter,stage]) {
          el.inert = false;
          el.removeAttribute('style');
        }
      }
    }
    if (!active) return;
    run = Math.round(Math.min(innerHeight*1.12,1120)*(small ? .78 : 1)*1.15);
    root.style.setProperty('--run',run+'px');
    const box = scatter.getBoundingClientRect();
    photo.style.removeProperty('transform');
    const rect = image.getBoundingClientRect();
    imageHeight = rect.height;
    centerX = rect.left-box.left+rect.width/2;
    centerY = rect.top-box.top+rect.height/2;
    closeUp = small ? Math.min(.4,Math.max(0,(innerHeight-282)/rect.height-1)) : 0;
    const unit = rect.width/1440;
    const w = box.width, h = box.height;
    const cardWidth = small ? Math.min(w*.285,158,h*.18) : Math.min(w*.155,244,h*.32);
    const goal = small ? rect.top-box.top-50 : rect.top-box.top+rect.height*.145;
    titleTravel = goal - copy.offsetTop - title.offsetTop - title.offsetHeight/2;
    const side = small ? .255 : .16;
    const edge = small ? Math.min(h*.15,(h-copy.offsetHeight)/4)-9 : h*.225;
    const origins = {
      0:[side*w,edge,-10], 3:[(1-side)*w,edge*.95,10],
      2:[(side+(w<975?-.022:.025))*w,h-edge-42,8], 7:[((w<975?1.02:.99)-side)*w,h-edge-36,-8]
    };
    for (const [i,tile] of tiles.entries()) {
      const {card,art,x,y,extra} = tile;
      const tx = rect.left-box.left+(x+163.5)*unit;
      const ty = rect.top-box.top+(y+89.5)*unit;
      const [sx,sy,angle] = origins[i] || [tx+(tx-w/2)*.035,ty+(i<4?-1:1)*Math.min(h*.11,rect.height*(small ? .09 : .21)),i%2?5:-6];
      Object.assign(tile,{sx,sy,angle,tx,ty,scale:extra ? .62 : cardWidth/(327*unit),
        delay:[0,.03,.025,.02,.045,.01,.07,0][i],bow:i===2?h*.022:i===3?-h*.045:0});
      art.style.backgroundImage = 'url("'+image.src+'")';
      card.style.setProperty('--tile-width',327*unit+'px');
      card.style.setProperty('--tile-height',179*unit+'px');
    }
    draw(target());
  }
  window.addEventListener('scroll',scroll,{passive:true});
  window.addEventListener('resize',layout);
  window.addEventListener('pageshow',layout);
  motion.addEventListener('change',layout);
  new MutationObserver(layout).observe(image,{attributes:true,attributeFilter:['src']});
  const observer = new ResizeObserver(layout);
  [copy,image].forEach(el=>observer.observe(el));
  layout();
  if (enabled && location.hash==='#demo') anchor.scrollIntoView({behavior:'instant'});
})();

(() => {
  const film = $('#organization-film');
  const toggle = $('.film-toggle');
  const error = $('.film-error');
  function showCover(replay) {
    const restoreFocus = document.activeElement === film;
    film.hidden = true;
    toggle.hidden = false;
    toggle.classList.toggle('replay',replay);
    toggle.setAttribute('aria-label',replay ? local('重播整理实录','Replay demo') : local('播放整理实录','Watch demo'));
    if (restoreFocus) toggle.focus({preventScroll:true});
  }
  showCover(false);
  function resetFilm() {
    film.pause();
    film.removeAttribute('src');
    film.load();
    error.textContent = '';
    showCover(false);
  }
  toggle.addEventListener('click',async () => {
    // Show the whole recording, including its controls, when playback starts.
    const bounds = toggle.getBoundingClientRect();
    if (bounds.top < mast.offsetHeight || bounds.bottom > innerHeight) {
      toggle.scrollIntoView({block:'center',behavior:reducedMotion.matches ? 'instant' : 'smooth'});
    }
    if (film.ended) film.currentTime = 0;
    error.textContent = '';
    if (!film.hasAttribute('src')) film.src = mediaPath('organize','mp4');
    try {
      await film.play();
    } catch (e) {
      if (e.name === 'AbortError') return;
      resetFilm();
      error.textContent = local('实录暂时无法播放，可查看原图。','Video unavailable. Open the full image instead.');
    }
  });
  film.addEventListener('playing',()=>{
    const moveFocus = document.activeElement === toggle;
    film.hidden = false;
    toggle.hidden = true;
    if (moveFocus) film.focus({preventScroll:true});
  });
  film.addEventListener('ended',()=>showCover(true));
  $('.organization a').addEventListener('click',()=>film.pause());
  new MutationObserver(changes=>{
    if (changes.some(change=>change.attributeName==='data-lang') || film.hidden) {
      resetFilm();
      return;
    }
    // Keep the same moment in the real recording when changing appearance.
    const time = film.currentTime;
    const playing = !film.paused;
    film.src = mediaPath('organize','mp4');
    film.load();
    film.currentTime = time;
    if (playing) film.play().catch(e=>{
      if (e.name !== 'AbortError') resetFilm();
    });
  }).observe(root,{attributes:true,attributeFilter:['data-lang','data-theme']});
  new IntersectionObserver(([entry])=>{
    if (!entry.isIntersecting && !document.fullscreenElement) film.pause();
  }).observe($('.organization'));
})();

(() => {
  function syncLinks() {
    const lang = root.dataset.lang;
    const install = new URL($('link[rel=canonical]').href);
    install.searchParams.set('lang',lang);
    install.hash = 'install';
    $$('.copy-site').forEach(button=>button.dataset.copy = install.href);
    $('.policy').href = 'privacy.html?from=journey&lang=' + lang;
    $('meta[name=description]').content = local(
      '收藏书架把 7 个平台的收藏和网页放在一起，按主题整理，保存在本地。支持 Chrome 和 Edge。',
      'Gather saves from seven platforms and the web. Organize them by topic in one local library for Chrome and Edge.'
    );
  }
  syncLinks();
  new MutationObserver(syncLinks).observe(root,{attributes:true,attributeFilter:['data-lang']});
  // Expand before anchor navigation, including repeat clicks on the same hash.
  function openGuide(hash) {
    if (hash === '#offline' || hash === '#offline-update') $(hash).open = true;
  }
  window.addEventListener('hashchange',()=>openGuide(location.hash));
  $$('.offline, .update-help').forEach(link=>link.addEventListener('click',()=>openGuide(link.hash)));
  openGuide(location.hash);
})();

(() => {
  const key = $('.source-key');
  if (key.getBoundingClientRect().top >= innerHeight && 'IntersectionObserver' in window) {
    key.classList.add('waiting');
    const observer = new IntersectionObserver(([entry])=>{
      if (!entry.isIntersecting) return;
      key.classList.remove('waiting');
      observer.disconnect();
    },{threshold:.15});
    observer.observe(key);
  }
})();

(() => {
  const reading = $('#reading');
  const strip = $('.sunset-strip');
  if (!('IntersectionObserver' in window) || strip.getBoundingClientRect().top < innerHeight) return;
  reading.classList.add('waiting');
  const observer = new IntersectionObserver(([entry])=>{
    if (!entry.isIntersecting) return;
    reading.classList.remove('waiting');
    observer.disconnect();
  },{rootMargin:'0px 0px -80px 0px'});
  observer.observe(strip);
})();
