/* Chronicle page: counts, category filter, jump links, scroll-spy, expand all.
   The page is complete without this file; it only adds behaviour. */
(function () {
  var root = document.querySelector('.cr');
  if (!root) return;

  var all = function (sel, el) { return Array.prototype.slice.call((el || root).querySelectorAll(sel)); };
  var NAMES = { mun: 'MUN', debate: 'Debate', train: 'Training', ext: 'External' };
  var cards = all('.cr-card');
  var years = all('.cr-year');
  var folds = all('.cr-fold');
  var buttons = all('[data-filter]');
  var links = all('.cr-years a');
  var yearRow = root.querySelector('.cr-years');
  var control = document.getElementById('cr-control');
  var status = document.getElementById('cr-status');
  var expand = document.getElementById('cr-expand');
  var noneRows = all('.cr-none');

  function entries(n) { return n + (n === 1 ? ' entry' : ' entries'); }
  function shown(el) { return !el.hidden; }

  /* ---------- counts, taken from the cards on the page ---------- */
  root.querySelector('[data-count="entries"]').textContent = cards.length;
  root.querySelector('[data-count="years"]').textContent = years.filter(function (y) {
    return y.querySelector('.cr-card');
  }).length;

  /* ---------- filter ---------- */
  var current = 'all';
  function setFilter(cat) {
    current = cat;
    var match = function (c) { return cat === 'all' || c === cat; };
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === cat)); });
    cards.forEach(function (c) { c.hidden = !match(c.dataset.category); });
    years.forEach(function (y) {
      var n = all('.cr-card', y).filter(shown).length;
      y.hidden = n === 0;
      y.querySelector('[data-year-count]').textContent = entries(n);
      all('.cr-cats [data-swatch]', y).forEach(function (s) { s.hidden = !match(s.dataset.swatch); });
      all('.cr-titles [data-cat]', y).forEach(function (s) { s.hidden = !match(s.dataset.cat); });
    });
    noneRows.forEach(function (r) { r.hidden = cat !== 'all'; });
    var total = cards.filter(shown).length;
    if (status) status.textContent = cat === 'all'
      ? 'Showing all ' + entries(total)
      : 'Showing ' + total + ' ' + NAMES[cat] + (total === 1 ? ' entry' : ' entries');
    spy();
  }
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var before = control ? control.getBoundingClientRect().top : Infinity;
      setFilter(b.dataset.filter);
      /* keep the reader at the start of the results when the bar is stuck */
      if (before <= navHeight() + 1) {
        var top = control.parentNode.getBoundingClientRect().top + window.scrollY - navHeight();
        window.scrollTo({ top: top, behavior: 'instant' });
      }
    });
  });

  /* ---------- jump links ---------- */
  function navHeight() {
    var inner = document.querySelector('.site-nav-inner');
    return inner ? Math.round(inner.getBoundingClientRect().height) + 1 : 0;
  }
  function jumpTo(id) {
    var target = document.getElementById(id);
    if (!target) return false;
    var year = target.closest('.cr-year');
    var card = target.closest('.cr-card');
    if (year.hidden || (card && card.hidden)) setFilter('all');
    if (year.tagName === 'DETAILS') year.open = true;
    (card || year).scrollIntoView({ block: 'start' });
    (card ? card.querySelector('h3') : target).focus({ preventScroll: true });
    return true;
  }
  all('a[data-jump]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      var id = a.getAttribute('href').slice(1);
      if (!jumpTo(id)) return;
      e.preventDefault();
      history.replaceState(null, '', '#' + id);
    });
  });

  /* ---------- which year is in view ---------- */
  function setActive(year) {
    links.forEach(function (a) {
      if (a.dataset.year !== year) { a.removeAttribute('aria-current'); return; }
      if (a.getAttribute('aria-current')) return;
      a.setAttribute('aria-current', 'true');
      /* keep it visible in the scrolling row without moving the page */
      if (yearRow) yearRow.scrollLeft = a.offsetLeft - (yearRow.clientWidth - a.offsetWidth) / 2;
    });
  }
  var observer;
  function spy() {
    if (!('IntersectionObserver' in window)) return;
    if (observer) observer.disconnect();
    /* a 2px line just under the control bar */
    var line = navHeight() + (control ? Math.round(control.offsetHeight) : 0) + 24;
    var below = Math.max(0, document.documentElement.clientHeight - line - 2);
    observer = new IntersectionObserver(function (list) {
      list.forEach(function (en) { if (en.isIntersecting) setActive(en.target.dataset.year); });
    }, { rootMargin: -line + 'px 0px ' + -below + 'px 0px' });
    years.filter(shown).forEach(function (y) { observer.observe(y); });
  }
  function measure() {
    document.body.style.setProperty('--nav-h', navHeight() + 'px');
    document.body.style.setProperty('--bar-h', (control ? control.offsetHeight : 0) + 'px');
    spy();
  }

  /* ---------- expand all ---------- */
  function syncExpand() {
    var open = folds.every(function (d) { return d.open; });
    expand.textContent = open ? 'Collapse all' : 'Expand all';
    expand.setAttribute('aria-expanded', String(open));
  }
  if (expand) {
    expand.hidden = false;
    expand.addEventListener('click', function () {
      var open = expand.getAttribute('aria-expanded') !== 'true';
      folds.forEach(function (d) { d.open = open; });
      syncExpand();
    });
    folds.forEach(function (d) { d.addEventListener('toggle', syncExpand); });
  }

  if (links.length) setActive(links[0].dataset.year);
  function start() {
    measure();
    window.addEventListener('resize', measure);
    if (control && 'ResizeObserver' in window) new ResizeObserver(measure).observe(control);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    if (location.hash.length > 1) {
      var t = document.getElementById(location.hash.slice(1));
      if (t && t.closest('.cr-year')) jumpTo(t.id);
    }
  }
  /* nav.js inserts the nav on DOMContentLoaded; measure after it */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
