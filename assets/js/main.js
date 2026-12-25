/* Академия «Вопреки» — интерактив. Разметка готова заранее (см. src/render.js),
   здесь только поведение: меню, слайдеры, фильтры, модальные окна, форма. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const todayIdx = () => (new Date().getDay() + 6) % 7; // 0 = Пн

  /* ---------- шапка, «наверх», курсор ---------- */
  const hdr = $('#hdr'), totop = $('#totop');
  const onScroll = () => { hdr.classList.toggle('solid', scrollY > 40); totop.classList.toggle('show', scrollY > 900); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  totop.onclick = () => scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  // Курсор — теннисный мяч (только мышь; на тач-экранах его нет). Над ссылками и кнопками мяч увеличивается.
  const cursor = $('#cursor');
  if (cursor && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    addEventListener('pointermove', e => { cursor.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; cursor.classList.add('on'); }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => cursor.classList.remove('on'));
    document.addEventListener('pointerover', e => cursor.classList.toggle('big', !!e.target.closest('a,button,.dir,.card-ch,[data-coach],select,label')));
  }

  /* ---------- мобильное меню ---------- */
  const mnav = $('#mnav'), burger = $('#burger');
  const setMenu = open => { mnav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); document.body.classList.toggle('lock', open || !!$('.modal.open')); if (open) $('#mclose').focus(); };
  burger.onclick = () => setMenu(true);
  $('#mclose').onclick = () => { setMenu(false); burger.focus(); };
  $$('a', mnav).forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* ---------- появление блоков и счётчики ---------- */
  const count = el => {
    const to = +el.dataset.count; let s = null;
    const step = t => { s = s || t; const p = Math.min((t - s) / 1100, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    el.textContent = '0'; requestAnimationFrame(step);
  };
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in'); io.unobserve(e.target);
      $$('[data-count]', e.target).forEach(count);
    }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    $$('.rv').forEach(el => io.observe(el));
  } else $$('.rv').forEach(el => el.classList.add('in'));

  /* ---------- главный слайдер ---------- */
  const hero = $('#hero');
  if (hero) {
    const sl = $$('.slide', hero), pg = $$('.pager button', hero), DUR = 7000;
    let cur = 0, timer = null, paused = reduced, hovered = false;
    const pause = $('[data-pause]', hero);
    const schedule = () => {
      clearTimeout(timer);
      const stopped = paused || hovered || document.hidden || hero.contains(document.activeElement) || !!$('.modal.open') || mnav.classList.contains('open');
      hero.classList.toggle('paused', stopped);
      if (!stopped) timer = setTimeout(() => go(cur + 1), DUR);
    };
    document.documentElement.style.setProperty('--dur', DUR + 'ms');
    const go = n => {
      n = (n + sl.length) % sl.length;
      sl[cur].classList.remove('on'); sl[cur].setAttribute('aria-hidden', 'true'); sl[cur].inert = true;
      sl[n].classList.add('on'); sl[n].removeAttribute('aria-hidden'); sl[n].inert = false;
      pg.forEach((b, i) => { b.setAttribute('aria-current', i === n); b.classList.remove('on', 'done'); if (i < n) b.classList.add('done'); });
      void pg[n].offsetWidth; pg[n].classList.add('on');
      cur = n; schedule();
    };
    pg.forEach((b, i) => b.onclick = () => go(i));
    $('[data-prev]', hero).onclick = () => go(cur - 1);
    $('[data-next]', hero).onclick = () => go(cur + 1);
    let x0 = null;
    hero.addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive: true });
    hero.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1)); x0 = null; });
    const syncPause = () => { pause.setAttribute('aria-pressed', paused); pause.setAttribute('aria-label', paused ? 'Продолжить слайдер' : 'Приостановить слайдер'); pause.textContent = paused ? '▶' : 'Ⅱ'; schedule(); };
    pause.onclick = () => { paused = !paused; syncPause(); };
    hero.addEventListener('mouseenter', () => { hovered = true; schedule(); });
    hero.addEventListener('mouseleave', () => { hovered = false; schedule(); });
    hero.addEventListener('focusin', schedule);
    hero.addEventListener('focusout', () => setTimeout(schedule, 0));
    document.addEventListener('visibilitychange', schedule);
    new MutationObserver(schedule).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    syncPause();
  }

  /* ---------- главная: вкладки услуг ---------- */
  const svcBtns = $$('[data-svc]'), panes = $$('[data-pane]');
  if (svcBtns.length) {
    const set = i => {
      svcBtns.forEach((x, j) => { x.classList.toggle('on', j == i); x.setAttribute('aria-selected', j == i); x.tabIndex = j == i ? 0 : -1; });
      panes.forEach((x, j) => { x.classList.toggle('on', j == i); x.hidden = j != i; });
    };
    svcBtns.forEach((x, i) => {
      x.onclick = () => set(i);
      x.onkeydown = e => {
        const delta = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (!delta && e.key !== 'Home' && e.key !== 'End') return;
        e.preventDefault();
        const n = e.key === 'Home' ? 0 : e.key === 'End' ? svcBtns.length - 1 : (i + delta + svcBtns.length) % svcBtns.length;
        set(n); svcBtns[n].focus();
      };
    });
  }

  /* ---------- главная: лента чемпионов ---------- */
  const track = $('#track');
  if (track) {
    const bar = $('#cbar'), cn = $('#ccount'), cards = [...track.children], n = cards.length;
    const step = () => cards[0].offsetWidth + parseFloat(getComputedStyle(track).gap || 24);
    const upd = () => {
      const max = track.scrollWidth - track.clientWidth, p = max ? track.scrollLeft / max : 0, vis = track.clientWidth / track.scrollWidth;
      bar.style.width = vis * 100 + '%'; bar.style.left = p * (1 - vis) * 100 + '%';
      const i = Math.min(n, Math.round(track.scrollLeft / step()) + 1);
      cn.textContent = String(i).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
    };
    track.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
    const by = d => track.scrollBy({ left: d * step(), behavior: 'smooth' });
    $('#cprev').onclick = () => by(-1); $('#cnext').onclick = () => by(1);
    track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); by(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); by(-1); } });
    let down = false, sx, sl0, moved = false;
    track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl0 = track.scrollLeft; });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = true; track.classList.add('drag'); } track.scrollLeft = sl0 - dx; });
    addEventListener('pointerup', () => { if (!down) return; down = false; track.classList.remove('drag'); if (moved) track.scrollTo({ left: Math.round(track.scrollLeft / step()) * step(), behavior: 'smooth' }); });
  }

  /* ---------- «сегодня» в расписании и неделе турниров ---------- */
  const t = todayIdx();
  $$('.sch-d[data-day="' + t + '"]').forEach(d => { d.classList.add('today'); $('b', d).insertAdjacentHTML('beforeend', '<small>сегодня</small>'); });
  $$('.wd[data-day="' + t + '"]').forEach(d => d.classList.add('today'));

  /* ---------- ближайший турнир по паделу ---------- */
  const DAYSF = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  $$('[data-next-tournament]').forEach(box => {
    const T = box.dataset.days.split(',').map(Number), now = new Date();
    for (let i = 0; i < 8; i++) {
      const d = new Date(now); d.setDate(now.getDate() + i);
      const w = (d.getDay() + 6) % 7;
      if (!T.includes(w)) continue;
      const when = i === 0 ? 'сегодня' : i === 1 ? 'завтра' : `через ${i} ${i < 5 ? 'дня' : 'дней'}`;
      box.lastElementChild.innerHTML = `Ближайший турнир — <b>${when}</b><br><span style="font-weight:500;opacity:.7">${DAYSF[w]}, ${d.getDate()} ${MONTHS[d.getMonth()]}</span>`;
      break;
    }
  });

  /* ---------- фильтры: расписание по тренеру, новости по рубрике ---------- */
  const filterGroup = (group, apply) => {
    const btns = $$('.fbtn', group);
    btns.forEach(b => b.onclick = () => { btns.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); apply(b.dataset.f); });
  };
  const sch = $('#sch'), schF = $('[data-filter]');
  if (sch && schF) filterGroup(schF, f => {
    sch.classList.toggle('filtered', f !== '*');
    $$('.sch-d', sch).forEach(day => {
      let any = false;
      $$('.ev', day).forEach(ev => { const show = f === '*' || ev.dataset.coach === f || ev.dataset.coach === '*'; ev.hidden = !show; any = any || show; });
      $('.sch-empty', day).hidden = any;
    });
  });
  const nf = $('[data-nf]');
  if (nf) filterGroup(nf, f => $$('#nlist .nw').forEach(n => n.hidden = !(f === '*' || n.dataset.cat === f)));

  /* ---------- подменю раздела: подсветка текущего блока ---------- */
  const sub = $$('.subnav a[href^="#"]');
  // Явно прокручиваем документ: переход работает и при повторном выборе
  // того же якоря, и когда браузер оставил прокрутку во вложенном контейнере.
  sub.forEach(a => a.addEventListener('click', e => {
    const target = document.getElementById(a.hash.slice(1));
    if (!target || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const headerHeight = hdr.getBoundingClientRect().height;
    const navHeight = a.closest('.subnav').getBoundingClientRect().height;
    if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    window.scrollTo({ top: Math.max(0, scrollY + target.getBoundingClientRect().top - headerHeight - navHeight - 16), behavior: reduced ? 'instant' : 'smooth' });
  }));
  if (sub.length && 'IntersectionObserver' in window) {
    const so = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      sub.forEach(a => {
        const on = a.getAttribute('href') === '#' + e.target.id;
        a.classList.toggle('on', on);
        if (on) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
        // Двигаем только горизонтальную ленту подменю. scrollIntoView здесь нельзя:
        // он запускает прокрутку всей страницы и «перехватывает» колесо мыши.
        if (on) {
          const bar = a.parentElement, dx = a.getBoundingClientRect().left - bar.getBoundingClientRect().left;
          bar.scrollTo({ left: bar.scrollLeft + dx - (bar.clientWidth - a.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
        }
      });
    }), { rootMargin: '-45% 0px -50% 0px' });
    sub.forEach(a => { const el = document.getElementById(a.getAttribute('href').slice(1)); el && so.observe(el); });
  }

  /* ---------- модальные окна ---------- */
  const modal = $('#modal'), cm = $('#cmodal'), gv = $('#gallery-viewer');
  let lastFocus = null;
  const open = m => { lastFocus = document.activeElement; m.classList.add('open'); document.body.classList.add('lock'); setTimeout(() => ($('.x', m) || m).focus(), 50); };
  const close = m => { if (!m.classList.contains('open')) return; $$('.sel.open .sel-btn', m).forEach(b => b.click()); m.classList.remove('open'); if (!$('.modal.open')) document.body.classList.remove('lock'); lastFocus && lastFocus.focus && lastFocus.focus(); };

  const openBook = (v, request = '') => {
    const trigger = document.activeElement;
    const fromMenu = mnav.contains(trigger);
    close(cm);
    if (mnav.classList.contains('open')) setMenu(false);
    const f = $('.form', modal), s = $('select', f);
    const aliases = { 'Теннис': 'Большой теннис', 'Аренда': 'Аренда корта / поля' };
    s.value = aliases[v] || v || 'Помогите выбрать';
    if (s.selectedIndex < 0) s.selectedIndex = 0;
    s.dispatchEvent(new Event('change'));
    f.elements.request.value = request;
    const summary = $('[data-request-summary]', f);
    summary.textContent = request; summary.hidden = !request;
    $('.err', f).hidden = true; $('.mail-status', f).hidden = true;
    $$('.bad', f).forEach(x => { x.classList.remove('bad'); x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); });
    f.classList.remove('sent');
    open(modal);
    lastFocus = fromMenu ? burger : trigger.closest('#cmodal') ? lastFocus : trigger;
  };
  const openCoach = card => {
    $('.cm-slot', cm).replaceChildren($('template', card).content.cloneNode(true));
    open(cm);
    const sc = $('.cm-scroll', cm); if (sc) sc.scrollTop = 0;
  };
  let galleryItems = [];
  let galleryIndex = 0, galleryFocus = null;
  const showGalleryImage = () => {
    const source = galleryItems[galleryIndex]?.querySelector('img');
    if (!source) return;
    $('#gv-image').src = source.dataset.full || source.currentSrc || source.src;
    $('#gv-image').alt = source.alt;
    $('#gv-count').textContent = `${galleryIndex + 1} / ${galleryItems.length}`;
  };
  const openGallery = item => {
    const group = item.closest('[data-gallery], .gal');
    galleryItems = group ? $$('[data-gallery-item]', group) : [item];
    if (!galleryItems.length) return;
    galleryFocus = document.activeElement;
    galleryIndex = galleryItems.indexOf(item);
    showGalleryImage();
    gv.hidden = false;
    document.body.classList.add('lock');
    $('[data-gallery-close]', gv).focus();
  };
  const closeGallery = () => {
    if (gv.hidden) return;
    gv.hidden = true;
    if (!$('.modal.open') && !mnav.classList.contains('open')) document.body.classList.remove('lock');
    galleryFocus?.focus?.();
  };
  const moveGallery = direction => {
    galleryIndex = (galleryIndex + direction + galleryItems.length) % galleryItems.length;
    showGalleryImage();
  };

  document.addEventListener('click', e => {
    const galleryItem = e.target.closest('[data-gallery-item]');
    if (galleryItem) { openGallery(galleryItem); return; }
    if (e.target.closest('[data-gallery-close]') || e.target === gv) { closeGallery(); return; }
    if (e.target.closest('[data-gallery-prev]')) { moveGallery(-1); return; }
    if (e.target.closest('[data-gallery-next]')) { moveGallery(1); return; }
    const b = e.target.closest('[data-book]');
    if (b) { e.preventDefault(); openBook(b.dataset.book, b.dataset.request); return; }
    if (e.target.closest('[data-close]') || e.target === modal) { close(modal); return; }
    if (e.target.closest('[data-cclose]') || e.target === cm) { close(cm); return; }
    const co = e.target.closest('[data-coach]');
    if (co && co.classList.contains('co')) openCoach(co);
  });
  addEventListener('keydown', e => {
    if (!gv.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeGallery(); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); moveGallery(-1); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); moveGallery(1); return; }
    }
    // Escape сначала закрывает открытый выпадающий список, и только потом — окно
    if (e.key === 'Escape' && $('.sel.open')) { $('.sel.open .sel-btn').click(); return; }
    if (e.key === 'Escape') { close(modal); close(cm); if (mnav.classList.contains('open')) { setMenu(false); burger.focus(); } }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.co[data-coach]')) { e.preventDefault(); openCoach(e.target); }
    // удерживаем фокус внутри открытого окна
    if (e.key === 'Tab') {
      const m = !gv.hidden ? gv : $('.modal.open') || (mnav.classList.contains('open') ? mnav : null);
      if (!m) return;
      const f = $$('a[href],button:not([disabled]),input,select,textarea', m).filter(x => x.offsetParent !== null && x.tabIndex !== -1);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ---------- форма записи ---------- */
  const mask = inp => inp.addEventListener('input', () => {
    let d = inp.value.replace(/\D/g, '');
    if (!d) { inp.value = ''; return; }
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11); const p = d.slice(1);
    let o = '+7';
    if (p.length) o += ' (' + p.slice(0, 3);
    if (p.length >= 3) o += ')';
    if (p.length > 3) o += ' ' + p.slice(3, 6);
    if (p.length > 6) o += '-' + p.slice(6, 8);
    if (p.length > 8) o += '-' + p.slice(8, 10);
    inp.value = o;
  });

  /* ---------- выпадающий список в фирменном стиле (поверх нативного select) ---------- */
  let selN = 0;
  const enhanceSelect = s => {
    const id = 'sel' + (++selN);
    const wrap = document.createElement('div'); wrap.className = 'sel';
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'inp sel-btn'; btn.id = id + '-b';
    btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
    const lbl = document.querySelector(`label[for="${s.id}"]`);
    if (lbl) btn.setAttribute('aria-labelledby', (lbl.id ||= id + '-l') + ' ' + id + '-b');
    btn.innerHTML = '<span></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    const list = document.createElement('ul');
    list.className = 'sel-list'; list.id = id + '-list'; list.setAttribute('role', 'listbox'); list.tabIndex = -1; list.hidden = true;
    if (lbl) list.setAttribute('aria-labelledby', lbl.id);
    btn.setAttribute('aria-controls', list.id);
    [...s.options].forEach((o, i) => {
      const li = document.createElement('li'); li.id = `${id}-o${i}`; li.setAttribute('role', 'option'); li.textContent = o.text; li.dataset.i = i;
      list.append(li);
    });
    s.after(wrap); wrap.append(s, btn, list);
    s.classList.add('sel-native'); s.tabIndex = -1; s.setAttribute('aria-hidden', 'true');
    const opts = [...list.children];
    let act = 0;
    const sync = () => {
      $('span', btn).textContent = s.options[s.selectedIndex]?.text || '';
      opts.forEach((li, i) => li.setAttribute('aria-selected', i === s.selectedIndex));
    };
    const mark = i => { act = (i + opts.length) % opts.length; opts.forEach((li, j) => li.classList.toggle('act', j === act)); list.setAttribute('aria-activedescendant', opts[act].id); opts[act].scrollIntoView({ block: 'nearest' }); };
    const open = () => { list.hidden = false; wrap.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); mark(s.selectedIndex); list.focus({ preventScroll: true }); };
    const close = (focus = true) => { if (list.hidden) return; list.hidden = true; wrap.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus(); };
    const pick = i => { s.selectedIndex = i; s.dispatchEvent(new Event('change', { bubbles: true })); close(); };
    btn.addEventListener('click', () => list.hidden ? open() : close());
    btn.addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); } });
    list.addEventListener('click', e => { const li = e.target.closest('li'); if (li) pick(+li.dataset.i); });
    list.addEventListener('mousemove', e => { const li = e.target.closest('li'); if (li && +li.dataset.i !== act) mark(+li.dataset.i); });
    list.addEventListener('keydown', e => {
      const k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); mark(act + (k === 'ArrowDown' ? 1 : -1)); }
      else if (k === 'Home' || k === 'End') { e.preventDefault(); mark(k === 'Home' ? 0 : opts.length - 1); }
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); pick(act); }
      else if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (k === 'Tab') close(false);
      else if (k.length === 1) { const n = opts.findIndex((li, j) => j > act && li.textContent.toLowerCase().startsWith(k.toLowerCase())); const m = n > -1 ? n : opts.findIndex(li => li.textContent.toLowerCase().startsWith(k.toLowerCase())); if (m > -1) mark(m); }
    });
    document.addEventListener('pointerdown', e => { if (!wrap.contains(e.target)) close(false); });
    s.addEventListener('change', sync);
    s.form?.addEventListener('reset', () => setTimeout(sync));
    sync();
  };
  $$('select.inp').forEach(enhanceSelect);

  /* ---------- cookie-баннер и Яндекс.Метрика (только после согласия) ---------- */
  const KEY = 'vopreki-cookie', banner = $('#cookie');
  const metrikaId = +($('script[data-metrika]')?.dataset.metrika || 0);
  const store = { get() { try { return localStorage.getItem(KEY); } catch { return null; } }, set(v) { try { localStorage.setItem(KEY, v); } catch {} } };
  const loadMetrika = () => {
    if (!metrikaId || window.ym) return;
    (function (m, e, t, r, i, k, a) { m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); }; m[i].l = 1 * new Date(); k = e.createElement(t); a = e.getElementsByTagName(t)[0]; k.async = 1; k.src = r; a.parentNode.insertBefore(k, a); })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(metrikaId, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true, ecommerce: 'dataLayer' });
  };
  // Цели Метрики (тип «JavaScript-событие»): lead, form_open, phone_click, whatsapp_click, telegram_click, email_click
  const goal = name => { if (window.ym && metrikaId) window.ym(metrikaId, 'reachGoal', name); };
  document.addEventListener('click', e => {
    const href = e.target.closest('a[href]')?.href || '';
    if (href.startsWith('tel:')) goal('phone_click');
    else if (href.startsWith('mailto:')) goal('email_click');
    else if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) goal('whatsapp_click');
    else if (/^https:\/\/t\.me\//.test(href)) goal('telegram_click');
    if (e.target.closest('[data-book]')) goal('form_open');
  }, true);
  const choice = store.get();
  if (choice === 'all') loadMetrika();
  else if (!choice && banner) banner.hidden = false;
  $$('[data-cookie]').forEach(b => b.onclick = () => {
    store.set(b.dataset.cookie); banner.hidden = true;
    if (b.dataset.cookie === 'all') loadMetrika();
  });

  $$('[data-form]').forEach(f => {
    const phone = f.elements.phone, err = $('.err', f), btn = $('button[type=submit]', f);
    mask(phone);
    // возраст ребёнка спрашиваем только там, где есть детские занятия
    const age = $('[data-age]', f), kids = ['Помогите выбрать', 'Падел', 'Футбол', 'Большой теннис', 'Плавание', 'Функциональный зал'];
    const syncAge = () => { age.hidden = !kids.includes(f.elements.dir.value); if (age.hidden) f.elements.age.value = ''; };
    f.elements.dir.addEventListener('change', syncAge); syncAge();
    f.elements.dir.addEventListener('change', () => {
      f.elements.request.value = '';
      $('[data-request-summary]', f).hidden = true;
      $('.mail-status', f).hidden = true;
    });
    const fail = (msg, el) => { err.textContent = msg; err.hidden = false; if (el) { el.classList.add('bad'); el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', err.id); el.focus(); } return false; };
    const validate = () => {
      $$('.bad', f).forEach(x => { x.classList.remove('bad'); x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); }); err.hidden = true;
      if (f.elements.name.value.trim().length < 2) return fail('Укажите имя', f.elements.name);
      if (phone.value.replace(/\D/g, '').length !== 11) return fail('Введите номер телефона полностью', phone);
      if (!f.elements.consent.checked) return fail('Нужно согласие на обработку персональных данных', f.elements.consent);
      return true;
    };
    f.addEventListener('submit', async e => {
      e.preventDefault();
      if (!validate()) return;
      const data = { dir: f.elements.dir.value, request: f.elements.request.value, name: f.elements.name.value.trim(), phone: phone.value, age: f.elements.age.value.trim() };
      const done = () => {
        f.classList.add('sent'); f.reset(); f.elements.dir.dispatchEvent(new Event('change'));
        goal('lead');
      };
      // боты заполняют скрытое поле — делаем вид, что всё отправилось
      if (f.elements.company_website.value) return done();
      const message = [`Направление: ${data.dir}`, data.request && `Запрос: ${data.request}`, `Имя: ${data.name}`, `Телефон: ${data.phone}`, data.age && `Возраст ребёнка: ${data.age}`].filter(Boolean).join('\n');
      // Ключ Приёмной: на тестовых адресах *.devnuts.ru — test, на боевом домене — prod
      const key = /(^|\.)devnuts\.ru$|^localhost$|^127\./.test(location.hostname) ? f.dataset.keyTest : f.dataset.keyProd;
      const label = btn.innerHTML; btn.disabled = true; btn.textContent = 'Отправляем…';
      try {
        if (!f.dataset.api || !key) throw new Error('не задан ключ Приёмной');
        const body = new FormData();
        body.append('site', key);
        // заявки по паделу — отдельная форма Приёмной: копия уходит тренеру в Telegram
        body.append('form', /падел/i.test(`${data.dir} ${data.request}`) ? f.dataset.formPadel : f.dataset.formKey);
        body.append('page', location.href);
        body.append('company_website', '');
        body.append('name', data.name);
        body.append('phone', data.phone);
        body.append('direction', data.dir);
        if (data.request) body.append('request', data.request);
        if (data.age) body.append('child_age', data.age);
        body.append('message', message);
        const r = await fetch(f.dataset.api, { method: 'POST', body, signal: AbortSignal.timeout(15000) });
        const answer = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(answer.error || `HTTP ${r.status}`);
        done();
      } catch (e) {
        console.warn('Заявка не ушла в Приёмную:', e);
        // Запасной путь — WhatsApp администратора с готовым текстом
        const href = `${f.dataset.wa}?text=${encodeURIComponent('Здравствуйте! Заявка с сайта академии «Вопреки».\n' + message)}`;
        const status = $('.mail-status', f);
        status.textContent = 'Не получилось отправить заявку с сайта. ';
        const link = document.createElement('a'); link.href = href; link.target = '_blank'; link.rel = 'noopener'; link.textContent = 'Отправьте её в WhatsApp';
        status.append(link, ' — текст уже готов, — или позвоните по номеру выше.');
        status.hidden = false;
      } finally { btn.disabled = false; btn.innerHTML = label; }
    });
  });
})();
