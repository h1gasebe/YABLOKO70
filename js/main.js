/* ==========================================================================
   YABLOKO70 — main behaviour.
   - Boots the single WebGL scene (dynamic import so a CDN failure degrades
     to the static fallback instead of killing the page).
   - Drives the cinematic story: natural document scroll → normalised
     progress (GSAP ScrollTrigger scrub when available, vanilla rAF
     otherwise) → camera rig + chapter crossfades. Fully reversible.
   - Header state, chapter rail, mobile menu, reveals, counters,
     portfolio filter, lead form (mailto composition — see docs).
   Reduced motion: no pin/scrub; chapters stack in normal flow.
   ========================================================================== */

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasGsap = Boolean(window.gsap && window.ScrollTrigger);
const enhanced = !reducedMotion;

/* Chapter crossfade windows over story progress (mirror of the 3D rig). */
const WINDOWS = [
  { fadeIn: null, fadeOut: [0.13, 0.20] },
  { fadeIn: [0.20, 0.28], fadeOut: [0.38, 0.46] },
  { fadeIn: [0.46, 0.54], fadeOut: [0.63, 0.70] },
  { fadeIn: [0.70, 0.77], fadeOut: [0.84, 0.90] },
  { fadeIn: [0.90, 0.97], fadeOut: null },
];
const CHAPTER_NAMES = ['Главная', 'Услуги', 'Преимущества', 'Портфолио', 'Контакты'];
/* Mirrors bgBlendAt() in apple-scene.js (kept in sync; ranges: light →
   dark → light → dark final). */
function bgBlendAtLocal(p) {
  const keys = [[0, 0], [0.3, 0], [0.4, 1], [0.58, 1], [0.68, 0], [0.84, 0], [0.94, 1], [1, 1]];
  for (let i = 1; i < keys.length; i++) {
    if (p <= keys[i][0]) {
      const [p1, v1] = keys[i - 1], [p2, v2] = keys[i];
      const t = smooth((p - p1) / Math.max(1e-6, p2 - p1));
      return v1 + (v2 - v1) * t;
    }
  }
  return 1;
}

document.body.classList.remove('no-js');
if (enhanced) document.body.classList.add('is-enhanced');

const story = $('#story');
const layers = $$('.scene-layer', story);
const railButtons = $$('.story-rail button');
const header = $('#site-header');
let sceneApi = null;
let currentChapter = -1;
let storyIsDark = false;

function layerState(win, p) {
  let opacity = 1;
  let ty = 0;
  if (win.fadeIn) {
    const t = smooth((p - win.fadeIn[0]) / (win.fadeIn[1] - win.fadeIn[0]));
    opacity *= t;
    ty += (1 - t) * 26;
  }
  if (win.fadeOut) {
    const t = smooth((p - win.fadeOut[0]) / (win.fadeOut[1] - win.fadeOut[0]));
    opacity *= 1 - t;
    ty -= t * 26;
  }
  return { opacity: clamp01(opacity), ty };
}

