/* =====================================================================
   MOBIUS+ Insights - shared behaviour for every blog page (blog/*.html)
   ---------------------------------------------------------------------
   Plain JavaScript, no libraries, nothing loaded from outside the site.
   Load it once per page:  <script src="../assets/js/blog.js" defer></script>

   Every feature looks for its own markup and does nothing if that markup
   is missing, so the same file serves the listing page and every article.

     1. Header: shadow on scroll, mobile menu
     2. Footer: policy PDF links, "Back to top"
     3. Article: reading progress bar               (needs [data-article])
     4. Article: "On this page" table of contents    (needs [data-toc])
     5. Article: bold-label paragraphs as cards      (needs [data-article-body])
     6. Article: share box (copy link, LinkedIn, X)  (needs [data-share])
     7. Listing: category filters + featured card    (needs [data-blog-filters])
   ===================================================================== */
(function () {
  'use strict';

  var doc = document;
  var mobileQuery = window.matchMedia('(max-width: 1023px)');
  var reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var scrollHandlers = [];

  function onMediaChange(query, fn) {
    if (query.addEventListener) query.addEventListener('change', fn); else if (query.addListener) query.addListener(fn);
  }

  /* One scroll/resize loop for every feature, throttled to the frame rate */
  var ticking = false;
  function runScrollHandlers() { ticking = false; scrollHandlers.forEach(function (fn) { fn(); }); }
  function requestTick() { if (!ticking) { ticking = true; window.requestAnimationFrame(runScrollHandlers); } }
  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick);


  /* ---------- 1. Header ---------- */
  function initNav() {
    var nav = doc.getElementById('nav');
    if (!nav) return;
    scrollHandlers.push(function () { nav.classList.toggle('scrolled', window.scrollY > 8); });

    var hamburger = nav.querySelector('.nav-hamburger');
    if (!hamburger) return;
    function setOpen(open) {
      nav.classList.toggle('mobile-open', open);
      hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
      hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    hamburger.addEventListener('click', function () { setOpen(!nav.classList.contains('mobile-open')); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('mobile-open')) { setOpen(false); hamburger.focus(); }
    });
    nav.querySelectorAll('.nav-mobile-panel a').forEach(function (link) {
      link.addEventListener('click', function () { setOpen(false); });
    });
    // If the window grows to desktop width while the menu is open, close it
    onMediaChange(window.matchMedia('(min-width: 1024px)'), function (e) { if (e.matches) setOpen(false); });
  }


  /* ---------- 2. Footer ---------- */
  function initFooter() {
    // Policy PDFs resolve against the same base as the footer logo ('../' in /blog/)
    var logo = doc.querySelector('#footer .footer-brand img');
    var base = logo ? (logo.getAttribute('src').match(/^(.*?)assets\//) || ['', ''])[1] : '';
    if (base === '/' && location.protocol === 'file:') base = '';
    doc.querySelectorAll('#footer a[data-asset]').forEach(function (a) { a.setAttribute('href', base + a.getAttribute('data-asset')); });

    // Back to top: smooth unless the visitor prefers reduced motion; keyboard focus returns to the top
    var btn = doc.querySelector('#footer [data-back-to-top]');
    if (btn) btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reducedQuery.matches ? 'auto' : 'smooth' });
      var target = doc.getElementById('main') || doc.body;
      if (!target.hasAttribute('tabindex')) { target.setAttribute('tabindex', '-1'); target.style.outline = 'none'; }
      target.focus({ preventScroll: true });
    });
  }


  /* ---------- 3. Reading progress bar ---------- */
  function initProgress() {
    var article = doc.querySelector('[data-article]');
    var body = doc.querySelector('[data-article-body]') || article;
    if (!article) return;
    var bar = doc.createElement('div');
    bar.className = 'read-progress';
    bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<span></span>';
    doc.body.appendChild(bar);
    var fill = bar.firstChild;

    scrollHandlers.push(function () {
      // 0 at the top of the article, 1 when the end of the article text reaches the bottom of the window
      var start = article.getBoundingClientRect().top + window.scrollY;
      var end = body.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
      var p = end > start ? (window.scrollY - start) / (end - start) : 1;
      fill.style.transform = 'scaleX(' + Math.min(1, Math.max(0, p)) + ')';
    });
  }


  /* ---------- 4. "On this page" table of contents ---------- */
  function slugify(text) {
    return text.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
  }

  function initToc() {
    var toc = doc.querySelector('[data-toc]');
    var body = doc.querySelector('[data-article-body]');
    if (!toc || !body) return;
    var list = toc.querySelector('.toc-list');
    var toggle = toc.querySelector('.toc-toggle');
    var headings = Array.prototype.slice.call(body.querySelectorAll('h2, h3'));
    if (!list || !headings.length) return;

    // Build the list; headings without an id get one from their text
    var links = headings.map(function (h) {
      if (!h.id) {
        var id = slugify(h.textContent), n = 2, unique = id;
        while (doc.getElementById(unique)) unique = id + '-' + n++;
        h.id = unique;
      }
      var li = doc.createElement('li');
      li.className = h.tagName === 'H3' ? 'toc-h3' : 'toc-h2';
      var a = doc.createElement('a');
      a.href = '#' + h.id;
      a.textContent = h.textContent.replace(/\s+/g, ' ').trim();
      li.appendChild(a);
      list.appendChild(li);
      return a;
    });
    toc.hidden = false;

    // Tablet and mobile: the list is a collapsible panel
    function setOpen(open) {
      toc.classList.toggle('is-open', open);
      if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    if (toggle) toggle.addEventListener('click', function () { setOpen(!toc.classList.contains('is-open')); });
    // Close the panel before the browser jumps, so the jump lands on the heading
    list.addEventListener('click', function (e) {
      if (e.target.closest('a') && mobileQuery.matches) setOpen(false);
    });

    // Highlight the section being read
    var current = -1;
    scrollHandlers.push(function () {
      var line = (doc.getElementById('nav') ? doc.getElementById('nav').offsetHeight : 0) + window.innerHeight * 0.3;
      var index = -1;
      for (var i = 0; i < headings.length; i++) {
        if (headings[i].getBoundingClientRect().top <= line) index = i; else break;
      }
      // At the very end of the article, the last heading is the current one
      if (body.getBoundingClientRect().bottom <= window.innerHeight + 2) index = headings.length - 1;
      if (index === current) return;
      if (current >= 0) links[current].removeAttribute('aria-current');
      current = index;
      if (current >= 0) {
        links[current].setAttribute('aria-current', 'location');
        // Keep the highlighted link visible when the sidebar itself scrolls (desktop)
        var aside = toc.closest('.post-aside');
        if (aside && !mobileQuery.matches && aside.scrollHeight > aside.clientHeight) {
          var a = links[current], top = a.offsetTop - aside.offsetTop;
          if (top < aside.scrollTop || top > aside.scrollTop + aside.clientHeight - 40) aside.scrollTop = top - 60;
        }
      }
    });
  }


  /* ---------- 5. Paragraphs that start with a bold label become cards ---------- */
  function initLabelledParagraphs() {
    var body = doc.querySelector('[data-article-body]');
    if (!body) return;
    body.querySelectorAll('p').forEach(function (p) {
      var first = p.firstChild;
      while (first && first.nodeType === 3 && !first.textContent.trim()) first = first.nextSibling;
      if (first && first.nodeType === 1 && first.tagName === 'STRONG' && !p.closest('.sources, .post-highlight')) p.classList.add('is-labelled');
    });
  }


  /* ---------- 6. Share box ---------- */
  function initShare() {
    var box = doc.querySelector('[data-share]');
    if (!box) return;
    var canonical = doc.querySelector('link[rel="canonical"]');
    var url = canonical ? canonical.href : location.href.split('#')[0];
    var h1 = doc.querySelector('h1');
    var title = (h1 ? h1.textContent : doc.title).replace(/\s+/g, ' ').trim();

    var linkedin = box.querySelector('[data-share-linkedin]');
    var x = box.querySelector('[data-share-x]');
    if (linkedin) linkedin.href = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(url);
    if (x) x.href = 'https://x.com/intent/post?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(title);

    var copy = box.querySelector('[data-copy-link]');
    var status = box.querySelector('[data-share-status]');
    if (copy) {
      var label = copy.querySelector('[data-copy-label]');
      var original = label ? label.textContent : '';
      var timer;
      copy.addEventListener('click', function () {
        copyText(url).then(function (ok) {
          var msg = ok ? 'Link copied' : 'Copy failed';
          if (label) label.textContent = msg;
          if (status) status.textContent = msg;
          copy.classList.toggle('is-copied', ok);
          clearTimeout(timer);
          timer = setTimeout(function () {
            if (label) label.textContent = original;
            if (status) status.textContent = '';
            copy.classList.remove('is-copied');
          }, 2200);
        });
      });
    }
    box.hidden = false;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    var ta = doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    doc.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
    doc.body.removeChild(ta);
    return ok;
  }


  /* ---------- 7. Listing: category filters and featured card ---------- */
  function initFilters() {
    var grid = doc.querySelector('[data-blog-grid]');
    if (!grid) return;
    var items = Array.prototype.slice.call(grid.children).filter(function (li) { return li.hasAttribute('data-category'); });
    var featuredSizes = grid.getAttribute('data-featured-sizes');

    // The first visible card is the featured one (cards are listed newest first)
    function setFeatured() {
      var done = false;
      items.forEach(function (li) {
        var on = !done && !li.hidden;
        if (on) done = true;
        li.classList.toggle('is-featured', on);
        var img = li.querySelector('.ins-media img');
        if (img && featuredSizes) {
          if (!img.hasAttribute('data-sizes')) img.setAttribute('data-sizes', img.getAttribute('sizes') || '');
          img.setAttribute('sizes', on ? featuredSizes : img.getAttribute('data-sizes'));
        }
      });
    }

    var bar = doc.querySelector('[data-blog-filters]');
    var categories = [];
    items.forEach(function (li) {
      var c = li.getAttribute('data-category').trim();
      if (c && categories.indexOf(c) === -1) categories.push(c);
    });
    if (!bar || categories.length < 2) { setFeatured(); return; }

    var buttons = [];
    function apply(cat) {
      items.forEach(function (li) { li.hidden = !(cat === 'All' || li.getAttribute('data-category').trim() === cat); });
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filter') === cat ? 'true' : 'false'); });
      setFeatured();
    }
    ['All'].concat(categories).forEach(function (cat) {
      var count = cat === 'All' ? items.length : items.filter(function (li) { return li.getAttribute('data-category').trim() === cat; }).length;
      var b = doc.createElement('button');
      b.type = 'button';
      b.className = 'filter-pill';
      b.setAttribute('data-filter', cat);
      b.setAttribute('aria-pressed', 'false');
      b.innerHTML = '<span></span><span class="filter-count" aria-hidden="true"></span>';
      b.firstChild.textContent = cat;
      b.lastChild.textContent = count;
      b.addEventListener('click', function () { apply(cat); });
      bar.appendChild(b);
      buttons.push(b);
    });
    bar.hidden = false;
    apply('All');
  }


  initNav();
  initFooter();
  initLabelledParagraphs();
  initToc();
  initShare();
  initProgress();
  initFilters();
  runScrollHandlers();
  window.addEventListener('load', requestTick);
})();
