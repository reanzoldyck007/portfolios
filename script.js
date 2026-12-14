const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

$('#year').textContent = new Date().getFullYear();

// Hero intro plays once the page has painted
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('loaded')));

// Nav border, hide-on-scroll-down, progress bar, timeline draw: one rAF-throttled scroll handler
const nav = $('#nav'), progress = $('#progress'), cv = $('.cv');
let lastY = 0, ticking = false;
function onScroll() {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  nav.classList.toggle('scrolled', y > 10);
  nav.classList.toggle('hide', y > lastY && y > 400 && !links.classList.contains('open'));
  progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  const r = cv.getBoundingClientRect();
  cv.style.setProperty('--drawn', Math.min(1, Math.max(0, (innerHeight * .75 - r.top) / r.height)));
  lastY = y; ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

// Scroll reveals, staggered within each grid
$$('.card-grid, .video-grid, .cv, .facts').forEach(g => [...g.children].forEach((c, i) => c.style.setProperty('--i', i % 4)));
const reveal = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
}), { rootMargin: '0px 0px -10% 0px' });
$$('[data-reveal]').forEach(el => reveal.observe(el));

// Count-up stats
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const counter = new IntersectionObserver(entries => entries.forEach(e => {
  if (!e.isIntersecting) return;
  counter.unobserve(e.target);
  const el = e.target, end = +el.dataset.count, suffix = el.textContent.replace(/\d+/, '');
  if (reduce) return;
  const t0 = performance.now();
  (function step(t) {
    const p = Math.min(1, (t - t0) / 1400);
    el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix;
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}), { threshold: .6 });
$$('[data-count]').forEach(el => counter.observe(el));
const toggle = $('#nav-toggle'), links = $('#nav-links');
toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', links.classList.toggle('open')));
$$('a', links).forEach(a => a.addEventListener('click', () => links.classList.remove('open')));

// Highlight the nav link of the section in view
const navMap = new Map($$('a[href^="#"]:not(.btn)', links).map(a => [a.getAttribute('href').slice(1), a]));
const spy = new IntersectionObserver(entries => entries.forEach(e => {
  navMap.get(e.target.id)?.classList.toggle('active', e.isIntersecting);
}), { rootMargin: '-45% 0px -50% 0px' });
$$('main section[id]').forEach(s => spy.observe(s));

// Project filters + "show all" (only the first 4 matches show until expanded)
const LIMIT = 4;
const moreBtn = $('#projects-toggle');
let filter = 'all', expanded = false;
function renderProjects() {
  const matches = $$('.project').filter(c => filter === 'all' || c.dataset.category.split(',').includes(filter));
  $$('.project').forEach(c => { c.hidden = !matches.includes(c) || (!expanded && matches.indexOf(c) >= LIMIT); });
  moreBtn.hidden = matches.length <= LIMIT;
  moreBtn.textContent = expanded ? 'Show fewer' : `Show all ${matches.length} projects`;
  moreBtn.setAttribute('aria-expanded', expanded);
}
$$('.filter').forEach(btn => btn.addEventListener('click', () => {
  $$('.filter').forEach(b => { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', b === btn); });
  filter = btn.dataset.filter;
  expanded = false;
  renderProjects();
}));
moreBtn.addEventListener('click', () => {
  expanded = !expanded;
  renderProjects();
  if (!expanded) $('#projects').scrollIntoView({ behavior: 'smooth' });
});
renderProjects();

// Copy email to clipboard
const copyBtn = $('#copy-email');
copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copyBtn.dataset.email);
    copyBtn.textContent = 'Copied';
  } catch { copyBtn.textContent = 'Copy failed'; }
  $('#copy-status').textContent = copyBtn.textContent;
  setTimeout(() => { copyBtn.textContent = 'Copy'; }, 2000);
});

// Modals: close on button or backdrop click
$$('.modal').forEach(m => m.addEventListener('click', e => {
  if (e.target === m || e.target.closest('.modal-close')) m.close();
}));

// Keyboard access for clickable cards
$$('.card').forEach(c => {
  c.tabIndex = 0;
  c.setAttribute('role', 'button');
  c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } });
});

// Project modal
const pm = $('#project-modal');
$$('.project').forEach(card => card.addEventListener('click', () => {
  const img = $('img', card);
  $('#pm-img').src = img.src;
  $('#pm-img').alt = img.alt;
  $('#pm-title').textContent = $('h3', card).textContent;
  $('#pm-desc').textContent = $('p', card).textContent;
  $('#pm-meta').textContent = $('.meta', card).textContent;
  const link = card.dataset.link;
  $('#pm-link').href = link;
  $('#pm-link').textContent = link.includes('github.com') ? 'View on GitHub' : 'Visit site';
  pm.showModal();
}));

// Video modal: plays the card's GitHub-hosted video, stops on close
const vm = $('#video-modal'), video = $('#vm-video');
$$('.video-card').forEach(card => card.addEventListener('click', () => {
  video.src = card.dataset.video;
  vm.classList.toggle('landscape', card.dataset.shape === 'landscape');
  $('#vm-title').textContent = $('h3', card).textContent;
  vm.showModal();
  video.play().catch(() => {}); // autoplay may be blocked; controls are visible
}));
vm.addEventListener('close', () => { video.pause(); video.removeAttribute('src'); video.load(); });

// Videos: first 4 show until expanded
const videoCards = $$('.video-card'), videoBtn = $('#videos-toggle');
let videosExpanded = false;
function renderVideos() {
  videoCards.forEach((c, i) => { c.hidden = !videosExpanded && i >= LIMIT; });
  videoBtn.hidden = videoCards.length <= LIMIT;
  videoBtn.textContent = videosExpanded ? 'Show fewer' : `Show all ${videoCards.length} videos`;
  videoBtn.setAttribute('aria-expanded', videosExpanded);
}
videoBtn.addEventListener('click', () => {
  videosExpanded = !videosExpanded;
  renderVideos();
  if (!videosExpanded) $('#video').scrollIntoView({ behavior: 'smooth' });
});
renderVideos();