function applyProgress(p) {
  p = clamp01(p);
  if (sceneApi) sceneApi.setProgress(p);

  let bestChapter = 0, bestOpacity = -1;
  layers.forEach((layer, i) => {
    const { opacity, ty } = layerState(WINDOWS[i], p);
    layer.style.opacity = opacity.toFixed(3);
    layer.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
    const active = opacity > 0.02;
    layer.classList.toggle('is-active', active);
    if (layer.inert !== !active) layer.inert = !active;
    if (opacity > bestOpacity) { bestOpacity = opacity; bestChapter = i; }
  });

  const dark = bgBlendAtLocal(p) > 0.5;
  if (dark !== storyIsDark) {
    storyIsDark = dark;
    story.dataset.theme = dark ? 'dark' : 'light';
  }
  updateHeaderDark();
  if (bestChapter !== currentChapter) {
    currentChapter = bestChapter;
    railButtons.forEach((b, i) => {
      b.classList.toggle('is-active', i === bestChapter);
      if (i === bestChapter) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    const live = $('#chapter-live');
    if (live) live.textContent = `Глава: ${CHAPTER_NAMES[bestChapter]}`;
    updateNavActive(bestChapter);
  }
}

function storyProgressFromScroll() {
  const rect = story.getBoundingClientRect();
  const total = Math.max(1, story.offsetHeight - window.innerHeight);
  return clamp01(-rect.top / total);
}

function gotoProgress(p) {
  const total = Math.max(0, story.offsetHeight - window.innerHeight);
  const top = story.getBoundingClientRect().top + window.scrollY + p * total;
  window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
}

/* ── Header ──────────────────────────────────────────────────────────── */
function updateHeaderDark() {
  const rect = story.getBoundingClientRect();
  const inStory = rect.top < window.innerHeight * 0.7 && rect.bottom > window.innerHeight * 0.3;
  header.classList.toggle('is-on-dark', inStory && storyIsDark);
}
function updateHeaderScrolled() {
  header.classList.toggle('is-scrolled', window.scrollY > 24);
  updateHeaderDark();
}

function updateNavActive(chapter) {
  const map = { 1: '#services', 2: '#advantages' };
  $$('.main-nav a').forEach((a) => {
    const href = a.getAttribute('href');
    a.classList.toggle('is-active', map[chapter] === href);
  });
}

/* ── Boot WebGL scene ────────────────────────────────────────────────── */
async function bootScene() {
  try {
    const mod = await import('./apple-scene.js');
    sceneApi = await mod.createAppleScene($('#stage'), {
      onStage: null,
      onFallback: (err) => {
        console.warn('[yabloko70] 3D fallback engaged:', err && err.message);
        story.classList.add('is-fallback');
        $('#stage')?.classList.remove('is-ready');
      },
    });
    if (!sceneApi) return;
    applyProgress(storyProgressFromScroll());
  } catch (err) {
    console.warn('[yabloko70] 3D module unavailable, static fallback:', err && err.message);
    story.classList.add('is-fallback');
  }
}

/* ── Scroll engine ───────────────────────────────────────────────────── */
function startStoryEngine() {
  if (!enhanced) {
    applyProgress(0);
    return;
  }
  if (hasGsap) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    const proxy = { p: 0 };
    window.gsap.to(proxy, {
      p: 1, ease: 'none',
      scrollTrigger: {
        trigger: story, start: 'top top', end: 'bottom bottom',
        scrub: 0.4, anticipatePin: 0,
        onUpdate: (self) => applyProgress(self.progress),
      },
    });
    window.addEventListener('load', () => window.ScrollTrigger.refresh());
  } else {
    /* Vanilla fallback: same progress contract via rAF scroll reads. */
    let ticking = false;
    const loop = () => {
      applyProgress(storyProgressFromScroll());
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(loop); }
    }, { passive: true });
    applyProgress(storyProgressFromScroll());
  }
}

/* ── Chapter navigation ──────────────────────────────────────────────── */
$$('[data-goto-progress]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    closeMobileMenu();
    gotoProgress(parseFloat(el.dataset.gotoProgress));
  });
});
railButtons.forEach((b) => {
  b.addEventListener('click', () => gotoProgress(parseFloat(b.dataset.gotoProgress)));
});

/* ── Mobile menu ─────────────────────────────────────────────────────── */
const burger = $('#burger');
const mobileMenu = $('#mobile-menu');
function closeMobileMenu() {
  if (!mobileMenu || mobileMenu.hidden) return;
  mobileMenu.hidden = true;
  burger.setAttribute('aria-expanded', 'false');
  burger.setAttribute('aria-label', 'Открыть меню');
  document.body.style.overflow = '';
}
burger?.addEventListener('click', () => {
  const open = mobileMenu.hidden;
  mobileMenu.hidden = !open;
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) mobileMenu.querySelector('a')?.focus();
  else burger.focus();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeMobileMenu(); burger?.focus(); }
});

/* ── Scroll-driven header + resize sync ──────────────────────────────── */
let headerTicking = false;
window.addEventListener('scroll', () => {
  if (!headerTicking) {
    headerTicking = true;
    requestAnimationFrame(() => { updateHeaderScrolled(); headerTicking = false; });
  }
}, { passive: true });
window.addEventListener('resize', () => { updateHeaderScrolled(); });
updateHeaderScrolled();

/* ── Reveals & counters ──────────────────────────────────────────────── */
if ('IntersectionObserver' in window) {
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); revealIO.unobserve(en.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach((el) => revealIO.observe(el));
} else {
  $$('.reveal').forEach((el) => el.classList.add('is-in'));
}

