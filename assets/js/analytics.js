/* MOBIUS+ analytics: Microsoft Clarity with a cookie consent banner.
   - Clarity is loaded ONLY after consent: when the visitor clicks Accept, or on a later page load when a saved
     "Accept" exists. With no choice yet, or after Reject, the Clarity script is never loaded, so the browser makes
     no requests to clarity.ms (or bing.com) and gets no Clarity cookies.
   - Changing from Accept to Reject ("Cookie settings") sends Clarity the "denied" signal, removes its cookies
     (_clck, _clsk) and stops Clarity loading on later pages.
   - The choice is kept in localStorage ("mobius-cookie-consent") and applied on every page load.
   - "Cookie settings" in the footer (button[data-cookie-settings]) opens the banner again.
   Loaded with <script src=".../assets/js/analytics.js" defer> in the <head> of every page. */

(function () {
  'use strict';

  var STORAGE_KEY = 'mobius-cookie-consent';   // "granted" or "denied"
  var script = document.currentScript;
  // The Cookie Policy sits in assets/legal/, next to this file's assets/js/ folder, so the link works at any page depth
  var policyUrl = script && script.src ? new URL('../legal/Tata-Elxsi-Cookie-Policy.pdf', script.src).href : 'assets/legal/Tata-Elxsi-Cookie-Policy.pdf';
  var clarityLoaded = false;

  function loadClarity() {
    if (clarityLoaded) return;
    clarityLoaded = true;
    /* Official Microsoft Clarity tracking snippet */
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", "zxkqbdsn2w"); // CLIENT: Microsoft Clarity Project ID
  }

  // Remove Clarity's first-party cookies, on this host and on each parent domain (Clarity sets them on the top domain)
  function removeClarityCookies() {
    var parts = window.location.hostname.split('.'), domains = [''];
    for (var i = 0; i < parts.length - 1; i++) domains.push(parts.slice(i).join('.'));
    ['_clck', '_clsk'].forEach(function (name) {
      domains.forEach(function (d) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }

  function readChoice() {
    try { var v = window.localStorage.getItem(STORAGE_KEY); return v === 'granted' || v === 'denied' ? v : null; } catch (e) { return null; }
  }
  function saveChoice(v) {
    try { window.localStorage.setItem(STORAGE_KEY, v); } catch (e) { /* storage blocked: the choice lasts for this page only */ }
  }
  function applyChoice(v) {
    if (v === 'granted') {
      loadClarity();
      window.clarity('consentv2', { ad_Storage: "denied", analytics_Storage: "granted" });
    } else {
      // Clarity only runs on this page if the visitor accepted earlier on it: tell it, and clear its cookies
      if (typeof window.clarity === 'function') window.clarity('consentv2', { ad_Storage: "denied", analytics_Storage: "denied" });
      removeClarityCookies();
    }
  }

  // On every page load: load Clarity only if the visitor has accepted
  if (readChoice() === 'granted') applyChoice('granted');

  var CSS =
    '.cc-banner{position:fixed;left:16px;right:16px;bottom:16px;z-index:1050;box-sizing:border-box;max-width:760px;margin:0 auto;' +
      'display:flex;align-items:center;gap:16px 24px;padding:18px 20px 18px 22px;background:#fff;color:#0B1B33;' +
      'border:1px solid rgba(11,27,51,.10);border-left:4px solid #0E7C7B;border-radius:14px;box-shadow:0 18px 48px rgba(11,27,51,.18);' +
      'font-size:.9375rem;line-height:1.5}' +
    '.cc-banner[hidden]{display:none}' +
    '.cc-banner.cc-top{bottom:auto;top:calc(var(--nav-h,72px) + 12px)}' +
    '.cc-text{margin:0;flex:1 1 auto;color:#334155}' +
    '.cc-text a{color:#0E7C7B;font-weight:600;text-decoration:underline;text-underline-offset:2px}' +
    '.cc-text a:hover{color:#0B1B33}' +
    '.cc-actions{display:flex;gap:10px;flex:0 0 auto}' +
    '.cc-btn{flex:1 1 0;min-width:112px;min-height:44px;padding:10px 18px;border:1.5px solid #0E7C7B;border-radius:999px;background:#fff;color:#0B1B33;' +
      'font:inherit;font-weight:600;cursor:pointer;transition:background-color .2s ease,color .2s ease}' +
    '.cc-btn:hover{background:#0E7C7B;color:#fff}' +
    '.cc-banner a:focus-visible,.cc-btn:focus-visible{outline:3px solid #0083D7;outline-offset:3px}' +
    'html.cc-open body{padding-bottom:var(--cc-space,0px)}' +
    '#footer .footer-cookie:not([hidden]){display:contents}' +
    '#footer .footer-cookie-btn{appearance:none;-webkit-appearance:none;margin:0;padding:0;border:0;background:none;font:inherit;' +
      'color:rgba(255,255,255,.72);cursor:pointer;border-radius:4px;transition:color .2s ease}' +
    '#footer .footer-cookie-btn:hover{color:#fff}' +
    '#footer .footer-cookie-btn:focus-visible{outline:3px solid #9BD117;outline-offset:3px;color:#fff}' +
    '@media (max-width:767px){.cc-banner{left:12px;right:12px;bottom:12px;flex-direction:column;align-items:stretch;gap:14px;padding:16px 16px 16px 18px;font-size:.875rem}' +
      '.cc-banner.cc-top{top:calc(var(--nav-h,64px) + 8px)}}' +
    '@media (prefers-reduced-motion:reduce){.cc-btn{transition:none}}' +
    '@media print{.cc-banner{display:none!important}}';

  var banner = null, returnFocus = null, submitBtn = null, ticking = false;

  function injectStyle() {
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function build() {
    banner = document.createElement('div');
    banner.className = 'cc-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Cookie consent');
    banner.hidden = true;
    banner.innerHTML =
      '<p class="cc-text">We use cookies to understand how visitors use this website and to improve it. See our ' +
      '<a href="' + policyUrl + '" target="_blank" rel="noopener" aria-label="Cookie Policy (PDF, opens in a new tab)">Cookie Policy</a>.</p>' +
      '<div class="cc-actions"><button type="button" class="cc-btn" data-cc="granted">Accept</button>' +
      '<button type="button" class="cc-btn" data-cc="denied">Reject</button></div>';
    document.body.appendChild(banner);

    banner.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cc]');
      if (b) choose(b.getAttribute('data-cc'));
    });
    banner.addEventListener('keydown', function (e) {
      // Escape closes a reopened banner and keeps the earlier choice
      if (e.key === 'Escape' && readChoice()) { e.preventDefault(); hide(); }
    });

    submitBtn = document.querySelector('#consultation-form .form-submit');
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
  }

  // Keep the banner off the contact form's submit button: if they would overlap, dock the banner at the top
  function place() {
    ticking = false;
    if (!banner || banner.hidden) return;
    var h = banner.offsetHeight;
    document.documentElement.style.setProperty('--cc-space', (h + 32) + 'px');
    if (!submitBtn) return;
    var b = submitBtn.getBoundingClientRect();
    var margin = window.innerWidth < 768 ? 12 : 16;
    var bottomTop = window.innerHeight - margin - h;           // top edge of the banner when docked at the bottom
    var overlapsBottom = b.bottom > bottomTop - 8 && b.top < window.innerHeight;
    banner.classList.toggle('cc-top', overlapsBottom);
    if (overlapsBottom) {
      var r = banner.getBoundingClientRect();
      if (r.bottom + 8 > b.top && r.top < b.bottom) banner.classList.remove('cc-top');   // would cover it at the top too: stay at the bottom
    }
  }
  function schedule() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(place); }
  }

  function show(focus) {
    if (!banner) build();
    banner.hidden = false;
    document.documentElement.classList.add('cc-open');
    place();
    if (focus) banner.querySelector('.cc-btn').focus();
  }
  function hide() {
    banner.hidden = true;
    document.documentElement.classList.remove('cc-open');
    if (returnFocus && document.contains(returnFocus)) returnFocus.focus();
    returnFocus = null;
  }
  function choose(v) {
    saveChoice(v);
    applyChoice(v);
    hide();
  }

  function init() {
    injectStyle();
    var settings = document.querySelectorAll('[data-cookie-settings]');
    for (var i = 0; i < settings.length; i++) {
      var wrap = settings[i].closest('.footer-cookie');
      if (wrap) wrap.hidden = false;
      settings[i].addEventListener('click', function (e) {
        returnFocus = e.currentTarget;
        show(true);
      });
    }
    if (!readChoice()) show(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