if (!reducedMotion && 'IntersectionObserver' in window) {
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      countIO.unobserve(en.target);
      const target = parseInt(en.target.dataset.count, 10);
      const start = performance.now(), dur = 900;
      const step = (now) => {
        const t = clamp01((now - start) / dur);
        en.target.textContent = String(Math.round(target * (1 - Math.pow(1 - t, 3))));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.5 });
  $$('[data-count]').forEach((el) => countIO.observe(el));
}

/* ── Portfolio filter ────────────────────────────────────────────────── */
const filterBtns = $$('.filter-btn');
const cards = $$('.project-card');
const emptyState = $('#portfolio-empty');
filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterBtns.forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    const f = btn.dataset.filter;
    let visible = 0;
    cards.forEach((card) => {
      const show = f === 'all' || card.dataset.cat === f;
      card.hidden = !show;
      if (show) visible++;
    });
    if (emptyState) emptyState.hidden = visible > 0;
  });
});

/* ── Lead form ─────────────────────────────────────────────────────────
   The production site posts to its own AJAX endpoints; in this static
   build the form composes a real e-mail to the agency address instead of
   faking a send. Subjects match the original form intents.            */
const form = $('#lead-form');
const INTENTS = {
  ad: { title: 'Заказать рекламу', subject: 'Заказать рекламу', sub: 'Оставьте заявку, наш специалист свяжется с Вами' },
  call: { title: 'Заказать звонок', subject: 'Заказать звонок', sub: 'Оставьте заявку, наш специалист свяжется с Вами' },
  question: { title: 'Задать вопрос', subject: 'Задать вопрос', sub: 'У вас есть вопросы? Свяжитесь с нами!' },
  marketing: { title: 'Усилить маркетинг', subject: 'Усилить маркетинг', sub: 'Оставьте заявку, наш специалист свяжется с Вами' },
  review: { title: 'Оставить отзыв', subject: 'Оставить отзыв', sub: 'Здесь Вы можете оставить отзыв о нас' },
};
function applyIntent(value) {
  const intent = INTENTS[value] || INTENTS.ad;
  $('#form-title').textContent = intent.title;
  $('#form-sub').textContent = intent.sub;
  $('#form-submit').textContent = intent.title;
  const req = value !== 'review';
  const phone = $('#f-phone');
  phone.required = req;
  phone.closest('.field').querySelector('label').innerHTML = req
    ? 'Телефон <span aria-hidden="true">*</span>' : 'Телефон';
}
$('#f-intent')?.addEventListener('change', (e) => applyIntent(e.target.value));
$$('[data-intent-link]').forEach((a) => {
  a.addEventListener('click', () => {
    const sel = $('#f-intent');
    if (sel) { sel.value = a.dataset.intentLink; applyIntent(sel.value); }
  });
});
form?.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('#f-name').value.trim();
  const phone = $('#f-phone');
  const message = $('#f-message').value.trim();
  const intent = INTENTS[$('#f-intent').value] || INTENTS.ad;
  const digits = phone.value.replace(/\D/g, '');
  const phoneError = $('#phone-error');
  if (phone.required && digits.length < 10) {
    phone.setAttribute('aria-invalid', 'true');
    phoneError.hidden = false;
    phone.focus();
    return;
  }
  phone.removeAttribute('aria-invalid');
  phoneError.hidden = true;
  const subject = `${intent.subject} — сайт yabloko70.ru${name ? ` (${name})` : ''}`;
  const body = [
    `Тема: ${intent.subject}`,
    name ? `Имя: ${name}` : null,
    phone.value.trim() ? `Телефон: ${phone.value.trim()}` : null,
    message ? `\nСообщение:\n${message}` : null,
  ].filter(Boolean).join('\n');
  const note = $('#form-note');
  note.textContent = 'Открываем ваш почтовый клиент с готовым письмом. Отправьте его — и специалист агентства свяжется с вами.';
  note.classList.add('is-sent');
  window.location.href = `mailto:yabloko816@mail.ru?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});

/* ── Misc ────────────────────────────────────────────────────────────── */
const yearEl = $('#year');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

/* Active nav for below-story sections. */
if ('IntersectionObserver' in window) {
  const sectionIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      $$('.main-nav a').forEach((a) => {
        a.classList.toggle('is-active', a.getAttribute('href') === `#${en.target.id}`);
      });
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  ['portfolio', 'clients', 'reviews', 'contact'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) sectionIO.observe(el);
  });
}

bootScene().then(startStoryEngine);
